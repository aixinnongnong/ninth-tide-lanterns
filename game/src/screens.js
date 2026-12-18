// Every screen outside the duel: title, campaign ladder, collection,
// deck forge, how-to-play, and the victory and defeat screens.

import { CARDS, CARD_BY_ID, FACTIONS, KEYWORDS } from './cards.js';
import { RIVALS } from './rivals.js';
import { cardFace, el } from './render.js';

export const SCOPE_LINE = '60 cards · 12 rivals · 4 factions · 11 keywords';

function scopeStrip() {
  return el('div', 'scope-strip',
    '<span><b>60</b> cards to collect</span>'
    + '<span><b>12</b> rival duelists</span>'
    + '<span><b>4</b> factions</span>'
    + '<span><b>11</b> keywords</span>'
    + '<span><b>3</b> AI personalities</span>');
}

function factionLegend() {
  const wrap = el('div', 'faction-legend');
  for (const [key, f] of Object.entries(FACTIONS)) {
    const item = el('span', '', `<i style="color:${f.colour}">${f.shape}</i>${f.name} — ${f.motto}`);
    item.dataset.faction = key;
    wrap.appendChild(item);
  }
  return wrap;
}

export function titleScreen(stage, app) {
  stage.innerHTML = '';
  const screen = el('div', 'title-screen');
  screen.appendChild(el('div', 'game-title', 'Lanterns of<br>the Ninth Tide'));
  screen.appendChild(el('div', 'game-subtitle',
    'A dueling card game on a lantern-lit pier. Outplay twelve rival '
    + 'lantern-keepers, grow your collection from 60 cards, and take the last lantern.'));
  screen.appendChild(scopeStrip());
  const menu = el('div', 'menu');
  const items = [
    ['⚔ Campaign — 12 Rivals', () => app.showCampaign(), true],
    ['♨ Quick Duel', () => app.quickDuel(), false],
    ['✦ Deck Forge', () => app.showForge(), false],
    ['🂡 Collection — 60 Cards', () => app.showCollection(), false],
    ['? How to Play', () => app.showHelp(), false],
  ];
  for (const [label, fn, primary] of items) {
    const btn = el('button', `btn ${primary ? 'primary' : ''}`, label);
    btn.addEventListener('click', fn);
    menu.appendChild(btn);
  }
  screen.appendChild(menu);
  screen.appendChild(factionLegend());
  screen.appendChild(el('div', 'title-foot',
    `Campaign progress: ${app.progress.beaten} of 12 rivals beaten · `
    + `${app.progress.unlocked.size} of 60 cards unlocked · `
    + 'Mouse or keys 1–9, Enter to end turn'));
  stage.appendChild(screen);
}

function screenShell(stage, title, lede, app) {
  stage.innerHTML = '';
  const screen = el('div', 'screen');
  screen.appendChild(el('h1', '', title));
  if (lede) screen.appendChild(el('div', 'lede', lede));
  const bar = el('div', 'screen-bar');
  const back = el('button', 'btn small', '← Back to Title');
  back.addEventListener('click', () => app.showTitle());
  bar.appendChild(back);
  screen.appendChild(bar);
  stage.appendChild(screen);
  return screen;
}

export function campaignScreen(stage, app) {
  const screen = screenShell(stage, '⚔ The Ninth Tide Campaign',
    'Twelve lantern-keepers hold the pier, weakest to strongest. '
    + 'Beat one to challenge the next — each victory unlocks two new cards.', app);
  const ladder = el('div', 'ladder');
  RIVALS.forEach((rival, i) => {
    const locked = i > app.progress.beaten;
    const beaten = i < app.progress.beaten;
    const card = el('button', `panel rival-card ${locked ? 'locked' : ''} ${beaten ? 'beaten' : ''}`);
    const f = FACTIONS[rival.faction];
    const splash = FACTIONS[rival.splash];
    card.innerHTML = `
      ${beaten ? '<span class="stamp">★ BEATEN</span>' : locked ? '<span class="stamp">🔒 LOCKED</span>' : ''}
      <span class="glyph" style="color:${f.colour}">${rival.glyph}</span>
      <div class="rival-name">${i + 1}. ${rival.name}</div>
      <div class="rival-title">${rival.title}</div>
      <div class="rival-meta">
        ${f.shape} ${f.name} + ${splash.shape} ${splash.name} · ${rival.hp} health · ${rival.style} AI<br>
        <i>“${rival.quote}”</i><br>
        Unlocks: ${rival.unlocks.map((id) => CARD_BY_ID[id].name).join(' + ')}
      </div>`;
    card.disabled = locked;
    if (!locked) card.addEventListener('click', () => app.startCampaignDuel(i));
    ladder.appendChild(card);
  });
  const scroll = el('div', 'scroll-area');
  scroll.appendChild(ladder);
  screen.appendChild(scroll);
}

export function collectionScreen(stage, app) {
  const screen = screenShell(stage, '🂡 The 60-Card Collection',
    'Four factions of fifteen. Ember burns, Tide freezes, Thorn grows, Star wards. '
    + 'Locked cards join your collection as you beat rivals.', app);
  const scroll = el('div', 'scroll-area');
  for (const [key, f] of Object.entries(FACTIONS)) {
    scroll.appendChild(el('h2', 'gold',
      `${f.shape} ${f.name} — ${f.motto}`));
    const grid = el('div', 'card-grid');
    for (const def of CARDS.filter((c) => c.faction === key)) {
      const locked = !app.progress.unlocked.has(def.id);
      grid.appendChild(cardFace(def, {
        size: 'small',
        classes: locked ? 'unaffordable' : '',
        badges: locked ? ['🔒 LOCKED'] : [],
      }));
    }
    scroll.appendChild(grid);
  }
  screen.appendChild(scroll);
}

export function forgeScreen(stage, app) {
  const screen = screenShell(stage, '✦ Deck Forge',
    'Build a 30-card deck from your unlocked cards (max two copies each), '
    + 'or take a ready-made faction starter into the campaign.', app);
  const layout = el('div', 'forge-layout');
  const pool = el('div', 'forge-pool');
  const grid = el('div', 'card-grid');
  for (const def of CARDS) {
    if (!app.progress.unlocked.has(def.id)) continue;
    const count = app.forgeDeck.filter((id) => id === def.id).length;
    const card = cardFace(def, {
      size: 'mini', classes: count >= 2 ? 'unaffordable' : 'playable',
      badges: count ? [`×${count} IN DECK`] : [],
      onClick: () => app.forgeAdd(def.id),
    });
    grid.appendChild(card);
  }
  pool.appendChild(grid);
  layout.appendChild(pool);

  const side = el('div', 'panel forge-deck');
  side.appendChild(el('h2', '', `Your deck — ${app.forgeDeck.length}/30`));
  const curve = {};
  for (const id of app.forgeDeck) curve[CARD_BY_ID[id].cost] = (curve[CARD_BY_ID[id].cost] || 0) + 1;
  side.appendChild(el('div', '', 'Energy curve: '
    + Object.keys(curve).sort((a, b) => a - b).map((c) => `${c}⚡×${curve[c]}`).join(' · ')));
  const counts = {};
  for (const id of app.forgeDeck) counts[id] = (counts[id] || 0) + 1;
  const rows = el('div', '');
  rows.style.overflowY = 'auto';
  for (const [id, n] of Object.entries(counts).sort((a, b) => CARD_BY_ID[a[0]].cost - CARD_BY_ID[b[0]].cost)) {
    const def = CARD_BY_ID[id];
    const row = el('div', 'deck-row',
      `<span>${def.cost}⚡ ${FACTIONS[def.faction].shape} ${def.name}</span><span>×${n} <button title="Remove one">✕</button></span>`);
    row.querySelector('button').addEventListener('click', () => app.forgeRemove(id));
    rows.appendChild(row);
  }
  side.appendChild(rows);
  for (const [key, f] of Object.entries(FACTIONS)) {
    const btn = el('button', 'btn small', `${f.shape} Load ${f.name} starter`);
    btn.addEventListener('click', () => app.forgeLoadStarter(key));
    side.appendChild(btn);
  }
  const clear = el('button', 'btn small', 'Clear deck');
  clear.addEventListener('click', () => app.forgeClear());
  side.appendChild(clear);
  const use = el('button', 'btn primary',
    app.forgeDeck.length === 30 ? '⚔ Duel with this deck' : `Add ${30 - app.forgeDeck.length} more cards`);
  use.disabled = app.forgeDeck.length !== 30;
  use.addEventListener('click', () => app.forgeDuel());
  side.appendChild(use);
  layout.appendChild(side);
  screen.appendChild(layout);
}

export function helpScreen(stage, app) {
  const screen = screenShell(stage, '? How to Play',
    'Reduce the rival lantern-keeper to 0 health before they do the same to you.', app);
  const cols = el('div', 'help-cols');
  const left = el('div', 'panel help-box', `
    <h2>The duel</h2>
    <ul>
      <li>You start with 4 cards and 1 energy. Each round your energy grows by 1 (max 10) and refills, and you draw a card.</li>
      <li>Click a glowing card in your hand to play it. Spells and some minions then ask for a target — click a highlighted minion or hero.</li>
      <li>Minions can attack from the next round (Rush attacks at once). Click your minion, then its target. <b>Guard</b> minions must be attacked first.</li>
      <li>When a minion attacks another, both deal their attack to each other. Excess Pierce damage spills onto the hero.</li>
      <li>Run out of deck and fatigue burns you for 1, then 2, then 3…</li>
    </ul>
    <h2 style="margin-top:12px">Controls</h2>
    <p>Mouse: click cards and targets. Keys: <b>1–9</b> select a hand card,
    <b>Enter</b> ends the turn, <b>Esc</b> cancels a selection, <b>M</b> mutes.</p>`);
  const right = el('div', 'panel help-box',
    '<h2>The eleven keywords</h2><ul>'
    + Object.values(KEYWORDS).map((text) => `<li>${text}</li>`).join('')
    + '</ul><h2 style="margin-top:12px">The campaign</h2>'
    + '<p>Twelve rivals, three AI personalities: aggro races your face, '
    + 'control trades and removes, balanced does both. Every victory unlocks '
    + 'two of the 60 cards for your Deck Forge.</p>');
  cols.appendChild(left);
  cols.appendChild(right);
  screen.appendChild(cols);
}

function endStats(state) {
  const wrap = el('div', 'end-stats');
  const stats = [
    [state.turn, 'Rounds'],
    [state.player.cardsPlayed, 'Cards played'],
    [state.player.damageDealt, 'Face damage'],
    [`${Math.max(0, state.player.hp)}`, 'Health left'],
  ];
  for (const [value, label] of stats) {
    wrap.appendChild(el('div', 'panel stat', `<b>${value}</b><span>${label}</span>`));
  }
  return wrap;
}

export function victoryScreen(stage, app, state, rival, newUnlocks) {
  stage.innerHTML = '';
  const screen = el('div', 'end-screen');
  screen.appendChild(el('div', 'end-title win', '★ VICTORY ★'));
  screen.appendChild(el('div', 'end-quote',
    rival ? `“${rival.quote}” — ${rival.name}, defeated. The pier grows brighter.`
      : 'The last lantern is yours. The Ninth Tide bows.'));
  screen.appendChild(endStats(state));
  if (newUnlocks && newUnlocks.length) {
    const row = el('div', 'unlock-row');
    row.appendChild(el('div', 'unlock-label', 'New cards unlocked →'));
    for (const id of newUnlocks) row.appendChild(cardFace(CARD_BY_ID[id], { size: 'small' }));
    screen.appendChild(row);
  }
  const buttons = el('div', 'end-buttons');
  if (app.nextRivalIndex !== null && app.nextRivalIndex !== undefined) {
    const next = el('button', 'btn primary', `⚔ Next Rival: ${RIVALS[app.nextRivalIndex].name}`);
    next.addEventListener('click', () => app.startCampaignDuel(app.nextRivalIndex));
    buttons.appendChild(next);
  }
  const again = el('button', 'btn', 'Rematch');
  again.addEventListener('click', () => app.rematch());
  buttons.appendChild(again);
  const title = el('button', 'btn', 'Title Screen');
  title.addEventListener('click', () => app.showTitle());
  buttons.appendChild(title);
  screen.appendChild(buttons);
  stage.appendChild(screen);
}

export function defeatScreen(stage, app, state, rival) {
  stage.innerHTML = '';
  const screen = el('div', 'end-screen');
  screen.appendChild(el('div', 'end-title lose', '☾ DEFEAT'));
  screen.appendChild(el('div', 'end-quote',
    rival ? `“${rival.quote}” — ${rival.name} keeps the lantern… this time.`
      : 'Your lantern gutters out over dark water.'));
  screen.appendChild(endStats(state));
  screen.appendChild(el('div', 'lede',
    'Tip: trade into Guard minions, save removal for the biggest threat, '
    + 'and forge a deck with enough cheap cards to start fast.'));
  const buttons = el('div', 'end-buttons');
  const again = el('button', 'btn primary', '⚔ Try Again');
  again.addEventListener('click', () => app.rematch());
  buttons.appendChild(again);
  const forge = el('button', 'btn', '✦ Deck Forge');
  forge.addEventListener('click', () => app.showForge());
  buttons.appendChild(forge);
  const title = el('button', 'btn', 'Title Screen');
  title.addEventListener('click', () => app.showTitle());
  buttons.appendChild(title);
  screen.appendChild(buttons);
  stage.appendChild(screen);
}
