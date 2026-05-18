const mongoose = require('mongoose');


// CONNECT TO MONGODB
const connectDB = async () => {

  try {

    const conn =
      await mongoose.connect(
        process.env.MONGO_URI,
        {
          useNewUrlParser: true,
          useUnifiedTopology: true
        }
      );

    console.log(
      `MongoDB Connected: ${conn.connection.host}`
    );

  } catch (error) {

    console.error(
      'MongoDB connection failed:',
      error.message
    );

    // DO NOT EXIT DURING TESTS
    if (
      process.env.NODE_ENV !== 'test'
    ) {

      process.exit(1);
    }

    throw error;
  }
};


module.exports = connectDB;