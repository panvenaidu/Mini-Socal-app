const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const User = require('../models/User');
const Follow = require('../models/Follow');
const auth = require('../middleware/auth');
const { escapeRegExp } = require('../utils/validators');

const router = express.Router();

const USERNAME_REGEX = /^[A-Za-z0-9_.]{2,30}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function signToken(user) {
  return jwt.sign(
    { id: user._id, username: user.username, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '7d', algorithm: 'HS256' }
  );
}

function publicUser(user, extras = {}) {
  return {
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
    ...extras,
  };
}

async function getFollowCounts(user) {
  const lower = String(user.username || '').toLowerCase();
  const [followersCount, followingCount] = await Promise.all([
    Follow.countDocuments({ targetUsernameLower: lower }),
    Follow.countDocuments({ follower: user._id }),
  ]);
  return { followersCount, followingCount };
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { username, email, password } = req.body || {};

    if (
      typeof username !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string'
    ) {
      return res
        .status(400)
        .json({ message: 'Username, email and password required' });
    }

    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!USERNAME_REGEX.test(cleanUsername)) {
      return res.status(400).json({
        message:
          'Username must be 2-30 characters: letters, numbers, dots or underscores',
      });
    }

    if (cleanEmail.length > 254 || !EMAIL_REGEX.test(cleanEmail)) {
      return res.status(400).json({ message: 'Invalid email address' });
    }

    if (password.length < 8 || password.length > 128) {
      return res
        .status(400)
        .json({ message: 'Password must be 8-128 characters' });
    }

    const usernameLower = cleanUsername.toLowerCase();

    const existing = await User.findOne({
      $or: [
        { email: cleanEmail },
        { usernameLower },
        {
          username: {
            $regex: `^${escapeRegExp(cleanUsername)}$`,
            $options: 'i',
          },
        },
      ],
    });

    if (existing) {
      return res
        .status(409)
        .json({ message: 'Email or username already exists' });
    }

    const user = await User.create({
      username: cleanUsername,
      usernameLower,
      email: cleanEmail,
      password: await bcrypt.hash(password, 10),
    });

    return res
      .status(201)
      .json({ token: signToken(user), user: publicUser(user, { followersCount: 0, followingCount: 0 }) });
  } catch (err) {
    if (err && err.code === 11000) {
      return res
        .status(409)
        .json({ message: 'Email or username already exists' });
    }
    console.error(err);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== 'string' || typeof password !== 'string') {
      return res
        .status(400)
        .json({ message: 'Email and password required' });
    }

    const cleanEmail = email.trim().toLowerCase();
    if (cleanEmail.length > 254 || password.length > 128) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    const user = await User.findOne({ email: cleanEmail });
    const hash = user
      ? user.password
      : '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';
    const ok = await bcrypt.compare(password, hash);
    if (!user || !ok) {
      return res
        .status(401)
        .json({ message: 'Invalid email or password' });
    }

    const counts = await getFollowCounts(user);
    return res.json({ token: signToken(user), user: publicUser(user, counts) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

// GET /api/auth/me
router.get('/me', auth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.user.id)) {
      return res.status(401).json({ message: 'Invalid or expired token' });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const counts = await getFollowCounts(user);
    return res.json({ user: publicUser(user, counts) });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

module.exports = router;
