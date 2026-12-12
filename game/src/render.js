'use strict';
/* Ember Atlas — all rendering. Screens are HTML strings built from state;
   clicks are delegated through data-act attributes in main.js. Card art
   and foe silhouettes are inline SVG + CSS gradients: no image assets. */
window.EA = window.EA || {};

EA.floater = function (anchor, text, cls) {
  const host = document.getElementById('floaters');
  const el = document.querySelector('[data-anchor="' + anchor + '"]');
  if (!host || !el) return;
  const r = el.getBoundingClientRect();
  const span = document.createElement('div');
  span.className = 'floater ' + (cls || '');
  span.textContent = text;
  span.style.left = (r.left + r.width / 2 + (Math.random() * 36 - 18)) + 'px';
  span.style.top = (r.top + r.height * 0.3) + 'px';
  host.appendChild(span);
  setTimeout(() => span.remove(), 1150);
};

EA.shake = function (anchor) {
  const el = document.querySelector('[data-anchor="' + anchor + '"]');
  if (!el) return;
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
};

EA.toast = function (msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(EA._toastTimer);
  EA._toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
};

/* ---------- shared pieces ---------- */

EA.topBar = function (G) {
  const relics = G.relics.map((id) => {
    const r = EA.RELICS[id];
    return '<span class="relic-chip" style="--hue:' + r.hue + '" title="' +
      EA.esc(r.name + ' — ' + r.text) + '">' + r.glyph + '</span>';
  }).join('');
  const hpPct = Math.max(0, Math.round((G.hp / G.maxHp) * 100));
  return '<header id="topbar">' +
    '<div class="tb-brand">✦ EMBER ATLAS</div>' +
    '<div class="tb-hp" title="Health"><span class="tb-heart">♥</span>' +
      '<div class="hp-track"><div class="hp-fill" style="width:' + hpPct + '%"></div>' +
      '<span class="hp-num">' + G.hp + ' / ' + G.maxHp + '</span></div></div>' +
    '<div class="tb-item" title="Gold">◉ <b>' + G.gold + '</b></div>' +
    '<div class="tb-item" title="Floor">Floor <b>' + (G.floor + 1) + ' / ' + EA.FLOORS + '</b></div>' +
    '<div class="tb-relics">' + (relics || '<span class="tb-none">no relics yet</span>') + '</div>' +
    '<div class="tb-seed" title="Run seed — same seed, same chart">seed <b>' + EA.esc(G.seed) + '</b></div>' +
    '<button class="tb-btn" data-act="show-deck" title="View your deck">Deck ' + G.deck.length + '</button>' +
    '<button class="tb-btn" data-act="toggle-sound" title="Toggle sound">' +
      (EA.sound.muted ? '♪̸ muted' : '♪ sound') + '</button>' +
    '</header>';
};

EA.constellation = function (id, hue) {
  const rng = EA.makeRng('stars::' + id);
  let dots = '';
  let prev = null;
  for (let i = 0; i < 7; i++) {
    const x = 12 + rng.next() * 76;
    const y = 10 + rng.next() * 60;
    if (prev) dots += '<line x1="' + prev[0] + '" y1="' + prev[1] + '" x2="' + x + '" y2="' + y +
      '" stroke="hsla(' + hue + ',90%,80%,.45)" stroke-width="1"/>';
    dots += '<circle cx="' + x + '" cy="' + y + '" r="' + (1.4 + rng.next() * 1.8) +
      '" fill="hsl(' + hue + ',95%,86%)"/>';
    prev = [x, y];
  }
  return '<svg class="constellation" viewBox="0 0 100 80" preserveAspectRatio="none">' + dots + '</svg>';
};

EA.cardHTML = function (inst, opts) {
  opts = opts || {};
  const d = EA.cardDef(inst);
  const cls = ['card', 'rarity-' + d.rarity, 'type-' + d.type];
  if (opts.playable === false) cls.push('unplayable');
  if (opts.selected) cls.push('selected');
  if (opts.small) cls.push('small');
  const style = '--hue:' + d.hue +
    (opts.rotate != null ? ';transform:rotate(' + opts.rotate + 'deg) translateY(' + Math.abs(opts.rotate) * 1.6 + 'px)' : '');
  return '<div class="' + cls.join(' ') + '" style="' + style + '"' +
    (opts.act ? ' data-act="' + opts.act + '" data-uid="' + inst.uid + '"' : '') +
    (opts.title ? ' title="' + EA.esc(opts.title) + '"' : '') + '>' +
    '<div class="card-cost" title="Energy cost">' + d.cost + '</div>' +
    (opts.keyHint ? '<div class="card-key">' + opts.keyHint + '</div>' : '') +
    '<div class="card-name">' + EA.esc(d.name) + (inst.up ? '<span class="plus">+</span>' : '') + '</div>' +
    '<div class="card-art">' + EA.constellation(inst.id, d.hue) +
      '<span class="card-glyph">' + d.glyph + '</span></div>' +
    '<div class="card-type">' + d.type + ' · ' + d.rarity + '</div>' +
    '<div class="card-text">' + EA.esc(EA.cardText(inst)) + '</div>' +
    '</div>';
};

EA.relicHTML = function (id, big) {
  const r = EA.RELICS[id];
  return '<div class="relic-card' + (big ? ' big' : '') + '" style="--hue:' + r.hue + '">' +
    '<div class="relic-glyph">' + r.glyph + '</div>' +
    '<div class="relic-name">' + EA.esc(r.name) + '</div>' +
    '<div class="relic-text">' + EA.esc(r.text) + '</div></div>';
};

/* Foe silhouettes: one path family per shape, ember-gradient fill, glowing
   eyes. Distinct at thumbnail size is the whole point. */
EA.foeSVG = function (foe) {
  const hue = foe.def.hue;
  const gid = 'g-' + foe.uid;
  const shapes = {
    wraith: '<path d="M100 18 C60 18 44 58 48 96 L38 178 L66 158 L84 182 L100 160 L118 184 L134 158 L162 178 L152 96 C156 58 140 18 100 18Z"/>',
    hound: '<path d="M28 128 L52 84 L92 66 L128 44 L168 52 L182 78 L150 92 L146 128 L160 172 L132 172 L118 138 L76 138 L62 172 L36 172 L46 132Z"/>' +
      '<path d="M30 126 L8 96 L40 104Z"/>',
    imp: '<path d="M100 44 C74 44 60 66 62 92 L44 150 L72 140 L80 178 L100 152 L120 178 L128 140 L156 150 L138 92 C140 66 126 44 100 44Z"/>' +
      '<path d="M70 52 L52 18 L88 38Z"/><path d="M130 52 L148 18 L112 38Z"/>',
    serpent: '<path d="M100 14 C128 14 140 36 132 58 C124 80 84 84 76 106 C68 128 96 138 118 132 L150 176 L108 182 L84 152 C52 146 40 116 56 92 C70 72 104 70 108 52 C110 38 96 34 88 44 L66 30 C76 20 88 14 100 14Z"/>',
    acolyte: '<path d="M100 22 L128 62 L142 178 L58 178 L72 62Z"/>' +
      '<path d="M100 78 L122 178 L78 178Z" fill="rgba(0,0,0,.32)"/>' +
      '<circle cx="100" cy="52" r="24"/><path d="M142 92 L176 60 L184 70 L150 116Z"/>' +
      '<path d="M170 52 L186 30 L192 44 L178 66Z"/>',
    astronomer: '<path d="M100 30 C66 30 52 64 58 100 L46 180 L154 180 L142 100 C148 64 134 30 100 30Z"/>' +
      '<path d="M58 44 L100 6 L142 44 L126 52 L100 26 L74 52Z"/><circle cx="158" cy="120" r="17"/>',
    knight: '<path d="M100 16 L136 40 L142 96 L128 180 L72 180 L58 96 L64 40Z"/>' +
      '<path d="M100 16 L100 180" stroke-width="4"/><path d="M142 70 L182 34 L190 46 L152 96Z"/>' +
      '<path d="M64 40 L34 18 L52 66Z"/><path d="M136 40 L166 18 L148 66Z"/>',
    titan: '<path d="M62 34 L138 34 L162 84 L150 182 L50 182 L38 84Z"/>' +
      '<path d="M38 84 L8 150 L34 160 L50 118Z"/><path d="M162 84 L192 150 L166 160 L150 118Z"/>' +
      '<circle cx="100" cy="58" r="20"/>',
    sovereign: '<path d="M100 42 C56 42 40 88 48 126 L34 188 L58 168 L76 190 L94 170 L108 192 L124 170 L142 190 L156 168 L168 188 L152 126 C160 88 144 42 100 42Z"/>' +
      '<path d="M56 50 L42 4 L76 34 L100 0 L124 34 L158 4 L144 50Z"/>' +
      '<path d="M48 118 L6 84 L18 142 L34 128 L26 158 L52 140Z"/>' +
      '<path d="M152 118 L194 84 L182 142 L166 128 L174 158 L148 140Z"/>' +
      '<path d="M72 66 L94 76 L72 80Z" fill="rgba(0,0,0,.45)"/>' +
      '<path d="M128 66 L106 76 L128 80Z" fill="rgba(0,0,0,.45)"/>',
  };
  const eyeY = { hound: 66, serpent: 40, imp: 82, titan: 58, acolyte: 54, astronomer: 72 }[foe.def.shape] || 76;
  const eyeDx = foe.def.shape === 'hound' ? 14 : 17;
  const eyeCx = foe.def.shape === 'hound' ? 146 : 100;
  return '<svg class="foe-svg" viewBox="0 0 200 200">' +
    '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="hsl(' + hue + ',72%,46%)"/>' +
    '<stop offset="0.55" stop-color="hsl(' + hue + ',78%,27%)"/>' +
    '<stop offset="1" stop-color="hsl(' + hue + ',85%,13%)"/></linearGradient></defs>' +
    '<g fill="url(#' + gid + ')" stroke="hsla(' + hue + ',95%,72%,.75)" stroke-width="2.5">' +
    (shapes[foe.def.shape] || shapes.wraith) + '</g>' +
    '<circle cx="' + (eyeCx - eyeDx) + '" cy="' + eyeY + '" r="6" fill="hsl(46,100%,72%)"/>' +
    '<circle cx="' + (eyeCx + eyeDx) + '" cy="' + eyeY + '" r="6" fill="hsl(46,100%,72%)"/>' +
    '<circle cx="' + (eyeCx - eyeDx) + '" cy="' + eyeY + '" r="2.4" fill="#1a0d04"/>' +
    '<circle cx="' + (eyeCx + eyeDx) + '" cy="' + eyeY + '" r="2.4" fill="#1a0d04"/>' +
    (foe.def.boss
      ? '<circle cx="100" cy="126" r="17" fill="hsl(38,100%,62%)" opacity="0.28"/>' +
        '<path d="M100 108 L112 126 L100 146 L88 126Z" fill="hsl(42,100%,68%)"/>'
      : '') +
    '</svg>';
};

EA.playerSVG = function () {
  return '<svg class="foe-svg player-svg" viewBox="0 0 200 200">' +
    '<defs><linearGradient id="g-player" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="hsl(212,62%,52%)"/>' +
    '<stop offset="0.6" stop-color="hsl(222,66%,30%)"/>' +
    '<stop offset="1" stop-color="hsl(232,72%,15%)"/></linearGradient></defs>' +
    '<g fill="url(#g-player)" stroke="hsla(210,95%,78%,.8)" stroke-width="2.5">' +
    '<path d="M100 26 C68 26 54 58 58 92 L46 184 L154 184 L142 92 C146 58 132 26 100 26Z"/>' +
    '<path d="M58 92 L26 128 L40 142 L64 116Z"/><path d="M142 92 L168 118 L156 134 L136 112Z"/>' +
    '</g>' +
    '<circle cx="100" cy="66" r="21" fill="hsl(38,72%,78%)"/>' +
    '<path d="M79 62 C82 40 118 40 121 62 L112 54 L88 54Z" fill="hsl(222,60%,24%)"/>' +
    '<circle cx="92" cy="68" r="3" fill="#20130a"/><circle cx="108" cy="68" r="3" fill="#20130a"/>' +
    '<path d="M92 80 Q100 86 108 80" stroke="#20130a" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
    '<circle cx="166" cy="140" r="15" fill="hsl(42,100%,62%)" opacity="0.92"/>' +
    '<circle cx="166" cy="140" r="24" fill="hsl(42,100%,60%)" opacity="0.22"/>' +
    '<path d="M158 122 L174 122 L170 112 L162 112Z" fill="hsl(36,60%,34%)"/>' +
    '<path d="M70 120 L130 108 L128 146 L72 156Z" fill="hsl(44,64%,80%)" opacity="0.9"/>' +
    '<path d="M76 128 L96 118 L112 132 L124 118" stroke="hsl(24,80%,42%)" stroke-width="2.4" fill="none"/>' +
    '</svg>';
};

EA.statusChips = function (s) {
  const chips = [];
  if (s.block > 0) chips.push('<span class="chip block" title="Block soaks damage">⛨ ' + s.block + '</span>');
  if (s.strength) chips.push('<span class="chip str" title="Strength: attacks deal more">▲ Str ' + s.strength + '</span>');
  if (s.dexterity) chips.push('<span class="chip str" title="Dexterity: Block cards give more">▲ Dex ' + s.dexterity + '</span>');
  if (s.burn > 0) chips.push('<span class="chip burn" title="Burn: takes this damage each turn">♨ Burn ' + s.burn + '</span>');
  if (s.vuln > 0) chips.push('<span class="chip vuln" title="Vulnerable: takes 50% more attack damage">◆ Vuln ' + s.vuln + '</span>');
  if (s.weak > 0) chips.push('<span class="chip weak" title="Weak: attacks deal 25% less">▼ Weak ' + s.weak + '</span>');
  return chips.join('');
};

/* ---------- screens ---------- */

EA.render = function () {
  const G = EA.G;
  const app = document.getElementById('app');
  document.body.dataset.screen = G.screen;
  let html = '';
  if (G.screen === 'title') html = EA.titleHTML(G);
  else if (G.screen === 'how') html = EA.howHTML(G);
  else {
    html = EA.topBar(G);
    if (G.screen === 'map') html += EA.mapHTML(G);
    else if (G.screen === 'combat') html += EA.combatHTML(G);
    else if (G.screen === 'reward') html += EA.rewardHTML(G);
    else if (G.screen === 'shop') html += EA.shopHTML(G);
    else if (G.screen === 'rest') html += EA.restHTML(G);
    else if (G.screen === 'event') html += EA.eventHTML(G);
    else if (G.screen === 'treasure') html += EA.treasureHTML(G);
    else if (G.screen === 'victory') html += EA.endHTML(G, true);
    else if (G.screen === 'defeat') html += EA.endHTML(G, false);
  }
  if (G.overlay) html += EA.overlayHTML(G);
  app.innerHTML = html;
};

EA.titleHTML = function (G) {
  return '<main class="title-screen">' +
    '<div class="title-stars">' + EA.constellation('ember-atlas', 36) + '</div>' +
    '<div class="title-kicker">A ROGUELIKE DECKBUILDER</div>' +
    '<h1 class="title-name">EMBER<br>ATLAS</h1>' +
    '<p class="title-sub">You are the last cartographer of a dying star. Chart twelve ' +
    'floors of ash-sea, draft constellation-cards, gather relics — and face the ' +
    'Ashen Sovereign on the final page.</p>' +
    '<div class="title-form">' +
      '<label>Seed <input id="seedInput" type="text" value="' + EA.esc(G.seed) + '" ' +
        'maxlength="24" spellcheck="false" title="Same seed, same chart"></label>' +
      '<button class="btn primary big" data-act="start-run">✦ Start the Run</button>' +
      '<button class="btn big" data-act="how">How to Play</button>' +
    '</div>' +
    '<div class="title-feats">' +
      '<span>⚔ intent-based combat</span><span>✧ 30 cards</span><span>♛ phased boss</span>' +
      '<span>⬣ 12 relics</span><span>☾ shops · rests · events</span><span>⌨ keys 1–9, E</span>' +
    '</div></main>';
};

EA.howHTML = function () {
  return '<main class="panel-screen"><div class="panel wide">' +
    '<h2>How to Play</h2>' +
    '<div class="how-grid">' +
    '<div><h3>✧ The Chart</h3><p>Pick a glowing node on the atlas. ' +
      '⚔ battle · ♞ elite (relic!) · ✧ mystery · ⚖ shop · ☾ rest · ⬣ treasure. ' +
      'The Sovereign waits on floor 12. HP carries between fights (you recover 5 after ' +
      'each win) — spend it wisely.</p></div>' +
    '<div><h3>⚔ Combat</h3><p>Each turn you draw 5 cards and gain 3 Energy. Click a card ' +
      'to play it; targeted attacks then ask you to click a foe. Keys 1–9 select, ' +
      '<b>E</b> ends the turn. The badge above each foe is its honest intent.</p></div>' +
    '<div><h3>⛨ Block &amp; Statuses</h3><p>Block soaks damage, then fades. ' +
      '<b>Burn</b> ticks every foe turn. <b>Vulnerable</b> foes take 50% more. ' +
      '<b>Weak</b> attacks deal 25% less. <b>Strength</b> and <b>Dexterity</b> raise ' +
      'your attacks and Block for the fight.</p></div>' +
    '<div><h3>⬣ Growing Stronger</h3><p>Win fights to draft 1 of 3 cards. Elites and ' +
      'treasure grant relics. Shops sell cards, relics, healing and card removal. ' +
      'Rest to heal — or upgrade a card forever. Same seed, same chart: share it.</p></div>' +
    '</div>' +
    '<button class="btn primary big" data-act="back-title">Back</button>' +
    '</div></main>';
};

EA.mapHTML = function (G) {
  const reachable = EA.reachableIds(G);
  const W = 880, H = 678;
  const pos = (n) => [n.x * W, H - 40 - (n.floor / (EA.FLOORS - 1)) * (H - 96)];
  let edges = '';
  for (const row of G.map) for (const n of row) {
    for (const nextId of n.next) {
      const m = EA.nodeById(G, nextId);
      const [x1, y1] = pos(n); const [x2, y2] = pos(m);
      const taken = n.visited && m.visited;
      const open = n.id === G.currentNode && reachable.includes(nextId);
      edges += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 +
        '" class="edge' + (taken ? ' taken' : open ? ' open' : '') + '"/>';
    }
  }
  let nodes = '';
  for (const row of G.map) for (const n of row) {
    const [x, y] = pos(n);
    const meta = EA.NODE_META[n.type];
    const cls = ['map-node', 'node-' + n.type];
    if (n.visited) cls.push('visited');
    if (n.id === G.currentNode) cls.push('current');
    if (reachable.includes(n.id)) cls.push('reachable');
    nodes += '<button class="' + cls.join(' ') + '" style="left:' + x + 'px;top:' + y + 'px"' +
      (reachable.includes(n.id) ? ' data-act="enter-node" data-id="' + n.id + '"' : ' disabled') +
      ' title="Floor ' + (n.floor + 1) + ' — ' + meta.label + '">' +
      '<span class="node-glyph">' + meta.glyph + '</span>' +
      (n.type === 'boss' ? '<span class="node-label">SOVEREIGN</span>' : '') +
      '</button>';
  }
  const legend = Object.keys(EA.NODE_META).map((t) =>
    '<div class="legend-row"><span class="legend-glyph node-' + t + '">' +
    EA.NODE_META[t].glyph + '</span>' + EA.NODE_META[t].label + '</div>').join('');
  return '<main class="map-screen">' +
    '<aside class="map-side"><h2>The Ash-Sea Atlas</h2>' +
    '<p class="side-note">' + (G.currentNode
      ? 'Choose a glowing node to sail onward. The Sovereign waits at the top.'
      : 'Your first page. Choose a starting battle on the bottom row.') + '</p>' +
    '<div class="legend">' + legend + '</div>' +
    '<div class="side-stats"><div>Deck <b>' + G.deck.length + '</b> cards</div>' +
    '<div>Relics <b>' + G.relics.length + '</b></div>' +
    '<div>Foes felled <b>' + G.stats.kills + '</b></div></div></aside>' +
    '<section class="map-board" style="width:' + W + 'px;height:' + H + 'px">' +
    '<svg class="map-edges" viewBox="0 0 ' + W + ' ' + H + '">' + edges + '</svg>' +
    nodes + '</section></main>';
};

EA.combatHTML = function (G) {
  const C = G.combat;
  const foes = C.enemies.map((foe) => {
    if (foe.hp <= 0) {
      return '<div class="foe dead" data-anchor="foe:' + foe.uid + '">' +
        '<div class="foe-ash">✦</div><div class="foe-name">' + EA.esc(foe.name) + '</div></div>';
    }
    const pct = Math.max(0, Math.round((foe.hp / foe.maxHp) * 100));
    const targetable = C.selectedUid != null;
    return '<div class="foe' + (foe.def.boss ? ' boss' : foe.def.elite ? ' elite' : '') +
      (targetable ? ' targetable' : '') + '" data-anchor="foe:' + foe.uid + '"' +
      (targetable ? ' data-act="click-foe" data-id="' + foe.uid + '"' : '') + '>' +
      '<div class="intent" title="' + EA.esc(EA.intentTitle(foe)) + '">' +
        EA.esc(EA.intentText(foe)) + '</div>' +
      '<div class="foe-figure">' + EA.foeSVG(foe) + '</div>' +
      '<div class="foe-name">' + EA.esc(foe.name) +
        (foe.def.elite ? ' <span class="elite-tag">ELITE</span>' : '') +
        (foe.phase2 ? ' <span class="elite-tag">REKINDLED</span>' : '') + '</div>' +
      '<div class="foe-hp"><div class="foe-hp-fill" style="width:' + pct + '%"></div>' +
        '<span>' + foe.hp + ' / ' + foe.maxHp + '</span></div>' +
      '<div class="chips">' + EA.statusChips(foe) + '</div></div>';
  }).join('');

  const mid = (C.hand.length - 1) / 2;
  const hand = C.hand.map((inst, i) => EA.cardHTML(inst, {
    act: 'click-card',
    playable: EA.cardPlayable(G, inst),
    selected: C.selectedUid === inst.uid,
    rotate: (i - mid) * 3.2,
    keyHint: i + 1,
  })).join('');

  const orbs = [];
  for (let i = 0; i < Math.max(C.maxEnergy, C.energy); i++) {
    orbs.push('<span class="orb' + (i < C.energy ? ' lit' : '') + '">✦</span>');
  }
  const log = C.log.slice(-6).map((l) => '<div>' + EA.esc(l) + '</div>').join('');
  const banner = C.selectedUid != null
    ? '<div class="target-banner">Choose a target — click a foe (Esc to cancel)</div>' : '';

  return '<main class="combat-screen' + (C.kind === 'boss' ? ' boss-arena' : '') + '">' +
    banner +
    '<section class="arena">' +
      '<div class="player" data-anchor="player">' +
        '<div class="foe-figure">' + EA.playerSVG() + '</div>' +
        '<div class="foe-name">The Cartographer</div>' +
        '<div class="foe-hp player-hp"><div class="foe-hp-fill" style="width:' +
          Math.max(0, Math.round((G.hp / G.maxHp) * 100)) + '%"></div>' +
          '<span>' + G.hp + ' / ' + G.maxHp + '</span></div>' +
        '<div class="chips">' + EA.statusChips({
          block: C.block, strength: C.strength, dexterity: C.dexterity,
          weak: C.weak, vuln: C.vuln, burn: 0,
        }) + '</div>' +
      '</div>' +
      '<div class="foes">' + foes + '</div>' +
      '<aside class="combat-log"><div class="log-title">Turn ' + C.turn + ' · ' +
        (C.kind === 'boss' ? 'Final Page' : C.kind === 'elite' ? 'Elite Fight' : 'Battle') +
        '</div>' + log + '</aside>' +
    '</section>' +
    '<section class="hand-bar">' +
      '<div class="energy-box" title="Energy — refills each turn">' +
        '<div class="energy-num">' + C.energy + '<span>/' + C.maxEnergy + '</span></div>' +
        '<div class="energy-orbs">' + orbs.join('') + '</div>' +
        '<div class="energy-label">ENERGY</div></div>' +
      '<div class="piles pile-left">' +
        '<button class="pile" data-act="show-pile" data-id="draw" title="Draw pile">▤<b>' +
          C.drawPile.length + '</b><span>Draw</span></button>' +
      '</div>' +
      '<div class="hand">' + (hand || '<div class="hand-empty">No cards in hand</div>') + '</div>' +
      '<div class="piles pile-right">' +
        '<button class="pile" data-act="show-pile" data-id="discard" title="Discard pile">▦<b>' +
          C.discardPile.length + '</b><span>Discard</span></button>' +
        '<button class="pile" data-act="show-pile" data-id="exhaust" title="Exhausted cards">✕<b>' +
          C.exhaustPile.length + '</b><span>Exhaust</span></button>' +
      '</div>' +
      '<button class="btn primary end-turn" data-act="end-turn"' +
        (C.busy || C.over ? ' disabled' : '') + '>End Turn<span>E</span></button>' +
    '</section></main>';
};

EA.rewardHTML = function (G) {
  const R = G.reward;
  const cards = R.cards.map((id, i) => {
    const inst = { uid: 'reward' + i, id, up: false };
    return '<div class="reward-pick">' + EA.cardHTML(inst, { act: 'take-card', title: 'Add to your deck' }) + '</div>';
  }).join('');
  return '<main class="panel-screen"><div class="panel wide center">' +
    '<div class="panel-kicker">' + (R.kind === 'elite' ? 'ELITE FELLED' : 'VICTORY') + '</div>' +
    '<h2>Spoils of the Ash</h2>' +
    '<div class="spoils"><span class="spoil-gold">◉ +' + R.gold + ' gold</span>' +
    (R.relic ? EA.relicHTML(R.relic) : '') + '</div>' +
    '<p class="panel-note">Draft one constellation-card into your deck — or sail on without.</p>' +
    '<div class="card-row">' + cards + '</div>' +
    '<button class="btn big" data-act="skip-reward">Skip — take only the gold</button>' +
    '</div></main>';
};

EA.shopHTML = function (G) {
  const S = G.shop;
  const cards = S.cards.map((item, i) => {
    const inst = { uid: 'shop' + i, id: item.id, up: false };
    return '<div class="shop-item' + (item.sold ? ' sold' : '') + '">' +
      EA.cardHTML(inst, {}) +
      '<button class="btn price" data-act="buy-card" data-id="' + i + '"' +
      (item.sold || G.gold < item.price ? ' disabled' : '') + '>' +
      (item.sold ? 'Sold' : '◉ ' + item.price) + '</button></div>';
  }).join('');
  return '<main class="panel-screen"><div class="panel wide center">' +
    '<div class="panel-kicker">⚖ THE ASH MARKET</div><h2>Charts &amp; Curios</h2>' +
    '<p class="panel-note">You carry <b>◉ ' + G.gold + ' gold</b>. The merchant has no face, only prices.</p>' +
    '<div class="card-row">' + cards +
    (S.relic ? '<div class="shop-item' + (S.relic.sold ? ' sold' : '') + '">' +
      EA.relicHTML(S.relic.id, true) +
      '<button class="btn price" data-act="buy-relic"' +
      (S.relic.sold || G.gold < S.relic.price ? ' disabled' : '') + '>' +
      (S.relic.sold ? 'Sold' : '◉ ' + S.relic.price) + '</button></div>' : '') +
    '</div>' +
    '<div class="shop-services">' +
      '<button class="btn" data-act="buy-heal"' + (S.healed || G.gold < S.healPrice || G.hp >= G.maxHp ? ' disabled' : '') +
        '>♥ Heal 25 HP — ◉ ' + S.healPrice + '</button>' +
      '<button class="btn" data-act="buy-remove"' + (S.removed || G.gold < S.removePrice ? ' disabled' : '') +
        '>✕ Remove a card — ◉ ' + S.removePrice + '</button>' +
      '<button class="btn primary" data-act="leave-node">Sail On →</button>' +
    '</div></div></main>';
};

EA.restHTML = function (G) {
  const heal = Math.round(G.maxHp * 0.3 * (EA.hasRelic(G, 'hearth-stone') ? 1.5 : 1));
  return '<main class="panel-screen"><div class="panel center">' +
    '<div class="panel-kicker">☾ A QUIET REEF</div><h2>Rest Among the Cinders</h2>' +
    '<p class="panel-note">The ash-sea is calm here. One choice, then the tide turns.</p>' +
    '<div class="choice-row">' +
      '<button class="choice-card" data-act="rest-heal"><span class="choice-glyph">♥</span>' +
        '<b>Rest</b><span>Heal ' + heal + ' HP<br>(' + G.hp + ' → ' + Math.min(G.maxHp, G.hp + heal) + ')</span></button>' +
      '<button class="choice-card" data-act="rest-upgrade"><span class="choice-glyph">✦</span>' +
        '<b>Redraw a Card</b><span>Upgrade one card<br>for the rest of the run</span></button>' +
    '</div></div></main>';
};

EA.eventHTML = function (G) {
  const ev = G.event;
  const body = '<div class="panel-kicker">✧ MYSTERY</div><h2>' + EA.esc(ev.def.title) + '</h2>' +
    '<p class="event-body">' + EA.esc(ev.def.body) + '</p>';
  if (ev.resolved) {
    return '<main class="panel-screen"><div class="panel center">' + body +
      '<p class="event-result">' + EA.esc(ev.resolved) + '</p>' +
      '<button class="btn primary big" data-act="leave-node">Sail On →</button></div></main>';
  }
  const choices = ev.def.choices.map((c, i) =>
    '<button class="choice-card wide-choice" data-act="event-choice" data-id="' + i + '">' +
    '<b>' + EA.esc(c.label) + '</b><span>' + EA.esc(c.hint) + '</span></button>').join('');
  return '<main class="panel-screen"><div class="panel center">' + body +
    '<div class="choice-col">' + choices + '</div></div></main>';
};

EA.treasureHTML = function (G) {
  const T = G.treasure;
  return '<main class="panel-screen"><div class="panel center">' +
    '<div class="panel-kicker">⬣ TREASURE</div><h2>A Shrine of the Old Star</h2>' +
    '<p class="panel-note">Offerings left by cartographers who never came back. They would want you to have these.</p>' +
    '<div class="spoils"><span class="spoil-gold">◉ +' + T.gold + ' gold</span>' +
    (T.relic ? EA.relicHTML(T.relic) : '') + '</div>' +
    '<button class="btn primary big" data-act="claim-treasure">Claim &amp; Sail On →</button>' +
    '</div></main>';
};

EA.endHTML = function (G, won) {
  const s = G.stats;
  return '<main class="panel-screen"><div class="panel center end-panel">' +
    '<div class="end-glyph">' + (won ? '♛' : '☠') + '</div>' +
    '<h2>' + (won ? 'The Atlas Is Complete' : 'The Chart Ends Here') + '</h2>' +
    '<p class="panel-note">' + (won
      ? 'The Sovereign crumbles, and the dying star steadies — one more dawn, ' +
        'charted by your hand. The ash-sea keeps your name.'
      : 'Your atlas drifts on without you, pages turning in the ash-wind. ' +
        'Another cartographer will find it. Perhaps it will be you.') + '</p>' +
    '<div class="end-stats">' +
      '<div><b>' + (G.floor + 1) + '</b><span>floors charted</span></div>' +
      '<div><b>' + s.kills + '</b><span>foes felled</span></div>' +
      '<div><b>' + G.deck.length + '</b><span>cards in deck</span></div>' +
      '<div><b>' + G.relics.length + '</b><span>relics held</span></div>' +
      '<div><b>' + s.cardsPlayed + '</b><span>cards played</span></div>' +
      '<div><b>' + EA.esc(G.seed) + '</b><span>seed</span></div>' +
    '</div>' +
    '<div class="choice-row">' +
      '<button class="btn primary big" data-act="play-again">✦ New Run, New Seed</button>' +
      '<button class="btn big" data-act="retry-seed">Retry Seed ' + EA.esc(G.seed) + '</button>' +
    '</div></div></main>';
};

EA.overlayHTML = function (G) {
  const O = G.overlay;
  let title = 'Your Deck';
  let cards = G.deck;
  let act = null;
  if (O.kind === 'pile') {
    title = { draw: 'Draw Pile', discard: 'Discard Pile', exhaust: 'Exhausted' }[O.pile];
    const C = G.combat;
    cards = C ? { draw: C.drawPile, discard: C.discardPile, exhaust: C.exhaustPile }[O.pile] : [];
  } else if (O.kind === 'upgrade') { title = 'Choose a card to upgrade'; act = 'pick-upgrade'; }
  else if (O.kind === 'remove') { title = 'Choose a card to remove'; act = 'pick-remove'; }
  const sorted = cards.slice().sort((a, b) =>
    EA.CARDS[a.id].name.localeCompare(EA.CARDS[b.id].name));
  const grid = sorted.map((inst) => {
    const dim = O.kind === 'upgrade' && inst.up;
    return '<div class="' + (dim ? 'dimmed' : '') + '">' +
      EA.cardHTML(inst, { small: true, act: dim ? null : act }) + '</div>';
  }).join('');
  return '<div class="overlay" data-act="close-overlay"><div class="overlay-panel">' +
    '<div class="overlay-head"><h3>' + title + ' (' + cards.length + ')</h3>' +
    '<button class="btn" data-act="close-overlay">Close ✕</button></div>' +
    '<div class="overlay-grid">' + (grid || '<p class="panel-note">Empty.</p>') + '</div>' +
    '</div></div>';
};
