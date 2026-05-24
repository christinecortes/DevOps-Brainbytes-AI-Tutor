module.exports = {
  testEnvironment: 'node',
  testTimeout: 30000,
  resetMocks: true,
  maxWorkers: 1,
  setupFiles: ['<rootDir>/__tests__/env.js'],
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
  testPathIgnorePatterns: [
    "/node_modules/",
    "__tests__/helpers/",
    "__tests__/env.js"
  ]
};