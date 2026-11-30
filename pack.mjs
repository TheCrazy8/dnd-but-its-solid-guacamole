import {mkdir, readdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import {catalogFromSource} from './catalog-loader.mjs';

function makeWorker(assets, snapshot) {
  const json = (value, status=200, headers={}) => Response.json(value,{status,headers:{'cache-control':'no-store','x-content-type-options':'nosniff',...headers}});
  // The complete catalog is built once, rather than issuing dozens of requests per visitor.
  async function catalog() {
    return json(snapshot,200,{'cache-control':'public, max-age=300'});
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
const bundle = makeWorker.toString() + '\nexport default makeWorker(' + JSON.stringify(assets) + ',' + JSON.stringify(snapshot) + ');\n';
await mkdir(path.join(dist,'server'),{recursive:true});
await writeFile(path.join(dist,'server','index.js'),bundle);
console.log('Packed ' + Object.keys(assets).length + ' assets and ' + snapshot.length + ' verified 5etools catalog choices.');
