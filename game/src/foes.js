'use strict';
/* Ember Atlas — the ash-born foes. Each foe has a move pattern; the intent
   badge always shows the next move honestly. `shape` picks the silhouette
   drawn by render.js, `hue` its ember colour. */
window.EA = window.EA || {};

EA.FOES = {
  'ash-wraith': { name: 'Ash Wraith', shape: 'wraith', glyph: '☠', hue: 265, hp: [24, 29],
    moves: [
      { kind: 'attack', dmg: 7 },
      { kind: 'attack', dmg: 5, hits: 2 },
      { kind: 'debuff', weak: 1, label: 'Chill' },
    ] },
  'cinder-hound': { name: 'Cinder Hound', shape: 'hound', glyph: '♞', hue: 18, hp: [20, 25],
    moves: [
      { kind: 'attack', dmg: 6 },
      { kind: 'attack', dmg: 4, hits: 2 },
      { kind: 'buff', strength: 2, label: 'Stoke' },
      { kind: 'attack', dmg: 9 },
    ] },
  'soot-imp': { name: 'Soot Imp', shape: 'imp', glyph: '♟', hue: 340, hp: [16, 21],
    moves: [
      { kind: 'attack', dmg: 5 },
      { kind: 'debuff', vuln: 1, label: 'Hex' },
      { kind: 'attack', dmg: 4, hits: 2 },
    ] },
  'glass-serpent': { name: 'Glass Serpent', shape: 'serpent', glyph: '∿', hue: 175, hp: [27, 34],
    moves: [
      { kind: 'attack', dmg: 7 },
      { kind: 'defend', block: 9 },
      { kind: 'attack', dmg: 6, weak: 1 },
    ] },
  'ember-acolyte': { name: 'Ember Acolyte', shape: 'acolyte', glyph: '♜', hue: 36, hp: [25, 32],
    moves: [
      { kind: 'attack', dmg: 6 },
      { kind: 'buff', strength: 2, label: 'Prayer' },
      { kind: 'attack', dmg: 10 },
    ] },
  'hollow-astronomer': { name: 'Hollow Astronomer', shape: 'astronomer', glyph: '☾', hue: 225,
    hp: [56, 65], elite: true,
    moves: [
      { kind: 'attack', dmg: 10 },
      { kind: 'debuff', weak: 2, vuln: 1, label: 'Omen' },
      { kind: 'attack', dmg: 6, hits: 3 },
      { kind: 'defend', block: 14 },
    ] },
  'ember-knight': { name: 'Ember Knight', shape: 'knight', glyph: '♞', hue: 8,
    hp: [65, 76], elite: true,
    moves: [
      { kind: 'attack', dmg: 12 },
      { kind: 'defend', block: 12, strength: 1 },
      { kind: 'attack', dmg: 8, hits: 2 },
    ] },
  'ash-titan': { name: 'Ash Titan', shape: 'titan', glyph: '⬢', hue: 28,
    hp: [84, 95], elite: true,
    moves: [
      { kind: 'attack', dmg: 14 },
      { kind: 'attack', dmg: 9, hits: 2 },
      { kind: 'buff', strength: 3, label: 'Rumble' },
      { kind: 'defend', block: 16 },
    ] },
  'ashen-sovereign': { name: 'The Ashen Sovereign', shape: 'sovereign', glyph: '♛', hue: 350,
    hp: [140, 140], boss: true,
    moves: [
      { kind: 'attack', dmg: 13 },
      { kind: 'debuff', weak: 1, vuln: 1, label: 'Decree' },
      { kind: 'attack', dmg: 7, hits: 3 },
      { kind: 'defend', block: 16, strength: 1 },
    ],
    phase2Moves: [
      { kind: 'attack', dmg: 16 },
      { kind: 'attack', dmg: 8, hits: 3 },
      { kind: 'buff', strength: 2, label: 'Rekindle' },
      { kind: 'attack', dmg: 20 },
    ] },
};

/* Encounter tables by depth. Returns a list of foe ids. */
EA.encounterFor = function (rng, floor, kind) {
  if (kind === 'boss') return ['ashen-sovereign'];
  if (kind === 'elite') {
    const elites = floor < 6
      ? ['hollow-astronomer', 'ember-knight']
      : ['ember-knight', 'ash-titan', 'hollow-astronomer'];
    return [rng.pick(elites)];
  }
  if (floor <= 1) {
    return rng.pick([
      ['ash-wraith'], ['cinder-hound'], ['soot-imp', 'soot-imp'],
      ['glass-serpent'], ['ash-wraith', 'soot-imp'],
    ]);
  }
  if (floor <= 5) {
    return rng.pick([
      ['ash-wraith', 'cinder-hound'], ['glass-serpent', 'soot-imp'],
      ['ember-acolyte', 'ash-wraith'], ['cinder-hound', 'cinder-hound'],
      ['soot-imp', 'soot-imp', 'soot-imp'], ['glass-serpent', 'ember-acolyte'],
    ]);
  }
  return rng.pick([
    ['ember-acolyte', 'cinder-hound', 'soot-imp'],
    ['glass-serpent', 'glass-serpent'],
    ['ash-wraith', 'ash-wraith', 'ember-acolyte'],
    ['cinder-hound', 'glass-serpent', 'soot-imp'],
    ['ember-acolyte', 'ember-acolyte'],
  ]);
};

EA.intentText = function (foe) {
  const m = foe.intent;
  if (!m) return '';
  if (m.kind === 'attack') {
    const per = EA.attackDamage(m.dmg, foe.strength, foe.weak, 0);
    return '⚔ ' + per + (m.hits > 1 ? '×' + m.hits : '');
  }
  if (m.kind === 'defend') return '⛨ ' + m.block;
  if (m.kind === 'buff') return '▲ ' + (m.label || 'Buff');
  if (m.kind === 'debuff') return '▼ ' + (m.label || 'Hex');
  return m.kind;
};

EA.intentTitle = function (foe) {
  const m = foe.intent;
  if (!m) return '';
  if (m.kind === 'attack') {
    const per = EA.attackDamage(m.dmg, foe.strength, foe.weak, 0);
    let s = 'Intends to attack for ' + per + (m.hits > 1 ? ' damage ' + m.hits + ' times' : ' damage');
    if (m.weak) s += ' and apply ' + m.weak + ' Weak';
    return s + '.';
  }
  if (m.kind === 'defend') return 'Intends to gain ' + m.block + ' Block.';
  if (m.kind === 'buff') return 'Intends to gain ' + (m.strength || 0) + ' Strength.';
  if (m.kind === 'debuff') return 'Intends to hex you' +
    (m.weak ? ' (' + m.weak + ' Weak)' : '') + (m.vuln ? ' (' + m.vuln + ' Vulnerable)' : '') + '.';
  return '';
};

/* Shared damage maths: Strength adds, Weak cuts a quarter, Vulnerable
   adds half. Applied identically to foe attacks and card attacks. */
EA.attackDamage = function (base, strength, weak, vulnerable) {
  let dmg = base + (strength || 0);
  if (weak > 0) dmg = Math.floor(dmg * 0.75);
  if (vulnerable > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
};
