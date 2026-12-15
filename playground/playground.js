/* Playground — infinite draggable canvas of shots, with a focused view per piece.
   Plain JS, no dependencies. Data comes from playground-data.js (window.PLAYGROUND). */
(function () {
  'use strict';

  const ITEMS = (window.PLAYGROUND || []).filter((it) => it && it.src);
  const PROFILES = window.PLAYGROUND_PROFILES || {};
  if (!ITEMS.length) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pad2 = (n) => String(n).padStart(2, '0');
  const ratioOf = (it) => {
    const m = String(it.ratio || '1/1').split('/').map(Number);
    const r = m.length === 2 && m[0] > 0 && m[1] > 0 ? m[0] / m[1] : Number(m[0]) || 1;
    return r;
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mod = (a, n) => ((a % n) + n) % n;
  const ICON = {
    close: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg>',
    prev: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"></path><path d="m12 19-7-7 7-7"></path></svg>',
    next: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>',
    out: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7h10v10"></path><path d="M7 17 17 7"></path></svg>',
  };

  /* ───────── Section teaser ───────── */
  function fillTeaser() {
    document.querySelectorAll('[data-pg-teaser]').forEach((host) => {
      if (host.childElementCount) return;
      for (let r = 0; r < 5; r++) {
        const row = document.createElement('span');
        row.className = 'pg-teaser-row';
        // Rotate the list per row so the rows don't line up, then double it for a seamless loop.
        const k = (r * 7) % ITEMS.length;
        const list = ITEMS.slice(k).concat(ITEMS.slice(0, k));
        const html = list.map((it) => `<img src="${esc(it.src)}" alt="" loading="lazy" decoding="async" draggable="false">`).join('');
        row.innerHTML = html + html;
        host.appendChild(row);
      }
    });
  }

  /* ───────── Overlay DOM ───────── */
  let root, viewport, world, focusEl, focusImgWrap, focusImg, meta, countEl, hintEl;
  let tiles = [], depthTiles = [];
  let layout = null, dLayout = null, depth;
  let built = false;

  function build() {
    root = document.createElement('div');
    root.className = 'pg';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Playground');
    root.innerHTML = `
      <div class="pg-viewport"><div class="pg-depth" aria-hidden="true"></div><div class="pg-world"></div><div class="pg-vignette"></div></div>
      <div class="pg-bar">
        <div class="pg-title"><strong>Playground</strong><span>${pad2(ITEMS.length)} shots</span></div>
        <button type="button" class="btn btn-primary pg-btn" data-pg-close data-hover="link"><span data-shuffle="1">Close</span>${ICON.close}</button>
      </div>
      <div class="pg-hint" aria-hidden="true"><i></i>Drag to explore · Click a piece</div>
      <div class="pg-focus" aria-hidden="true">
        <div class="pg-focus-bg" data-pg-unfocus></div>
        <figure class="pg-focus-img"><img alt=""></figure>
        <div class="pg-meta" role="group" aria-live="polite"></div>
        <button type="button" class="btn btn-secondary pg-btn pg-close-focus" data-pg-unfocus data-hover="link"><span data-shuffle="1">Back to canvas</span>${ICON.close}</button>
      </div>`;
    document.body.appendChild(root);
    viewport = root.querySelector('.pg-viewport');
    world = root.querySelector('.pg-world');
    depth = root.querySelector('.pg-depth');
    focusEl = root.querySelector('.pg-focus');
    focusImgWrap = root.querySelector('.pg-focus-img');
    focusImg = focusImgWrap.querySelector('img');
    meta = root.querySelector('.pg-meta');
    hintEl = root.querySelector('.pg-hint');

    bindInput();
    root.addEventListener('click', onRootClick);
    built = true;
  }

  /* ───────── Layout: one tile of cells, repeated in every direction ───────── */
  function computeLayout() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const n = ITEMS.length;
    const cellW = Math.round(Math.min(400, Math.max(200, vw * (vw < 760 ? 0.56 : 0.22))));
    const cellH = Math.round(cellW * 1.12);
    // A wide-ish block that's bigger than the screen, so a piece never repeats within one view.
    const cols = Math.max(3, Math.ceil(Math.sqrt(n * 1.6)), Math.ceil((vw * 1.15) / cellW));
    const rows = Math.max(2, Math.ceil(n / cols), Math.ceil((vh * 1.15) / cellH));
    const TW = cols * cellW, TH = rows * cellH;
    const sizes = [0.74, 0.9, 0.8, 0.96, 0.84];
    const cells = [];
    for (let i = 0; i < cols * rows; i++) {
      const idx = i % n;
      const it = ITEMS[idx];
      const c = i % cols, r = Math.floor(i / cols);
      const ratio = ratioOf(it);
      const s = sizes[(i * 7 + 3) % sizes.length];
      let w = cellW * s, h = w / ratio;
      if (h > cellH * s) { h = cellH * s; w = h * ratio; }
      // Deterministic jitter inside the free space of the cell.
      const jx = (((i * 37) % 11) / 10 - 0.5) * (cellW - w) * 0.8;
      const jy = (((i * 53) % 13) / 12 - 0.5) * (cellH - h) * 0.8;
      const stagger = c % 2 ? cellH * 0.5 : 0;
      cells.push({ idx, w, h, x: c * cellW + (cellW - w) / 2 + jx, y: r * cellH + (cellH - h) / 2 + jy + stagger });
    }
    return { vw, vh, TW, TH, cells, cellW, nx: Math.ceil(vw / TW) + 2, ny: Math.ceil(vh / TH) + 2 };
  }

  // Depth layer: smaller, dimmer, blurred copies on a sparser grid that drift slower than the main canvas.
  // Purely decorative: no clicks, no focus, hidden from screen readers.
  const DEPTH_SPEED = 0.45;
  function computeDepthLayout(main) {
    const vw = window.innerWidth, vh = window.innerHeight;
    const n = ITEMS.length;
    const cellW = Math.round(main.cellW * 0.62), cellH = Math.round(cellW * 1.1);
    const cols = Math.max(4, Math.ceil((vw * 1.2) / cellW));
    const rows = Math.max(3, Math.ceil((vh * 1.2) / cellH));
    const TW = cols * cellW, TH = rows * cellH;
    const cells = [];
    for (let i = 0; i < cols * rows; i++) {
      if ((i * 7 + 2) % 5 > 1) continue; // keep ~40% of cells so the layer stays airy
      const idx = (i * 11 + 5) % n;
      const ratio = ratioOf(ITEMS[idx]);
      const s = [0.5, 0.62, 0.56, 0.7][(i * 3) % 4];
      let w = cellW * s, h = w / ratio;
      if (h > cellH * s) { h = cellH * s; w = h * ratio; }
      const c = i % cols, r = Math.floor(i / cols);
      const jx = (((i * 29) % 9) / 8 - 0.5) * (cellW - w);
      const jy = (((i * 41) % 7) / 6 - 0.5) * (cellH - h);
      cells.push({ idx, w, h, x: c * cellW + (cellW - w) / 2 + jx, y: r * cellH + (cellH - h) / 2 + jy });
    }
    return { TW, TH, cells, nx: Math.ceil(vw / TW) + 2, ny: Math.ceil(vh / TH) + 2 };
  }

  function makeDepthTile(dl) {
    const tile = document.createElement('div');
    tile.className = 'pg-tile';
    tile.style.width = dl.TW + 'px';
    tile.style.height = dl.TH + 'px';
    tile.innerHTML = dl.cells.map((c) => `<span class="pg-depth-item" style="left:${c.x.toFixed(1)}px;top:${c.y.toFixed(1)}px;width:${c.w.toFixed(1)}px;height:${c.h.toFixed(1)}px;"><img src="${esc(ITEMS[c.idx].src)}" alt="" decoding="async" draggable="false"></span>`).join('');
    return tile;
  }

  function makeTile(primary) {
    const tile = document.createElement('div');
    tile.className = 'pg-tile';
    tile.style.width = layout.TW + 'px';
    tile.style.height = layout.TH + 'px';
    layout.cells.forEach((cell, ci) => {
      const it = ITEMS[cell.idx];
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pg-item';
      b.dataset.idx = cell.idx;
      b.style.cssText = `left:${cell.x.toFixed(1)}px;top:${cell.y.toFixed(1)}px;width:${cell.w.toFixed(1)}px;height:${cell.h.toFixed(1)}px;`;
      b.setAttribute('aria-label', `${it.title || 'Untitled'}${it.year ? ', ' + it.year : ''}`);
      // Only the first copy of each piece is reachable by Tab; the repeats are visual.
      if (!primary || ci >= ITEMS.length) b.tabIndex = -1;
      const img = document.createElement('img');
      img.alt = '';
      img.decoding = 'async';
      img.draggable = false;
      img.addEventListener('load', () => img.classList.add('is-loaded'), { once: true });
      img.src = it.src;
      if (img.complete && img.naturalWidth) img.classList.add('is-loaded');
      b.appendChild(img);
      tile.appendChild(b);
    });
    return tile;
  }

  function rebuildTiles() {
    layout = computeLayout();
    world.textContent = '';
    tiles = [];
    const total = layout.nx * layout.ny;
    for (let i = 0; i < total; i++) {
      const t = makeTile(i === 0);
      world.appendChild(t);
      tiles.push(t);
    }
    dLayout = computeDepthLayout(layout);
    depth.textContent = '';
    depthTiles = [];
    for (let i = 0; i < dLayout.nx * dLayout.ny; i++) {
      const t = makeDepthTile(dLayout);
      depth.appendChild(t);
      depthTiles.push(t);
    }
    render(true);
  }

  /* ───────── Motion ───────── */
  const pos = { x: 0, y: 0, tx: 0, ty: 0 };
  let raf = 0, lastRX = NaN, lastRY = NaN;

  function render(force) {
    const { TW, TH, nx, ny } = layout;
    const rx = Math.round(pos.x * 10) / 10, ry = Math.round(pos.y * 10) / 10;
    if (!force && rx === lastRX && ry === lastRY) return;
    lastRX = rx; lastRY = ry;
    const bx = mod(rx, TW) - TW, by = mod(ry, TH) - TH;
    let k = 0;
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        tiles[k++].style.transform = `translate3d(${(bx + i * TW).toFixed(1)}px,${(by + j * TH).toFixed(1)}px,0)`;
      }
    }
    if (!dLayout) return;
    const dx = mod(rx * DEPTH_SPEED, dLayout.TW) - dLayout.TW, dy = mod(ry * DEPTH_SPEED, dLayout.TH) - dLayout.TH;
    k = 0;
    for (let j = 0; j < dLayout.ny; j++) {
      for (let i = 0; i < dLayout.nx; i++) {
        depthTiles[k++].style.transform = `translate3d(${(dx + i * dLayout.TW).toFixed(1)}px,${(dy + j * dLayout.TH).toFixed(1)}px,0)`;
      }
    }
  }

  const mouse = { x: 0, y: 0, tx: 0, ty: 0, lx: NaN, ly: NaN };
  function onMouse(e) {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.ty = (e.clientY / window.innerHeight) * 2 - 1;
  }

  function loop() {
    if (!reduce) {
      mouse.x += (mouse.tx - mouse.x) * 0.06;
      mouse.y += (mouse.ty - mouse.y) * 0.06;
      const mx = Math.round(mouse.x * 1000) / 1000, my = Math.round(mouse.y * 1000) / 1000;
      if (mx !== mouse.lx || my !== mouse.ly) {
        mouse.lx = mx; mouse.ly = my;
        root.style.setProperty('--pg-mx', mx);
        root.style.setProperty('--pg-my', my);
      }
    }
    const ease = reduce ? 1 : 0.1;
    pos.x += (pos.tx - pos.x) * ease;
    pos.y += (pos.ty - pos.y) * ease;
    if (Math.abs(pos.tx - pos.x) < 0.05) pos.x = pos.tx;
    if (Math.abs(pos.ty - pos.y) < 0.05) pos.y = pos.ty;
    render(false);
    raf = requestAnimationFrame(loop);
  }

  function nudge(dx, dy) {
    pos.tx += dx; pos.ty += dy;
    if (!root.classList.contains('has-moved')) root.classList.add('has-moved');
  }

  /* ───────── Input ───────── */
  let drag = null, moved = false;

  function bindInput() {
    viewport.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || focused !== null) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, vx: 0, vy: 0, t: performance.now() };
      moved = false;
    });
    window.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      const now = performance.now(), dt = Math.max(1, now - drag.t);
      drag.vx = drag.vx * 0.6 + (dx / dt) * 0.4;
      drag.vy = drag.vy * 0.6 + (dy / dt) * 0.4;
      drag.x = e.clientX; drag.y = e.clientY; drag.t = now;
      if (!moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) {
        moved = true;
        viewport.classList.add('is-dragging');
      }
      if (moved) nudge(dx * 1.4, dy * 1.4);
    });
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      // Throw: keep travelling in the direction of the last movement.
      if (moved && !reduce && performance.now() - drag.t < 80) nudge(drag.vx * 320, drag.vy * 320);
      drag = null;
      viewport.classList.remove('is-dragging');
      // The click that follows this pointerup is dispatched first; clear the flag after it.
      setTimeout(() => { moved = false; }, 0);
    };
    window.addEventListener('pointerup', end);
    viewport.addEventListener('pointermove', onMouse);
    window.addEventListener('pointercancel', end);

    viewport.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (focused !== null) return;
      const k = e.deltaMode === 1 ? 32 : 1;
      nudge(-e.deltaX * k, -e.deltaY * k);
    }, { passive: false });
  }

  function onRootClick(e) {
    if (e.target.closest('[data-pg-close]')) return close();
    if (e.target.closest('[data-pg-unfocus]')) return unfocus();
    if (e.target.closest('[data-pg-prev]')) return step(-1);
    if (e.target.closest('[data-pg-next]')) return step(1);
    const item = e.target.closest('.pg-item');
    if (item && focused === null) {
      if (moved && e.detail !== 0) return;
      openFocus(item);
    }
  }

  function onKey(e) {
    if (!isOpen) return;
    if (e.key === 'Escape') { e.preventDefault(); return focused !== null ? unfocus() : close(); }
    if (e.key === 'Tab') return trapTab(e);
    const inField = e.target.closest && e.target.closest('a, button') && (e.key === 'Enter' || e.key === ' ');
    if (inField) return;
    const arrows = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
    if (!arrows[e.key]) return;
    e.preventDefault();
    if (focused !== null) {
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
      return;
    }
    nudge(arrows[e.key][0] * 260, arrows[e.key][1] * 260);
  }

  function trapTab(e) {
    const scope = focused !== null ? focusEl : root;
    const list = Array.from(scope.querySelectorAll('a[href], button:not([tabindex="-1"])')).filter((el) => el.offsetParent !== null || el === document.activeElement);
    if (!list.length) return;
    const first = list[0], last = list[list.length - 1];
    if (e.shiftKey && (document.activeElement === first || !scope.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && (document.activeElement === last || !scope.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
  }

  /* ───────── Focus view ───────── */
  let focused = null, sourceEl = null, focusToken = 0;

  function targetBox(idx) {
    const vw = window.innerWidth, vh = window.innerHeight;
    const ratio = ratioOf(ITEMS[idx]);
    const mobile = vw < 760;
    const gap = mobile ? 20 : 56;
    const padX = mobile ? 20 : Math.max(32, vw * 0.05);
    const padTop = mobile ? 76 : 90, padBot = mobile ? 20 : 60;
    const metaW = mobile ? vw - padX * 2 : 340;
    const metaH = mobile ? Math.min(330, vh * 0.46) : 0;
    const maxW = mobile ? vw - padX * 2 : vw - padX * 2 - gap - metaW;
    const maxH = mobile ? vh - padTop - padBot - metaH - gap : vh - padTop - padBot;
    let w = maxW, h = w / ratio;
    if (h > maxH) { h = maxH; w = h * ratio; }
    // Small source images (e.g. Behance covers) shouldn't be blown up far past their real size.
    const natW = Number(ITEMS[idx].width) || 0;
    if (natW && w > natW * 1.75) { w = natW * 1.75; h = w / ratio; }
    if (mobile) {
      const x = (vw - w) / 2, y = padTop + (maxH - h) / 2;
      return { x, y, w, h, meta: { left: padX, top: padTop + maxH + gap, width: metaW } };
    }
    const groupW = w + gap + metaW;
    const x = (vw - groupW) / 2, y = padTop + (maxH - h) / 2;
    return { x, y, w, h, meta: { left: x + w + gap, top: null, width: metaW, centerY: padTop + maxH / 2 } };
  }

  function placeMeta(box) {
    meta.style.left = box.meta.left + 'px';
    meta.style.width = box.meta.width + 'px';
    if (box.meta.top != null) { meta.style.top = box.meta.top + 'px'; meta.style.transformOrigin = ''; }
    else { meta.style.top = Math.max(90, box.meta.centerY - meta.offsetHeight / 2) + 'px'; }
  }

  function fillMeta(idx) {
    const it = ITEMS[idx];
    const src = it.source || '';
    const url = it.url || PROFILES[src] || '';
    const label = it.url ? `View on ${src || 'site'}` : src ? `View ${src} profile` : 'View project';
    const rows = [['Year', it.year], ['Type', it.type], ['Tools', it.tools], ['Source', src]].filter((r) => r[1]);
    meta.innerHTML = `
      <div class="pg-meta-top">
        <span class="pg-count">${pad2(idx + 1)} / ${pad2(ITEMS.length)}</span>
        <div class="pg-nav">
          <button type="button" class="btn btn-secondary pg-icon" data-pg-prev aria-label="Previous piece">${ICON.prev}</button>
          <button type="button" class="btn btn-secondary pg-icon" data-pg-next aria-label="Next piece">${ICON.next}</button>
        </div>
      </div>
      <h2>${esc(it.title || 'Untitled')}</h2>
      ${rows.length ? `<dl>${rows.map((r) => `<div><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join('')}</dl>` : ''}
      ${url ? `<div class="pg-actions"><a class="btn btn-primary pg-btn" data-hover="link" href="${esc(url)}" target="_blank" rel="noopener"><span data-shuffle="1">${esc(label)}</span>${ICON.out}</a></div>` : ''}`;
  }

  function setImgTransform(box, from) {
    const sx = from.width / box.w, sy = from.height / box.h;
    focusImgWrap.style.transform = `translate(${from.left}px,${from.top}px) scale(${sx},${sy})`;
  }

  function openFocus(item) {
    const idx = Number(item.dataset.idx);
    const token = ++focusToken;
    focused = idx;
    sourceEl = item;
    const box = targetBox(idx);
    const from = item.getBoundingClientRect();
    focusImg.src = ITEMS[idx].src;
    focusImg.alt = ITEMS[idx].title || '';
    Object.assign(focusImgWrap.style, { width: box.w + 'px', height: box.h + 'px', opacity: '1' });
    focusImgWrap.classList.remove('is-anim');
    setImgTransform(box, from);
    fillMeta(idx);
    meta.classList.remove('is-ready');
    focusEl.setAttribute('aria-hidden', 'false');
    focusEl.classList.add('is-on');
    root.classList.add('is-focused');
    placeMeta(box);
    item.classList.add('is-hidden');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (token !== focusToken) return;
      focusImgWrap.classList.add('is-anim');
      focusImgWrap.style.transform = `translate(${box.x}px,${box.y}px)`;
      meta.classList.add('is-ready');
      const first = meta.querySelector('a, button');
      if (first) first.focus({ preventScroll: true });
    }));
  }

  function unfocus() {
    if (focused === null) return;
    const token = ++focusToken;
    const box = targetBox(focused);
    meta.classList.remove('is-ready');
    focusEl.classList.remove('is-on');
    root.classList.remove('is-focused');
    focusEl.setAttribute('aria-hidden', 'true');
    const el = sourceEl;
    const r = el && el.isConnected ? el.getBoundingClientRect() : null;
    const visible = r && r.right > 0 && r.bottom > 0 && r.left < window.innerWidth && r.top < window.innerHeight;
    focusImgWrap.classList.add('is-anim');
    if (visible) setImgTransform(box, r);
    else focusImgWrap.style.opacity = '0';
    const done = () => {
      if (token !== focusToken) return;
      if (el) el.classList.remove('is-hidden');
      focusImgWrap.style.opacity = '0';
      if (el && el.tabIndex === 0) el.focus({ preventScroll: true });
      else root.querySelector('[data-pg-close]').focus({ preventScroll: true });
    };
    setTimeout(done, reduce ? 200 : 700);
    focused = null;
    sourceEl = null;
  }

  // Next/previous: pan the canvas so that piece sits behind the blur, then swap the focused image.
  function step(dir) {
    if (focused === null) return;
    const idx = mod(focused + dir, ITEMS.length);
    const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
    let best = null, bestD = Infinity;
    root.querySelectorAll(`.pg-item[data-idx="${idx}"]`).forEach((el) => {
      const r = el.getBoundingClientRect();
      const d = Math.hypot(r.left + r.width / 2 - cx, r.top + r.height / 2 - cy);
      if (d < bestD) { bestD = d; best = { el, r }; }
    });
    if (sourceEl) sourceEl.classList.remove('is-hidden');
    if (best) {
      nudge(cx - (best.r.left + best.r.width / 2), cy - (best.r.top + best.r.height / 2));
      best.el.classList.add('is-hidden');
      sourceEl = best.el;
    }
    focused = idx;
    const token = ++focusToken;
    const box = targetBox(idx);
    focusImgWrap.classList.add('is-anim');
    focusImgWrap.style.opacity = '0';
    meta.classList.remove('is-ready');
    setTimeout(() => {
      if (token !== focusToken) return;
      focusImgWrap.classList.remove('is-anim');
      focusImg.src = ITEMS[idx].src;
      focusImg.alt = ITEMS[idx].title || '';
      Object.assign(focusImgWrap.style, { width: box.w + 'px', height: box.h + 'px' });
      focusImgWrap.style.transform = `translate(${box.x}px,${box.y + 24}px)`;
      fillMeta(idx);
      placeMeta(box);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (token !== focusToken) return;
        focusImgWrap.classList.add('is-anim');
        focusImgWrap.style.opacity = '1';
        focusImgWrap.style.transform = `translate(${box.x}px,${box.y}px)`;
        meta.classList.add('is-ready');
        const btn = meta.querySelector(dir > 0 ? '[data-pg-next]' : '[data-pg-prev]');
        if (btn) btn.focus({ preventScroll: true });
      }));
    }, reduce ? 0 : 260);
  }

  /* ───────── Open / close ───────── */
  let isOpen = false, opener = null, prevOverflow = '';

  function open(e) {
    if (isOpen) return;
    if (!built) build();
    opener = (e && e.currentTarget) || document.activeElement;
    isOpen = true;
    rebuildTiles();
    // Start centred on the tile so the first pieces are in view.
    pos.x = pos.tx = Math.round((window.innerWidth - layout.TW) / 2);
    pos.y = pos.ty = Math.round((window.innerHeight - layout.TH) / 2);
    render(true);
    root.classList.remove('has-moved', 'is-focused');
    prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(() => root.classList.add('is-open'));
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
    document.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', onResize);
    setTimeout(() => root.querySelector('[data-pg-close]').focus({ preventScroll: true }), 50);
  }

  function close() {
    if (!isOpen) return;
    if (focused !== null) { focusEl.classList.remove('is-on'); focusImgWrap.style.opacity = '0'; focused = null; sourceEl = null; root.classList.remove('is-focused'); }
    isOpen = false;
    root.classList.remove('is-open');
    document.documentElement.style.overflow = prevOverflow;
    document.removeEventListener('keydown', onKey, true);
    window.removeEventListener('resize', onResize);
    setTimeout(() => { if (!isOpen) { cancelAnimationFrame(raf); world.textContent = ''; depth.textContent = ''; tiles = []; depthTiles = []; } }, 500);
    if (opener && opener.focus) opener.focus({ preventScroll: true });
  }

  let resizeT = 0;
  function onResize() {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => {
      if (!isOpen) return;
      if (focused !== null) unfocus();
      rebuildTiles();
    }, 150);
  }

  /* ───────── Wire-up ───────── */
  // Delegated, so it keeps working if the page re-renders the section.
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-pg-open]');
    if (!t) return;
    e.preventDefault();
    open({ currentTarget: t });
  });

  const start = () => {
    fillTeaser();
    // The page template can re-render its markup; refill the teaser if that happens.
    let queued = false;
    new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; fillTeaser(); });
    }).observe(document.body, { childList: true, subtree: true });
    if (location.hash === '#playground-open') open();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  window.Playground = { open, close };
})();
