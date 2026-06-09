// Tests for groq.service.js: API key guard, subject classification, answer generation,
// and conversation history role mapping. axios is mocked so no real Groq calls are made.
jest.mock('axios');
const axios = require('axios');
const { callGroq } = require('../../../services/groq.service');

const mockPost = (content) => ({
  data: { choices: [{ message: { content } }] },
});

beforeEach(() => {
  jest.clearAllMocks();
  process.env.GROQ_API_KEY = 'test-key';
});

afterEach(() => {
  delete process.env.GROQ_API_KEY;
});

describe('callGroq', () => {
  // Groq is optional — a missing API key disables the service without throwing
  it('returns null when GROQ_API_KEY is not set', async () => {
    delete process.env.GROQ_API_KEY;
    const result = await callGroq('What is photosynthesis?');
    expect(result).toBeNull();
    expect(axios.post).not.toHaveBeenCalled();
  });

  // Both classify and answer calls run in parallel and are combined into one result
  it('returns subject and text when both Groq calls succeed', async () => {
    axios.post
      .mockResolvedValueOnce(mockPost('Science'))
      .mockResolvedValueOnce(mockPost('Photosynthesis converts sunlight to energy.'));

    const result = await callGroq('What is photosynthesis?');

    expect(result).toEqual({
      subject: 'Science',
      text: 'Photosynthesis converts sunlight to energy.',
    });
  });

  // An unrecognized classification word falls back to General
  it('defaults subject to General when classification returns an unrecognized word', async () => {
    axios.post
      .mockResolvedValueOnce(mockPost('Biology'))
      .mockResolvedValueOnce(mockPost('A cell is the basic unit of life.'));

    const result = await callGroq('What is a cell?');

    expect(result.subject).toBe('General');
  });

  // AI messages in conversation history must arrive as the 'assistant' role in the Groq payload
  it('maps messages with sender "ai" to the "assistant" role in the Groq payload', async () => {
    axios.post
      .mockResolvedValueOnce(mockPost('Math'))
      .mockResolvedValueOnce(mockPost('Algebra uses variables to represent numbers.'));

    const previousMessages = [
      { sender: 'user', text: 'What is math?' },
      { sender: 'ai',   text: 'Math is the study of numbers.' },
    ];

    await callGroq('What is algebra?', previousMessages);

    // calls[0] = classifySubject, calls[1] = generateAnswer
    const body = axios.post.mock.calls[1][1];
    const assistantMsg = body.messages.find((m) => m.role === 'assistant');
    expect(assistantMsg).toBeDefined();
    expect(assistantMsg.content).toBe('Math is the study of numbers.');
  });

  // User messages in conversation history keep the 'user' role
  it('keeps sender "user" messages mapped to the "user" role', async () => {
    axios.post
      .mockResolvedValueOnce(mockPost('General'))
      .mockResolvedValueOnce(mockPost('Some answer.'));

    const previousMessages = [{ sender: 'user', text: 'Hello' }];

    await callGroq('What is gravity?', previousMessages);

    const body = axios.post.mock.calls[1][1];
    const userMsg = body.messages.find((m) => m.content === 'Hello');
    expect(userMsg.role).toBe('user');
  });
});
