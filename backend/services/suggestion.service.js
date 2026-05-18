// GENERATE FOLLOW-UP SUGGESTIONS
const generateSuggestions = (
  category,
  questionType
) => {

  const suggestions = [];


  // MATH
  if (category === 'Math') {

    suggestions.push(
      'Would you like another math example?'
    );

    suggestions.push(
      'Do you want a step-by-step solution?'
    );
  }


  // SCIENCE
  if (category === 'Science') {

    suggestions.push(
      'Would you like a science experiment example?'
    );

    suggestions.push(
      'Do you want a simpler explanation?'
    );
  }


  // HISTORY
  if (category === 'History') {

    suggestions.push(
      'Would you like a historical timeline?'
    );

    suggestions.push(
      'Do you want another history example?'
    );
  }


  // GENERAL FOLLOW-UP
  suggestions.push(
    'Would you like a quiz question?'
  );

  suggestions.push(
    'Do you want a summarized explanation?'
  );


  return suggestions;
};


module.exports = generateSuggestions;