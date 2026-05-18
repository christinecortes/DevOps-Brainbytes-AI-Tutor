const crypto = require('crypto');


// GENERATE SESSION ID
const generateSessionId = () => {

  return crypto.randomUUID();
};


module.exports = generateSessionId;