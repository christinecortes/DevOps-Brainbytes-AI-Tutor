// Tests for the Groq integration layer in ai.service.js.
// groq.service is mocked so no real API calls are made.
jest.mock('../../../services/groq.service');
const { callGroq } = require('../../../services/groq.service');
const { generateResponse } = require('../../../services/ai.service');

beforeEach(() => jest.clearAllMocks());

describe('generateResponse — Groq primary path', () => {
  it('calls Groq for questions not in the knowledge base', async () => {
    callGroq.mockResolvedValue({
      subject: 'Science',
      text: 'Quantum entanglement links two particles so measuring one instantly affects the other, regardless of distance.',
    });
    const result = await generateResponse('explain quantum entanglement');
    expect(callGroq).toHaveBeenCalledTimes(1);
    expect(result.response).toContain('Quantum entanglement links two particles');
  });

  it('uses the subject label returned by Groq', async () => {
    callGroq.mockResolvedValue({
      subject: 'Science',
      text: 'Quantum entanglement is a phenomenon.',
    });
    const result = await generateResponse('explain quantum entanglement');
    expect(result.subject).toBe('Science');
  });

  // When Groq skips the label, subject defaults to General
  it('defaults subject to General when Groq returns a null subject', async () => {
    callGroq.mockResolvedValue({ subject: null, text: 'Dark matter is an unseen mass.' });
    const result = await generateResponse('explain dark matter');
    expect(result.subject).toBe('General');
  });

  it('returns the correct response shape from the Groq path', async () => {
    callGroq.mockResolvedValue({
      subject: 'General',
      text: 'Blockchain is a distributed ledger technology.',
    });
    const result = await generateResponse('what is blockchain');
    expect(result).toHaveProperty('subject');
    expect(result).toHaveProperty('questionType');
    expect(result).toHaveProperty('sentiment');
    expect(result).toHaveProperty('response');
  });

  it('passes previous messages to Groq for conversation context', async () => {
    callGroq.mockResolvedValue({
      subject: 'Science',
      text: 'DNA replication uses helicase to unwind the double helix.',
    });
    const previousMessages = [
      { sender: 'user', text: 'What is DNA?' },
      { sender: 'ai', text: 'DNA is a double-helix molecule that carries genetic information.' },
    ];
    await generateResponse('how does replication work?', previousMessages);
    expect(callGroq).toHaveBeenCalledWith('how does replication work?', previousMessages);
  });
});

describe('generateResponse — Groq fallback behavior', () => {
  it('falls back to rule-based response when Groq throws an error', async () => {
    callGroq.mockRejectedValue(new Error('API rate limit exceeded'));
    const result = await generateResponse('explain quantum entanglement');
    expect(typeof result.response).toBe('string');
    expect(result.response.length).toBeGreaterThan(0);
  });

  it('falls back to rule-based response when Groq returns null (no API key)', async () => {
    callGroq.mockResolvedValue(null);
    const result = await generateResponse('explain quantum entanglement');
    expect(result.response).toMatch(/i don't have information|try asking/i);
  });

  it('does not call Groq for greetings', async () => {
    await generateResponse('hi');
    expect(callGroq).not.toHaveBeenCalled();
  });

  it('does not call Groq for math expressions', async () => {
    await generateResponse('2 + 2');
    expect(callGroq).not.toHaveBeenCalled();
  });

  it('does not call Groq when the knowledge base has the answer', async () => {
    await generateResponse('what is photosynthesis');
    expect(callGroq).not.toHaveBeenCalled();
  });

  it('does not call Groq for unit conversions', async () => {
    await generateResponse('convert 10 km to miles');
    expect(callGroq).not.toHaveBeenCalled();
  });

  it('does not call Groq for goodbyes', async () => {
    await generateResponse('bye');
    expect(callGroq).not.toHaveBeenCalled();
  });
});
