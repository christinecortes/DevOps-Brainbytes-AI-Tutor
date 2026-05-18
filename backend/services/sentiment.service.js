// ANALYZE USER SENTIMENT
const analyzeSentiment = (
  message
) => {

  const lowerMessage =
    message.toLowerCase();


  // FRUSTRATED
  if (
    lowerMessage.includes('angry') ||
    lowerMessage.includes('frustrated') ||
    lowerMessage.includes('annoying') ||
    lowerMessage.includes('hate')
  ) {
    return 'Frustrated';
  }


  // CONFUSED
  if (
    lowerMessage.includes('confused') ||
    lowerMessage.includes(
      "don't understand"
    ) ||
    lowerMessage.includes('hard') ||
    lowerMessage.includes('difficult')
  ) {
    return 'Confused';
  }


  // POSITIVE
  if (
    lowerMessage.includes('thanks') ||
    lowerMessage.includes('great') ||
    lowerMessage.includes('helpful')
  ) {
    return 'Positive';
  }


  return 'Neutral';
};


module.exports = analyzeSentiment;