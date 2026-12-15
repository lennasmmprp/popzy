/* Menu des pages + navigation des diapos. Pour ajouter une page : une ligne dans PAGES. */
(() => {
  const PAGES = [
    ['nom.html', 'Nommer la marque'],
    ['prisme.html', 'Présentation de la marque'],
    ['benefice.html', 'Bénéfice produit'],
    ['cross-canal.html', 'Stratégie cross-canal'],
    ['parcours.html', 'Parcours client'],
    ['social-media.html', 'Stratégie social media'],
  ];
  const here = location.pathname.split('/').pop() || 'index.html';
  const at = PAGES.findIndex(p => p[0] === here);

  /* ---------- menu ---------- */
  const nav = document.createElement('nav');
  nav.className = 'pmenu';
  nav.setAttribute('aria-label', 'Pages de la présentation');
  nav.innerHTML = '<a class="home" href="index.html" aria-label="Retour au site Popzy">popzy</a><ol>' +
    PAGES.map(([href, label], i) => `<li><a href="${href}"${i === at ? ' aria-current="page"' : ''}><b>${i + 1}</b><span>${label}</span></a></li>`).join('') + '</ol>';
  document.body.prepend(nav);
  nav.querySelector('[aria-current]')?.scrollIntoView({ inline: 'center', block: 'nearest' });

  /* ---------- diapos ---------- */
  const slides = [...document.querySelectorAll('.slide')];
  if (!slides.length) return; // le prisme garde sa propre navigation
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
  function show(n) {
    i = Math.max(0, Math.min(slides.length - 1, n));
    slides.forEach((s, k) => s.classList.toggle('on', k === i));
    slides[i].scrollTop = 0;
    $('dCount').textContent = `${i + 1} / ${slides.length}`;
    $('dPrev').disabled = i === 0;
    $('dNext').disabled = i === slides.length - 1 && !next;
    $('dProg').style.width = `${(i + 1) / slides.length * 100}%`;
    history.replaceState(null, '', '#' + (i + 1));
  }
  const forward = () => (i === slides.length - 1 && next) ? location.href = next[0] : show(i + 1);
  const back = () => (i === 0 && at > 0) ? location.href = PAGES[at - 1][0] + '#99' : show(i - 1);
  const fullscreen = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();

  $('dNext').onclick = forward;
  $('dPrev').onclick = back;
  $('dFs').onclick = fullscreen;
  document.addEventListener('keydown', e => {
    if (e.target.closest('input,textarea')) return;
    if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(e.key)) { e.preventDefault(); forward(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); back(); }
    else if (e.key === 'f' || e.key === 'F') fullscreen();
    else if (e.key === 'Home') show(0);
    else if (e.key === 'End') show(slides.length - 1);
  });
  // clic n'importe où sur la diapo = suivante (pratique avec une télécommande ou un pavé tactile)
  document.addEventListener('click', e => { if (!e.target.closest('a,button,.pmenu,.dbar')) forward(); });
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
