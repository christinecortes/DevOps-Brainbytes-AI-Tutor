// Currently not really in use

const mongoose = require('mongoose');

const learningMaterialSchema =
  new mongoose.Schema(
    {
      subject: {
        type: String,
        required: true,
        enum: [
          'Math',
          'Science',
          'History',
          'General'
        ]
      },

      topic: {
        type: String,
        required: true,
        trim: true
      },

      content: {
        type: String,
        required: true
      },

      difficultyLevel: {
        type: String,
        enum: [
          'Beginner',
          'Intermediate',
          'Advanced'
        ],
        default: 'Beginner'
      },

      tags: [
        {
          type: String
        }
      ]
    },
    {
      timestamps: true
    }
  );


// INDEXES
learningMaterialSchema.index({
  subject: 1,
  topic: 1
});


const LearningMaterial =
  mongoose.model(
    'LearningMaterial',
    learningMaterialSchema
  );


module.exports = LearningMaterial;