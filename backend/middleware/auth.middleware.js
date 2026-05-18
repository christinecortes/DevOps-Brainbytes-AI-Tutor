const jwt = require('jsonwebtoken');

const User = require(
  '../models/user.model'
);


// AUTH MIDDLEWARE
const authMiddleware = async (
  req,
  res,
  next
) => {
  try {

    let token;

    // CHECK AUTH HEADER
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith(
        'Bearer'
      )
    ) {

      token =
        req.headers.authorization.split(
          ' '
        )[1];
    }

    // NO TOKEN
    if (!token) {

      return res.status(401).json({
        success: false,
        message:
          'Not authorized'
      });
    }

    // VERIFY TOKEN
    const decoded =
      jwt.verify(
        token,
        process.env.JWT_SECRET
      );

    // GET USER
    req.user =
      await User.findById(
        decoded.id
      ).select('-password');

    // USER NOT FOUND
    if (!req.user) {

      return res.status(401).json({
        success: false,
        message:
          'User not found'
      });
    }

    next();

  } catch (error) {

    console.error(
      'Auth middleware error:',
      error
    );

    return res.status(401).json({
      success: false,
      message:
        'Not authorized'
    });
  }
};


module.exports = authMiddleware;