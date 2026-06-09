// Tests intentFallback paths in ai.service.js.
// These only fire when Groq is unavailable, so callGroq is mocked to return null.
jest.mock('../../../services/groq.service');
const { callGroq } = require('../../../services/groq.service');
const { generateResponse } = require('../../../services/ai.service');

beforeEach(() => {
  jest.clearAllMocks();
  callGroq.mockResolvedValue(null);
});

describe('generateResponse — intentFallback paths (Groq unavailable)', () => {
  // "what is" questions with no KB match return a definition fallback
  it('returns a definition fallback for an unknown "what is" question', async () => {
    const result = await generateResponse('what is a supernova');
    expect(result.response).toMatch(/don.*t have a stored definition|rephrasing/i);
  });

  // "example" questions with no KB match return an example fallback
  it('returns an example fallback for an unknown "give me an example" question', async () => {
    const result = await generateResponse('give me an example of a black hole');
    expect(result.response).toMatch(/don.*t have an example|try asking/i);
  });

  // "how" questions with no KB match return an explanation fallback
  it('returns an explanation fallback for an unknown "how" question', async () => {
    const result = await generateResponse('how does a neutron star form');
    expect(result.response).toMatch(/good question|related concept/i);
  });

  // Completely unrecognized input returns the catch-all fallback
  it('returns a general fallback for a completely unrecognized question', async () => {
    const result = await generateResponse('zxqfjklwprm');
    expect(result.response).toMatch(/i don.*t have information|cover.*math|science|history/i);
  });
});
