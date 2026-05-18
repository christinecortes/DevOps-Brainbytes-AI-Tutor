// FORMAT AI RESPONSE
const formatAIResponse = (
  response
) => {

  if (!response) {
    return '';
  }

  // REMOVE EXTRA SPACES
  let formattedResponse =
    response.trim();

  // REMOVE MULTIPLE NEWLINES
  formattedResponse =
    formattedResponse.replace(
      /\n{3,}/g,
      '\n\n'
    );

  return formattedResponse;
};


module.exports = formatAIResponse;