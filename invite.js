(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const app = $('#app'), sc = $('#scroller'), secs = $$('.sec'), gate = $('#gate'), bgm = $('#bgm');
  const tap = $('#tap'), musicBtn = $('#music'), bars = $('#bars'), nextBtn = $('#next');
  const MINVIS = 760;                       // narrowest centre slice of the 1080px card that still holds all the text
  const VER = window.VER || {}, DWELL = VER.dwell || [12, 10, 15, 11, 7], FAM = VER.fam == null ? 3 : VER.fam;        // seconds each page stays up while the invitation plays by itself
  const WEDDING = new Date(VER.wedding || '2027-01-22T19:00:00+05:30').getTime();
  let W = 0, H = 0, idx = 0, auto = false, autoT0 = 0, opened = false, musicOn = true, scrolling = false;

  /* ---------- mandalas ---------- */
  function mandala(stroke, a = 1) {
    let s = '';
    for (let k = 0; k < 32; k++) s += `<path transform="rotate(${k * 11.25})" d="M0 -250 C14 -262 14 -290 0 -312 C-14 -290 -14 -262 0 -250Z" fill="none" stroke="${stroke}" stroke-width="2" opacity="${.55 * a}"/>`;
    for (let k = 0; k < 16; k++) s += `<path transform="rotate(${k * 22.5 + 11.25})" d="M0 -196 C26 -214 26 -240 0 -252 C-26 -240 -26 -214 0 -196Z" fill="none" stroke="${stroke}" stroke-width="1.5" opacity="${.7 * a}"/>`;
    s += `<circle r="336" fill="none" stroke="${stroke}" stroke-width="1.6" stroke-dasharray="2 9" opacity="${.6 * a}"/><circle r="352" fill="none" stroke="${stroke}" stroke-width="1" opacity="${.45 * a}"/>`;
    for (let k = 0; k < 48; k++) s += `<circle transform="rotate(${k * 7.5})" cy="-372" r="2.8" fill="${stroke}" opacity="${.6 * a}"/>`;
    return s;
  }
  $$('svg.dm').forEach(m => m.innerHTML = mandala('#e2c494'));
  const pages = secs.map(s => $('.page', s));
  {
    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:absolute;left:260px;top:441px;width:560px;height:560px';
    wrap.innerHTML = `<svg class="dm" viewBox="-400 -400 800 800" width="560" height="560" style="transform-origin:50% 50%">${mandala('#a8793a', .8)}</svg>`;
    $('img.mono', pages[DWELL.length - 1]).before(wrap);
  }

  /* ---------- choreography: every block of a page gets an entrance and its own delay ---------- */
  const counters = [];
  function tag(el, fx, d) {
    if (!el) return;
    if (fx === 'track') { const ls = getComputedStyle(el).letterSpacing; el.style.setProperty('--ls', ls === 'normal' ? '0px' : ls); }
    el.classList.add('anim', 'fx-' + fx); el.style.setProperty('--d', d.toFixed(2) + 's');
  }
  function letters(el, t, step) {
    const txt = el.textContent.trim(); el.textContent = ''; el.style.background = 'none'; el.setAttribute('aria-label', txt);
    [...txt].forEach((ch, i) => { const s = document.createElement('span'); s.className = 'nmL'; s.textContent = ch; s.setAttribute('aria-hidden', 'true'); el.appendChild(s); tag(s, 'letter', t + i * step); });
    return txt.length * step;
  }
  function words(el, t, step) {
    let i = 0;
    for (const n of [...el.childNodes]) {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(w => {
          if (!w.trim()) { frag.appendChild(document.createTextNode(w)); return; }
          const s = document.createElement('span'); s.className = 'wd'; s.textContent = w; frag.appendChild(s); tag(s, 'up', t + (i++) * step);
        });
        n.replaceWith(frag);
      } else if (n.tagName === 'SPAN') { n.style.display = 'inline-block'; tag(n, 'pop', t + (i - .5) * step); }
    }
    return i * step;
  }
  function choreograph(page, si) {
    let t = .25;
    for (const k of [...page.children]) {
      if (k.classList.contains('bg')) continue;
      const tn = k.tagName.toLowerCase(), src = k.getAttribute('src') || '', st = k.getAttribute('style') || '';
      if (tn === 'img') { if (src.includes('couple')) { tag(k, 'rise', t + .1); t += .4; } else { tag(k, 'focus', t); t += .5; } continue; }
      if (tn === 'svg') { tag(k, 'spin', t); t += .3; continue; }
      if (k.classList.contains('ev')) { tag(k, 'flip', t); tag($('.no', k), 'pop', t + .3); tag($('.w', k), 'up', t + .35); t += .55; continue; }
      if (!k.classList.contains('c')) { tag(k, k.querySelector('svg.dm') ? 'focus' : 'up', t); continue; }
      const d3 = $('.date3', k);
      if (d3) {
        const cols = [...d3.children];
        cols.forEach((c, j) => {
          if (c.classList.contains('sep')) tag(c, 'grow', t + .18);
          else tag(c, j === 0 ? 'left' : j === cols.length - 1 ? 'right' : 'pop', t + (j === 0 || j === cols.length - 1 ? 0 : .16));
          const big = $('.big', c); if (big && /^\d+$/.test(big.textContent.trim())) counters.push({ el: big, n: +big.textContent, si, at: t + .16 });
        });
        t += .6; continue;
      }
      if ($('.rsvp', k)) { tag(k, 'pop', t); t += .3; continue; }
      if ($('.ribbon', k)) { [...k.children].forEach(ch => tag(ch, ch.classList.contains('ribbon') ? 'draw' : 'up', t + (ch.classList.contains('ribbon') ? .16 : 0))); t += .45; continue; }
      const hash = $('.hashtag', k);
      if (hash) { t += letters(hash, t, .095) * .75; continue; }
      if (st.includes('left:250px')) { tag(k, 'up', t); continue; }
      if (st.includes('right:250px')) { tag(k, 'up', t + .15); t += .35; continue; }
      const kids = [...k.children];
      if (kids.some(c => c.classList.contains('nm') && c.childElementCount === 0)) {
        for (const ch of kids) {
          if (ch.classList.contains('nm') && ch.childElementCount === 0) t += Math.max(.3, letters(ch, t, .06) * .7);
          else if (!ch.className && ch.textContent === ch.textContent.toUpperCase()) { tag(ch, 'track', t); t += .3; }
          else { tag(ch, 'up', t); t += .3; }
        }
        continue;
      }
      const hosts = kids.find(c => c.classList.contains('hosts'));
      if (hosts) {
        for (const ch of kids) {
          if (ch === hosts && si === FAM) t += words(hosts, t, .13) * .8;
          else if (ch === hosts) { tag(ch, 'track', t); t += .32; }
          else { tag(ch, 'up', t); t += .3; }
        }
        continue;
      }
      if ($('svg[data-fl]', k) && k.textContent.trim().length < 40) { tag(k, 'draw', t); t += .3; continue; }
      tag(k, 'up', t); t += .32;
    }
  }
  pages.forEach((p, i) => p && choreograph(p, i));

  /* ---------- layout: the card keeps its proportions, the background art covers whatever is left ---------- */
  function layout() {
    H = window.innerHeight; W = Math.min(window.innerWidth, Math.round(H * .62));
    app.style.width = W + 'px'; app.style.height = H + 'px';
    app.style.setProperty('--u', Math.min(W / 100, H / 170) + 'px');
    const s = Math.min(H / 1620, W / MINVIS), bz = Math.max(H / 1620, W / 1080) / s;
    pages.forEach(p => { if (!p) return; p.style.transform = `translate(${(W - 1080 * s) / 2}px,${(H - 1620 * s) / 2}px) scale(${s})`; p.style.setProperty('--bz', bz.toFixed(4)); });
    // doors: artwork is 1220px tall (380..1600 of its box) plus room for the button underneath
    const ds = Math.min(W / 830, H / 1560), sw = W / ds, sh = H / ds, top = Math.max(110, (sh - 1440) / 2);
    const stage = $('#doorstage');
    stage.style.setProperty('--sw', sw + 'px'); stage.style.setProperty('--sh', sh + 'px'); stage.style.setProperty('--at', (top - 380) + 'px');
    stage.style.transform = `scale(${ds})`;
    tap.style.top = ((top + 1220 + 78) * ds) + 'px';
    sc.scrollTop = idx * H;
  }
  window.addEventListener('resize', layout); layout();

  /* ---------- story bars ---------- */
  secs.forEach((_, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', 'Go to page ' + (i + 1)); b.innerHTML = '<i></i>'; b.addEventListener('click', () => { stopAuto(); go(i); }); bars.appendChild(b); });
  const fills = $$('i', bars);
  function paintBars(p) { fills.forEach((f, i) => f.style.transform = `scaleX(${i < idx ? 1 : i === idx ? p : 0})`); }

  /* ---------- pages come alive when they are on screen ---------- */
  // Once a page has finished arriving, every animation on it is dropped and the text becomes ordinary static content.
  // Phones short of graphics memory can blank out elements that stay on their own animation layer.
  const settleT = secs.map(() => 0), ends = secs.map(s => 2.2 + Math.max(0, ...$$('.anim', s).map(e => parseFloat(e.style.getPropertyValue('--d')) || 0)));
  function unsettle(i) { clearTimeout(settleT[i]); settleT[i] = 0; secs[i].classList.remove('settled'); }
  function activate(i) {
    if (!secs[i].classList.contains('on')) { unsettle(i); settleT[i] = setTimeout(() => secs[i].classList.add('settled'), ends[i] * 1000); }
    secs[i].classList.add('on');
    counters.filter(c => c.si === i && !c.busy).forEach(c => {
      c.busy = true; c.el.textContent = Math.max(1, c.n - 14);
      setTimeout(() => { const t0 = performance.now(); (function roll(now) { const k = Math.min(1, (now - t0) / 900), e = 1 - Math.pow(1 - k, 3); c.el.textContent = Math.round(Math.max(1, c.n - 14) + (c.n - Math.max(1, c.n - 14)) * e); if (k < 1) requestAnimationFrame(roll); else c.busy = false; })(t0); }, c.at * 1000);
    });
  }
  const io = new IntersectionObserver(es => es.forEach(e => {
    const i = secs.indexOf(e.target);
    if (!opened) return;
    if (e.intersectionRatio >= .55) activate(i);
    else if (e.intersectionRatio === 0) { e.target.classList.remove('on'); unsettle(i); }
  }), { root: sc, threshold: [0, .55] });
  secs.forEach(s => io.observe(s));
  sc.addEventListener('scroll', () => {
    const i = Math.max(0, Math.min(secs.length - 1, Math.round(sc.scrollTop / H)));
    if (i !== idx) { idx = i; autoT0 = performance.now(); if (!auto) paintBars(1); }
    document.body.classList.toggle('last', idx === secs.length - 1);
  }, { passive: true });

  /* ---------- moving between pages ---------- */
  function go(i, ms = 1150) {
    i = Math.max(0, Math.min(secs.length - 1, i));
    const from = sc.scrollTop, to = i * H; if (Math.abs(to - from) < 2) return;
    scrolling = true; sc.style.scrollSnapType = 'none';
    const t0 = performance.now();
    (function step(now) {
      const k = Math.min(1, (now - t0) / ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      sc.scrollTop = from + (to - from) * e;
      if (k < 1 && scrolling) requestAnimationFrame(step); else { sc.style.scrollSnapType = ''; scrolling = false; }
    })(t0);
  }
  function stopAuto() { if (!auto) return; auto = false; paintBars(1); }
  function startAuto() { auto = true; autoT0 = performance.now(); }
  (function tick(now) {
    if (auto && opened && !document.hidden) {
      if (idx >= DWELL.length) { auto = false; paintBars(1); }
      else if (!scrolling) { const p = (now - autoT0) / (DWELL[idx] * 1000); paintBars(Math.min(1, p)); if (p >= 1) go(idx + 1); }
    }
    requestAnimationFrame(tick);
  })(performance.now());
  ['wheel', 'touchstart', 'pointerdown'].forEach(ev => sc.addEventListener(ev, () => { scrolling = false; stopAuto(); }, { passive: true }));
  nextBtn.addEventListener('click', () => { stopAuto(); go(idx + 1, 900); });
  document.addEventListener('keydown', e => {
    if (!opened || $('#vid').classList.contains('show')) return;
    if (['ArrowDown', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); stopAuto(); go(idx + 1, 900); }
    if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); stopAuto(); go(idx - 1, 900); }
  });

  /* ---------- music ---------- */
  let fadeRaf = 0;
  function fadeTo(v, ms, then) {
    cancelAnimationFrame(fadeRaf); const v0 = bgm.volume, t0 = performance.now();
    (function f(now) { const k = Math.min(1, (now - t0) / ms); bgm.volume = Math.max(0, Math.min(1, v0 + (v - v0) * k)); if (k < 1) fadeRaf = requestAnimationFrame(f); else then && then(); })(t0);
  }
  function playMusic() { if (!musicOn) return; const p = bgm.play(); if (p) p.then(() => fadeTo(.85, 1400)).catch(() => { musicOn = false; musicBtn.classList.add('off'); }); }
  function pauseMusic() { fadeTo(0, 350, () => bgm.pause()); }
  musicBtn.addEventListener('click', () => { musicOn = !musicOn; musicBtn.classList.toggle('off', !musicOn); musicOn ? playMusic() : pauseMusic(); });
  document.addEventListener('visibilitychange', () => { if (!opened) return; if (document.hidden) bgm.pause(); else if (musicOn && !$('#vid').classList.contains('show')) playMusic(); else autoT0 = performance.now(); });

  /* iPhones only play media from hosts that answer partial (byte-range) requests. If this host does not, the file is
     downloaded once and played from memory instead. */
  function ensurePlayable(el) {
    if (el._chk) return; el._chk = true; const url = el.getAttribute('src');
    fetch(url, { cache: 'no-store', headers: { Range: 'bytes=0-1' } }).then(r => { if (r.status !== 200) return; return r.blob().then(b => {
      if (b.size < 1000) return; const was = !el.paused, t = el.currentTime || 0, go = el === bgm && opened && musicOn;
      if (was && t > 0) return;                       // already playing: leave it alone
      el.src = URL.createObjectURL(b); el.load(); if (go || was) { const p = el.play(); if (p) p.then(() => { if (el === bgm) fadeTo(.85, 1400); }).catch(() => {}); } }); }).catch(() => {});
  }
  ensurePlayable(bgm);
  sc.addEventListener('scroll', () => { if (sc.scrollTop > H * 2.5) ensurePlayable($('#vid video')); }, { passive: true });

  /* ---------- the doors ---------- */
  function swing() {
    gate.classList.add('open'); document.body.classList.add('opened'); opened = true;
    setTimeout(() => activate(0), 700);
    setTimeout(() => { gate.style.display = 'none'; }, 2900);
    setTimeout(startAuto, 1200);
    petalsStart();
  }
  function open() {
    if (gate.dataset.busy) return; gate.dataset.busy = 1;
    bgm.volume = 0; playMusic();                    // must start inside the tap
    tap.textContent = 'OPENING';
    const first = $('img.bg', pages[0]); let done = false;
    const run = () => { if (done) return; done = true; swing(); };
    if (first.complete && first.naturalWidth) setTimeout(run, 250);
    else { first.addEventListener('load', run); first.addEventListener('error', run); setTimeout(run, 4000); }
  }
  gate.addEventListener('click', open);

  $('#replay').addEventListener('click', () => {
    auto = false; scrolling = false; opened = false;
    gate.style.display = ''; gate.style.transition = 'none'; $$('.door', gate).forEach(d => d.style.transition = 'none');
    gate.classList.remove('open'); tap.style.visibility = 'hidden'; void gate.offsetWidth;
    gate.style.transition = ''; $$('.door', gate).forEach(d => d.style.transition = '');
    secs.forEach((s, i) => { s.classList.remove('on'); unsettle(i); }); sc.style.scrollSnapType = 'none'; sc.scrollTop = 0; sc.style.scrollSnapType = ''; idx = 0; paintBars(0);
    if (musicOn) { bgm.currentTime = 0; playMusic(); }
    setTimeout(swing, 900);
  });

  /* ---------- last screen ---------- */
  const cd = { D: $('#cdD'), H: $('#cdH'), M: $('#cdM'), S: $('#cdS') };
  function countdown() {
    let s = Math.floor((WEDDING - Date.now()) / 1000);
    if (s <= 0) { $('#cd').style.display = 'none'; $('#end h2').textContent = 'With love, Aditya & Nikita'; return; }
    cd.D.textContent = Math.floor(s / 86400); s %= 86400;
    cd.H.textContent = String(Math.floor(s / 3600)).padStart(2, '0'); s %= 3600;
    cd.M.textContent = String(Math.floor(s / 60)).padStart(2, '0'); cd.S.textContent = String(s % 60).padStart(2, '0');
  }
  countdown(); setInterval(countdown, 1000);
  const vid = $('#vid'), video = $('video', vid);
  $('#watch').addEventListener('click', () => { stopAuto(); vid.classList.add('show'); bgm.pause(); video.play().catch(() => {}); });
  function closeVid() { video.pause(); vid.classList.remove('show'); if (musicOn) playMusic(); }
  $('#vidx').addEventListener('click', closeVid);
  vid.addEventListener('click', e => { if (e.target === vid) closeVid(); });

  /* ---------- a few drifting petals ---------- */
  const cv = $('#petals'), cx = cv.getContext('2d'); let petals = [], petalsOn = false;
  const COL = ['#b3262f', '#c8433f', '#e08a2c', '#d96a5c', '#f0b24a'];
  function petalsStart() {
    if (petalsOn || matchMedia('(prefers-reduced-motion:reduce)').matches) return; petalsOn = true;
    petals = Array.from({ length: 9 }, (_, i) => ({ x: Math.random(), y: -Math.random() * 1.2, r: 5 + Math.random() * 6, v: .035 + Math.random() * .03, sw: .02 + Math.random() * .03, ph: Math.random() * 6.3, rot: Math.random() * 6.3, vr: (Math.random() - .5) * 1.6, c: COL[i % COL.length] }));
    let last = performance.now();
    (function draw(now) {
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
      if (!document.hidden) for (const p of petals) {
        p.y += p.v * dt; p.ph += dt; p.rot += p.vr * dt; if (p.y > 1.08) { p.y = -.08; p.x = Math.random(); }
        const x = (p.x + Math.sin(p.ph * .8) * p.sw) * W, y = p.y * H, r = p.r * (W / 400);
        cx.save(); cx.translate(x, y); cx.rotate(p.rot); cx.scale(1, .62 + .3 * Math.sin(p.ph * 1.7)); cx.globalAlpha = .62; cx.fillStyle = p.c;
        cx.beginPath(); cx.moveTo(0, -r); cx.bezierCurveTo(r * .95, -r * .7, r * .8, r * .7, 0, r); cx.bezierCurveTo(-r * .8, r * .7, -r * .95, -r * .7, 0, -r); cx.fill(); cx.restore();
      }
      requestAnimationFrame(draw);
    })(last);
  }
})();
