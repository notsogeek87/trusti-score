
// Les liens et notes datées restent lisibles sans JavaScript ou en cas de panne.
async function refreshGrades() {
  const catalogue = document.querySelector('.apps');
  const source = document.querySelector('#source');
  const links = [...catalogue.querySelectorAll('a')];
  const groups = [...catalogue.querySelectorAll('h3')].map(title => ({
    title, tip: title.nextElementSibling, entries: []
  }));
  const id = link => new URL(link.href).searchParams.get('app');
  try {
    const response = await fetch('/articles/notes.json', {
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) throw new Error();
    const {apps, source: kind} = await response.json();
    if (kind === 'snapshot') {
      source.textContent += ' · Dernières notes vérifiées, actualisation momentanément indisponible';
      return;
    }
    const grades = new Map(apps.map(app => [String(app.id), app]));
    for (const link of links) {
      const entry = grades.get(id(link));
      const grade = entry?.grade;
      const group = grade === 'A' ? 0 : grade === 'B' ? 1 : 2;
      groups[group].entries.push({link, grade: /^[A-E]$/.test(grade) ? grade : null, provisional: entry?.provisional});
    }
    const missing = [];
    const result = document.createDocumentFragment();
    for (const {title, tip, entries} of groups) {
      const ranked = entries.filter(entry => entry.grade);
      if (ranked.length) result.append(title, tip);
      for (const {link, grade, provisional} of entries) {
        const badge = link.querySelector('.grade');
        badge.dataset.grade = grade || '';
        badge.textContent = grade || '–';
        const status = link.querySelector('.grade-status');
        if (status) {
          status.textContent = grade && provisional === true ? 'Note provisoire' : grade && provisional !== false ? 'Statut non confirmé' : '';
          status.hidden = !status.textContent;
        }
        if (!grade) missing.push(link);
      }
      ranked.sort((a,b) => a.grade.localeCompare(b.grade) ||
        a.link.querySelector('.app-name').textContent.localeCompare(b.link.querySelector('.app-name').textContent, 'fr'));
      for (const {link} of ranked) result.append(link);
    }
    if (missing.length) {
      const title = document.createElement('h3');
      title.textContent = 'Note indisponible';
      result.append(title, ...missing);
    }
    catalogue.replaceChildren(result);
    source.textContent = 'Notes du catalogue Trusti · De A (meilleure note) à E';
  } catch {
    source.textContent += ' · Actualisation indisponible';
  }
}
refreshGrades();

const checks = [
  ['Chaque personne utilise-t-elle un accès individuel avec double authentification ?',
   'Activez un second facteur et remplacez les mots de passe partagés par des délégations nominatives.'],
  ['Les échanges professionnels passent-ils exclusivement par des comptes sécurisés du cabinet ?',
   'Recensez les comptes utilisés, supprimez les transferts vers les boîtes personnelles et précisez les canaux autorisés.'],
  ['Avant un envoi sensible, vérifiez-vous le destinataire et la protection des pièces jointes ?',
   'Contrôlez les destinataires. Pour les dossiers sensibles, utilisez un espace sécurisé ou chiffrez le fichier et communiquez le secret par un autre canal.'],
  ['Avez-vous vérifié les engagements contractuels de votre hébergeur et de ses sous-traitants ?',
   'Examinez les clauses de confidentialité, les accès du prestataire, les lieux de traitement et les garanties des éventuels transferts hors EEE.'],
  ['Les droits d’accès sont-ils réexaminés à chaque départ ou changement de mission ?',
   'Désignez un responsable pour révoquer les sessions, délégations et accès aux boîtes partagées dès le départ.'],
  ['Avez-vous testé la restauration des messages et pièces jointes après un incident ?',
   'Planifiez une restauration de test, vérifiez l’intégrité des pièces récupérées et consignez le délai de reprise.']
];
const form = document.querySelector('form');
const report = document.querySelector('#report');
const answers = ['Non', 'Je ne sais pas', 'Oui'];
checks.forEach(([question], i) => {
  const group = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = (i + 1) + '. ' + question;
  group.append(legend);
  for (const answer of answers) {
    const input = document.createElement('input');
    Object.assign(input, {type:'radio', name:'check'+i, required:true, value:answer});
    const label = document.createElement('label');
    label.append(input, answer);
    group.append(label);
  }
  document.querySelector('#questions').append(group);
});
function update() {
  report.hidden = true;
  document.querySelector('#progress').textContent =
    form.querySelectorAll(':checked').length + ' / ' + checks.length + ' réponses';
}
form.hidden = false;
form.onchange = update;
update();
form.onsubmit = event => {
  event.preventDefault();
  const data = new FormData(form);
  const list = report.querySelector('ol');
  list.replaceChildren();
  const labels = ['À corriger', 'À vérifier', 'Déclaré en place'];
  answers.forEach((answer, index) => {
    checks.forEach(([question, action], i) => {
      if (data.get('check'+i) !== answer) return;
      const item = document.createElement('li');
      const title = document.createElement('strong');
      title.textContent = labels[index] + ' · ' + question;
      item.append(title, document.createElement('br'), answer === 'Oui' ?
        'Conservez une preuve de ce contrôle et prévoyez sa prochaine revue.' : action);
      list.append(item);
    });
  });
  const count = [...data.values()].filter(value => value !== 'Oui').length;
  document.querySelector('#summary').textContent = new Date().toLocaleDateString('fr-FR') +
    ' · Points à corriger ou à vérifier selon vos réponses : ' + count + ' sur ' + checks.length;
  report.hidden = false;
  report.querySelector('h2').focus();
  report.scrollIntoView();
};
document.querySelector('#print').onclick = () => window.print();
