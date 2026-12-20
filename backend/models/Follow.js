const mongoose = require('mongoose');

/**
 * Normalized follow edge between an active User (`follower`) and a handle
 * (`targetUsernameLower`), allowing follows to work cleanly for both active
 * User documents and imported legacy post authors without creating fake users.
 */
const followSchema = new mongoose.Schema(
  {
    follower: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    followerUsername: {
      type: String,
      required: true,
      trim: true,
    },
    targetUsername: {
      type: String,
      required: true,
      trim: true,
    },
    targetUsernameLower: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    targetUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
  },
  { timestamps: true }
);

followSchema.index({ follower: 1, targetUsernameLower: 1 }, { unique: true });

module.exports = mongoose.model('Follow', followSchema);
