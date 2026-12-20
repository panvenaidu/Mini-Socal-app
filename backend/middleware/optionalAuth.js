const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Populates req.user when a valid Bearer token is present; silently continues as guest otherwise.
module.exports = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token || token.length > 4096) return next();

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],
    });
    const user = await User.findById(payload.id).select('username email').lean();
    if (user) {
      req.user = {
        id: user._id.toString(),
        username: user.username,
        email: user.email,
      };
    }
  } catch {
    // Ignore invalid/expired tokens on public endpoints
  }
  return next();
};
