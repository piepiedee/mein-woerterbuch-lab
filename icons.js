/* ============================================================
   icons.js — Single source of truth for all app icons.
   ------------------------------------------------------------
   RULE: never hardcode an emoji icon in another file again.
   Use ICONS.<name> instead. If you need a new icon, add it
   here first, then reference it. (See AGENTS.md / handoff.)
   Pass 1 covers the 86 "standalone" icons (used as a value on
   their own, e.g. an ico field like 🌱). Embedded/decorative emojis inside
   longer sentences are handled in a later pass.
   ============================================================ */

const ICONS = {
  /* --- Garden, nature & weather --- */
  seed: "🌱",
  leaf: "🌿",
  blossom: "🌸",
  tree: "🌳",
  pine: "🌲",
  water: "💧",
  daisy: "🌼",
  tulip: "🌷",
  sunflower: "🌻",
  hyacinth: "🪻",
  rose: "🌹",
  mushroom: "🍄",
  wave: "🌊",
  sunrise: "🌅",
  moon: "🌙",
  halfMoon: "🌗",
  shootingStar: "🌠",
  globe: "🌐",
  sun: "☀️",
  cloud: "☁️",
  fountain: "⛲",

  /* --- Animals --- */
  fish: "🐟",
  hedgehog: "🦔",
  duck: "🦆",
  turtle: "🐢",
  rabbit: "🐇",

  /* --- Arrows & navigation --- */
  arrowRight: "➡️",
  arrowLeft: "⬅️",
  pointLeft: "👈",
  pointRight: "👉",
  pointUp: "👆",

  /* --- Status & symbols --- */
  check: "✅",
  ballotBox: "☑️",
  heart: "♥",
  star: "⭐",
  starFilled: "★",
  starOutline: "☆",
  whiteSquare: "⬜",
  sparkles: "✨",
  bolt: "⚡",
  infinity: "♾️",
  anger: "💢",
  loveLetter: "💌",
  revolvingHearts: "💞",
  hug: "🤗",

  /* --- Media controls --- */
  pause: "⏸️",
  stop: "⏹️",
  speaker: "🔊",
  headphone: "🎧",
  mic: "🎤",
  studioMic: "🎙️",
  musicNote: "🎵",
  musicNotes: "🎶",

  /* --- Objects & UI --- */
  party: "🎉",
  lab: "🧪", // lab build badge (index.html .lab-badge keeps its own copy; HTML can't read JS constants)
  repeat: "🔁",
  shuffle: "🔀",
  yarn: "🧶",
  crown: "👑",
  notebook: "📓",
  book: "📘",
  home: "🏠",
  flag: "🏁",
  muscle: "💪",
  search: "🔍",
  target: "🎯",
  link: "🔗",
  graduate: "🎓",
  lock: "🔒",
  gift: "🎁",
  tennis: "🎾",
  game: "🎮",
  puzzle: "🧩",
  art: "🎨",
  bubbles: "🫧",
  brain: "🧠",
  pumpkin: "🎃",
  christmasTree: "🎄",
  box: "📦",
  bed: "🛏️",
  lantern: "🏮",
  chair: "🪑",
  chat: "💬",
  writingHand: "✍️",
  coffee: "☕",
  gear: "⚙️",
};