// Tests the question-type classifier for correct mapping of phrasing to category.
const detectQuestionType = require('../../../utils/detectQuestionType');

describe('detectQuestionType', () => {
  // "what is" maps to Definition
  it('returns Definition for a "what is" question', () => {
    expect(detectQuestionType('What is algebra?')).toBe('Definition');
  });

  // "define" also maps to Definition
  it('returns Definition for a "define" question', () => {
    expect(detectQuestionType('Define photosynthesis')).toBe('Definition');
  });

  // "meaning of" maps to Definition
  it('returns Definition for a "meaning of" question', () => {
    expect(detectQuestionType('What is the meaning of pi?')).toBe('Definition');
  });

  // "how" maps to Explanation
  it('returns Explanation for a "how" question', () => {
    expect(detectQuestionType('How does gravity work?')).toBe('Explanation');
  });

  // "why" maps to Explanation
  it('returns Explanation for a "why" question', () => {
    expect(detectQuestionType('Why does the Earth orbit the Sun?')).toBe('Explanation');
  });

  // "explain" maps to Explanation
  it('returns Explanation for an "explain" question', () => {
    expect(detectQuestionType('Explain the water cycle')).toBe('Explanation');
  });

  // "example" maps to Example
  it('returns Example for an "example" question', () => {
    expect(detectQuestionType('Give me an example of a prime number')).toBe('Example');
  });

  // Unrecognized phrasing falls through to General
  it('returns General for a question with no recognizable type keyword', () => {
    expect(detectQuestionType('Tell me something interesting')).toBe('General');
  });

  // Empty string falls through to General
  it('returns General for an empty string', () => {
    expect(detectQuestionType('')).toBe('General');
  });
});
