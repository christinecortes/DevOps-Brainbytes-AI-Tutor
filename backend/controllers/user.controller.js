const User = require(
  '../models/user.model.js'
);


// GET USER PROFILE
const getProfile = async (
  req,
  res
) => {
  try {

    const user =
      await User.findById(
        req.user.id
      ).select('-password');

    if (!user) {

      return res.status(404).json({
        success: false,
        message:
          'User not found'
      });
    }

    return res.status(200).json({
      success: true,
      user
    });

  } catch (error) {

    console.error(
      'Get profile error:',
      error
    );

    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};


// UPDATE USER PROFILE
const updateProfile = async (
  req,
  res
) => {
  try {

    const {
      name,
      preferredSubjects,
      avatarEmoji,
      dailyMinutesGoal,
      studyGoals
    } = req.body;

    const user =
      await User.findById(
        req.user.id
      );

    if (!user) {

      return res.status(404).json({
        success: false,
        message:
          'User not found'
      });
    }

    // UPDATE FIELDS
    if (name) {
      user.name = name;
    }

    if (preferredSubjects) {
      user.preferredSubjects =
        preferredSubjects;
    }

    if (avatarEmoji !== undefined) {
      user.avatarEmoji = avatarEmoji;
    }

    if (dailyMinutesGoal !== undefined) {
      user.dailyMinutesGoal = dailyMinutesGoal;
    }

    if (studyGoals !== undefined) {
      user.studyGoals = studyGoals;
    }

    await user.save();

    return res.status(200).json({
      success: true,
      user
    });

  } catch (error) {

    console.error(
      'Update profile error:',
      error
    );

    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};


module.exports = {
  getProfile,
  updateProfile
};