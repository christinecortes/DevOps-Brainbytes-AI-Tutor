// Runs before the test framework (setupFiles). Redirects all tests to the
// isolated test database so production data is never touched, and ensures
// JWT_SECRET is always defined for unit tests that don't load dotenv.
process.env.MONGO_URI = 'mongodb://localhost:27017/brainbytes_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'brainbytes_test_secret';
process.env.NODE_ENV = 'test';
