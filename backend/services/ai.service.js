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
      'A percentage is a number expressed as a fraction of 100. The "%" symbol means "per hundred." Example: 25% means 25 out of 100, or 1/4.',
    'what is statistics':
      'Statistics is the branch of math that deals with collecting, organizing, and interpreting data. It helps us find patterns and draw conclusions from numbers.',
    'what is probability':
      'Probability measures how likely an event is to happen. It ranges from 0 (impossible) to 1 (certain). Example: the probability of flipping heads on a fair coin is 1/2, or 50%.',
    'what is a quadratic equation':
      'A quadratic equation is a polynomial equation of the form ax² + bx + c = 0, where a, b, and c are constants and a ≠ 0. It can have two solutions, one solution, or no real solutions.',
    'what is the mean':
      'The mean is the average of a set of numbers. You find it by adding all the values and dividing by how many there are. Example: the mean of 2, 4, 6 is (2+4+6)/3 = 4.',
    'what is the median':
      'The median is the middle value when a set of numbers is arranged in order. If there is an even count, the median is the average of the two middle values.',
    'what is the mode':
      'The mode is the value that appears most often in a data set. A data set can have one mode, more than one mode, or no mode at all.',
    'what is a square root':
      'The square root of a number is a value that, when multiplied by itself, gives the original number. Example: the square root of 9 is 3, because 3 × 3 = 9. Written as √9 = 3.',
    'what is an exponent':
      'An exponent tells you how many times to multiply a number by itself. Example: 2³ means 2 × 2 × 2 = 8. The number being multiplied is the base; the small raised number is the exponent.',
    'what is a ratio':
      'A ratio compares two quantities. Example: a ratio of 3:1 means for every 3 of the first thing, there is 1 of the second. Ratios are used in maps, recipes, and scales.',
    'what is a negative number':
      'A negative number is any number less than zero, written with a minus sign (−). On a number line, negative numbers are to the left of zero. They represent things like temperature below zero or debt.'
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
      'The water cycle is the continuous movement of water on Earth: evaporation (water rises as vapor), condensation (vapor forms clouds), precipitation (rain or snow falls), collection (water gathers in rivers, lakes, oceans), and the cycle repeats.',
    'what is a cell':
      'A cell is the basic building block of all living things. Animal cells and plant cells share some parts (nucleus, mitochondria) but plants also have cell walls and chloroplasts. The human body contains trillions of cells.',
    'what is energy':
      'Energy is the ability to do work or cause change. It comes in many forms — kinetic (motion), potential (stored), thermal (heat), light, electrical, chemical — and can be transformed from one form to another but never created or destroyed (law of conservation of energy).',
    'what is force':
      'Force is a push or pull on an object. It can change an object\'s speed, direction, or shape. Newton\'s second law says force equals mass times acceleration (F = ma). Force is measured in Newtons.',
    'what is speed':
      'Speed is the distance an object travels per unit of time. Formula: speed = distance ÷ time. Example: traveling 60 km in 1 hour is a speed of 60 km/h.',
    'what is velocity':
      'Velocity is speed with a specific direction. Example: "60 km/h heading north" is a velocity. Two cars going the same speed but in opposite directions have different velocities.',
    'what are newtons laws':
      'Newton\'s three laws of motion: First law — an object at rest stays at rest unless acted on by a force. Second law — force equals mass times acceleration (F = ma). Third law — for every action, there is an equal and opposite reaction.',
    'what is the periodic table':
      'The periodic table organizes all known chemical elements by their atomic number (number of protons). Elements are arranged in rows (periods) and columns (groups). Elements in the same group share similar chemical properties.',
    'what is a chemical reaction':
      'A chemical reaction is a process where substances (reactants) are transformed into new substances (products). Signs of a reaction include color change, gas production, temperature change, or light. Example: burning wood is a chemical reaction.',
    'what is the solar system':
      'The solar system consists of the Sun and everything that orbits it: 8 planets, dwarf planets, moons, asteroids, and comets. The planets in order from the Sun are: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune.',
    'what is respiration':
      'Cellular respiration is how living cells convert glucose and oxygen into energy (ATP), releasing carbon dioxide and water. The simplified equation: C₆H₁₂O₆ + 6 O₂ → 6 CO₂ + 6 H₂O + energy.',
    'what is climate change':
      'Climate change refers to long-term shifts in global temperatures and weather patterns. While some is natural, since the 1800s human activities — especially burning fossil fuels — have been the main driver, trapping heat in the atmosphere.'
  },

  // ---- HISTORY (Philippine focus) ----
  History: {
    'who is jose rizal':
      'Dr. Jose Rizal (1861-1896) is the national hero of the Philippines. He was a doctor, novelist, and reformer whose novels "Noli Me Tangere" and "El Filibusterismo" exposed Spanish colonial abuses and inspired the Philippine Revolution. He was executed at Bagumbayan (now Rizal Park) on December 30, 1896.',
    'who is andres bonifacio':
      'Andres Bonifacio (1863-1897) is known as the Father of the Philippine Revolution and founder of the Katipunan, the secret society that launched the armed revolt against Spain in 1896. Bonifacio Day is celebrated every November 30.',
    'who is emilio aguinaldo':
      'Emilio Aguinaldo (1869-1964) was the first President of the Philippines. He proclaimed Philippine independence from Spain on June 12, 1898 in Kawit, Cavite.',
    'who is lapu-lapu':
      'Lapu-Lapu was the chieftain of Mactan who, on April 27, 1521, defeated Ferdinand Magellan in the Battle of Mactan. He is regarded as the first Filipino to resist foreign invasion.',
    'when did the philippines gain independence':
      'The Philippines declared independence from Spain on June 12, 1898 in Kawit, Cavite, when General Emilio Aguinaldo unfurled the Philippine flag and Lupang Hinirang was played for the first time.',
    'when is philippine independence day':
      'Philippine Independence Day is June 12. It marks the 1898 declaration of independence from Spanish rule.',
    'what is the edsa revolution':
      'The EDSA People Power Revolution (February 22-25, 1986) was a peaceful four-day demonstration along Epifanio de los Santos Avenue that ended the 20-year rule of Ferdinand Marcos and restored democracy under Corazon Aquino. It became a worldwide model of nonviolent revolution.',
    'what is the katipunan':
      'The Katipunan was a secret revolutionary society founded by Andres Bonifacio in 1892 to overthrow Spanish colonial rule. Its full name: Kataastaasang, Kagalanggalangang Katipunan ng mga Anak ng Bayan.',
    'what is martial law':
      'Martial Law in the Philippines was declared by President Ferdinand Marcos on September 21, 1972. It lasted formally until 1981 and is remembered for press suppression, political detentions, and widespread human rights abuses.',
    'what is the capital of the philippines':
      'The capital of the Philippines is Manila, located on the island of Luzon. The broader urban region is Metro Manila (the National Capital Region).',
    'what is world war 2':
      'World War II (1939-1945) was a global conflict between the Allies and the Axis powers. The Philippines was occupied by Japan from 1942 to 1945; key events include the Bataan Death March (1942) and the Battle of Leyte Gulf (1944).',
    'who is apolinario mabini':
      'Apolinario Mabini (1864-1903) was a lawyer, philosopher, and statesman known as the "Brains of the Revolution." Despite being paralyzed, he served as the first Prime Minister of the Philippines and was President Aguinaldo\'s chief adviser.',
    'what is the battle of mactan':
      'The Battle of Mactan took place on April 27, 1521, when chieftain Lapu-Lapu and his warriors defeated Portuguese explorer Ferdinand Magellan and his forces on the island of Mactan in Cebu. Magellan was killed in the battle.',
    'who is ferdinand marcos':
      'Ferdinand Marcos (1917-1989) was the 10th President of the Philippines who served from 1965 to 1986. He declared Martial Law in 1972, ruling as a dictator until the EDSA People Power Revolution ousted him in 1986.',
    'who is corazon aquino':
      'Corazon "Cory" Aquino (1933-2009) was the 11th President of the Philippines and the first woman to hold the office. She rose to power after the EDSA Revolution of 1986 and is remembered as a symbol of democracy and peaceful resistance.',
    'what is rizal day':
      'Rizal Day is a national holiday in the Philippines celebrated every December 30. It commemorates the execution of national hero Jose Rizal in 1896 and honors his contributions to Philippine independence.',
    'what is the philippine revolution':
      'The Philippine Revolution (1896-1898) was the armed struggle of Filipinos against Spanish colonial rule. It was triggered by the discovery of the Katipunan and led by Andres Bonifacio, then later by Emilio Aguinaldo after the Tejeros Convention.',
    'what is the philippines':
      'The Philippines is an archipelago nation in Southeast Asia made up of over 7,600 islands. It has a population of over 110 million and its capital is Manila. It was colonized by Spain for more than 300 years and later by the United States, before gaining full independence on July 4, 1946.',
    'where is the philippines':
      'The Philippines is located in Southeast Asia, in the western Pacific Ocean. It lies to the south of Taiwan, east of Vietnam, and north of Indonesia. The country is divided into three main island groups: Luzon in the north, Visayas in the center, and Mindanao in the south.'
  },

  // ---- GENERAL ----
  General: {
    'what is math':
      'Math (Mathematics) is the study of numbers, shapes, patterns, and how they relate. Major branches include arithmetic, algebra, geometry, statistics, and calculus.',
    'what is science':
      'Science is the systematic study of the natural world through observation, experimentation, and testing hypotheses. Major branches: physics, chemistry, biology, and earth science.',
    'what is history':
      'History is the study of past human events using written records, artifacts, and oral traditions. It helps us understand how societies, cultures, and ideas have changed over time.',
    'what is the scientific method':
      'The scientific method is a step-by-step process for investigating questions: observe, form a hypothesis, test it with an experiment, analyze results, and draw a conclusion. It is the foundation of all science.',
    'what is a hypothesis':
      'A hypothesis is an educated guess or testable prediction about the answer to a question. Example: "Plants grow taller with more sunlight." A good hypothesis can be tested and proven right or wrong.',
    'what is critical thinking':
      'Critical thinking is the ability to analyze information carefully, question assumptions, and form well-reasoned conclusions. It means not just accepting what you hear, but asking "why?" and evaluating evidence.'
  }
};


// CONVERSATIONAL: GREETINGS AND GOODBYES

const GREETINGS = new Set([
  'hi', 'hello', 'hey', 'hiya', 'sup', 'yo',
  'hi there', 'hey there', 'hello there',
  'good morning', 'good afternoon', 'good evening', 'good day',
  'kamusta', 'kumusta', 'kamusta ka', 'kumusta ka'
]);

const GOODBYES = new Set([
  'bye', 'goodbye', 'good bye', 'see you', 'see ya',
  'later', 'take care', 'ingat', 'cya', 'ttyl',
  'gotta go', 'got to go', 'have to go'
]);

function detectConversational(text) {
  const clean = text.toLowerCase().trim().replace(/[!.,?]+$/g, '').trim();
  if (GREETINGS.has(clean)) return 'greeting';
  if (GOODBYES.has(clean)) return 'goodbye';
  return null;
}

function getGreetingResponse() {
  const opts = [
    "Hello! I'm BrainBytes, your AI study buddy. Ask me anything about Math, Science, Philippine History, or general topics.",
    "Hi there! What would you like to learn today? I can help with Math, Science, History, or general questions.",
    "Hey! Good to see you. What are we studying today? Try asking me a question."
  ];
  return opts[Math.floor(Math.random() * opts.length)];
}

function getGoodbyeResponse() {
  const opts = [
    "Goodbye! Keep studying and stay curious.",
    "See you next time! Good luck with your studies.",
    "Take care! Come back whenever you need help."
  ];
  return opts[Math.floor(Math.random() * opts.length)];
}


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
const NAME_ALIASES = {
  // History
  'rizal':              'who is jose rizal',
  'jose rizal':         'who is jose rizal',
  'bonifacio':          'who is andres bonifacio',
  'andres bonifacio':   'who is andres bonifacio',
  'aguinaldo':          'who is emilio aguinaldo',
  'lapu lapu':          'who is lapu-lapu',
  'lapulapu':           'who is lapu-lapu',
  'edsa':               'what is the edsa revolution',
  'people power':       'what is the edsa revolution',
  'katipunan':          'what is the katipunan',
  'martial law':        'what is martial law',
  'mabini':             'who is apolinario mabini',
  'apolinario mabini':  'who is apolinario mabini',
  'marcos':             'who is ferdinand marcos',
  'ferdinand marcos':   'who is ferdinand marcos',
  'cory aquino':        'who is corazon aquino',
  'corazon aquino':     'who is corazon aquino',
  'aquino':             'who is corazon aquino',
  'battle of mactan':   'what is the battle of mactan',
  'rizal day':          'what is rizal day',
  'philippine revolution': 'what is the philippine revolution',
  'philippines':           'what is the philippines',

  // Science
  'photosynthesis':  'what is photosynthesis',
  'gravity':         'what is gravity',
  'dna':             'what is dna',
  'water cycle':     'what is the water cycle',
  'newtons laws':    'what are newtons laws',
  "newton's laws":   'what are newtons laws',
  'solar system':    'what is the solar system',
  'periodic table':  'what is the periodic table',
  'climate change':  'what is climate change',
  'respiration':     'what is respiration',
  'evaporation':     'what is evaporation',

  // Math
  'pi':              'what is pi',
  'algebra':         'what is algebra',
  'geometry':        'what is geometry',
  'calculus':        'what is calculus',
  'statistics':      'what is statistics',
  'probability':     'what is probability',
  'pythagorean theorem': 'what is the pythagorean theorem',
  'mean':            'what is the mean',
  'median':          'what is the median',
  'mode':            'what is the mode',
  'square root':     'what is a square root',

  // General
  'scientific method': 'what is the scientific method',
  'hypothesis':        'what is a hypothesis',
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

const aliasLookup = (normalized) => {
  const keys = Object.keys(NAME_ALIASES).sort((a, b) => b.length - a.length);
  for (const k of keys) {
    const escaped = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp('\\b' + escaped + '\\b').test(normalized)) return NAME_ALIASES[k];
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
      if (normalized === key) return { subject, key, score: 0 };
      const d = levenshtein(normalized, key);
      if (d <= Math.max(2, Math.floor(key.length * 0.2)) && d < bestScore) {
        bestScore = d;
        bestKey = key;
        bestSubject = subject;
      }
    }
  }
  return bestKey ? { subject: bestSubject, key: bestKey, score: bestScore } : null;
}

// Content-word match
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
      const keyWords = key.split(/\s+/).filter(w => !STOPWORDS.has(w));
      if (keyWords.length === 0) continue;
      const allFound = words.every(uw => {
        return keyWords.some(kw => {
          if (kw === uw) return true;
          if (Math.abs(kw.length - uw.length) > 3) return false;
          const limit = uw.length >= 5 ? 2 : uw.length >= 4 ? 1 : 0;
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
  const stripped = text
    .toLowerCase()
    .replace(/what is|whats|what's|calculate|compute|solve|equals|=/g, ' ')
    .replace(/\bx\b/g, '*')
    .replace(/[^0-9+\-*/().%^ ]/g, ' ')
    .trim();

  if (!/\d/.test(stripped)) return null;
  if (!/[+\-*/%^]/.test(stripped)) return null;

  const compact = stripped.replace(/\s+/g, '');
  return compact || null;
}

function safeEvaluate(expression) {
  let i = 0;
  const s = expression;

  function parseNumber() {
    let start = i;
    while (i < s.length && /[0-9.]/.test(s[i])) i++;
    return parseFloat(s.slice(start, i));
  }

  function parsePrimary() {
    if (s[i] === '(') { i++; const val = parseExpression(); if (s[i] === ')') i++; return val; }
    if (s[i] === '-') { i++; return -parsePrimary(); }
    if (s[i] === '+') { i++; return  parsePrimary(); }
    return parseNumber();
  }

  function parseExponent() {
    let left = parsePrimary();
    while (s[i] === '^') { i++; left = Math.pow(left, parsePrimary()); }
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
      left = op === '+' ? left + parseTerm() : left - parseTerm();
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
  if (!/[+\-*/%^]/.test(expr)) return null;

  try {
    const value = safeEvaluate(expr);
    const pretty = Number.isInteger(value) ? value : Math.round(value * 10000) / 10000;
    return `${expr.replace(/\*/g, ' x ').replace(/\//g, ' / ').replace(/\+/g, ' + ').replace(/-/g, ' - ')} = ${pretty}`;
  } catch (e) {
    if (e.message === 'division by zero') return 'You can\'t divide by zero — it\'s mathematically undefined.';
    return null;
  }
}


// UNIT CONVERSIONS

const UNIT_FACTORS = {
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
  const match = lower.match(/(\d+(?:\.\d+)?)\s*([a-z]+)\s*(?:to|in|into)\s*([a-z]+)/);
  if (!match) return null;

  const value = parseFloat(match[1]);
  const from  = UNIT_FACTORS[match[2]];
  const to    = UNIT_FACTORS[match[3]];
  if (!from || !to || from.base !== to.base) return null;

  const result = (value * from.factor) / to.factor;
  return `${value} ${match[2]} = ${Math.round(result * 10000) / 10000} ${match[3]}`;
}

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

  if (/^(thanks?|thank you|salamat|ty)\b/i.test(lower)) {
    return {
      response: "You're welcome! Want to keep going? Ask me anything else.",
      category: lastAI ? lastAI.category : 'General'
    };
  }

  if (/^(ok|okay|got it|i see|sige)\b/i.test(lower)) {
    return {
      response: 'Great! What would you like to explore next?',
      category: lastAI ? lastAI.category : 'General'
    };
  }

  if (!lastAI) {
    return {
      response: "I don't have any earlier context yet. Could you ask the full question?",
      category: 'General'
    };
  }

  const subject = lastAI.category || 'General';
  if (/^another|more|one more|give me another/i.test(lower)) {
    return { response: getAnotherExample(subject), category: subject };
  }

  return {
    response: `Sure, let's dig deeper on that ${subject} topic. What specific part would you like me to clarify?`,
    category: subject
  };
}

function getAnotherExample(subject) {
  const examples = {
    Math: 'Here\'s another: if a pizza is cut into 8 slices and you eat 3, you\'ve eaten 3/8 of the pizza. As a percentage, that\'s 37.5%.',
    Science: 'Another example: when you breathe out on a cold day, your warm breath meets cold air and the water vapor condenses into tiny droplets — that\'s the condensation step in the water cycle.',
    History: 'Another example: Apolinario Mabini was called the "Brains of the Revolution." Despite being paralyzed, he served as Aguinaldo\'s top adviser and the Philippines\' first Prime Minister.',
    General: 'Here\'s a tip: try connecting what you just learned to something in everyday life — that\'s the trick to making it stick.'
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

function refineSentiment(text, baseSentiment) {
  const t = text.toLowerCase();
  if (baseSentiment === 'Frustrated') return baseSentiment;
  if (/\b(stuck|lost|help|give up|cant|can't|hopeless|overwhelmed|useless)\b/.test(t)) {
    return 'Frustrated';
  }
  if (baseSentiment === 'Confused') return baseSentiment;
  if (/\b(dont (get|understand)|do not understand|confusing|tricky|no idea|not sure)\b/.test(t)) {
    return 'Confused';
  }
  return baseSentiment;
}


// PURE EMOTION DETECTION

function isPureEmotion(text) {
  const stripped = text
    .toLowerCase()
    .replace(/\b(i('m| am| was| feel| felt| am so| am really| am very))\b/gi, '')
    .replace(/\b(don't|dont|can't|cant|do not)\s+(get|understand|know|do this|figure( it out)?)\b/gi, '')
    .replace(/\b(confused|stuck|lost|frustrated|tired|stressed|overwhelmed|bored|scared|worried|angry|hate|stupid|awful|difficult|struggling|hopeless|useless|clueless)\b/gi, '')
    .replace(/\b(help|me|please|this|that|it|is|so|very|really|quite|totally|ugh|with|about|on|of|in|at|for|the|a|an|and|or|just|i)\b/gi, '')
    .replace(/[?.!,]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return stripped.length < 2;
}


// FALLBACK

function intentFallback(subject, questionType, originalText) {
  let topic = originalText
    .replace(/^(i (am )?(so )?)?(i dont|i do not|i can't|i cant|i am|im|i'm)\s+/i, '')
    .replace(/\b(dont|do not|don't)\s+(get|understand|know)\b/gi, '')
    .replace(/\b(confused|stuck|lost|frustrated|tired|sleepy|help me)\b/gi, '')
    .replace(/^(what is|whats|what's|who is|who's|define|tell me about|explain|how does|why is|why does|example of|examples of)\s*/i, '')
    .replace(/[?.!]+$/g, '')
    .trim();

  if (!topic || topic.length < 2) topic = 'this topic';

  const subjectName = subject === 'General' ? 'one of the topics I cover' : subject;

  if (questionType === 'Definition') {
    return `I don't have a stored definition for "${topic}" yet. Try rephrasing it, or ask about a related concept in ${subjectName} — I might know more than you think.`;
  }
  if (questionType === 'Explanation') {
    return `Good question about "${topic}". I don't have a specific answer for that yet. Try asking about a related concept — like what "${topic}" is, or how a specific part of it works.`;
  }
  if (questionType === 'Example') {
    return `I don't have an example for "${topic}" stored yet. Try asking "what is ${topic}" or a more specific concept in ${subjectName}.`;
  }
  return `I don't have information about "${topic}" yet. I cover Math, Science, Philippine History, and general topics — try asking about something specific in those areas.`;
}


// MAIN ENTRY POINT

const generateResponse = async (question, previousMessages = []) => {
  try {
    const originalText = (question || '').toString();

    // Sentiment (always computed first so we can shape the reply)
    const baseSentiment = sentimentService(originalText);
    const sentiment     = refineSentiment(originalText, baseSentiment);
    const opening       = getOpening(sentiment);

    // Conversational
    const conv = detectConversational(originalText);
    if (conv === 'greeting') {
      return {
        subject: 'General', questionType: 'General', sentiment,
        response: getGreetingResponse(),
        suggestions: suggestionService('General')
      };
    }
    if (conv === 'goodbye') {
      return {
        subject: 'General', questionType: 'General', sentiment,
        response: getGoodbyeResponse(),
        suggestions: []
      };
    }

    // Conversation memory: handle follow-up turns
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

    // Math expression detection
    const mathAnswer = tryMath(originalText);
    if (mathAnswer) {
      return {
        subject: 'Math', questionType: 'Example', sentiment,
        response: opening + mathAnswer,
        suggestions: suggestionService('Math')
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
    const conv2 = tryUnitConversion(originalText);
    if (conv2) {
      return {
        subject: 'Math', questionType: 'Example', sentiment,
        response: opening + conv2,
        suggestions: suggestionService('Math')
      };
    }

    // Knowledge-base lookup
    let normalized = normalize(originalText);
    normalized = rewritePhrases(normalized);

    const aliasedKey = aliasLookup(normalized);
    if (aliasedKey) {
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

    if (isPureEmotion(originalText)) {
      const invite = (sentiment === 'Confused' || sentiment === 'Frustrated')
        ? "What topic or question can I help you with?"
        : "What would you like to learn? Ask me anything about Math, Science, Philippine History, or general topics.";
      return {
        subject: 'General',
        questionType: 'General',
        sentiment,
        response: opening + invite,
        suggestions: suggestionService('General')
      };
    }

    // Fallback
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
