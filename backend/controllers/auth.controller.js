const jwt = require('jsonwebtoken');

const User = require('../models/user.model.js');


// GENERATE JWT TOKEN
const generateToken = (userId) => {

  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    {
      expiresIn: '7d'
    }
  );
};


// REGISTER USER
const register = async (req, res) => {
  try {

    const {
      name,
      email,
      password,
      preferredSubjects
    } = req.body;

    // CHECK EXISTING USER
    const existingUser =
      await User.findOne({ email });

    if (existingUser) {

      return res.status(400).json({
        success: false,
        message:
          'Email already registered'
      });
    }

    // CREATE USER
    const user = await User.create({
      name,
      email,
      password,
      preferredSubjects
    });

    // GENERATE TOKEN
    const token =
      generateToken(user._id);

    return res.status(201).json({
      success: true,
      token,

      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        preferredSubjects: user.preferredSubjects,
        avatarEmoji: user.avatarEmoji,
        dailyMinutesGoal: user.dailyMinutesGoal,
        studyGoals: user.studyGoals
      }
    });

  } catch (error) {

    console.error(
      'Register error:',
      error
    );

    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};


// LOGIN USER
const login = async (req, res) => {
  try {

    const { email, password } =
      req.body;

    // FIND USER
    const user =
      await User.findOne({ email });

    if (!user) {

      return res.status(401).json({
        success: false,
        message:
          'Invalid credentials'
      });
    }

    // VERIFY PASSWORD
    const isMatch =
      await user.comparePassword(
        password
      );

    if (!isMatch) {

      return res.status(401).json({
        success: false,
        message:
          'Invalid credentials'
      });
    }

    // GENERATE TOKEN
    const token =
      generateToken(user._id);

    return res.status(200).json({
      success: true,
      token,

      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        preferredSubjects: user.preferredSubjects,
        avatarEmoji: user.avatarEmoji,
        dailyMinutesGoal: user.dailyMinutesGoal,
        studyGoals: user.studyGoals
      }
    });

  } catch (error) {

    console.error(
      'Login error:',
      error
    );

    return res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};


module.exports = {
  register,
  login
};