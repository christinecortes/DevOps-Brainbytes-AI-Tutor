module.exports = {
  testEnvironment: 'node',
  testTimeout: 30000,
  resetMocks: true,
  maxWorkers: 1,
  setupFiles: ['<rootDir>/__tests__/env.js'],
  setupFilesAfterEnv: ['<rootDir>/tests/setup.js'],
  testPathIgnorePatterns: [
    '/node_modules/',
    '__tests__/helpers/',
    '__tests__/env.js',
  ],
  // Coverage is collected when running `npm run test:coverage` (--coverage flag)
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'json-summary'],
  collectCoverageFrom: [
    'controllers/**/*.js',
    'services/**/*.js',
    'utils/**/*.js',
    'validators/**/*.js',
    'middleware/**/*.js',
    '!**/node_modules/**',
  ],
};