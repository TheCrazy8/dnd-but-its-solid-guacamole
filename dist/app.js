'use strict';
const steps=['Identity','Class','Origin','Abilities','Loadout','Review'];
const glyphs={folio:'M3 4q5-2 9 2 4-4 9-2v15q-5-1-9 2-4-3-9-2z M12 6v15 M6 7l3 1 M15 8l3-1',upload:'M12 16V3m-5 5 5-5 5 5 M4 15v5h16v-5',Identity:'M5 20l4-1L21 7l-4-4L5 15z M14 6l4 4 M4 22h16',Class:'M4 3l4 1 12 14-2 2L5 7z M14 19l5-5 M19 3l-4 1-3 4 M5 20l5-6 M4 15l5 5',Origin:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2z M9 3v15 M15 6v15',Abilities:'M12 2l9 5v10l-9 5-9-5V7z M3 7l9 2 9-2 M3 17l9-8 9 8 M12 22V9',Loadout:'M5 9h14l1 12H4z M8 9V6a4 4 0 018 0v3 M7 14h10',Review:'M6 3h10l3 3v15H6z M9 10h7 M9 14l2 2 4-4',shield:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5z M12 6v11 M8 10h8',check:'M4 12l5 5L20 6'};
const icon=k=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="'+glyphs[k]+'"/></svg>';
const el=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const uid=()=>crypto.randomUUID();
const fresh=()=>({id:uid(),name:'',level:3,classes:[{name:'',level:3,subclass:''}],species:'',background:'',stats:[8,8,8,8,8,8],honor:8,sanity:8,spells:'',equipment:'',notes:''});
const core={class:'Barbarian Bard Cleric Druid Fighter Monk Paladin Ranger Rogue Sorcerer Warlock Wizard'.split(' '),species:'Aasimar Dragonborn Dwarf Elf Gnome Goliath Halfling Human Orc Tiefling'.split(' '),background:'Acolyte Artisan Charlatan Criminal Entertainer Farmer Guard Guide Hermit Merchant Noble Sage Sailor Scribe Soldier Wayfarer'.split(' '),feat:['Alert','Crafter','Healer','Lucky','Musician','Savage Attacker','Skilled','Tavern Brawler','Tough']};
let roster=read('thereos.roster',[]),c=roster.find(x=>x.id===read('thereos.current',null))||roster[0]||fresh(),page='Builder',step=0;
let custom=read('thereos.custom',[]),remote=[],syncText=remote.length?'Saved catalog available.':'Using the starter catalog.',busy=false,saveOkay=true;
const starter=Object.entries(core).flatMap(([kind,names])=>names.map(name=>({kind,name,source:'XPHB'})));
function catalog(){const m=new Map();for(const x of [...starter,...remote,...(window.campaignCatalog||[]),...custom])m.set(JSON.stringify([x.kind,x.name,x.source,x.parent,x.parentSource]),x);return [...m.values()]}
function save(){normalizeCampaignAbilities(c);const i=roster.findIndex(x=>x.id===c.id);if(i<0)roster.push(c);else roster[i]=c;try{localStorage.setItem('thereos.roster',JSON.stringify(roster));localStorage.setItem('thereos.current',JSON.stringify(c.id));saveOkay=true}catch{saveOkay=false;toast('Browser storage is full. Export your folio to keep a copy.')}const s=el('saveState');if(s)s.textContent=saveOkay?'Saved on this device':'Export to keep changes';sheet()}
let timer;function toast(t){el('notice').textContent=t;clearTimeout(timer);timer=setTimeout(()=>el('notice').textContent='',4200)}
function sheet(){const names=c.classes.map(x=>x.name).filter(Boolean).join(' / ');el('sheet').innerHTML='<section class="sheetCard"><div class="sheetTop"><span class="eyebrow">Character folio</span>'+icon('folio')+'</div><div class="sheetInner"><span class="crest">'+icon('shield')+'</span><h3>'+esc(c.name||'Unnamed adventurer')+'</h3><p class="muted">Level '+esc(c.level)+' · '+esc(names||'Class undecided')+'</p>'+[['Species',c.species],['Background',c.background],['Proficiency bonus','+'+Math.min(6,2+Math.floor((c.level-1)/4))]].map(([k,v])=>'<div class="metaRow"><span>'+k+'</span><strong>'+esc(v||'—')+'</strong></div>').join('')+'<p class="kicker" style="margin:22px 0 8px">Ability scores</p><div class="miniStats" style="grid-template-columns:repeat(4,minmax(0,1fr))">'+['STR','DEX','CON','INT','WIS','CHA','HON','SAN'].map((n,i)=>'<div><small>'+n+'</small><b>'+esc(buildAbility(c,i))+'</b><small>'+esc((Math.floor((buildAbility(c,i)-10)/2)>=0?'+':'')+Math.floor((buildAbility(c,i)-10)/2))+'</small></div>').join('')+'</div></div></section>'}
function identity(){return '<div class="pad"><div class="formHead"><div class="iconBox">'+icon('Identity')+'</div><div><div class="kicker">Step 1 of 6</div><h2>Character identity</h2></div></div><p class="sub">Give your adventurer a name and a place in Thereos.</p><hr class="divider"><div class="grid">'+[['name','Character name','e.g. Rowan Ashford','wide'],['player','Player name','Your name',''],['pronouns','Pronouns','e.g. she/her','']].map(([k,l,p,cl])=>'<label class="'+cl+'">'+l+'<input data-prop="'+k+'" value="'+esc(c[k])+'" placeholder="'+p+'"></label>').join('')+'<label class="wide">Character concept<textarea data-prop="concept" placeholder="Who are they, and what brings them to the guild?">'+esc(c.concept||'')+'</textarea></label></div></div>'}
function builder(){el('editor').replaceChildren();if(!step){el('editor').innerHTML=identity();el('editor').querySelectorAll('[data-prop]').forEach(n=>n.oninput=()=>{c[n.dataset.prop]=n.value;save()})}else{el('editor').append(drawStep(steps[step],c,catalog(),save))}const f=document.createElement('div');f.className='formFoot';f.innerHTML=(step?'<button class="secondary" id="back">Back</button>':'')+'<span class="save" id="saveState">'+(saveOkay?'Saved on this device':'Export to keep changes')+'</span><button class="primary" id="next">'+(step<5?'Continue to '+steps[step+1].toLowerCase():'Save to my characters')+'</button>';el('editor').append(f);if(step)el('back').onclick=()=>go(step-1);el('next').onclick=()=>{if(step<5)go(step+1);else{save();view('Characters')}};sheet()}
function go(n){step=n;view('Builder')}
async function download(x){
  let character=x;
  if(x.sourceRaw?.archived&&!x.sourceRaw.unavailable){
    try{const raw=await ddbArchive('get',x.id);if(raw)character={...x,sourceRaw:raw};else toast('Original JSON archive missing; exporting editable folio.');}catch{toast('Original JSON archive unavailable; exporting editable folio.');}
  }
  const url=URL.createObjectURL(new Blob([JSON.stringify({format:'thereos-folio-v1',character},null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download=(x.name||'adventurer').replace(/[^\w-]/g,'_')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

function characters(){el('editor').innerHTML='<div class="pad"><div class="kicker">Campaign roster</div><h2>My characters</h2><p class="sub">Folios saved in this browser. Export a copy to move a character between devices.</p><button class="primary" id="new">New character</button><hr class="divider"><div id="rows"></div></div>';el('new').onclick=()=>{c=fresh();save();go(0)};for(const x of roster){const row=document.createElement('div');row.className='listrow';row.innerHTML='<div><b>'+esc(x.name||'Unnamed adventurer')+'</b><small>Level '+esc(x.level)+' · '+esc(x.classes.map(a=>a.name).filter(Boolean).join(' / ')||'Class undecided')+'</small></div><div><button class="secondary">Open</button> <button class="secondary">Export</button></div>';const [open,exp]=row.querySelectorAll('button');open.onclick=()=>{c=x;save();go(0)};exp.onclick=()=>download(x);el('rows').append(row)}}
function sources(){el('editor').innerHTML='<div class="pad"><div class="kicker">Campaign content</div><h2>Sources</h2><div class="panel"><h3>5etools catalog</h3><p class="sub">Browse the full player-facing 5etools catalog (2014, 2024 and other available sources). Older options may need DM approval or adaptation. Add local 5etools homebrew JSON below.</p><div class="actions"><button class="primary" id="sync">Refresh catalog</button><label class="secondary">Add 5etools JSON<input type="file" id="brew" multiple accept=".json" hidden></label></div><p role="status" id="syncStatus"></p></div><hr class="divider"><label>Source<select id="sourceFilter"></select></label><label>Content type<select id="kindFilter"></select></label><label>Browse available options<input id="search" placeholder="Search by name, type, or source"></label><div id="results"></div></div>';el('syncStatus').textContent=syncText;el('sync').disabled=busy;el('sync').onclick=()=>sync();el('brew').onchange=async e=>{let added=0,errs=[];for(const f of e.target.files)try{const opts=InkImport.catalog(await f.text());if(!opts.length)throw Error('No recognized options');custom.push(...opts);added+=opts.length}catch(err){errs.push(f.name+' — '+err.message)}try{localStorage.setItem('thereos.custom',JSON.stringify(custom))}catch{errs.push('Browser storage full. Options available for this session.')}syncText=added+' options read. '+errs.join(' ');sources()};const all=catalog();for(const [id,key] of [['sourceFilter','source'],['kindFilter','kind']]){const sel=el(id);sel.add(new Option('All',''));for(const val of [...new Set(all.map(x=>x[key]).filter(Boolean))].sort())sel.add(new Option(val,val));sel.onchange=()=>results();}function results(){const q=el('search').value.toLowerCase(),source=el('sourceFilter').value,kind=el('kindFilter').value;const rows=all.filter(x=>(!source||x.source===source)&&(!kind||x.kind===kind)&&[x.kind,x.name,x.source,x.parent,x.parentSource].join(' ').toLowerCase().includes(q));el('results').innerHTML='<p class="muted">'+rows.length+' options'+(rows.length>75?' · Showing the first 75':'')+'</p>'+rows.slice(0,75).map(x=>'<div class="metaRow"><strong>'+esc(x.name)+'</strong><span>'+esc(x.kind+' · '+x.source)+'</span></div>').join('')}el('search').oninput=results;results()}
async function sync(){if(busy)return;busy=true;syncText='Loading all available 5etools sources…';if(page==='Sources')sources();try{const r=await fetch('/api/catalog',{cache:'no-cache'});const data=await r.json();if(!r.ok||!Array.isArray(data)||!data.length)throw Error(data.error||'Catalog unavailable');remote=data;syncText='Loaded '+remote.length+' options from 5etools.';try{localStorage.removeItem('thereos.remote')}catch{};syncText+=' · '+new Set(remote.map(x=>x.source)).size+' sources.';}catch{syncText='5etools could not be reached. Your existing options are available. Retry or add a JSON file.'}finally{busy=false;if(page==='Sources')sources();else if(page==='Builder')builder()}}
function view(v){page=v;document.querySelectorAll('[data-view]').forEach(n=>n.classList.toggle('active',n.dataset.view===v));el('pageTitle').textContent=v==='Builder'?'Character creator':v==='Sources'?'Campaign sources':v==='Play'?'Character sheet':'Character collection';el('tagline').textContent=v==='Builder'?'Build an adventurer for your next session.':v==='Sources'?'Manage the options available at your table.':v==='Play'?'Roll checks, attacks and spells. Track combat and resources.':'Return to your adventurers and their sheets.';el('steps').hidden=v!=='Builder';el('steps').innerHTML=steps.map((s,i)=>'<button class="step '+(step===i?'active':'')+'" '+(step===i?'aria-current="step"':'')+'>'+icon(s)+' '+s+'</button>').join('');[...el('steps').children].forEach((b,i)=>b.onclick=()=>go(i));el('layout').classList.toggle('wideLayout',v!=='Builder');el('layout').style.marginTop=v==='Builder'?'':'20px';if(v==='Builder')builder();else if(v==='Sources')sources();else if(v==='Play')playCharacter();else characters()}
function playCharacter(){const current=c;el('editor').replaceChildren(ThereosRolls.render(current,catalog(),()=>{if(c===current)save();},async()=>{if(current.sourceRaw?.archived&&!current.sourceRaw.unavailable)return ddbArchive('get',current.id);return current.sourceRaw?.archived?null:current.sourceRaw;}));}
// Raw exports are kept separately from the editable localStorage roster.
function ddbArchive(mode, key, value) {
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('thereos-imports',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('characters');
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>{
      const db=request.result;
      try {
        const tx=db.transaction('characters',mode==='put'?'readwrite':'readonly');
        const store=tx.objectStore('characters');
        const op=mode==='put'?store.put(value,key):store.get(key);
        tx.oncomplete=()=>{db.close();resolve(op.result)};
        tx.onabort=tx.onerror=()=>{db.close();reject(tx.error||op.error)};
      } catch(e){db.close();reject(e)}
    };
  });
}
function ddbId(value){
  const v=value.trim();
  if(/^[1-9]\d{0,18}$/.test(v))return v;
  try {
    const u=new URL(/^https?:\/\//i.test(v)?v:'https://'+v);
    if(!['dndbeyond.com','www.dndbeyond.com','ddb.ac','character-service.dndbeyond.com'].includes(u.hostname))return;
    return u.pathname.match(/\/(?:characters|character(?:\/v\d+\/character)?)\/([1-9]\d{0,18})(?:\/|$)/)?.[1];
  }catch{}
}
async function loadCharacter(x){
  const next={...fresh(),...x,id:uid(),honor:x.honor??(x.sourceRaw?10:8),sanity:x.sanity??(x.sourceRaw?10:8)};
  let archiveWarning='';
  if(next.sourceRaw && !next.sourceRaw.archived){
    next.rollData=ThereosRolls.metadata(next.sourceRaw);
    const original=next.sourceRaw;
    try {await ddbArchive('put',next.id,original);next.sourceRaw={archived:true,data:{id:original.data?.id??original.id??null}};}
    catch {next.sourceRaw={archived:true,unavailable:true,data:{id:original.data?.id??original.id??null}};archiveWarning=' Original JSON could not be archived; keep your original file.';}
  } else if(next.sourceRaw?.archived){next.sourceRaw={...next.sourceRaw,unavailable:true};}
  c=next;save();el('modal').close();go(5);
  toast((saveOkay?'Character imported as a new folio.':'Imported for this session. Export to keep your character.')+archiveWarning);
}
function decodeImported(raw){
  let data;
  try{data=JSON.parse(raw.replace(/^\uFEFF/,''))}catch{throw Error('Invalid JSON. Copy the full character response, not just a portion.');}
  if(data?.format==='thereos-folio-v1'){
    const x=data.character;
    if(!x||!Array.isArray(x.stats)||x.stats.length!==6||!x.stats.every(Number.isFinite)||!Array.isArray(x.classes)||!x.classes.length||!x.classes.every(a=>a&&typeof a.name==='string'&&Number.isInteger(a.level)&&a.level>0))throw Error('Invalid Thereos folio');
    return x;
  }
  return InkImport.ddb(data);
}
function openImport(){
  el('dialogBody').innerHTML=`<button class="close" aria-label="Close">×</button><div class="kicker">D&D Beyond</div><h2>Import character</h2>
  <p class="sub">Import a public character link, or use a character response from your signed-in browser. <a target="_blank" rel="noopener noreferrer" href="https://www.dndbeyond.com/characters/premade">Browse premade characters</a>.</p>
  <form id="linkForm"><label>Character link or ID<input required id="ddbLink" placeholder="D&D Beyond URL or character ID"></label><div class="actions"><button class="primary">Import from D&D Beyond</button></div></form>
  <p role="status" id="importStatus" aria-live="polite"></p><div id="ddbFallback" hidden><p class="sub">If direct import is blocked, open the character in your signed-in browser and use the Thereos Export browser helper, or copy the full character JSON from DevTools.</p><div class="actions"><a class="secondary" id="ddbSheet" target="_blank" rel="noopener noreferrer">Open character sheet</a><a class="secondary" id="ddbJSON" target="_blank" rel="noopener noreferrer">Try opening JSON</a></div></div>
  <hr class="divider"><label>Paste character JSON<textarea id="ddbPaste" rows="4" placeholder="Paste the complete character response"></textarea></label><div class="actions"><button class="secondary" id="pasteImport">Import pasted JSON</button></div>
  <hr class="divider"><label>Import a file<input id="charFile" type="file" accept=".json,.txt,application/json,text/plain"></label><p class="muted">Character JSON and Thereos folios stay in this browser. Do not paste cookies, tokens, or request headers.</p><p><a href="https://github.com/TheCrazy8/dnd-but-its-solid-guacamole" target="_blank" rel="noopener noreferrer">Browser helper and project instructions</a></p>`;
  const modal=el('modal'),status=el('importStatus');let working=false;
  el('dialogBody').querySelector('.close').onclick=()=>modal.close();modal.showModal();
  const report=msg=>{if(status.isConnected)status.textContent=msg};
  const showFallback=id=>{el('ddbSheet').href='https://www.dndbeyond.com/characters/'+id;el('ddbJSON').href='https://character-service.dndbeyond.com/character/v5/character/'+id+'?includeCustomItems=true';el('ddbFallback').hidden=false;};
  async function run(task){if(working)return;working=true;const controls=[...modal.querySelectorAll('button:not(.close),input,textarea')];controls.forEach(n=>n.disabled=true);try{const x=await task();if(modal.open&&status.isConnected)await loadCharacter(x)}catch(err){report(err.message||'Import failed.')}finally{working=false;controls.forEach(n=>n.disabled=false)}}
  el('linkForm').onsubmit=e=>{e.preventDefault();const id=ddbId(el('ddbLink').value);if(!id){report('Enter a valid D&D Beyond character link or numeric ID.');return;}showFallback(id);run(async()=>{report('Reading public character…');const r=await fetch('/api/ddb/'+id,{signal:AbortSignal.timeout(25000)});let data;try{data=await r.json()}catch{throw Error('The hosted importer returned a non-JSON response. Use the browser helper or paste JSON.');}if(!r.ok)throw Error((data.error||'Character unavailable')+(data.upstreamStatus?' (HTTP '+data.upstreamStatus+')':'')+'. Use the browser helper, paste JSON, or upload a file.');return InkImport.ddb(data)})};
  el('pasteImport').onclick=()=>run(async()=>decodeImported(el('ddbPaste').value));
  el('charFile').onchange=e=>{const file=e.target.files?.[0];if(file)run(async()=>decodeImported(await file.text()))};
}

document.querySelectorAll('[data-icon]').forEach(n=>n.innerHTML=icon(n.dataset.icon));document.querySelectorAll('[data-view]').forEach(n=>n.onclick=()=>view(n.dataset.view));el('brand').onclick=e=>{e.preventDefault();view('Builder')};el('import').onclick=openImport;view('Builder');save();if(!remote.length)sync();
