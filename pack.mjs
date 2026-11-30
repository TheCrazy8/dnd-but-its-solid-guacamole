import {mkdir, readdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const dataRoot = 'https://raw.githubusercontent.com/5etools-mirror-3/5etools-src/main/data/';
const classes = 'barbarian bard cleric druid fighter monk paladin ranger rogue sorcerer warlock wizard'.split(' ');
const dataPaths = ['backgrounds.json','races.json','feats.json','items-base.json','items.json','spells/spells-xphb.json',
  ...classes.map(name => 'class/class-' + name + '.json')];

async function catalogFromSource() {
  const kinds = {class:'class',subclass:'subclass',race:'species',background:'background',feat:'feat',spell:'spell',item:'item',baseitem:'item'};
  const choices = new Map();
  const paths = [...dataPaths];
  async function consume() {
    while(paths.length) {
      const file = paths.shift();
      const res = await fetch(dataRoot + file, {signal:AbortSignal.timeout(17000)});
      if (!res.ok) throw new Error('Catalog source unavailable (' + res.status + ').');
      const data = await res.json();
      for (const [key,kind] of Object.entries(kinds)) {
        for(const record of data[key] || []) {
          if(record.source !== 'XPHB' || typeof record.name !== 'string') continue;
          const row = {kind,name:record.name,source:'XPHB'};
          if (kind === 'subclass') row.parent = record.className;
          if (kind === 'class' || kind === 'subclass') {
            const entries = kind === 'class' ? data.classFeature : data.subclassFeature;
            row.features = (entries || []).filter(f => f.source === 'XPHB' &&
              f.className === (kind === 'class' ? row.name : row.parent) &&
              (kind === 'class' || f.subclassShortName === record.shortName))
              .map(f => ({name:f.name,level:f.level}));
          }
          if (kind === 'feat' && record.prerequisite) row.prerequisite = record.prerequisite;
          if (kind === 'spell') row.level = record.level;
          if (kind === 'feat' && record.category) row.category = record.category;
          choices.set([kind,row.parent || '',row.name].join('|'),row);
        }
      }
    }
  }
  await Promise.all([consume(),consume(),consume()]);
  const rows = [...choices.values()];
  for (const kind of ['class','subclass','species','background','feat','spell','item']) {
    if (!rows.some(row=>row.kind===kind)) throw new Error('Source dataset is incomplete.');
  }
  return rows.sort((a,b)=>a.kind.localeCompare(b.kind)||a.name.localeCompare(b.name));
}

function makeWorker(assets, snapshot) {
  const json = (value, status=200, headers={}) => Response.json(value,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff',...headers}});
  let newest = snapshot;
  let validUntil = 0;
  let pending;
  async function refresh(cache, key) {
    const rows = await catalogFromSource();
    newest = rows;
    validUntil = Date.now() + 86400000;
    const response = json(rows,200,{'cache-control':'public, max-age=86400'});
    if (cache) await cache.put(key,response.clone());
    return response;
  }
  async function catalog(request,ctx) {
    const key = new URL('/api/catalog',request.url).href;
    const cache = globalThis.caches?.default;
    const cached = cache && await cache.match(key);
    if(cached) return cached;
    if (Date.now() >= validUntil && !pending) {
      pending = refresh(cache,key).catch(()=>{
        validUntil = Date.now() + 60000;
      }).finally(()=>{ pending = null; });
      if (ctx?.waitUntil) ctx.waitUntil(pending);
    }
    return json(newest,200,{'cache-control':'public, max-age=300'});
  }
  async function importCharacter(id) {
    const endpoint='https://character-service.dndbeyond.com/character/v5/character/'+id+'?includeCustomItems=true';
    const fail=(error,status,upstreamStatus)=>json({error,...(upstreamStatus?{upstreamStatus}:{})},status);
    try {
      const upstream=await fetch(endpoint,{headers:{Accept:'application/json'},redirect:'follow',signal:AbortSignal.timeout(20000)});
      if([401,403,404].includes(upstream.status))return fail('D&D Beyond denied access or could not find the character. Check public visibility or use browser-assisted import.',upstream.status,upstream.status);
      if(upstream.status===429)return fail('D&D Beyond is rate limiting requests. Use browser-assisted import or try later.',429,429);
      if(!upstream.ok)return fail('D&D Beyond returned an upstream error.',502,upstream.status);
      if(!(upstream.headers.get('content-type')||'').toLowerCase().includes('json'))return fail('D&D Beyond returned a non-JSON response.',502,upstream.status);
      const character=await upstream.json();const data=character?.data??character;
      if(character?.success===false||!data?.name||!Array.isArray(data.classes)||!Array.isArray(data.stats))return fail('D&D Beyond did not return a complete character sheet.',422,upstream.status);
      return json(character);
    }catch(err){return fail('D&D Beyond: '+(err?.name==='TimeoutError'||err?.name==='AbortError'?'request timed out':err?.name==='SyntaxError'?'invalid JSON response':'network request failed'),502);}
  }

  return {async fetch(request,env,ctx) {
    if(!['HEAD','GET'].includes(request.method)) return new Response(null,{status:405,headers:{allow:'GET, HEAD'}});
    const pathname = new URL(request.url).pathname;
    let result;
    if(pathname === '/api/catalog') result = await catalog(request,ctx);
    else if(pathname.startsWith('/api/ddb/')) {
      const id = pathname.slice(9);
      result = /^[1-9]\d{0,18}$/.test(id) ? await importCharacter(id) : json({error:'Enter a valid numeric D&D Beyond character ID.'},400);
    } else {
      const resource = assets[pathname === '/' ? '/index.html' : pathname];
      if(!Array.isArray(resource)) return new Response('Page not found',{status:404});
      const [type,encoding,body] = resource;
      result = new Response(encoding === 'text' ? body : Uint8Array.from(atob(body),x=>x.charCodeAt(0)),{
        headers:{'content-type':type,'cache-control':'no-cache','x-content-type-options':'nosniff','referrer-policy':'no-referrer'}
      });
    }
    return request.method === 'HEAD' ? new Response(null,result) : result;
  }};
}

const mime = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8',
  '.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon',
  '.avif':'image/avif','.woff2':'font/woff2','.json':'application/json','.gif':'image/gif'};
async function loadAssets(directory, prefix='') {
  const assets = {};
  for(const entry of await readdir(directory,{withFileTypes:true})) {
    if(entry.name.startsWith('.') || (!prefix && entry.name==='server')) continue;
    const location = path.join(directory,entry.name);
    const route = prefix + '/' + entry.name;
    if(entry.isDirectory()) { Object.assign(assets,await loadAssets(location,route)); continue; }
    if(!entry.isFile()) continue;
    const data = await readFile(location);
    const ext = path.extname(entry.name).toLowerCase();
    const isText = ['.html','.css','.js','.svg','.json'].includes(ext);
    assets[route] = [mime[ext] || 'application/octet-stream',isText?'text':'base64',data.toString(isText?'utf8':'base64')];
  }
  return assets;
}

const dist = path.join(path.dirname(fileURLToPath(import.meta.url)),'dist');
const [snapshot,assets] = await Promise.all([catalogFromSource(),loadAssets(dist)]);
const bundle = 'const dataRoot=' + JSON.stringify(dataRoot) + ';\nconst dataPaths=' + JSON.stringify(dataPaths)
  + ';\n' + catalogFromSource.toString() + '\n' + makeWorker.toString()
  + '\nexport default makeWorker(' + JSON.stringify(assets) + ',' + JSON.stringify(snapshot) + ');\n';
await mkdir(path.join(dist,'server'),{recursive:true});
await writeFile(path.join(dist,'server','index.js'),bundle);
console.log('Packed ' + Object.keys(assets).length + ' assets and ' + snapshot.length + ' verified 5etools catalog choices.');
