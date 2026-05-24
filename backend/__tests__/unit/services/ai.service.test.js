// Tests the AI service's rule-based response generation end-to-end.
// No mocking needed — the service is purely rule-based with no external calls.
const { generateResponse } = require('../../../services/ai.service');

describe('generateResponse — greetings and goodbyes', () => {
  // "hi" must trigger greeting logic, not a KB lookup
  it('responds to "hi" with a greeting and subject General', async () => {
    const result = await generateResponse('hi');
    expect(result.subject).toBe('General');
    expect(result.response).toMatch(/hello|hi|hey|brainbytes/i);
  });

  // "hello" should also be recognised as a greeting
  it('responds to "hello" with a greeting', async () => {
    const result = await generateResponse('hello');
    expect(result.response).toMatch(/hello|hi|hey|brainbytes/i);
  });

  // "bye" triggers goodbye response
  it('responds to "bye" with a farewell message', async () => {
    const result = await generateResponse('bye');
    expect(result.response).toMatch(/goodbye|see you|take care/i);
  });
});

describe('generateResponse — math calculations', () => {
  // Basic addition should be evaluated and returned
  it('evaluates "2 + 2" and returns 4', async () => {
    const result = await generateResponse('2 + 2');
    expect(result.subject).toBe('Math');
    expect(result.response).toContain('4');
  });

  // Division by zero should return an explanatory message
  it('handles division by zero gracefully', async () => {
    const result = await generateResponse('10 / 0');
    expect(result.response).toMatch(/undefined|zero/i);
  });
});

describe('generateResponse — knowledge base lookup', () => {
  // Exact alias "pi" maps to the pi KB entry
  it('returns the pi definition when input is exactly "pi"', async () => {
    const result = await generateResponse('pi');
    expect(result.subject).toBe('Math');
    expect(result.response).toMatch(/3\.14159|ratio|circumference/i);
  });

  // "pip" must NOT fuzzy-match "pi" (3-char words require exact match)
  it('does not return the pi definition for "pip"', async () => {
    const result = await generateResponse('pip');
    expect(result.response).not.toMatch(/3\.14159/);
  });

  // "philippines" must resolve to the correct History entry, not pi
  it('returns Philippines info for "philippines" rather than pi', async () => {
    const result = await generateResponse('philippines');
    expect(result.subject).toBe('History');
    expect(result.response).toMatch(/archipelago|southeast asia/i);
  });

  // Photosynthesis lookup
  it('returns a photosynthesis explanation for "what is photosynthesis"', async () => {
    const result = await generateResponse('what is photosynthesis');
    expect(result.subject).toBe('Science');
    expect(result.response).toMatch(/plant|glucose|oxygen/i);
  });

  // Rizal alias lookup
  it('returns Jose Rizal information for the alias "rizal"', async () => {
    const result = await generateResponse('rizal');
    expect(result.subject).toBe('History');
    expect(result.response).toMatch(/jose rizal|national hero/i);
  });
});

describe('generateResponse — unit conversion', () => {
  // km to miles conversion
  it('converts 10 km to miles correctly', async () => {
    const result = await generateResponse('convert 10 km to miles');
    expect(result.response).toMatch(/6\.2137|6\.214/);
  });
});

describe('generateResponse — pure emotion handling', () => {
  // Pure frustration should NOT append a KB-not-found fallback
  it('does not append a "no info" message to a pure emotion expression', async () => {
    const result = await generateResponse('I am frustrated');
    expect(result.response).not.toMatch(/i don't have information about/i);
  });

  // Sentiment for a frustrated message should be Frustrated
  it('detects Frustrated sentiment for "I am so frustrated"', async () => {
    const result = await generateResponse('I am so frustrated');
    expect(result.sentiment).toBe('Frustrated');
  });
});

describe('generateResponse — fallback', () => {
  // Unknown topic should still return a string (not throw)
  it('returns a non-empty fallback string for an unrecognised input', async () => {
    const result = await generateResponse('zxqfjklwprm');
    expect(typeof result.response).toBe('string');
    expect(result.response.length).toBeGreaterThan(0);
  });

  // Response object always has required shape
  it('always returns subject, questionType, sentiment, and response fields', async () => {
    const result = await generateResponse('random input xyz');
    expect(result).toHaveProperty('subject');
    expect(result).toHaveProperty('questionType');
    expect(result).toHaveProperty('sentiment');
    expect(result).toHaveProperty('response');
  });
});
