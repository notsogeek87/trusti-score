// Aucun champ du questionnaire, résultat ou texte copié dans les événements.
(() => {
  const track = (name, data) => window.umami?.track(name, data);
  const networks = new Map([
    ['www.linkedin.com', 'LinkedIn'],
    ['wa.me', 'WhatsApp'],
    ['www.facebook.com', 'Facebook'],
    ['twitter.com', 'X'],
    ['x.com', 'X']
  ]);

  document.addEventListener('click', event => {
    const target = event.target.closest('a, button');
    if (!target) return;
    if (target.matches('.article-share button')) return track('article-copy-click');
    if (target.id === 'print') return track('article-print-click');
    if (!target.matches('a[href]')) return;

    const network = networks.get(target.hostname);
    if (network && target.closest('.article-share')) {
      track('article-share-click', { network });
    } else if (target.dataset.app || target.origin === 'https://app.trusti-score.eu') {
      const id = target.dataset.app || new URL(target.href).searchParams.get('app');
      if (id && /^[a-z0-9_-]{1,64}$/i.test(id)) track('article-app-profile', { app: id });
      else track('article-app-open');
    }
  }, true);

  const article = document.querySelector('main article');
  if (!article || location.pathname.split('/').filter(Boolean).length < 2 ||
      location.pathname.endsWith('/index.html')) return;

  // Le formulaire a passé la validation native et le bilan a été affiché.
  article.querySelector('#quiz form')?.addEventListener('submit', () => {
    if (article.querySelector('#report:not([hidden])')) track('article-diagnostic-complete');
  });

  // Profondeur maximale affichée, une seule fois par seuil et par chargement.
  let next = 25;
  function measure() {
    if (document.visibilityState !== 'visible') return;
    const { top, height } = article.getBoundingClientRect();
    if (!height) return;
    const depth = 100 * (window.innerHeight - top + 1) / height;
    while (next <= 100 && depth >= next) {
      track('article-scroll-' + next);
      next += 25;
    }
    if (next > 100) window.removeEventListener('scroll', measure);
  }
  window.addEventListener('scroll', measure, { passive: true });
})();
