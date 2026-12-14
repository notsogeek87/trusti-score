// Ne partager que l’URL éditoriale, sans paramètres ni réponses au diagnostic.
(() => {
  const article = document.querySelector('main article');
  const url = document.querySelector('link[rel="canonical"]')?.href;
  if (!article || !url) return;
  const title = article.querySelector('h1')?.textContent.trim() || document.title;
  const message = title + '\n' + url;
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
    ['X', 'https://twitter.com/intent/tweet', {text: title, url}]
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
  copy.textContent = 'Copier le titre et le lien';
  const status = document.createElement('span');
  status.setAttribute('role', 'status');
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(message);
      status.textContent = 'Titre et lien copiés';
    } catch {
      const field = document.createElement('textarea');
      field.readOnly = true;
      field.value = message;
      field.setAttribute('aria-label', 'Titre et lien à copier manuellement');
      status.replaceChildren(field);
      field.select();
    }
  });
  bar.append(copy, status);
  const lead = article.querySelector('.lead');
  if (lead) lead.after(bar);
  else article.append(bar);
})();
