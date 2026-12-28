// Aurora Curling Club — sheet geometry, teams and tuning constants.
// The sheet is drawn left (hack) to right (house) on a 1280x720 stage.

export const STAGE = { width: 1280, height: 720 };

export const SHEET = {
  left: 92,            // near hack end of the ice
  right: 1000,         // back boards (the side panel lives beyond)
  top: 128,
  bottom: 592,
  centreY: 360,
  hackX: 140,          // delivery point
  hogX: 315,           // hog line: a stone must cross it to stay in play
  houseX: 845,         // tee / button centre
  houseR: 118,         // 12-foot ring radius in pixels
  backX: 968,          // back line: fully past it and the stone is out
};

export const STONE_R = 15;
export const STONES_PER_END = 8;

export const TEAMS = [
  {
    id: 0, name: 'EMBER', short: 'EMB',
    handle: '#f97316', handleDark: '#c2410c', glow: 'rgba(249,115,22,0.55)',
    ink: '#ffedd5',
  },
  {
    id: 1, name: 'GLACIER', short: 'GLA',
    handle: '#06b6d4', handleDark: '#0e7490', glow: 'rgba(6,182,212,0.55)',
    ink: '#cffafe',
  },
];

// Weight is a launch speed in px/s. The zones are what the meter shows.
export const WEIGHT = {
  min: 150,
  max: 620,
  zones: [
    { name: 'GUARD', to: 272, colour: '#38bdf8' },
    { name: 'DRAW', to: 326, colour: '#34d399' },
    { name: 'HIT', to: 462, colour: '#fbbf24' },
    { name: 'PEEL', to: 620, colour: '#f87171' },
  ],
};

export const ICE = {
  friction: 62,        // px/s^2 of rolling resistance on pebbled ice
  sweptFriction: 49,   // while the brushes are working
  curl: 12,            // peak lateral acceleration from the turn, px/s^2
  restitution: 0.94,   // granite on granite is lively
  stopSpeed: 4,
};

export const DIFFICULTY = {
  club: { label: 'CLUB', aimError: 0.011, weightError: 26, candidates: 90 },
  pro: { label: 'PRO', aimError: 0.005, weightError: 13, candidates: 220 },
  champion: { label: 'CHAMPION', aimError: 0.0022, weightError: 6, candidates: 420 },
};

export const SHOT_CALLS = [
  { id: 'guard', label: 'GUARD', weight: 242, hint: 'Park it in front of the house' },
  { id: 'draw', label: 'DRAW', weight: 297, hint: 'Slide it onto the button' },
  { id: 'freeze', label: 'FREEZE', weight: 312, hint: 'Snuggle up to a stone' },
  { id: 'takeout', label: 'TAKEOUT', weight: 432, hint: 'Blast their stone out' },
];
