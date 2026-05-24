// Clears every collection in the active mongoose connection.
// Call in beforeEach of integration test suites for a clean slate.
const mongoose = require('mongoose');

const clearCollections = async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
};

module.exports = { clearCollections };
