// Tests the sentiment analyser for correct emotion classification across all
// sentiment categories and edge cases.
const analyzeSentiment = require('../../../services/sentiment.service');

describe('analyzeSentiment — Frustrated', () => {
  // Direct "frustrated" keyword
  it('returns Frustrated when message contains "frustrated"', () => {
    expect(analyzeSentiment('I am so frustrated')).toBe('Frustrated');
  });

  // "hate" keyword
  it('returns Frustrated when message contains "hate"', () => {
    expect(analyzeSentiment('I hate this subject')).toBe('Frustrated');
  });

  // "give up" phrase
  it('returns Frustrated for "give up" phrase', () => {
    expect(analyzeSentiment('I want to give up')).toBe('Frustrated');
  });

  // "ugh" interjection
  it('returns Frustrated for "ugh"', () => {
    expect(analyzeSentiment('Ugh this is annoying')).toBe('Frustrated');
  });

  // "useless" keyword
  it('returns Frustrated when message contains "useless"', () => {
    expect(analyzeSentiment('This feels useless')).toBe('Frustrated');
  });
});

describe('analyzeSentiment — Confused', () => {
  // Direct "confused" keyword
  it('returns Confused when message contains "confused"', () => {
    expect(analyzeSentiment("I'm confused about this topic")).toBe('Confused');
  });

  // "don't understand" phrase
  it('returns Confused for "don\'t understand"', () => {
    expect(analyzeSentiment("I don't understand photosynthesis")).toBe('Confused');
  });

  // "difficult" keyword
  it('returns Confused when message contains "difficult"', () => {
    expect(analyzeSentiment('This is really difficult')).toBe('Confused');
  });

  // "no idea" phrase
  it('returns Confused for "no idea"', () => {
    expect(analyzeSentiment('I have no idea what this means')).toBe('Confused');
  });

  // "not sure" phrase
  it('returns Confused for "not sure"', () => {
    expect(analyzeSentiment("I'm not sure about this")).toBe('Confused');
  });
});

describe('analyzeSentiment — Positive', () => {
  // "thanks" keyword
  it('returns Positive when message contains "thanks"', () => {
    expect(analyzeSentiment('Thanks, that was helpful!')).toBe('Positive');
  });

  // "awesome" keyword
  it('returns Positive when message contains "awesome"', () => {
    expect(analyzeSentiment('That is awesome!')).toBe('Positive');
  });

  // "thank you" phrase
  it('returns Positive for "thank you"', () => {
    expect(analyzeSentiment('Thank you so much')).toBe('Positive');
  });

  // "perfect" keyword
  it('returns Positive when message contains "perfect"', () => {
    expect(analyzeSentiment('That explanation was perfect')).toBe('Positive');
  });
});

describe('analyzeSentiment — Neutral', () => {
  // Plain factual question has no sentiment
  it('returns Neutral for a neutral factual question', () => {
    expect(analyzeSentiment('What is pi?')).toBe('Neutral');
  });

  // Empty string defaults to Neutral
  it('returns Neutral for an empty string', () => {
    expect(analyzeSentiment('')).toBe('Neutral');
  });
});
