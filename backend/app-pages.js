// Fiches publiques des applications notées : /applications/<slug> (FR), /en/…, /de/…, /es/…, /it/…, /nl/…, /pl/…, /pt/…
// Générées à la demande depuis l'export de l'API ouverte (api.trusti-score.eu), mis en cache.
// Voir docs/guides/referencement.md.
import fs from 'fs';
import path from 'path';

const SITE = 'https://trusti-score.eu';
const API = (process.env.TRUSTI_PUBLIC_API || 'https://api.trusti-score.eu/api/v1').replace(/\/$/, '');
const LANGS = ['fr', 'en', 'de', 'es', 'it', 'nl', 'pl', 'pt'];
const DATA_TTL = 60 * 60 * 1000;          // export rechargé toutes les heures (quota API : 20 exports/h)
const ALT_TTL = 6 * 60 * 60 * 1000;       // alternatives : 6 h (vidé dès qu'une note change)
const POLL_EVERY = Math.max(60, Number(process.env.APP_PAGES_POLL_SECONDS) || 300) * 1000;  // vérification des notes : 5 min
const POLL_MAX_APPS = 2;                  // au-delà, rechargement complet (16 appels API par app : 8 langues × 2)
const FULL_RELOAD_MIN_GAP = 30 * 60 * 1000;  // 8 exports (un par langue) par rechargement ; quota API 20 exports/h : 2 rechargements/h au plus
const PAGE_MAX_AGE = 300;                 // cache navigateur des fiches : 5 min
const ALT_CALLS_PER_MIN = 30;             // quota API : 60 req/min, on en garde la moitié
const FETCH_TIMEOUT = 20000;

// ---------------------------------------------------------------- textes
const T = {
    fr: {
        home: 'Accueil', list: 'Applications notées', prefix: '',
        titleApp: (n, g) => `${n} – Données et alternatives | TrustiScore ${g}`,
        cite: 'Citer cette fiche', pending: 'Note provisoire', details: 'Découvrez les critères de souveraineté numérique, les sources et les alternatives.',
        h1App: (n) => `${n}`, sub: (g) => `Souveraineté numérique notée ${g}`,
        score: 'Score', outOf: 'sur 100', assessed: 'Évaluée le', provisional: 'Évaluation provisoire : certains points restent à confirmer.',
        range: (a, b) => `Selon ces points, le score pourrait aller de ${a} à ${b}.`,
        facts: 'En bref', developer: 'Éditeur', category: 'Catégorie', european: 'Éditeur européen', openSource: 'Open source', license: 'Licence', website: 'Site officiel',
        yes: 'Oui', no: 'Non', unknown: 'Non renseigné',
        criteria: 'Le détail des 5 critères', weight: 'poids', points: 'points', sources: 'Sources', toConfirm: 'à confirmer',
        alternatives: (n) => `Alternatives mieux notées à ${n}`, noAlt: 'Aucune alternative mieux notée n\'est encore référencée dans cette catégorie.',
        openTrusti: 'Voir dans l\'app Trusti', installTrusti: 'Installer Trusti (Google Play)', openShort: 'Voir dans Trusti', download: 'Télécharger', stickyText: (n, g) => `${n} : note ${g}`, method: 'Comment la note est calculée',
        contest: 'Une erreur ? Contester la note', contestSubject: 'Contestation de note',
        attribution: 'Données sous licence CC BY 4.0, réutilisables via l\'API ouverte.', api: 'API ouverte',
        listTitle: 'Applications notées - souveraineté numérique de A à E | TrustiScore',
        listH1: 'Toutes les applications notées', listIntro: (n) => `${n} applications et services évalués sur 5 critères : juridiction, localisation des données, contrôle technique, conformité, transparence. Cliquez sur une application pour voir le détail de sa note et ses alternatives.`,
        listDesc: (n) => `La note de souveraineté numérique (A à E) de ${n} applications : messageries, e-mail, IA, cloud, réseaux sociaux… et leurs alternatives européennes.`,
        gradeHead: { A: 'Note A - Souverain et privé', B: 'Note B - Bon', C: 'Note C - Moyen', D: 'Note D - Risqué', E: 'Note E - Critique' },
        filter: 'Filtrer par nom', apps: 'applications', footer: 'Pour une souveraineté numérique européenne',
        legal: 'Mentions légales', privacy: 'Confidentialité', simulator: 'Simulateur', skip: 'Aller au contenu', langNav: 'Langue',
        unavailable: 'Les fiches sont momentanément indisponibles. Réessayez dans quelques minutes.',
    },
    en: {
        home: 'Home', list: 'Rated apps', prefix: 'en/',
        titleApp: (n, g) => `${n} – Data and alternatives | TrustiScore ${g}`,
        cite: 'Cite this page', pending: 'Provisional grade', details: 'Explore digital sovereignty criteria, sources and alternatives.',
        h1App: (n) => `${n}`, sub: (g) => `Digital sovereignty graded ${g}`,
        score: 'Score', outOf: 'out of 100', assessed: 'Assessed on', provisional: 'Provisional assessment: some points are still to be confirmed.',
        range: (a, b) => `Depending on these points, the score could range from ${a} to ${b}.`,
        facts: 'At a glance', developer: 'Publisher', category: 'Category', european: 'European publisher', openSource: 'Open source', license: 'Licence', website: 'Official website',
        yes: 'Yes', no: 'No', unknown: 'Not specified',
        criteria: 'The 5 criteria in detail', weight: 'weight', points: 'points', sources: 'Sources', toConfirm: 'to be confirmed',
        alternatives: (n) => `Better-rated alternatives to ${n}`, noAlt: 'No better-rated alternative is listed in this category yet.',
        openTrusti: 'Open in the Trusti app', installTrusti: 'Get Trusti on Google Play', openShort: 'Open in Trusti', download: 'Download', stickyText: (n, g) => `${n}: grade ${g}`, method: 'How the grade is calculated',
        contest: 'Spotted a mistake? Contest the grade', contestSubject: 'Grade dispute',
        attribution: 'Data licensed under CC BY 4.0, reusable through the open API.', api: 'Open API',
        listTitle: 'Rated apps - digital sovereignty from A to E | TrustiScore',
        listH1: 'All rated apps', listIntro: (n) => `${n} apps and services assessed on 5 criteria: jurisdiction, data location, technical control, compliance, transparency. Click an app to see the details of its grade and its alternatives.`,
        listDesc: (n) => `The digital sovereignty grade (A to E) of ${n} apps: messaging, e-mail, AI, cloud, social networks… and their European alternatives.`,
        gradeHead: { A: 'Grade A - Sovereign and private', B: 'Grade B - Good', C: 'Grade C - Average', D: 'Grade D - Risky', E: 'Grade E - Critical' },
        filter: 'Filter by name', apps: 'apps', footer: 'For European digital sovereignty',
        legal: 'Legal notice', privacy: 'Privacy', simulator: 'Simulator', skip: 'Skip to content', langNav: 'Language',
        unavailable: 'App pages are temporarily unavailable. Please try again in a few minutes.',
    },
    de: {
        home: 'Startseite', list: 'Bewertete Apps', prefix: 'de/',
        titleApp: (n, g) => `${n} – Daten und Alternativen | TrustiScore ${g}`,
        cite: 'Diese Seite zitieren', pending: 'Vorläufige Note', details: 'Erfahren Sie mehr über digitale Souveränität, Quellen und Alternativen.',
        h1App: (n) => `${n}`, sub: (g) => `Digitale Souveränität: Note ${g}`,
        score: 'Punktzahl', outOf: 'von 100', assessed: 'Bewertet am', provisional: 'Vorläufige Bewertung: Einige Punkte sind noch zu bestätigen.',
        range: (a, b) => `Je nach diesen Punkten könnte die Punktzahl zwischen ${a} und ${b} liegen.`,
        facts: 'Auf einen Blick', developer: 'Anbieter', category: 'Kategorie', european: 'Europäischer Anbieter', openSource: 'Open Source', license: 'Lizenz', website: 'Offizielle Website',
        yes: 'Ja', no: 'Nein', unknown: 'Keine Angabe',
        criteria: 'Die 5 Kriterien im Detail', weight: 'Gewicht', points: 'Punkte', sources: 'Quellen', toConfirm: 'zu bestätigen',
        alternatives: (n) => `Besser bewertete Alternativen zu ${n}`, noAlt: 'In dieser Kategorie ist noch keine besser bewertete Alternative erfasst.',
        openTrusti: 'In der Trusti-App öffnen', installTrusti: 'Trusti bei Google Play laden', openShort: 'In Trusti öffnen', download: 'Herunterladen', stickyText: (n, g) => `${n}: Note ${g}`, method: 'So wird die Note berechnet',
        contest: 'Fehler entdeckt? Note anfechten', contestSubject: 'Anfechtung einer Note',
        attribution: 'Daten unter CC BY 4.0, wiederverwendbar über die offene API.', api: 'Offene API',
        listTitle: 'Bewertete Apps - digitale Souveränität von A bis E | TrustiScore',
        listH1: 'Alle bewerteten Apps', listIntro: (n) => `${n} Apps und Dienste, bewertet nach 5 Kriterien: Rechtsraum, Datenstandort, technische Kontrolle, Konformität, Transparenz. Klicken Sie auf eine App, um die Details der Note und ihre Alternativen zu sehen.`,
        listDesc: (n) => `Die Note für digitale Souveränität (A bis E) von ${n} Apps: Messenger, E-Mail, KI, Cloud, soziale Netzwerke… und ihre europäischen Alternativen.`,
        gradeHead: { A: 'Note A - Souverän und privat', B: 'Note B - Gut', C: 'Note C - Mittel', D: 'Note D - Riskant', E: 'Note E - Kritisch' },
        filter: 'Nach Namen filtern', apps: 'Apps', footer: 'Für europäische digitale Souveränität',
        legal: 'Impressum', privacy: 'Datenschutz', simulator: 'Simulator', skip: 'Zum Inhalt springen', langNav: 'Sprache',
        unavailable: 'Die App-Seiten sind vorübergehend nicht verfügbar. Bitte versuchen Sie es in einigen Minuten erneut.',
    },
    es: {
        home: 'Inicio', list: 'Aplicaciones evaluadas', prefix: 'es/',
        titleApp: (n, g) => `${n} – Datos y alternativas | TrustiScore ${g}`,
        cite: 'Citar esta ficha', pending: 'Nota provisional', details: 'Consulta los criterios de soberanía digital, las fuentes y las alternativas.',
        h1App: (n) => `${n}`, sub: (g) => `Soberanía digital con nota ${g}`,
        score: 'Puntuación', outOf: 'sobre 100', assessed: 'Evaluada el', provisional: 'Evaluación provisional: algunos puntos están por confirmar.',
        range: (a, b) => `Según estos puntos, la puntuación podría ir de ${a} a ${b}.`,
        facts: 'De un vistazo', developer: 'Editor', category: 'Categoría', european: 'Editor europeo', openSource: 'Código abierto', license: 'Licencia', website: 'Sitio oficial',
        yes: 'Sí', no: 'No', unknown: 'Sin datos',
        criteria: 'Los 5 criterios en detalle', weight: 'peso', points: 'puntos', sources: 'Fuentes', toConfirm: 'por confirmar',
        alternatives: (n) => `Alternativas mejor valoradas a ${n}`, noAlt: 'Todavía no hay ninguna alternativa mejor valorada en esta categoría.',
        openTrusti: 'Ver en la app Trusti', installTrusti: 'Instalar Trusti (Google Play)', openShort: 'Ver en Trusti', download: 'Descargar', stickyText: (n, g) => `${n}: nota ${g}`, method: 'Cómo se calcula la nota',
        contest: '¿Un error? Impugnar la nota', contestSubject: 'Impugnación de una nota',
        attribution: 'Datos bajo licencia CC BY 4.0, reutilizables a través de la API abierta.', api: 'API abierta',
        listTitle: 'Aplicaciones evaluadas - soberanía digital de la A a la E | TrustiScore',
        listH1: 'Todas las aplicaciones evaluadas', listIntro: (n) => `${n} aplicaciones y servicios evaluados según 5 criterios: jurisdicción, ubicación de los datos, control técnico, cumplimiento, transparencia. Haz clic en una aplicación para ver el detalle de su nota y sus alternativas.`,
        listDesc: (n) => `La nota de soberanía digital (de la A a la E) de ${n} aplicaciones: mensajería, correo, IA, nube, redes sociales… y sus alternativas europeas.`,
        gradeHead: { A: 'Nota A - Soberana y privada', B: 'Nota B - Buena', C: 'Nota C - Media', D: 'Nota D - Arriesgada', E: 'Nota E - Crítica' },
        filter: 'Filtrar por nombre', apps: 'aplicaciones', footer: 'Por la soberanía digital europea',
        legal: 'Aviso legal', privacy: 'Privacidad', simulator: 'Simulador', skip: 'Ir al contenido', langNav: 'Idioma',
        unavailable: 'Las fichas no están disponibles por el momento. Inténtalo de nuevo en unos minutos.',
    },
    it: {
        home: 'Home', list: 'App valutate', prefix: 'it/',
        titleApp: (n, g) => `${n} – Dati e alternative | TrustiScore ${g}`,
        cite: 'Cita questa scheda', pending: 'Voto provvisorio', details: 'Scopri i criteri di sovranità digitale, le fonti e le alternative.',
        h1App: (n) => `${n}`, sub: (g) => `Sovranità digitale: voto ${g}`,
        score: 'Punteggio', outOf: 'su 100', assessed: 'Valutata il', provisional: 'Valutazione provvisoria: alcuni punti restano da confermare.',
        range: (a, b) => `A seconda di questi punti, il punteggio potrebbe andare da ${a} a ${b}.`,
        facts: 'In breve', developer: 'Editore', category: 'Categoria', european: 'Editore europeo', openSource: 'Open source', license: 'Licenza', website: 'Sito ufficiale',
        yes: 'Sì', no: 'No', unknown: 'Non indicato',
        criteria: 'I 5 criteri nel dettaglio', weight: 'peso', points: 'punti', sources: 'Fonti', toConfirm: 'da confermare',
        alternatives: (n) => `Alternative con voto migliore a ${n}`, noAlt: 'In questa categoria non è ancora presente un\'alternativa con un voto migliore.',
        openTrusti: 'Vedi nell\'app Trusti', installTrusti: 'Installa Trusti (Google Play)', openShort: 'Vedi in Trusti', download: 'Scarica', stickyText: (n, g) => `${n}: voto ${g}`, method: 'Come si calcola il voto',
        contest: 'Un errore? Contesta il voto', contestSubject: 'Contestazione di un voto',
        attribution: 'Dati con licenza CC BY 4.0, riutilizzabili tramite l\'API aperta.', api: 'API aperta',
        listTitle: 'App valutate - sovranità digitale da A a E | TrustiScore',
        listH1: 'Tutte le app valutate', listIntro: (n) => `${n} app e servizi valutati su 5 criteri: giurisdizione, localizzazione dei dati, controllo tecnico, conformità, trasparenza. Clicca su un'app per vedere il dettaglio del voto e le alternative.`,
        listDesc: (n) => `Il voto di sovranità digitale (da A a E) di ${n} app: messaggistica, e-mail, IA, cloud, social network… e le loro alternative europee.`,
        gradeHead: { A: 'Voto A - Sovrana e privata', B: 'Voto B - Buona', C: 'Voto C - Media', D: 'Voto D - Rischiosa', E: 'Voto E - Critica' },
        filter: 'Filtra per nome', apps: 'app', footer: 'Per la sovranità digitale europea',
        legal: 'Note legali', privacy: 'Privacy', simulator: 'Simulatore', skip: 'Vai al contenuto', langNav: 'Lingua',
        unavailable: 'Le schede non sono momentaneamente disponibili. Riprova tra qualche minuto.',
    },
    nl: {
        home: 'Home', list: 'Beoordeelde apps', prefix: 'nl/',
        titleApp: (n, g) => `${n} – Gegevens en alternatieven | TrustiScore ${g}`,
        cite: 'Deze pagina citeren', pending: 'Voorlopige score', details: 'Bekijk de criteria voor digitale soevereiniteit, bronnen en alternatieven.',
        h1App: (n) => `${n}`, sub: (g) => `Digitale soevereiniteit: score ${g}`,
        score: 'Score', outOf: 'op 100', assessed: 'Beoordeeld op', provisional: 'Voorlopige beoordeling: sommige punten moeten nog bevestigd worden.',
        range: (a, b) => `Afhankelijk van deze punten kan de score tussen ${a} en ${b} liggen.`,
        facts: 'In het kort', developer: 'Uitgever', category: 'Categorie', european: 'Europese uitgever', openSource: 'Open source', license: 'Licentie', website: 'Officiële website',
        yes: 'Ja', no: 'Nee', unknown: 'Niet ingevuld',
        criteria: 'De 5 criteria in detail', weight: 'gewicht', points: 'punten', sources: 'Bronnen', toConfirm: 'te bevestigen',
        alternatives: (n) => `Beter beoordeelde alternatieven voor ${n}`, noAlt: 'Er staat in deze categorie nog geen beter beoordeeld alternatief.',
        openTrusti: 'Bekijken in de Trusti-app', installTrusti: 'Trusti installeren (Google Play)', openShort: 'Bekijken in Trusti', download: 'Downloaden', stickyText: (n, g) => `${n}: score ${g}`, method: 'Hoe de score wordt berekend',
        contest: 'Een fout gezien? Betwist de score', contestSubject: 'Betwisting van een score',
        attribution: 'Gegevens onder licentie CC BY 4.0, herbruikbaar via de open API.', api: 'Open API',
        listTitle: 'Beoordeelde apps - digitale soevereiniteit van A tot E | TrustiScore',
        listH1: 'Alle beoordeelde apps', listIntro: (n) => `${n} apps en diensten beoordeeld op 5 criteria: jurisdictie, locatie van de gegevens, technische controle, naleving, transparantie. Klik op een app om de details van de score en de alternatieven te zien.`,
        listDesc: (n) => `De score voor digitale soevereiniteit (A tot E) van ${n} apps: berichten, e-mail, AI, cloud, sociale media… en hun Europese alternatieven.`,
        gradeHead: { A: 'Score A - Soeverein en privé', B: 'Score B - Goed', C: 'Score C - Gemiddeld', D: 'Score D - Riskant', E: 'Score E - Kritiek' },
        filter: 'Filteren op naam', apps: 'apps', footer: 'Voor Europese digitale soevereiniteit',
        legal: 'Colofon', privacy: 'Privacy', simulator: 'Simulator', skip: 'Naar de inhoud', langNav: 'Taal',
        unavailable: 'De app-pagina\'s zijn tijdelijk niet beschikbaar. Probeer het over een paar minuten opnieuw.',
    },
    pl: {
        home: 'Strona główna', list: 'Ocenione aplikacje', prefix: 'pl/',
        titleApp: (n, g) => `${n} – Dane i alternatywy | TrustiScore ${g}`,
        cite: 'Cytowanie tej strony', pending: 'Ocena wstępna', details: 'Poznaj kryteria suwerenności cyfrowej, źródła i alternatywy.',
        h1App: (n) => `${n}`, sub: (g) => `Suwerenność cyfrowa: ocena ${g}`,
        score: 'Wynik', outOf: 'na 100', assessed: 'Oceniono', provisional: 'Ocena tymczasowa: niektóre punkty wymagają jeszcze potwierdzenia.',
        range: (a, b) => `Zależnie od tych punktów wynik mógłby wynieść od ${a} do ${b}.`,
        facts: 'W skrócie', developer: 'Wydawca', category: 'Kategoria', european: 'Europejski wydawca', openSource: 'Open source', license: 'Licencja', website: 'Oficjalna strona',
        yes: 'Tak', no: 'Nie', unknown: 'Brak danych',
        criteria: '5 kryteriów w szczegółach', weight: 'waga', points: 'pkt', sources: 'Źródła', toConfirm: 'do potwierdzenia',
        alternatives: (n) => `Lepiej ocenione alternatywy dla ${n}`, noAlt: 'W tej kategorii nie ma jeszcze lepiej ocenionej alternatywy.',
        openTrusti: 'Zobacz w aplikacji Trusti', installTrusti: 'Zainstaluj Trusti (Google Play)', openShort: 'Zobacz w Trusti', download: 'Pobierz', stickyText: (n, g) => `${n}: ocena ${g}`, method: 'Jak obliczana jest ocena',
        contest: 'Błąd? Zakwestionuj ocenę', contestSubject: 'Zakwestionowanie oceny',
        attribution: 'Dane na licencji CC BY 4.0, do ponownego wykorzystania przez otwarte API.', api: 'Otwarte API',
        listTitle: 'Ocenione aplikacje - suwerenność cyfrowa od A do E | TrustiScore',
        listH1: 'Wszystkie ocenione aplikacje', listIntro: (n) => `Aplikacje i usługi ocenione według 5 kryteriów (${n}): jurysdykcja, lokalizacja danych, kontrola techniczna, zgodność, przejrzystość. Kliknij aplikację, aby zobaczyć szczegóły oceny i alternatywy.`,
        listDesc: (n) => `Ocena suwerenności cyfrowej (od A do E) aplikacji (${n}): komunikatory, e-mail, AI, chmura, media społecznościowe… i ich europejskie alternatywy.`,
        gradeHead: { A: 'Ocena A - Suwerenna i prywatna', B: 'Ocena B - Dobra', C: 'Ocena C - Średnia', D: 'Ocena D - Ryzykowna', E: 'Ocena E - Krytyczna' },
        filter: 'Filtruj po nazwie', apps: 'aplikacji', footer: 'Na rzecz europejskiej suwerenności cyfrowej',
        legal: 'Nota prawna', privacy: 'Prywatność', simulator: 'Symulator', skip: 'Przejdź do treści', langNav: 'Język',
        unavailable: 'Karty aplikacji są chwilowo niedostępne. Spróbuj ponownie za kilka minut.',
    },
    pt: {
        home: 'Início', list: 'Aplicações avaliadas', prefix: 'pt/',
        titleApp: (n, g) => `${n} – Dados e alternativas | TrustiScore ${g}`,
        cite: 'Citar esta página', pending: 'Nota provisória', details: 'Consulte os critérios de soberania digital, as fontes e as alternativas.',
        h1App: (n) => `${n}`, sub: (g) => `Soberania digital com nota ${g}`,
        score: 'Pontuação', outOf: 'em 100', assessed: 'Avaliada a', provisional: 'Avaliação provisória: alguns pontos ainda estão por confirmar.',
        range: (a, b) => `Consoante estes pontos, a pontuação poderia ir de ${a} a ${b}.`,
        facts: 'Em resumo', developer: 'Editor', category: 'Categoria', european: 'Editor europeu', openSource: 'Código aberto', license: 'Licença', website: 'Site oficial',
        yes: 'Sim', no: 'Não', unknown: 'Não indicado',
        criteria: 'Os 5 critérios em detalhe', weight: 'peso', points: 'pontos', sources: 'Fontes', toConfirm: 'a confirmar',
        alternatives: (n) => `Alternativas mais bem avaliadas a ${n}`, noAlt: 'Ainda não há nenhuma alternativa mais bem avaliada nesta categoria.',
        openTrusti: 'Ver na app Trusti', installTrusti: 'Instalar o Trusti (Google Play)', openShort: 'Ver no Trusti', download: 'Transferir', stickyText: (n, g) => `${n}: nota ${g}`, method: 'Como se calcula a nota',
        contest: 'Um erro? Contestar a nota', contestSubject: 'Contestação de uma nota',
        attribution: 'Dados com licença CC BY 4.0, reutilizáveis através da API aberta.', api: 'API aberta',
        listTitle: 'Aplicações avaliadas - soberania digital de A a E | TrustiScore',
        listH1: 'Todas as aplicações avaliadas', listIntro: (n) => `${n} aplicações e serviços avaliados segundo 5 critérios: jurisdição, localização dos dados, controlo técnico, conformidade, transparência. Clica numa aplicação para ver o detalhe da nota e as alternativas.`,
        listDesc: (n) => `A nota de soberania digital (de A a E) de ${n} aplicações: mensagens, e-mail, IA, cloud, redes sociais… e as suas alternativas europeias.`,
        gradeHead: { A: 'Nota A - Soberana e privada', B: 'Nota B - Boa', C: 'Nota C - Média', D: 'Nota D - Arriscada', E: 'Nota E - Crítica' },
        filter: 'Filtrar por nome', apps: 'aplicações', footer: 'Pela soberania digital europeia',
        legal: 'Aviso legal', privacy: 'Privacidade', simulator: 'Simulador', skip: 'Ir para o conteúdo', langNav: 'Idioma',
        unavailable: 'As fichas estão temporariamente indisponíveis. Tenta de novo dentro de alguns minutos.',
    },
};
const GRADES = ['A', 'B', 'C', 'D', 'E'];
const TRUSTI_PLAY = 'https://play.google.com/store/apps/details?id=eu.trusti.app';
/** Lien vers l'app web, marqué ?src=site pour compter les visites venues des fiches (journal du serveur de l'app). */
const journeyLabels = {
    fr: ['Voir les alternatives dans Trusti', 'Migrer pas à pas'],
    en: ['View alternatives in Trusti', 'Migrate step by step'],
    de: ['Alternativen in Trusti ansehen', 'Schritt für Schritt wechseln'],
    es: ['Ver alternativas en Trusti', 'Migrar paso a paso'],
    it: ['Vedi le alternative in Trusti', 'Migra passo dopo passo'],
    nl: ['Alternatieven bekijken in Trusti', 'Stap voor stap overstappen'],
    pl: ['Zobacz alternatywy w Trusti', 'Przejdź krok po kroku'],
    pt: ['Ver alternativas no Trusti', 'Migrar passo a passo'],
};
const trustiLink = (url, view) => {
    try { const u = new URL(safeUrl(url) || 'https://app.trusti-score.eu/'); u.searchParams.set('src', 'site'); if (view) u.searchParams.set('view', view); return u.toString(); } catch { return 'https://app.trusti-score.eu/?src=site'; }
};
/** Lien Play Store de Trusti avec un referrer UTM : la console Play montre les installations venues des fiches. */
const trustiPlayLink = (slug) => `${TRUSTI_PLAY}&referrer=${encodeURIComponent(`utm_source=trusti-score.eu&utm_medium=fiche&utm_campaign=${slug}`)}`;
const LOCALE = { fr: 'fr-FR', en: 'en-GB', de: 'de-DE', es: 'es-ES', it: 'it-IT', nl: 'nl-NL', pl: 'pl-PL', pt: 'pt-PT' };

// ---------------------------------------------------------------- utilitaires
const decode = (s) => String(s ?? '')
    .replace(/&nbsp;/g, ' ').replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const esc = (s) => decode(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const safeUrl = (u) => (typeof u === 'string' && /^https?:\/\/[^\s"<>]+$/i.test(u) ? u : null);
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };
const clip = (s, n) => { s = decode(s).replace(/\s+/g, ' ').trim(); return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…'; };
const fmtDate = (d, lang) => { const t = Date.parse(d); return Number.isNaN(t) ? '' : new Date(t).toLocaleDateString(LOCALE[lang], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); };
const pageUrl = (lang, rest = '') => `${SITE}/${T[lang].prefix}${rest}`;
const abs = (lang, rest = '') => `/${T[lang].prefix}${rest}`;

export function slugify(s) {
    return decode(s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
        .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');
}

/** Adresse lisible et stable : l'identifiant s'il est déjà propre, sinon le nom (avant « : » ou « - »). */
export function buildSlugs(apps) {
    const bySlug = new Map();
    const sorted = [...apps].sort((a, b) => String(a.id).localeCompare(String(b.id)));
    const clean = (id) => /^[a-z][a-z0-9-]{1,59}$/.test(id) && !id.startsWith('app-') && !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id);
    // D'abord les identifiants propres (prioritaires), puis les autres.
    for (const pass of [true, false]) {
        for (const a of sorted) {
            const id = String(a.id);
            if (clean(id) !== pass) continue;
            let base = pass ? id : slugify(String(a.name).split(/\s[-–—|]\s|:|\(/)[0]) || slugify(a.name) || 'app';
            let slug = base, i = 2;
            while (bySlug.has(slug)) slug = `${base}-${i++}`;
            bySlug.set(slug, id);
        }
    }
    const byId = new Map([...bySlug].map(([s, id]) => [id, s]));
    return { bySlug, byId };
}

async function getJson(url, timeout = FETCH_TIMEOUT) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    try {
        const r = await fetch(url, { signal: ctrl.signal, headers: { accept: 'application/json', 'user-agent': 'trusti-score-site' } });
        if (!r.ok) throw new Error(`HTTP ${r.status} sur ${url}`);
        return await r.json();
    } finally { clearTimeout(timer); }
}

// ---------------------------------------------------------------- données (cache)
let store = null;           // { at, slugs, apps: { fr: Map(id → app), en, de }, list: [ids] }
let loading = null;
let lastFullLoad = 0;
async function loadData() {
    lastFullLoad = Date.now();
    const exports = await downloadCatalogue();
    store = makeStore(exports, Date.now());
    return store;
}

// Deux requêtes à la fois pour éviter de saturer l’API au démarrage.
export async function downloadCatalogue() {
    const result = [];
    for (let i = 0; i < LANGS.length; i += 2) {
        const batch = await Promise.all(LANGS.slice(i, i + 2).map(l => getJson(`${API}/export?lang=${l}`)));
        result.push(...batch);
    }
    makeStore(result, Date.now()); // Valider aussi les exports destinés à l’image.
    return result;
}

function makeStore(exports, at) {
    const apps = {};
    LANGS.forEach((l, i) => { apps[l] = new Map(exports[i].data.filter((a) => a && a.id && GRADES.includes(a.grade)).map((a) => [String(a.id), a])); });
    const fr = [...apps.fr.values()];
    if (LANGS.some(l => !apps[l].size)) throw new Error('Catalogue vide');
    const catalogue = { at, slugs: buildSlugs(fr), apps, list: fr.map((a) => String(a.id)) };
    console.log(`📇 Fiches applications : ${fr.length} applications chargées`);
    return catalogue;
}

// Copie publique incluse dans l’image uniquement, hors des fichiers servis.
export function readSnapshot(file) {
    const { at, exports } = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!Number.isFinite(at) || at > Date.now() || Date.now() - at > 86400000)
        throw new Error('Instantané périmé');
    return makeStore(exports, at);
}

/** Empreinte de ce qui compte pour le visiteur : note, score, évaluation, nom. */
const fingerprint = (a) => JSON.stringify([a.name, a.grade, a.gradeReason, a.assessment?.score ?? null, a.assessment?.provisional ?? null, a.assessment?.assessedAt ?? null, a.updatedAt ?? null]);

/**
 * Vérification rapide (toutes les 5 min) : la liste légère des apps est comparée aux données en mémoire.
 * Peu de changements → seules les fiches concernées sont rechargées ; sinon, export complet.
 */
let polling = false;
async function poll() {
    if (polling || loading || !store) return;
    polling = true;
    try {
        const list = [];
        for (let page = 1; page <= 20; page++) {
            const j = await getJson(`${API}/apps?per_page=100&page=${page}&lang=fr`);
            list.push(...(j.data || []));
            if (page >= (j.meta?.pagination?.totalPages || 1)) break;
        }
        const remote = new Map(list.filter((a) => a && a.id && GRADES.includes(a.grade)).map((a) => [String(a.id), a]));
        const changed = [...remote.keys()].filter((id) => store.apps.fr.has(id) && fingerprint(remote.get(id)) !== fingerprint(store.apps.fr.get(id)));
        const structural = remote.size !== store.apps.fr.size || [...remote.keys()].some((id) => !store.apps.fr.has(id));
        if (!changed.length && !structural) return;

        if (structural || changed.length > POLL_MAX_APPS) {
            if (Date.now() - lastFullLoad < FULL_RELOAD_MIN_GAP) return;   // on réessaiera au prochain passage
            console.log(`🔄 Fiches applications : ${structural ? 'apps ajoutées ou retirées' : `${changed.length} apps modifiées`}, rechargement complet`);
            loading = loadData().finally(() => { loading = null; });
            await loading;
        } else {
            for (const id of changed) {
                for (const lang of LANGS) {
                    const [app, detail] = await Promise.all([
                        getJson(`${API}/apps/${encodeURIComponent(id)}?lang=${lang}`),
                        getJson(`${API}/apps/${encodeURIComponent(id)}/assessment?lang=${lang}`).catch(() => ({ data: null })),
                    ]);
                    if (app?.data) store.apps[lang].set(id, { ...app.data, assessmentDetail: detail?.data ?? null });
                }
            }
            console.log(`🔄 Fiches applications mises à jour : ${changed.map((id) => store.apps.fr.get(id)?.name || id).join(', ')}`);
        }
        altCache.clear();   // une note qui change peut modifier les alternatives des autres apps
    } catch (e) {
        console.error('⚠️ Vérification des notes :', e.message);
    } finally { polling = false; }
}

async function data() {
    if (store && Date.now() - store.at < DATA_TTL) return store;
    if (!loading) loading = loadData().catch((e) => { console.error('❌ Fiches applications :', e.message); if (store) store.at = Date.now() - DATA_TTL + 5 * 60 * 1000; return store; }).finally(() => { loading = null; });
    // Données périmées mais présentes : on les sert tout de suite, le rechargement continue en arrière-plan.
    return store || loading;
}

const altCache = new Map();   // Les identifiants sont communs aux huit langues.
let altWindow = { start: 0, count: 0 };
async function alternatives(s, id, lang) {
    const key = id;
    const hit = altCache.get(key);
    if (hit && Date.now() - hit.at < ALT_TTL) return hit.ids;
    const now = Date.now();
    if (now - altWindow.start > 60000) altWindow = { start: now, count: 0 };
    // Une réponse vide est définitive. En cas de panne, seul le cache de Trusti fait foi.
    if (altWindow.count < ALT_CALLS_PER_MIN) {
        altWindow.count++;
        try {
            const j = await getJson(`${API}/apps/${encodeURIComponent(id)}/alternatives?lang=${lang}`, 1800);
            if (Array.isArray(j.data)) {
                const ids = j.data.map(a => String(a.id)).filter(x => s.apps.fr.has(x)).slice(0, 8);
                altCache.set(key, { at: now, ids });
                return ids;
            }
        } catch { /* Repli sur la dernière réponse valide. */ }
    }
    return hit?.ids ?? null;
}

// ---------------------------------------------------------------- traductions des critères (config du site)
function criteriaLabels(publicDir) {
    const out = Object.fromEntries(LANGS.map(lang => [lang, {}]));
    try {
        const fr = JSON.parse(fs.readFileSync(path.join(publicDir, 'assets', 'config.json'), 'utf8')).criteria;
        for (const lang of LANGS) {
            let tr = {};
            if (lang !== 'fr') { try { tr = JSON.parse(fs.readFileSync(path.join(publicDir, 'assets', 'i18n', `config.${lang}.json`), 'utf8')).criteria || {}; } catch { /* FR par défaut */ } }
            for (const [key, c] of Object.entries(fr)) {
                const t = tr[key] || {};
                const levels = {};
                (c.options || []).forEach((o, i) => {
                    const lab = (t.options?.[i]?.label || o.label || '').replace(/^\s*\d+\s*pts?\s*-\s*/i, '');
                    levels[o.value] = { label: lab, description: t.options?.[i]?.description || o.description || '' };
                });
                out[lang][key] = { name: t.name || c.name, description: t.description || c.description, levels };
            }
        }
    } catch (e) { console.error('⚠️ Libellés des critères introuvables :', e.message); }
    return out;
}

// ---------------------------------------------------------------- gabarit
const STYLE = `
    .badge-a { background: var(--ga); color: var(--ga-ink); } .badge-b { background: var(--gb); color: var(--gb-ink); }
    .badge-c { background: var(--gc); color: var(--gc-ink); } .badge-d { background: var(--gd); color: var(--gd-ink); }
    .badge-e { background: var(--ge); color: var(--ge-ink); }
    .crumbs { font-size: .9rem; margin: 0 0 8px; } .crumbs a { color: inherit; }
    .app-head { display: flex; gap: 16px; align-items: center; justify-content: center; flex-wrap: wrap; }
    .app-icon { width: 64px; height: 64px; border-radius: 14px; background: #fff; object-fit: contain; flex: none; }
    .app-icon.sm { width: 32px; height: 32px; border-radius: 8px; }
    .grade { display: inline-flex; align-items: center; justify-content: center; width: 56px; height: 56px; border-radius: 14px; font-size: 2rem; font-weight: 900; flex: none; }
    .grade.sm { width: 36px; height: 36px; font-size: 1.2rem; border-radius: 10px; }
    .score-line { display: flex; gap: 14px; align-items: center; flex-wrap: wrap; margin: 0 0 12px; }
    .score-line strong { font-size: 1.4rem; }
    .note { background: var(--warn-bg); border-left: 4px solid var(--warn-line); color: var(--warn-ink); padding: 10px 14px; border-radius: 8px; }
    .facts { display: grid; grid-template-columns: max-content 1fr; gap: 6px 16px; margin: 0; } main dl.facts dt, main dl.facts dd { margin: 0; padding: 0; line-height: 1.5; } .facts dt { font-weight: 700; } .facts dd { overflow-wrap: anywhere; }
    .crit { border: 1px solid var(--line); border-radius: var(--radius); padding: 14px 16px; margin: 0 0 12px; background: var(--paper-2); }
    .crit h3 { margin: 0 0 4px; font-size: 1.05rem; } .crit .lvl { margin: 0 0 6px; color: var(--ink-2); }
    .pts { display: inline-block; min-width: 3.2em; font-weight: 800; }
    .crit ul { margin: 6px 0 0; padding-left: 1.2em; font-size: .9rem; } .crit li { overflow-wrap: anywhere; }
    .app-list li { content-visibility: auto; contain-intrinsic-size: auto 70px; }
    .alts, .app-list { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 10px; }
    .alts a, .app-list a { display: flex; gap: 10px; align-items: center; padding: 10px 12px; border: 1px solid var(--line); border-radius: var(--radius); background: var(--paper-2); color: var(--ink); text-decoration: none; min-height: 48px; }
    .alts a:hover, .app-list a:hover { border-color: var(--accent); }
    .alts .nm, .app-list .nm { font-weight: 700; } .alts small, .app-list small { display: block; color: var(--ink-2); }
    .actions { display: flex; gap: 10px; flex-wrap: wrap; margin: 12px 0 0; }
    .grade-group h2 { display: flex; gap: 12px; align-items: center; }
    .filter { width: 100%; max-width: 420px; padding: 10px 12px; border: 1px solid var(--line-strong); border-radius: 10px; font: inherit; margin: 0 0 16px; }
    .fine { font-size: .875rem; color: var(--ink-2); }
    .cta-top { justify-content: center; }
    .sticky-cta { position: fixed; left: 0; right: 0; bottom: 0; z-index: 50; display: flex; align-items: center; gap: 10px;
        padding: 10px max(16px, env(safe-area-inset-right, 0px)) calc(10px + env(safe-area-inset-bottom, 0px)) max(16px, env(safe-area-inset-left, 0px));
        background: var(--paper-2); border-top: 1px solid var(--line); box-shadow: 0 -2px 12px rgba(31, 58, 95, .12);
        transform: translateY(110%); transition: transform .2s ease; }
    .sticky-cta.visible { transform: translateY(0); }
    .sticky-cta .txt { flex: 1; min-width: 0; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sticky-cta .btn { flex: none; padding: 8px 14px; }
    @media (min-width: 760px) { .sticky-cta { display: none; } }
    @media (max-width: 759px) { body.has-sticky { padding-bottom: 72px; } }
    @media (prefers-reduced-motion: reduce) { .sticky-cta { transition: none; } }
`;

function layout({ lang, title, description, canonicalPath, alternatesPath, robots, ogImage, jsonLd, header, main, extraHead = '' }) {
    const t = T[lang];
    const href = (l) => `${SITE}/${T[l].prefix}${alternatesPath}`;
    const sw = LANGS.map((l) => `<a href="${abs(l, alternatesPath)}" hreflang="${l}" lang="${l}"${l === lang ? ' aria-current="true"' : ''}>${l.toUpperCase()}</a>`).join('');
    return `<!DOCTYPE html>
<html lang="${lang}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="color-scheme" content="light">
    <meta name="robots" content="${robots}">
    <meta name="description" content="${esc(description)}">
    <link rel="icon" type="image/png" href="/assets/logo.png">
${LANGS.map((l) => `    <link rel="alternate" hreflang="${l}" href="${href(l)}">`).join('\n')}
    <link rel="alternate" hreflang="x-default" href="${href('fr')}">
    <link rel="canonical" href="${SITE}/${canonicalPath}">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="TrustiScore">
    <meta property="og:locale" content="${LOCALE[lang].replace('-', '_')}">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(description)}">
    <meta property="og:url" content="${SITE}/${canonicalPath}">
    <meta property="og:image" content="${ogImage}">
    <meta name="twitter:card" content="summary_large_image">
    <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>
    <title>${esc(title)}</title>
    <link rel="stylesheet" href="/assets/trusti.css">
    <style>${STYLE}</style>${extraHead}
    <script defer src="https://stats.trusti-score.eu/script.js" data-website-id="24fd6658-d4a6-4fd6-9fc6-410264c3a02c" data-domains="trusti-score.eu"></script>
</head>
<body>
    <a href="#contenu" class="skip-link">${t.skip}</a>
    <header>
${header}
        <nav class="lang-switch" aria-label="${t.langNav}">${sw}</nav>
    </header>
    <main id="contenu" class="container">
${main}
    </main>
    <footer>
        <nav class="footer-links" aria-label="TrustiScore">
            <a href="${abs(lang)}">${t.home}</a>
            <a href="${abs(lang, 'applications')}">${t.list}</a>
            <a href="${abs(lang, 'simulateur')}">${t.simulator}</a>
            <a href="${abs(lang, 'developpeurs')}">${t.api}</a>
            <a href="${abs(lang, 'mentions-legales')}">${t.legal}</a>
            <a href="${abs(lang, 'confidentialite')}">${t.privacy}</a>
        </nav>
        <p>&copy; ${new Date().getUTCFullYear()} TrustiScore - ${t.footer}</p>
    </footer>
</body>
</html>`;
}

const badge = (g, cls = '') => `<span class="grade ${cls} badge-${g.toLowerCase()}">${g}</span>`;
const icon = (a, size = 64, cls = 'app-icon') => (safeUrl(a.icon) ? `<img class="${cls}" src="${esc(a.icon)}" alt="" width="${size}" height="${size}" loading="${size === 64 ? 'eager' : 'lazy'}" decoding="async" referrerpolicy="no-referrer">` : '');

const reading = new Map([
    ...['gmail', 'proton-mail', 'infomaniak-mail', 'mailo'].map(slug =>
        [slug, ['quitter-gmail-sans-perdre-ses-mails', 'Comment quitter Gmail sans perdre ses mails ?']]),
    ...['google-drive', 'infomaniak-kdrive', 'nextcloud', 'proton-drive'].map(slug =>
        [slug, ['sauvegarder-google-drive', 'Comment sauvegarder Google Drive avant de changer de cloud ?']]),
    ...['keepassxc', 'keepassdx', 'bitwarden-password-manager', 'proton-pass', 'lastpass', 'dashlane'].map(slug =>
        [slug, ['gestionnaires-mots-de-passe', 'Pourquoi utiliser un gestionnaire de mots de passe ?']]),
]);

function renderApp(s, id, lang, altIds, labels, robots) {
    const t = T[lang];
    const a = s.apps[lang].get(id) || s.apps.fr.get(id);
    const fr = s.apps.fr.get(id);
    const slug = s.slugs.byId.get(id);
    const guide = lang === 'fr' && reading.get(slug);
    const d = a.assessmentDetail || {};
    const score = d.score ?? a.assessment?.score;
    const name = decode(fr.name);
    const shortName = brandNames.get(slug) || decode(String(fr.name).split(/\s[-–—|]\s|:/)[0]).trim() || name;
    const summary = decode(d.summary || '');
    const rating = Number.isFinite(score) ? `${a.grade} (${score}/100)` : a.grade;
    const status = d.provisional || a.assessment?.provisional ? t.pending : 'TrustiScore';
    const pathRel = `applications/${slug}`;
    const L = labels[lang] || {};
    const intro = `${shortName} — ${status} ${rating}.`;
    const details = (d.criteria || []).filter(c => !c.provisional && Number.isFinite(c.points) && L[c.key]);
    const location = details.find(c => c.key === 'localisation');
    const fact = location ? `${L[location.key].name} ${location.points}/4.`
        : a.developer ? `${t.developer} · ${clip(a.developer, 32)}.` : '';
    const description = [intro, fact, t.details].filter(Boolean).join(' ');
    const assessed = d.assessedAt || a.assessment?.assessedAt;
    const overview = [
        shortName + ' — ' + t.sub(rating),
        status === t.pending && t.pending,
        a.developer && t.developer + ' · ' + decode(a.developer),
        location && L[location.key].name + ' ' + location.points + '/4',
    ].filter(Boolean).join(' · ');
    const snippet = description.length <= 160 ? description : clip(`${intro} ${t.details}`, 160);

    const stores = [['playStore', 'Google Play'], ['appStore', 'App Store'], ['fDroid', 'F-Droid'], ['github', 'GitHub']]
        .filter(([k]) => safeUrl(a.links?.[k])).map(([k, n]) => `<a href="${esc(a.links[k])}" rel="nofollow noopener noreferrer" target="_blank">${n}</a>`).join(' · ');
    const openHref = esc(trustiLink(a.trustiUrl));
    const playHref = esc(trustiPlayLink(slug));
    const yesNo = (v) => (v === true ? t.yes : v === false ? t.no : t.unknown);
    const facts = [
        a.developer && [t.developer, esc(a.developer)],
        lang === 'fr' && a.category && [t.category, esc(a.category)],
        [t.european, yesNo(a.isEuropean)],
        [t.openSource, yesNo(a.isOpenSource)],
        a.license && [t.license, esc(a.license)],
        stores && [t.download, `<span class="store-links">${stores}</span>`],
        safeUrl(a.website) && [t.website, `<a href="${esc(a.website)}" rel="nofollow noopener noreferrer" target="_blank">${esc(host(a.website))}</a>`],
    ].filter(Boolean).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');

    const order = ['gouvernance', 'localisation', 'controle', 'conformite', 'transparence'];
    const crits = [...(d.criteria || [])].sort((x, y) => order.indexOf(x.key) - order.indexOf(y.key)).map((c) => {
        const lab = L[c.key] || {};
        const lvl = lab.levels?.[c.points] || {};
        const srcs = (c.sources || []).map((src) => safeUrl(src.url) && `<li><a href="${esc(src.url)}" rel="nofollow noopener noreferrer" target="_blank">${esc(host(src.url))}</a>${src.toConfirm ? ` (${t.toConfirm})` : ''}</li>`).filter(Boolean);
        return `            <div class="crit">
                <h3>${esc(lab.name || c.name)} <span class="fine">(${t.weight} ${c.weight}&nbsp;%)</span></h3>
                <p class="lvl"><span class="pts">${c.points}/4</span> ${esc(lvl.label || c.level || '')}${lvl.description || c.levelDescription ? ` - ${esc(lvl.description || c.levelDescription)}` : ''}${c.provisional ? ` <em>(${t.toConfirm})</em>` : ''}</p>
                ${c.rationale ? `<p>${esc(c.rationale)}</p>` : ''}
                ${srcs.length ? `<ul aria-label="${t.sources}">${srcs.join('')}</ul>` : ''}
            </div>`;
    }).join('\n');

    const [seeAlternatives, migrate] = journeyLabels[lang];
    const action = (view, label) => `<a class="btn btn-primary" href="${esc(trustiLink(a.trustiUrl, view))}" target="_blank" rel="noopener">${esc(label)}</a>`;
    const alts = (altIds || []).map((x) => s.apps[lang].get(x) || s.apps.fr.get(x)).filter(Boolean).map((b) => {
        const bs = s.slugs.byId.get(String(b.id));
        return `<li><a href="${abs(lang, `applications/${esc(bs)}`)}">${badge(b.grade, 'sm')}${icon(b, 36, 'app-icon sm')}<span><span class="nm">${esc(s.apps.fr.get(String(b.id)).name)}</span>${b.developer ? `<small>${esc(b.developer)}</small>` : ''}</span></a></li>`;
    }).join('');

    const contestUrl = `https://github.com/notsogeek87/trusti-score/issues/new?title=${encodeURIComponent(`${t.contestSubject} : ${name}`)}`;

    const header = `        <p class="crumbs"><a href="${abs(lang)}">${t.home}</a> › <a href="${abs(lang, 'applications')}">${t.list}</a></p>
        <div class="app-head">${icon(a)}<h1>${esc(t.h1App(shortName))}</h1></div>
        <p>${esc(overview)}</p>
        <div class="actions cta-top" id="ctaTop"><a class="btn btn-primary" href="${openHref}" target="_blank" rel="noopener">${t.openTrusti}</a><a class="btn btn-ghost" href="${playHref}" target="_blank" rel="noopener">${t.installTrusti}</a></div>`;

    const sticky = `
        <div class="sticky-cta" id="stickyCta" aria-hidden="true">
            ${badge(a.grade, 'sm')}<span class="txt">${esc(t.stickyText(shortName, a.grade))}</span>
            <a class="btn btn-primary" href="${openHref}" target="_blank" rel="noopener" tabindex="-1">${t.openShort}</a>
        </div>
        <script>(function(){var b=document.getElementById('stickyCta'),c=document.getElementById('ctaTop');if(!b||!c||!('IntersectionObserver' in window))return;document.body.classList.add('has-sticky');var l=b.querySelector('a');new IntersectionObserver(function(e){var v=!e[0].isIntersecting&&e[0].boundingClientRect.top<0;b.classList.toggle('visible',v);b.setAttribute('aria-hidden',v?'false':'true');l.tabIndex=v?0:-1;}).observe(c);})();</script>`;
    const main = `        <section>
            <div class="sec-inner">
                <div class="score-line">${badge(a.grade)}<span><strong>${score ?? '?'}</strong> ${t.outOf}</span>${d.assessedAt || a.assessment?.assessedAt ? `<span class="fine">${t.assessed} ${fmtDate(d.assessedAt || a.assessment.assessedAt, lang)}</span>` : ''}</div>
                ${summary ? `<p>${esc(summary)}</p>` : ''}
                ${d.provisional || a.assessment?.provisional ? `<p class="note">${t.provisional}${d.scoreRange && !/\d+\s*\(?[A-E]\)?\s*(à|to|bis|und)\s*\d+/.test(summary) ? ' ' + t.range(d.scoreRange.min, d.scoreRange.max) : ''}</p>` : ''}
            </div>
        </section>
        <section>
            <div class="sec-inner">
                <h2>${t.facts}</h2>
                <dl class="facts">${facts}</dl>
            </div>
        </section>
        <section class="band">
            <div class="sec-inner">
                <h2>${t.criteria}</h2>
${crits}
                <p><a href="${abs(lang)}#methode">${t.method}</a> · <a href="${esc(contestUrl)}" rel="nofollow noopener" target="_blank">${t.contest}</a></p>
            </div>
        </section>
        <section>
            <div class="sec-inner wide">
                <h2>${esc(t.alternatives(shortName))}</h2>
                ${alts ? `<ul class="alts">${alts}</ul>` : altIds === null ? '' : `<p>${t.noAlt}</p>`}
                ${(alts || altIds === null) && a.trustiUrl ? `<div class="actions">
                    ${action('alternatives', seeAlternatives)}
                    ${alts && ['C', 'D', 'E'].includes(a.grade) ? action('migration', migrate) : ''}
                </div>` : ''}
                ${guide ? `<p>Guide pratique · <a href="/articles/${guide[0]}">${guide[1]}</a></p>` : ''}
                <details class="citation">
                    <summary>${t.cite}</summary>
                    <p>TrustiScore — <a href="${pageUrl(lang, pathRel)}">${esc(name)}</a> · ${esc(status)} ${esc(rating)}${assessed ? ' · ' + t.assessed + ' ' + fmtDate(assessed, lang) : ''}</p>
                    <p>${pageUrl(lang, pathRel)} · <a href="/donnees-ouvertes" hreflang="fr">CC BY 4.0 (FR)</a></p>
                </details>
                <p class="fine">${t.attribution} <a href="${abs(lang, 'developpeurs')}">${t.api}</a></p>
            </div>
        </section>${sticky}`;

    const jsonLd = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'SoftwareApplication', name: shortName, description: snippet,
                ...(name !== shortName ? { alternateName: name } : {}),
                '@id': pageUrl(lang, pathRel) + '#app', url: `${SITE}/${T[lang].prefix}${pathRel}`,
                ...(a.developer ? { author: { '@type': 'Organization', name: decode(a.developer) } } : {}),
                ...(safeUrl(a.icon) ? { image: a.icon } : {}),
                ...(a.links?.playStore || a.links?.appStore ? { operatingSystem: [a.links?.playStore && 'Android', a.links?.appStore && 'iOS'].filter(Boolean).join(', ') } : {}),
                review: Number.isFinite(score) ? {
                    inLanguage: lang,
                    '@type': 'Review',
                    author: { '@type': 'Organization', name: 'TrustiScore', url: `${SITE}/` },
                    ...(d.assessedAt ? { datePublished: d.assessedAt } : {}),
                    reviewBody: summary || undefined,
                    reviewRating: { '@type': 'Rating', ratingValue: score, bestRating: 100, worstRating: 0 },
                } : undefined,
            },
            {
                '@type': 'WebPage', url: pageUrl(lang, pathRel), inLanguage: lang,
                isBasedOn: { '@id': SITE + '/donnees-ouvertes#dataset' },
                name: t.titleApp(shortName, a.grade), description: snippet,
                isPartOf: { '@id': SITE + '/#website' },
                mainEntity: { '@id': pageUrl(lang, pathRel) + '#app' },
                publisher: { '@id': SITE + '/#org', '@type': 'Organization', name: 'TrustiScore', url: SITE + '/' },
            },
            {
                '@type': 'BreadcrumbList', itemListElement: [
                    { '@type': 'ListItem', position: 1, name: t.home, item: pageUrl(lang) },
                    { '@type': 'ListItem', position: 2, name: t.list, item: pageUrl(lang, 'applications') },
                    { '@type': 'ListItem', position: 3, name: shortName },
                ],
            },
        ],
    };
    const og = `${SITE}/assets/og-image${lang === 'fr' ? '' : `-${lang}`}.png`;
    return layout({ lang, title: t.titleApp(shortName, a.grade), description: snippet, canonicalPath: `${T[lang].prefix}${pathRel}`, alternatesPath: pathRel, robots, ogImage: og, jsonLd, header, main });
}

function renderList(s, lang, robots) {
    const t = T[lang];
    const all = s.list.map((id) => s.apps[lang].get(id) || s.apps.fr.get(id));
    const groups = GRADES.map((g) => {
        const items = all.filter((a) => a.grade === g).sort((x, y) => decode(s.apps.fr.get(String(x.id)).name).localeCompare(decode(s.apps.fr.get(String(y.id)).name), 'fr', { sensitivity: 'base' }));
        if (!items.length) return '';
        const li = items.map((a) => `<li><a href="${abs(lang, `applications/${esc(s.slugs.byId.get(String(a.id)))}`)}" data-n="${esc(decode(s.apps.fr.get(String(a.id)).name).toLowerCase())}">${icon(a, 32, 'app-icon sm')}<span><span class="nm">${esc(s.apps.fr.get(String(a.id)).name)}</span>${lang === 'fr' && a.category ? `<small>${esc(a.category)}</small>` : a.developer ? `<small>${esc(a.developer)}</small>` : ''}</span></a></li>`).join('');
        return `        <section class="grade-group" id="note-${g.toLowerCase()}">
            <div class="sec-inner wide">
                <h2>${badge(g, 'sm')} ${t.gradeHead[g]} <span class="fine">(${items.length} ${t.apps})</span></h2>
                <ul class="app-list">${li}</ul>
            </div>
        </section>`;
    }).join('\n');
    const n = all.length;
    const header = `        <p class="crumbs"><a href="${abs(lang)}">${t.home}</a></p>
        <h1>${t.listH1}</h1>
        <p>${esc(t.listIntro(n))}</p>`;
    const main = `        <section>
            <div class="sec-inner wide">
                <label class="fine" for="flt">${t.filter}</label><br>
                <input id="flt" class="filter" type="search" autocomplete="off">
                <p>${GRADES.map((g) => `<a href="#note-${g.toLowerCase()}">${t.gradeHead[g]}</a>`).join(' · ')}</p>
            </div>
        </section>
${groups}`;
    const filterJs = `
    <script>document.addEventListener('DOMContentLoaded',function(){var f=document.getElementById('flt');if(!f)return;f.addEventListener('input',function(){var q=f.value.trim().toLowerCase();document.querySelectorAll('.app-list a').forEach(function(a){a.parentNode.hidden=q&&a.getAttribute('data-n').indexOf(q)<0;});});});</script>`;
    const jsonLd = {
        '@context': 'https://schema.org', '@type': 'CollectionPage', name: t.listH1, url: pageUrl(lang, 'applications'), inLanguage: lang,
        isPartOf: { '@id': SITE + '/#website', '@type': 'WebSite', name: 'TrustiScore', url: `${SITE}/` },
        mainEntity: { '@type': 'ItemList', numberOfItems: n },
    };
    const og = `${SITE}/assets/og-image${lang === 'fr' ? '' : `-${lang}`}.png`;
    return layout({ lang, title: t.listTitle, description: clip(t.listDesc(n), 158), canonicalPath: `${T[lang].prefix}applications`, alternatesPath: 'applications', robots, ogImage: og, jsonLd, header, main, extraHead: filterJs });
}

function renderSitemap(s) {
    const alt = (rest) => [...LANGS.map((l) => [l, l]), ['x-default', 'fr']].map(([hl, l]) => `    <xhtml:link rel="alternate" hreflang="${hl}" href="${pageUrl(l, rest)}"/>`).join('\n');
    const entry = (rest, lastmod) => LANGS.map((l) => `  <url>\n    <loc>${pageUrl(l, rest)}</loc>\n${lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : ''}${alt(rest)}\n  </url>`).join('\n');
    const latest = (a) => [a.updatedAt, a.assessmentDetail?.assessedAt, a.assessment?.assessedAt].map((x) => Date.parse(x)).filter((x) => !Number.isNaN(x)).sort().pop();
    const day = (ms) => (Number.isFinite(ms) ? new Date(ms).toISOString().slice(0, 10) : '');
    const apps = s.list.map((id) => s.apps.fr.get(id));
    const newest = Math.max(...apps.map(latest).filter(Boolean));
    return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entry('applications', day(newest))}
${apps.map((a) => entry(`applications/${s.slugs.byId.get(String(a.id))}`, day(latest(a)))).join('\n')}
</urlset>
`;
}

// ---------------------------------------------------------------- routes
// Sélection éditoriale parmi les dix premiers du classement de popularité Trusti.
// Seuls les identifiants présents dans le catalogue public sont affichés.
const featured = [
    ['whatsapp', 'WhatsApp'], ['google-chrome', 'Google Chrome'], ['facebook', 'Facebook'],
    ['youtube', 'YouTube'], ['instagram', 'Instagram'], ['gmail', 'Gmail'], ['chatgpt', 'ChatGPT'],
];
const brandNames = new Map(featured);

function latestArticles(publicDir) {
    const file = path.join(publicDir, 'articles/index.html');
    if (!fs.existsSync(file)) return [];
    const cards = fs.readFileSync(file, 'utf8').matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/g);
    const articles = [];
    for (const [, card] of cards) {
        const date = card.match(/<time datetime="(\d{4}-\d\d-\d\d)"/)?.[1];
        const link = card.match(/<h2>\s*<a href="(\/articles\/[a-z0-9-]+)">([^<]+)<\/a>/);
        if (date && link) articles.push({ date, url: link[1], title: link[2] });
    }
    return articles.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
}

function mountHomes(app, publicDir, send) {
    const articles = latestArticles(publicDir);
    for (const lang of LANGS) {
        const file = path.join(publicDir, T[lang].prefix, 'index.html');
        if (!fs.existsSync(file)) continue;
        const news = articles.map(({ date, url, title }) => {
            const day = new Date(date).toLocaleDateString(LOCALE[lang], { dateStyle: 'medium', timeZone: 'UTC' });
            return `<li><a href="${url}" hreflang="fr"><time datetime="${date}">${day}</time><span lang="fr">${esc(title)}</span></a></li>`;
        }).join('');
        const itemList = {
            '@context': 'https://schema.org', '@type': 'ItemList',
            itemListElement: articles.map((article, i) => ({
                '@type': 'ListItem', position: i + 1, name: decode(article.title), url: SITE + article.url,
            })),
        };
        const template = fs.readFileSync(file, 'utf8')
            .replace('<!-- latest-articles -->', () => `<ul>${news}</ul>`)
            .replace('</head>', () => `<script type="application/ld+json">${JSON.stringify(itemList).replace(/</g, '\\u003c')}</script>\n</head>`);
        const home = abs(lang);
        app.get(home, (req, res, next) => {
            if (req.path !== home) return next(); // laisser express.static gérer /en → /en/
            void data();
            const links = featured.filter(([slug]) => store?.slugs.bySlug.has(slug))
                .map(([slug, name]) => `<li><a href="${abs(lang, 'applications/' + slug)}">${name}</a></li>`).join('');
            const count = store ? ` (${store.list.length})` : '';
            const html = template.replace('<!-- popular-apps -->', `<ul>${links}</ul>`)
                .replace(/(<a class="catalog-total"[^>]*>[^<]+)<\/a>/, `$1${count}</a>`);
            send(res, html, store ? PAGE_MAX_AGE : 10);
        });
    }
}

function redirectCanonical(req, res, target) {
    const query = req.originalUrl.indexOf('?');
    return res.redirect(301, target + (query < 0 ? '' : req.originalUrl.slice(query)));
}

/**
 * Monte les routes des fiches. L'indexation suit celle de la page d'accueil :
 * tant que index.html est en noindex, les fiches le sont aussi.
 */
export function mountAppPages(app, publicDir) {
    // Les guides ne bloquent pas sur l’API au démarrage ou pendant une panne.
    // Sans cache, Express sert l’instantané daté embarqué dans le site.
    app.get('/articles/notes.json', (_req, res, next) => {
        if (!store) {
            // Le chargement initial est lancé ci-dessous. En cas d’échec, limiter
            // les reprises déclenchées par l’article à une toutes les cinq minutes.
            if (Date.now() - lastFullLoad >= POLL_EVERY) void data();
            res.set('Cache-Control', 'public, max-age=60');
            return next();
        }
        void data();
        const apps = Array.from(store.apps.fr, ([id, app]) => ({ id, grade: app.grade }));
        res.set('Cache-Control', `public, max-age=${PAGE_MAX_AGE}`).json({ source: 'catalogue', apps });
    });
    const labels = criteriaLabels(publicDir);
    const robots = () => {
        try { return /<meta name="robots" content="[^"]*noindex/.test(fs.readFileSync(path.join(publicDir, 'index.html'), 'utf8')) ? 'noindex, nofollow' : 'index, follow'; } catch { return 'noindex, nofollow'; }
    };
    const ROBOTS = robots();
    const send = (res, html, maxAge = PAGE_MAX_AGE) => res.set('Cache-Control', `public, max-age=${maxAge}`).type('html').send(html);
    const unavailable = (res, lang) => res.status(503).set('Retry-After', '300').type('html').send(`<!DOCTYPE html><html lang="${lang}"><head><meta charset="UTF-8"><meta name="robots" content="noindex"><title>TrustiScore</title><link rel="stylesheet" href="/assets/trusti.css"></head><body><main class="container"><p>${T[lang].unavailable}</p><p><a href="/">TrustiScore</a></p></main></body></html>`);

    const snapshot = new URL('./catalogue.json', import.meta.url);
    if (!process.env.TRUSTI_PUBLIC_API && fs.existsSync(snapshot)) {
        try { store = readSnapshot(snapshot); }
        catch (e) { console.warn('Catalogue embarqué ignoré', e.message); }
    }
    // Chargement initial en arrière-plan, sans bloquer le démarrage.
    data().catch(() => {});
    setInterval(() => { poll(); }, POLL_EVERY).unref();

    mountHomes(app, publicDir, send);

    // Seules les pages publiques du sitemap ont des alias HTML à normaliser.
    const sitemap = path.join(publicDir, 'sitemap.xml');
    if (fs.existsSync(sitemap)) {
        const aliases = new Map();
        const xml = fs.readFileSync(sitemap, 'utf8');
        for (const [, url] of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
            const { pathname: target, origin } = new URL(url);
            if (origin !== SITE || target.startsWith('//')) continue;
            const base = target.endsWith('/') ? target + 'index' : target;
            aliases.set(base + '.html', target);
            if (target.endsWith('/')) aliases.set(base, target);
            else aliases.set(target + '/', target);
        }
        for (const alias of ['/articles/index', '/articles/index.html']) aliases.set(alias, '/articles');
        app.get([...aliases.keys()], (req, res, next) => {
            const target = aliases.get(req.path);
            return target ? redirectCanonical(req, res, target) : next();
        });
    }

    for (const lang of LANGS) {
        const prefix = lang === 'fr' ? '' : `/${lang}`;
        app.get(`${prefix}/applications/`, (req, res, next) => (req.path.endsWith('/') ? redirectCanonical(req, res, `${prefix}/applications`) : next()));
        app.get(`${prefix}/applications`, async (req, res, next) => {
            try { const s = await data(); if (!s) return unavailable(res, lang); send(res, renderList(s, lang, ROBOTS)); } catch (e) { next(e); }
        });
        app.get(`${prefix}/applications/:slug`, async (req, res, next) => {
            try {
                const s = await data();
                if (!s) return unavailable(res, lang);
                const raw = String(req.params.slug);
                let id = s.slugs.bySlug.get(raw);
                if (!id) {
                    // Ancien lien par identifiant ou adresse en majuscules : redirection vers l'adresse canonique.
                    const slug = s.slugs.byId.get(raw) || (s.slugs.bySlug.has(raw.toLowerCase()) ? raw.toLowerCase() : null);
                    if (slug) return redirectCanonical(req, res, `${prefix}/applications/${slug}`);
                    return next();   // → page 404
                }
                const canonical = `${prefix}/applications/${s.slugs.byId.get(id)}`;
                if (req.path !== canonical) return redirectCanonical(req, res, canonical);
                const alt = await alternatives(s, id, lang);
                send(res, renderApp(s, id, lang, alt, labels, ROBOTS));
            } catch (e) { next(e); }
        });
    }
    app.get('/sitemap-applications.xml', async (req, res, next) => {
        try { const s = await data(); if (!s) return res.status(503).set('Retry-After', '300').end(); res.set('Cache-Control', 'public, max-age=3600').type('application/xml').send(renderSitemap(s)); } catch (e) { next(e); }
    });
}
