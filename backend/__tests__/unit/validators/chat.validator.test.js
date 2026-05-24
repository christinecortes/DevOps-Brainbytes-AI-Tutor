// Tests the express-validator chains for the chat routes:
// sendMessageValidator (body.text) and historyValidator (params.sessionId).
const { sendMessageValidator, historyValidator } = require('../../../validators/chat.validator');
const { validate } = require('../../helpers/validate');

describe('sendMessageValidator', () => {
  // A normal question should pass
  it('passes when text is a non-empty string within 1000 characters', async () => {
    const result = await validate(sendMessageValidator, { text: 'What is algebra?' });
    expect(result.isEmpty()).toBe(true);
  });

  // Empty string is explicitly rejected
  it('fails when text is an empty string', async () => {
    const result = await validate(sendMessageValidator, { text: '' });
    expect(result.isEmpty()).toBe(false);
    expect(result.array()).toEqual(
      expect.arrayContaining([expect.objectContaining({ msg: 'Message text is required' })])
    );
  });

  // Missing text field should fail
  it('fails when the text field is entirely absent', async () => {
    const result = await validate(sendMessageValidator, {});
    expect(result.isEmpty()).toBe(false);
  });

  // Text of exactly 1000 characters sits at the boundary and should pass
  it('passes when text is exactly 1000 characters', async () => {
    const result = await validate(sendMessageValidator, { text: 'a'.repeat(1000) });
    expect(result.isEmpty()).toBe(true);
  });

  // One character over the limit should fail
  it('fails when text exceeds 1000 characters', async () => {
    const result = await validate(sendMessageValidator, { text: 'a'.repeat(1001) });
    expect(result.isEmpty()).toBe(false);
  });
});

describe('historyValidator', () => {
  // A valid session ID in params should pass
  it('passes when sessionId param is a non-empty string', async () => {
    const result = await validate(historyValidator, {}, { sessionId: 'abc-123-def' });
    expect(result.isEmpty()).toBe(true);
  });

  // Empty sessionId should fail
  it('fails when sessionId param is an empty string', async () => {
    const result = await validate(historyValidator, {}, { sessionId: '' });
    expect(result.isEmpty()).toBe(false);
    expect(result.array()).toEqual(
      expect.arrayContaining([expect.objectContaining({ msg: 'Session ID is required' })])
    );
  });
});
