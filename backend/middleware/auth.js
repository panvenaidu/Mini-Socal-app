const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Requires a valid Bearer JWT for a user that still exists.
module.exports = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token || token.length > 4096) {
    return res.status(401).json({ message: 'Login required' });
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],
    });
    const user = await User.findById(payload.id).select('username email').lean();
    if (!user) return res.status(401).json({ message: 'Invalid or expired token' });
    req.user = { id: user._id.toString(), username: user.username, email: user.email };
    return next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
};
