module.exports = {
  testEnvironment: 'node',
  testTimeout: 30000,
  resetMocks: true,
  // env.js runs before the test framework so MONGO_URI is overridden
  // before tests/setup.js calls connectDB()
  setupFiles: ['<rootDir>/__tests__/env.js'],
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
};