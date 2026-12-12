'use strict';
/* Ember Atlas — boot, input, screen flow, and the deterministic
   screenshot scenes (?shot=battle|map|reward|boss&seed=7) that pose real
   game state through the same render code a player sees. */
window.EA = window.EA || {};

EA.params = new URLSearchParams(window.location.search);
EA.G = { screen: 'title', seed: EA.params.get('seed') || String(Math.floor(Math.random() * 90000) + 10000),
  hp: 80, maxHp: 80, gold: 99, deck: [], relics: [], floor: 0, overlay: null,
  stats: { kills: 0, cardsPlayed: 0, goldEarned: 0, fights: 0 } };

EA.enterNode = function (G, node) {
  node.visited = true;
  G.currentNode = node.id;
  G.floor = node.floor;
  EA.sound.play('click');
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    EA.startCombat(G, node.type);
  } else if (node.type === 'shop') {
    G.shop = EA.makeShop(G);
    G.screen = 'shop';
  } else if (node.type === 'rest') {
    G.screen = 'rest';
  } else if (node.type === 'event') {
    G.event = EA.makeEvent(G);
    G.screen = 'event';
  } else if (node.type === 'treasure') {
    let gold = G.rng.range(30, 55);
    if (EA.hasRelic(G, 'gilded-quill')) gold = Math.round(gold * 1.25);
    G.treasure = { gold, relic: EA.rollRelic(G.rng, G.relics) };
    G.screen = 'treasure';
  }
  EA.render();
};

EA.backToMap = function (G) {
  G.combat = null; G.reward = null; G.shop = null; G.event = null; G.treasure = null;
  G.screen = 'map';
  EA.render();
};

EA.actions = {
  'start-run': function (G) {
    EA.sound.unlock();
    const input = document.getElementById('seedInput');
    const seed = (input && input.value.trim()) || G.seed;
    EA.G = EA.newRun(seed);
    EA.sound.play('relic');
    EA.render();
    EA.toast('Charting seed ' + seed + ' — pick a starting battle.');
  },
  'how': function (G) { G.screen = 'how'; EA.render(); },
  'back-title': function (G) { G.screen = 'title'; EA.render(); },
  'play-again': function () {
    EA.G = { screen: 'title', seed: String(Math.floor(Math.random() * 90000) + 10000),
      hp: 80, maxHp: 80, gold: 99, deck: [], relics: [], floor: 0, overlay: null,
      stats: { kills: 0, cardsPlayed: 0, goldEarned: 0, fights: 0 } };
    EA.render();
  },
  'retry-seed': function (G) { EA.G = EA.newRun(G.seed); EA.render(); },
  'toggle-sound': function () {
    EA.sound.unlock();
    EA.toast(EA.sound.toggle() ? 'Sound muted.' : 'Sound on.');
    EA.render();
  },
  'show-deck': function (G) { G.overlay = { kind: 'deck' }; EA.render(); },
  'show-pile': function (G, el) { G.overlay = { kind: 'pile', pile: el.dataset.id }; EA.render(); },
  'close-overlay': function (G, el, ev) {
    if (el.classList.contains('overlay') && ev.target !== el) return;
    G.overlay = null;
    EA.render();
  },
  'enter-node': function (G, el) {
    const node = EA.nodeById(G, el.dataset.id);
    if (node && EA.reachableIds(G).includes(node.id)) EA.enterNode(G, node);
  },
  'click-card': function (G, el) {
    EA.sound.unlock();
    EA.clickCard(G, Number(el.dataset.uid));
  },
  'click-foe': function (G, el) { EA.clickFoe(G, el.dataset.id); },
  'end-turn': function (G) { EA.endTurn(G); },
  'take-card': function (G, el) {
    const idx = Number(String(el.dataset.uid).replace('reward', ''));
    const id = G.reward.cards[idx];
    EA.gainGold(G, G.reward.gold);
    if (G.reward.relic) EA.gainRelic(G, G.reward.relic);
    G.deck.push(EA.newCardInst(id));
    EA.sound.play('gold');
    EA.toast(EA.CARDS[id].name + ' added to your deck. +' + G.reward.gold + ' gold.');
    EA.backToMap(G);
  },
  'skip-reward': function (G) {
    EA.gainGold(G, G.reward.gold);
    if (G.reward.relic) EA.gainRelic(G, G.reward.relic);
    EA.sound.play('gold');
    EA.toast('+' + G.reward.gold + ' gold. The deck stays lean.');
    EA.backToMap(G);
  },
  'buy-card': function (G, el) {
    const item = G.shop.cards[Number(el.dataset.id)];
    if (!item || item.sold || G.gold < item.price) return;
    G.gold -= item.price;
    item.sold = true;
    G.deck.push(EA.newCardInst(item.id));
    EA.sound.play('gold');
    EA.toast(EA.CARDS[item.id].name + ' added to your deck.');
    EA.render();
  },
  'buy-relic': function (G) {
    const item = G.shop.relic;
    if (!item || item.sold || G.gold < item.price) return;
    G.gold -= item.price;
    item.sold = true;
    EA.gainRelic(G, item.id);
    EA.sound.play('relic');
    EA.toast('Relic gained: ' + EA.RELICS[item.id].name + '.');
    EA.render();
  },
  'buy-heal': function (G) {
    if (G.shop.healed || G.gold < G.shop.healPrice) return;
    G.gold -= G.shop.healPrice;
    G.shop.healed = true;
    G.hp = Math.min(G.maxHp, G.hp + 25);
    EA.sound.play('relic');
    EA.render();
  },
  'buy-remove': function (G) {
    if (G.shop.removed || G.gold < G.shop.removePrice) return;
    G.overlay = { kind: 'remove' };
    EA.render();
  },
  'pick-remove': function (G, el) {
    const uid = Number(el.dataset.uid);
    const idx = G.deck.findIndex((c) => c.uid === uid);
    if (idx < 0) return;
    const name = EA.CARDS[G.deck[idx].id].name;
    G.deck.splice(idx, 1);
    G.gold -= G.shop.removePrice;
    G.shop.removed = true;
    G.overlay = null;
    EA.sound.play('gold');
    EA.toast(name + ' torn from the atlas.');
    EA.render();
  },
  'rest-heal': function (G) {
    const heal = Math.round(G.maxHp * 0.3 * (EA.hasRelic(G, 'hearth-stone') ? 1.5 : 1));
    G.hp = Math.min(G.maxHp, G.hp + heal);
    EA.sound.play('relic');
    EA.toast('You rest. +' + heal + ' HP.');
    EA.backToMap(G);
  },
  'rest-upgrade': function (G) { G.overlay = { kind: 'upgrade' }; EA.render(); },
  'pick-upgrade': function (G, el) {
    const uid = Number(el.dataset.uid);
    const card = G.deck.find((c) => c.uid === uid);
    if (!card || card.up) return;
    card.up = true;
    G.overlay = null;
    EA.sound.play('relic');
    EA.toast(EA.CARDS[card.id].name + ' redrawn in brighter lines — upgraded!');
    EA.backToMap(G);
  },
  'event-choice': function (G, el) {
    const choice = G.event.def.choices[Number(el.dataset.id)];
    G.event.resolved = choice.apply(G);
    EA.sound.play('relic');
    EA.render();
  },
  'claim-treasure': function (G) {
    EA.gainGold(G, G.treasure.gold);
    if (G.treasure.relic) EA.gainRelic(G, G.treasure.relic);
    EA.sound.play('relic');
    EA.backToMap(G);
  },
  'leave-node': function (G) { EA.backToMap(G); },
};

document.addEventListener('click', function (ev) {
  const el = ev.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = EA.actions[el.dataset.act];
  if (fn) fn(EA.G, el, ev);
});

document.addEventListener('keydown', function (ev) {
  const G = EA.G;
  if (ev.key === 'Enter' && G.screen === 'title') { EA.actions['start-run'](G); return; }
  if (G.screen !== 'combat' || !G.combat) return;
  if (ev.key === 'Escape') { G.combat.selectedUid = null; G.overlay = null; EA.render(); return; }
  if (G.overlay) return;
  if (ev.key === 'e' || ev.key === 'E') { EA.endTurn(G); return; }
  const n = Number(ev.key);
  if (n >= 1 && n <= 9) {
    const inst = G.combat.hand[n - 1];
    if (inst) EA.clickCard(G, inst.uid);
  }
});

/* Ash-and-star backdrop: two drifting particle layers on a fixed canvas. */
EA.startSky = function () {
  const canvas = document.getElementById('sky');
  const ctx = canvas.getContext('2d');
  const rng = EA.makeRng('ember-atlas-sky');
  const stars = Array.from({ length: 170 }, () => ({
    x: rng.next(), y: rng.next() * 0.85, r: 0.6 + rng.next() * 1.7,
    tw: rng.next() * Math.PI * 2,
  }));
  const ash = Array.from({ length: 70 }, () => ({
    x: rng.next(), y: rng.next(), r: 1 + rng.next() * 2.6,
    vx: 0.008 + rng.next() * 0.02, vy: -0.006 - rng.next() * 0.014,
    hue: 18 + rng.next() * 30,
  }));
  let t = 0;
  function frame() {
    t += 0.016;
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    for (const s of stars) {
      const a = 0.35 + 0.4 * Math.abs(Math.sin(t * 0.7 + s.tw));
      ctx.fillStyle = 'rgba(255,236,200,' + a.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const p of ash) {
      p.x += p.vx / 60; p.y += p.vy / 60;
      if (p.x > 1.02) p.x = -0.02;
      if (p.y < -0.02) p.y = 1.02;
      ctx.fillStyle = 'hsla(' + p.hue + ',92%,62%,0.55)';
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  frame();
};

/* Screenshot scenes: pose a believable mid-run state with the game's own
   state and renderers. Deterministic for a given seed. */
EA.setupShot = function (shot, seed) {
  const G = EA.newRun(seed);
  EA.G = G;
  // A mid-run deck and relic row, so every scene reads as a real run.
  ['cinder-lance', 'twin-comets', 'nebula-veil', 'scorch-mark', 'second-dawn', 'starfall']
    .forEach((id) => G.deck.push(EA.newCardInst(id)));
  G.deck[0].up = true;
  ['brass-compass', 'star-chart', 'gilded-quill'].forEach((id) => EA.gainRelic(G, id));
  G.gold = 186;

  const walkTo = (targetFloor) => {
    let node = G.map[0][1];
    node.visited = true;
    G.currentNode = node.id;
    G.floor = 0;
    while (G.floor < targetFloor) {
      const nextId = node.next[Math.min(1, node.next.length - 1)];
      node = EA.nodeById(G, nextId);
      node.visited = true;
      G.currentNode = node.id;
      G.floor = node.floor;
    }
    return node;
  };

  if (shot === 'map') {
    walkTo(5);
    G.hp = 54;
    G.screen = 'map';
  } else if (shot === 'reward') {
    walkTo(4);
    G.hp = 47;
    G.reward = {
      kind: 'elite', gold: 38, taken: false,
      cards: ['meteor', 'dawn-chorus', 'eclipse-cut'],
      relic: 'ashen-crown',
    };
    G.screen = 'reward';
  } else if (shot === 'boss') {
    walkTo(11);
    G.hp = 58;
    EA.startCombat(G, 'boss');
    const C = G.combat;
    const boss = C.enemies[0];
    boss.hp = 71; boss.phase2 = true; boss.strength = 3; boss.burn = 4; boss.vuln = 2;
    boss.intent = { kind: 'attack', dmg: 8, hits: 3 };
    C.turn = 6; C.energy = 2; C.block = 11; C.strength = 2;
    C.hand = ['supernova', 'radiant-aegis', 'twin-comets', 'ash-ward', 'kindle-blade']
      .map((id) => EA.newCardInst(id));
    C.log = ['The Sovereign cracks open — a hotter fire pours out!',
      'You play Ember Heart.', '— Turn 6 —'];
  } else { // battle, the cover shot
    walkTo(3);
    G.hp = 61;
    EA.startCombat(G, 'battle');
    const C = G.combat;
    // Guarantee a readable three-foe cover regardless of the table roll.
    const mk = (id, hp, intent, extra) => {
      const def = EA.FOES[id];
      return Object.assign({
        uid: 'foe' + id, id, def, name: def.name, hp, maxHp: def.hp[1],
        block: 0, strength: 0, weak: 0, vuln: 0, burn: 0,
        moveIdx: 1, intent, phase2: false,
      }, extra || {});
    };
    C.enemies = [
      mk('glass-serpent', 24, { kind: 'attack', dmg: 7 }, { burn: 3 }),
      mk('ember-acolyte', 31, { kind: 'buff', strength: 2, label: 'Prayer' }, { vuln: 2 }),
      mk('cinder-hound', 19, { kind: 'attack', dmg: 4, hits: 2 }, { strength: 1 }),
    ];
    C.turn = 3; C.energy = 2; C.block = 8; C.strength = 1;
    C.hand = ['cinder-lance', 'nebula-veil', 'twin-comets', 'scorch-mark', 'chart-ahead']
      .map((id, i) => EA.newCardInst(id, i === 0));
    C.drawPile = G.deck.slice(0, 7);
    C.discardPile = G.deck.slice(7, 11);
    C.log = ['Cinder Hound lunges, sparks flying.',
      'You play Ember Strike+.', 'Glass Serpent burns for 3.', '— Turn 3 —'];
  }
  EA.render();
};

(function boot() {
  EA.startSky();
  const shot = EA.params.get('shot');
  if (shot) EA.setupShot(shot, EA.params.get('seed') || '7');
  else EA.render();
})();
