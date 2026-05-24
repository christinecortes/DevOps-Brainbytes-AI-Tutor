// Tests the subject classifier for correct topic detection from message text.
const detectSubject = require('../../../utils/detectSubject');

describe('detectSubject', () => {
  // Math keywords
  it('returns Math when message contains "math"', () => {
    expect(detectSubject('What is math?')).toBe('Math');
  });

  it('returns Math when message contains "algebra"', () => {
    expect(detectSubject('Explain algebra to me')).toBe('Math');
  });

  it('returns Math when message contains "equation"', () => {
    expect(detectSubject('How do I solve this equation?')).toBe('Math');
  });

  it('returns Math when message contains "calculus"', () => {
    expect(detectSubject('What is calculus used for?')).toBe('Math');
  });

  // Science keywords
  it('returns Science when message contains "science"', () => {
    expect(detectSubject('Tell me about science')).toBe('Science');
  });

  it('returns Science when message contains "biology"', () => {
    expect(detectSubject('What is biology?')).toBe('Science');
  });

  it('returns Science when message contains "physics"', () => {
    expect(detectSubject('Explain physics concepts')).toBe('Science');
  });

  // History keywords
  it('returns History when message contains "history"', () => {
    expect(detectSubject('I like history')).toBe('History');
  });

  it('returns History when message contains "war"', () => {
    expect(detectSubject('What caused the war?')).toBe('History');
  });

  // No recognised keyword defaults to General
  it('returns General when no subject keywords are found', () => {
    expect(detectSubject('Hi there')).toBe('General');
  });

  // Case-insensitive matching
  it('is case-insensitive for keyword matching', () => {
    expect(detectSubject('ALGEBRA is hard')).toBe('Math');
  });
});
