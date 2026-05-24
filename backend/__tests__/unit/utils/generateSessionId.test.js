// Tests the session ID generator for correct format and uniqueness.
const generateSessionId = require('../../../utils/generateSessionId');

describe('generateSessionId', () => {
  // Must return a non-empty string
  it('returns a non-empty string', () => {
    const id = generateSessionId();
    expect(typeof id).toBe('string');
    expect(id.length).toBeGreaterThan(0);
  });

  // Output should match the UUID v4 format
  it('returns a valid UUID v4 string', () => {
    const id = generateSessionId();
    const uuidV4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    expect(uuidV4.test(id)).toBe(true);
  });

  // 100 successive calls should all produce different values
  it('generates a unique ID on every call', () => {
    const ids = new Set(Array.from({ length: 100 }, generateSessionId));
    expect(ids.size).toBe(100);
  });
});
