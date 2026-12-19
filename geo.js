const FishingGeo = (() => {
  const localPlaces = [
    { id:'lt-lake-sartai', name:'Sartų ežeras', type:'lake', country:'Lietuva', region:'Rokiškio rajonas', lat:55.8135, lon:25.8595, source:'Built-in local dataset' },
    { id:'lt-lake-galve', name:'Galvės ežeras', type:'lake', country:'Lietuva', region:'Trakų rajonas', lat:54.6524, lon:24.9302, source:'Built-in local dataset' },
    { id:'lt-lake-plateliai', name:'Platelių ežeras', type:'lake', country:'Lietuva', region:'Plungės rajonas', lat:56.0215, lon:21.8701, source:'Built-in local dataset' },
    { id:'lt-lake-zuvintas', name:'Žuvintas', type:'lake', country:'Lietuva', region:'Alytaus rajonas', lat:54.4704, lon:23.6305, source:'Built-in local dataset' },
    { id:'lt-lake-lukstas', name:'Lūkstas', type:'lake', country:'Lietuva', region:'Telšių rajonas', lat:55.9477, lon:22.1614, source:'Built-in local dataset' },
    { id:'lt-lake-dusia', name:'Dūsia', type:'lake', country:'Lietuva', region:'Lazdijų rajonas', lat:54.3059, lon:23.7018, source:'Built-in local dataset' },
    { id:'lt-lake-metelys', name:'Metelys', type:'lake', country:'Lietuva', region:'Alytaus rajonas', lat:54.2987, lon:23.7535, source:'Built-in local dataset' },
    { id:'lt-lake-kaunas', name:'Kauno marios', type:'reservoir', country:'Lietuva', region:'Kauno rajonas', lat:54.8901, lon:24.0554, source:'Built-in local dataset' },
    { id:'lt-lake-elektrenai', name:'Elektrėnų marios', type:'reservoir', country:'Lietuva', region:'Elektrėnų savivaldybė', lat:54.7651, lon:24.7092, source:'Built-in local dataset' },
    { id:'lt-river-nemunas', name:'Nemunas', type:'river', country:'Lietuva', region:'Lietuva', lat:55.0864, lon:22.8796, source:'Built-in local dataset' },
    { id:'lt-river-neris', name:'Neris', type:'river', country:'Lietuva', region:'Lietuva', lat:54.6902, lon:25.2775, source:'Built-in local dataset' },
    { id:'lt-river-venta', name:'Venta', type:'river', country:'Lietuva', region:'Šiaulių / Mažeikių rajonas', lat:56.2025, lon:22.7357, source:'Built-in local dataset' },
    { id:'lt-river-dubysa', name:'Dubysa', type:'river', country:'Lietuva', region:'Kauno / Raseinių rajonas', lat:55.3206, lon:23.1828, source:'Built-in local dataset' },
    { id:'lt-river-dane', name:'Danė', type:'river', country:'Lietuva', region:'Klaipėda', lat:55.7057, lon:21.1362, source:'Built-in local dataset' },
    { id:'lt-city-vilnius', name:'Vilnius', type:'city', country:'Lietuva', region:'Vilniaus apskritis', lat:54.6872, lon:25.2797, source:'Built-in local dataset' },
    { id:'lt-city-kaunas', name:'Kaunas', type:'city', country:'Lietuva', region:'Kauno apskritis', lat:54.8985, lon:23.9036, source:'Built-in local dataset' },
    { id:'lt-city-klaipeda', name:'Klaipėda', type:'city', country:'Lietuva', region:'Klaipėdos apskritis', lat:55.7033, lon:21.1443, source:'Built-in local dataset' },
    { id:'lt-city-trakai', name:'Trakai', type:'town', country:'Lietuva', region:'Vilniaus apskritis', lat:54.6436, lon:24.9346, source:'Built-in local dataset' },
    { id:'lt-city-rokiskis', name:'Rokiškis', type:'town', country:'Lietuva', region:'Panevėžio apskritis', lat:55.9588, lon:25.5957, source:'Built-in local dataset' }
  ];

  function normalize(value) {
    return String(value || '').toLocaleLowerCase('lt-LT').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
  }

  function findMatches(text, importedPlaces = []) {
    const normalizedText = normalize(text);
    const places = [...localPlaces, ...importedPlaces];
    const matches = [];

    for (const place of places) {
      const normalizedName = normalize(place.name);
      if (!normalizedName || normalizedName.length < 2) continue;
      if (normalizedText.includes(normalizedName)) {
        matches.push({ place, confidence: place.type === 'lake' || place.type === 'river' || place.type === 'reservoir' ? 'MEDIUM' : 'LOW' });
      }
    }
    return matches.sort((a,b) => b.place.name.length - a.place.name.length).slice(0,20);
  }

  function parseCoordinates(text) {
    const results = [];
    const patterns = [
      /([-+]?\d{1,2}(?:[.,]\d{3,8})?)\s*[°]?\s*([NSns])?\s*[;,\/]\s*([-+]?\d{1,3}(?:[.,]\d{3,8})?)\s*[°]?\s*([EWew])?/g,
      /(?:GPS|koordinat(?:ės|es)|coordinates?)[:\s]*([-+]?\d{1,2}(?:[.,]\d{3,8})?)\s*[;,\/]\s*([-+]?\d{1,3}(?:[.,]\d{3,8})?)/gi
    ];

    for (const pattern of patterns) {
      let match;
      while ((match = pattern.exec(text)) !== null) {
        let lat = Number(match[1].replace(',', '.'));
        let lon = Number(match[3] ? match[3].replace(',', '.') : match[2].replace(',', '.'));
        if (match[2] && /[Ss]/.test(match[2])) lat *= -1;
        if (match[4] && /[Ww]/.test(match[4])) lon *= -1;
        if (lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
          results.push({ lat, lon, evidence: match[0] });
        }
      }
    }
    return results;
  }

  function centroid(geometry) {
    if (!geometry) return null;
    const coords = [];
    function walk(value) {
      if (!Array.isArray(value)) return;
      if (typeof value[0] === 'number' && typeof value[1] === 'number') coords.push([value[0],value[1]]);
      else value.forEach(walk);
    }
    walk(geometry.coordinates);
    if (!coords.length) return null;
    const lon = coords.reduce((sum,coord) => sum + coord[0],0) / coords.length;
    const lat = coords.reduce((sum,coord) => sum + coord[1],0) / coords.length;
    return { lat, lon };
  }

  return { localPlaces, normalize, findMatches, parseCoordinates, centroid };
})();
