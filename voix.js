/* ---------------------------------------------------------------
   Voix off de la présentation Popzy
   ---------------------------------------------------------------
   Dépose tes enregistrements dans le dossier voix/ :
       voix/<page>-<numéro de diapo>.mp3
   Exemples :  voix/nom-1.mp3      -> 1re diapo de nom.html
               voix/parcours-4.mp3 -> 4e diapo de parcours.html
   (.m4a marche aussi)

   Ce que ça fait :
   - quand une diapo s'affiche, sa voix se lance
   - quand la voix se termine, la diapo suivante arrive toute seule
     (et la page suivante quand c'est la dernière diapo)
   - une diapo sans fichier audio reste en manuel, rien ne casse
   - les révélations (data-steps) se déclenchent pendant la voix,
     réparties automatiquement — ou aux secondes que tu fixes avec
     data-cues="6,14,22" sur la diapo

   Les deux boutons, en bas :
   - ⏸ / ▶  met la voix en pause et la reprend où elle en était
            (raccourci clavier : P). La pause tient d'une diapo à
            l'autre : on peut avancer à la main en commentant.
   - 🔊 / 🔇 coupe complètement la voix et l'enchaînement automatique.
--------------------------------------------------------------- */
(() => {
  const deck = window.deck;
  if (!deck) return;

  const base = deck.page.replace(/\.html$/, '');
  const EXT = ['mp3', 'm4a'];
  const KEY = 'popzy-voix';
  let auto = sessionStorage.getItem(KEY) !== 'off';
  let paused = sessionStorage.getItem(KEY + '-pause') === '1';
  let unlocked = sessionStorage.getItem(KEY + '-ok') === '1';
  let audio = null, cues = [], armed = false;

  /* ---------- interface ---------- */
  const bar = document.querySelector('.dbar');
  if (bar) bar.insertAdjacentHTML('afterbegin',
    '<button type="button" id="vPlay" aria-label="Mettre la voix en pause"></button>' +
    '<button type="button" id="vTog" aria-label="Couper la voix off"></button>');
  document.body.insertAdjacentHTML('beforeend',
    '<div class="vprog" id="vProg"><i></i></div>' +
    '<button type="button" class="vstart" id="vStart" hidden>▶ Lancer la présentation</button>');

  const $ = id => document.getElementById(id);
  const vPlay = $('vPlay'), vTog = $('vTog'), prog = $('vProg'), start = $('vStart');
  const has = () => !!(audio && audio.src);

  function paint() {
    if (vTog) {
      vTog.textContent = auto ? '🔊' : '🔇';
      vTog.setAttribute('aria-pressed', auto);
      vTog.title = auto ? 'Couper la voix et l\u2019enchaînement automatique' : 'Remettre la voix off';
    }
    if (vPlay) {
      vPlay.textContent = paused ? '▶' : '⏸';
      vPlay.disabled = !auto;
      vPlay.title = paused ? 'Reprendre la voix (P)' : 'Mettre la voix en pause (P)';
      vPlay.setAttribute('aria-label', vPlay.title);
    }
    prog.classList.toggle('hold', paused);
    prog.classList.toggle('go', has());
  }

  /* ---------- lecture ---------- */
  function stop() {
    if (audio) { audio.pause(); audio.removeAttribute('src'); audio.load(); audio = null; }
    prog.firstElementChild.style.width = '0%';
    paint();
  }

  function play(n) {
    stop();
    if (!auto) return;

    const slide = deck.slides[n];
    if (!slide) return;

    let ext = 0;
    const a = new Audio();
    a.preload = 'auto';

    const tryNext = () => {
      if (ext >= EXT.length) { a.onerror = null; audio = null; paint(); return; }
      a.src = 'voix/' + base + '-' + (n + 1) + '.' + EXT[ext++];
    };
    a.onerror = tryNext;

    a.onloadedmetadata = () => {
      const steps = +slide.dataset.steps || 0;
      cues = slide.dataset.cues
        ? slide.dataset.cues.split(',').map(Number)
        : Array.from({ length: steps }, (_, k) => a.duration * (k + 1) / (steps + 1));
      if (steps) deck.setAt(slide, 0);
      paint();
    };

    a.ontimeupdate = () => {
      prog.firstElementChild.style.width = (a.currentTime / a.duration * 100 || 0) + '%';
      const done = cues.filter(t => a.currentTime >= t).length;
      if (+slide.dataset.steps && done !== (+slide.dataset.at || 0)) deck.setAt(slide, done);
    };

    a.onplaying = () => {
      start.hidden = true;
      /* diapo « À découvrir » : la voix la commente, on leve donc le voile
         des que la voix part. Sans voix, le voile reste et attend le clic. */
      slide.classList.add('open');
      paint();
    };
    a.onpause = paint;

    /* le fichier est prêt : on lance. Passe aussi par ici quand la 1re extension
       essayée n'existait pas et que c'est la 2e qui a répondu. */
    a.oncanplay = () => {
      if (!auto || paused || !a.paused) return;
      a.play().then(() => {
        unlocked = true;
        sessionStorage.setItem(KEY + '-ok', '1');
      }).catch(() => { if (!unlocked) start.hidden = false; });
    };

    a.onended = () => {
      prog.classList.remove('go');
      if (auto && !paused) deck.nextSlide();
    };

    audio = a;
    tryNext();   /* la lecture part de oncanplay, une fois le bon fichier trouve */
    paint();
  }

  const current = () => play(deck.i);

  function setPaused(v) {
    paused = v;
    sessionStorage.setItem(KEY + '-pause', v ? '1' : '0');
    if (!auto) { paint(); return; }
    if (v) audio && audio.pause();
    else has() ? audio.play().catch(() => {}) : current();
    paint();
  }

  /* ---------- branchements ---------- */
  document.addEventListener('deck:slide', e => play(e.detail.i));

  /* diapo « À découvrir » : le voile se leve tout seul quand la voix part.
     Si la voix est coupee ou en pause, le clic sur le voile la lance. */
  document.addEventListener('click', e => {
    if (e.target.closest('.later-veil')) setTimeout(() => play(deck.i), 0);
  });

  if (vPlay) vPlay.onclick = () => setPaused(!paused);

  if (vTog) vTog.onclick = () => {
    auto = !auto;
    sessionStorage.setItem(KEY, auto ? 'on' : 'off');
    if (auto) { paused = false; sessionStorage.setItem(KEY + '-pause', '0'); current(); }
    else stop();
    paint();
  };

  start.onclick = () => { start.hidden = true; setPaused(false); };

  document.addEventListener('keydown', e => {
    if (e.target.closest('input,textarea') || !['p', 'P'].includes(e.key)) return;
    e.preventDefault();
    setPaused(!paused);
  });

  /* premier geste de l'utilisateur : on débloque le son */
  const unlock = () => {
    if (armed) return;
    armed = true;
    unlocked = true;
    sessionStorage.setItem(KEY + '-ok', '1');
    if (auto && !paused && !has()) current();
  };
  addEventListener('pointerdown', unlock, { once: true });
  addEventListener('keydown', unlock, { once: true });

  /* le bouton « Lancer » n'apparait que si une vraie lecture a ete refusee
     par le navigateur (voir le .catch), jamais sur une diapo sans voix. */
  paint();
  if (auto) current();
})();
