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
    displayName: {
      type: String,
      default: '',
      trim: true,
      maxlength: 50,
    },
    bio: {
      type: String,
      default: '',
      trim: true,
      maxlength: 280,
    },
    location: {
      type: String,
      default: '',
      trim: true,
      maxlength: 60,
    },
    website: {
      type: String,
      default: '',
      trim: true,
      maxlength: 180,
    },
    avatar: {
      type: String,
      default: '',
      trim: true,
    },
    coverImage: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { timestamps: true }
);

userSchema.pre('validate', function setUsernameLower(next) {
  if (typeof this.username === 'string') {
    this.usernameLower = this.username.trim().toLowerCase();
  }
  next();
});

module.exports = mongoose.model('User', userSchema);
