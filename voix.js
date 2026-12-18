/* ---------------------------------------------------------------
   Voix off de la présentation Popzy
   ---------------------------------------------------------------
   Dépose tes enregistrements dans le dossier voix/ :
       voix/<page>-<numéro de diapo>.mp3
   Exemples :  voix/nom-1.mp3      -> 1re diapo de nom.html
               voix/parcours-4.mp3 -> 4e diapo de parcours.html
   (.m4a, .ogg et .wav marchent aussi)

   Ce que ça fait :
   - quand une diapo s'affiche, sa voix se lance
   - quand la voix se termine, la diapo suivante arrive toute seule
     (et la page suivante quand c'est la dernière diapo)
   - une diapo sans fichier audio reste en manuel, rien ne casse
   - les révélations (data-steps) se déclenchent pendant la voix,
     réparties automatiquement — ou aux secondes que tu fixes avec
     data-cues="6,14,22" sur la diapo
   - bouton 🔊 dans la barre du bas pour couper l'automatique
--------------------------------------------------------------- */
(() => {
  const deck = window.deck;
  if (!deck) return;

  const base = deck.page.replace(/\.html$/, '');
  const EXT = ['mp3', 'm4a'];
  const KEY = 'popzy-voix';
  let auto = sessionStorage.getItem(KEY) !== 'off';
  let unlocked = sessionStorage.getItem(KEY + '-ok') === '1';
  let audio = null, cues = [], armed = false;

  /* ---------- interface ---------- */
  const bar = document.querySelector('.dbar');
  if (bar) bar.insertAdjacentHTML('afterbegin',
    '<button type="button" id="vTog" aria-label="Voix off et enchaînement automatique"></button>');
  document.body.insertAdjacentHTML('beforeend',
    '<div class="vprog" id="vProg"><i></i></div>' +
    '<button type="button" class="vstart" id="vStart" hidden>▶ Lancer la présentation</button>');

  const $ = id => document.getElementById(id);
  const tog = $('vTog'), prog = $('vProg'), start = $('vStart');

  const paint = () => {
    if (!tog) return;
    tog.textContent = auto ? '🔊' : '🔇';
    tog.setAttribute('aria-pressed', auto);
    tog.title = auto ? 'Voix off active — enchaînement automatique' : 'Voix off coupée — navigation manuelle';
    document.body.classList.toggle('voix-on', auto);
  };

  /* ---------- lecture ---------- */
  const stop = () => {
    if (!audio) return;
    audio.pause();
    audio.src = '';
    audio = null;
    prog.firstElementChild.style.width = '0%';
    prog.classList.remove('go');
  };

  function play(n) {
    stop();
    if (!auto) return;

    const slide = deck.slides[n];
    if (!slide || slide.matches('.later:not(.open)')) return;

    let ext = 0;
    const a = new Audio();
    a.preload = 'auto';

    const tryNext = () => {
      if (ext >= EXT.length) { a.onerror = null; return; }   // pas de voix pour cette diapo
      a.src = 'voix/' + base + '-' + (n + 1) + '.' + EXT[ext++];
    };
    a.onerror = tryNext;

    a.onloadedmetadata = () => {
      const steps = +slide.dataset.steps || 0;
      const d = a.duration;
      cues = slide.dataset.cues
        ? slide.dataset.cues.split(',').map(Number)
        : Array.from({ length: steps }, (_, k) => d * (k + 1) / (steps + 1));
      if (steps) deck.setAt(slide, 0);
    };

    a.ontimeupdate = () => {
      prog.firstElementChild.style.width = (a.currentTime / a.duration * 100 || 0) + '%';
      const done = cues.filter(t => a.currentTime >= t).length;
      if (+slide.dataset.steps && done !== (+slide.dataset.at || 0)) deck.setAt(slide, done);
    };

    a.onplaying = () => { prog.classList.add('go'); start.hidden = true; };

    a.onended = () => {
      prog.classList.remove('go');
      if (auto) deck.nextSlide();
    };

    audio = a;
    tryNext();
    a.play().then(() => {
      unlocked = true;
      sessionStorage.setItem(KEY + '-ok', '1');
    }).catch(() => {
      /* le navigateur exige un clic avant de jouer du son : on affiche le bouton */
      if (!unlocked) start.hidden = false;
    });
  }

  const current = () => play(deck.i);

  /* ---------- branchements ---------- */
  document.addEventListener('deck:slide', e => play(e.detail.i));

  if (tog) tog.onclick = () => {
    auto = !auto;
    sessionStorage.setItem(KEY, auto ? 'on' : 'off');
    paint();
    auto ? current() : stop();
  };

  start.onclick = () => { start.hidden = true; current(); };

  /* premier geste de l'utilisateur : on débloque le son */
  const unlock = () => {
    if (armed) return;
    armed = true;
    unlocked = true;
    sessionStorage.setItem(KEY + '-ok', '1');
    if (auto && !audio) current();
  };
  addEventListener('pointerdown', unlock, { once: true });
  addEventListener('keydown', unlock, { once: true });

  paint();
  if (auto) unlocked ? current() : (start.hidden = false, current());
})();
