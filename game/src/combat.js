'use strict';
/* Ember Atlas — turn-based card combat.
   You draw five, spend Energy, and read each foe's intent badge before it
   acts. Block soaks damage and fades at the start of your turn. Burn
   ticks at the start of a foe's turn; Weak and Vulnerable decay by one
   each round. Powers last the whole fight. */
window.EA = window.EA || {};

EA.startCombat = function (G, kind) {
  const foeIds = EA.encounterFor(G.rng, G.floor, kind);
  const scale = 1 + G.floor * 0.03;
  const enemies = foeIds.map((id, i) => {
    const def = EA.FOES[id];
    const hp = Math.round(G.rng.range(def.hp[0], def.hp[1]) * (def.boss ? 1 : scale));
    return {
      uid: 'foe' + i, id, def, name: def.name, hp, maxHp: hp, block: 0,
      strength: 0, weak: 0, vuln: 0, burn: EA.hasRelic(G, 'void-lens') ? 2 : 0,
      moveIdx: G.rng.range(0, def.moves.length - 1), intent: null,
      phase2: false, hitFlash: 0,
    };
  });
  for (const foe of enemies) EA.rollIntent(G, foe);

  const C = {
    kind, enemies,
    drawPile: G.rng.shuffle(G.deck.map((c) => ({ uid: c.uid, id: c.id, up: c.up }))),
    hand: [], discardPile: [], exhaustPile: [],
    energy: 3, maxEnergy: 3, turn: 1,
    block: EA.hasRelic(G, 'brass-compass') ? 6 : 0,
    strength: EA.hasRelic(G, 'iron-inkwell') ? 1 : 0,
    dexterity: 0, weak: 0, vuln: 0,
    powers: { thorns: EA.hasRelic(G, 'thorn-seed') ? 2 : 0, drawPerTurn: 0, energyPerTurn: 0, regen: 0 },
    selectedUid: null, busy: false, over: false,
    log: [kind === 'boss' ? 'The Ashen Sovereign rises from the final page.'
      : kind === 'elite' ? 'An elite guardian bars the way!'
      : 'Ash-born foes close in.'],
  };
  G.combat = C;
  G.screen = 'combat';
  G.stats.fights++;
  if (EA.hasRelic(G, 'ashen-crown')) C.energy += 1;
  EA.drawCards(G, 5 + (EA.hasRelic(G, 'star-chart') ? 1 : 0));
  return C;
};

EA.rollIntent = function (G, foe) {
  const moves = foe.phase2 && foe.def.phase2Moves ? foe.def.phase2Moves : foe.def.moves;
  foe.intent = moves[foe.moveIdx % moves.length];
  foe.moveIdx++;
};

EA.drawCards = function (G, n) {
  const C = G.combat;
  for (let i = 0; i < n; i++) {
    if (C.hand.length >= 10) return;
    if (!C.drawPile.length) {
      if (!C.discardPile.length) return;
      C.drawPile = G.rng.shuffle(C.discardPile);
      C.discardPile = [];
      EA.log(G, 'Discard shuffled back into the deck.');
    }
    C.hand.push(C.drawPile.pop());
  }
};

EA.log = function (G, msg) {
  if (!G.combat) return;
  G.combat.log.push(msg);
  if (G.combat.log.length > 30) G.combat.log.shift();
};

EA.aliveFoes = function (G) {
  return G.combat.enemies.filter((f) => f.hp > 0);
};

/* Damage to a foe, through its Block. Returns HP actually lost. */
EA.damageFoe = function (G, foe, raw) {
  let dmg = raw;
  if (foe.block > 0) {
    const soaked = Math.min(foe.block, dmg);
    foe.block -= soaked;
    dmg -= soaked;
  }
  foe.hp = Math.max(0, foe.hp - dmg);
  foe.hitFlash = Date.now();
  if (foe.def.boss && !foe.phase2 && foe.hp > 0 && foe.hp <= foe.maxHp / 2) {
    foe.phase2 = true;
    foe.strength += 2;
    foe.moveIdx = 0;
    EA.rollIntent(G, foe);
    EA.log(G, 'The Sovereign cracks open — a hotter fire pours out! (+2 Strength)');
    EA.floater('foe:' + foe.uid, 'REKINDLED!', 'bad');
    EA.sound.play('die');
  }
  if (foe.hp <= 0 && !foe.counted) {
    foe.counted = true;
    G.stats.kills++;
    EA.log(G, foe.name + ' crumbles to ash.');
    EA.sound.play('die');
  }
  return dmg;
};

/* Damage to the player, through Block. Handles the Phoenix Feather. */
EA.damagePlayer = function (G, raw, source) {
  const C = G.combat;
  let dmg = raw;
  if (C.block > 0) {
    const soaked = Math.min(C.block, dmg);
    C.block -= soaked;
    dmg -= soaked;
    if (soaked > 0) EA.floater('player', '⛨ −' + soaked, 'block');
  }
  if (dmg > 0) {
    G.hp -= dmg;
    EA.floater('player', '−' + dmg, 'hurt');
    EA.shake('player');
    EA.sound.play('hurt');
    EA.log(G, (source || 'A foe') + ' hits you for ' + dmg + '.');
  } else if (raw > 0) {
    EA.log(G, 'Your Block absorbs the blow.');
    EA.sound.play('block');
  }
  if (G.hp <= 0) {
    if (EA.hasRelic(G, 'phoenix-feather') && !G.phoenixUsed) {
      G.phoenixUsed = true;
      G.hp = Math.max(1, Math.round(G.maxHp * 0.3));
      EA.log(G, 'The Phoenix Feather burns — you rise again!');
      EA.floater('player', 'REBORN', 'heal');
      EA.sound.play('relic');
    } else {
      G.hp = 0;
    }
  }
  return dmg;
};

EA.cardPlayable = function (G, inst) {
  const C = G.combat;
  return !C.busy && !C.over && EA.cardDef(inst).cost <= C.energy;
};

EA.needsTarget = function (inst) {
  const d = EA.cardDef(inst);
  return d.type === 'attack' && !d.aoe && !!(d.dmg || d.burn || d.vuln || d.weak);
};

/* Clicking a hand card: targeted attacks arm target mode when more than
   one foe stands; everything else resolves immediately. */
EA.clickCard = function (G, uid) {
  const C = G.combat;
  const inst = C.hand.find((c) => c.uid === uid);
  if (!inst || !EA.cardPlayable(G, inst)) return;
  if (EA.needsTarget(inst) && EA.aliveFoes(G).length > 1 && C.selectedUid !== uid) {
    C.selectedUid = uid;
    EA.sound.play('click');
    EA.render();
    return;
  }
  const target = EA.aliveFoes(G)[0];
  EA.playCard(G, uid, target ? target.uid : null);
};

EA.clickFoe = function (G, foeUid) {
  const C = G.combat;
  if (!C || C.selectedUid == null) return;
  EA.playCard(G, C.selectedUid, foeUid);
};

EA.playCard = function (G, uid, targetUid) {
  const C = G.combat;
  const idx = C.hand.findIndex((c) => c.uid === uid);
  if (idx < 0) return;
  const inst = C.hand[idx];
  const d = EA.cardDef(inst);
  if (d.cost > C.energy || C.busy || C.over) return;
  C.hand.splice(idx, 1);
  C.selectedUid = null;
  C.energy -= d.cost;
  G.stats.cardsPlayed++;
  EA.sound.play('card');
  EA.log(G, 'You play ' + d.name + (inst.up ? '+' : '') + '.');

  const target = C.enemies.find((f) => f.uid === targetUid && f.hp > 0) || EA.aliveFoes(G)[0];
  const targets = d.aoe ? EA.aliveFoes(G) : (target ? [target] : []);

  if (d.dmg) {
    for (const foe of targets) {
      const hits = d.hits || 1;
      for (let h = 0; h < hits && foe.hp > 0; h++) {
        const dmg = EA.attackDamage(d.dmg, C.strength, C.weak, foe.vuln);
        const lost = EA.damageFoe(G, foe, dmg);
        EA.floater('foe:' + foe.uid, '−' + dmg, lost > 0 ? 'dmg' : 'block');
        EA.shake('foe:' + foe.uid);
      }
      if (targets.length) EA.sound.play('hit');
    }
  }
  const applyTo = (foe) => {
    if (d.burn) foe.burn += d.burn;
    if (d.vuln) foe.vuln += d.vuln;
    if (d.weak) foe.weak += d.weak;
  };
  if (!d.aoe) targets.forEach(applyTo);
  if (d.burnAll) EA.aliveFoes(G).forEach((f) => { f.burn += d.burnAll; });
  if (d.vulnAll) EA.aliveFoes(G).forEach((f) => { f.vuln += d.vulnAll; });
  if (d.weakAll) EA.aliveFoes(G).forEach((f) => { f.weak += d.weakAll; });

  if (d.block) {
    const gained = d.block + C.dexterity;
    C.block += gained;
    EA.floater('player', '⛨ +' + gained, 'block');
    EA.sound.play('block');
  }
  if (d.energy) { C.energy += d.energy; EA.floater('player', '+' + d.energy + ' Energy', 'energy'); }
  if (d.heal) {
    G.hp = Math.min(G.maxHp, G.hp + d.heal);
    EA.floater('player', '+' + d.heal + ' HP', 'heal');
  }
  if (d.cleanse) { C.weak = 0; C.vuln = 0; EA.log(G, 'You shake off the hexes.'); }
  if (d.power) {
    const p = d.power;
    if (p.strength) C.strength += p.strength;
    if (p.dexterity) C.dexterity += p.dexterity;
    if (p.thorns) C.powers.thorns += p.thorns;
    if (p.drawPerTurn) C.powers.drawPerTurn += p.drawPerTurn;
    if (p.energyPerTurn) C.powers.energyPerTurn += p.energyPerTurn;
    if (p.regen) C.powers.regen += p.regen;
    EA.floater('player', d.name + '!', 'energy');
    EA.sound.play('relic');
  }
  if (d.draw) EA.drawCards(G, d.draw);

  if (d.type === 'power') { /* powers leave the fight, like exhaust */ }
  else if (d.exhaust) C.exhaustPile.push(inst);
  else C.discardPile.push(inst);

  EA.render();
  EA.checkCombatEnd(G);
};

EA.endTurn = function (G) {
  const C = G.combat;
  if (!C || C.busy || C.over) return;
  C.busy = true;
  C.selectedUid = null;
  C.discardPile.push(...C.hand);
  C.hand = [];
  EA.sound.play('turn');
  EA.render();

  const foes = EA.aliveFoes(G);
  let i = 0;
  const step = () => {
    if (G.hp <= 0) { EA.finishDefeat(G); return; }
    if (i >= foes.length) { EA.beginPlayerTurn(G); return; }
    const foe = foes[i++];
    if (foe.hp > 0) EA.foeActs(G, foe);
    EA.render();
    if (EA.aliveFoes(G).length === 0) { EA.checkCombatEnd(G); return; }
    setTimeout(step, 520);
  };
  setTimeout(step, 420);
};

EA.foeActs = function (G, foe) {
  const C = G.combat;
  // Burn ticks before the foe can move.
  if (foe.burn > 0) {
    const lost = EA.damageFoe(G, foe, foe.burn);
    EA.floater('foe:' + foe.uid, '♨ −' + foe.burn, 'burn');
    EA.log(G, foe.name + ' burns for ' + foe.burn + '.');
    foe.burn = Math.max(0, foe.burn - 1);
    if (foe.hp <= 0) return;
    void lost;
  }
  foe.block = 0; // a foe's Block fades as its turn begins
  const m = foe.intent;
  if (m.kind === 'attack') {
    const hits = m.hits || 1;
    for (let h = 0; h < hits; h++) {
      const dmg = EA.attackDamage(m.dmg, foe.strength, foe.weak, C.vuln);
      EA.damagePlayer(G, dmg, foe.name);
      if (C.powers.thorns > 0 && foe.hp > 0) {
        EA.damageFoe(G, foe, C.powers.thorns);
        EA.floater('foe:' + foe.uid, '❀ −' + C.powers.thorns, 'dmg');
      }
      if (G.hp <= 0) break;
    }
    if (m.weak) { C.weak += m.weak; EA.log(G, foe.name + ' chills you: +' + m.weak + ' Weak.'); }
  } else if (m.kind === 'defend') {
    foe.block += m.block;
    if (m.strength) foe.strength += m.strength;
    EA.floater('foe:' + foe.uid, '⛨ +' + m.block, 'block');
    EA.log(G, foe.name + ' raises a guard of ash.');
    EA.sound.play('block');
  } else if (m.kind === 'buff') {
    foe.strength += m.strength || 0;
    EA.floater('foe:' + foe.uid, '▲ Strength', 'bad');
    EA.log(G, foe.name + ' grows stronger.');
  } else if (m.kind === 'debuff') {
    if (m.weak) C.weak += m.weak;
    if (m.vuln) C.vuln += m.vuln;
    EA.floater('player', '▼ Hexed', 'bad');
    EA.log(G, foe.name + ' hexes you.');
    EA.sound.play('hurt');
  }
  if (foe.weak > 0) foe.weak--;
  if (foe.vuln > 0) foe.vuln--;
  EA.rollIntent(G, foe);
};

EA.beginPlayerTurn = function (G) {
  const C = G.combat;
  C.turn++;
  C.block = 0;
  if (C.weak > 0) C.weak--;
  if (C.vuln > 0) C.vuln--;
  C.energy = C.maxEnergy + C.powers.energyPerTurn;
  if (C.powers.regen > 0) {
    G.hp = Math.min(G.maxHp, G.hp + C.powers.regen);
    EA.floater('player', '+' + C.powers.regen + ' HP', 'heal');
  }
  EA.drawCards(G, 5 + C.powers.drawPerTurn);
  C.busy = false;
  EA.log(G, '— Turn ' + C.turn + ' —');
  EA.render();
};

EA.checkCombatEnd = function (G) {
  const C = G.combat;
  if (!C || C.over) return;
  if (G.hp <= 0) { EA.finishDefeat(G); return; }
  if (EA.aliveFoes(G).length > 0) return;
  C.over = true;
  EA.sound.play('win');
  setTimeout(() => {
    if (C.kind === 'boss') {
      G.screen = 'victory';
      EA.render();
      return;
    }
    // The ash-sea is warm after a fight: catch your breath for 5 HP,
    // and the Warm Ember relic adds 4 more.
    G.hp = Math.min(G.maxHp, G.hp + 5 + (EA.hasRelic(G, 'warm-ember') ? 4 : 0));
    G.reward = EA.makeReward(G, C.kind);
    G.screen = 'reward';
    EA.render();
  }, 650);
};

EA.finishDefeat = function (G) {
  if (G.combat) G.combat.over = true;
  G.screen = 'defeat';
  EA.sound.play('lose');
  EA.render();
};
