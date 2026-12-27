// config.js: all the numbers and text you might want to tweak. No logic here.
export const GOAL = 300;          // pesos needed to "win"
export const MAX_REPEATS = 2;     // how many times a giver will repeat the instruction
export const PLAYER_SPEED = 6;
export const TIME_LIMIT = 300;        // seconds the player has to reach GOAL (5 minutes)
export const STAR_TIMES = [150, 240];  // reach GOAL under these seconds for 3 / 2 stars (later = 1)

export const STORES = [
  { name: "Tindahan ni Aling Dely", color: 0xe9c46a, stock: [
    { name: "Asin", price: 5 }, { name: "Suka", price: 10 }, { name: "Toyo", price: 12 },
    { name: "Sabon", price: 15 }, { name: "Kandila", price: 4 }, { name: "Posporo", price: 3 }] },
  { name: "Panaderya ni Mang Ben", color: 0xf4a261, stock: [
    { name: "Pandesal", price: 3 }, { name: "Ensaymada", price: 12 }, { name: "Monay", price: 4 },
    { name: "Pan de coco", price: 8 }, { name: "Hopia", price: 6 }, { name: "Spanish bread", price: 5 }] },
  { name: "Gulayan ni Aling Pining", color: 0x6a994e, stock: [
    { name: "Kamatis", price: 5 }, { name: "Sibuyas", price: 6 }, { name: "Bawang", price: 4 },
    { name: "Talong", price: 8 }, { name: "Okra", price: 6 }, { name: "Kangkong", price: 5 }] },
  { name: "Botika ni Doc Liza", color: 0x4cc9f0, stock: [
    { name: "Paracetamol", price: 6 }, { name: "Alcohol", price: 25 }, { name: "Band-aid", price: 3 },
    { name: "Bulak", price: 10 }, { name: "Bitamina", price: 8 }, { name: "Efficascent", price: 20 }] },
  { name: "Tindahan ni Mang Kiko", color: 0xe76f51, stock: [
    { name: "Itlog", price: 9 }, { name: "Sardinas", price: 22 }, { name: "Kape", price: 8 },
    { name: "Asukal", price: 12 }, { name: "Mantika", price: 20 }, { name: "Instant noodles", price: 12 }] },
];
export const HOUSE_NAMES = ["Aling Nena", "Mang Tonyo", "Lola Rosa", "Kuya Jun", "Ate Mara", "Mang Ruben", "Aling Susan", "Tita Baby", "Mang Eddie", "Lolo Pedro", "Aling Cora", "Kuya Boy", "Ate Gina"];
export const HOUSE_COLORS = [0xf2cc8f, 0xa8dadc, 0xcdb4db, 0xffafcc, 0xb7e4c7, 0xffd6a5, 0xbde0fe];
export const PACKAGES = ["sulat", "supot ng mangga", "lutong ulam", "plantsadong damit", "tupperware ng kakanin"];

// Spots (x, z) in the middle of vertical streets where a barricade can appear
export const BARRICADE_SPOTS = [[-15, -20], [-15, 0], [-15, 20], [15, -20], [15, 0], [15, 20]];

// Index 0 = first repeat, index 1 = last repeat. Add more lines for more personality.
export const REPEAT_LINES = [
  ["Ay, nakalimutan mo na agad? Sige, uulitin ko: ", "Ha? Kakasabi ko lang a! Pakinggan mo ulit: "],
  ["Naku, ito na ang huling beses ha! ", "Ano ba naman iyan, huli ko na itong sasabihin: "],
];

// ---------- coins lying on the street ----------
export const COIN_TYPES = [            // weight = how often it appears compared to the others
  { value: 1,  weight: 65, color: '#d9dde2' },               // piso coin (silver)
  { value: 5,  weight: 28, color: '#f2c14e' },               // 5-peso coin (gold)
  { value: 20, weight: 7,  color: '#e8822c', bill: true },   // 20-peso bill (rare)
];
export const COIN_MAX = 6;                // most coins lying around at once
export const COIN_SPAWN_EVERY = [4, 6];   // seconds between new coins (random in this range)
export const COIN_LIFETIME = 25;          // seconds before a coin disappears (blinks for the last 5)

// Names of the children you can be sent to fetch
export const CHILD_NAMES = ["Junjun", "Bebang", "Tonton", "Ning-ning", "Botchok", "Bading"];

// ---------- vehicles on the streets ----------
// halfLen/halfW = half the size of the hitbox along / across the direction of travel
// size = sprite size in the world for the side view (driving left/right) and front view (toward/away)
export const VEHICLE_TYPES = [
  { kind: 'car',  speed: 6.5, halfLen: 1.8, halfW: 0.9, size: { side: [4, 2],     front: [2.5, 2] } },
  { kind: 'bike', speed: 9,   halfLen: 1.0, halfW: 0.5, size: { side: [2.4, 1.6], front: [1.2, 1.6] } },
];
export const VEHICLE_STUN = 1.5;   // seconds of being slowed after being hit

// ---------- shopping and handing over items ----------
// Price of every item by name (item names are unique across all stores)
export const PRICE = Object.fromEntries(STORES.flatMap(s => s.stock.map(i => [i.name, i.price])));
export const ADVANCE_SPARE = 5;        // extra pesos the giver adds on top of the exact cost
export const MAX_WRONG_HANDOVERS = 2;  // wrong deliveries the NPC explains before losing patience
export const UPSET_FRACTION = 0.15;    // reward multiplier when the NPC takes only part of the order
export const WRONG_LINES = ["Teka, parang may mali sa dala mo: ", "Naku, mali pa rin ang dala mo! Pangalawang beses na ito ha. "];

// ---------- scoreboard ----------
export const NAME_MAX = 10;                 // longest name allowed
export const MAX_SCORES = 10;               // how many scores are kept
export const SCORE_KEY = 'pabili-po-scores';  // the name the browser stores them under

// ---------- the player's sprite (made in Aseprite) ----------
export const PLAYER_SPRITE = {
  image: 'sprites/player.png',   // the sprite sheet exported from Aseprite
  data: 'sprites/player.json',   // the JSON exported with it: frame sizes, tags (idle, walk), timing
  height: 2.25,                  // how tall the player is in the game world; the width follows the frame's shape
  facing: 'right',               // which way your drawing faces in the sheet; it is flipped for the other direction
};

// ---------- NPC portraits (the faces next to the dialogue box) ----------
export const PORTRAIT_SHEET = {
  image: 'sprites/portraits.png',   // all the faces in one picture, made in Aseprite
  data: 'sprites/portraits.json',   // the JSON exported with it (one Slice or one frame per face)
  cell: null,                       // no JSON? set [width, height] of one equal-sized face cell, for example [64, 64]
  size: 96,                         // how tall a face is on screen, in pixels
};
// Choose a face for a specific person: the number is the face's position in the sheet, starting at 0.
export const NPC_PORTRAITS = {
  // 'Lola Rosa': 4,
};

// ---------- sound ----------
// Each sound has a name (used in the code as playSound('coin')) and an optional file in the sounds/ folder.
// No file? A built-in synthesized sound plays instead, so the game is never silent.
// volume: 0..1 for this sound.  jitter: random pitch change each time (makes repeated sounds feel natural).
export const SOUNDS = {
  click:    { file: 'sounds/click.wav' },
  hover:    { file: 'sounds/hover.wav',     volume: 0.6 },
  interact: { file: 'sounds/interact.wav' },
  step:     { file: 'sounds/step.wav',      volume: 0.5, jitter: 0.15 },
  dogBite:  { file: 'sounds/dog-bite.wav' },
  bullyHit: { file: 'sounds/bully-hit.wav' },
  carHit:   { file: 'sounds/car-hit.wav' },
  catchKid: { file: 'sounds/catch-kid.wav' },
  coin:     { file: 'sounds/coin.wav',      jitter: 0.08 },
  timeUp:   { file: 'sounds/time-up.wav' },
};
export const MUSIC = { file: 'sounds/music.mp3', volume: 0.5 };       // background music (loops)
export const AUDIO = { master: 0.8, sfx: 1, music: 0.5 };             // overall volume mixer, 0..1

// ---------- about the creator (shown in the "Tungkol sa Gumawa" screen) ----------
// Replace these placeholders with your own details.
export const CREATOR = {
  name: 'Jonathan AKA Togebisu',
  role: 'Game Developer and Pixel Artist',
  bio: 'Solo low level Game developer and a not very good pixel artist. Currently seeking for Game related experience, knowledge and opportunities',
  portfolio: 'https://jonathandionisio.vercel.app/',   // your portfolio link (must start with http:// or https://)
  links: [                             // optional extra links; delete the lines you do not need
    // { label: 'GitHub', url: 'https://github.com/your-name' },
  ],
};
