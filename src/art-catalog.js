// What the rendered art covers beyond the shop data: shared by the game and by
// tools/blender/export.mjs, so the two can't disagree.

// Stylised play money in Maldivian rufiyaa denominations. Colours follow the
// real notes' families so children learn them, but there is no state imagery.
export const MONEY = {
  coins: [
    { id: 'c25l', value: 0.25, label: '25', unit: 'L', color: '#c9a24a' },
    { id: 'c50l', value: 0.5, label: '50', unit: 'L', color: '#d4ad52' },
    { id: 'c1', value: 1, label: '1', unit: 'Rf', color: '#c7ccd2' },
    { id: 'c2', value: 2, label: '2', unit: 'Rf', color: '#d8b04c' },
  ],
  notes: [
    { id: 'n5', value: 5, color: '#e8893a' },
    { id: 'n10', value: 10, color: '#c8513f' },
    { id: 'n20', value: 20, color: '#c64f8f' },
    { id: 'n50', value: 50, color: '#3f73c4' },
    { id: 'n100', value: 100, color: '#3d9a58' },
    { id: 'n500', value: 500, color: '#d9a43a' },
    { id: 'n1000', value: 1000, color: '#2a9c9c' },
  ],
};

export const FRACTION_FRUITS = ['watermelon', 'papaya'];
// The fraction missions ask for halves to fifths; eighths are there for play.
export const FRACTION_DENOMINATORS = [2, 3, 4, 5, 8];
export const SCALE_MAX_KG = 10;
export const BASKET_STATES = 5;
export const EXPRESSIONS = ['neutral', 'happy', 'thinking'];
export const TRACKS = [
  { id: 'explorer', name: 'Market Explorer' },
  { id: 'manager', name: 'Shop Manager' },
  { id: 'planner', name: 'Market Planner' },
];

// One relief symbol per skill badge, struck on a shell-and-coral medal.
export const BADGE_SYMBOLS = {
  'explorer-1': '123', 'explorer-2': '+1', 'explorer-3': '+', 'explorer-4': '−', 'explorer-5': 'Rf', 'explorer-6': '+−',
  'manager-1': '++', 'manager-2': '×', 'manager-3': '÷', 'manager-4': '⇄', 'manager-5': '½', 'manager-6': '1+2',
  'planner-1': '0.5', 'planner-2': 'kg', 'planner-3': '1:2', 'planner-4': '%', 'planner-5': 'Rf−', 'planner-6': '↗',
};

// Badges reach a higher tier the more often the skill is completed.
export const BADGE_TIERS = [
  { id: 'bronze', at: 1 },
  { id: 'silver', at: 5 },
  { id: 'gold', at: 12 },
];
