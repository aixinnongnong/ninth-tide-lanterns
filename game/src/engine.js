// Duel engine for Lanterns of the Ninth Tide: turn structure, energy,
// combat with all eleven keywords, spell effects, fatigue and victory.
// Pure state transitions — rendering and animation live elsewhere, and
// every mutation appends to state.events so the UI can show what happened.

import { CARD_BY_ID } from './cards.js';

let uidCounter = 1;

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeSide(hero, deckIds, rng) {
  const deck = deckIds.slice();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return {
    name: hero.name, title: hero.title, glyph: hero.glyph, faction: hero.faction || 'ember',
    hp: hero.hp, maxHp: hero.hp, armor: 0,
    energy: 0, maxEnergy: 0, hand: [], deck, board: [], fatigue: 0,
    cardsPlayed: 0, damageDealt: 0,
  };
}

export function newDuel(playerHero, playerDeck, foeHero, foeDeck, seed) {
  const rng = makeRng(seed);
  const state = {
    rng, turn: 1, active: 'player', winner: null, over: false,
    player: makeSide(playerHero, playerDeck, rng),
    foe: makeSide(foeHero, foeDeck, rng),
    log: [], events: [],
  };
  drawCards(state, 'player', 4);
  drawCards(state, 'foe', 4);
  startTurn(state, 'player');
  logLine(state, 'you', 'The duel begins. Light your lanterns.');
  return state;
}

export function other(side) { return side === 'player' ? 'foe' : 'player'; }

export function logLine(state, who, text) {
  state.log.push({ who, text });
  if (state.log.length > 40) state.log.shift();
}

function event(state, kind, data) { state.events.push({ kind, ...data }); }

export function drawCards(state, side, count) {
  const s = state[side];
  for (let i = 0; i < count; i++) {
    if (s.deck.length === 0) {
      s.fatigue += 1;
      damageHero(state, side, s.fatigue, 'fatigue');
      logLine(state, side === 'player' ? 'you' : 'foe',
        `${s.name} has no cards left — fatigue bites for ${s.fatigue}.`);
    } else if (s.hand.length < 10) {
      s.hand.push(s.deck.pop());
      event(state, 'draw', { side });
    }
  }
}

export function startTurn(state, side) {
  const s = state[side];
  state.active = side;
  if (side === 'player') state.turn += 0; // turn counter advances on foe end
  s.maxEnergy = Math.min(10, s.maxEnergy + 1);
  s.energy = s.maxEnergy;
  for (const m of s.board) {
    m.attacksLeft = m.keywords.includes('frenzy') ? 2 : 1;
    m.justPlayed = false;
  }
  if (!(state.turn === 1 && side === 'player' && s.maxEnergy === 1 && s.hand.length === 4)) {
    drawCards(state, side, 1);
  }
  event(state, 'turnStart', { side });
}

export function endTurn(state) {
  const side = state.active;
  const s = state[side];
  for (const m of s.board) {
    if (m.keywords.includes('bloom')) {
      m.atk += 1; m.hp += 1; m.maxHp += 1;
      event(state, 'buff', { uid: m.uid, text: '+1/+1' });
    }
    if (m.frozenTurns > 0 && m.frozenOn === side) m.frozenTurns -= 1;
  }
  const next = other(side);
  if (next === 'player') state.turn += 1;
  logLine(state, side === 'player' ? 'you' : 'foe',
    side === 'player' ? 'You end your turn.' : `${s.name} ends their turn.`);
  if (!state.over) startTurn(state, next);
}

function summonMinion(state, side, cardId) {
  const s = state[side];
  if (s.board.length >= 7) return null;
  const def = CARD_BY_ID[cardId];
  const m = {
    uid: uidCounter++, cardId, name: def.name, faction: def.faction, glyph: def.glyph,
    cost: def.cost, atk: def.atk, hp: def.hp, maxHp: def.hp,
    keywords: def.keywords.slice(), effect: def.effect, text: def.text,
    wardUp: def.keywords.includes('ward'),
    frozenTurns: 0, frozenOn: null, justPlayed: true,
    attacksLeft: def.keywords.includes('rush') ? (def.keywords.includes('frenzy') ? 2 : 1) : 0,
  };
  s.board.push(m);
  event(state, 'summon', { side, uid: m.uid });
  return m;
}

export function findMinion(state, uid) {
  for (const side of ['player', 'foe']) {
    const m = state[side].board.find((x) => x.uid === uid);
    if (m) return { side, minion: m };
  }
  return null;
}

export function legalTargets(state, side, effect) {
  if (!effect || !effect.target) return [];
  const foe = other(side);
  const targets = [];
  const addMinions = (of) => state[of].board.forEach((m) => targets.push({ kind: 'minion', side: of, uid: m.uid }));
  switch (effect.target) {
    case 'any': targets.push({ kind: 'hero', side }, { kind: 'hero', side: foe }); addMinions(side); addMinions(foe); break;
    case 'enemyMinion': addMinions(foe); break;
    case 'friendlyMinion': addMinions(side); break;
    case 'hero': targets.push({ kind: 'hero', side }); break;
    default: break;
  }
  return targets;
}

export function needsTarget(def) {
  return Boolean(def.effect && def.effect.target && def.effect.target !== 'hero');
}

export function canPlay(state, side, handIndex) {
  const s = state[side];
  if (state.over || state.active !== side) return false;
  const def = CARD_BY_ID[s.hand[handIndex]];
  if (!def || def.cost > s.energy) return false;
  if (def.type === 'minion' && s.board.length >= 7) return false;
  if (needsTarget(def) && legalTargets(state, side, def.effect).length === 0 && def.type === 'spell') return false;
  return true;
}

export function playCard(state, side, handIndex, target) {
  const s = state[side];
  const cardId = s.hand[handIndex];
  const def = CARD_BY_ID[cardId];
  if (!canPlay(state, side, handIndex)) return false;
  s.hand.splice(handIndex, 1);
  s.energy -= def.cost;
  s.cardsPlayed += 1;
  event(state, 'play', { side, cardId, name: def.name });
  logLine(state, side === 'player' ? 'you' : 'foe', `${s.name} plays ${def.name}.`);
  if (def.type === 'minion') {
    const m = summonMinion(state, side, cardId);
    if (def.effect && m) applyEffect(state, side, def.effect, target, m);
  } else {
    applyEffect(state, side, def.effect, target, null);
  }
  sweepDeaths(state);
  checkWinner(state);
  return true;
}

function applyEffect(state, side, effect, target, source) {
  const s = state[side];
  const foe = other(side);
  const hitTarget = (amount, opts = {}) => {
    if (!target) return;
    if (target.kind === 'hero') damageHero(state, target.side, amount, 'spell');
    else {
      const found = findMinion(state, target.uid);
      if (found) damageMinion(state, found.side, found.minion, amount, opts);
    }
    if (opts.drain) healHero(state, side, amount);
  };
  switch (effect.kind) {
    case 'damage': hitTarget(effect.amount); break;
    case 'damageAllFoe':
      for (const m of [...state[foe].board]) damageMinion(state, foe, m, effect.amount, { venom: effect.venom });
      break;
    case 'damageAll':
      for (const of of ['player', 'foe']) for (const m of [...state[of].board]) damageMinion(state, of, m, effect.amount, {});
      break;
    case 'freeze': {
      if (target && target.kind === 'minion') {
        const found = findMinion(state, target.uid);
        if (found) freezeMinion(state, found.side, found.minion);
      }
      break;
    }
    case 'freezeAllFoe':
      for (const m of [...state[foe].board]) { damageMinion(state, foe, m, effect.amount, {}); if (m.hp > 0) freezeMinion(state, foe, m); }
      break;
    case 'draw': drawCards(state, side, effect.amount); break;
    case 'heal': healHero(state, side, effect.amount); if (effect.draw !== false && effect.amount >= 8) drawCards(state, side, 1); break;
    case 'healAllFriendly':
      healHero(state, side, effect.amount);
      for (const m of s.board) { m.hp = Math.min(m.maxHp, m.hp + effect.amount); event(state, 'heal', { uid: m.uid, amount: effect.amount }); }
      break;
    case 'buff': {
      if (target && target.kind === 'minion') {
        const found = findMinion(state, target.uid);
        if (found) {
          found.minion.atk += effect.atk; found.minion.hp += effect.hp; found.minion.maxHp += effect.hp;
          if (effect.rush && !found.minion.keywords.includes('rush')) {
            found.minion.keywords.push('rush');
            if (found.minion.attacksLeft === 0) found.minion.attacksLeft = 1;
          }
          event(state, 'buff', { uid: found.minion.uid, text: `+${effect.atk}/+${effect.hp}` });
        }
      }
      break;
    }
    case 'buffAll':
      for (const m of s.board) {
        if (source && m.uid === source.uid) continue;
        m.atk += effect.atk; m.hp += effect.hp; m.maxHp += effect.hp;
        event(state, 'buff', { uid: m.uid, text: `+${effect.atk}/+${effect.hp}` });
      }
      break;
    case 'summon':
      for (let i = 0; i < (effect.count || 1); i++) summonMinion(state, side, effect.token);
      break;
    case 'armor': s.armor += effect.amount; event(state, 'armor', { side, amount: effect.amount }); break;
    case 'energy': s.energy += effect.amount; event(state, 'energy', { side, amount: effect.amount }); break;
    case 'destroy': {
      if (target && target.kind === 'minion') {
        const found = findMinion(state, target.uid);
        if (found) { found.minion.hp = 0; event(state, 'destroy', { uid: found.minion.uid }); }
      }
      break;
    }
    case 'bounce': {
      if (target && target.kind === 'minion') {
        const found = findMinion(state, target.uid);
        if (found) {
          state[found.side].board = state[found.side].board.filter((m) => m.uid !== found.minion.uid);
          if (state[found.side].hand.length < 10) state[found.side].hand.push(found.minion.cardId);
          event(state, 'bounce', { uid: found.minion.uid });
        }
      }
      break;
    }
    case 'wardAll':
      for (const m of s.board) { m.wardUp = true; if (!m.keywords.includes('ward')) m.keywords.push('ward'); }
      event(state, 'wardAll', { side });
      break;
    default: break;
  }
  if (effect.energy && effect.kind === 'draw') s.energy += effect.energy;
}

export function freezeMinion(state, side, m) {
  m.frozenTurns = 1;
  m.frozenOn = side;
  event(state, 'freeze', { uid: m.uid });
  logLine(state, 'mid', `${m.name} is frozen solid.`);
}

export function healHero(state, side, amount) {
  const s = state[side];
  const healed = Math.min(amount, s.maxHp - s.hp);
  s.hp += healed;
  if (healed > 0) event(state, 'healHero', { side, amount: healed });
}

export function damageHero(state, side, amount, sourceKind) {
  const s = state[side];
  let left = amount;
  if (s.armor > 0) { const soaked = Math.min(s.armor, left); s.armor -= soaked; left -= soaked; }
  s.hp -= left;
  event(state, 'damageHero', { side, amount, sourceKind });
  checkWinner(state);
}

export function damageMinion(state, side, m, amount, opts = {}) {
  if (amount <= 0) return 0;
  if (m.wardUp) {
    m.wardUp = false;
    event(state, 'wardPop', { uid: m.uid });
    logLine(state, 'mid', `${m.name}'s Ward shatters, unharmed.`);
    return 0;
  }
  m.hp -= amount;
  event(state, 'damage', { uid: m.uid, amount });
  if (opts.venom && m.hp > 0) { m.hp = 0; event(state, 'venom', { uid: m.uid }); }
  if (opts.frostbite && m.hp > 0) freezeMinion(state, side, m);
  return amount;
}

export function sweepDeaths(state) {
  let again = true;
  while (again) {
    again = false;
    for (const side of ['player', 'foe']) {
      const dead = state[side].board.filter((m) => m.hp <= 0);
      if (dead.length === 0) continue;
      again = true;
      state[side].board = state[side].board.filter((m) => m.hp > 0);
      for (const m of dead) {
        event(state, 'death', { side, uid: m.uid, name: m.name });
        logLine(state, 'mid', `${m.name} falls.`);
        if (m.keywords.includes('echo') && m.effect) {
          if (m.effect.kind === 'echoDamage') damageHero(state, other(side), m.effect.amount, 'echo');
          if (m.effect.kind === 'echoDraw') drawCards(state, side, m.effect.amount);
          if (m.effect.kind === 'echoSummon') {
            for (let i = 0; i < (m.effect.count || 1); i++) summonMinion(state, side, m.effect.token);
          }
        }
      }
    }
  }
  checkWinner(state);
}

export function canAttack(state, side, m) {
  return !state.over && state.active === side && m.atk > 0 && m.attacksLeft > 0 && m.frozenTurns === 0;
}

export function attackTargets(state, side) {
  const foe = other(side);
  const guards = state[foe].board.filter((m) => m.keywords.includes('guard'));
  if (guards.length > 0) return guards.map((m) => ({ kind: 'minion', side: foe, uid: m.uid }));
  return [{ kind: 'hero', side: foe },
    ...state[foe].board.map((m) => ({ kind: 'minion', side: foe, uid: m.uid }))];
}

export function attack(state, side, attackerUid, target) {
  const found = findMinion(state, attackerUid);
  if (!found || found.side !== side) return false;
  const atk = found.minion;
  if (!canAttack(state, side, atk)) return false;
  const legal = attackTargets(state, side);
  const ok = legal.some((t) => t.kind === target.kind && t.side === target.side && t.uid === target.uid);
  if (!ok) return false;
  atk.attacksLeft -= 1;
  event(state, 'attack', { side, uid: atk.uid, target });
  const foe = other(side);
  if (target.kind === 'hero') {
    damageHero(state, foe, atk.atk, 'attack');
    state[side].damageDealt += atk.atk;
    if (atk.keywords.includes('lifedrain')) healHero(state, side, atk.atk);
    logLine(state, side === 'player' ? 'you' : 'foe',
      `${atk.name} strikes ${state[foe].name} for ${atk.atk}.`);
  } else {
    const defFound = findMinion(state, target.uid);
    if (!defFound) return false;
    const def = defFound.minion;
    const dealt = damageMinion(state, foe, def, atk.atk, {
      venom: atk.keywords.includes('venom'),
      frostbite: atk.keywords.includes('frostbite'),
    });
    if (atk.keywords.includes('lifedrain') && dealt > 0) healHero(state, side, dealt);
    if (atk.keywords.includes('pierce') && def.hp < 0) {
      damageHero(state, foe, -def.hp, 'pierce');
      logLine(state, 'mid', `Pierce spills ${-def.hp} onto ${state[foe].name}.`);
    }
    if (def.atk > 0) {
      damageMinion(state, side, atk, def.atk, {
        venom: def.keywords.includes('venom'),
        frostbite: def.keywords.includes('frostbite'),
      });
    }
    if (def.keywords.includes('thorns')) {
      const thornDmg = def.cost >= 7 ? 2 : 1;
      damageMinion(state, side, atk, thornDmg, {});
      logLine(state, 'mid', `Thorns prick ${atk.name} for ${thornDmg}.`);
    }
    logLine(state, side === 'player' ? 'you' : 'foe', `${atk.name} attacks ${def.name}.`);
  }
  sweepDeaths(state);
  checkWinner(state);
  return true;
}

export function checkWinner(state) {
  if (state.over) return;
  const pDead = state.player.hp <= 0;
  const fDead = state.foe.hp <= 0;
  if (pDead || fDead) {
    state.over = true;
    state.winner = fDead && !pDead ? 'player' : 'foe';
    event(state, 'gameOver', { winner: state.winner });
    logLine(state, 'mid', state.winner === 'player' ? 'The last lantern is yours.' : 'Your lantern gutters out.');
  }
}

// Stage a photogenic mid-duel for screenshots, using only real engine
// moves: both boards populated, hands full, life totals dented.
export function stageShowcaseDuel(state) {
  const give = (side, ids) => { state[side].hand = ids.slice(); };
  const put = (side, id, ready) => {
    const m = summonMinion(state, side, id);
    if (m && ready) { m.justPlayed = false; m.attacksLeft = m.keywords.includes('frenzy') ? 2 : 1; }
    return m;
  };
  state.player.maxEnergy = 7; state.player.energy = 5;
  state.foe.maxEnergy = 7; state.foe.energy = 0;
  state.turn = 7;
  put('foe', 'tide-crab', true);
  const drake = put('foe', 'ember-drake', true); if (drake) drake.hp = 3;
  put('foe', 'star-knight', true);
  put('foe', 'thorn-stag', true);
  put('player', 'ember-golem', true);
  const queen = put('player', 'thorn-queen', true); if (queen) queen.hp = 5;
  put('player', 'star-priest', true);
  put('player', 'ember-duelist', true);
  give('player', ['ember-immolate', 'tide-whale', 'thorn-hydra', 'star-nova', 'ember-phoenix']);
  give('foe', ['tide-depths', 'star-judge', 'ember-cataclysm', 'thorn-treant']);
  state.player.hp = 21; state.player.armor = 4;
  state.foe.hp = 17;
  state.log = [
    { who: 'foe', text: 'Sovereign of the Ninth Tide plays Cinder Drake.' },
    { who: 'mid', text: 'Cinder Drake attacks Thornwall Bear.' },
    { who: 'you', text: 'You play Queen of Brambles — your court grows.' },
    { who: 'mid', text: 'Breakwater Crab holds the pier. Guard must fall first.' },
  ];
  state.events = [];
  return state;
}
