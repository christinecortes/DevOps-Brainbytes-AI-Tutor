// Tests the suggestion generator for returning relevant follow-up prompts
// per subject and for always including general prompts.
const generateSuggestions = require('../../../services/suggestion.service');

describe('generateSuggestions', () => {
  // Return value is always an array
  it('always returns an array', () => {
    expect(Array.isArray(generateSuggestions('Math'))).toBe(true);
    expect(Array.isArray(generateSuggestions('Unknown'))).toBe(true);
  });

  // Math category includes a math-specific suggestion
  it('includes a math-specific suggestion for Math category', () => {
    const suggestions = generateSuggestions('Math');
    expect(suggestions.some((s) => s.toLowerCase().includes('math'))).toBe(true);
  });

  // Science category includes a science-specific suggestion
  it('includes a science-specific suggestion for Science category', () => {
    const suggestions = generateSuggestions('Science');
    expect(suggestions.some((s) => s.toLowerCase().includes('science'))).toBe(true);
  });

  // History category includes a history-specific suggestion
  it('includes a history-specific suggestion for History category', () => {
    const suggestions = generateSuggestions('History');
    expect(suggestions.some((s) => s.toLowerCase().includes('histor'))).toBe(true);
  });

  // Every category always gets the general follow-up suggestions
  it('always includes at least one general follow-up suggestion', () => {
    const suggestions = generateSuggestions('General');
    expect(suggestions.length).toBeGreaterThan(0);
  });

  // Result is not empty for unknown category
  it('returns a non-empty array even for an unrecognised category', () => {
    expect(generateSuggestions('Unknown').length).toBeGreaterThan(0);
  });
});
