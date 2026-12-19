const express = require('express');
const mongoose = require('mongoose');

const Post = require('../models/Post');
const auth = require('../middleware/auth');

const router = express.Router();

const MAX_TEXT_LENGTH = 1000;
const MAX_COMMENT_LENGTH = 500;
// ~2.8MB of characters; a 2MB image is ~2.67M chars once base64-encoded.
const MAX_IMAGE_LENGTH = Math.floor(2.8 * 1024 * 1024);


const DATA_IMAGE_REGEX =
  /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\s]+$/i;

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isValidId(id) {
  return mongoose.isValidObjectId(id);
}

function serverError(res, err) {
  console.error(err);
  return res.status(500).json({ message: 'Internal server error' });
}

// GET /api/posts?page=1&limit=10&sort=latest|foryou&author=<username>
router.get('/', async (req, res) => {
  try {
    const parsedPage = parseInt(req.query.page, 10);
    const parsedLimit = parseInt(req.query.limit, 10);

    const page = Number.isNaN(parsedPage) ? 1 : Math.min(1000, Math.max(1, parsedPage));
    const limit = Number.isNaN(parsedLimit)
      ? 10
      : Math.min(50, Math.max(1, parsedLimit));
    const skip = (page - 1) * limit;
    const sort = req.query.sort === 'foryou' ? 'foryou' : 'latest';

    const filter = {};
    if (typeof req.query.author === 'string' && req.query.author.trim() && req.query.author.trim().length <= 30) {
      // Exact username match, case-insensitive.
      filter.username = {
        $regex: `^${escapeRegExp(req.query.author.trim())}$`,
        $options: 'i',
      };
    }

    let posts;
    let total;

    if (sort === 'foryou') {
      // Rank by engagement: likes * 2 + comments * 3, newest wins ties.
      [posts, total] = await Promise.all([
        Post.aggregate([
          { $match: filter },
          {
            $addFields: {
              score: {
                $add: [
                  { $multiply: [{ $size: { $ifNull: ['$likes', []] } }, 2] },
                  {
                    $multiply: [
                      { $size: { $ifNull: ['$comments', []] } },
                      3,
                    ],
                  },
                ],
              },
            },
          },
          { $sort: { score: -1, createdAt: -1 } },
          { $skip: skip },
          { $limit: limit },
          { $project: { score: 0 } },
        ]),
        Post.countDocuments(filter),
      ]);
    } else {
      [posts, total] = await Promise.all([
        Post.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
        Post.countDocuments(filter),
      ]);
    }

    return res.json({
      posts,
      page,
      hasMore: page * limit < total,
      total,
    });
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
      if (cleanImage.length > MAX_IMAGE_LENGTH) {
        return res
          .status(413)
          .json({ message: 'Image too large (max ~2MB)' });
      }

      let isAllowedImage = DATA_IMAGE_REGEX.test(cleanImage);
      if (!isAllowedImage) {
        try {
          const url = new URL(cleanImage);
          const host = url.hostname.toLowerCase();
          const privateHost =
            host === 'localhost' || host.endsWith('.local') ||
            /^(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|0\.)/.test(host) ||
            host === '::1' || host.startsWith('[');
          isAllowedImage =
            url.protocol === 'https:' && !url.username && !url.password && !privateHost;
        } catch { isAllowedImage = false; }
      }

      if (!isAllowedImage) {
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

    return res.status(201).json(post);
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

    // Try to add the like first: this only matches if the post exists AND
    // the user hasn't liked it yet. If it doesn't match, either the post is
    // missing or the user already liked it, so try removing the like.
    // Both steps are single atomic updates, so concurrent toggles can't
    // duplicate a like or lose an update.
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

    return res.json(post);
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

    return res.status(201).json(post);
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
      return res.json({ message: 'Post deleted' });
    }

    // Not deleted: either it doesn't exist, or it isn't ours.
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

    return res.json(updated);
  } catch (err) {
    return serverError(res, err);
  }
});

module.exports = router;
