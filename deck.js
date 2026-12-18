/* Menu des pages + navigation des diapos. Pour ajouter une page : une ligne dans PAGES.
   Une 3e valeur true = la page suit la précédente dans la même étape (pas d'entrée à elle dans le menu). */
(() => {
  const PAGES = [
    ['nom.html', 'Présentation de la marque'],
    ['benefice.html', 'Bénéfice produit'],
    ['cross-canal.html', 'Stratégie cross-canal'],
    ['cross-canal-relais.html', 'Les canaux se parlent', true],
    ['parcours.html', 'Parcours client'],
    ['social-media.html', 'Stratégie social media'],
    ['merci.html', 'Merci'],
  ];
  const here = location.pathname.split('/').pop() || 'index.html';
  const at = PAGES.findIndex(p => p[0] === here);
  const steps = PAGES.filter(p => !p[2]);
  const step = steps.indexOf(PAGES.slice(0, at + 1).filter(p => !p[2]).pop());

  /* ---------- menu ---------- */
  const nav = document.createElement('nav');
  nav.className = 'pmenu';
  nav.setAttribute('aria-label', 'Pages de la présentation');
  nav.innerHTML = '<a class="home" href="index.html" aria-label="Retour au site Popzy">popzy</a><ol>' +
    steps.map(([href, label], i) => `<li><a href="${href}"${i === step ? ' aria-current="page"' : ''}><b>${i + 1}</b><span>${label}</span></a></li>`).join('') + '</ol>';
  document.body.prepend(nav);
  nav.querySelector('[aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' });

  /* ---------- diapos ---------- */
  const slides = [...document.querySelectorAll('.slide')];
  if (!slides.length) return;
  document.body.classList.add('deck');

  const next = PAGES[at + 1];
  if (next) slides[slides.length - 1].insertAdjacentHTML('beforeend', `<a class="next-page" href="${next[0]}">Suite : ${next[1]} →</a>`);

  document.body.insertAdjacentHTML('beforeend',
    `<div class="progress" id="dProg"></div>
     <div class="dbar" role="group" aria-label="Navigation des diapos">
       <button type="button" id="dPrev" aria-label="Diapo précédente">←</button>
       <span class="count" id="dCount" aria-live="polite"></span>
       <button type="button" id="dNext" aria-label="Diapo suivante">→</button>
       <button type="button" id="dFs" aria-label="Plein écran">⛶</button>
     </div>`);
  const $ = id => document.getElementById(id);

  let i = Math.min(slides.length, Math.max(1, parseInt(location.hash.slice(1)) || 1)) - 1;
  /* changement de diapo : la nouvelle s'ouvre comme une bulle depuis le point d'où on vient (clic, flèche droite ou gauche) */
  /* diapo à étapes (data-steps="N") : → révèle l'étape suivante avant de changer de diapo ; les éléments [data-step=k] reçoivent .act (étape en cours) ou .done */
  function setAt(s, k) {
    s.dataset.at = k;
    s.querySelectorAll('[data-step]').forEach(e => { e.classList.toggle('act', +e.dataset.step === k); e.classList.toggle('done', +e.dataset.step < k); });
  }
  function show(n, from) {
    const old = slides[i], prev = i;
    i = Math.max(0, Math.min(slides.length - 1, n));
    const cur = slides[i];
    if (cur.dataset.steps && cur !== old) setAt(cur, i < prev ? +cur.dataset.steps : 0);
    slides.forEach((s, k) => s.classList.toggle('on', k === i));
    if (from && old !== cur) {
      old.classList.add('leaving');
      clearTimeout(old.t); old.t = setTimeout(() => old.classList.remove('leaving'), 800);
      cur.style.setProperty('--ox', from[0]); cur.style.setProperty('--oy', from[1]);
      cur.classList.remove('wipe'); void cur.offsetWidth; cur.classList.add('wipe');
    }
    slides[i].scrollTop = 0;
    $('dCount').textContent = `${i + 1} / ${slides.length}`;
    $('dPrev').disabled = i === 0;
    $('dNext').disabled = i === slides.length - 1 && !next;
    $('dProg').style.width = `${(i + 1) / slides.length * 100}%`;
    history.replaceState(null, '', '#' + (i + 1));
    document.dispatchEvent(new CustomEvent('deck:slide', { detail: { i } }));
  }
  const stepAt = () => +slides[i].dataset.at || 0;
  const veiled = () => slides[i].matches('.later:not(.open)');
  const forward = (from = ['92%', '88%']) => !veiled() && stepAt() < (+slides[i].dataset.steps || 0) ? setAt(slides[i], stepAt() + 1) : (i === slides.length - 1 && next) ? location.href = next[0] : show(i + 1, from);
  const back = () => !veiled() && stepAt() > 0 ? setAt(slides[i], stepAt() - 1) : (i === 0 && at > 0) ? location.href = PAGES[at - 1][0] + '#99' : show(i - 1, ['8%', '88%']);
  const fullscreen = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();

  $('dNext').onclick = () => forward();
  $('dPrev').onclick = () => back();
  $('dFs').onclick = fullscreen;
  document.addEventListener('keydown', e => {
    if (e.target.closest('input,textarea') || document.querySelector('dialog[open]')) return;
    if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(e.key)) { e.preventDefault(); forward(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); back(); }
    else if (e.key === 'f' || e.key === 'F') fullscreen();
    else if (e.key === 'Home') show(0);
    else if (e.key === 'End') show(slides.length - 1);
  });
  // clic n'importe où sur la diapo = suivante (pratique avec une télécommande ou un pavé tactile)
  document.addEventListener('click', e => { if (e.target.closest('a,button,dialog,.pmenu,.dbar')) return;
    const r = slides[i].getBoundingClientRect();
    forward([e.clientX - r.left + 'px', e.clientY - r.top + 'px']);
  });
  /* sceau qui tourne sur les couvertures */
  document.querySelectorAll('.slide.cover').forEach(s => s.insertAdjacentHTML('beforeend',
    `<svg class="seal" viewBox="0 0 200 200" aria-hidden="true"><defs><path id="sealPath" d="M100,100 m-76,0 a76,76 0 1,1 152,0 a76,76 0 1,1 -152,0"/></defs>
      <circle cx="100" cy="100" r="46"/><text><textPath href="#sealPath" textLength="474">T'ES IN ? T'ES POPZY ! ✺ T'ES IN ? T'ES POPZY ! ✺</textPath></text></svg>`));
  /* diapo « à découvrir » (class="slide later") : cachée sous un voile, un clic l'ouvre ; titre du voile = data-later, sinon le kicker */
  document.querySelectorAll('.slide.later').forEach(s => {
    s.insertAdjacentHTML('beforeend', `<button type="button" class="later-veil"><span class="tag">À découvrir</span><b>${s.dataset.later || s.querySelector('.kicker')?.textContent || ''}</b><span class="cta">Clique pour lire 👀</span></button>`);
    s.querySelector('.later-veil').onclick = () => s.classList.add('open');
  });
  // un lien vers #n dans une diapo (ex. les facettes du prisme) y amène directement
  addEventListener('hashchange', () => show((parseInt(location.hash.slice(1)) || 1) - 1, ['50%', '50%']));
  /* API utilisée par voix.js (voix off + enchaînement automatique) */
  window.deck = { page: here, slides, setAt, show, forward, back,
    get i() { return i; },
    nextSlide() { if (i < slides.length - 1) show(i + 1, ['92%', '88%']); else if (next) location.href = next[0]; } };

  if (slides[i].dataset.steps) setAt(slides[i], 0);
  show(i);
})();

/* inclinaison 3D qui suit la souris sur les éléments [data-tilt] */
document.querySelectorAll('[data-tilt]').forEach(el => {
  el.addEventListener('pointermove', e => {
    const r = el.getBoundingClientRect();
    el.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 30 + 'deg');
    el.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 20 + 'deg');
  });
  el.addEventListener('pointerleave', () => { el.style.removeProperty('--ry'); el.style.removeProperty('--rx'); });
});
