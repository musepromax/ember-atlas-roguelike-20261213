'use strict';
/* Ember Atlas — run state and the branching atlas.
   Twelve floors: the first is always a fight, the last the Sovereign,
   the floor before it a place to breathe. Everything else is charted by
   the seeded rng, so a seed is a complete, replayable route. */
window.EA = window.EA || {};

EA.FLOORS = 12;
EA.NODE_META = {
  battle:   { glyph: '⚔', label: 'Battle' },
  elite:    { glyph: '♞', label: 'Elite' },
  event:    { glyph: '✧', label: 'Mystery' },
  shop:     { glyph: '⚖', label: 'Shop' },
  rest:     { glyph: '☾', label: 'Rest' },
  treasure: { glyph: '⬣', label: 'Treasure' },
  boss:     { glyph: '♛', label: 'The Ashen Sovereign' },
};

let uidCounter = 1;
EA.newCardInst = function (id, up) {
  return { uid: uidCounter++, id, up: !!up };
};

EA.starterDeck = function () {
  const deck = [];
  for (let i = 0; i < 5; i++) deck.push(EA.newCardInst('ember-strike'));
  for (let i = 0; i < 4; i++) deck.push(EA.newCardInst('ash-ward'));
  deck.push(EA.newCardInst('chart-ahead'));
  return deck;
};

EA.generateMap = function (rng) {
  const floors = [];
  for (let f = 0; f < EA.FLOORS; f++) {
    let width;
    if (f === EA.FLOORS - 1) width = 1;
    else if (f === 0) width = 3;
    else width = rng.range(3, 4);
    const row = [];
    for (let i = 0; i < width; i++) {
      let type;
      if (f === EA.FLOORS - 1) type = 'boss';
      else if (f === 0) type = 'battle';
      else if (f === EA.FLOORS - 2) type = rng.pick(['rest', 'rest', 'shop']);
      else if (f === 5) type = rng.weighted([['treasure', 2], ['battle', 3], ['event', 2], ['shop', 1]]);
      else {
        type = rng.weighted([
          ['battle', 46], ['event', 16], ['elite', f >= 3 ? 13 : 0],
          ['shop', 9], ['rest', 10], ['treasure', 4],
        ]);
      }
      row.push({
        id: f + '-' + i, floor: f, col: i, type,
        x: width === 1 ? 0.5 : 0.13 + (0.74 * i) / (width - 1) + (rng.next() - 0.5) * 0.11,
        next: [], visited: false,
      });
    }
    floors.push(row);
  }
  // Edges: each node reaches the nearest one or two nodes above it; then a
  // repair pass guarantees every node above has at least one way in.
  for (let f = 0; f < EA.FLOORS - 1; f++) {
    const cur = floors[f];
    const above = floors[f + 1];
    for (const node of cur) {
      const sorted = above.slice().sort((a, b) =>
        Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
      node.next = [...new Set(node.next)];
    }
    for (const target of above) {
      const hasIn = cur.some((n) => n.next.includes(target.id));
      if (!hasIn) {
        const nearest = cur.slice().sort((a, b) =>
          Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next.push(target.id);
      }
    }
  }
  return floors;
};

EA.nodeById = function (G, id) {
  for (const row of G.map) for (const n of row) if (n.id === id) return n;
  return null;
};

EA.reachableIds = function (G) {
  if (!G.currentNode) return G.map[0].map((n) => n.id);
  const cur = EA.nodeById(G, G.currentNode);
  return cur ? cur.next.slice() : [];
};

EA.newRun = function (seedStr) {
  const rng = EA.makeRng(seedStr);
  const mapRng = EA.makeRng(seedStr + '::atlas');
  return {
    screen: 'map',
    seed: seedStr,
    rng,
    map: EA.generateMap(mapRng),
    currentNode: null,
    floor: 0,
    hp: 80, maxHp: 80, gold: 99,
    deck: EA.starterDeck(),
    relics: [],
    phoenixUsed: false,
    combat: null, reward: null, shop: null, event: null, overlay: null,
    message: '',
    stats: { kills: 0, cardsPlayed: 0, goldEarned: 0, fights: 0 },
  };
};

EA.hasRelic = function (G, id) { return G.relics.includes(id); };

EA.gainRelic = function (G, id) {
  if (!id || G.relics.includes(id)) return null;
  G.relics.push(id);
  if (id === 'tide-pearl') { G.maxHp += 12; G.hp = Math.min(G.maxHp, G.hp + 12); }
  return EA.RELICS[id];
};

EA.gainGold = function (G, amount) {
  G.gold += amount;
  G.stats.goldEarned += amount;
};

/* ---- node content generators ---- */

EA.makeReward = function (G, kind) {
  const elite = kind === 'elite';
  let gold = elite ? G.rng.range(28, 42) : G.rng.range(12, 24);
  if (EA.hasRelic(G, 'gilded-quill')) gold = Math.round(gold * 1.25);
  const cards = [];
  let guard = 0;
  while (cards.length < 3 && guard++ < 40) {
    const id = EA.rollCardReward(G.rng, elite);
    if (!cards.includes(id)) cards.push(id);
  }
  return {
    kind, gold, cards, taken: false,
    relic: elite ? EA.rollRelic(G.rng, G.relics) : null,
  };
};

EA.makeShop = function (G) {
  const discount = EA.hasRelic(G, 'merchant-seal') ? 0.8 : 1;
  const cards = [];
  let guard = 0;
  while (cards.length < 3 && guard++ < 40) {
    const id = EA.rollCardReward(G.rng, false);
    if (cards.some((c) => c.id === id)) continue;
    const price = Math.round((EA.RARITY_PRICE[EA.CARDS[id].rarity] + G.rng.range(-6, 8)) * discount);
    cards.push({ id, price, sold: false });
  }
  const relicId = EA.rollRelic(G.rng, G.relics);
  return {
    cards,
    relic: relicId ? { id: relicId, price: Math.round(150 * discount), sold: false } : null,
    healPrice: Math.round(35 * discount), healed: false,
    removePrice: Math.round(55 * discount), removed: false,
  };
};

EA.EVENTS = [
  {
    id: 'shrine', title: 'The Sunken Shrine',
    body: 'A shrine of black glass rises from the ash-sea. Its bowl still ' +
      'holds a coal that has burned since the star was young. It is ' +
      'watching you, in the way old fires do.',
    choices: [
      { label: 'Offer 8 HP to the coal', hint: 'Gain a relic',
        apply(G) {
          G.hp = Math.max(1, G.hp - 8);
          const r = EA.rollRelic(G.rng, G.relics);
          if (r) { EA.gainRelic(G, r); return 'The coal flares. You take the ' + EA.RELICS[r].name + '.'; }
          EA.gainGold(G, 60); return 'The coal flares, and ash turns to 60 gold.';
        } },
      { label: 'Warm your hands and leave', hint: 'Heal 10 HP',
        apply(G) { G.hp = Math.min(G.maxHp, G.hp + 10); return 'You leave warmer than you came. +10 HP.'; } },
    ],
  },
  {
    id: 'cartographer', title: 'The Other Cartographer',
    body: 'Another chart-maker sits on a raft of bound maps, older than the ' +
      'ash. "Trade you," she says. "A page of yours for a page of mine. ' +
      'Mine are better. That is not a boast, it is a warning."',
    choices: [
      { label: 'Trade a page (lose a random card)', hint: 'Gain a rare card',
        apply(G) {
          if (G.deck.length > 5) {
            const i = G.rng.range(0, G.deck.length - 1);
            const lost = EA.CARDS[G.deck[i].id].name;
            G.deck.splice(i, 1);
            const rare = EA.REWARD_POOL.filter((id) => EA.CARDS[id].rarity === 'rare');
            const got = G.rng.pick(rare);
            G.deck.push(EA.newCardInst(got));
            return 'You give up ' + lost + ' and gain ' + EA.CARDS[got].name + '.';
          }
          return 'She looks at your thin atlas and shakes her head.';
        } },
      { label: 'Buy her spare ink for 40 gold', hint: 'Upgrade a random card',
        apply(G) {
          if (G.gold < 40) return 'You cannot afford her ink.';
          G.gold -= 40;
          const plain = G.deck.filter((c) => !c.up);
          if (plain.length) {
            const c = G.rng.pick(plain); c.up = true;
            return 'Her ink redraws ' + EA.CARDS[c.id].name + ' in brighter lines. Upgraded!';
          }
          return 'Every page already shines. She refunds you nothing.';
        } },
    ],
  },
  {
    id: 'wreck', title: 'Wreck of the Dawn Ferry',
    body: 'The ferry that once crossed between the star\'s halves lies ' +
      'broken on a reef of cinders. Something glints in the hold. ' +
      'Something else is breathing down there.',
    choices: [
      { label: 'Dive into the hold', hint: '50%: relic · 50%: lose 12 HP',
        apply(G) {
          if (G.rng.chance(0.5)) {
            const r = EA.rollRelic(G.rng, G.relics);
            if (r) { EA.gainRelic(G, r); return 'You surface clutching the ' + EA.RELICS[r].name + '.'; }
            EA.gainGold(G, 80); return 'You surface with 80 gold in your teeth.';
          }
          G.hp = Math.max(1, G.hp - 12);
          return 'Teeth in the dark. You escape, bleeding. −12 HP.';
        } },
      { label: 'Salvage the deck cargo', hint: 'Gain 45 gold',
        apply(G) { EA.gainGold(G, 45); return 'Brass, charts, dried starfruit. Sold for 45 gold.'; } },
    ],
  },
  {
    id: 'oracle', title: 'The Ash Oracle',
    body: 'A figure of packed ash opens eyes like banked coals. "One ' +
      'question," it says, "or one gift. Choose quickly; I am cooling."',
    choices: [
      { label: 'Ask for strength', hint: 'Upgrade 2 random cards',
        apply(G) {
          const plain = G.rng.shuffle(G.deck.filter((c) => !c.up));
          const names = [];
          for (const c of plain.slice(0, 2)) { c.up = true; names.push(EA.CARDS[c.id].name); }
          return names.length ? 'The oracle redraws: ' + names.join(' and ') + '.'
            : 'Your atlas needs nothing. The oracle shrugs, crumbling.';
        } },
      { label: 'Ask for rest', hint: 'Heal 18 HP',
        apply(G) { G.hp = Math.min(G.maxHp, G.hp + 18); return 'You sleep in warm ash. +18 HP.'; } },
    ],
  },
];

EA.makeEvent = function (G) {
  const ev = G.rng.pick(EA.EVENTS);
  return { def: ev, resolved: null };
};
