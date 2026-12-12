'use strict';
/* Ember Atlas — the constellation-cards and the relics.
   Cards are data: combat.js interprets the effect fields. `up` holds the
   upgraded overrides applied at rest sites. Rarity drives reward odds and
   shop prices; hue/glyph drive the card art. */
window.EA = window.EA || {};

EA.CARDS = {
  // ---- starter deck ----
  'ember-strike': { name: 'Ember Strike', cost: 1, type: 'attack', rarity: 'starter', glyph: '✦', hue: 24,
    dmg: 7, up: { dmg: 10 } },
  'ash-ward': { name: 'Ash Ward', cost: 1, type: 'skill', rarity: 'starter', glyph: '⬡', hue: 210,
    block: 6, up: { block: 9 } },
  'chart-ahead': { name: 'Chart Ahead', cost: 1, type: 'skill', rarity: 'starter', glyph: '✧', hue: 150,
    block: 3, draw: 1, up: { block: 5, draw: 2 } },

  // ---- attacks ----
  'cinder-lance': { name: 'Cinder Lance', cost: 1, type: 'attack', rarity: 'common', glyph: '➤', hue: 16,
    dmg: 9, up: { dmg: 13 } },
  'ash-dart': { name: 'Ash Dart', cost: 0, type: 'attack', rarity: 'common', glyph: '✚', hue: 38,
    dmg: 4, up: { dmg: 6 } },
  'twin-comets': { name: 'Twin Comets', cost: 1, type: 'attack', rarity: 'common', glyph: '☄', hue: 280,
    dmg: 4, hits: 2, up: { dmg: 6 } },
  'scorch-mark': { name: 'Scorch Mark', cost: 1, type: 'attack', rarity: 'common', glyph: '♨', hue: 8,
    dmg: 5, burn: 3, up: { dmg: 7, burn: 5 } },
  'piercing-ray': { name: 'Piercing Ray', cost: 1, type: 'attack', rarity: 'common', glyph: '✜', hue: 48,
    dmg: 8, vuln: 2, up: { dmg: 11, vuln: 3 } },
  'orbit-strike': { name: 'Orbit Strike', cost: 1, type: 'attack', rarity: 'common', glyph: '◎', hue: 190,
    dmg: 6, block: 4, up: { dmg: 9, block: 6 } },
  'kindle-blade': { name: 'Kindle Blade', cost: 0, type: 'attack', rarity: 'uncommon', glyph: '♱', hue: 30,
    dmg: 3, draw: 1, up: { dmg: 5 } },
  'starfall': { name: 'Starfall', cost: 2, type: 'attack', rarity: 'uncommon', glyph: '✹', hue: 255,
    dmg: 7, aoe: true, up: { dmg: 10 } },
  'eclipse-cut': { name: 'Eclipse Cut', cost: 2, type: 'attack', rarity: 'uncommon', glyph: '☾', hue: 230,
    dmg: 12, weak: 2, up: { dmg: 16, weak: 3 } },
  'flare-whip': { name: 'Flare Whip', cost: 1, type: 'attack', rarity: 'uncommon', glyph: '∿', hue: 20,
    dmg: 6, burnAll: 2, up: { dmg: 9, burnAll: 3 } },
  'meteor': { name: 'Meteor', cost: 3, type: 'attack', rarity: 'rare', glyph: '☀', hue: 14,
    dmg: 24, up: { dmg: 32 } },
  'supernova': { name: 'Supernova', cost: 3, type: 'attack', rarity: 'rare', glyph: '✺', hue: 330,
    dmg: 18, aoe: true, exhaust: true, up: { dmg: 26 } },
  'final-page': { name: 'The Final Page', cost: 2, type: 'attack', rarity: 'rare', glyph: '❖', hue: 265,
    dmg: 10, hits: 3, exhaust: true, up: { dmg: 13 } },

  // ---- skills ----
  'nebula-veil': { name: 'Nebula Veil', cost: 1, type: 'skill', rarity: 'common', glyph: '☁', hue: 215,
    block: 8, up: { block: 12 } },
  'second-dawn': { name: 'Second Dawn', cost: 1, type: 'skill', rarity: 'common', glyph: '☼', hue: 45,
    draw: 2, up: { draw: 3 } },
  'stoke': { name: 'Stoke the Core', cost: 0, type: 'skill', rarity: 'common', glyph: '♜', hue: 26,
    energy: 1, exhaust: true, up: { energy: 2 } },
  'ash-step': { name: 'Ash Step', cost: 0, type: 'skill', rarity: 'common', glyph: '➶', hue: 170,
    block: 4, draw: 1, exhaust: true, up: { block: 7 } },
  'gravity-well': { name: 'Gravity Well', cost: 2, type: 'skill', rarity: 'uncommon', glyph: '◉', hue: 245,
    block: 6, weakAll: 2, up: { block: 9, weakAll: 3 } },
  'radiant-aegis': { name: 'Radiant Aegis', cost: 2, type: 'skill', rarity: 'uncommon', glyph: '⛨', hue: 200,
    block: 14, up: { block: 20 } },
  'cartograph': { name: 'Cartograph', cost: 1, type: 'skill', rarity: 'uncommon', glyph: '⌖', hue: 140,
    draw: 1, energy: 1, up: { draw: 2 } },
  'mend-chart': { name: 'Mend the Chart', cost: 1, type: 'skill', rarity: 'uncommon', glyph: '✿', hue: 120,
    heal: 5, exhaust: true, up: { heal: 9 } },
  'quench': { name: 'Quench', cost: 1, type: 'skill', rarity: 'uncommon', glyph: '≋', hue: 195,
    block: 6, cleanse: true, up: { block: 10 } },
  'foresight': { name: 'Foresight', cost: 0, type: 'skill', rarity: 'rare', glyph: '◉', hue: 275,
    draw: 3, exhaust: true, up: { draw: 4 } },
  'event-horizon': { name: 'Event Horizon', cost: 2, type: 'skill', rarity: 'rare', glyph: '⬤', hue: 240,
    block: 10, vulnAll: 2, up: { block: 14, vulnAll: 3 } },

  // ---- powers (last the whole fight) ----
  'ember-heart': { name: 'Ember Heart', cost: 1, type: 'power', rarity: 'uncommon', glyph: '♥', hue: 350,
    power: { strength: 2 }, up: { power: { strength: 3 } } },
  'iron-atlas': { name: 'Iron Atlas', cost: 1, type: 'power', rarity: 'uncommon', glyph: '⚓', hue: 205,
    power: { dexterity: 2 }, up: { power: { dexterity: 3 } } },
  'ash-mantle': { name: 'Ash Mantle', cost: 1, type: 'power', rarity: 'uncommon', glyph: '♟', hue: 20,
    power: { thorns: 3 }, up: { power: { thorns: 5 } } },
  'dawn-chorus': { name: 'Dawn Chorus', cost: 2, type: 'power', rarity: 'rare', glyph: '♪', hue: 50,
    power: { drawPerTurn: 1 }, up: { cost: 1 } },
  'solar-core': { name: 'Solar Core', cost: 2, type: 'power', rarity: 'rare', glyph: '☉', hue: 36,
    power: { energyPerTurn: 1 }, up: { cost: 1 } },
  'phoenix-rhythm': { name: 'Phoenix Rhythm', cost: 2, type: 'power', rarity: 'rare', glyph: '♛', hue: 340,
    power: { regen: 3 }, up: { power: { regen: 5 } } },
};

EA.cardDef = function (inst) {
  const base = EA.CARDS[inst.id];
  if (!inst.up || !base.up) return base;
  return Object.assign({}, base, base.up);
};

EA.cardText = function (inst) {
  const d = EA.cardDef(inst);
  const parts = [];
  if (d.dmg) {
    let s = 'Deal ' + d.dmg + (d.hits > 1 ? ' damage ' + d.hits + ' times' : ' damage');
    if (d.aoe) s += ' to ALL foes';
    parts.push(s + '.');
  }
  if (d.block) parts.push('Gain ' + d.block + ' Block.');
  if (d.burn) parts.push('Apply ' + d.burn + ' Burn.');
  if (d.burnAll) parts.push('Apply ' + d.burnAll + ' Burn to ALL foes.');
  if (d.vuln) parts.push('Apply ' + d.vuln + ' Vulnerable.');
  if (d.vulnAll) parts.push('Apply ' + d.vulnAll + ' Vulnerable to ALL foes.');
  if (d.weak) parts.push('Apply ' + d.weak + ' Weak.');
  if (d.weakAll) parts.push('Apply ' + d.weakAll + ' Weak to ALL foes.');
  if (d.draw) parts.push('Draw ' + d.draw + (d.draw > 1 ? ' cards.' : ' card.'));
  if (d.energy) parts.push('Gain ' + d.energy + ' Energy.');
  if (d.heal) parts.push('Heal ' + d.heal + ' HP.');
  if (d.cleanse) parts.push('Remove your Weak and Vulnerable.');
  if (d.power) {
    const p = d.power;
    if (p.strength) parts.push('Gain ' + p.strength + ' Strength.');
    if (p.dexterity) parts.push('Gain ' + p.dexterity + ' Dexterity.');
    if (p.thorns) parts.push('Attackers take ' + p.thorns + ' damage.');
    if (p.drawPerTurn) parts.push('Draw 1 extra card each turn.');
    if (p.energyPerTurn) parts.push('Gain 1 extra Energy each turn.');
    if (p.regen) parts.push('Heal ' + p.regen + ' HP each turn.');
  }
  if (d.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
};

EA.REWARD_POOL = Object.keys(EA.CARDS).filter((id) => EA.CARDS[id].rarity !== 'starter');
EA.RARITY_PRICE = { common: 45, uncommon: 75, rare: 130 };

EA.rollCardReward = function (rng, elite) {
  const rarity = rng.weighted(elite
    ? [['common', 30], ['uncommon', 45], ['rare', 25]]
    : [['common', 58], ['uncommon', 32], ['rare', 10]]);
  const pool = EA.REWARD_POOL.filter((id) => EA.CARDS[id].rarity === rarity);
  return rng.pick(pool);
};

/* Relics: passive treasures. Effects are checked by id where they apply. */
EA.RELICS = {
  'brass-compass': { name: 'Brass Compass', glyph: '✥', hue: 42,
    text: 'Start each fight with 6 Block.' },
  'warm-ember': { name: 'Warm Ember', glyph: '◆', hue: 24,
    text: 'Heal 4 HP after each fight.' },
  'star-chart': { name: 'Star Chart', glyph: '✦', hue: 255,
    text: 'Draw 1 extra card on the first turn of each fight.' },
  'iron-inkwell': { name: 'Iron Inkwell', glyph: '⬢', hue: 210,
    text: 'Start each fight with 1 Strength.' },
  'gilded-quill': { name: 'Gilded Quill', glyph: '✒', hue: 48,
    text: 'Foes drop 25% more gold.' },
  'ashen-crown': { name: 'Ashen Crown', glyph: '♛', hue: 350,
    text: 'Gain 1 Energy on the first turn of each fight.' },
  'thorn-seed': { name: 'Thorn Seed', glyph: '❀', hue: 130,
    text: 'Attackers take 2 damage.' },
  'merchant-seal': { name: 'Merchant Seal', glyph: '⬣', hue: 160,
    text: 'Shop prices are 20% lower.' },
  'hearth-stone': { name: 'Hearth Stone', glyph: '♥', hue: 10,
    text: 'Resting heals 50% more.' },
  'void-lens': { name: 'Void Lens', glyph: '◎', hue: 275,
    text: 'All foes start each fight with 2 Burn.' },
  'tide-pearl': { name: 'Tide Pearl', glyph: '●', hue: 190,
    text: 'Gain 12 Max HP (and heal 12) when found.' },
  'phoenix-feather': { name: 'Phoenix Feather', glyph: '♨', hue: 32,
    text: 'The first time you would die, revive at 30% HP instead.' },
};

EA.rollRelic = function (rng, owned) {
  const pool = Object.keys(EA.RELICS).filter((id) => !owned.includes(id));
  return pool.length ? rng.pick(pool) : null;
};
