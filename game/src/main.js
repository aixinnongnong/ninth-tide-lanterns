// Lanterns of the Ninth Tide — boot, campaign progress, duel flow,
// input (mouse and keyboard), the animated foe turn, and screenshot
// staging (?shot=title|battle|victory|defeat) for the entry's pictures.

import { CARD_BY_ID, blendedDeck, starterDeck } from './cards.js';
import { PLAYER_HERO, RIVALS } from './rivals.js';
import {
  attack, attackTargets, canAttack, canPlay, endTurn, legalTargets,
  makeRng, needsTarget, newDuel, playCard, stageShowcaseDuel,
} from './engine.js';
import { aiStep } from './ai.js';
import { renderBattle } from './render.js';
import {
  campaignScreen, collectionScreen, defeatScreen, forgeScreen,
  helpScreen, titleScreen, victoryScreen,
} from './screens.js';
import { bigBanner, burstAtElement, floatAtElement, paintBackdrop } from './fx.js';
import { isMuted, setMuted, sfx, startPad } from './audio.js';

const stage = document.getElementById('stage');
const params = new URLSearchParams(location.search);
const seedBase = Number(params.get('seed')) || (Date.now() % 100000000);

// ---- persistent campaign progress (best effort; never required) ----
function loadProgress() {
  const lockedByRivals = new Set(RIVALS.flatMap((r) => r.unlocks));
  const fresh = {
    beaten: 0,
    unlocked: new Set(Object.keys(CARD_BY_ID).filter((id) => !lockedByRivals.has(id))),
  };
  try {
    const raw = localStorage.getItem('ninth-tide-progress');
    if (!raw) return fresh;
    const saved = JSON.parse(raw);
    return { beaten: saved.beaten || 0, unlocked: new Set(saved.unlocked || [...fresh.unlocked]) };
  } catch { return fresh; }
}
function saveProgress() {
  try {
    localStorage.setItem('ninth-tide-progress', JSON.stringify({
      beaten: app.progress.beaten, unlocked: [...app.progress.unlocked],
    }));
  } catch { /* private mode: progress simply will not persist */ }
}

const app = {
  progress: loadProgress(),
  forgeDeck: [],
  duel: null, rival: null, rivalIndex: null, nextRivalIndex: null,
  ui: freshUi(),
  duelCount: 0,
};

function freshUi() {
  return {
    busy: false, muted: isMuted(), hint: '',
    selectedHand: null, selectedAttacker: null,
    targetUids: new Set(), heroTargets: new Set(),
    justSummoned: new Set(), justDrew: false,
  };
}

function clearSelection() {
  app.ui.selectedHand = null;
  app.ui.selectedAttacker = null;
  app.ui.targetUids = new Set();
  app.ui.heroTargets = new Set();
  app.ui.hint = defaultHint();
}

function defaultHint() {
  const state = app.duel;
  if (!state || state.over) return '';
  if (state.active !== 'player') return `${state.foe.name} is thinking…`;
  const anyPlay = state.player.hand.some((_, i) => canPlay(state, 'player', i));
  const anyAttack = state.player.board.some((m) => canAttack(state, 'player', m));
  if (anyPlay && anyAttack) return 'Play a glowing card, or click a green-ringed minion to attack.';
  if (anyPlay) return 'Click a glowing card in your hand to play it.';
  if (anyAttack) return 'Click a green-ringed minion, then choose its target.';
  return 'Nothing left to do — press Enter or End Turn.';
}

// ---- event effects: turn engine events into sound and floating text ----
function drainEvents() {
  const state = app.duel;
  if (!state) return;
  const events = state.events.splice(0);
  app.ui.justSummoned = new Set(events.filter((e) => e.kind === 'summon').map((e) => e.uid));
  app.ui.justDrew = events.some((e) => e.kind === 'draw' && e.side === 'player');
  for (const e of events) {
    const minionEl = e.uid !== undefined
      ? stage.querySelector(`[data-uid="${e.uid}"]`) : null;
    const heroEl = e.side ? stage.querySelector(`[data-hero="${e.side}"]`) : null;
    switch (e.kind) {
      case 'damage': floatAtElement(minionEl, `-${e.amount}`, '#ff8a70', 30); sfx.hit(); break;
      case 'damageHero':
        floatAtElement(heroEl, `-${e.amount}`, '#ff6b57', 38);
        burstAtElement(heroEl, '#ff8a70', 14); sfx.heroHit();
        document.getElementById('battle-table')?.classList.add('shake');
        break;
      case 'heal': case 'healHero': floatAtElement(minionEl || heroEl, `+${e.amount}`, '#9fe8b4', 28); sfx.heal(); break;
      case 'buff': floatAtElement(minionEl, e.text, '#ffd97a', 26); sfx.buff(); break;
      case 'freeze': floatAtElement(minionEl, '❄ FROZEN', '#bfe9ff', 24); sfx.freeze(); break;
      case 'wardPop': floatAtElement(minionEl, 'WARD POPPED', '#ffe9b0', 22); sfx.ward(); break;
      case 'venom': floatAtElement(minionEl, '☠ VENOM', '#b9ecc6', 24); break;
      case 'death': sfx.death(); break;
      case 'summon': sfx.summon(); break;
      case 'play': sfx.play(); break;
      case 'draw': if (e.side === 'player') sfx.draw(); break;
      case 'attack': sfx.attack(); minionEl?.classList.add('lunge'); break;
      case 'armor': floatAtElement(heroEl, `🛡 +${e.amount}`, '#dfe9f2', 26); break;
      case 'energy': floatAtElement(heroEl, `⚡ +${e.amount}`, '#bfe9ff', 26); break;
      default: break;
    }
  }
}

function paintDuel() {
  renderBattle(stage, app.duel, app.ui, handlers);
  drainEvents();
  app.ui.justSummoned = new Set();
  app.ui.justDrew = false;
}

const handlers = {
  onHandCard(index) {
    const state = app.duel;
    if (!state || app.ui.busy || state.active !== 'player' || state.over) return;
    startPad();
    if (!canPlay(state, 'player', index)) { sfx.error(); return; }
    const def = CARD_BY_ID[state.player.hand[index]];
    clearSelection();
    if (needsTarget(def)) {
      const targets = legalTargets(state, 'player', def.effect);
      if (targets.length === 0) { playAndPaint(index, null); return; }
      app.ui.selectedHand = index;
      app.ui.targetUids = new Set(targets.filter((t) => t.kind === 'minion').map((t) => t.uid));
      app.ui.heroTargets = new Set(targets.filter((t) => t.kind === 'hero').map((t) => t.side));
      app.ui.hint = `Choose a target for ${def.name} (Esc to cancel).`;
      sfx.click();
      paintDuel();
    } else {
      playAndPaint(index, null);
    }
  },
  onBoardMinion(side, uid) {
    const state = app.duel;
    if (!state || app.ui.busy || state.active !== 'player' || state.over) return;
    startPad();
    if (app.ui.selectedHand !== null && app.ui.targetUids.has(uid)) {
      playAndPaint(app.ui.selectedHand, { kind: 'minion', side, uid });
      return;
    }
    if (app.ui.selectedAttacker !== null && side === 'foe' && app.ui.targetUids.has(uid)) {
      attackAndPaint(app.ui.selectedAttacker, { kind: 'minion', side, uid });
      return;
    }
    if (side === 'player') {
      const m = state.player.board.find((x) => x.uid === uid);
      if (m && canAttack(state, 'player', m)) {
        clearSelection();
        app.ui.selectedAttacker = uid;
        const targets = attackTargets(state, 'player');
        app.ui.targetUids = new Set(targets.filter((t) => t.kind === 'minion').map((t) => t.uid));
        app.ui.heroTargets = new Set(targets.filter((t) => t.kind === 'hero').map((t) => t.side));
        const guardNote = app.ui.heroTargets.size === 0 ? ' A Guard blocks the way!' : '';
        app.ui.hint = `${m.name} attacks — choose a target.${guardNote}`;
        sfx.click();
        paintDuel();
      } else if (m) {
        app.ui.hint = m.frozenTurns > 0 ? `${m.name} is frozen solid.`
          : m.justPlayed ? `${m.name} just arrived — it attacks next round (Rush would strike now).`
            : `${m.name} has already attacked this turn.`;
        sfx.error();
        paintDuel();
      }
    }
  },
  onHero(side) {
    const state = app.duel;
    if (!state || app.ui.busy || state.over) return;
    if (app.ui.selectedHand !== null && app.ui.heroTargets.has(side)) {
      playAndPaint(app.ui.selectedHand, { kind: 'hero', side });
    } else if (app.ui.selectedAttacker !== null && app.ui.heroTargets.has(side)) {
      attackAndPaint(app.ui.selectedAttacker, { kind: 'hero', side });
    }
  },
  onEndTurn() {
    const state = app.duel;
    if (!state || app.ui.busy || state.active !== 'player' || state.over) return;
    startPad();
    clearSelection();
    endTurn(state);
    app.ui.hint = defaultHint();
    paintDuel();
    runFoeTurn();
  },
  onConcede() {
    const state = app.duel;
    if (!state || state.over) return;
    state.player.hp = 0;
    state.over = true;
    state.winner = 'foe';
    finishDuel();
  },
  onMute() {
    setMuted(!isMuted());
    app.ui.muted = isMuted();
    paintDuel();
  },
};

function playAndPaint(index, target) {
  const state = app.duel;
  clearSelection();
  playCard(state, 'player', index, target);
  app.ui.hint = defaultHint();
  paintDuel();
  if (state.over) finishDuel();
}

function attackAndPaint(uid, target) {
  const state = app.duel;
  clearSelection();
  attack(state, 'player', uid, target);
  app.ui.hint = defaultHint();
  paintDuel();
  if (state.over) finishDuel();
}

function runFoeTurn() {
  const state = app.duel;
  if (state.over) { finishDuel(); return; }
  app.ui.busy = true;
  bigBanner(`${state.foe.name}'s Turn`, '#ffb59d');
  const style = app.rival ? app.rival.style : 'balanced';
  const step = () => {
    if (state.over) { app.ui.busy = false; paintDuel(); finishDuel(); return; }
    const acted = aiStep(state, style);
    app.ui.hint = defaultHint();
    paintDuel();
    if (acted && !state.over) {
      setTimeout(step, 820);
    } else if (!state.over) {
      setTimeout(() => {
        endTurn(state);
        app.ui.busy = false;
        app.ui.hint = defaultHint();
        paintDuel();
        if (state.over) { finishDuel(); return; }
        bigBanner('Your Turn', '#ffe9b0');
        sfx.turn();
      }, 650);
    } else {
      app.ui.busy = false;
      finishDuel();
    }
  };
  setTimeout(step, 900);
}

function finishDuel() {
  const state = app.duel;
  app.ui.busy = false;
  const won = state.winner === 'player';
  let newUnlocks = [];
  if (won && app.rivalIndex !== null) {
    if (app.rivalIndex === app.progress.beaten) app.progress.beaten += 1;
    for (const id of app.rival.unlocks) {
      if (!app.progress.unlocked.has(id)) { app.progress.unlocked.add(id); newUnlocks.push(id); }
    }
    saveProgress();
  }
  app.nextRivalIndex = won && app.rivalIndex !== null && app.rivalIndex + 1 < RIVALS.length
    ? app.rivalIndex + 1 : null;
  setTimeout(() => {
    if (won) { sfx.victory(); victoryScreen(stage, app, state, app.rival, newUnlocks); }
    else { sfx.defeat(); defeatScreen(stage, app, state, app.rival); }
  }, 1100);
}

// ---- starting duels ----
function playerDeck(seed) {
  if (app.forgeDeck.length === 30) return app.forgeDeck.slice();
  return blendedDeck('ember', 'thorn', makeRng(seed + 77));
}

function beginDuel(rival, rivalIndex) {
  app.duelCount += 1;
  const seed = seedBase + app.duelCount * 131;
  app.rival = rival;
  app.rivalIndex = rivalIndex;
  app.ui = freshUi();
  const foeHero = { name: rival.name, title: rival.title, glyph: rival.glyph, hp: rival.hp, faction: rival.faction };
  const foeDeck = blendedDeck(rival.faction, rival.splash, makeRng(seed + 5));
  app.duel = newDuel({ ...PLAYER_HERO, faction: 'ember' }, playerDeck(seed), foeHero, foeDeck, seed);
  app.ui.hint = defaultHint();
  paintDuel();
  bigBanner(`⚔ ${rival.name}`, '#ffe9b0');
  startPad();
}

app.showTitle = () => { sfx.click(); titleScreen(stage, app); };
app.showCampaign = () => { sfx.click(); campaignScreen(stage, app); };
app.showCollection = () => { sfx.click(); collectionScreen(stage, app); };
app.showForge = () => { sfx.click(); forgeScreen(stage, app); };
app.showHelp = () => { sfx.click(); helpScreen(stage, app); };
app.startCampaignDuel = (i) => beginDuel(RIVALS[i], i);
app.quickDuel = () => {
  const i = Math.min(RIVALS.length - 1, Math.floor(Math.random() * (app.progress.beaten + 3)));
  beginDuel(RIVALS[i], null);
};
app.rematch = () => {
  if (app.rivalIndex !== null) beginDuel(RIVALS[app.rivalIndex], app.rivalIndex);
  else if (app.rival) beginDuel(app.rival, null);
  else app.showTitle();
};
app.forgeAdd = (id) => {
  if (app.forgeDeck.length >= 30) { sfx.error(); return; }
  if (app.forgeDeck.filter((x) => x === id).length >= 2) { sfx.error(); return; }
  app.forgeDeck.push(id);
  sfx.click();
  forgeScreen(stage, app);
};
app.forgeRemove = (id) => {
  const at = app.forgeDeck.indexOf(id);
  if (at >= 0) app.forgeDeck.splice(at, 1);
  forgeScreen(stage, app);
};
app.forgeClear = () => { app.forgeDeck = []; forgeScreen(stage, app); };
app.forgeLoadStarter = (faction) => {
  const wanted = starterDeck(faction).filter((id) => app.progress.unlocked.has(id));
  const fillers = Object.keys(CARD_BY_ID)
    .filter((id) => app.progress.unlocked.has(id))
    .sort((a, b) => CARD_BY_ID[a].cost - CARD_BY_ID[b].cost);
  const deck = wanted.slice();
  for (const id of fillers) {
    while (deck.length < 30 && deck.filter((x) => x === id).length < 2) deck.push(id);
    if (deck.length >= 30) break;
  }
  app.forgeDeck = deck.slice(0, 30);
  sfx.click();
  forgeScreen(stage, app);
};
app.forgeDuel = () => app.startCampaignDuel(Math.min(app.progress.beaten, RIVALS.length - 1));

document.addEventListener('keydown', (event) => {
  if (event.key === 'm' || event.key === 'M') { handlers.onMute(); return; }
  if (!app.duel || stage.querySelector('.title-screen')) return;
  if (event.key === 'Escape') { clearSelection(); paintDuel(); }
  else if (event.key === 'Enter') handlers.onEndTurn();
  else if (/^[1-9]$/.test(event.key)) handlers.onHandCard(Number(event.key) - 1);
});
document.addEventListener('pointerdown', () => startPad(), { once: true });

// ---- screenshot staging: real screens, real engine state ----
function stageShot(kind) {
  const rival = RIVALS[RIVALS.length - 1];
  if (kind === 'title') { titleScreen(stage, app); return; }
  app.rival = rival;
  app.rivalIndex = RIVALS.length - 1;
  const seed = seedBase;
  const foeHero = { name: rival.name, title: rival.title, glyph: rival.glyph, hp: rival.hp, faction: rival.faction };
  app.duel = newDuel({ ...PLAYER_HERO, faction: 'ember' },
    blendedDeck('ember', 'thorn', makeRng(seed + 77)), foeHero,
    blendedDeck(rival.faction, rival.splash, makeRng(seed + 5)), seed);
  if (kind === 'battle') {
    stageShowcaseDuel(app.duel);
    app.ui = freshUi();
    app.ui.hint = 'Play a glowing card, or click a green-ringed minion to attack. Guard must fall first!';
    paintDuel();
  } else if (kind === 'victory') {
    stageShowcaseDuel(app.duel);
    app.duel.foe.hp = 0;
    app.duel.player.hp = 14;
    app.duel.player.cardsPlayed = 23;
    app.duel.player.damageDealt = 40;
    app.duel.turn = 11;
    app.duel.over = true;
    app.duel.winner = 'player';
    app.nextRivalIndex = null;
    victoryScreen(stage, app, app.duel, rival, rival.unlocks);
  } else if (kind === 'defeat') {
    stageShowcaseDuel(app.duel);
    app.duel.player.hp = 0;
    app.duel.foe.hp = 9;
    app.duel.player.cardsPlayed = 19;
    app.duel.player.damageDealt = 31;
    app.duel.turn = 10;
    app.duel.over = true;
    app.duel.winner = 'foe';
    defeatScreen(stage, app, app.duel, rival);
  }
}

paintBackdrop();
const shot = params.get('shot');
if (shot) stageShot(shot);
else titleScreen(stage, app);

// Exposed for the playtest driver: real state, real handlers.
window.__ninthTide = { app, handlers };
