// The rival brain. One call performs one visible action (play a card or
// attack) so the UI can animate the foe's turn step by step. Three
// personalities: aggro races the hero, control trades and removes, and
// balanced weighs both. All three take lethal when they see it.

import { CARD_BY_ID } from './cards.js';
import { attack, attackTargets, canAttack, canPlay, legalTargets, needsTarget, other, playCard } from './engine.js';

function minionValue(m) {
  let v = m.atk * 2 + m.hp;
  if (m.keywords.includes('guard')) v += 3;
  if (m.keywords.includes('venom')) v += 4;
  if (m.keywords.includes('ward') && m.wardUp) v += 3;
  if (m.keywords.includes('frenzy')) v += 3;
  if (m.keywords.includes('lifedrain')) v += 2;
  if (m.keywords.includes('bloom')) v += 2;
  return v;
}

function boardPower(state, side) {
  return state[side].board.reduce((sum, m) => sum + (m.frozenTurns > 0 ? 0 : m.atk), 0);
}

function pickTarget(state, side, def) {
  const foe = other(side);
  const targets = legalTargets(state, side, def.effect);
  if (targets.length === 0) return null;
  const foeMinions = targets.filter((t) => t.kind === 'minion' && t.side === foe);
  const byValue = (list) => list
    .map((t) => ({ t, m: state[foe].board.find((x) => x.uid === t.uid) }))
    .sort((a, b) => minionValue(b.m) - minionValue(a.m));
  const kind = def.effect.kind;
  if (kind === 'damage') {
    const hero = targets.find((t) => t.kind === 'hero' && t.side === foe);
    if (hero && state[foe].hp + state[foe].armor <= def.effect.amount) return hero;
    const killable = byValue(foeMinions).filter(({ m }) => m.hp <= def.effect.amount && !m.wardUp);
    if (killable.length) return killable[0].t;
    if (hero && def.effect.amount >= 5) return hero;
    const best = byValue(foeMinions)[0];
    return best ? best.t : hero || targets[0];
  }
  if (kind === 'destroy' || kind === 'bounce' || kind === 'freeze') {
    const best = byValue(foeMinions)[0];
    return best ? best.t : null;
  }
  if (kind === 'buff') {
    const friendly = state[side].board.slice().sort((a, b) => minionValue(b) - minionValue(a))[0];
    return friendly ? { kind: 'minion', side, uid: friendly.uid } : null;
  }
  return targets[0];
}

function cardScore(state, side, def, style) {
  let score = def.cost * 2;
  if (def.type === 'minion') score += def.atk + def.hp * 0.7;
  if (def.effect) {
    const k = def.effect.kind;
    if (k === 'damageAllFoe' || k === 'damageAll') {
      const victims = state[other(side)].board.filter((m) => m.hp <= (def.effect.amount || 0)).length;
      score += victims * 6 - (k === 'damageAll' ? state[side].board.length * 3 : 0);
    }
    if (k === 'draw') score += 3;
    if (k === 'heal' && state[side].hp > state[side].maxHp - 6) score -= 8;
    if (k === 'buffAll') score += state[side].board.length * 3;
    if (k === 'summon') score += 4;
  }
  if (style === 'aggro' && def.keywords.includes('rush')) score += 4;
  return score;
}

function tryPlayCard(state, side, style) {
  const s = state[side];
  let best = null;
  s.hand.forEach((cardId, i) => {
    if (!canPlay(state, side, i)) return;
    const def = CARD_BY_ID[cardId];
    let target = null;
    if (needsTarget(def)) {
      target = pickTarget(state, side, def);
      if (!target && def.type === 'spell') return;
      if (!target && def.type === 'minion') target = null; // battlecry fizzles, body still fine
    }
    const score = cardScore(state, side, def, style);
    if (!best || score > best.score) best = { i, def, target, score };
  });
  if (!best || best.score < 0) return null;
  if (playCard(state, side, best.i, best.target)) {
    return { action: 'play', name: best.def.name };
  }
  return null;
}

function tryAttack(state, side, style) {
  const foe = other(side);
  const attackers = state[side].board.filter((m) => canAttack(state, side, m))
    .sort((a, b) => b.atk - a.atk);
  if (attackers.length === 0) return null;
  const targets = attackTargets(state, side);
  const heroTarget = targets.find((t) => t.kind === 'hero');
  const totalFace = attackers.reduce((sum, m) => sum + m.atk * m.attacksLeft, 0);

  for (const m of attackers) {
    // Lethal: everything goes face.
    if (heroTarget && totalFace >= state[foe].hp + state[foe].armor) {
      if (attack(state, side, m.uid, heroTarget)) return { action: 'attack', name: m.name, face: true };
    }
    const minionTargets = targets.filter((t) => t.kind === 'minion')
      .map((t) => ({ t, def: state[foe].board.find((x) => x.uid === t.uid) }))
      .filter(({ def }) => def);
    // Favourable trade: kill something bigger and live, or venom anything.
    const goodTrade = minionTargets
      .filter(({ def }) => (m.keywords.includes('venom') && minionValue(def) >= 6)
        || (def.hp <= m.atk && def.atk < m.hp && minionValue(def) >= minionValue(m) - 2))
      .sort((a, b) => minionValue(b.def) - minionValue(a.def))[0];
    const mustClearGuard = !heroTarget;
    if (goodTrade && (style !== 'aggro' || mustClearGuard)) {
      if (attack(state, side, m.uid, goodTrade.t)) return { action: 'attack', name: m.name };
      continue;
    }
    if (mustClearGuard && minionTargets.length) {
      const weakest = minionTargets.sort((a, b) => a.def.hp - b.def.hp)[0];
      if (attack(state, side, m.uid, weakest.t)) return { action: 'attack', name: m.name };
      continue;
    }
    // Control removes the scariest threat even at a cost when behind.
    if (style === 'control' && boardPower(state, foe) > boardPower(state, side) + 4) {
      const threat = minionTargets.sort((a, b) => minionValue(b.def) - minionValue(a.def))[0];
      if (threat && attack(state, side, m.uid, threat.t)) return { action: 'attack', name: m.name };
      continue;
    }
    if (heroTarget) {
      if (attack(state, side, m.uid, heroTarget)) return { action: 'attack', name: m.name, face: true };
    }
  }
  return null;
}

// Perform one foe action; returns null when the foe is done.
export function aiStep(state, style = 'balanced') {
  if (state.over || state.active !== 'foe') return null;
  // Play first while the hand is rich, then attack, then spend leftovers.
  const played = tryPlayCard(state, 'foe', style);
  if (played) return played;
  const attacked = tryAttack(state, 'foe', style);
  if (attacked) return attacked;
  return null;
}

export function aiHasMoves(state, style = 'balanced') {
  if (state.over || state.active !== 'foe') return false;
  const canPlayAny = state.foe.hand.some((_, i) => canPlay(state, 'foe', i));
  const canAttackAny = state.foe.board.some((m) => canAttack(state, 'foe', m));
  return canPlayAny || canAttackAny;
}
