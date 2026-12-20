const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    username: {
      type: String,
      required: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
  },
  { timestamps: true }
);

const postSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    username: {
      type: String,
      required: true,
    },
    // A post needs text OR an image (enforced in the route), so neither
    // field is individually required here.
    text: {
      type: String,
      default: '',
      trim: true,
      maxlength: 1000,
    },
    image: {
      type: String,
      default: '',
      trim: true,
    },
    editedAt: {
      type: Date,
      default: null,
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    comments: [commentSchema],
  },
  { timestamps: true }
);

// Feed queries sort newest-first; author profile queries filter by username.
postSchema.index({ createdAt: -1 });
postSchema.index({ username: 1, createdAt: -1 });

module.exports = mongoose.model('Post', postSchema);
