import type { Deck, EquipmentItem, SchoolClass, StudentRosterItem, VocabUnit } from '../types/firstfive';

export const DEFAULT_EQUIPMENT: EquipmentItem[] = [
  { id: 'eq-notebook', kind: 'notebook', labelEn: 'exercise book', labelDe: 'Heft' },
  { id: 'eq-book', kind: 'book', labelEn: 'coursebook', labelDe: 'Lehrbuch' },
  { id: 'eq-pencilcase', kind: 'pencilcase', labelEn: 'pencil case', labelDe: 'Federmäppchen' },
];

export const ALL_EQUIPMENT_PRESETS: EquipmentItem[] = [
  ...DEFAULT_EQUIPMENT,
  { id: 'eq-scissors', kind: 'scissors', labelEn: 'scissors', labelDe: 'Schere' },
  { id: 'eq-glue', kind: 'glue', labelEn: 'glue stick', labelDe: 'Kleber' },
  { id: 'eq-ruler', kind: 'ruler', labelEn: 'ruler', labelDe: 'Lineal' },
  { id: 'eq-tablet', kind: 'tablet', labelEn: 'school iPad', labelDe: 'Schul-iPad' },
];

const now = Date.now();
const today = new Date();

export const STARTER_ROSTER: StudentRosterItem[] = [
  { id: 's-1', name: 'Mila', day: today.getDate(), month: today.getMonth() + 1 },
  { id: 's-2', name: 'Jonas', day: 4, month: 3 },
  { id: 's-3', name: 'Amira', day: 19, month: 7 },
  { id: 's-4', name: 'Ben', day: 27, month: 11 },
  { id: 's-5', name: 'Yara', day: 8, month: 1 },
  { id: 's-6', name: 'Leo', day: 12, month: 5 },
];

export const STARTER_UNITS: VocabUnit[] = [
  {
    id: 'unit-house',
    classId: 'class-7b',
    title: 'Unit 2 · Our house',
    subject: 'Englisch',
    language: 'en',
    updatedAt: now,
    items: [
      { id: 'w-1', term: 'carpet', translation: 'der Teppich', example: 'There is a soft carpet on the floor.', emoji: '🧶' },
      { id: 'w-2', term: 'blanket', translation: 'die Decke', example: 'Put a warm blanket on the sofa.', emoji: '🛏️', tricky: true },
      { id: 'w-3', term: 'pillow', translation: 'das Kissen', example: 'I sleep with two pillows.', emoji: '🛋️' },
      { id: 'w-4', term: 'cupboard', translation: 'der Schrank', example: 'The plates are in the cupboard.', emoji: '🚪', tricky: true },
      { id: 'w-5', term: 'shelf', translation: 'das Regal', example: 'My books are on the shelf.', emoji: '📚' },
      { id: 'w-6', term: 'mirror', translation: 'der Spiegel', example: 'Look in the mirror.', emoji: '🪞' },
      { id: 'w-7', term: 'lamp', translation: 'die Lampe', example: 'Switch on the lamp, please.', emoji: '💡' },
      { id: 'w-8', term: 'window', translation: 'das Fenster', example: 'Open the window for fresh air.', emoji: '🪟' },
      { id: 'w-9', term: 'door', translation: 'die Tür', example: 'Please close the front door.', emoji: '🚪' },
      { id: 'w-10', term: 'chair', translation: 'der Stuhl', example: 'Sit down on your chair.', emoji: '🪑' },
      { id: 'w-11', term: 'kitchen', translation: 'die Küche', example: 'We cook dinner in the kitchen.', emoji: '🍳' },
      { id: 'w-12', term: 'bathroom', translation: 'das Badezimmer', example: 'Wash your hands in the bathroom.', emoji: '🚿' },
      { id: 'w-13', term: 'bedroom', translation: 'das Schlafzimmer', example: 'My bedroom is upstairs.', emoji: '🛌' },
      { id: 'w-14', term: 'attic', translation: 'der Dachboden', example: 'Old boxes are in the attic.', emoji: '🏚️', tricky: true },
      { id: 'w-15', term: 'cellar', translation: 'der Keller', example: 'Our bikes are in the cellar.', emoji: '🪜' },
      { id: 'w-16', term: 'stairs', translation: 'die Treppe', example: 'Be careful on the stairs.', emoji: '🪜' },
      { id: 'w-17', term: 'garden', translation: 'der Garten', example: 'We play football in the garden.', emoji: '🌿' },
      { id: 'w-18', term: 'cosy', translation: 'gemütlich', example: 'The living room looks very cosy.', emoji: '🕯️', tricky: true },
      { id: 'w-19', term: 'tidy up', translation: 'aufräumen', example: 'Please tidy up your desk.', emoji: '🧹' },
      { id: 'w-20', term: 'neighbour', translation: 'der Nachbar / die Nachbarin', example: 'Our neighbour has a friendly dog.', emoji: '👋', tricky: true },
    ],
  },
  {
    id: 'unit-campsite',
    classId: 'class-7b',
    title: 'Unit 3 · At the campsite',
    subject: 'Englisch',
    language: 'en',
    updatedAt: now,
    items: [
      { id: 'c-1', term: 'torch', translation: 'die Taschenlampe', example: 'Take your torch outside.', emoji: '🔦' },
      { id: 'c-2', term: 'tent', translation: 'das Zelt', example: 'Our tent is next to the lake.', emoji: '⛺' },
      { id: 'c-3', term: 'campfire', translation: 'das Lagerfeuer', example: 'We sing songs at the campfire.', emoji: '🔥' },
      { id: 'c-4', term: 'backpack', translation: 'der Rucksack', example: 'Put your lunch into your backpack.', emoji: '🎒' },
      { id: 'c-5', term: 'sleeping bag', translation: 'der Schlafsack', example: 'My sleeping bag is warm.', emoji: '🛌', tricky: true },
      { id: 'c-6', term: 'compass', translation: 'der Kompass', example: 'Use a compass in the forest.', emoji: '🧭' },
      { id: 'c-7', term: 'map', translation: 'die Landkarte', example: 'Have you got a map of the area?', emoji: '🗺️' },
      { id: 'c-8', term: 'river', translation: 'der Fluss', example: 'The river is cold for swimming.', emoji: '🏞️' },
      { id: 'c-9', term: 'mountain', translation: 'der Berg', example: 'We can see a high mountain.', emoji: '⛰️' },
      { id: 'c-10', term: 'cloud', translation: 'die Wolke', example: 'Look at that dark cloud.', emoji: '☁️' },
      { id: 'c-11', term: 'umbrella', translation: 'der Regenschirm', example: 'Bring an umbrella today.', emoji: '☂️' },
      { id: 'c-12', term: 'boots', translation: 'die Stiefel', example: 'Put on your hiking boots.', emoji: '🥾' },
    ],
  },
  {
    id: 'unit-deutsch-fach',
    classId: 'class-7b',
    title: 'Deutsch & Allgemein · Fachbegriffe',
    subject: 'Deutsch / Alle Fächer',
    language: 'de',
    updatedAt: now,
    items: [
      { id: 'd-1', term: 'Nomen', translation: 'Namenwort (Substantiv)', example: 'Nomen schreibt man groß.', emoji: '🏛️' },
      { id: 'd-2', term: 'Verb', translation: 'Tätigkeitswort (Tunwort)', example: 'Verben werden konjugiert.', emoji: '🏃' },
      { id: 'd-3', term: 'Adjektiv', translation: 'Wiewort (Eigenschaftswort)', example: 'Adjektive beschreiben Dinge näher.', emoji: '🎨' },
      { id: 'd-4', term: 'Präteritum', translation: 'einfache Vergangenheit', example: 'Im Märchen steht oft das Präteritum.', emoji: '⏳', tricky: true },
      { id: 'd-5', term: 'Metapher', translation: 'sprachliches Bild', example: '„Ein Meer aus Licht“ ist eine Metapher.', emoji: '🌊', tricky: true },
      { id: 'd-6', term: 'Argument', translation: 'begründende Aussage', example: 'Stütze deine Meinung mit einem Argument.', emoji: '💬' },
      { id: 'd-7', term: 'Quelle', translation: 'historisches Zeugnis', example: 'Wir untersuchen eine historische Quelle.', emoji: '📜' },
      { id: 'd-8', term: 'Hypothese', translation: 'begründete Vermutung', example: 'Im Experiment prüfen wir die Hypothese.', emoji: '🔬' },
    ],
  },
];

export const STARTER_CLASSES: SchoolClass[] = [
  {
    id: 'class-7b',
    name: '7 Demo',
    grade: 7,
    subject: 'Englisch',
    languageMode: 'en',
    themePack: 'classroom-bold',
    activeUnitId: 'unit-house',
    equipment: DEFAULT_EQUIPMENT,
    roster: STARTER_ROSTER,
    teacherId: 'demo',
    updatedAt: now,
  },
  {
    id: 'class-5a',
    name: '5 Demo',
    grade: 5,
    subject: 'Englisch',
    languageMode: 'en',
    themePack: 'storybook-meadow',
    activeUnitId: 'unit-campsite',
    equipment: DEFAULT_EQUIPMENT,
    roster: STARTER_ROSTER,
    teacherId: 'demo',
    updatedAt: now,
  },
];

export const STARTER_DECKS: Deck[] = [
  {
    id: 'deck-einstieg-7b',
    classId: 'class-7b',
    title: 'Einstieg 7 Demo',
    updatedAt: now,
    slides: [
      {
        id: 'sl-today',
        templateId: 'date-today',
        slotValues: { show_scaffolding: true },
      },
      {
        id: 'sl-weather',
        templateId: 'weather-today',
        slotValues: { show_scaffolding: true, location: 'Kahla' },
      },
      {
        id: 'sl-fly',
        templateId: 'fly-swatter',
        slotValues: {
          mode: 'solo',
          round_seconds: 60,
          cards: 18,
          darstellung: 'text',
        },
      },
      {
        id: 'sl-countdown',
        templateId: 'countdown-to',
        slotValues: {
          target_label: 'days until the school trip',
          target_date: new Date(Date.now() + 16 * 86400000).toISOString().slice(0, 10),
        },
      },
    ],
  },
  {
    id: 'deck-spiele-mix',
    classId: 'class-7b',
    title: 'Spiele-Mix & Sprechen',
    updatedAt: now,
    slides: [
      {
        id: 'sl-sorter',
        templateId: 'factory-sorter',
        slotValues: {
          topic: 'a-an',
          belts: 2,
          seconds: 60,
          pace: 'normal',
        },
      },
      {
        id: 'sl-hangman',
        templateId: 'hangman',
        slotValues: {
          bild: 'classic',
          versuche: '8',
          anzahl: 5,
          tipp: 'translation',
          sagen: true,
        },
      },
      {
        id: 'sl-tug',
        templateId: 'tug-of-war',
        slotValues: { setKey: 'grammar-basics' },
      },
      {
        id: 'sl-wyr',
        templateId: 'would-you-rather',
        slotValues: { anzahl: 4, nachfrage: true },
      },
    ],
  },
];

export const TALK_TOPICS = [
  { topic: 'Your dream weekend', hints: ['Where?', 'Who with?', 'Food & activities'] },
  { topic: 'Life without smartphones', hints: ['Morning', 'Friends', 'Free time'] },
  { topic: 'School in 2050', hints: ['Classrooms', 'Teachers', 'Homework'] },
  { topic: 'Your favourite meal', hints: ['Ingredients', 'Cooking', 'Occasion'] },
  { topic: 'Ein Tag als Zeitreisende:r', hints: ['Epoche', 'Kleidung', 'Überraschung'] },
];

export const THIS_OR_THAT_SETS = [
  { left: 'Mountains', leftEmoji: '🏔️', right: 'Beach', rightEmoji: '🏖️' },
  { left: 'Early bird', leftEmoji: '🌅', right: 'Night owl', rightEmoji: '🦉' },
  { left: 'Sweet breakfast', leftEmoji: '🥐', right: 'Savoury breakfast', rightEmoji: '🍳' },
  { left: 'Read the book', leftEmoji: '📖', right: 'Watch the film', rightEmoji: '🎬' },
  { left: 'Summer heat', leftEmoji: '☀️', right: 'Winter snow', rightEmoji: '❄️' },
  { left: 'City trip', leftEmoji: '🏙️', right: 'Camping in nature', rightEmoji: '⛺' },
];

export const WOULD_YOU_RATHER_ITEMS = [
  {
    a: 'speak every language fluently',
    b: 'talk to animals',
    followUp: 'Why? Give two reasons.',
  },
  {
    a: 'always have homework on Fridays',
    b: 'start school 45 minutes earlier every day',
    followUp: 'Convince your partner in 30 seconds.',
  },
  {
    a: 'travel 100 years into the past',
    b: 'travel 100 years into the future',
    followUp: 'What is the first thing you would look at?',
  },
  {
    a: 'live in a treehouse without Wi-Fi',
    b: 'live on a submarine with fast Wi-Fi',
    followUp: 'Explain your choice using "because".',
  },
];

export const SORT_SETS: Record<
  string,
  {
    title: string;
    leftLabel: string;
    rightLabel: string;
    items: { text: string; side: 'left' | 'right' }[];
  }
> = {
  'a-an': {
    title: 'a or an?',
    leftLabel: 'a …',
    rightLabel: 'an …',
    items: [
      { text: 'apple', side: 'right' },
      { text: 'book', side: 'left' },
      { text: 'umbrella', side: 'right' },
      { text: 'house', side: 'left' },
      { text: 'elephant', side: 'right' },
      { text: 'uniform', side: 'left' },
      { text: 'hour', side: 'right' },
      { text: 'backpack', side: 'left' },
      { text: 'orange', side: 'right' },
      { text: 'teacher', side: 'left' },
    ],
  },
  'since-for': {
    title: 'since or for?',
    leftLabel: 'since',
    rightLabel: 'for',
    items: [
      { text: '2022', side: 'left' },
      { text: 'three weeks', side: 'right' },
      { text: 'Monday', side: 'left' },
      { text: 'two hours', side: 'right' },
      { text: 'I was six', side: 'left' },
      { text: 'a long time', side: 'right' },
      { text: 'Christmas', side: 'left' },
      { text: 'five minutes', side: 'right' },
    ],
  },
  'wortarten-de': {
    title: 'Nomen oder Verb?',
    leftLabel: 'Nomen',
    rightLabel: 'Verb',
    items: [
      { text: 'Freiheit', side: 'left' },
      { text: 'laufen', side: 'right' },
      { text: 'Entscheidung', side: 'left' },
      { text: 'erklären', side: 'right' },
      { text: 'Tagebuch', side: 'left' },
      { text: 'schreiben', side: 'right' },
      { text: 'Wissen', side: 'left' },
      { text: 'verstehen', side: 'right' },
    ],
  },
};

export const TUG_OF_WAR_SETS: Record<
  string,
  {
    title: string;
    questions: { prompt: string; answer: string }[];
  }
> = {
  'grammar-basics': {
    title: 'Tug of war · Past Simple',
    questions: [
      { prompt: 'Past simple of "go"', answer: 'went' },
      { prompt: 'Past simple of "buy"', answer: 'bought' },
      { prompt: 'Past simple of "see"', answer: 'saw' },
      { prompt: 'Past simple of "take"', answer: 'took' },
      { prompt: 'Past simple of "write"', answer: 'wrote' },
      { prompt: 'Past simple of "bring"', answer: 'brought' },
    ],
  },
  'deutsch-quiz': {
    title: 'Tauziehen · Rechtschreibung & Grammatik',
    questions: [
      { prompt: 'Steigerung von „gut“', answer: 'besser – am besten' },
      { prompt: 'Präteritum von „laufen“ (er/sie)', answer: 'lief' },
      { prompt: 'Wie heißt der 2. Fall (Wessen?)?', answer: 'Genitiv' },
      { prompt: 'Wortart von „freundlich“', answer: 'Adjektiv' },
    ],
  },
};

export const FLEA_ITEMS = [
  { name: 'Vintage Polaroid Camera', price: '18 £', condition: 'almost new', emoji: '📷', hint: 'Ask if it still has film!' },
  { name: 'Old Mountain Bike', price: '45 £', condition: 'needs new brakes', emoji: '🚲', hint: 'Try to bargain for 35 £.' },
  { name: 'Acoustic Guitar', price: '30 £', condition: 'one string missing', emoji: '🎸', hint: 'Offer a lower price politely.' },
  { name: 'Retro Skateboard', price: '15 £', condition: 'used, good wheels', emoji: '🛹', hint: 'Ask how old it is.' },
];

export const SIMON_COMMANDS = [
  'Stand up!',
  'Touch your nose!',
  'Clap your hands twice!',
  'Point to the window!',
  'Hold up a pen!',
  'Wave to your neighbour!',
  'Jump once!',
  'Sit down quietly!',
];

export const GIVE_ME_5_CATEGORIES = [
  '5 things in a backpack',
  '5 rooms in a house',
  '5 animals you can see in a zoo',
  '5 irregular verbs in English',
  '5 words starting with S',
  '5 Dinge für den Unterricht',
];

export const WELCOME_PUNS = [
  'Why was the maths book sad? Because it had too many problems.',
  'What do you call a sleeping dinosaur? A dino-snore!',
  'Why did the student eat his homework? Because the teacher told him it was a piece of cake!',
];
