/* Project data — the archive's case files. Add a project by adding an entry here. */

export const FALLBACK = [
  {
    n: '001',
    title: 'China vs Taiwan: Geopolitics',
    category: 'Geopolitical Documentary',
    drive: '1cw54wt97YvFwSL2WFehiDBD2R6hZ7hhl',
    still: 'https://drive.google.com/thumbnail?id=1cw54wt97YvFwSL2WFehiDBD2R6hZ7hhl&sz=w1000',
    desc: 'An analysis of China–Taiwan relations, cross-strait tensions, and the geopolitical importance of Taiwan.',
    breakdown: [
      'Cold open built on archival news beats',
      'Chaptered structure: history → strait → semiconductors → scenarios',
      'Map animations timed to narration stress points',
      'Documentary pacing — long holds on evidence, hard cuts on escalation',
      'Sound design: low drones under tension, silence before key claims'
    ],
    visuals: [
      'Cross-strait theatre maps',
      'Naval and air incursion overlays',
      'Semiconductor supply-chain graphics',
      'Timeline of cross-strait events',
      'Archival broadcast and treaty documents'
    ],
    tech: ['Motion graphics', 'Map animations', 'Information visualization', 'Documentary pacing', 'Sound design'],
    marks: ['CN', 'TW', 'JP', 'US'],
    arcs: [['CN', 'TW'], ['US', 'TW'], ['JP', 'TW']],
    mapCaption: 'CROSS-STRAIT THEATRE — INCURSION TRACKS',
    tlCaption: 'SEQUENCE — CH.03 "THE STRAIT" — 6 TRACKS'
  },
  {
    n: '002',
    title: 'China vs US: Geopolitics',
    category: 'International Relations Documentary',
    drive: '18x47pk50m48Famhw99_vlSQNn6FLze8L',
    still: 'https://drive.google.com/thumbnail?id=18x47pk50m48Famhw99_vlSQNn6FLze8L&sz=w1000',
    desc: 'An exploration of strategic competition between China and the United States, covering global influence, economics, and international relations.',
    breakdown: [
      'Two-column narrative — each power argued on its own terms',
      'Economic data animated as it is spoken, never before',
      'News-style lower thirds for sourcing and dates',
      'Cinematic transitions between theatres of competition',
      'Act structure closing on open questions, not verdicts'
    ],
    visuals: [
      'US and China territorial maps',
      'Trade, GDP and defence-spend graphics',
      'Timeline of events since 1979',
      'News-style broadcast visuals',
      'Global influence and basing overlays'
    ],
    tech: ['Data visualization', 'Animated graphics', 'Cinematic transitions', 'Documentary storytelling'],
    marks: ['US', 'CN', 'RU', 'EU'],
    arcs: [['US', 'CN'], ['US', 'EU'], ['CN', 'RU']],
    mapCaption: 'GLOBAL INFLUENCE — STRATEGIC COMPETITION',
    tlCaption: 'SEQUENCE — ACT II "ECONOMIC FRONT" — 7 TRACKS'
  },
  {
    n: '003',
    title: 'BRICS: An Introduction',
    category: 'Global Economics Documentary',
    drive: '1AtUFj40n8g2fb3jDHY0Qyu7N5i2WfONs',
    still: 'https://drive.google.com/thumbnail?id=1AtUFj40n8g2fb3jDHY0Qyu7N5i2WfONs&sz=w1000',
    desc: 'An introduction to BRICS, emerging economies, and changing global power structures.',
    breakdown: [
      'Explainer spine — one idea per chapter, no backtracking',
      'Country profiles built as repeatable graphic modules',
      'World map reveal of member and applicant states',
      'Clean information design over stock-heavy b-roll',
      'Educational pacing with breathing room after each figure'
    ],
    visuals: [
      'World map highlighting BRICS nations',
      'Economic charts — GDP, population, reserves',
      'Country profile cards',
      'Global connection lines between members',
      'Currency and trade-settlement graphics'
    ],
    tech: ['Motion graphics', 'Educational storytelling', 'Clean information design'],
    marks: ['BR', 'RU', 'IN', 'CN', 'ZA'],
    arcs: [['BR', 'ZA'], ['ZA', 'IN'], ['IN', 'CN'], ['CN', 'RU'], ['RU', 'BR']],
    mapCaption: 'BRICS MEMBER STATES — TRADE CORRIDORS',
    tlCaption: 'SEQUENCE — "MEMBER PROFILES" — 5 TRACKS'
  }
];

export const driveView = id => `https://drive.google.com/file/d/${id}/view`;
