const express = require('express');
const mongoose = require('mongoose');

const User = require('../models/User');
const Post = require('../models/Post');
const Follow = require('../models/Follow');
const auth = require('../middleware/auth');
const optionalAuth = require('../middleware/optionalAuth');
const { escapeRegExp, isSafeHttpsUrl, isSafeImage } = require('../utils/validators');

const router = express.Router();

const MAX_DISPLAY_NAME = 50;
const MAX_BIO = 280;
const MAX_LOCATION = 60;
const MAX_WEBSITE = 180;
const MAX_AVATAR_LEN = Math.floor(750 * 1024); // ~550KB image base64
const MAX_COVER_LEN = Math.floor(1.5 * 1024 * 1024); // ~1.1MB image base64
const HASHTAG_REGEX = /#([A-Za-z0-9_]{1,40})/g;

function serverError(res, err) {
  console.error(err);
  return res.status(500).json({ message: 'Internal server error' });
}

function cleanHandle(raw) {
  const val = String(raw || '').trim().replace(/^@/, '');
  if (!val || val.length > 30 || !/^[A-Za-z0-9_.]{2,30}$/.test(val)) return '';
  return val;
}

async function findUserByHandle(handle) {
  const lower = handle.toLowerCase();
  return User.findOne({
    $or: [
      { usernameLower: lower },
      { username: { $regex: `^${escapeRegExp(handle)}$`, $options: 'i' } },
    ],
  }).select('-password');
}

async function attachAuthorMetaToPosts(posts) {
  if (!Array.isArray(posts) || posts.length === 0) return [];
  const lowerHandles = new Set();
  const likeIds = new Set();
  for (const p of posts) {
    if (p.username) lowerHandles.add(String(p.username).toLowerCase());
    if (Array.isArray(p.comments)) {
      for (const c of p.comments) {
        if (c.username) lowerHandles.add(String(c.username).toLowerCase());
      }
    }
    if (Array.isArray(p.likes)) {
      for (const id of p.likes) {
        if (id && mongoose.isValidObjectId(id)) likeIds.add(String(id));
      }
    }
  }

  const [metaUsers, likerUsers] = await Promise.all([
    lowerHandles.size
      ? User.find({ usernameLower: { $in: [...lowerHandles] } })
          .select('username usernameLower displayName avatar')
          .lean()
      : [],
    likeIds.size
      ? User.find({ _id: { $in: [...likeIds] } }).select('username').lean()
      : [],
  ]);

  const metaByLower = new Map(metaUsers.map((u) => [u.usernameLower || u.username.toLowerCase(), u]));
  const nameById = new Map(likerUsers.map((u) => [String(u._id), u.username]));

  return posts.map((raw) => {
    const post = raw && typeof raw.toObject === 'function' ? raw.toObject() : { ...raw };
    const authorMeta = metaByLower.get(String(post.username || '').toLowerCase());
    const likedBy = [];
    if (Array.isArray(post.likes)) {
      for (const id of post.likes) {
        const name = nameById.get(String(id));
        if (name) likedBy.push(name);
      }
    }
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
      authorAvatar: authorMeta?.avatar || '',
      authorDisplayName: authorMeta?.displayName || '',
      likedBy,
      comments,
    };
  });
}

function parsePagination(query, defaultLimit = 20, maxLimit = 50) {
  const p = parseInt(query.page, 10);
  const l = parseInt(query.limit, 10);
  const page = Number.isNaN(p) ? 1 : Math.min(500, Math.max(1, p));
  const limit = Number.isNaN(l) ? defaultLimit : Math.min(maxLimit, Math.max(1, l));
  return { page, limit, skip: (page - 1) * limit };
}

// PATCH /api/users/me — update own profile (About, display name, location, website, avatar, cover)
router.patch('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const body = req.body || {};
    const updates = {};

    if ('displayName' in body) {
      if (typeof body.displayName !== 'string') {
        return res.status(400).json({ message: 'Display name must be a string' });
      }
      const val = body.displayName.trim();
      if (val.length > MAX_DISPLAY_NAME) {
        return res.status(400).json({ message: `Display name must be at most ${MAX_DISPLAY_NAME} characters` });
      }
      updates.displayName = val;
    }

    if ('bio' in body) {
      if (typeof body.bio !== 'string') {
        return res.status(400).json({ message: 'Bio must be a string' });
      }
      const val = body.bio.trim();
      if (val.length > MAX_BIO) {
        return res.status(400).json({ message: `Bio must be at most ${MAX_BIO} characters` });
      }
      updates.bio = val;
    }

    if ('location' in body) {
      if (typeof body.location !== 'string') {
        return res.status(400).json({ message: 'Location must be a string' });
      }
      const val = body.location.trim();
      if (val.length > MAX_LOCATION) {
        return res.status(400).json({ message: `Location must be at most ${MAX_LOCATION} characters` });
      }
      updates.location = val;
    }

    if ('website' in body) {
      if (typeof body.website !== 'string') {
        return res.status(400).json({ message: 'Website must be a string' });
      }
      const val = body.website.trim();
      if (val.length > MAX_WEBSITE) {
        return res.status(400).json({ message: `Website URL must be at most ${MAX_WEBSITE} characters` });
      }
      if (val && !isSafeHttpsUrl(val)) {
        return res.status(400).json({ message: 'Website must be a valid https:// URL' });
      }
      updates.website = val;
    }

    if ('avatar' in body) {
      const check = isSafeImage(body.avatar, MAX_AVATAR_LEN);
      if (!check.ok) {
        if (check.reason === 'size') {
          return res.status(413).json({ message: 'Avatar image is too large (max ~550KB)' });
        }
        return res.status(400).json({ message: 'Avatar must be an https:// URL or image upload' });
      }
      updates.avatar = check.value;
    }

    if ('coverImage' in body) {
      const check = isSafeImage(body.coverImage, MAX_COVER_LEN);
      if (!check.ok) {
        if (check.reason === 'size') {
          return res.status(413).json({ message: 'Cover image is too large (max ~1.1MB)' });
        }
        return res.status(400).json({ message: 'Cover image must be an https:// URL or image upload' });
      }
      updates.coverImage = check.value;
    }

    Object.assign(user, updates);
    await user.save();

    const lower = user.username.toLowerCase();
    const [followersCount, followingCount] = await Promise.all([
      Follow.countDocuments({ targetUsernameLower: lower }),
      Follow.countDocuments({ follower: user._id }),
    ]);

    return res.json({
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        displayName: user.displayName || '',
        bio: user.bio || '',
        location: user.location || '',
        website: user.website || '',
        avatar: user.avatar || '',
        coverImage: user.coverImage || '',
        createdAt: user.createdAt || null,
        followersCount,
        followingCount,
      },
    });
  } catch (err) {
    return serverError(res, err);
  }
});

// GET /api/users/:username — full public profile + About stats + follow state
router.get('/:username', optionalAuth, async (req, res) => {
  try {
    const handle = cleanHandle(req.params.username);
    if (!handle) {
      return res.status(400).json({ message: 'Invalid username' });
    }

    const lower = handle.toLowerCase();
    const userRx = { $regex: `^${escapeRegExp(handle)}$`, $options: 'i' };

    const [
      userDoc,
      postStatsRows,
      repliesCountArr,
      recentUserPosts,
      followersCount,
      followingCount,
      rankRows,
      followCheck,
    ] = await Promise.all([
      findUserByHandle(handle).lean(),
      Post.aggregate([
        { $match: { username: userRx } },
        {
          $group: {
            _id: null,
            username: { $first: '$username' },
            postCount: { $sum: 1 },
            mediaCount: {
              $sum: {
                $cond: [
                  { $gt: [{ $strLenCP: { $ifNull: ['$image', ''] } }, 0] },
                  1,
                  0,
                ],
              },
            },
            totalLikes: { $sum: { $size: { $ifNull: ['$likes', []] } } },
            totalComments: { $sum: { $size: { $ifNull: ['$comments', []] } } },
            firstPostAt: { $min: '$createdAt' },
          },
        },
      ]),
      Post.aggregate([
        { $match: { 'comments.username': userRx } },
        { $unwind: '$comments' },
        { $match: { 'comments.username': userRx } },
        {
          $group: {
            _id: null,
            count: { $sum: 1 },
            username: { $first: '$comments.username' },
            firstReplyAt: { $min: '$comments.createdAt' },
          },
        },
      ]),
      Post.find({ username: userRx }, { text: 1 }).sort({ createdAt: -1 }).limit(100).lean(),
      Follow.countDocuments({ targetUsernameLower: lower }),
      userDocPromise(handle).then((u) =>
        u ? Follow.countDocuments({ follower: u._id }) : 0
      ),
      Post.aggregate([
        {
          $group: {
            _id: { $toLower: '$username' },
            postCount: { $sum: 1 },
            totalLikes: { $sum: { $size: { $ifNull: ['$likes', []] } } },
          },
        },
        { $sort: { totalLikes: -1, postCount: -1 } },
        { $limit: 20 },
      ]),
      req.user
        ? Follow.exists({ follower: req.user.id, targetUsernameLower: lower })
        : Promise.resolve(null),
    ]);

    const postStats = postStatsRows[0] || null;
    const replyStats = repliesCountArr[0] || null;

    if (!userDoc && !postStats && !replyStats) {
      return res.status(404).json({ message: 'User not found' });
    }

    const likesGivenCount = userDoc
      ? await Post.countDocuments({ likes: userDoc._id })
      : 0;

    const canonicalUsername =
      userDoc?.username || postStats?.username || replyStats?.username || handle;

    // Extract top hashtags for this user
    const tagCounts = new Map();
    for (const p of recentUserPosts) {
      if (!p.text) continue;
      const seen = new Set();
      let m;
      HASHTAG_REGEX.lastIndex = 0;
      while ((m = HASHTAG_REGEX.exec(p.text)) !== null) {
        const tag = m[1].toLowerCase();
        if (!seen.has(tag)) {
          seen.add(tag);
          tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
        }
      }
    }
    const topTags = [...tagCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 6)
      .map(([tag, count]) => ({ tag, count }));

    const rankIdx = rankRows.findIndex((r) => r._id === lower);
    const rank = rankIdx >= 0 ? rankIdx + 1 : null;

    return res.json({
      username: canonicalUsername,
      displayName: userDoc?.displayName || '',
      bio: userDoc?.bio || '',
      location: userDoc?.location || '',
      website: userDoc?.website || '',
      avatar: userDoc?.avatar || '',
      coverImage: userDoc?.coverImage || '',
      createdAt: userDoc?.createdAt || postStats?.firstPostAt || replyStats?.firstReplyAt || null,
      isLegacy: !userDoc,
      isSelf: Boolean(req.user && req.user.username.toLowerCase() === lower),
      isFollowing: Boolean(followCheck),
      followersCount,
      followingCount,
      rank,
      topTags,
      stats: {
        postCount: postStats?.postCount || 0,
        mediaCount: postStats?.mediaCount || 0,
        totalLikes: postStats?.totalLikes || 0,
        totalComments: postStats?.totalComments || 0,
        repliesCount: replyStats?.count || 0,
        likesGivenCount,
        firstPostAt: postStats?.firstPostAt || null,
      },
    });
  } catch (err) {
    return serverError(res, err);
  }
});

// Tiny helper so Promise.all doesn't query User twice with separate logic.
async function userDocPromise(handle) {
  return findUserByHandle(handle).select('_id').lean();
}

// POST /api/users/:username/follow — atomic toggle
router.post('/:username/follow', auth, async (req, res) => {
  try {
    const handle = cleanHandle(req.params.username);
    if (!handle) {
      return res.status(400).json({ message: 'Invalid username' });
    }

    const lower = handle.toLowerCase();
    if (lower === req.user.username.toLowerCase()) {
      return res.status(400).json({ message: 'You cannot follow yourself' });
    }

    const userRx = { $regex: `^${escapeRegExp(handle)}$`, $options: 'i' };
    const [targetUserDoc, hasPost, hasComment] = await Promise.all([
      findUserByHandle(handle).select('_id username').lean(),
      Post.exists({ username: userRx }),
      Post.exists({ 'comments.username': userRx }),
    ]);

    if (!targetUserDoc && !hasPost && !hasComment) {
      return res.status(404).json({ message: 'User not found' });
    }

    const canonicalTarget = targetUserDoc?.username || handle;

    const deleted = await Follow.findOneAndDelete({
      follower: req.user.id,
      targetUsernameLower: lower,
    });

    let following;
    if (deleted) {
      following = false;
    } else {
      try {
        await Follow.create({
          follower: req.user.id,
          followerUsername: req.user.username,
          targetUsername: canonicalTarget,
          targetUsernameLower: lower,
          targetUser: targetUserDoc?._id || null,
        });
        following = true;
      } catch (err) {
        if (err && err.code === 11000) {
          following = true;
        } else {
          throw err;
        }
      }
    }

    const [followersCount, myFollowingCount] = await Promise.all([
      Follow.countDocuments({ targetUsernameLower: lower }),
      Follow.countDocuments({ follower: req.user.id }),
    ]);

    return res.json({
      username: canonicalTarget,
      following,
      followersCount,
      myFollowingCount,
    });
  } catch (err) {
    return serverError(res, err);
  }
});

// GET /api/users/:username/followers
router.get('/:username/followers', optionalAuth, async (req, res) => {
  try {
    const handle = cleanHandle(req.params.username);
    if (!handle) return res.status(400).json({ message: 'Invalid username' });

    const lower = handle.toLowerCase();
    const { page, limit, skip } = parsePagination(req.query, 20, 50);

    const [edges, total, myFollows] = await Promise.all([
      Follow.find({ targetUsernameLower: lower })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Follow.countDocuments({ targetUsernameLower: lower }),
      req.user
        ? Follow.find({ follower: req.user.id }, { targetUsernameLower: 1 }).lean()
        : Promise.resolve([]),
    ]);

    const followerIds = edges.map((e) => e.follower).filter(Boolean);
    const userDocs = followerIds.length
      ? await User.find({ _id: { $in: followerIds } })
          .select('username displayName bio avatar')
          .lean()
      : [];
    const byId = new Map(userDocs.map((u) => [String(u._id), u]));
    const mySet = new Set(myFollows.map((f) => f.targetUsernameLower));
    const myLower = req.user?.username.toLowerCase() || '';

    const users = edges.map((edge) => {
      const u = byId.get(String(edge.follower));
      const uname = u?.username || edge.followerUsername;
      const ul = uname.toLowerCase();
      return {
        username: uname,
        displayName: u?.displayName || '',
        bio: u?.bio || '',
        avatar: u?.avatar || '',
        isFollowing: mySet.has(ul),
        isSelf: Boolean(myLower && myLower === ul),
        followedAt: edge.createdAt,
      };
    });

    return res.json({
      users,
      page,
      hasMore: page * limit < total,
      total,
    });
  } catch (err) {
    return serverError(res, err);
  }
});

// GET /api/users/:username/following
router.get('/:username/following', optionalAuth, async (req, res) => {
  try {
    const handle = cleanHandle(req.params.username);
    if (!handle) return res.status(400).json({ message: 'Invalid username' });

    const targetUserDoc = await findUserByHandle(handle).select('_id').lean();
    if (!targetUserDoc) {
      return res.json({ users: [], page: 1, hasMore: false, total: 0 });
    }

    const { page, limit, skip } = parsePagination(req.query, 20, 50);

    const [edges, total, myFollows] = await Promise.all([
      Follow.find({ follower: targetUserDoc._id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Follow.countDocuments({ follower: targetUserDoc._id }),
      req.user
        ? Follow.find({ follower: req.user.id }, { targetUsernameLower: 1 }).lean()
        : Promise.resolve([]),
    ]);

    const lowers = edges.map((e) => e.targetUsernameLower);
    const userDocs = lowers.length
      ? await User.find({ usernameLower: { $in: lowers } })
          .select('username usernameLower displayName bio avatar')
          .lean()
      : [];
    const byLower = new Map(userDocs.map((u) => [u.usernameLower || u.username.toLowerCase(), u]));
    const mySet = new Set(myFollows.map((f) => f.targetUsernameLower));
    const myLower = req.user?.username.toLowerCase() || '';

    const users = edges.map((edge) => {
      const u = byLower.get(edge.targetUsernameLower);
      const uname = u?.username || edge.targetUsername;
      const ul = uname.toLowerCase();
      return {
        username: uname,
        displayName: u?.displayName || '',
        bio: u?.bio || '',
        avatar: u?.avatar || '',
        isFollowing: mySet.has(ul),
        isSelf: Boolean(myLower && myLower === ul),
        followedAt: edge.createdAt,
      };
    });

    return res.json({
      users,
      page,
      hasMore: page * limit < total,
      total,
    });
  } catch (err) {
    return serverError(res, err);
  }
});

// GET /api/users/:username/replies — replies authored by @username across all posts
router.get('/:username/replies', async (req, res) => {
  try {
    const handle = cleanHandle(req.params.username);
    if (!handle) return res.status(400).json({ message: 'Invalid username' });

    const { page, limit, skip } = parsePagination(req.query, 20, 50);
    const userRx = { $regex: `^${escapeRegExp(handle)}$`, $options: 'i' };

    const [rows, totalRows, authorDoc] = await Promise.all([
      Post.aggregate([
        { $match: { 'comments.username': userRx } },
        { $unwind: '$comments' },
        { $match: { 'comments.username': userRx } },
        { $sort: { 'comments.createdAt': -1 } },
        { $skip: skip },
        { $limit: limit },
        {
          $project: {
            _id: '$comments._id',
            text: '$comments.text',
            username: '$comments.username',
            createdAt: '$comments.createdAt',
            postId: '$_id',
            postAuthor: '$username',
            postText: '$text',
            postHasImage: {
              $gt: [{ $strLenCP: { $ifNull: ['$image', ''] } }, 0],
            },
          },
        },
      ]),
      Post.aggregate([
        { $match: { 'comments.username': userRx } },
        { $unwind: '$comments' },
        { $match: { 'comments.username': userRx } },
        { $count: 'total' },
      ]),
      findUserByHandle(handle).select('avatar displayName').lean(),
    ]);

    const total = totalRows[0]?.total || 0;
    const replies = rows.map((r) => ({
      _id: r._id,
      text: r.text,
      username: r.username,
      authorAvatar: authorDoc?.avatar || '',
      authorDisplayName: authorDoc?.displayName || '',
      createdAt: r.createdAt,
      postId: r.postId,
      postAuthor: r.postAuthor,
      postExcerpt: (r.postText || '').slice(0, 110),
      postHasImage: Boolean(r.postHasImage),
    }));

    return res.json({
      replies,
      page,
      hasMore: page * limit < total,
      total,
    });
  } catch (err) {
    return serverError(res, err);
  }
});

// GET /api/users/:username/likes — posts liked by this active account
router.get('/:username/likes', async (req, res) => {
  try {
    const handle = cleanHandle(req.params.username);
    if (!handle) return res.status(400).json({ message: 'Invalid username' });

    const targetUserDoc = await findUserByHandle(handle).select('_id').lean();
    if (!targetUserDoc) {
      return res.json({
        posts: [],
        page: 1,
        hasMore: false,
        total: 0,
        unavailable: true,
      });
    }

    const { page, limit, skip } = parsePagination(req.query, 10, 50);
    const filter = { likes: targetUserDoc._id };

    const [rawPosts, total] = await Promise.all([
      Post.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      Post.countDocuments(filter),
    ]);

    const posts = await attachAuthorMetaToPosts(rawPosts);
    return res.json({
      posts,
      page,
      hasMore: page * limit < total,
      total,
      unavailable: false,
    });
  } catch (err) {
    return serverError(res, err);
  }
});

module.exports = router;
