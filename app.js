const App = (() => {
  const state={articles:[],reports:[],sources:[],geoPlaces:[],markerLayer:null,addMarkerMode:false,pendingArticle:null};
  let map;
  function $(id){return document.getElementById(id);}
  function escapeHtml(value){return String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#039;');}
  function id(){return typeof crypto?.randomUUID==='function'?crypto.randomUUID():`${Date.now()}-${Math.random().toString(16).slice(2)}`;}
  function downloadFile(name,content,type){const blob=content instanceof Blob?content:new Blob([content],{type});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function safeUrl(value){if(!value)return '';try{const url=new URL(value);return ['http:','https:'].includes(url.protocol)?url.href:'';}catch{return ''}}
  function isValidCoordinates(lat,lon){return Number.isFinite(Number(lat))&&Number.isFinite(Number(lon))&&Number(lat)>=-90&&Number(lat)<=90&&Number(lon)>=-180&&Number(lon)<=180;}
  function parseCsv(text){
    const rows=[];let row=[],field='',quoted=false;
    for(let i=0;i<text.length;i++){const char=text[i],next=text[i+1];if(char==='\"'&&quoted&&next==='\"'){field+='\"';i++;}else if(char==='\"')quoted=!quoted;else if(char===','&&!quoted){row.push(field);field='';}else if((char==='\\n'||char==='\\r')&&!quoted){if(char==='\\r'&&next==='\\n')i++;row.push(field);field='';if(row.some(v=>v!==''))rows.push(row);row=[];}else field+=char;}
    row.push(field);if(row.some(v=>v!==''))rows.push(row);if(!rows.length)return[];
    const headers=rows.shift().map(v=>v.trim().toLowerCase());
    return rows.map(values=>{const record={};headers.forEach((header,index)=>record[header]=(values[index]||'').trim());return record;});
  }
  async function loadData(){
    await FishingDB.open();
    state.articles=await FishingDB.getAll('articles');state.reports=await FishingDB.getAll('reports');
    state.sources=await FishingDB.getAll('sources');state.geoPlaces=await FishingDB.getAll('geoPlaces');
  }
  function setupNavigation(){
    document.querySelectorAll('.nav-item').forEach(button=>button.addEventListener('click',()=>{
      document.querySelectorAll('.nav-item').forEach(item=>item.classList.remove('active'));
      document.querySelectorAll('.view').forEach(view=>view.classList.remove('active'));
      button.classList.add('active');$(button.dataset.view+'-view').classList.add('active');$('sidebar').classList.remove('open');
      if(button.dataset.view==='map')setTimeout(()=>map?.invalidateSize(),50);
    }));
    $('menuToggle').addEventListener('click',()=>$('sidebar').classList.toggle('open'));
  }
  function initMap(){
    map=L.map('map').setView([55.1694,23.8813],7);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(map);
    state.markerLayer=L.markerClusterGroup?L.markerClusterGroup():L.featureGroup();map.addLayer(state.markerLayer);
    map.on('click',event=>{if(!state.addMarkerMode)return;openReportEditor({lat:Number(event.latlng.lat.toFixed(6)),lon:Number(event.latlng.lng.toFixed(6)),confidence:'LOW'});state.addMarkerMode=false;$('addMarkerButton').textContent='Pridėti žymę';});
    ['mapSpeciesFilter','mapTechniqueFilter','mapConfidenceFilter','mapPublicationFilter','mapFishingFilter'].forEach(name=>$(name).addEventListener('change',renderMap));
    $('clearMapFilters').addEventListener('click',()=>{['mapSpeciesFilter','mapTechniqueFilter','mapConfidenceFilter','mapPublicationFilter','mapFishingFilter'].forEach(name=>$(name).value='');renderMap();});
    $('addMarkerButton').addEventListener('click',()=>{state.addMarkerMode=!state.addMarkerMode;$('addMarkerButton').textContent=state.addMarkerMode?'Paspauskite žemėlapyje':'Pridėti žymę';});
  }
  function speciesIcon(species){
    const normalized=FishingGeo.normalize(species),colors=[['lydeka','#7f1d1d'],['karpis','#a16207'],['ešerys','#1d4ed8'],['starkis','#0f766e'],['šamas','#4b5563'],['lašiša','#be123c'],['upėtakis','#0369a1'],['karšis','#7e22ce']];
    for(const [word,color]of colors)if(normalized.includes(FishingGeo.normalize(word)))return color;return '#174b3a';
  }
  function markerIcon(report){const color=speciesIcon(report.species||report.locationName);return L.divIcon({className:'fish-marker',html:`<span style="display:block;width:20px;height:20px;border-radius:50% 50% 50% 0;background:${color};border:3px solid #fff;transform:rotate(-45deg);box-shadow:0 2px 7px rgba(0,0,0,.35)"></span>`,iconSize:[20,20],iconAnchor:[10,20],popupAnchor:[0,-18]});}
  function popupHtml(report){
    const article=state.articles.find(item=>item.id===report.articleId),status=report.confidence==='HIGH'?'HIGH — GPS arba patikimas įrodymas':report.confidence==='MEDIUM'?'MEDIUM — vardinė vieta':'LOW — numanoma vieta';
    const evidence=report.evidence||article?.evidence?.join(' • ')||'Įrodymų nėra.',url=safeUrl(report.url||article?.url);
    return `<strong>${escapeHtml(report.locationName||report.waterName||'Nevardyta vieta')}</strong><br>${escapeHtml(report.country||'')}${report.region?` / ${escapeHtml(report.region)}`:''}
      <br>Rūšis: ${escapeHtml(report.species||'Nenurodyta')}<br>Būdas: ${escapeHtml(report.technique||'Nenurodytas')}<br>Masalas: ${escapeHtml(report.bait||'Nenurodytas')}
      <br>Žūklės data: ${escapeHtml(report.fishingDate||'Nenurodyta')}<br>Publikacija: ${escapeHtml(report.publicationDate||article?.publicationDate||'Nenurodyta')}
      <br>Tinklaraštis: ${escapeHtml(article?.blogName||report.blogName||'Nenurodytas')}<br>Patikimumas: ${escapeHtml(status)}<br>Įrodymai: ${escapeHtml(evidence)}
      ${url?`<br><a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">Originalus straipsnis</a>`:''}`;
  }
  function populateMapFilters(){
    const species=[...new Set(state.reports.map(r=>r.species).filter(Boolean))].sort(),techniques=[...new Set(state.reports.map(r=>r.technique).filter(Boolean))].sort();
    $('mapSpeciesFilter').innerHTML='<option value="">Visos</option>'+species.map(value=>`<option>${escapeHtml(value)}</option>`).join('');
    $('mapTechniqueFilter').innerHTML='<option value="">Visi</option>'+techniques.map(value=>`<option>${escapeHtml(value)}</option>`).join('');
  }
  function renderMap(){
    if(!map)return;state.markerLayer.clearLayers();
    const species=$('mapSpeciesFilter').value,technique=$('mapTechniqueFilter').value,confidence=$('mapConfidenceFilter').value,publication=$('mapPublicationFilter').value,fishing=$('mapFishingFilter').value,points=[];
    for(const report of state.reports){
      if(!isValidCoordinates(report.lat,report.lon)||(species&&report.species!==species)||(technique&&report.technique!==technique)||(confidence&&report.confidence!==confidence)||(publication&&(!report.publicationDate||report.publicationDate<publication))||(fishing&&(!report.fishingDate||report.fishingDate<fishing)))continue;
      const marker=L.marker([Number(report.lat),Number(report.lon)],{icon:markerIcon(report)});marker.bindPopup(popupHtml(report));state.markerLayer.addLayer(marker);points.push([Number(report.lat),Number(report.lon)]);
    }
    if(points.length)map.fitBounds(points,{padding:[30,30],maxZoom:12});
  }
  function createReportsFromArticle(article,analysis){
    const matches=FishingGeo.findMatches(article.text,state.geoPlaces),coordinates=analysis.coordinates,locations=[];
    if(coordinates.length)for(const coordinate of coordinates)locations.push({lat:coordinate.lat,lon:coordinate.lon,locationName:coordinate.evidence,confidence:'HIGH',evidence:coordinate.evidence});
    else if(matches.length)for(const match of matches.slice(0,5))locations.push({lat:match.place.lat,lon:match.place.lon,locationName:match.place.name,country:match.place.country,region:match.place.region,confidence:match.confidence,evidence:match.place.name});
    else locations.push({lat:null,lon:null,locationName:'',country:analysis.countries[0]||'',confidence:'LOW',evidence:''});
    const species=analysis.species.length?analysis.species:['Nenurodyta'],techniques=analysis.techniques.length?analysis.techniques:['Nenurodytas'],reports=[];
    for(const location of locations)for(const speciesName of species)for(const technique of techniques)reports.push({
      id:id(),articleId:article.id,url:article.url,blogName:article.blogName,publicationDate:article.publicationDate,fishingDate:article.fishingDate,
      species:speciesName,technique,bait:analysis.equipment.filter(term=>/masalas|kukur|boili|pellet/.test(FishingGeo.normalize(term))).join(', ')||'',
      waterType:'',country:location.country||analysis.countries[0]||'',region:location.region||'',waterName:location.locationName||'',locationName:location.locationName||'',
      lat:location.lat,lon:location.lon,confidence:location.confidence,evidence:location.evidence||analysis.evidence.join(' • '),
      catchInfo:analysis.catchInfo.join(', '),count:null,weight:null,length:null,manuallyConfirmed:false,createdAt:new Date().toISOString()
    });
    return reports;
  }
  async function prepareArticle(){
   let text=$('articleText').value.trim();
   const url=safeUrl($('blogUrl').value.trim()),title=$('articleTitle').value.trim(),publicationDate=$('publicationDate').value,fishingDate=$('fishingDate').value;
   if(!text){alert('Įklijuokite arba importuokite straipsnio tekstą.');return;}
   text=text.replace(/\0/g,'').slice(0,500000);
   const fingerprint=await FishingExtraction.fingerprint(text);
   if(state.articles.find(article=>article.fingerprint===fingerprint)){
     alert('Straipsnio dublikatas jau įrašytas.');
     return;
   }
   const doc=new DOMParser().parseFromString(text,'text/html');
   const article={id:id(),title:title||'Neįvardytas straipsnis',text,url,blogName:$('blogName').value.trim(),publicationDate,fishingDate,fingerprint,importedAt:new Date().toISOString()};
   const analysis=FishingExtraction.analyze(text,doc,publicationDate);
   article.analysis=analysis;article.evidence=analysis.evidence;
   const matches=FishingGeo.findMatches(text,state.geoPlaces);
   const locationSummary=analysis.coordinates.length
     ? analysis.coordinates.map(point=>`GPS: ${point.lat}, ${point.lon}`)
     : matches.length
       ? matches.map(match=>`${match.place.name} (${match.confidence})`).join(', ')
       : 'Vieta neidentifikuota — koordinates nekuria ši programa.';

   state.pendingArticle={article,analysis,reports:createReportsFromArticle(article,analysis)};
   $('articleVerificationPreview').textContent=JSON.stringify({
     sourceUrl:url||null,
     title:article.title,
     publicationDate:publicationDate||null,
     fishingDate:fishingDate||null,
     location:locationSummary,
     species:analysis.species,
     techniques:analysis.techniques,
     equipment:analysis.equipment,
     countries:analysis.countries,
     catchInfo:analysis.catchInfo,
     conditions:analysis.conditions,
     dates:analysis.dates,
     evidence:analysis.evidence
   },null,2);
   $('articleVerification').classList.remove('hidden');
   $('confirmArticleAnalysis').checked=false;
   $('confirmSaveArticle').disabled=true;
   $('articleVerification').scrollIntoView({behavior:'smooth',block:'nearest'});
  }

  async function confirmSaveArticle(){
   if(!state.pendingArticle||!$('confirmArticleAnalysis').checked)return;
   const {article,reports}=state.pendingArticle;
   await FishingDB.put('articles',article);state.articles.push(article);
   for(const report of reports)await FishingDB.put('reports',report);
   state.reports.push(...reports);
   $('analysisPreview').textContent=JSON.stringify(article.analysis,null,2);
   ['blogUrl','blogName','articleTitle','articleText','publicationDate','fishingDate'].forEach(name=>$(name).value='');
   $('articleVerification').classList.add('hidden');
   $('importAlternatives').classList.add('hidden');
   $('fetchStatus').textContent='Straipsnis patvirtintas ir išsaugotas IndexedDB.';
   state.pendingArticle=null;
   await refreshAll();
  }

  async function fetchArticle(){
   const url=safeUrl($('blogUrl').value.trim());
   if(!url){$('fetchStatus').textContent='Įveskite galiojantį HTTP arba HTTPS URL.';$('importAlternatives').classList.add('hidden');return;}
   const button=$('fetchArticle');
   button.disabled=true;
   button.textContent='Atsisiunčiama...';
   $('importAlternatives').classList.add('hidden');
   $('fetchStatus').textContent='Bandoma atsisiųsti tiesiogiai — užtrukimas apribotas 12 sekundžių.';
   const controller=new AbortController();
   const timeout=setTimeout(()=>controller.abort(),12000);
   try{
     const response=await fetch(url,{
       mode:'cors',
       signal:controller.signal,
       redirect:'follow',
       headers:{Accept:'text/html,text/plain;q=0.9,*/*;q=0.8'}
     });
     if(!response.ok)throw new Error(`HTTP ${response.status}`);
     const raw=await response.text();
     const contentType=response.headers.get('content-type')||'';
     if(contentType.includes('text/html')||/<html/i.test(raw)){
       const doc=FishingExtraction.sanitizeHtml(raw);
       $('articleTitle').value=doc.querySelector('title')?.textContent?.trim()||doc.querySelector('h1')?.textContent?.trim()||'';
       $('articleText').value=FishingExtraction.htmlToText(raw);
       const publication=FishingExtraction.findPublicationDate(doc,$('articleText').value);
       if(publication)$('publicationDate').value=publication;
     }else{
       $('articleText').value=raw.slice(0,500000);
       $('articleTitle').value=$('articleTitle').value||'Neįvardytas tekstinis straipsnis';
     }
     $('fetchStatus').textContent='Turinys gautas. Peržiūrėkite ir patikrinkite ištrauktą informaciją prieš išsaugojant.';
     await prepareArticle();
   }catch(error){
     let message='Tiesioginis gavimas nepavyko.';
     if(error.name==='AbortError')message='Gavimo laikas baigėsi po 12 sekundžių.';
     else if(error instanceof TypeError)message='Naršyklė užblokavo gavimą dėl CORS arba tinklo klaidos.';
     else message=`Gavimo klaida: ${error.message}`;
     $('fetchStatus').textContent=message;
     $('importAlternatives').classList.remove('hidden');
   }finally{
     clearTimeout(timeout);
     button.disabled=false;
     button.textContent='Bandyti atsisiųsti';
   }
  }
  function handleArticleFile(file){
    if(!file)return;
    if(file.size>10*1024*1024){alert('Failas per didelis. Riba 10 MB.');return;}
    const reader=new FileReader();
    reader.onload=async()=>{
      const text=String(reader.result||''),lower=file.name.toLowerCase();
      if(lower.endsWith('.html')||lower.endsWith('.htm')){
        const doc=FishingExtraction.sanitizeHtml(text);
        $('articleText').value=FishingExtraction.htmlToText(text);
        $('articleTitle').value=$('articleTitle').value||doc.querySelector('title')?.textContent?.trim()||'';
        const publication=FishingExtraction.findPublicationDate(doc,$('articleText').value);
        if(publication)$('publicationDate').value=publication;
      }else if(lower.endsWith('.json')){
        try{
          const data=JSON.parse(text);
          $('articleTitle').value=data.title||data.name||'';
          $('articleText').value=data.text||data.content||data.article||'';
          $('publicationDate').value=data.publicationDate||data.publishedAt||'';
          $('fishingDate').value=data.fishingDate||'';
        }catch{alert('Netinkamas JSON failas.');return;}
      }else if(lower.endsWith('.csv')){
        const rows=parseCsv(text);
        $('articleTitle').value=rows[0]?.title||rows[0]?.name||file.name;
        $('articleText').value=rows.map(row=>Object.entries(row).map(([key,value])=>`${key}: ${value}`).join('\n')).join('\n\n');
      }else{
        $('articleText').value=text.replace(/\0/g,'').slice(0,500000);
        $('articleTitle').value=$('articleTitle').value||file.name.replace(/\.[^.]+$/,'');
      }
      $('fetchStatus').textContent=`Failas įkeltas: ${file.name}. Patikrinkite tekstą ir ištrauką.`;
      await prepareArticle();
    };
    reader.onerror=()=>alert('Failo skaitymas nepavyko.');
    reader.readAsText(file);
  }
  function setupSources(){
    $('sourceForm').addEventListener('submit',async event=>{event.preventDefault();const url=safeUrl($('sourceUrl').value.trim());if(!url){alert('Neteisingas URL.');return;}await FishingDB.put('sources',{id:id(),name:$('sourceName').value.trim(),url,createdAt:new Date().toISOString()});state.sources=await FishingDB.getAll('sources');$('sourceForm').reset();renderSources();});
  }
  function renderSources(){
    $('sourceList').innerHTML='';if(!state.sources.length){$('sourceList').innerHTML='<p class="empty-state">Mėgstamų šaltinių nėra.</p>';return;}state.sources.slice().sort((a,b)=>b.createdAt.localeCompare(a.createdAt)).forEach(source=>{const row=document.createElement('div');row.className='source-item';const link=document.createElement('a');link.href=source.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=source.name;const remove=document.createElement('button');remove.className='secondary';remove.textContent='Ištrinti';remove.addEventListener('click',async()=>{await FishingDB.remove('sources',source.id);state.sources=await FishingDB.getAll('sources');renderSources();});row.append(link,remove);$('sourceList').appendChild(row);});
  }
  function articleSortValue(article){return article.publicationDate||article.fishingDate||article.importedAt||'';}
  function renderArticles(){
    const query=$('articleSearch').value.toLowerCase(),sort=$('articleSort').value;let articles=state.articles.filter(article=>`${article.title} ${article.blogName||''} ${article.text}`.toLowerCase().includes(query));
    articles.sort((a,b)=>sort==='titleAsc'?(a.title||'').localeCompare(b.title||''):sort==='fishingDesc'?(b.fishingDate||'').localeCompare(a.fishingDate||''):(b.publicationDate||b.importedAt||'').localeCompare(a.publicationDate||a.importedAt||''));
    $('articleList').innerHTML='';if(!articles.length){$('articleList').innerHTML='<div class="empty-state">Straipsnių nerasta.</div>';return;}
    articles.forEach(article=>{const row=document.createElement('div');row.className='list-row';row.innerHTML=`<div><strong>${escapeHtml(article.title)}</strong><small>${escapeHtml(article.blogName||'Nežinomas tinklaraštis')}</small></div><div><small>Publikacija</small>${escapeHtml(article.publicationDate||'-')}</div><div><small>Žūklė</small>${escapeHtml(article.fishingDate||'-')}</div><div><small>Rūšys</small>${escapeHtml(article.analysis?.species?.join(', ')||'-')}</div><div class="row-actions"></div>`;const actions=row.querySelector('.row-actions');if(safeUrl(article.url)){const open=document.createElement('a');open.className='secondary';open.textContent='Atverti';open.href=safeUrl(article.url);open.target='_blank';open.rel='noopener noreferrer';actions.append(open);}const remove=document.createElement('button');remove.className='secondary';remove.textContent='Ištrinti';remove.addEventListener('click',async()=>{if(!confirm('Ištrinti straipsnį ir su juo susijusias ataskaitas?'))return;await FishingDB.remove('articles',article.id);for(const report of state.reports.filter(report=>report.articleId===article.id))await FishingDB.remove('reports',report.id);await refreshAll();});actions.append(remove);$('articleList').append(row);});
  }
  function renderDashboard(){
    const speciesCount=new Map(),locationCount=new Map();for(const report of state.reports){if(report.species)speciesCount.set(report.species,(speciesCount.get(report.species)||0)+1);const location=report.locationName||report.waterName;if(location)locationCount.set(location,(locationCount.get(location)||0)+1);}const topSpecies=[...speciesCount.entries()].sort((a,b)=>b[1]-a[1]).slice(0,8),topLocations=[...locationCount.entries()].sort((a,b)=>b[1]-a[1]).slice(0,8);
    const stats=[[state.articles.length,'straipsnių'],[state.reports.length,'žūklės ataskaitų'],[topLocations.length,'vardinių vietų'],[state.geoPlaces.length,'vietinių geografinių įrašų']];
    $('dashboardStats').innerHTML=stats.map(([value,label])=>`<div class="stat"><strong>${value}</strong><span>${label}</span></div>`).join('');
    $('recentArticles').innerHTML=state.articles.slice().sort((a,b)=>articleSortValue(b).localeCompare(articleSortValue(a))).slice(0,8).map(article=>`<div class="list-row"><div><strong>${escapeHtml(article.title)}</strong><small>${escapeHtml(article.publicationDate||'-')}</small></div></div>`).join('')||'<div class="empty-state">Straipsnių nėra.</div>';
    $('topSpecies').innerHTML=topSpecies.map(([name,count])=>`<div class="list-row"><strong>${escapeHtml(name)}</strong><span>${count}</span></div>`).join('')||'<div class="empty-state">Rūšių nėra.</div>';
    $('topLocations').innerHTML=topLocations.map(([name,count])=>`<div class="list-row"><strong>${escapeHtml(name)}</strong><span>${count} įrašai</span></div>`).join('')||'<div class="empty-state">Vietų nėra.</div>';
    const recent=[...state.reports].filter(report=>isValidCoordinates(report.lat,report.lon)).sort((a,b)=>(b.fishingDate||b.publicationDate||'').localeCompare(a.fishingDate||a.publicationDate||'')).slice(0,8);
    $('recentLocations').innerHTML=recent.map(report=>`<div class="list-row"><div><strong>${escapeHtml(report.locationName||report.waterName||'Nevardyta vieta')}</strong><small>${escapeHtml(report.species||'-')} • ${escapeHtml(report.fishingDate||report.publicationDate||'-')}</small></div></div>`).join('')||'<div class="empty-state">Vietų nėra.</div>';
  }
  function renderSpecies(){const count=new Map();for(const report of state.reports)if(report.species)count.set(report.species,(count.get(report.species)||0)+1);const sorted=[...count.entries()].sort((a,b)=>b[1]-a[1]);$('speciesList').innerHTML=sorted.map(([name,count])=>`<article class="species-card"><strong>${escapeHtml(name)}</strong><div>${count} ataskaitos</div></article>`).join('')||'<div class="empty-state">Žuvų duomenų nėra.</div>';}
  function renderLocations(){
    const unique=new Map();for(const report of state.reports){const name=report.locationName||report.waterName;if(!name)continue;const key=FishingGeo.normalize(name);if(!unique.has(key))unique.set(key,{name,country:report.country,region:report.region,count:0,confidence:report.confidence,lat:report.lat,lon:report.lon});unique.get(key).count++;}
    const locations=[...unique.values()].sort((a,b)=>b.count-a.count);$('locationList').innerHTML='';if(!locations.length){$('locationList').innerHTML='<div class="empty-state">Vietų nėra.</div>';return;}locations.forEach(location=>{const row=document.createElement('div');row.className='list-row';row.innerHTML=`<div><strong>${escapeHtml(location.name)}</strong><small>${escapeHtml(location.country||'-')} / ${escapeHtml(location.region||'-')}</small></div><div><small>Ataskaitos</small>${location.count}</div><div><small>Patikimumas</small><span class="badge ${location.confidence}">${location.confidence}</span></div><div><small>Koordinatės</small>${isValidCoordinates(location.lat,location.lon)?`${Number(location.lat).toFixed(5)}, ${Number(location.lon).toFixed(5)}`:'Nenurodytos'}</div><div></div>`;$('locationList').append(row);});
  }
  function openReportEditor(initial={}){$('reportEditor').classList.remove('hidden');['reportId','reportSpecies','reportTechnique','reportBait','reportWater','reportCountry','reportRegion','reportWaterName','reportFishingDate','reportCount','reportWeight','reportLength','reportUrl','reportEvidence'].forEach(name=>$(name).value='');$('reportLat').value=initial.lat??'';$('reportLon').value=initial.lon??'';$('reportConfidence').value=initial.confidence||'LOW';$('reportEditor').scrollIntoView({behavior:'smooth',block:'start'});}
  function editReport(report){$('reportEditor').classList.remove('hidden');$('reportId').value=report.id;$('reportSpecies').value=report.species||'';$('reportTechnique').value=report.technique||'';$('reportBait').value=report.bait||'';$('reportWater').value=report.waterType||'';$('reportCountry').value=report.country||'';$('reportRegion').value=report.region||'';$('reportWaterName').value=report.waterName||report.locationName||'';$('reportFishingDate').value=report.fishingDate||'';$('reportCount').value=report.count??'';$('reportWeight').value=report.weight??'';$('reportLength').value=report.length??'';$('reportUrl').value=report.url||'';$('reportLat').value=report.lat??'';$('reportLon').value=report.lon??'';$('reportConfidence').value=report.confidence||'LOW';$('reportEvidence').value=report.evidence||'';}
  async function saveReport(){const lat=$('reportLat').value===''?null:Number($('reportLat').value),lon=$('reportLon').value===''?null:Number($('reportLon').value);if((lat!==null||lon!==null)&&!isValidCoordinates(lat,lon)){alert('Neteisingos GPS koordinatės.');return;}const existingId=$('reportId').value,existing=state.reports.find(report=>report.id===existingId);const report={id:existingId||id(),articleId:existing?.articleId||null,url:safeUrl($('reportUrl').value.trim()),blogName:existing?.blogName||'Rankinis įrašas',species:$('reportSpecies').value.trim(),technique:$('reportTechnique').value.trim(),bait:$('reportBait').value.trim(),waterType:$('reportWater').value,country:$('reportCountry').value.trim(),region:$('reportRegion').value.trim(),waterName:$('reportWaterName').value.trim(),locationName:$('reportWaterName').value.trim(),fishingDate:$('reportFishingDate').value,publicationDate:existing?.publicationDate||'',count:$('reportCount').value===''?null:Number($('reportCount').value),weight:$('reportWeight').value===''?null:Number($('reportWeight').value),length:$('reportLength').value===''?null:Number($('reportLength').value),lat,lon,confidence:$('reportConfidence').value,evidence:$('reportEvidence').value.trim(),manuallyConfirmed:true,updatedAt:new Date().toISOString()};await FishingDB.put('reports',report);await refreshAll();$('reportEditor').classList.add('hidden');}
  function renderReports(){$('reportList').innerHTML='';if(!state.reports.length){$('reportList').innerHTML='<div class="empty-state">Ataskaitų nėra.</div>';return;}const sorted=[...state.reports].sort((a,b)=>(b.fishingDate||b.publicationDate||b.updatedAt||'').localeCompare(a.fishingDate||a.publicationDate||a.updatedAt||''));sorted.forEach(report=>{const row=document.createElement('div');row.className='list-row';row.innerHTML=`<div><strong>${escapeHtml(report.species||'Žuvies rūšis nenurodyta')}</strong><small>${escapeHtml(report.locationName||report.waterName||'Vieta nenurodyta')}</small></div><div><small>Būdas</small>${escapeHtml(report.technique||'-')}</div><div><small>Žūklė</small>${escapeHtml(report.fishingDate||'-')}</div><div><span class="badge ${report.confidence}">${escapeHtml(report.confidence)}</span></div><div class="row-actions"></div>`;const actions=row.querySelector('.row-actions'),edit=document.createElement('button');edit.className='secondary';edit.textContent='Redaguoti';edit.addEventListener('click',()=>editReport(report));const remove=document.createElement('button');remove.className='secondary';remove.textContent='Ištrinti';remove.addEventListener('click',async()=>{if(confirm('Ištrinti ataskaitą?')){await FishingDB.remove('reports',report.id);await refreshAll();}});actions.append(edit,remove);$('reportList').append(row);});}
  function geoCsvRow(row){const lat=Number(row.lat),lon=Number(row.lon);if(!isValidCoordinates(lat,lon))return null;return{id:id(),name:row.name||row.vietove||row.vietovė||'Nevardinta vietovė',type:row.type||row.tipas||'unknown',country:row.country||row.salis||row.šalis||'Lietuva',region:row.region||row.regionas||'',lat,lon,source:'Local CSV import'};}
  function importGeoJson(data){const places=[];if(data.type==='FeatureCollection')for(const feature of data.features||[])places.push(...importGeoFeature(feature));else if(data.type==='Feature')places.push(...importGeoFeature(data));return places;}
  function importGeoFeature(feature){const properties=feature.properties||{},center=FishingGeo.centroid(feature.geometry);if(!center||!isValidCoordinates(center.lat,center.lon))return[];return[{id:id(),name:properties.name||properties.title||'Nevardintas geografinis objektas',type:properties.type||feature.geometry.type.toLowerCase(),country:properties.country||'Lietuva',region:properties.region||'',lat:center.lat,lon:center.lon,source:'Local GeoJSON import',properties}];}
  async function handleGeoFile(file){
    if(!file)return;if(file.size>20*1024*1024){$('geoImportStatus').textContent='Failas per didelis. Riba 20 MB.';return;}try{const text=await file.text();let places=file.name.toLowerCase().endsWith('.csv')?parseCsv(text).map(geoCsvRow).filter(Boolean):importGeoJson(JSON.parse(text));if(!places.length)throw new Error('Vietovių su teisingomis koordinatėmis nerasta.');for(const place of places)await FishingDB.put('geoPlaces',place);state.geoPlaces=await FishingDB.getAll('geoPlaces');$('geoImportStatus').textContent=`Importuota vietovių: ${places.length}`;renderGeoPlaces();await refreshAll();}catch(error){$('geoImportStatus').textContent=`Importo klaida: ${error.message}`;}
  }
  function renderGeoPlaces(){ $('geoPlaceList').innerHTML='';if(!state.geoPlaces.length){$('geoPlaceList').innerHTML='<div class="empty-state">Įkeltų vietovių nėra.</div>';return;}state.geoPlaces.slice().sort((a,b)=>a.name.localeCompare(b.name)).forEach(place=>{const row=document.createElement('div');row.className='list-row';row.innerHTML=`<div><strong>${escapeHtml(place.name)}</strong><small>${escapeHtml(place.source||'-')}</small></div><div><small>Tipas</small>${escapeHtml(place.type||'-')}</div><div><small>Šalis</small>${escapeHtml(place.country||'-')}</div><div><small>Koordinatės</small>${Number(place.lat).toFixed(5)}, ${Number(place.lon).toFixed(5)}</div><div class="row-actions"></div>`;const remove=document.createElement('button');remove.className='secondary';remove.textContent='Ištrinti';remove.addEventListener('click',async()=>{await FishingDB.remove('geoPlaces',place.id);state.geoPlaces=await FishingDB.getAll('geoPlaces');renderGeoPlaces();});row.querySelector('.row-actions').append(remove);$('geoPlaceList').append(row);});}
  function exportBackup(){FishingDB.exportAll().then(data=>downloadFile(`fishing-intelligence-backup-${new Date().toISOString().slice(0,10)}.json`,JSON.stringify(data,null,2),'application/json'));}
  async function importBackup(file){if(!file)return;try{await FishingDB.importAll(JSON.parse(await file.text()));await refreshAll();$('settingsStatus').textContent='Atsarginė kopija importuota.';}catch(error){$('settingsStatus').textContent=`Importo klaida: ${error.message}`;}}
  function exportLocationsCsv(){const headers=['name','country','region','fish_species','technique','bait','fishing_date','publication_date','latitude','longitude','confidence','url'],escape=value=>`"${String(value??'').replaceAll('"','""')}"`;const rows=state.reports.filter(report=>isValidCoordinates(report.lat,report.lon)).map(report=>[report.locationName||report.waterName||'',report.country||'',report.region||'',report.species||'',report.technique||'',report.bait||'',report.fishingDate||'',report.publicationDate||'',report.lat,report.lon,report.confidence||'',report.url||''].map(escape).join(','));downloadFile('fishing-locations.csv',[headers.join(','),...rows].join('\n'),'text/csv;charset=utf-8');}
  function exportGeoJson(){const features=state.reports.filter(report=>isValidCoordinates(report.lat,report.lon)).map(report=>({type:'Feature',geometry:{type:'Point',coordinates:[Number(report.lon),Number(report.lat)]},properties:{name:report.locationName||report.waterName||'Nevardyta vieta',country:report.country||'',region:report.region||'',species:report.species||'',technique:report.technique||'',bait:report.bait||'',fishingDate:report.fishingDate||'',publicationDate:report.publicationDate||'',confidence:report.confidence||'LOW',url:safeUrl(report.url)||''}}));downloadFile('fishing-locations.geojson',JSON.stringify({type:'FeatureCollection',features},null,2),'application/geo+json');}
  async function clearData(){if(!confirm('Išvalyti visus straipsnius, ataskaitas, šaltinius ir geografinius duomenis?'))return;await FishingDB.clearAll();await refreshAll();$('settingsStatus').textContent='Duomenys išvalyti.';}
  function setupSettings(){ $('exportJson').addEventListener('click',exportBackup);$('importJson').addEventListener('click',()=>$('backupFile').click());$('backupFile').addEventListener('change',event=>importBackup(event.target.files[0]));$('exportCsv').addEventListener('click',exportLocationsCsv);$('exportGeoJson').addEventListener('click',exportGeoJson);$('clearData').addEventListener('click',clearData);}
  function setupScanner(){
    $('fetchArticle').addEventListener('click',fetchArticle);
    $('saveArticle').addEventListener('click',prepareArticle);
    $('confirmSaveArticle').addEventListener('click',confirmSaveArticle);
    $('confirmArticleAnalysis').addEventListener('change',event=>{
      $('confirmSaveArticle').disabled=!event.target.checked;
    });
    $('importArticleFile').addEventListener('click',()=>$('articleFile').click());
    $('alternativeImportFile').addEventListener('click',()=>$('articleFile').click());
    $('articleFile').addEventListener('change',event=>handleArticleFile(event.target.files[0]));
    $('focusPasteText').addEventListener('click',()=>{
      $('articleText').focus();
      $('articleText').scrollIntoView({behavior:'smooth',block:'center'});
    });
    $('openOriginalArticle').addEventListener('click',()=>{
      const url=safeUrl($('blogUrl').value.trim());
      if(!url){
        $('fetchStatus').textContent='Įveskite originalo URL, kad galėtumėte atverti straipsnį.';
        return;
      }
      window.open(url,'_blank','noopener,noreferrer');
      $('fetchStatus').textContent='Originalus straipsnis atvertas naujame skirtuke. Nukopijuokite straipsnio tekstą ir įklijuokite laukelyje.';
    });
    setupSources();
  }
  function setupReports(){ $('newReport').addEventListener('click',()=>openReportEditor());$('saveReport').addEventListener('click',saveReport);$('cancelReport').addEventListener('click',()=>$('reportEditor').classList.add('hidden')); }
  function setupGeoImport(){ $('importGeoFile').addEventListener('click',()=>$('geoFile').click());$('geoFile').addEventListener('change',event=>handleGeoFile(event.target.files[0]));}
  async function refreshAll(){await loadData();populateMapFilters();renderDashboard();renderArticles();renderSpecies();renderLocations();renderReports();renderSources();renderGeoPlaces();renderMap();}
  async function init(){setupNavigation();setupScanner();setupReports();setupGeoImport();setupSettings();$('articleSearch').addEventListener('input',renderArticles);$('articleSort').addEventListener('change',renderArticles);initMap();await refreshAll();}
  document.addEventListener('DOMContentLoaded',init);
})();
