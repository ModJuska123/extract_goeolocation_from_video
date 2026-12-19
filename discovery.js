const FishingArticleDiscovery = (() => {
  const ENABLED_KEY = 'fishingArticleDiscovery.enabled';
  const SITES = [
    'kibkit.lt',
    'zvejotribuna.lt',
    'fishsurfing.com',
    'fishbrain.com',
    'breambandits.eu'
  ];

  const categories = {
    blogs: {
      lt: 'žūklės tinklaraštis straipsnis',
      en: 'fishing blog article',
      pl: 'blog wędkarski artykuł',
      lv: 'makšķerēšanas emuārs raksts'
    },
    forums: {
      lt: 'žvejų forumas diskusija',
      en: 'fishing forum discussion',
      pl: 'forum wędkarskie dyskusja',
      lv: 'makšķerēšanas forums diskusija'
    },
    reports: {
      lt: 'žūklės ataskaita rezultatai',
      en: 'fishing report catch results',
      pl: 'raport wędkarski połowy',
      lv: 'makšķerēšanas pārskats nozveja'
    },
    locations: {
      lt: 'žūklės vieta ežeras upė',
      en: 'fishing location lake river',
      pl: 'wędkarskie miejsce jezioro rzeka',
      lv: 'makšķerēšanas vieta ezers upe'
    },
    species: {
      lt: 'žuvys sugavimas laimikis',
      en: 'fish species catch',
      pl: 'gatunki ryb połowy',
      lv: 'zivju sugas nozveja'
    },
    techniques: {
      lt: 'žūklės būdas technika',
      en: 'fishing technique method',
      pl: 'technika wędkarska metoda',
      lv: 'makšķerēšanas tehnika metode'
    },
    recent: {
      lt: 'nauja žūklės patirtis sugavimai',
      en: 'recent fishing experience catch',
      pl: 'najnowsze doświadczenie wędkarskie',
      lv: 'jaunākā makšķerēšanas pieredze'
    }
  };

  const seasonTerms = {
    lt: { spring:'pavasaris', summer:'vasara', autumn:'ruduo', winter:'žiema' },
    en: { spring:'spring', summer:'summer', autumn:'autumn', winter:'winter' },
    pl: { spring:'wiosna', summer:'lato', autumn:'jesień', winter:'zima' },
    lv: { spring:'pavasaris', summer:'vasara', autumn:'rudens', winter:'ziema' }
  };

  const speciesTerms = {
    lt: {
      'Pikė':'lydeka', 'Ešerys':'ešerys', 'Starkis':'starkis', 'Karpis':'karpis',
      'Lydeka':'lydeka', 'Karšis':'karšis', 'Šamas':'šamas', 'Upėtakis':'upėtakis',
      'Lašiša':'lašiša', 'Lynas':'lynas'
    },
    en: {
      'Pikė':'pike', 'Ešerys':'perch', 'Starkis':'zander', 'Karpis':'carp',
      'Lydeka':'pike', 'Karšis':'bream', 'Šamas':'catfish', 'Upėtakis':'trout',
      'Lašiša':'salmon', 'Lynas':'tench'
    },
    pl: {
      'Pikė':'szczupak', 'Ešerys':'okoń', 'Starkis':'sandacz', 'Karpis':'karp',
      'Lydeka':'szczupak', 'Karšis':'leszcz', 'Šamas':'sum', 'Upėtakis':'pstrąg',
      'Lašiša':'łosoś', 'Lynas':'lin'
    },
    lv: {
      'Pikė':'līdaka', 'Ešerys':'asaris', 'Starkis':'zandarts', 'Karpis':'karpa',
      'Lydeka':'līdaka', 'Karšis':'plaudis', 'Šamas':'sams', 'Upėtakis':'forele',
      'Lašiša':'lasis', 'Lynas':'līnis'
    }
  };

  const techniqueTerms = {
    lt: value => value,
    en: value => ({
      'Spiningavimas':'spinning',
      'Feederis':'feeder fishing',
      'Plūdinė žūklė':'float fishing',
      'Karpinė žūklė':'carp fishing',
      'Muselinė žūklė':'fly fishing',
      'Po ledu':'ice fishing',
      'Trolingas':'trolling',
      'Paprastoji dugninė žūklė':'bottom fishing'
    })[value] || value,
    pl: value => ({
      'Spiningavimas':'spinning',
      'Feederis':'feeder',
      'Plūdinė žūklė':'wędkarstwo z pływakiem',
      'Karpinė žūklė':'wędkarstwo karpiowe',
      'Muselinė žūklė':'wędkarstwo muchowe',
      'Po ledu':'połów pod lodem',
      'Trolingas':'troliing',
      'Paprastoji dugninė žūklė':'wędkarstwo gruntowe'
    })[value] || value,
    lv: value => ({
      'Spiningavimas':'spinnings',
      'Feederis':'feeder makšķerēšana',
      'Plūdinė žūklė':'peldošā makšķerēšana',
      'Karpinė žūklė':'karpu makšķerēšana',
      'Muselinė žūklė':'mucu makšķerēšana',
      'Po ledu':'makšķerēšana zem ledus',
      'Trolingas':'troļļošana',
      'Paprastoji dugninė žūklė':'grunt makšķerēšana'
    })[value] || value
  };

  let enabled = true;
  let currentResults = [];

  function $(id) {
    return document.getElementById(id);
  }

  function getEnabled() {
    try {
      const saved = localStorage.getItem(ENABLED_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  }

  function setEnabled(value) {
    enabled = value;
    try {
      localStorage.setItem(ENABLED_KEY, String(value));
    } catch {
      // The module remains usable even if settings storage is unavailable.
    }
    updateVisibility();
  }

  function updateVisibility() {
    const nav = document.querySelector('.discovery-nav');
    const content = $('discoveryContent');
    const toggle = $('discoveryEnabledToggle');
    const settingsToggle = $('settingsDiscoveryToggle');
    const saveCard = $('discoverySaveCard');

    if (nav) nav.hidden = !enabled;
    if (content) content.classList.toggle('discovery-disabled', !enabled);
    if (toggle) toggle.checked = enabled;
    if (settingsToggle) settingsToggle.checked = enabled;
    if (saveCard) saveCard.classList.toggle('discovery-disabled', !enabled);

    if (!enabled) {
      document.querySelectorAll('#discoveryContent button, #discoveryContent input, #discoveryContent select')
        .forEach(element => element.disabled = true);
      if (saveCard) {
        saveCard.querySelectorAll('button, input').forEach(element => element.disabled = true);
      }
    } else {
      document.querySelectorAll('#discoveryContent button, #discoveryContent input, #discoveryContent select')
        .forEach(element => element.disabled = false);
      if (saveCard) {
        saveCard.querySelectorAll('button, input').forEach(element => element.disabled = false);
      }
    }
  }

  function periodTerm(period) {
    if (!period || period === 'all') return '';
    const days = Number(period);
    if (!Number.isFinite(days) || days <= 0) return '';
    const date = new Date();
    date.setUTCDate(date.getUTCDate() - days);
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    return `after:${year}-${month}-${day}`;
  }

  function escapeHtml(value) {
    return String(value || '')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  function validateHttpUrl(value) {
    try {
      const url = new URL(value);
      return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
    } catch {
      return '';
    }
  }

  function buildQuery() {
    if (!enabled) return null;

    const language = $('discoveryLanguage').value;
    const country = $('discoveryCountry').value;
    const location = $('discoveryLocation').value.trim();
    const species = $('discoverySpecies').value;
    const technique = $('discoveryTechnique').value;
    const category = $('discoveryCategory').value;
    const period = $('discoveryPeriod').value;
    const season = $('discoverySeason').value;

    const parts = [];
    parts.push(categories[category]?.[language] || categories.blogs[language]);

    if (location) parts.push(location);
    if (species) parts.push(speciesTerms[language]?.[species] || species);
    if (technique) parts.push(techniqueTerms[language]?.(technique) || technique);
    if (country) parts.push(country);
    if (season) parts.push(seasonTerms[language]?.[season] || season);

    const periodTermValue = periodTerm(period);
    if (periodTermValue) parts.push(periodTermValue);

    const domainQuery = `(${SITES.map(site => `site:${site}`).join(' OR ')})`;
    parts.push(domainQuery);

    return {
      query: parts.join(' ').replace(/\s+/g, ' ').trim(),
      language,
      country,
      location,
      species,
      technique,
      category,
      period,
      season
    };
  }

  function searchUrl(engine, query) {
    if (engine === 'bing') {
      const language = $('discoveryLanguage').value;
      const bingLanguages = { lt:'lt-LT', en:'en-US', pl:'pl-PL', lv:'lv-LV' };
      return `https://www.bing.com/search?q=${encodeURIComponent(query)}&setlang=${encodeURIComponent(bingLanguages[language] || 'en-US')}`;
    }
    const language = $('discoveryLanguage').value;
    const googleLanguages = { lt:'lang_lt', en:'lang_en', pl:'lang_pl', lv:'lang_lv' };
    return `https://www.google.com/search?q=${encodeURIComponent(query)}&hl=${encodeURIComponent(language)}&lr=${encodeURIComponent(googleLanguages[language] || 'lang_en')}`;
  }

  function categoryLabel(category) {
    const labels = {
      blogs: 'A. Žūklės tinklaraščiai',
      forums: 'B. Žvejų forumai',
      reports: 'C. Žūklės ataskaitos',
      locations: 'D. Žūklės vietos',
      species: 'E. Žuvys ir sugavimai',
      techniques: 'F. Žūklės būdai',
      recent: 'G. Naujausios žvejybinės patirtys'
    };
    return labels[category] || category;
  }

  function renderResults() {
    const container = $('discoveryResults');
    if (!currentResults.length) {
      container.innerHTML = '<div class="empty-state">Paieškos dar negeneruotos.</div>';
      return;
    }

    container.innerHTML = currentResults.map((result, index) => `
      <article class="list-row discovery-result" data-index="${index}">
        <div>
          <strong>${escapeHtml(result.query)}</strong>
          <small>${escapeHtml(result.engineLabel)} • ${escapeHtml(categoryLabel(result.category))}</small>
        </div>
        <div><small>Kalba</small>${escapeHtml(result.language)}</div>
        <div><small>Vieta</small>${escapeHtml(result.location || 'Nenurodyta')}</div>
        <div><small>Laikotarpis</small>${escapeHtml(result.periodLabel)}</div>
        <div><small>Parametrai</small>${escapeHtml([
          result.country ? `Šalis: ${result.country}` : '',
          result.location ? `Vieta: ${result.location}` : '',
          result.species ? `Žuvys: ${result.species}` : '',
          result.technique ? `Būdas: ${result.technique}` : '',
          result.season ? `Sezonas: ${result.season}` : ''
        ].filter(Boolean).join(' • ') || 'Nenurodyta')}</div>
        <div class="row-actions">
          <a class="secondary" href="${escapeHtml(result.url)}" target="_blank" rel="noopener noreferrer">Atverti paiešką</a>
        </div>
      </article>
    `).join('');
  }

  function periodLabel(period) {
    const labels = {
      '': 'Visas laikas',
      '7': 'Paskutinės 7 dienos',
      '30': 'Paskutinės 30 dienų',
      '90': 'Paskutinės 90 dienų',
      all: 'Visas laikotarpis'
    };
    return labels[period] || 'Visas laikas';
  }

  function openSearches() {
    const selected = buildQuery();
    if (!selected) return;

    const engineSelection = $('discoveryEngine').value;
    const engines = engineSelection === 'both'
      ? ['google', 'bing']
      : [engineSelection];

    currentResults = [];

    engines.forEach((engine, engineIndex) => {
      const url = searchUrl(engine, selected.query);
      currentResults.push({
        ...selected,
        engine,
        engineLabel: engine === 'google' ? 'Google' : 'Bing',
        url,
        periodLabel: periodLabel(selected.period)
      });
    });

    renderResults();

    currentResults.forEach((result, index) => {
      setTimeout(() => {
        window.open(result.url, '_blank', 'noopener,noreferrer');
      }, index * 150);
    });
  }

  function clearResults() {
    currentResults = [];
    renderResults();
  }

  function sendArticleUrlToScanner() {
    const url = validateHttpUrl($('discoveryArticleUrl').value.trim());
    if (!url) {
      $('discoverySaveStatus').textContent = 'Įveskite galiojantį HTTP arba HTTPS straipsnio URL.';
      return;
    }

    const scannerView = $('scanner-view');
    const discoveryView = $('discovery-view');
    if (scannerView && discoveryView) {
      discoveryView.classList.remove('active');
      scannerView.classList.add('active');
    }

    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    const scannerNav = document.querySelector('[data-view="scanner"]');
    if (scannerNav) scannerNav.classList.add('active');

    const blogUrl = $('blogUrl');
    if (blogUrl) {
      blogUrl.value = url;
      blogUrl.focus();
      blogUrl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    $('discoverySaveStatus').textContent = 'Straipsnio URL perkeltas į Tinklaraščio skaitytuvą. Dar neišsaugotas kaip straipsnis.';
  }

  function bind() {
    $('searchFishingArticles')?.addEventListener('click', openSearches);
    $('clearDiscoveryResults')?.addEventListener('click', clearResults);
    $('sendArticleUrlToScanner')?.addEventListener('click', sendArticleUrlToScanner);
    $('discoveryEnabledToggle')?.addEventListener('change', event => setEnabled(event.target.checked));
    $('settingsDiscoveryToggle')?.addEventListener('change', event => setEnabled(event.target.checked));
  }

  function init() {
    enabled = getEnabled();
    bind();
    updateVisibility();
  }

  document.addEventListener('DOMContentLoaded', init);

  return { buildQuery, searchUrl, periodTerm, getEnabled };
})();
