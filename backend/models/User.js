const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 2,
      maxlength: 30,
    },
    // Lowercased copy of username used to enforce case-insensitive
    // uniqueness (so "Aarav" and "aarav" cannot both register).
    //
    // sparse: true so legacy production users who don't have this field yet
    // don't collide on a shared null/missing value when the unique index is
    // built. Uniqueness is still enforced for every document that has the
    // field, and the pre-validate hook below fills it in on any save.
    usernameLower: {
      type: String,
      lowercase: true,
      trim: true,
      unique: true,
      sparse: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
  },
  { timestamps: true }
);

// Keep usernameLower in sync on every create/save, so existing code paths
// that only set `username` still get case-insensitive uniqueness, and legacy
// users get the field backfilled the next time their document is saved.
userSchema.pre('validate', function setUsernameLower(next) {
  if (typeof this.username === 'string') {
    this.usernameLower = this.username.trim().toLowerCase();
  }
  next();
});

module.exports = mongoose.model('User', userSchema);
