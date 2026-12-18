// DOM rendering for Lanterns of the Ninth Tide: the card face, the hero
// plates, both boards, both hands, the energy pips and the battle log.
// The engine owns the truth; this file only paints it and reports clicks.

import { CARD_BY_ID, FACTIONS } from './cards.js';
import { canAttack, canPlay } from './engine.js';

export function el(tag, className, html) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html !== undefined) node.innerHTML = html;
  return node;
}

const KEYWORD_LABEL = {
  guard: 'GUARD', rush: 'RUSH', ward: 'WARD', venom: 'VENOM', frostbite: 'FROSTBITE',
  lifedrain: 'LIFEDRAIN', frenzy: 'FRENZY', echo: 'ECHO', bloom: 'BLOOM',
  pierce: 'PIERCE', thorns: 'THORNS',
};

export function cardFace(def, opts = {}) {
  const card = el('div', `card ${def.faction} ${opts.size || ''} ${opts.classes || ''}`);
  const faction = FACTIONS[def.faction];
  const atk = opts.atk !== undefined ? opts.atk : def.atk;
  const hp = opts.hp !== undefined ? opts.hp : def.hp;
  const hurt = def.type === 'minion' && hp < (opts.maxHp !== undefined ? opts.maxHp : def.hp);
  card.innerHTML = `
    <div class="cost">${def.cost}</div>
    <div class="card-name">${def.name}</div>
    <div class="art">${def.glyph}<span class="shape">${faction.shape}</span></div>
    <div class="type-line">${faction.shape} ${faction.name} ${def.type === 'minion' ? 'Minion' : 'Spell'}</div>
    <div class="rules">${def.text}</div>
    ${def.type === 'minion' ? `<div class="stats"><div class="atk">${atk}</div><div class="hp ${hurt ? 'hurt' : ''}">${hp}</div></div>` : ''}
    ${opts.badges && opts.badges.length ? `<div class="badges">${opts.badges.map((b) => `<span class="badge">${b}</span>`).join('')}</div>` : ''}`;
  card.title = `${def.name} — ${def.cost} energy. ${def.text.replace(/<[^>]+>/g, '')}`;
  if (opts.uid !== undefined) card.dataset.uid = opts.uid;
  if (opts.handIndex !== undefined) card.dataset.handIndex = opts.handIndex;
  if (opts.onClick) card.addEventListener('click', opts.onClick);
  return card;
}

export function cardBack(size = '') {
  const card = el('div', `card back ${size}`);
  card.innerHTML = '<div class="back-glyph">♨</div><div class="back-word">NINTH TIDE</div>';
  return card;
}

function minionBadges(m) {
  const badges = [];
  for (const k of m.keywords) if (KEYWORD_LABEL[k]) badges.push(KEYWORD_LABEL[k]);
  return badges.slice(0, 3);
}

function heroPlate(state, side, ui, handlers) {
  const s = state[side];
  const wrap = el('div', 'hero');
  wrap.dataset.hero = side;
  if (ui.heroTargets && ui.heroTargets.has(side)) {
    wrap.classList.add('targetable');
    wrap.addEventListener('click', () => handlers.onHero(side));
  }
  const portrait = el('div', 'portrait', s.glyph);
  portrait.style.background = `radial-gradient(circle at 35% 30%, ${FACTIONS[s.faction].colour}cc, #0d2f45 78%)`;
  wrap.appendChild(portrait);
  const names = el('div', '', `<div class="hero-name">${s.name}</div><div class="hero-sub">${s.title}</div>`);
  wrap.appendChild(names);
  const life = el('div', 'life', `<div class="life-orb" title="Health">${s.hp}</div>`
    + (s.armor > 0 ? `<div class="armor-orb" title="Armor">🛡${s.armor}</div>` : ''));
  wrap.appendChild(life);
  return wrap;
}

function energyPips(s) {
  const wrap = el('div', 'energy');
  for (let i = 0; i < Math.max(s.maxEnergy, 1); i++) {
    wrap.appendChild(el('div', `pip ${i < s.energy ? 'full' : ''}`));
  }
  wrap.appendChild(el('span', 'energy-label', `${s.energy}/${s.maxEnergy} energy`));
  return wrap;
}

function pileBox(icon, label, count) {
  return el('div', 'pile', `<div class="pile-icon">${icon}</div><div>${label} ${count}</div>`);
}

function boardRow(state, side, ui, handlers) {
  const row = el('div', 'board-row');
  const board = state[side].board;
  if (board.length === 0) {
    row.appendChild(el('div', 'empty-note',
      side === 'player' ? 'Your side of the pier — play minions here' : `${state.foe.name}'s side of the pier`));
    return row;
  }
  for (const m of board) {
    const classes = [];
    if (m.frozenTurns > 0) classes.push('frozen');
    if (m.wardUp) classes.push('warded');
    if (side === 'player' && canAttack(state, 'player', m) && !ui.busy) classes.push('can-attack');
    if (side === 'player' && m.attacksLeft === 0 && state.active === 'player') classes.push('exhausted');
    if (ui.targetUids && ui.targetUids.has(m.uid)) classes.push('targetable');
    if (ui.selectedAttacker === m.uid) classes.push('selected');
    if (ui.justSummoned && ui.justSummoned.has(m.uid)) classes.push('summon-in');
    const card = cardFace(CARD_BY_ID[m.cardId], {
      size: 'small', classes: classes.join(' '), uid: m.uid,
      atk: m.atk, hp: m.hp, maxHp: m.maxHp, badges: minionBadges(m),
      onClick: () => handlers.onBoardMinion(side, m.uid),
    });
    row.appendChild(card);
  }
  return row;
}

export function renderBattle(stage, state, ui, handlers) {
  stage.innerHTML = '';
  const table = el('div', 'table');
  table.id = 'battle-table';

  // Foe hero row: plate, piles, face-down hand.
  const foeRow = el('div', 'hero-row');
  foeRow.appendChild(heroPlate(state, 'foe', ui, handlers));
  foeRow.appendChild(pileBox('🂠', 'Deck', state.foe.deck.length));
  foeRow.appendChild(energyPips(state.foe));
  const foeHand = el('div', 'foe-hand');
  state.foe.hand.forEach(() => foeHand.appendChild(cardBack()));
  foeRow.appendChild(foeHand);
  table.appendChild(foeRow);

  table.appendChild(boardRow(state, 'foe', ui, handlers));

  // Middle band: turn banner, log, end turn.
  const mid = el('div', 'mid-band');
  mid.appendChild(el('div', 'turn-banner',
    state.over ? 'Duel over' : state.active === 'player' ? `⚔ Your turn · Round ${state.turn}` : `☾ ${state.foe.name}'s turn · Round ${state.turn}`));
  const log = el('div', 'battle-log');
  for (const line of state.log.slice(-3)) {
    log.appendChild(el('div', line.who === 'foe' ? 'log-foe' : line.who === 'you' ? 'log-you' : '', line.text));
  }
  mid.appendChild(log);
  const endBtn = el('button', 'btn primary', 'End Turn ⏎');
  endBtn.id = 'end-turn-btn';
  endBtn.disabled = state.over || state.active !== 'player' || ui.busy;
  endBtn.addEventListener('click', handlers.onEndTurn);
  mid.appendChild(endBtn);
  const concede = el('button', 'btn small', 'Concede');
  concede.addEventListener('click', handlers.onConcede);
  mid.appendChild(concede);
  const mute = el('button', 'btn small', ui.muted ? '🔇 Sound' : '🔊 Sound');
  mute.addEventListener('click', handlers.onMute);
  mid.appendChild(mute);
  table.appendChild(mid);

  table.appendChild(boardRow(state, 'player', ui, handlers));

  // Player hero row.
  const playerRow = el('div', 'hero-row');
  playerRow.appendChild(heroPlate(state, 'player', ui, handlers));
  playerRow.appendChild(energyPips(state.player));
  playerRow.appendChild(pileBox('🂠', 'Deck', state.player.deck.length));
  playerRow.appendChild(pileBox('✋', 'Hand', state.player.hand.length));
  table.appendChild(playerRow);

  table.appendChild(el('div', 'hint-line', ui.hint || ''));

  // Player hand, fanned.
  const hand = el('div', 'hand-row');
  state.player.hand.forEach((cardId, i) => {
    const def = CARD_BY_ID[cardId];
    const playable = !ui.busy && canPlay(state, 'player', i);
    const classes = [];
    if (playable) classes.push('playable');
    else if (state.active === 'player') classes.push('unaffordable');
    if (ui.selectedHand === i) classes.push('selected');
    if (ui.justDrew) classes.push('deal-in');
    const card = cardFace(def, {
      classes: classes.join(' '), handIndex: i,
      onClick: () => handlers.onHandCard(i),
    });
    card.style.transform = `rotate(${(i - (state.player.hand.length - 1) / 2) * 2.2}deg)`;
    hand.appendChild(card);
  });
  table.appendChild(hand);

  stage.appendChild(table);
  const status = document.getElementById('status');
  if (status) {
    status.textContent = `Round ${state.turn}. You ${state.player.hp} health, ${state.foe.name} ${state.foe.hp} health.`;
  }
}
