const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema(
  {
    sessionId: {
      type: String,
      required: true,
      unique: true
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },

    title: {
      type: String,
      default: 'New Chat Session'
    },

    subject: {
      type: String,
      enum: [
        'Math',
        'Science',
        'History',
        'General'
      ],
      default: 'General'
    },

    lastActivity: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);


// INDEXES
sessionSchema.index({
  sessionId: 1
});

sessionSchema.index({
  userId: 1
});


const Session = mongoose.model(
  'Session',
  sessionSchema
);


module.exports = Session;