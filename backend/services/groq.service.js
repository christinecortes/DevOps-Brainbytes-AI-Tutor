const axios = require('axios');

const VALID_SUBJECTS = new Set(['Math', 'Science', 'History', 'General']);

// Classification prompt: deterministic, returns only the subject word
const CLASSIFY_PROMPT =
  'You are a subject classifier for a student tutoring app. ' +
  'Given a student question, respond with exactly one word — the subject category. ' +
  'Categories:\n' +
  '  Math    — numbers, arithmetic, algebra, geometry, calculus, statistics, equations, proofs\n' +
  '  Science — biology, chemistry, physics, earth science, space, nature, experiments\n' +
  '  History — historical events, historical figures, wars, revolutions, governments, past civilizations\n' +
  '  General — anything that does not clearly fit the above\n' +
  'Respond with only the category word. No punctuation. No explanation.';

// Answer prompt: focused on producing a clear educational response
const ANSWER_PROMPT =
  'You are BrainBytes, a friendly educational AI assistant for Filipino students. ' +
  'You specialize in Math, Science, Philippine History, and general academic topics. ' +
  'Keep answers concise, clear, and educational — 2 to 4 sentences unless the topic needs more detail. ' +
  'Do not repeat the question back to the student. ' +
  'Always respond in plain text only — no markdown, no asterisks, no bold, no bullet points, no headers.';

const post = (messages, temperature, max_tokens) =>
  axios.post(
    'https://api.groq.com/openai/v1/chat/completions',
    { model: 'llama-3.3-70b-versatile', messages, max_tokens, temperature },
    {
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      timeout: 8000,
    }
  );

// Classify question into exactly one of the four subjects
const classifySubject = async (question) => {
  const messages = [
    { role: 'system', content: CLASSIFY_PROMPT },
    { role: 'user', content: question },
  ];
  const res = await post(messages, 0, 10);
  const word = res.data.choices[0].message.content.trim();
  return VALID_SUBJECTS.has(word) ? word : 'General';
};

// Generate the educational answer
const generateAnswer = async (question, previousMessages = []) => {
  const messages = [
    { role: 'system', content: ANSWER_PROMPT },
    ...previousMessages.slice(-4).map((m) => ({
      role: m.sender === 'user' ? 'user' : 'assistant',
      content: m.text,
    })),
    { role: 'user', content: question },
  ];
  const res = await post(messages, 0.5, 300);
  return res.data.choices[0].message.content.trim();
};

// Run classification and answer generation in parallel to avoid added latency
const callGroq = async (question, previousMessages = []) => {
  if (!process.env.GROQ_API_KEY) return null;

  const [subject, text] = await Promise.all([
    classifySubject(question),
    generateAnswer(question, previousMessages),
  ]);

  return { subject, text };
};

module.exports = { callGroq };
