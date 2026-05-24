// Runs an array of express-validator chains against a synthetic request object
// so validator rules can be tested in isolation without spinning up a server.
const { validationResult } = require('express-validator');

const validate = async (validators, body = {}, params = {}) => {
  const req = { body, params, query: {}, headers: {} };
  await Promise.all(validators.map((v) => v.run(req)));
  return validationResult(req);
};

module.exports = { validate };
