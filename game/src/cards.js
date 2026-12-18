// The full 60-card collection of Lanterns of the Ninth Tide.
// Four factions of fifteen cards each, told apart by colour and shape:
// Ember (triangle, fire and speed), Tide (circle, frost and flow),
// Thorn (diamond, growth and venom), Star (star, wards and echoes).
// Eleven keywords: Guard, Rush, Ward, Venom, Frostbite, Lifedrain,
// Frenzy, Echo, Bloom, Pierce and Thorns.

export const FACTIONS = {
  ember: { name: 'Ember', shape: '▲', colour: '#e4572e', motto: 'Burn bright, burn first.' },
  tide: { name: 'Tide', shape: '●', colour: '#2e86c9', motto: 'The sea always answers.' },
  thorn: { name: 'Thorn', shape: '◆', colour: '#58a447', motto: 'Grow slow. Prick deep.' },
  star: { name: 'Star', shape: '★', colour: '#8b5cc9', motto: 'Every light remembers.' },
};

export const KEYWORDS = {
  guard: 'Guard — enemies must attack this first.',
  rush: 'Rush — can attack the turn it is played.',
  ward: 'Ward — ignores the first damage it takes.',
  venom: 'Venom — destroys any minion it damages.',
  frostbite: 'Frostbite — freezes whatever it damages.',
  lifedrain: 'Lifedrain — heals your hero for the damage dealt.',
  frenzy: 'Frenzy — can attack twice each turn.',
  echo: 'Echo — something happens when it dies.',
  bloom: 'Bloom — grows +1/+1 at the end of your turn.',
  pierce: 'Pierce — excess damage spills onto the enemy hero.',
  thorns: 'Thorns — attackers take damage back.',
};

function minion(id, name, faction, cost, atk, hp, glyph, keywords, effect, text) {
  return { id, name, faction, cost, atk, hp, glyph, keywords, effect, text, type: 'minion' };
}
function spell(id, name, faction, cost, glyph, effect, text) {
  return { id, name, faction, cost, glyph, keywords: [], effect, text, type: 'spell' };
}

export const CARDS = [
  // ---- Ember: fifteen cards of fire, speed and face damage ----
  minion('ember-spark', 'Cinder Imp', 'ember', 1, 2, 1, '♨', ['rush'], null,
    '<b>Rush.</b> It arrives already swinging.'),
  minion('ember-lantern', 'Lantern Keeper', 'ember', 2, 2, 3, '☀', [], { kind: 'draw', amount: 1 },
    'When played, <b>draw a card</b>. She keeps every flame accounted for.'),
  minion('ember-hound', 'Ash Hound', 'ember', 2, 3, 2, '♞', ['pierce'], null,
    '<b>Pierce.</b> Nothing it bites stays bitten alone.'),
  spell('ember-bolt', 'Kindled Bolt', 'ember', 2, '⚡', { kind: 'damage', amount: 3, target: 'any' },
    'Deal <b>3 damage</b> to any target.'),
  minion('ember-duelist', 'Flame Duelist', 'ember', 3, 4, 3, '⚔', ['frenzy'], null,
    '<b>Frenzy.</b> Two challenges a night, minimum.'),
  minion('ember-golem', 'Kiln Golem', 'ember', 3, 2, 6, '♜', ['guard', 'thorns'], null,
    '<b>Guard. Thorns 1.</b> The kiln door that walks.'),
  spell('ember-rain', 'Ember Rain', 'ember', 3, '☂', { kind: 'damageAllFoe', amount: 2 },
    'Deal <b>2 damage</b> to all enemy minions.'),
  minion('ember-phoenix', 'Ninth Phoenix', 'ember', 4, 4, 4, '♆', ['echo'], { kind: 'echoDamage', amount: 3 },
    '<b>Echo:</b> deal 3 damage to the enemy hero. It has died eight times politely.'),
  minion('ember-captain', 'Pyre Captain', 'ember', 4, 3, 5, '⚑', [], { kind: 'buffAll', atk: 1, hp: 1 },
    'When played, your other minions gain <b>+1/+1</b>.'),
  spell('ember-fury', 'Furnace Fury', 'ember', 4, '♨', { kind: 'buff', atk: 3, hp: 2, target: 'friendlyMinion', rush: true },
    'Give a friendly minion <b>+3/+2</b> and <b>Rush</b>.'),
  minion('ember-drake', 'Cinder Drake', 'ember', 5, 6, 5, '♞', ['pierce'], { kind: 'damage', amount: 2, target: 'any' },
    'When played, deal <b>2 damage</b> to any target. <b>Pierce.</b>'),
  spell('ember-immolate', 'Immolate', 'ember', 5, '☀', { kind: 'damage', amount: 6, target: 'any' },
    'Deal <b>6 damage</b> to any target.'),
  minion('ember-titan', 'Magma Titan', 'ember', 7, 8, 8, '♜', ['guard', 'thorns'], null,
    '<b>Guard. Thorns 2.</b> The harbour wall, reconsidered.'),
  minion('ember-queen', 'Queen of Sparks', 'ember', 6, 5, 6, '♛', ['frenzy', 'lifedrain'], null,
    '<b>Frenzy. Lifedrain.</b> She collects her debts twice.'),
  spell('ember-cataclysm', 'Ninth Cataclysm', 'ember', 8, '✹', { kind: 'damageAll', amount: 5 },
    'Deal <b>5 damage</b> to ALL minions. The tide that burns.'),

  // ---- Tide: fifteen cards of frost, draw and control ----
  minion('tide-minnow', 'Glass Minnow', 'tide', 1, 1, 2, '♓', [], { kind: 'draw', amount: 1 },
    'When played, <b>draw a card</b>.'),
  minion('tide-sentry', 'Harbour Sentry', 'tide', 2, 1, 5, '⚓', ['guard'], null,
    '<b>Guard.</b> Nothing docks without her say.'),
  spell('tide-frost', 'Frostbind', 'tide', 2, '❄', { kind: 'freeze', target: 'enemyMinion' },
    '<b>Freeze</b> an enemy minion. It misses its next turn.'),
  minion('tide-serpent', 'Riptide Serpent', 'tide', 3, 3, 4, '♆', ['frostbite'], null,
    '<b>Frostbite.</b> Its bite is a winter harbour.'),
  spell('tide-surge', 'Surge of Letters', 'tide', 3, '✉', { kind: 'draw', amount: 2 },
    '<b>Draw 2 cards.</b> Every bottle held an answer.'),
  minion('tide-oracle', 'Tide Oracle', 'tide', 3, 2, 4, '☾', [], { kind: 'armor', amount: 4 },
    'When played, gain <b>4 Armor</b>.'),
  minion('tide-crab', 'Breakwater Crab', 'tide', 4, 3, 7, '♋', ['guard', 'ward'], null,
    '<b>Guard. Ward.</b> The pier, with opinions.'),
  spell('tide-bounce', 'Undertow', 'tide', 3, '↩', { kind: 'bounce', target: 'enemyMinion' },
    'Return an enemy minion to its owner\'s hand.'),
  minion('tide-whale', 'Lantern Whale', 'tide', 5, 5, 8, '♓', ['lifedrain'], null,
    '<b>Lifedrain.</b> Its song mends the fleet.'),
  spell('tide-wave', 'Freezing Wave', 'tide', 5, '❄', { kind: 'freezeAllFoe', amount: 1 },
    'Deal <b>1 damage</b> to all enemy minions and <b>Freeze</b> them.'),
  minion('tide-admiral', 'Admiral of Mists', 'tide', 5, 4, 6, '⚓', [], { kind: 'summon', token: 'tide-sentry', count: 1 },
    'When played, summon a <b>Harbour Sentry</b>.'),
  spell('tide-depths', 'Call the Depths', 'tide', 6, '♆', { kind: 'destroy', target: 'enemyMinion' },
    '<b>Destroy</b> an enemy minion. The sea keeps it.'),
  minion('tide-leviathan', 'Ninth Leviathan', 'tide', 8, 8, 10, '♆', ['guard', 'frostbite'], null,
    '<b>Guard. Frostbite.</b> The harbour is its doorway.'),
  minion('tide-singer', 'Siren of the Steps', 'tide', 4, 4, 4, '♪', ['ward'], { kind: 'freeze', target: 'enemyMinion' },
    'When played, <b>Freeze</b> an enemy minion. <b>Ward.</b>'),
  spell('tide-renewal', 'Spring Renewal', 'tide', 4, '✚', { kind: 'heal', amount: 8, target: 'hero' },
    'Restore <b>8 Health</b> to your hero and <b>draw a card</b>.'),

  // ---- Thorn: fifteen cards of growth, venom and swarms ----
  minion('thorn-sprout', 'Briar Sprout', 'thorn', 1, 1, 1, '⚘', ['bloom'], null,
    '<b>Bloom.</b> Small today. A hedge by Friday.'),
  minion('thorn-bee', 'Lantern Bee', 'thorn', 1, 2, 1, '✿', ['venom'], null,
    '<b>Venom.</b> One sting, any size of problem.'),
  minion('thorn-fox', 'Bramble Fox', 'thorn', 2, 3, 2, '♞', ['rush'], null,
    '<b>Rush.</b> It knows every gap in the fence.'),
  spell('thorn-growth', 'Wild Growth', 'thorn', 2, '⚘', { kind: 'buff', atk: 2, hp: 3, target: 'friendlyMinion' },
    'Give a friendly minion <b>+2/+3</b>.'),
  minion('thorn-stag', 'Mossback Stag', 'thorn', 3, 3, 5, '♞', ['bloom'], null,
    '<b>Bloom.</b> A forest learning to walk.'),
  minion('thorn-witch', 'Hedge Witch', 'thorn', 3, 3, 3, '☾', [], { kind: 'heal', amount: 5, target: 'hero' },
    'When played, restore <b>5 Health</b> to your hero.'),
  spell('thorn-swarm', 'Seedling Swarm', 'thorn', 3, '✿', { kind: 'summon', token: 'thorn-sprout', count: 3 },
    'Summon <b>three Briar Sprouts</b>.'),
  minion('thorn-bear', 'Thornwall Bear', 'thorn', 4, 4, 7, '♜', ['guard', 'thorns'], null,
    '<b>Guard. Thorns 1.</b> Hug responsibly.'),
  minion('thorn-asp', 'Gilded Asp', 'thorn', 4, 2, 4, '♆', ['venom', 'ward'], null,
    '<b>Venom. Ward.</b> Jewellery with a grudge.'),
  spell('thorn-poison', 'Venom Rain', 'thorn', 4, '☂', { kind: 'damageAllFoe', amount: 1, venom: true },
    'Deal <b>1 damage</b> to all enemy minions. <b>Venom</b> does the rest.'),
  minion('thorn-treant', 'Old Man Treant', 'thorn', 6, 6, 9, '⚘', ['guard', 'bloom'], null,
    '<b>Guard. Bloom.</b> He was here before the harbour.'),
  minion('thorn-queen', 'Queen of Brambles', 'thorn', 6, 5, 7, '♛', [], { kind: 'buffAll', atk: 2, hp: 2 },
    'When played, your other minions gain <b>+2/+2</b>.'),
  spell('thorn-rebirth', 'Rebirth', 'thorn', 5, '✿', { kind: 'healAllFriendly', amount: 6 },
    'Restore <b>6 Health</b> to all your minions and your hero.'),
  minion('thorn-hydra', 'Nine-Head Hydra', 'thorn', 7, 7, 7, '♆', ['frenzy', 'venom'], null,
    '<b>Frenzy. Venom.</b> Count the heads. Then recount.'),
  spell('thorn-overgrow', 'Overgrow the Court', 'thorn', 7, '⚘', { kind: 'buffAll', atk: 3, hp: 3 },
    'Give all your minions <b>+3/+3</b>.'),

  // ---- Star: fifteen cards of wards, echoes and strange light ----
  minion('star-mote', 'Star Mote', 'star', 1, 1, 1, '✦', ['ward'], null,
    '<b>Ward.</b> A wish with a bodyguard.'),
  minion('star-acolyte', 'Comet Acolyte', 'star', 2, 2, 2, '☄', [], { kind: 'energy', amount: 1 },
    'When played, gain <b>1 Energy</b> this turn.'),
  spell('star-dart', 'Starfall Dart', 'star', 1, '✦', { kind: 'damage', amount: 2, target: 'any' },
    'Deal <b>2 damage</b> to any target.'),
  minion('star-knight', 'Eclipse Knight', 'star', 3, 3, 4, '♞', ['ward'], null,
    '<b>Ward.</b> The shadow arrives first.'),
  minion('star-bell', 'Funeral Bell', 'star', 3, 0, 6, '♪', ['echo'], { kind: 'echoDraw', amount: 2 },
    '<b>Echo:</b> draw 2 cards. It tolls for whoever listens.'),
  spell('star-ward', 'Aegis of Dawn', 'star', 2, '☀', { kind: 'wardAll' },
    'Give all your minions <b>Ward</b>.'),
  minion('star-priest', 'Moon Priest', 'star', 4, 3, 6, '☾', ['lifedrain'], { kind: 'heal', amount: 4, target: 'hero' },
    'When played, restore <b>4 Health</b>. <b>Lifedrain.</b>'),
  minion('star-golem', 'Constellation Golem', 'star', 4, 5, 5, '✦', ['echo'], { kind: 'echoSummon', token: 'star-mote', count: 2 },
    '<b>Echo:</b> summon two Star Motes.'),
  spell('star-nova', 'Nova', 'star', 5, '✹', { kind: 'damageAllFoe', amount: 3 },
    'Deal <b>3 damage</b> to all enemy minions.'),
  minion('star-dragon', 'Aurora Dragon', 'star', 6, 7, 6, '♆', ['ward', 'pierce'], null,
    '<b>Ward. Pierce.</b> Weather with teeth.'),
  spell('star-time', 'Borrowed Hour', 'star', 3, '⌛', { kind: 'draw', amount: 1, energy: 2 },
    '<b>Draw a card</b> and gain <b>2 Energy</b> this turn.'),
  minion('star-judge', 'The Ninth Judge', 'star', 7, 6, 9, '♜', ['guard', 'ward'], { kind: 'destroy', target: 'enemyMinion' },
    'When played, <b>destroy</b> an enemy minion. <b>Guard. Ward.</b>'),
  minion('star-twin', 'Twin Comets', 'star', 5, 4, 4, '☄', ['frenzy', 'rush'], null,
    '<b>Rush. Frenzy.</b> They race each other, not you.'),
  spell('star-verdict', 'Final Verdict', 'star', 6, '⚖', { kind: 'damage', amount: 8, target: 'enemyMinion' },
    'Deal <b>8 damage</b> to an enemy minion.'),
  minion('star-sovereign', 'Sovereign of the Ninth Tide', 'star', 9, 9, 9, '♛', ['ward', 'lifedrain', 'frenzy'], null,
    '<b>Ward. Lifedrain. Frenzy.</b> The last lantern is hers.'),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export function cardsOfFaction(faction) {
  return CARDS.filter((c) => c.faction === faction);
}

// A ready-made 30-card starter deck: two copies of each of a faction's
// fifteen cards, trimmed to the thirty-card limit by the caller.
export function starterDeck(faction) {
  const ids = cardsOfFaction(faction).flatMap((c) => [c.id, c.id]);
  return ids.slice(0, 30);
}

// Mixed decks for rivals and quick duels: mostly one faction, splashed
// with a second, weighted toward the cheap end so games start fast.
export function blendedDeck(main, splash, seedFn) {
  const pool = [];
  for (const c of cardsOfFaction(main)) pool.push(c.id, c.id);
  for (const c of cardsOfFaction(splash)) if (c.cost <= 6) pool.push(c.id);
  pool.sort((a, b) => CARD_BY_ID[a].cost - CARD_BY_ID[b].cost);
  const deck = [];
  const cheap = pool.filter((id) => CARD_BY_ID[id].cost <= 3);
  const rest = pool.filter((id) => CARD_BY_ID[id].cost > 3);
  deck.push(...cheap.slice(0, 14), ...rest.slice(0, 16));
  // Deterministic shuffle so a seeded duel replays identically.
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(seedFn() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.slice(0, 30);
}
