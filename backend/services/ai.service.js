const detectQuestionType = require('../utils/detectQuestionType');
const detectSubject      = require('../utils/detectSubject');
const sentimentService   = require('./sentiment.service');
const suggestionService  = require('./suggestion.service');


// KNOWLEDGE BASE

const knowledgeBase = {

  // ---- MATH ----
  Math: {
    'what is algebra':
      'Algebra is a branch of mathematics that uses letters and symbols to represent numbers in equations. It lets us describe general rules like "x + 2 = 5" instead of just specific cases.',
    'what is geometry':
      'Geometry is the branch of math that studies shapes, sizes, angles, and the properties of space — points, lines, triangles, circles, and 3D solids.',
    'what is pi':
      'Pi (π) is a mathematical constant approximately equal to 3.14159. It is the ratio of a circle\'s circumference to its diameter — a value that stays the same for every circle.',
    'what is a fraction':
      'A fraction represents part of a whole. The top number (numerator) tells how many parts you have; the bottom number (denominator) tells how many equal parts the whole is divided into. Example: 3/4 means 3 out of 4 equal parts.',
    'what is a prime number':
      'A prime number is a whole number greater than 1 that can only be divided evenly by 1 and itself. The first few primes are 2, 3, 5, 7, 11, 13, 17, 19, 23.',
    'what is the pythagorean theorem':
      'The Pythagorean theorem states that in a right triangle, the square of the hypotenuse equals the sum of the squares of the other two sides: a² + b² = c².',
    'what is calculus':
      'Calculus is the math of change. It has two main branches: differential calculus (rates of change, like speed) and integral calculus (accumulation, like distance traveled).',
    'what is a variable':
      'A variable is a symbol — usually a letter like x or y — that stands in for a number we don\'t know yet or that can change.',
    'what is an equation':
      'An equation is a math statement saying two expressions are equal, joined by an "=" sign. Example: 2x + 3 = 11. Solving an equation means finding the value of the unknown.',
    'what is a percentage':
      'A percentage is a number expressed as a fraction of 100. The "%" symbol means "per hundred." Example: 25% means 25 out of 100, or 1/4.'
  },

  // ---- SCIENCE ----
  Science: {
    'what is gravity':
      'Gravity is the force of attraction between objects with mass. On Earth, it pulls everything toward the planet\'s center, which is why things fall down. It also keeps the Moon orbiting Earth and Earth orbiting the Sun.',
    'what is photosynthesis':
      'Photosynthesis is how plants make their own food. Using sunlight, water (from roots), and carbon dioxide (from the air), they produce glucose and release oxygen as a byproduct. Equation: 6 CO₂ + 6 H₂O + light → C₆H₁₂O₆ + 6 O₂.',
    'how do volcanoes erupt':
      'Volcanoes erupt when molten rock (magma), gases, and ash from deep inside Earth get pushed up through cracks in the crust. Pressure builds until the magma forces its way out as lava. The Philippines sits on the Pacific Ring of Fire, which is why we have active volcanoes like Mayon, Taal, and Pinatubo.',
    'what is an atom':
      'An atom is the smallest unit of a chemical element. It has a nucleus made of protons (positive) and neutrons (neutral), surrounded by electrons (negative). Atoms join together to form molecules.',
    'what is dna':
      'DNA (deoxyribonucleic acid) is the molecule that carries the genetic instructions for all living things. It\'s shaped like a twisted ladder — the famous "double helix" — and is found in the nucleus of every cell.',
    'what is evaporation':
      'Evaporation is when liquid water turns into water vapor (gas) without boiling. It happens when water molecules gain enough heat energy to escape into the air. You can see it when puddles dry up or wet clothes hung outside become dry.',
    'what is the water cycle':
      'The water cycle is the continuous movement of water on Earth: evaporation (water rises as vapor) → condensation (vapor forms clouds) → precipitation (rain or snow falls) → collection (water gathers in rivers, lakes, oceans) → and the cycle repeats.',
    'what is a cell':
      'A cell is the basic building block of all living things. Animal cells and plant cells share some parts (nucleus, mitochondria) but plants also have cell walls and chloroplasts. The human body contains trillions of cells.',
    'what is energy':
      'Energy is the ability to do work or cause change. It comes in many forms — kinetic (motion), potential (stored), thermal (heat), light, electrical, chemical — and can be transformed from one form to another but never created or destroyed (law of conservation of energy).'
  },

  // ---- HISTORY (Philippine focus) ----
  History: {
    'who is jose rizal':
      'Dr. José Rizal (1861–1896) is the national hero of the Philippines. He was a polymath — doctor, novelist, linguist, and reformer — whose novels "Noli Me Tángere" and "El Filibusterismo" exposed Spanish colonial abuses and inspired the Philippine Revolution. He was executed by firing squad at Bagumbayan (now Rizal Park) on December 30, 1896.',
    'who is andres bonifacio':
      'Andrés Bonifacio (1863–1897) is known as the "Father of the Philippine Revolution" and founder of the Katipunan, the secret revolutionary society that launched the armed revolt against Spain in 1896. Bonifacio Day is celebrated every November 30.',
    'who is emilio aguinaldo':
      'Emilio Aguinaldo (1869–1964) was the first President of the Philippines. He proclaimed Philippine independence from Spain on June 12, 1898 in Kawit, Cavite.',
    'who is lapu-lapu':
      'Lapu-Lapu was the chieftain of Mactan who, on April 27, 1521, defeated Ferdinand Magellan in the Battle of Mactan. He is regarded as the first Filipino to resist foreign invasion.',
    'when did the philippines gain independence':
      'The Philippines declared independence from Spain on June 12, 1898 in Kawit, Cavite, when General Emilio Aguinaldo unfurled the Philippine flag and "Lupang Hinirang" was played for the first time.',
    'when is philippine independence day':
      'Philippine Independence Day is June 12. It marks the 1898 declaration of independence from Spanish rule.',
    'what is the edsa revolution':
      'The EDSA People Power Revolution (February 22–25, 1986) was a peaceful four-day mass demonstration along Epifanio de los Santos Avenue (EDSA) that ended the 20-year rule of Ferdinand Marcos and restored democracy under Corazon Aquino. It became a worldwide model of nonviolent revolution.',
    'what is the katipunan':
      'The Katipunan (full name: Kataastaasang, Kagalanggalangang Katipunan ng mga Anak ng Bayan) was a secret revolutionary society founded by Andrés Bonifacio in 1892 to overthrow Spanish colonial rule.',
    'what is martial law':
      'Martial Law in the Philippines was declared by President Ferdinand Marcos on September 21, 1972 (Proclamation 1081). It lasted formally until 1981 and is remembered for press suppression, political detentions, and widespread human rights abuses.',
    'what is the capital of the philippines':
      'The capital of the Philippines is Manila, located on the island of Luzon. The broader urban region is Metro Manila (the National Capital Region).',
    'what is world war 2':
      'World War II (1939–1945) was a global conflict that involved most of the world\'s nations divided into the Allies and the Axis. The Philippines was occupied by Japan from 1942 to 1945; key events include the Bataan Death March (1942) and the Battle of Leyte Gulf (1944).'
  },

  // ---- GENERAL (definitions of broad subjects) ----
  General: {
    'what is math':
      'Math (Mathematics) is the study of numbers, shapes, patterns, and how they relate. Major branches include arithmetic, algebra, geometry, statistics, and calculus.',
    'what is science':
      'Science is the systematic study of the natural world through observation, experimentation, and testing hypotheses. Major branches: physics, chemistry, biology, and earth science.',
    'what is history':
      'History is the study of past human events using written records, artifacts, and oral traditions. It helps us understand how societies, cultures, and ideas have changed over time.',
    'what are general subjects':
      'General subjects are the foundational areas most students study: Math, Science, History, Language Arts, and the Arts. Together they build well-rounded learning.'
  }
};


// ALIAS / PHRASE NORMALIZATION

const PHRASE_REWRITES = [
  // Contractions
  [/\bwhats\b/g, 'what is'],
  [/\bwhat's\b/g, 'what is'],
  [/\bwho's\b/g, 'who is'],
  [/\bwhos\b/g, 'who is'],
  [/\bhows\b/g, 'how is'],
  [/\bhow's\b/g, 'how is'],

  // Synonyms for "what is"
  [/^tell me about /,    'what is '],
  [/^can you explain /,  'what is '],
  [/^explain /,          'what is '],
  [/^describe /,         'what is '],
  [/^define /,           'what is '],
  [/^what does (\w+) mean$/, 'what is $1'],

  // Synonyms for "who is" (people)
  [/^who was /,          'who is '],

  // Tagalog / Filipino sprinkles
  [/^sino si /,          'who is '],
  [/^ano ang /,          'what is '],
  [/^ano ba ang /,       'what is '],
];

// Aliases that map ONE token to a knowledge-base topic
// Used for "tell me about rizal" -> "who is jose rizal"
const NAME_ALIASES = {
  'rizal':           'who is jose rizal',
  'jose rizal':      'who is jose rizal',
  'bonifacio':       'who is andres bonifacio',
  'andres bonifacio':'who is andres bonifacio',
  'aguinaldo':       'who is emilio aguinaldo',
  'lapu lapu':       'who is lapu-lapu',
  'lapulapu':        'who is lapu-lapu',
  'edsa':            'what is the edsa revolution',
  'people power':    'what is the edsa revolution',
  'katipunan':       'what is the katipunan',
  'martial law':     'what is martial law',
  'photosynthesis':  'what is photosynthesis',
  'gravity':         'what is gravity',
  'pi':              'what is pi',
  'algebra':         'what is algebra',
  'geometry':        'what is geometry',
  'dna':             'what is dna',
  'water cycle':     'what is the water cycle',
};


// NORMALIZATION + FUZZY MATCH

const normalize = (q) =>
  q.toLowerCase()
   .trim()
   .replace(/[?!.,;:]+/g, ' ')
   .replace(/\s+/g, ' ')
   .trim();

const rewritePhrases = (text) => {
  let out = text;
  for (const [pattern, replacement] of PHRASE_REWRITES) {
    out = out.replace(pattern, replacement);
  }
  return out.trim();
};

// Try every alias key as a substring of the normalized question.
// Longest alias first -- so "andres bonifacio" wins over "bonifacio".
const aliasLookup = (normalized) => {
  const keys = Object.keys(NAME_ALIASES).sort((a, b) => b.length - a.length);
  for (const k of keys) {
    if (normalized.includes(k)) return NAME_ALIASES[k];
  }
  return null;
};

// Simple Levenshtein distance for fuzzy matching (small + dependency-free).
function levenshtein(a, b) {
  if (a === b) return 0;
  const al = a.length, bl = b.length;
  if (al === 0) return bl;
  if (bl === 0) return al;
  const dp = Array.from({ length: al + 1 }, () => new Array(bl + 1).fill(0));
  for (let i = 0; i <= al; i++) dp[i][0] = i;
  for (let j = 0; j <= bl; j++) dp[0][j] = j;
  for (let i = 1; i <= al; i++) {
    for (let j = 1; j <= bl; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[al][bl];
}

// Find the best knowledge-base key within a similarity threshold.
function fuzzyMatchKB(normalized) {
  let bestKey = null;
  let bestSubject = null;
  let bestScore = Infinity;
  for (const subject of Object.keys(knowledgeBase)) {
    for (const key of Object.keys(knowledgeBase[subject])) {
      // Exact substring is best
      if (normalized === key) return { subject, key, score: 0 };
      // Allow small edit distance (typos)
      const d = levenshtein(normalized, key);
      // Only consider if the edit distance is small relative to length
      // Threshold: up to 20% of the key length, minimum 2 edits.
      if (d <= Math.max(2, Math.floor(key.length * 0.2)) && d < bestScore) {
        bestScore = d;
        bestKey = key;
        bestSubject = subject;
      }
    }
  }
  return bestKey ? { subject: bestSubject, key: bestKey, score: bestScore } : null;
}

// Content-word match: pull the LAST meaningful word from the user's
// query (skipping stop words and emotional words) and see if it
// matches the keyword portion of a KB key. This lets a single noun
// like "evaporation" map to "what is evaporation".
const STOPWORDS = new Set([
  'what','is','the','a','an','do','does','how','why','tell','me','about',
  'who','was','were','can','you','define','explain','describe','i','am','im',
  'dont','don\'t','do','not','understand','confused','stuck','lost','frustrated',
  'help','this','that','it','please','of','for','to','on','in','at','with','and',
  'or','but','really','very','so','still','just','now','then'
]);

function contentWordMatch(normalized) {
  const words = normalized.split(/\s+/).filter(w => w && !STOPWORDS.has(w));
  if (words.length === 0) return null;
  for (const subject of Object.keys(knowledgeBase)) {
    for (const key of Object.keys(knowledgeBase[subject])) {
      // Treat the key as a set of content words
      const keyWords = key.split(/\s+/).filter(w => !STOPWORDS.has(w));
      if (keyWords.length === 0) continue;
      // For each user word, find a key word that either equals it or
      // is within a small edit distance (catches typos like
      // "theorm" -> "theorem"). All user words must match.
      const allFound = words.every(uw => {
        return keyWords.some(kw => {
          if (kw === uw) return true;
          if (Math.abs(kw.length - uw.length) > 3) return false;
          // Allow up to 2 edits for words ≥ 5 chars, 1 edit for shorter
          const limit = uw.length >= 5 ? 2 : 1;
          return levenshtein(uw, kw) <= limit;
        });
      });
      if (allFound) return { subject, key };
    }
  }
  return null;
}


// MATH ENGINE

function extractMathExpression(text) {
  // Strip the question phrasing and keep only math-ish characters.
  const stripped = text
    .toLowerCase()
    .replace(/what is|whats|what's|calculate|compute|solve|equals|=/g, ' ')
    .replace(/\bx\b/g, '*')   // "3 x 4" -> "3 * 4"
    .replace(/[^0-9+\-*/().%^ ]/g, ' ')
    .trim();

  // It must contain at least one operator between two numbers
  if (!/\d/.test(stripped)) return null;
  if (!/[+\-*/%^]/.test(stripped)) return null;

  // Collapse spaces
  const compact = stripped.replace(/\s+/g, '');
  return compact || null;
}

// Tiny shunting-yard-ish parser
function safeEvaluate(expression) {
  let i = 0;
  const s = expression;

  function parseNumber() {
    let start = i;
    while (i < s.length && /[0-9.]/.test(s[i])) i++;
    return parseFloat(s.slice(start, i));
  }

  function parsePrimary() {
    if (s[i] === '(') {
      i++;
      const val = parseExpression();
      if (s[i] === ')') i++;
      return val;
    }
    if (s[i] === '-') { i++; return -parsePrimary(); }
    if (s[i] === '+') { i++; return  parsePrimary(); }
    return parseNumber();
  }

  function parseExponent() {
    let left = parsePrimary();
    while (s[i] === '^') {
      i++;
      const right = parsePrimary();
      left = Math.pow(left, right);
    }
    return left;
  }

  function parseTerm() {
    let left = parseExponent();
    while (s[i] === '*' || s[i] === '/' || s[i] === '%') {
      const op = s[i++];
      const right = parseExponent();
      if (op === '*') left = left * right;
      else if (op === '/') {
        if (right === 0) throw new Error('division by zero');
        left = left / right;
      }
      else left = left % right;
    }
    return left;
  }

  function parseExpression() {
    let left = parseTerm();
    while (s[i] === '+' || s[i] === '-') {
      const op = s[i++];
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  const result = parseExpression();
  if (i !== s.length) throw new Error('unexpected character');
  return result;
}

function tryMath(originalText) {
  const expr = extractMathExpression(originalText);
  if (!expr) return null;

  // Refuse silly inputs like "12" alone
  if (!/[+\-*/%^]/.test(expr)) return null;

  try {
    const value = safeEvaluate(expr);
    const pretty = Number.isInteger(value)
      ? value
      : Math.round(value * 10000) / 10000;
    return `${expr.replace(/\*/g, ' × ').replace(/\//g, ' ÷ ').replace(/\+/g, ' + ').replace(/-/g, ' − ')} = ${pretty}`;
  } catch (e) {
    if (e.message === 'division by zero') {
      return 'You can\'t divide by zero — it\'s mathematically undefined.';
    }
    return null;
  }
}


// UNIT CONVERSIONS

const UNIT_FACTORS = {
  // length (relative to meter)
  km:    { base: 'length', factor: 1000 },
  m:     { base: 'length', factor: 1 },
  cm:    { base: 'length', factor: 0.01 },
  mm:    { base: 'length', factor: 0.001 },
  mi:    { base: 'length', factor: 1609.344 },
  mile:  { base: 'length', factor: 1609.344 },
  miles: { base: 'length', factor: 1609.344 },
  ft:    { base: 'length', factor: 0.3048 },
  feet:  { base: 'length', factor: 0.3048 },
  foot:  { base: 'length', factor: 0.3048 },
  in:    { base: 'length', factor: 0.0254 },
  inch:  { base: 'length', factor: 0.0254 },
  inches:{ base: 'length', factor: 0.0254 },

  // mass (relative to gram)
  kg:    { base: 'mass', factor: 1000 },
  g:     { base: 'mass', factor: 1 },
  mg:    { base: 'mass', factor: 0.001 },
  lb:    { base: 'mass', factor: 453.592 },
  lbs:   { base: 'mass', factor: 453.592 },
  pound: { base: 'mass', factor: 453.592 },
  pounds:{ base: 'mass', factor: 453.592 },
  oz:    { base: 'mass', factor: 28.3495 },
  ounce: { base: 'mass', factor: 28.3495 }
};

function tryUnitConversion(text) {
  const lower = text.toLowerCase();
  // patterns: "10 km to miles" / "10 km in miles" / "convert 10 km to miles"
  const match = lower.match(/(\d+(?:\.\d+)?)\s*([a-z]+)\s*(?:to|in|into)\s*([a-z]+)/);
  if (!match) return null;

  const value = parseFloat(match[1]);
  const fromU = match[2];
  const toU   = match[3];

  const from = UNIT_FACTORS[fromU];
  const to   = UNIT_FACTORS[toU];
  if (!from || !to || from.base !== to.base) return null;

  const result = (value * from.factor) / to.factor;
  const pretty = Math.round(result * 10000) / 10000;
  return `${value} ${fromU} = ${pretty} ${toU}`;
}

// Temperature: ° handled separately because it isn't a linear factor
function tryTemperature(text) {
  const lower = text.toLowerCase();
  const m = lower.match(/(-?\d+(?:\.\d+)?)\s*°?\s*([cf])\b.*?(?:to|in|into)\s*°?\s*([cf])/);
  if (!m) return null;
  const value = parseFloat(m[1]);
  const from = m[2], to = m[3];
  let result;
  if (from === to) result = value;
  else if (from === 'c' && to === 'f') result = (value * 9) / 5 + 32;
  else if (from === 'f' && to === 'c') result = ((value - 32) * 5) / 9;
  else return null;
  return `${value}°${from.toUpperCase()} = ${Math.round(result * 100) / 100}°${to.toUpperCase()}`;
}


// CONVERSATION MEMORY (follow-ups)

const FOLLOWUP_PATTERNS = [
  /^(tell me more|more|continue|go on|elaborate|details?)$/i,
  /^(another( one| example)?|one more|give me another)$/i,
  /^(why\??|how come\??|huh\??|really\??)$/i,
  /^(thanks?|thank you|salamat|ty)\b/i,
  /^(ok|okay|got it|i see|sige)\b/i
];

function detectFollowup(text) {
  const t = text.trim();
  for (const re of FOLLOWUP_PATTERNS) {
    if (re.test(t)) return true;
  }
  return false;
}

function getLastAIMessage(previousMessages) {
  if (!Array.isArray(previousMessages)) return null;
  for (let i = previousMessages.length - 1; i >= 0; i--) {
    if (previousMessages[i].sender === 'ai') return previousMessages[i];
  }
  return null;
}

function handleFollowup(userText, previousMessages) {
  const lower = userText.toLowerCase().trim();
  const lastAI = getLastAIMessage(previousMessages);

  // Pure thanks
  if (/^(thanks?|thank you|salamat|ty)\b/i.test(lower)) {
    return {
      response: "You're welcome! 😊 Want to keep going? Ask me anything else.",
      category: lastAI ? lastAI.category : 'General'
    };
  }

  // "ok" / "got it" -- acknowledge and invite next question
  if (/^(ok|okay|got it|i see|sige)\b/i.test(lower)) {
    return {
      response: 'Great! What would you like to explore next?',
      category: lastAI ? lastAI.category : 'General'
    };
  }

  // No prior context → can't truly follow up
  if (!lastAI) {
    return {
      response: "I don't have any earlier context yet. Could you ask the full question?",
      category: 'General'
    };
  }

  // "more" / "another example"
  const subject = lastAI.category || 'General';
  if (/^another|more|one more|give me another/i.test(lower)) {
    return {
      response: getAnotherExample(subject),
      category: subject
    };
  }

  // "why" / "really"
  return {
    response: `Building on what we just discussed (${subject}): the key idea is that everything in ${subject} connects through underlying patterns. Want me to dig into a specific part?`,
    category: subject
  };
}

function getAnotherExample(subject) {
  const examples = {
    Math: 'Here\'s another: if a pizza is cut into 8 slices and you eat 3, you\'ve eaten 3/8 of the pizza. As a percentage, that\'s 37.5%.',
    Science: 'Another example: when you breathe out on a cold day, your warm breath meets cold air and the water vapor condenses into tiny droplets — that\'s the same condensation step in the water cycle.',
    History: 'Another example: Apolinario Mabini, the "Brains of the Revolution," was the first Prime Minister of the Philippines and Aguinaldo\'s top adviser despite being paralyzed.',
    General: 'Here\'s a fresh angle: try connecting what you just learned to something in everyday life — that\'s the trick to making it stick.'
  };
  return examples[subject] || examples.General;
}


// SENTIMENT-SHAPED OPENINGS

const EMPATHY = {
  Frustrated: [
    'I hear you — this stuff can be genuinely tough. Let me make it simpler. ',
    'Totally fair to feel that way. Let\'s slow down and break it down. ',
    'Deep breath — every expert was once stuck on the same thing. '
  ],
  Confused: [
    'No worries, let\'s untangle this step by step. ',
    'You\'re not alone — this trips up a lot of students. Here\'s a clearer take: ',
    'Let\'s go gently. '
  ],
  Positive: [
    'Glad to hear that! ',
    'Love the energy. ',
    ''
  ]
};

function getOpening(sentiment) {
  const pool = EMPATHY[sentiment];
  if (!pool || pool.length === 0) return '';
  return pool[Math.floor(Math.random() * pool.length)];
}

// Catches sentiment cues the base sentiment.service misses, e.g.
// "dont" without apostrophe, "stuck", "lost", etc. We OR this with
// the base service's result so we never DOWNGRADE sentiment.
function refineSentiment(text, baseSentiment) {
  const t = text.toLowerCase();
  if (baseSentiment === 'Frustrated') return baseSentiment;
  if (/\b(stuck|lost|help|give up|cant|can\'t|hopeless|overwhelmed)\b/.test(t)) {
    return 'Frustrated';
  }
  if (baseSentiment === 'Confused') return baseSentiment;
  if (/\b(dont (get|understand)|do not understand|confusing|tricky)\b/.test(t)) {
    return 'Confused';
  }
  return baseSentiment;
}


// INTENT-AWARE FALLBACK

function intentFallback(subject, questionType, originalText) {
  // Pull a guessed topic out of the question. We strip BOTH
  // question phrasing AND emotional wrappers so a question like
  // "i dont understand evaporation" yields "evaporation".
  let topic = originalText
    .replace(/^(i (am )?(so )?)?(i dont|i do not|i can\'t|i cant|i am|im|i\'m)\s+/i, '')
    .replace(/\b(dont|do not|don\'t)\s+(get|understand|know)\b/gi, '')
    .replace(/\b(confused|stuck|lost|frustrated|tired|sleepy|help me)\b/gi, '')
    .replace(/^(what is|whats|what\'s|who is|who\'s|define|tell me about|explain|how does|why is|why does|example of|examples of)\s*/i, '')
    .replace(/[?.!]+$/g, '')
    .trim();

  // If we stripped too much, fall back to a generic phrase
  if (!topic || topic.length < 2) topic = 'this topic';

  const subjectName = subject === 'General' ? 'this area' : subject;

  if (questionType === 'Definition') {
    return `I don\'t have a stored definition for "${topic}" yet, but I can tell you it falls under ${subjectName}. Try asking it a different way, or ask about a related concept I might know.`;
  }
  if (questionType === 'Explanation') {
    return `Great "how/why" question about "${topic}". Here\'s a method that works for almost any explanation:\n1. State the situation clearly.\n2. Identify the main principle from ${subjectName}.\n3. Apply that principle step by step.\n4. Check the result against intuition.\nWant me to try this on a specific sub-topic?`;
  }
  if (questionType === 'Example') {
    return `I don\'t have a canned example for "${topic}" yet — but examples in ${subjectName} usually take this shape: pick a familiar situation, apply the rule, and verify the outcome. Tell me a setting (school, sports, cooking) and I\'ll try to build one.`;
  }
  return `That\'s an interesting question about "${topic}". I\'m still learning — try rephrasing, or ask about a specific concept you want broken down.`;
}


// MAIN ENTRY POINT

const generateResponse = async (question, previousMessages = []) => {
  try {
    const originalText = (question || '').toString();

    // Sentiment (always computed first so we can shape the reply)
    const baseSentiment = sentimentService(originalText);
    const sentiment     = refineSentiment(originalText, baseSentiment);
    const opening       = getOpening(sentiment);

    // Conversation memory: handle follow-up turns first
    if (detectFollowup(originalText)) {
      const fu = handleFollowup(originalText, previousMessages);
      return {
        subject:      fu.category,
        questionType: detectQuestionType(originalText),
        sentiment,
        response:     opening + fu.response,
        suggestions:  suggestionService(fu.category)
      };
    }

    // Math expression detection (highest priority)
    const mathAnswer = tryMath(originalText);
    if (mathAnswer) {
      return {
        subject:      'Math',
        questionType: 'Example',
        sentiment,
        response:     opening + mathAnswer,
        suggestions:  suggestionService('Math')
      };
    }

    // Unit / temperature conversions
    const temp = tryTemperature(originalText);
    if (temp) {
      return {
        subject: 'Science', questionType: 'Example', sentiment,
        response: opening + temp,
        suggestions: suggestionService('Science')
      };
    }
    const conv = tryUnitConversion(originalText);
    if (conv) {
      return {
        subject: 'Math', questionType: 'Example', sentiment,
        response: opening + conv,
        suggestions: suggestionService('Math')
      };
    }

    // Knowledge-base lookup with alias + fuzzy match
    let normalized = normalize(originalText);
    normalized = rewritePhrases(normalized);

    // First try the alias map
    const aliasedKey = aliasLookup(normalized);
    if (aliasedKey) {
      // find which subject owns that key
      for (const subj of Object.keys(knowledgeBase)) {
        if (knowledgeBase[subj][aliasedKey]) {
          return {
            subject: subj,
            questionType: detectQuestionType(originalText),
            sentiment,
            response: opening + knowledgeBase[subj][aliasedKey],
            suggestions: suggestionService(subj)
          };
        }
      }
    }

    // Then try exact + fuzzy KB match
    const fuzzy = fuzzyMatchKB(normalized);
    if (fuzzy) {
      return {
        subject: fuzzy.subject,
        questionType: detectQuestionType(originalText),
        sentiment,
        response: opening + knowledgeBase[fuzzy.subject][fuzzy.key],
        suggestions: suggestionService(fuzzy.subject)
      };
    }

    // Content-word match (e.g. single noun "evaporation" -> "what is evaporation")
    const cw = contentWordMatch(normalized);
    if (cw) {
      return {
        subject: cw.subject,
        questionType: detectQuestionType(originalText),
        sentiment,
        response: opening + knowledgeBase[cw.subject][cw.key],
        suggestions: suggestionService(cw.subject)
      };
    }

    // Intent-aware fallback
    const subject      = detectSubject(originalText);
    const questionType = detectQuestionType(originalText);
    return {
      subject,
      questionType,
      sentiment,
      response: opening + intentFallback(subject, questionType, originalText),
      suggestions: suggestionService(subject)
    };

  } catch (error) {
    console.error('AI service error:', error.message);
    return {
      subject: 'General',
      questionType: 'General',
      sentiment: 'Neutral',
      response: 'Something went wrong while generating a response. Please try again.',
      suggestions: []
    };
  }
};

module.exports = { generateResponse };
