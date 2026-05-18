require('dotenv').config();

const mongoose = require('mongoose');

const connectDB = require(
  '../config/db'
);


// CONNECT DATABASE BEFORE TESTS
beforeAll(async () => {

  await connectDB();
});


// CLOSE DATABASE AFTER TESTS
afterAll(async () => {

  await mongoose.connection.close();
});