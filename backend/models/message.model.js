const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: true,
      trim: true
    },

    sender: {
      type: String,
      enum: ['user', 'ai'],
      required: true
    },

    sessionId: {
      type: String,
      required: true,
      index: true
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },

    category: {
      type: String,
      enum: [
        'Math',
        'Science',
        'History',
        'General'
      ],
      default: 'General'
    },

    questionType: {
      type: String,
      enum: [
        'Definition',
        'Explanation',
        'Example',
        'General'
      ],
      default: 'General'
    },

    sentiment: {
      type: String,
      enum: [
        'Positive',
        'Neutral',
        'Confused',
        'Frustrated'
      ],
      default: 'Neutral'
    },

    read: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);


// INDEXES
messageSchema.index({
  sessionId: 1,
  createdAt: 1
});

messageSchema.index({
  userId: 1
});


const Message = mongoose.model(
  'Message',
  messageSchema
);


module.exports = Message;