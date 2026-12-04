// Starward Survey — config.js
// Every tunable number and every named place in the Meridian Expanse lives
// here, so balance changes never touch the simulation or the renderer.

export const MAP = { width: 5600, height: 3800 };
export const VIEW = { width: 1280, height: 800 };

export const SHIP = {
  spawnX: 700,
  spawnY: 1900,
  spawnAngle: -Math.PI / 2,
  accel: 150,          // px/s^2 of main thrust
  turnRate: 3.4,       // rad/s
  maxSpeed: 290,       // px/s
  brake: 240,          // px/s^2 of retro thrust
  drag: 0.06,          // 1/s, light so drift is visible
  fuelBurn: 0.85,      // fuel/s at full thrust
  dockRange: 200,      // px from a station centre to dock
  scanRange: 170,      // px past a world's rim to scan
};

export const RUN = {
  startFuel: 100,
  startFuelMax: 100,
  startHull: 100,
  startCredits: 0,
  startSupplies: 720,  // 12 minutes of expedition time
  suppliesPerSecond: 1,
  scanSeconds: 2,      // channel time for a scan / survey / salvage
};

export const STAR = {
  name: 'BRINDLE',
  x: 2900,
  y: 1750,
  radius: 220,
  coronaRadius: 420,   // inside this the corona burns hull
  scoopOuter: 580,     // scoop band: corona .. scoopOuter refuels free
  solarOuter: 900,     // solar trickle band: scoopOuter .. solarOuter
  scoopRate: 2.5,      // fuel/s while scooping
  solarRate: 0.4,      // fuel/s of solar trickle
  coronaBurn: 2.2,     // hull/s inside the corona
};

// Nine worlds to chart. Reward grows with distance from Harbour Light, so
// the map rewards going further; NADIR, the rogue planet at the edge, pays
// the most.
export const WORLDS = [
  { name: 'KETHRA',     x: 1150, y: 1650, r: 46, reward: 90,  color: '#4fb3a9', ring: false },
  { name: 'VESK',       x: 1850, y: 900,  r: 40, reward: 110, color: '#c96a3b', ring: false },
  { name: 'PALE CHOIR', x: 3300, y: 1050, r: 38, reward: 160, color: '#d8d3c0', ring: true },
  { name: 'SABLE',      x: 4500, y: 1200, r: 48, reward: 220, color: '#4a5d8a', ring: false },
  { name: 'NADIR',      x: 5350, y: 700,  r: 40, reward: 320, color: '#7a5aa8', ring: false },
  { name: 'CINDER',     x: 5100, y: 2100, r: 36, reward: 280, color: '#b0482e', ring: false },
  { name: 'ILYRIA',     x: 4900, y: 3000, r: 42, reward: 250, color: '#5d8a4a', ring: true },
  { name: 'TALLOW',     x: 3900, y: 2400, r: 44, reward: 190, color: '#cbb37a', ring: false },
  { name: 'ORUN',       x: 2400, y: 2900, r: 52, reward: 130, color: '#3b7a9e', ring: false },
];

export const STATIONS = [
  { name: 'HARBOUR LIGHT',   x: 640,  y: 1900, r: 70 },
  { name: "WAYFARER'S REST", x: 4300, y: 3100, r: 70 },
];

export const ANOMALIES = [
  { name: 'THE HUMMING GATE', x: 2700, y: 700,  r: 34, reward: 60,
    clue: 'a signal pointing rimward, past SABLE' },
  { name: 'ECHO VAULT',       x: 3600, y: 3300, r: 34, reward: 60,
    clue: 'an old chart fragment: NADIR hides the richest survey' },
];

export const DERELICT = {
  name: 'SS KESTREL',
  x: 1500, y: 3200, r: 40,
  fuelGift: 40,   // her tanks are still full
};

export const BELTS = [
  { name: 'THE SHATTERED ROAD', x: 3400, y: 1900, r: 520, rocks: 46 },
  { name: 'PALE RUBBLE',        x: 4750, y: 1850, r: 480, rocks: 40 },
];

export const ECONOMY = {
  refuel:   { id: 'refuel',   label: 'REFUEL +25',      cost: 50,  amount: 25 },
  repair:   { id: 'repair',   label: 'REPAIR HULL +25', cost: 60,  amount: 25 },
  tank:     { id: 'tank',     label: 'AUX TANK +50 FUEL',   cost: 250, once: true },
  scanner:  { id: 'scanner',  label: 'LONG SCANNER +80 RNG', cost: 220, once: true },
  drive:    { id: 'drive',    label: 'ION DRIVE +35% THRUST', cost: 300, once: true },
  plating:  { id: 'plating',  label: 'ABLATIVE PLATING',      cost: 260, once: true },
};

export const MARKET_ROWS = ['refuel', 'repair', 'tank', 'scanner', 'drive', 'plating'];

export const PALETTE = {
  spaceTop: '#0a1226',
  spaceBottom: '#1a0f2e',
  gold: '#f2c14e',
  goldDim: '#a8823a',
  cyan: '#6fd3e7',
  green: '#7fc97a',
  red: '#e05a4e',
  panel: 'rgba(8, 14, 32, 0.78)',
  panelEdge: 'rgba(242, 193, 78, 0.45)',
  text: '#e8e2d0',
  textDim: '#9a94a8',
};
