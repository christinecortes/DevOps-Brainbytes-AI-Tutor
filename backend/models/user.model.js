const mongoose = require('mongoose');

const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: true,
      minlength: 6
    },

    preferredSubjects: [
      {
        type: String,
        enum: [
          'Math',
          'Science',
          'History',
          'General'
        ]
      }
    ],

    avatarEmoji: {
      type: String,
      default: '🦊',
      trim: true
    },

    dailyMinutesGoal: {
      type: Number,
      default: 30,
      min: 1,
      max: 1440
    },

    studyGoals: {
      type: String,
      default: '',
      trim: true,
      maxlength: 240
    },

    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user'
    },

    isGuest: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);


// HASH PASSWORD BEFORE SAVE
userSchema.pre(
  'save',
  async function (next) {

    if (!this.isModified('password')) {
      return next();
    }

    const salt =
      await bcrypt.genSalt(10);

    this.password =
      await bcrypt.hash(
        this.password,
        salt
      );

    next();
  }
);


// COMPARE PASSWORD METHOD
userSchema.methods.comparePassword =
  async function (password) {

    return await bcrypt.compare(
      password,
      this.password
    );
  };


const User = mongoose.model(
  'User',
  userSchema
);


module.exports = User;