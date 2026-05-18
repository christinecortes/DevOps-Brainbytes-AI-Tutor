const detectSubject = (message) => {

  const lowerMessage =
    message.toLowerCase();


  // MATH
  if (
    lowerMessage.includes('math') ||
    lowerMessage.includes('algebra') ||
    lowerMessage.includes('geometry') ||
    lowerMessage.includes('equation') ||
    lowerMessage.includes('calculus')
  ) {
    return 'Math';
  }


  // SCIENCE
  if (
    lowerMessage.includes('science') ||
    lowerMessage.includes('biology') ||
    lowerMessage.includes('chemistry') ||
    lowerMessage.includes('physics')
  ) {
    return 'Science';
  }


  // HISTORY
  if (
    lowerMessage.includes('history') ||
    lowerMessage.includes('war') ||
    lowerMessage.includes('civilization') ||
    lowerMessage.includes('ancient')
  ) {
    return 'History';
  }


  return 'General';
};


module.exports = detectSubject;