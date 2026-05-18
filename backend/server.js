require('dotenv').config();

const connectDB = require(
  './config/db'
);

const app = require('./app');

const PORT =
  process.env.PORT || 3000;


// CONNECT DATABASE
connectDB();


// START SERVER
app.listen(PORT, () => {

  console.log(
    `Server running on port ${PORT}`
  );
});