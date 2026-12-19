const FishingExtraction = (() => {
  const fishSpecies = [
    { canonical:'Pikė', aliases:['pike','northern pike','hecht','szczupak','lydek','lydeka','lydekom','lydėka','esocidae'] },
    { canonical:'Ešerys', aliases:['perch','barsch','okoń','eszery','eserys','ešerys','barsch'] },
    { canonical:'Starkis', aliases:['zander','pikeperch','zander','sander','sandra','sšandras','sudakas','sudak'] },
    { canonical:'Karpis', aliases:['carp','koi','karp','karpis','karpien','karpiai','karpy','karpė'] },
    { canonical:'Lydeka', aliases:['pike','šukur','lydek','lydėk'] },
    { canonical:'Karšis', aliases:['bream','brassen','leszcz','plakis','karšis','karsis','brasamas'] },
    { canonical:'Šamas', aliases:['catfish','wels','sum','sumas','šamas','šamasas','silure'] },
    { canonical:'Upėtakis', aliases:['trout','forel','pstrąg','pstrag','upėtakis','upetakis','rainbow trout','upėtakiai'] },
    { canonical:'Lašiša', aliases:['salmon','atlantic salmon','losos','laxis','lašiša','lasisa','łosoś'] },
    { canonical:'Lynas', aliases:['tench','schleie','lin','linas','lynas','linas'] },
    { canonical:'Kuojų šeima', aliases:['roach','rudd','dace','kleń','kuoja','kuojas','plötze','plaušikas'] },
    { canonical:'Sterkas', aliases:['asp','rapfen','boleń','sterkas','burbulas'] },
    { canonical:'Vėgėlė', aliases:['burbot','eelpout','miętus','vegele','vėgėlė'] }
  ];

  const techniques = [
    { canonical:'Spiningavimas', aliases:['spinning','spiningas','spiningavimas','wędkarstwo spinningowe','spinn'] },
    { canonical:'Feederis', aliases:['feeder','feedery','feeder fishing','method feeder','metod feeder'] },
    { canonical:'Plūdinė žūklė', aliases:['float fishing','float','plūdinė','pludine','plūdė','pływak','bobber'] },
    { canonical:'Karpinė žūklė', aliases:['carp fishing','karpinė','karpine','karpių žūklė','karpiu zukle','carp rig'] },
    { canonical:'Muselinė žūklė', aliases:['fly fishing','fly','museline','muselinis','muselinė','muchowe'] },
    { canonical:'Po ledu', aliases:['ice fishing','icefishing','po ledu','ledas','zimowe pojezierza','zimowa'] },
    { canonical:'Trolingas', aliases:['trolling','trollingas','trolingas','downrigger','trolių'] },
    { canonical:'Paprastoji dugninė žūklė', aliases:['bottom fishing','bottom','dugninė','dugnine','gruntowa','groundbait'] }
  ];

  const equipmentTerms = [
    'bait','masalas','kukurūzas','kukuruzas','boiliai','boilie','pellet','pelletai','plaukis','plūdas','pludas',
    'blizgė','blizge','spinner','vobleris','wobbler','crankbait','jig','jigas','guminukas','gumė','twister',
    'valas','pavadėlis','pavadelis','šėrykla','serykl','hook','kabliukas','kabliukai','žvejybinė meškerė','meskere',
    'spiningas','feederiai','karbina','leader','fluorocarbon'
  ];

  const countryTerms = [
    ['Lietuva','Lithuania','Litwa','Latvia'], ['Latvija','Latvia','Letonia','Łotwa'], ['Lenkija','Poland','Polska','Polen'],
    ['Estija','Estonia','Eesti'], ['Vokietija','Germany','Deutschland','Niemcy'], ['Švedija','Sweden','Sverige','Szwecja']
  ];

  function normalize(value) {
    return String(value || '').toLocaleLowerCase('lt-LT').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  }

  function unique(values) {
    return [...new Set(values.filter(Boolean))];
  }

  function findTerms(text, dictionary, canonicalKey) {
    const found = [];
    const normalizedText = normalize(text);
    for (const item of dictionary) {
      if (item.aliases.some(alias => {
        const needle = normalize(alias);
        return needle && normalizedText.includes(needle);
      })) found.push(item[canonicalKey]);
    }
    return unique(found);
  }

  function extractSpecies(text) {
    return findTerms(text, fishSpecies, 'canonical');
  }

  function extractTechniques(text) {
    return findTerms(text, techniques, 'canonical');
  }

  function extractEquipment(text) {
    const normalizedText = normalize(text);
    return unique(equipmentTerms.filter(term => normalizedText.includes(normalize(term))));
  }

  function extractNumbers(text) {
    const catchInfo = [];
    const patterns = [
      /(\d+(?:[.,]\d+)?)\s*(kg|kilogram(?:ai|as|ų)?)/gi,
      /(\d+(?:[.,]\d+)?)\s*(cm|centimetr(?:ai|as|ų)?)/gi,
      /pagaut[a-z]*\s*(\d+)\s*(?:žuv(?:is|ų|i|ies)|fish)/gi,
      /(\d+)\s*(?:fish|žuv(?:is|ų|i)|ryb)/gi
    ];
    for (const pattern of patterns) {
      let match;
      while ((match = pattern.exec(text)) !== null) {
        catchInfo.push(match[0]);
      }
    }
    return unique(catchInfo);
  }

  function extractDates(text) {
    const iso = [];
    let match;
    const isoPattern = /\b(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/g;
    while ((match = isoPattern.exec(text)) !== null) {
      const date = `${match[1]}-${match[2].padStart(2,'0')}-${match[3].padStart(2,'0')}`;
      if (!Number.isNaN(new Date(date).getTime())) iso.push(date);
    }

    const lithuanian = [];
    const monthNames = { 'sausio':'01','vasario':'02','kovo':'03','balandžio':'04','balandzio':'04','gegužės':'05','geguzes':'05','birželio':'06','birzelio':'06','liepos':'07','rugpjūčio':'08','rugpjucio':'08','rugsėjo':'09','rugsejo':'09','spalio':'10','lapkričio':'11','lapkricio':'11','gruodžio':'12','gruodzio':'12' };
    const dmyPattern = /\b(\d{1,2})\s+(sausio|vasario|kovo|balandžio|balandzio|gegužės|geguves|birželio|birzelio|liepos|rugpjūčio|rugpjucio|rugsėjo|rugsejo|spalio|lapkričio|lapkricio|gruodžio|gruodzio)\s+(20\d{2})\b/gi;
    while ((match = dmyPattern.exec(text)) !== null) {
      const normalizedMonth = normalize(match[2]);
      const month = monthNames[match[2].toLowerCase()] || monthNames[normalizedMonth];
      if (month) lithuanian.push(`${match[3]}-${month}-${match[1].padStart(2,'0')}`);
    }

    return unique([...iso, ...lithuanian]);
  }

  function extractConditions(text) {
    const conditions = {};
    const normalized = normalize(text);

    const weatherMatch = text.match(/(?:oras|weather|pogoda)\s*:?\s*([^\n.,]{2,50})/i);
    if (weatherMatch) conditions.weather = weatherMatch[1].trim();

    const tempMatch = text.match(/(?:air|oro|powietrza)\s*(?:temperatūr|temp|temperatur)[a-z]*\s*(?:was)?[:\s]*([+-]?\d{1,2}(?:[.,]\d+)?)\s*[°]?\s*C/gi);
    if (tempMatch) conditions.airTemperature = unique(tempMatch.map(value => value.trim()));

    const waterTempMatch = text.match(/(?:vandens|water|wody)\s*(?:temperatūr|temp|temperatur)[a-z]*\s*:?\s*([+-]?\d{1,2}(?:[.,]\d+)?)\s*[°]?\s*C/gi);
    if (waterTempMatch) conditions.waterTemperature = unique(waterTempMatch.map(value => value.trim()));

    const windMatch = text.match(/(?:vėjas|vejas|wind|wiatr)\s*:?\s*([^\n.,]{2,60})/i);
    if (windMatch) conditions.wind = windMatch[1].trim();

    if (/(clear|giedra|bezchmurn)/.test(normalized)) conditions.weather = conditions.weather || 'Giedra';
    if (/(rain|lietus|deszcz)/.test(normalized)) conditions.weather = conditions.weather || 'Lietus';
    if (/(cloud|debesuota|pochmurno)/.test(normalized)) conditions.weather = conditions.weather || 'Debesuota';

    const levels = text.match(/(?:vandens lygis|water level|poziom wody)[^\n.,]{0,40}/gi);
    if (levels) conditions.waterLevel = unique(levels);

    const clarity = text.match(/(?:vandens skaidrumas|water clarity|clear water|przeźroczystość|przezroczystosc)[^\n.,]{0,40}/gi);
    if (clarity) conditions.waterClarity = unique(clarity);

    const seasonMatch = normalized.match(/(pavasari|vasar[a-z]*|ruden[a-z]*|ziem[a-z]*|spring|summer|autumn|fall|winter)/);
    if (seasonMatch) conditions.season = seasonMatch[1];

    if (/(rytas|morning|ranek|rano)/.test(normalized)) conditions.timeOfDay = 'Rytas';
    else if (/(popietė|popiete|afternoon|po południu)/.test(normalized)) conditions.timeOfDay = 'Popietė';
    else if (/(vakara[s]*|evening|wieczór|wieczor)/.test(normalized)) conditions.timeOfDay = 'Vakaras';
    else if (/(naktis|night|noc|naktį)/.test(normalized)) conditions.timeOfDay = 'Naktis';

    return conditions;
  }

  function extractCountries(text) {
    const normalized = normalize(text);
    const found = [];
    for (const group of countryTerms) {
      if (group.some(alias => normalized.includes(normalize(alias)))) found.push(group[0]);
    }
    return unique(found);
  }

  function extractEvidence(text, species, techniques, dates) {
    const evidence = [];
    const terms = [...species, ...techniques, ...dates];
    for (const line of text.split(/\n+/)) {
      const normalized = normalize(line);
      if (terms.some(term => normalized.includes(normalize(term)))) evidence.push(line.trim().slice(0,260));
      if (evidence.length >= 8) break;
    }
    return evidence;
  }

  function sanitizeHtml(html) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(String(html || ''), 'text/html');
    doc.querySelectorAll([
      'script','style','noscript','iframe','object','embed','svg','form','button','input','textarea',
      'nav','header','footer','aside','advertisement','[role="navigation"]','[aria-hidden="true"]',
      '.advert','.advertisement','.ads','.ad','.cookie','.newsletter','.related','[class*="share"]','[class*="social"]'
    ].join(',')).forEach(node => node.remove());
    doc.querySelectorAll('*').forEach(node => {
      [...node.attributes].forEach(attribute => {
        if (/^on/i.test(attribute.name) || /^(javascript|data):/i.test(attribute.value)) node.removeAttribute(attribute.name);
      });
    });
    return doc;
  }

  function htmlToText(html) {
    const doc = sanitizeHtml(html);
    const articleRoot = doc.querySelector('article') || doc.querySelector('main') || doc.querySelector('[role="main"]') || doc.body;
    return (articleRoot?.innerText || articleRoot?.textContent || '')
      .replace(/\u00a0/g,' ')
      .replace(/[ \t]+\n/g,'\n')
      .replace(/\n{3,}/g,'\n\n')
      .trim();
  }

  function findPublicationDate(doc, text) {
    if (doc) {
      const selectors = [
        'meta[property="article:published_time"]','meta[name="publish-date"]','meta[name="date"]',
        'meta[itemprop="datePublished"]','time[datetime]'
      ];
      for (const selector of selectors) {
        const node = doc.querySelector(selector);
        const value = node?.getAttribute('content') || node?.getAttribute('datetime') || node?.textContent;
        const match = String(value || '').match(/20\d{2}[-/.]\d{1,2}[-/.]\d{1,2}/);
        if (match) return match[0].replace(/\//g,'-').replace(/(\d{4})-(\d{1,2})-(\d{1,2})/, (_,y,m,d) => `${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`);
      }
    }
    const dates = extractDates(text);
    return dates[0] || '';
  }

  async function fingerprint(text) {
    const normalized = normalize(text).replace(/\s+/g,' ').trim();
    if (window.crypto?.subtle) {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(normalized));
      return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2,'0')).join('');
    }
    let hash = 2166136261;
    for (let i=0;i<normalized.length;i++) {
      hash ^= normalized.charCodeAt(i);
      hash = Math.imul(hash,16777619);
    }
    return (hash >>> 0).toString(16);
  }

  function analyze(text, doc, publicationDate) {
    const cleanText = String(text || '').replace(/\r/g,'').trim();
    const species = extractSpecies(cleanText);
    const techniques = extractTechniques(cleanText);
    const equipment = extractEquipment(cleanText);
    const conditions = extractConditions(cleanText);
    const dates = extractDates(cleanText);
    const countries = extractCountries(cleanText);
    const catchInfo = extractNumbers(cleanText);
    const evidence = extractEvidence(cleanText, species, techniques, dates);
    const coordinates = FishingGeo.parseCoordinates(cleanText);

    return {
      species, techniques, equipment, conditions, dates,
      countries, catchInfo, evidence, coordinates,
      publicationDate: publicationDate || findPublicationDate(doc, cleanText)
    };
  }

  return { analyze, sanitizeHtml, htmlToText, fingerprint, extractDates, extractSpecies, extractTechniques, extractEquipment, findPublicationDate };
})();
