const express = require('express');
const mongoose = require('mongoose');

const Post = require('../models/Post');
const User = require('../models/User');
const Follow = require('../models/Follow');
const auth = require('../middleware/auth');
const optionalAuth = require('../middleware/optionalAuth');
const { escapeRegExp, isSafeImage } = require('../utils/validators');

const router = express.Router();

const MAX_TEXT_LENGTH = 1000;
const MAX_COMMENT_LENGTH = 500;
const MAX_SEARCH_LENGTH = 80;
const MAX_TAG_LENGTH = 40;
// ~2.8MB of characters; a 2MB image is ~2.67M chars once base64-encoded.
const MAX_IMAGE_LENGTH = Math.floor(2.8 * 1024 * 1024);

const HASHTAG_REGEX = /#([A-Za-z0-9_]{1,40})/g;

// Short-lived cache for trending/community stats (keeps Atlas M0 fast).
const TRENDING_TTL_MS = 30 * 1000;
let trendingCache = { data: null, expiresAt: 0 };

function invalidateTrendingCache() {
  trendingCache = { data: null, expiresAt: 0 };
}

function isValidId(id) {
  return mongoose.isValidObjectId(id);
}

function serverError(res, err) {
  console.error(err);
  return res.status(500).json({ message: 'Internal server error' });
}

function toPlainPost(post) {
  return post && typeof post.toObject === 'function' ? post.toObject() : { ...post };
}

/**
 * Attach `likedBy: string[]`, `authorAvatar`, `authorDisplayName`, and comment
 * author metadata without altering `likes` ObjectIds (preserves legacy counts).
 */
async function attachLikedBy(posts) {
  const list = Array.isArray(posts) ? posts.map(toPlainPost) : [];
  if (list.length === 0) return list;

  const uniqueIds = new Set();
  const lowerHandles = new Set();
  for (const post of list) {
    if (post.username) lowerHandles.add(String(post.username).toLowerCase());
    if (Array.isArray(post.comments)) {
      for (const c of post.comments) {
        if (c.username) lowerHandles.add(String(c.username).toLowerCase());
      }
    }
    if (Array.isArray(post.likes)) {
      for (const id of post.likes) {
        if (id && mongoose.isValidObjectId(id)) {
          uniqueIds.add(String(id));
        }
      }
    }
  }

  const [users, metaUsers] = await Promise.all([
    uniqueIds.size
      ? User.find({ _id: { $in: [...uniqueIds] } }).select('username').lean()
      : [],
    lowerHandles.size
      ? User.find({ usernameLower: { $in: [...lowerHandles] } })
          .select('username usernameLower displayName avatar')
          .lean()
      : [],
  ]);

  const usernameById = new Map(users.map((u) => [String(u._id), u.username]));
  const metaByLower = new Map(
    metaUsers.map((u) => [u.usernameLower || u.username.toLowerCase(), u])
  );

  return list.map((post) => {
    const likedBy = [];
    if (Array.isArray(post.likes)) {
      for (const id of post.likes) {
        const name = usernameById.get(String(id));
        if (name) likedBy.push(name);
      }
    }
    const authorMeta = metaByLower.get(String(post.username || '').toLowerCase());
    const comments = Array.isArray(post.comments)
      ? post.comments.map((c) => {
          const cm = metaByLower.get(String(c.username || '').toLowerCase());
          return {
            ...c,
            authorAvatar: cm?.avatar || '',
            authorDisplayName: cm?.displayName || '',
          };
        })
      : [];
    return {
      ...post,
      likedBy,
      authorAvatar: authorMeta?.avatar || '',
      authorDisplayName: authorMeta?.displayName || '',
      comments,
    };
  });
}

async function attachLikedByOne(post) {
  const [enriched] = await attachLikedBy([post]);
  return enriched;
}

// GET /api/posts/trending
router.get('/trending', async (req, res) => {
  try {
    const now = Date.now();
    if (trendingCache.data && now < trendingCache.expiresAt) {
      return res.json(trendingCache.data);
    }

    const [recentPosts, authorAgg, totalsAgg] = await Promise.all([
      Post.find({}, { text: 1 }).sort({ createdAt: -1 }).limit(200).lean(),
      Post.aggregate([
        {
          $group: {
            _id: { $toLower: '$username' },
            username: { $first: '$username' },
            postCount: { $sum: 1 },
            totalLikes: { $sum: { $size: { $ifNull: ['$likes', []] } } },
            totalComments: { $sum: { $size: { $ifNull: ['$comments', []] } } },
          },
        },
        { $sort: { totalLikes: -1, postCount: -1 } },
        { $limit: 5 },
        {
          $project: {
            _id: 0,
            username: 1,
            postCount: 1,
            totalLikes: 1,
            totalComments: 1,
          },
        },
      ]),
      Post.aggregate([
        {
          $group: {
            _id: null,
            totalPosts: { $sum: 1 },
            totalLikes: { $sum: { $size: { $ifNull: ['$likes', []] } } },
            totalComments: { $sum: { $size: { $ifNull: ['$comments', []] } } },
          },
        },
        { $project: { _id: 0, totalPosts: 1, totalLikes: 1, totalComments: 1 } },
      ]),
    ]);

    const tagCounts = new Map();
    for (const post of recentPosts) {
      if (!post.text) continue;
      const seenInPost = new Set();
      let match;
      HASHTAG_REGEX.lastIndex = 0;
      while ((match = HASHTAG_REGEX.exec(post.text)) !== null) {
        const tag = match[1].toLowerCase();
        if (!seenInPost.has(tag)) {
          seenInPost.add(tag);
          tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
        }
      }
    }

    const tags = [...tagCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8)
      .map(([tag, count]) => ({ tag, count }));

    const stats = totalsAgg[0] || {
      totalPosts: 0,
      totalLikes: 0,
      totalComments: 0,
    };

    const authorLowers = authorAgg.map((a) => String(a.username || '').toLowerCase());
    const [authorMetas, followCounts] = await Promise.all([
      authorLowers.length
        ? User.find({ usernameLower: { $in: authorLowers } })
            .select('username usernameLower displayName avatar')
            .lean()
        : [],
      authorLowers.length
        ? Follow.aggregate([
            { $match: { targetUsernameLower: { $in: authorLowers } } },
            { $group: { _id: '$targetUsernameLower', count: { $sum: 1 } } },
          ])
        : [],
    ]);
    const metaByLower = new Map(
      authorMetas.map((u) => [u.usernameLower || u.username.toLowerCase(), u])
    );
    const followersByLower = new Map(followCounts.map((f) => [f._id, f.count]));

    const authors = authorAgg.map((a) => {
      const lower = String(a.username || '').toLowerCase();
      const meta = metaByLower.get(lower);
      return {
        ...a,
        displayName: meta?.displayName || '',
        avatar: meta?.avatar || '',
        followersCount: followersByLower.get(lower) || 0,
      };
    });

    const data = { tags, authors, stats };
    trendingCache = { data, expiresAt: now + TRENDING_TTL_MS };
    return res.json(data);
  } catch (err) {
    return serverError(res, err);
  }
});

// GET /api/posts?page=1&limit=10&sort=latest|foryou|following&author=<username>&q=<search>&tag=<hashtag>&media=true
router.get('/', optionalAuth, async (req, res) => {
  try {
    const parsedPage = parseInt(req.query.page, 10);
    const parsedLimit = parseInt(req.query.limit, 10);

    const page = Number.isNaN(parsedPage)
      ? 1
      : Math.min(1000, Math.max(1, parsedPage));
    const limit = Number.isNaN(parsedLimit)
      ? 10
      : Math.min(50, Math.max(1, parsedLimit));
    const skip = (page - 1) * limit;
    const sort =
      req.query.sort === 'foryou'
        ? 'foryou'
        : req.query.sort === 'following'
          ? 'following'
          : 'latest';

    const andConditions = [];
    let authorQuery = '';

    if (sort === 'following') {
      if (!req.user) {
        return res.json({ posts: [], page, hasMore: false, total: 0, followingCount: 0 });
      }
      const edges = await Follow.find(
        { follower: req.user.id },
        { targetUsernameLower: 1 }
      ).lean();
      if (edges.length === 0) {
        return res.json({ posts: [], page, hasMore: false, total: 0, followingCount: 0 });
      }
      const regexList = edges.map(
        (e) => new RegExp(`^${escapeRegExp(e.targetUsernameLower)}$`, 'i')
      );
      andConditions.push({ username: { $in: regexList } });
    }

    if (req.query.media === 'true') {
      andConditions.push({ image: { $exists: true, $ne: '' } });
    }

    if (
      typeof req.query.author === 'string' &&
      req.query.author.trim() &&
      req.query.author.trim().length <= 30
    ) {
      authorQuery = req.query.author.trim();
      andConditions.push({
        username: {
          $regex: `^${escapeRegExp(authorQuery)}$`,
          $options: 'i',
        },
      });
    }

    if (typeof req.query.tag === 'string') {
      const cleanTag = req.query.tag.trim().replace(/^#/, '');
      if (cleanTag && cleanTag.length <= MAX_TAG_LENGTH && /^[A-Za-z0-9_]+$/.test(cleanTag)) {
        andConditions.push({
          text: {
            $regex: `#${escapeRegExp(cleanTag)}(?![A-Za-z0-9_])`,
            $options: 'i',
          },
        });
      }
    }

    if (typeof req.query.q === 'string') {
      const cleanQ = req.query.q.trim().slice(0, MAX_SEARCH_LENGTH);
      if (cleanQ) {
        const rx = { $regex: escapeRegExp(cleanQ), $options: 'i' };
        andConditions.push({
          $or: [{ text: rx }, { username: rx }, { 'comments.text': rx }],
        });
      }
    }

    const filter =
      andConditions.length === 0
        ? {}
        : andConditions.length === 1
          ? andConditions[0]
          : { $and: andConditions };

    let rawPosts;
    let total;

    if (sort === 'foryou') {
      // Time-decayed engagement ranking:
      // (likes * 2 + comments * 3 + 1) / (ageHours + 2)^1.15
      [rawPosts, total] = await Promise.all([
        Post.aggregate([
          { $match: filter },
          {
            $addFields: {
              engagement: {
                $add: [
                  1,
                  { $multiply: [{ $size: { $ifNull: ['$likes', []] } }, 2] },
                  {
                    $multiply: [
                      { $size: { $ifNull: ['$comments', []] } },
                      3,
                    ],
                  },
                ],
              },
              ageHours: {
                $max: [
                  0,
                  {
                    $divide: [
                      { $subtract: ['$$NOW', '$createdAt'] },
                      1000 * 60 * 60,
                    ],
                  },
                ],
              },
            },
          },
          {
            $addFields: {
              score: {
                $divide: [
                  '$engagement',
                  { $pow: [{ $add: ['$ageHours', 2] }, 1.15] },
                ],
              },
            },
          },
          { $sort: { score: -1, createdAt: -1 } },
          { $skip: skip },
          { $limit: limit },
          { $project: { score: 0, engagement: 0, ageHours: 0 } },
        ]),
        Post.countDocuments(filter),
      ]);
    } else {
      [rawPosts, total] = await Promise.all([
        Post.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
        Post.countDocuments(filter),
      ]);
    }

    const posts = await attachLikedBy(rawPosts);

    let authorStats = null;
    if (authorQuery && page === 1) {
      const [statsRow] = await Post.aggregate([
        {
          $match: {
            username: {
              $regex: `^${escapeRegExp(authorQuery)}$`,
              $options: 'i',
            },
          },
        },
        {
          $group: {
            _id: null,
            username: { $first: '$username' },
            postCount: { $sum: 1 },
            totalLikes: { $sum: { $size: { $ifNull: ['$likes', []] } } },
            totalComments: { $sum: { $size: { $ifNull: ['$comments', []] } } },
          },
        },
      ]);
      authorStats = statsRow
        ? {
            username: statsRow.username,
            postCount: statsRow.postCount,
            totalLikes: statsRow.totalLikes,
            totalComments: statsRow.totalComments,
          }
        : {
            username: authorQuery,
            postCount: 0,
            totalLikes: 0,
            totalComments: 0,
          };
    }

    return res.json({
      posts,
      page,
      hasMore: page * limit < total,
      total,
      ...(authorStats ? { authorStats } : {}),
    });
  } catch (err) {
    return serverError(res, err);
  }
});

// GET /api/posts/:id  (single post lookup for deep links)
router.get('/:id', async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid post ID' });
    }
    const post = await Post.findById(req.params.id).lean();
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }
    return res.json(await attachLikedByOne(post));
  } catch (err) {
    return serverError(res, err);
  }
});

// POST /api/posts
router.post('/', auth, async (req, res) => {
  try {
    const { text, image } = req.body || {};

    if (
      (text !== undefined && typeof text !== 'string') ||
      (image !== undefined && typeof image !== 'string')
    ) {
      return res
        .status(400)
        .json({ message: 'Text and image must be strings' });
    }

    const cleanText = (text || '').trim();
    const cleanImage = (image || '').trim();

    if (!cleanText && !cleanImage) {
      return res
        .status(400)
        .json({ message: 'Post text or image required' });
    }

    if (cleanText.length > MAX_TEXT_LENGTH) {
      return res.status(400).json({
        message: `Post text must be at most ${MAX_TEXT_LENGTH} characters`,
      });
    }

    if (cleanImage) {
      const check = isSafeImage(cleanImage, MAX_IMAGE_LENGTH);
      if (!check.ok) {
        if (check.reason === 'size') {
          return res
            .status(413)
            .json({ message: 'Image too large (max ~2MB)' });
        }
        return res.status(400).json({
          message:
            'Image must be an https URL or a base64 png/jpeg/webp/gif data URI',
        });
      }
    }

    const post = await Post.create({
      author: req.user.id,
      username: req.user.username,
      text: cleanText,
      image: cleanImage,
    });

    invalidateTrendingCache();
    return res.status(201).json(await attachLikedByOne(post));
  } catch (err) {
    return serverError(res, err);
  }
});

// PATCH /api/posts/:id  (author only — edit post text)
router.patch('/:id', auth, async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid post ID' });
    }

    const { text } = req.body || {};
    if (typeof text !== 'string') {
      return res.status(400).json({ message: 'Text must be a string' });
    }

    const cleanText = text.trim();
    if (cleanText.length > MAX_TEXT_LENGTH) {
      return res.status(400).json({
        message: `Post text must be at most ${MAX_TEXT_LENGTH} characters`,
      });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.author.toString() !== req.user.id) {
      return res
        .status(403)
        .json({ message: 'You can only edit your own posts' });
    }

    if (!cleanText && !post.image) {
      return res
        .status(400)
        .json({ message: 'Post must have text or an image' });
    }

    post.text = cleanText;
    post.editedAt = new Date();
    await post.save();

    invalidateTrendingCache();
    return res.json(await attachLikedByOne(post));
  } catch (err) {
    return serverError(res, err);
  }
});

// POST /api/posts/:id/like  (toggle, atomic)
router.post('/:id/like', auth, async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid post ID' });
    }

    const userId = req.user.id;

    let post = await Post.findOneAndUpdate(
      { _id: req.params.id, likes: { $ne: userId } },
      { $addToSet: { likes: userId } },
      { new: true }
    );

    if (!post) {
      post = await Post.findOneAndUpdate(
        { _id: req.params.id, likes: userId },
        { $pull: { likes: userId } },
        { new: true }
      );
    }

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    invalidateTrendingCache();
    return res.json(await attachLikedByOne(post));
  } catch (err) {
    return serverError(res, err);
  }
});

// POST /api/posts/:id/comments
router.post('/:id/comments', auth, async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid post ID' });
    }

    const { text } = req.body || {};

    if (typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ message: 'Comment required' });
    }

    const cleanText = text.trim();

    if (cleanText.length > MAX_COMMENT_LENGTH) {
      return res.status(400).json({
        message: `Comment must be at most ${MAX_COMMENT_LENGTH} characters`,
      });
    }

    const post = await Post.findOneAndUpdate(
      { _id: req.params.id },
      {
        $push: {
          comments: {
            user: req.user.id,
            username: req.user.username,
            text: cleanText,
          },
        },
      },
      { new: true }
    );

    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    invalidateTrendingCache();
    return res.status(201).json(await attachLikedByOne(post));
  } catch (err) {
    return serverError(res, err);
  }
});

// DELETE /api/posts/:id  (author only)
router.delete('/:id', auth, async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid post ID' });
    }

    const deleted = await Post.findOneAndDelete({
      _id: req.params.id,
      author: req.user.id,
    });

    if (deleted) {
      invalidateTrendingCache();
      return res.json({ message: 'Post deleted' });
    }

    const exists = await Post.exists({ _id: req.params.id });
    if (exists) {
      return res
        .status(403)
        .json({ message: 'You can only delete your own posts' });
    }

    return res.status(404).json({ message: 'Post not found' });
  } catch (err) {
    return serverError(res, err);
  }
});

// DELETE /api/posts/:id/comments/:commentId
// (comment owner or post owner)
router.delete('/:id/comments/:commentId', auth, async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid post ID' });
    }
    if (!isValidId(req.params.commentId)) {
      return res.status(400).json({ message: 'Invalid comment ID' });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const comment = post.comments.id(req.params.commentId);
    if (!comment) {
      return res.status(404).json({ message: 'Comment not found' });
    }

    const isCommentOwner = comment.user.toString() === req.user.id;
    const isPostOwner = post.author.toString() === req.user.id;

    if (!isCommentOwner && !isPostOwner) {
      return res
        .status(403)
        .json({ message: 'You can only delete your own comments' });
    }

    const updated = await Post.findOneAndUpdate(
      { _id: req.params.id },
      { $pull: { comments: { _id: req.params.commentId } } },
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Post not found' });
    }

    invalidateTrendingCache();
    return res.json(await attachLikedByOne(updated));
  } catch (err) {
    return serverError(res, err);
  }
});

module.exports = router;
