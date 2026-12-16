document.documentElement.classList.add('js');
// Page loader: stays for at least 600 ms, leaves when the page has loaded (or after 4 s at most)
(function () {
  const L = document.getElementById('loader');
  if (!L) return;
  const t0 = performance.now();
  let gone = false;
  const hide = () => {
    if (gone) return; gone = true;
    setTimeout(() => { L.classList.add('done'); window.dispatchEvent(new Event('loader:hide')); setTimeout(() => L.remove(), 700); }, Math.max(0, 600 - (performance.now() - t0)));
  };
  if (document.readyState === 'complete') hide(); else addEventListener('load', hide);
  setTimeout(hide, 4000);
})();
(function () {
  const FR = document.documentElement.lang === 'fr';
  const T = FR
    ? { close: 'Fermer le menu', open: 'Ouvrir le menu', scan: 'Analyse IA', watched: 'Surveillée', unwatched: 'Non surveillée', toLight: 'Passer en mode clair', toDark: 'Passer en mode sombre', play: 'Relancer le diaporama', pause: 'Mettre le diaporama en pause' }
    : { close: 'Close menu', open: 'Open menu', scan: 'AI scanning', watched: 'Watched', unwatched: 'Unwatched', toLight: 'Switch to light mode', toDark: 'Switch to dark mode', play: 'Play slideshow', pause: 'Pause slideshow' };
  const hasIO = 'IntersectionObserver' in window;

  // Rules panels: start when seen, live slider readouts, schedule marker width
  const rules = document.getElementById('rules');
  if (rules) {
    rules.querySelectorAll('.sl').forEach((l) => {
      const inp = l.querySelector('input'), out = l.querySelector('output');
      const paint = () => { const v = (+inp.value).toFixed(2); out.textContent = FR ? v.replace('.', ',') : v; };
      inp.addEventListener('input', paint); paint();
    });
    const sched = rules.querySelector('.sched');
    const size = () => {
      if (!sched) return;
      const tr = sched.querySelector('.sched__track');
      if (tr) sched.style.setProperty('--w', tr.offsetWidth + 'px');
    };
    size(); addEventListener('resize', size); addEventListener('load', size);
    if (hasIO) new IntersectionObserver((es, o) => {
      if (es[0].isIntersecting) { size(); rules.classList.add('run'); o.disconnect(); }
    }, { threshold: 0.25 }).observe(rules);
    else rules.classList.add('run');
  }

  // Language menu
  const lm = document.querySelector('.langmenu');
  if (lm) {
    const lb = lm.querySelector('.lang'), ll = lm.querySelector('.langmenu__list');
    const setLang = (o) => { ll.hidden = !o; lb.setAttribute('aria-expanded', String(o)); };
    lb.addEventListener('click', (e) => { e.stopPropagation(); setLang(ll.hidden); });
    document.addEventListener('click', (e) => { if (!lm.contains(e.target)) setLang(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !ll.hidden) { setLang(false); lb.focus(); } });
    const items = [...ll.querySelectorAll('a')];
    lb.addEventListener('click', () => { if (!ll.hidden) setTimeout(() => (items.find((a) => a.getAttribute('aria-current')) || items[0]).focus(), 0); });
    ll.addEventListener('keydown', (e) => {
      const i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    });
    // Switching language keeps the visitor's place; choosing the current language just closes the list
    items.forEach((a) => a.addEventListener('click', (e) => {
      if (a.getAttribute('aria-current') === 'true') { e.preventDefault(); setLang(false); return; }
      let h = location.hash;
      const fam = document.querySelector('.filter[aria-pressed="true"]');
      if (fam && fam.dataset.f && fam.dataset.f !== 'all') h = '#' + fam.dataset.f;
      if (!h) {
        const mid = innerHeight * 0.4;
        const cur = [...document.querySelectorAll('main section[id]')].find((s) => { const r = s.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
        if (cur && cur.id !== 'top') h = '#' + cur.id;
      }
      if (h) a.href = a.getAttribute('href').split('#')[0] + h;
    }));
  }

  // Core viewer: cycles overview, fire, smoke; a click takes over
  const core = document.getElementById('core');
  if (core) {
    const view = core.querySelector('.core__view'), tabs = [...core.querySelectorAll('.dtab')];
    const order = ['all', 'fire', 'smoke'];
    let i = 0, timer = 0, user = false;
    const set = (s) => { view.dataset.state = s; tabs.forEach((t) => { const on = t.dataset.s === s; t.classList.toggle('on', on); t.setAttribute('aria-selected', String(on)); }); };
    const loop = () => { if (user) return; i = (i + 1) % order.length; set(order[i]); timer = setTimeout(loop, 4200); };
    tabs.forEach((t) => t.addEventListener('click', () => { user = true; clearTimeout(timer); set(view.dataset.state === t.dataset.s ? 'all' : t.dataset.s); }));
    if (hasIO) new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); timer = setTimeout(loop, 2200); } }, { threshold: 0.4 }).observe(core);
  }

  // FAQ: one answer open at a time
  document.querySelectorAll('#faqlist details').forEach((d, _, all) => {
    d.addEventListener('toggle', () => { if (d.open) all.forEach((o) => { if (o !== d) o.open = false; }); });
  });

  // Proof figures: count up in one staggered run
  const proof = document.getElementById('proof');
  if (proof && hasIO) {
    const figs = proof.querySelectorAll('.fig');
    const nums = proof.querySelectorAll('u[data-count]');
    nums.forEach((n) => { n.textContent = '0'; });
    const pio = new IntersectionObserver((es) => {
      if (!es[0].isIntersecting) return;
      pio.disconnect();
      figs.forEach((f) => f.classList.add('go'));
      nums.forEach((n, i) => {
        const to = +n.dataset.count, dur = 1400, delay = i * 120;
        const t0 = performance.now() + delay;
        (function tick(now) {
          const p = Math.max(0, Math.min((now - t0) / dur, 1));
          n.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(tick);
        })(performance.now());
      });
    }, { threshold: 0.4 });
    pio.observe(proof);
  }

  // Scroll reveals, once (IntersectionObserver, no scroll listener)
  const rev = document.querySelectorAll('[data-r]');
  if (hasIO) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
    rev.forEach((el) => io.observe(el));
  } else rev.forEach((el) => el.classList.add('in'));

  // Tagline reveal: scroll scrubbed. Words (and the 24 hour dial) light up one at a time as the section scrolls.
  const tag = document.querySelector('.tagline');
  const words = [...document.querySelectorAll('.tagline .w')];
  const ticks = [...document.querySelectorAll('.tagline .tick')];
  const lit = (p) => {
    const nw = Math.round(p * words.length), nt = Math.round(p * ticks.length);
    words.forEach((w, i) => w.classList.toggle('on', i < nw));
    ticks.forEach((t, i) => t.classList.toggle('on', i < nt));
  };
  if (tag) {
    lit(0);
    let queued = false;
    const apply = () => {
      queued = false;
      const r = tag.getBoundingClientRect();
      const raw = -r.top / Math.max(1, r.height - innerHeight);
      lit(Math.min(1, Math.max(0, (raw - 0.04) / 0.74)));
    };
    const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(apply); } };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    apply();
  } else lit(1);

  // How it works: run the sequence once when it scrolls into view, replay on demand
  const flow = document.getElementById('flow');
  if (flow) {
    const run = () => { flow.classList.remove('run'); void flow.offsetWidth; flow.classList.add('run'); };
    document.getElementById('replay').addEventListener('click', run);
    if (hasIO) {
      const fio = new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting) { fio.disconnect(); run(); }
      }), { threshold: 0.25 });
      fio.observe(flow);
    } else flow.classList.add('run');
  }

  // Use case catalog page: family filter, visual showcase, search, and deep links like use-cases.html#surete
  const grid = document.getElementById('ucgrid');
  if (grid) {
    const fbtns = [...document.querySelectorAll('.filter')];
    const cards = [...grid.querySelectorAll('.uc')];
    const search = document.getElementById('ucsearch');
    const empty = document.getElementById('ucEmpty');
    const gallery = document.getElementById('ucgallery');
    const spot = document.getElementById('ucspot');
    const gtiles = gallery ? [...gallery.querySelectorAll('.ucg')] : [];
    let fam = 'all';
    const syncVisual = () => {
      if (!gallery || !spot) return;
      if (fam === 'all') {
        gallery.hidden = false;
        spot.hidden = true;
        return;
      }
      const tile = gtiles.find((g) => g.dataset.f === fam);
      if (!tile) { gallery.hidden = false; spot.hidden = true; return; }
      const img = spot.querySelector('img');
      if (img && tile.dataset.img) { img.src = tile.dataset.img; img.alt = tile.dataset.alt || ''; }
      const title = spot.querySelector('.ucspot__title');
      if (title) title.textContent = tile.dataset.title || '';
      const desc = spot.querySelector('.ucspot__desc');
      if (desc) desc.textContent = tile.dataset.desc || '';
      const count = spot.querySelector('.ucspot__count');
      if (count) count.textContent = tile.dataset.count || '';
      const ico = spot.querySelector('.ucspot__pill i');
      if (ico && tile.dataset.ico) ico.className = 'ph ' + tile.dataset.ico;
      gallery.hidden = true;
      spot.hidden = false;
    };
    const apply = () => {
      const norm = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      const q = norm((search.value || '').trim());
      fbtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.f === fam)));
      let shown = 0;
      cards.forEach((c) => {
        const custom = c.dataset.cat === 'custom';
        const ok = custom ? !q : (fam === 'all' || c.dataset.cat === fam) && (!q || norm(c.textContent).includes(q));
        const was = !c.hidden;
        c.hidden = !ok;
        if (ok && !custom) shown++;
        if (ok && !was) { c.removeAttribute('data-r'); c.classList.remove('is-in'); void c.offsetWidth; c.classList.add('is-in'); }
      });
      empty.hidden = shown > 0;
      syncVisual();
    };
    const selectFam = (next) => {
      fam = next;
      history.replaceState(null, '', fam === 'all' ? location.pathname : '#' + fam);
      apply();
    };
    const fromHash = () => {
      const k = location.hash.slice(1);
      if (fbtns.some((b) => b.dataset.f === k)) { fam = k; apply(); }
    };
    fbtns.forEach((b) => b.addEventListener('click', () => selectFam(b.dataset.f)));
    gtiles.forEach((g) => g.addEventListener('click', () => selectFam(g.dataset.f)));
    search.addEventListener('input', apply);
    addEventListener('hashchange', fromHash);
    fromHash();
  }

  // Interactive sector showcase: click any sector chip or let it auto-cycle live site visuals
  const sectorBtns = [...document.querySelectorAll('.sectors .chip--btn[data-sector]')];
  const siteStage = document.getElementById('siteStage');
  if (sectorBtns.length && siteStage) {
    const imgs = [...siteStage.querySelectorAll('img[data-sector]')];
    const label = document.getElementById('siteSectorLabel');
    let sIdx = 0, sTimer = 0, userPicked = false;
    const showSector = (key) => {
      const i = sectorBtns.findIndex((b) => b.dataset.sector === key);
      if (i < 0) return;
      sIdx = i;
      sectorBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.sector === key)));
      imgs.forEach((im) => im.classList.toggle('is-active', im.dataset.sector === key));
      if (label) label.textContent = sectorBtns[i].dataset.label || sectorBtns[i].textContent.trim();
    };
    const nextSector = () => {
      if (userPicked) return;
      sIdx = (sIdx + 1) % sectorBtns.length;
      showSector(sectorBtns[sIdx].dataset.sector);
      sTimer = setTimeout(nextSector, 4500);
    };
    sectorBtns.forEach((b) => b.addEventListener('click', () => {
      userPicked = true; clearTimeout(sTimer); showSector(b.dataset.sector);
    }));
    if (hasIO) new IntersectionObserver((es) => {
      if (es[0].isIntersecting && !userPicked) { clearTimeout(sTimer); sTimer = setTimeout(nextSector, 4000); }
      else clearTimeout(sTimer);
    }, { threshold: 0.35 }).observe(siteStage);
  }

  // Mobile menu
  const nav = document.querySelector('.nav');
  const tgl = document.querySelector('.nav__toggle');
  const setOpen = (open) => {
    nav.classList.toggle('open', open);
    if (tgl) { tgl.setAttribute('aria-expanded', String(open)); tgl.setAttribute('aria-label', open ? T.close : T.open); }
    document.body.style.overflow = open ? 'hidden' : '';
  };
  if (tgl) tgl.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
  nav.querySelectorAll('.nav__links a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });

  // Current section indicated in the nav: every section maps to a link (data-nav), hero and contact clear it
  const links = [...document.querySelectorAll('.nav__links a[href^="#"]:not(.btn)')];
  const setCurrent = (key) => links.forEach((l) => {
    if (key && l.getAttribute('href') === '#' + key) l.setAttribute('aria-current', 'true');
    else l.removeAttribute('aria-current');
  });
  if (hasIO) {
    const spy = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) setCurrent(e.target.dataset.nav || '');
    }), { rootMargin: '-40% 0px -55% 0px' });
    document.querySelectorAll('main section').forEach((s) => spy.observe(s));
  }


  // Problem to solution: camera wall, watching by hand vs Smart Safe Vision
  const wall = document.getElementById('wall');
  if (wall) {
    const btns = [...document.querySelectorAll('.seg__btn')];
    const lists = [...document.querySelectorAll('.ps__list')];
    const tiles = [...wall.querySelectorAll('.tile')];
    let chosen = false;
    const labels = (mode) => tiles.forEach((t) => {
      const st = t.querySelector('.tile__st'), ic = st.querySelector('i'), tx = st.querySelector('b');
      if (mode === 'ai') { ic.className = 'ph ph-scan'; tx.textContent = T.scan; }
      else if (t.dataset.watched === '1') { ic.className = 'ph ph-eye'; tx.textContent = T.watched; }
      else { ic.className = 'ph ph-eye-slash'; tx.textContent = T.unwatched; }
    });
    const toast = document.getElementById('wallToast');
    toast.querySelector('.toast__x').addEventListener('click', () => toast.classList.add('is-closed'));
    const setMode = (mode) => {
      wall.dataset.mode = mode;
      toast.classList.remove('is-closed');
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
      lists.forEach((l) => { l.hidden = l.dataset.for !== mode; });
      labels(mode);
    };
    setMode('manual');
    btns.forEach((b) => b.addEventListener('click', () => { chosen = true; setMode(b.dataset.mode); }));
    if (hasIO) {
      const wio = new IntersectionObserver((es) => es.forEach((e) => {
        if (!e.isIntersecting) return;
        wio.disconnect();
        setTimeout(() => { if (!chosen) setMode('ai'); }, 2200);
      }), { threshold: 0.6 });
      wio.observe(wall);
    }
  }

  // Navbar: transparent at the top, solid bar once the page is scrolled
  const sentinel = document.getElementById('navsentinel');
  if (sentinel && hasIO) {
    new IntersectionObserver((es) => es.forEach((e) => nav.classList.toggle('scrolled', !e.isIntersecting))).observe(sentinel);
  } else nav.classList.add('scrolled');

  // Theme switch (dark default, remembered)
  const root = document.documentElement;
  const tbtn = document.querySelector('.theme-toggle');
  const paintTheme = () => {
    const light = root.getAttribute('data-theme') === 'light';
    tbtn.setAttribute('aria-label', light ? T.toDark : T.toLight);
  };
  paintTheme();
  tbtn.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    paintTheme();
  });


  // Hero carousel: fade, dots, arrows, swipe, autoplay with pause
  const car = document.getElementById('heroCarousel');
  if (car) {
    const slides = [...car.querySelectorAll('.slide')];
    const dots = [...car.querySelectorAll('.dots button')];
    const pauseBtn = car.querySelector('[data-pause]');
    let idx = 0, timer = null, userPaused = false, hoverPaused = false;
    const show = (n) => {
      idx = (n + slides.length) % slides.length;
      slides.forEach((s, i) => {
        const on = i === idx;
        s.classList.toggle('is-active', on);
        if (on) { s.removeAttribute('inert'); s.removeAttribute('aria-hidden'); }
        else { s.setAttribute('inert', ''); s.setAttribute('aria-hidden', 'true'); }
      });
      dots.forEach((d, i) => { if (i === idx) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
    };
    const stop = () => { clearInterval(timer); timer = null; };
    const play = () => { stop(); if (!userPaused && !hoverPaused && !document.hidden) timer = setInterval(() => show(idx + 1), 7000); };
    const paintPause = () => {
      pauseBtn.classList.toggle('is-paused', userPaused);
      pauseBtn.setAttribute('aria-label', userPaused ? T.play : T.pause);
    };
    paintPause();
    car.querySelector('[data-next]').addEventListener('click', () => { show(idx + 1); play(); });
    car.querySelector('[data-prev]').addEventListener('click', () => { show(idx - 1); play(); });
    dots.forEach((d, i) => d.addEventListener('click', () => { show(i); play(); }));
    pauseBtn.addEventListener('click', () => { userPaused = !userPaused; paintPause(); play(); });
    car.addEventListener('mouseenter', () => { hoverPaused = true; play(); });
    car.addEventListener('mouseleave', () => { hoverPaused = false; play(); });
    car.addEventListener('focusin', () => { hoverPaused = true; play(); });
    car.addEventListener('focusout', () => { hoverPaused = false; play(); });
    document.addEventListener('visibilitychange', play);
    let x0 = null;
    car.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
    car.addEventListener('pointerup', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) { show(idx + (dx < 0 ? 1 : -1)); play(); }
    });
    // Start the fade in and the autoplay once the page loader has gone, so slide 1 gets its full time
    const begin = () => { setTimeout(() => car.closest('.hero').classList.add('go'), 120); play(); };
    if (document.getElementById('loader')) addEventListener('loader:hide', begin, { once: true }); else begin();
  }
})();
