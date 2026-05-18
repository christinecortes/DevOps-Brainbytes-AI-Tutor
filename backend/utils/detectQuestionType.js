const detectQuestionType = (message) => {

  const lowerMessage =
    message.toLowerCase();


  // DEFINITION QUESTIONS
  if (
    lowerMessage.includes('what is') ||
    lowerMessage.includes('define') ||
    lowerMessage.includes('meaning of')
  ) {
    return 'Definition';
  }


  // EXPLANATION QUESTIONS
  if (
    lowerMessage.includes('how') ||
    lowerMessage.includes('why') ||
    lowerMessage.includes('explain')
  ) {
    return 'Explanation';
  }


  // EXAMPLE QUESTIONS
  if (
    lowerMessage.includes('example') ||
    lowerMessage.includes('sample')
  ) {
    return 'Example';
  }


  return 'General';
};


module.exports = detectQuestionType;