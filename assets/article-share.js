// Utiliser les textes éditoriaux et le lien canonique, sans données du diagnostic.
(() => {
  const article = document.querySelector('article') || document.querySelector('main') || document.body;
  const url = document.querySelector('link[rel="canonical"]')?.href || location.origin + location.pathname;
  if (document.querySelector('.article-share')) return;
  const title = article.dataset.shareTitle || article.querySelector('h1')?.textContent.trim() || document.title;
  const intro = article.dataset.shareIntro || document.querySelector('meta[name="description"]')?.content.trim();
  const text = [title, intro].filter(Boolean).join('\n\n');
  const message = text + '\n\n👉 ' + url;

  // Réserver de la place pour le lien raccourci par X et les caractères larges.
  const short = [title, article.dataset.shareShort || intro].filter(Boolean).join('\n\n');
  const chars = Array.from(short);
  const xText = chars.length > 240 ? chars.slice(0, 239).join('').replace(/\s+\S*$/, '') + '…' : short;
  const bar = document.createElement('nav');
  bar.className = 'article-share';
  bar.setAttribute('aria-label', 'Partager cet article');
  const label = document.createElement('strong');
  label.textContent = 'Partager cet article';
  bar.append(label);

  for (const [name, endpoint, params] of [
    ['LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/', {url}],
    ['WhatsApp', 'https://wa.me/', {text: message}],
    ['Facebook', 'https://www.facebook.com/sharer/sharer.php', {u: url}],
    ['X', 'https://twitter.com/intent/tweet', {text: xText + '\n', url}]
  ]) {
    const link = document.createElement('a');
    link.href = endpoint + '?' + new URLSearchParams(params);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.title = name;
    // Logos locaux issus de Simple Icons 13.0.0.
    const icon = document.createElement('img');
    icon.src = '/assets/share/' + name.toLowerCase() + '.svg';
    icon.alt = name;
    icon.width = icon.height = 25;
    link.append(icon);
    link.setAttribute('aria-label', 'Partager sur ' + name + ' (nouvel onglet)');
    bar.append(link);
  }

  const copy = document.createElement('button');
  copy.type = 'button';
  copy.textContent = 'Copier le texte pour LinkedIn';
  const status = document.createElement('span');
  status.setAttribute('role', 'status');
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(message);
      status.textContent = 'Texte copié. Ouvrez LinkedIn et collez-le dans votre publication.';
    } catch {
      const field = document.createElement('textarea');
      field.readOnly = true;
      field.rows = 10;
      field.value = message;
      field.setAttribute('aria-label', 'Texte à copier manuellement');
      status.replaceChildren(field);
      field.select();
    }
  });
  bar.append(copy, status);
  const lead = article.querySelector('.lead');
  if (lead) lead.after(bar);
  else {
    const title = article.querySelector('h1');
    const intro = title?.nextElementSibling;
    if (intro?.matches('p')) {
      let last = intro;
      while (last.nextElementSibling?.matches('p')) last = last.nextElementSibling;
      last.after(bar);
    } else if (title) title.after(bar);
    else article.prepend(bar);
  }
})();
