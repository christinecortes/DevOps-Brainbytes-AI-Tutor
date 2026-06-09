// ANALYZE USER SENTIMENT
const analyzeSentiment = (message) => {
  const t = message.toLowerCase();

  // FRUSTRATED
  if (
    t.includes('angry') ||
    t.includes('frustrated') ||
    t.includes('annoying') ||
    t.includes('hate') ||
    t.includes('stupid') ||
    t.includes('terrible') ||
    t.includes('awful') ||
    t.includes('ugh') ||
    t.includes('useless') ||
    t.includes('give up')
  )
    return 'Frustrated';

  // CONFUSED
  if (
    t.includes('confused') ||
    t.includes("don't understand") ||
    t.includes('dont understand') ||
    t.includes("don't get") ||
    t.includes('dont get') ||
    t.includes('no idea') ||
    t.includes("don't know") ||
    t.includes('dont know') ||
    t.includes('hard') ||
    t.includes('difficult') ||
    t.includes('not sure')
  )
    return 'Confused';

  // POSITIVE
  if (
    t.includes('thanks') ||
    t.includes('thank you') ||
    t.includes('great') ||
    t.includes('helpful') ||
    t.includes('awesome') ||
    t.includes('nice') ||
    t.includes('cool') ||
    t.includes('love it') ||
    t.includes('perfect') ||
    t.includes('amazing')
  )
    return 'Positive';

  return 'Neutral';
};

module.exports = analyzeSentiment;
