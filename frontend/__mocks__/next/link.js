const React = require('react');
// Passes href from the Link wrapper down to the child <a> so links are findable by href in tests
function Link({ href, children }) {
  return React.cloneElement(children, { href });
}
module.exports = Link;
module.exports.default = Link;
