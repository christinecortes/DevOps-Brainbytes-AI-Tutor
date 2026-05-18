// BUILD CONTEXT PROMPT
const buildContextPrompt = (
  previousMessages = []
) => {

  if (
    !previousMessages ||
    previousMessages.length === 0
  ) {
    return '';
  }

  // LAST 5 MESSAGES ONLY
  const recentMessages =
    previousMessages.slice(-5);

  let contextPrompt =
    'Previous Conversation:\n';


  recentMessages.forEach(
    (message) => {

      contextPrompt +=
        `${message.sender}: ${message.text}\n`;
    }
  );


  return contextPrompt;
};


module.exports =
  buildContextPrompt;