// Tests the AI service's rule-based response generation end-to-end.
// No imports are mocked here — Groq short-circuits without an API key in most paths.
const { generateResponse } = require('../../../services/ai.service');

describe('generateResponse — greetings and goodbyes', () => {
  // Greeting words go through the conversational path, not the knowledge base
  it('responds to "hi" with a greeting and subject General', async () => {
    const result = await generateResponse('hi');
    expect(result.subject).toBe('General');
    expect(result.response).toMatch(/hello|hi|hey|brainbytes/i);
  });

  // Multiple greeting forms are all recognized
  it('responds to "hello" with a greeting', async () => {
    const result = await generateResponse('hello');
    expect(result.response).toMatch(/hello|hi|hey|brainbytes/i);
  });

  // Goodbye words return a farewell message
  it('responds to "bye" with a farewell message', async () => {
    const result = await generateResponse('bye');
    expect(result.response).toMatch(/goodbye|see you|take care/i);
  });
});

describe('generateResponse — math calculations', () => {
  // Simple arithmetic expressions are evaluated and the result returned
  it('evaluates "2 + 2" and returns 4', async () => {
    const result = await generateResponse('2 + 2');
    expect(result.subject).toBe('Math');
    expect(result.response).toContain('4');
  });

  // Division by zero returns an explanation rather than a calculation error
  it('handles division by zero gracefully', async () => {
    const result = await generateResponse('10 / 0');
    expect(result.response).toMatch(/undefined|zero/i);
  });
});

describe('generateResponse — knowledge base lookup', () => {
  // Questions matching a KB entry return the stored answer directly
  it('returns a photosynthesis explanation for "what is photosynthesis"', async () => {
    const result = await generateResponse('what is photosynthesis');
    expect(result.subject).toBe('Science');
    expect(result.response).toMatch(/plant|glucose|oxygen/i);
  });
});

describe('generateResponse — unit conversion', () => {
  // Unit conversion expressions are parsed and calculated inline
  it('converts 10 km to miles correctly', async () => {
    const result = await generateResponse('convert 10 km to miles');
    expect(result.response).toMatch(/6\.2137|6\.214/);
  });
});

describe('generateResponse — pure emotion handling', () => {
  // Pure emotional messages skip the KB and fallback pipeline entirely
  it('does not append a "no info" message to a pure emotion expression', async () => {
    const result = await generateResponse('I am frustrated');
    expect(result.response).not.toMatch(/i don't have information about/i);
  });

  // Frustration words in the message are reflected in the sentiment field
  it('detects Frustrated sentiment for "I am so frustrated"', async () => {
    const result = await generateResponse('I am so frustrated');
    expect(result.sentiment).toBe('Frustrated');
  });
});

describe('generateResponse — fallback', () => {
  // Unrecognized input always returns a string — the service never throws
  it('returns a non-empty fallback string for an unrecognised input', async () => {
    const result = await generateResponse('zxqfjklwprm');
    expect(typeof result.response).toBe('string');
    expect(result.response.length).toBeGreaterThan(0);
  });

  // Every response includes the four required fields regardless of input
  it('always returns subject, questionType, sentiment, and response fields', async () => {
    const result = await generateResponse('random input xyz');
    expect(result).toHaveProperty('subject');
    expect(result).toHaveProperty('questionType');
    expect(result).toHaveProperty('sentiment');
    expect(result).toHaveProperty('response');
  });
});

describe('generateResponse — math operations', () => {
  // Non-zero division is evaluated and the correct quotient returned
  it('evaluates non-zero division and returns the correct result', async () => {
    const result = await generateResponse('10 / 2');
    expect(result.subject).toBe('Math');
    expect(result.response).toContain('5');
  });

  // Modulo expressions are evaluated and the remainder returned
  it('evaluates modulo operations and returns the remainder', async () => {
    const result = await generateResponse('10 % 3');
    expect(result.subject).toBe('Math');
    expect(result.response).toContain('1');
  });

  // Malformed math expressions are handled gracefully without crashing
  it('handles an expression with unbalanced parentheses without throwing', async () => {
    const result = await generateResponse('5+3)');
    expect(typeof result.response).toBe('string');
    expect(result.response.length).toBeGreaterThan(0);
  });
});

describe('generateResponse — temperature conversion', () => {
  // Celsius to Fahrenheit conversion is detected and computed
  it('converts Celsius to Fahrenheit and returns a Science response', async () => {
    const result = await generateResponse('convert 100c to f');
    expect(result.subject).toBe('Science');
    expect(result.response).toMatch(/212/);
  });

  // Fahrenheit to Celsius conversion is detected and computed
  it('converts Fahrenheit to Celsius', async () => {
    const result = await generateResponse('convert 32f to c');
    expect(result.subject).toBe('Science');
    expect(result.response).toMatch(/0/);
  });

  // Same-unit conversion returns the original value unchanged
  it('handles same-unit temperature conversion', async () => {
    const result = await generateResponse('convert 100c to c');
    expect(result.subject).toBe('Science');
    expect(result.response).toMatch(/100/);
  });
});

describe('generateResponse — follow-up handling', () => {
  // "thanks" gets an acknowledgment rather than a topic answer
  it('responds with a welcome message when the user says thanks', async () => {
    const result = await generateResponse('thanks');
    expect(result.response).toMatch(/you.*re welcome|want to keep going/i);
  });

  // "okay" gets an encouraging prompt to continue the session
  it('responds with an encouraging message when the user says okay', async () => {
    const result = await generateResponse('okay');
    expect(result.response).toMatch(/great|what would you like/i);
  });

  // Follow-up with no previous AI messages asks the user to rephrase
  it('returns a no-context prompt when there are no previous AI messages', async () => {
    const result = await generateResponse('tell me more', [
      { sender: 'user', text: 'What is gravity?' },
    ]);
    expect(result.response).toMatch(/don.*t have any earlier context|ask the full question/i);
  });

  // "why?" with a previous AI reply prompts the user to narrow down the topic
  it('returns a "dig deeper" prompt for a why? follow-up with AI context', async () => {
    const result = await generateResponse('why?', [
      { sender: 'ai', text: 'Gravity is the force of attraction.', category: 'Science' },
    ]);
    expect(result.response).toMatch(/dig deeper|clarify/i);
  });
});

describe('generateResponse — sentiment refinement', () => {
  // Words like "stuck" are detected as Frustrated even when the base sentiment is Neutral
  it('refines Neutral base sentiment to Frustrated when text contains "stuck"', async () => {
    const result = await generateResponse('I am stuck');
    expect(result.sentiment).toBe('Frustrated');
  });

  // Words like "tricky" are detected as Confused even when the base sentiment is Neutral
  it('refines Neutral base sentiment to Confused when text contains "tricky"', async () => {
    const result = await generateResponse('this is tricky');
    expect(result.sentiment).toBe('Confused');
  });
});

describe('generateResponse — unknown questions', () => {
  // Questions outside the KB always produce a response — Groq or the rule-based fallback
  it('returns a non-empty response for an unknown "what is" question', async () => {
    const result = await generateResponse('what is a supernova');
    expect(typeof result.response).toBe('string');
    expect(result.response.length).toBeGreaterThan(0);
  });

  // Same guarantee applies to example-type questions outside the KB
  it('returns a non-empty response for an unknown "give me an example" question', async () => {
    const result = await generateResponse('give me an example of a black hole');
    expect(typeof result.response).toBe('string');
    expect(result.response.length).toBeGreaterThan(0);
  });
});

describe('generateResponse — outer error catch', () => {
  beforeAll(() => jest.spyOn(console, 'error').mockImplementation(() => {}));
  afterAll(() => jest.restoreAllMocks());

  // A completely unexpected runtime error is caught and returns a safe fallback message
  it('catches an unexpected internal error and returns a safe error response', async () => {
    const evil = new Proxy(
      {},
      {
        get: () => {
          throw new Error('forced internal error');
        },
      }
    );
    const result = await generateResponse(evil);
    expect(result.response).toMatch(/something went wrong/i);
    expect(result.subject).toBe('General');
  });
});
