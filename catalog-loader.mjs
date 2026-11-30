// Build-time index of player-facing 5etools data. No book text is bundled.
export const dataRoot = 'https://raw.githubusercontent.com/5etools-mirror-3/5etools-src/main/data/';

// Compact structured roll metadata; do not bundle sourcebook descriptions.
function rollMetadata(r,type){
  const ab=['str','dex','con','int','wis','cha'];
  const dice=/^(?:\d{1,3}d\d{1,4})(?:[+-]\d+)?$/i;
  if(type==='item'||type==='baseitem'){
    if(typeof r.dmg1!=='string'||!dice.test(r.dmg1))return;
    return {damage:r.dmg1,damageType:r.dmgType,category:r.weaponCategory,ability:typeof r.type==='string'&&r.type.split('|')[0]==='R'?1:0,finesse:Array.isArray(r.property)&&r.property.some(p=>typeof p==='string'&&p.split('|')[0]==='F'),magic:Number(r.bonusWeapon)||0,range:typeof r.range==='string'?r.range:undefined};
  }
  if(type==='spell'){
    const found=new Map();
    function visit(x){if(typeof x==='string'){for(const m of x.matchAll(/\{@(?:damage|dice) ([^}]+)\}/g)){const formula=m[1].split('|')[0].replace(/\s/g,'');if(dice.test(formula)&&!found.has(formula))found.set(formula,{formula,label:'Dice'});}}else if(Array.isArray(x))x.forEach(visit);else if(x&&typeof x==='object')Object.values(x).forEach(visit);}
    visit(r.entries);
    return {attack:Array.isArray(r.spellAttack)&&r.spellAttack.length>0,save:Array.isArray(r.savingThrow)?r.savingThrow.map(a=>ab.includes(a)?a.toUpperCase():a).join('/'):undefined,damage:[...found.values()].slice(0,8)};
  }
}

export async function catalogFromSource({root=dataRoot, fetcher=globalThis.fetch, concurrency=6}={}) {
  async function get(file) {
    let last;
    for(let attempt=0;attempt<3;attempt++) {
      try {
        const res=await fetcher(root+file,{signal:AbortSignal.timeout(45000)});
        if(!res.ok) throw Error('HTTP '+res.status);
        return await res.json();
      } catch(e) {last=e;if(attempt<2) await new Promise(r=>setTimeout(r,500*(attempt+1)));}
    }
    throw Error('5etools '+file+': '+last.message);
  }
  const [classIndex,spellIndex]=await Promise.all(['class/index.json','spells/index.json'].map(get));
  const indexed=(dir,index)=>Object.values(index).map(file=>{
    if(typeof file!=='string'||!/^[-\w]+\.json$/i.test(file))throw Error('Unexpected '+dir+' index entry');
    return dir+'/'+file;
  });
  const paths=[...new Set([...indexed('class',classIndex),...indexed('spells',spellIndex),
    'backgrounds.json','races.json','feats.json','items-base.json','items.json','magicvariants.json',
    'optionalfeatures.json','charcreationoptions.json','languages.json','psionics.json','bastions.json','rewards.json',
    'actions.json','deities.json','cultsboons.json','recipes.json','homecrafts.json','vehicles.json'])];
  if(!Object.keys(classIndex).length||!Object.keys(spellIndex).length)throw Error('Empty upstream index');
  const kinds={class:'class',subclass:'subclass',race:'species',subrace:'species',background:'background',feat:'feat',spell:'spell',item:'item',baseitem:'item',magicvariant:'item',optionalfeature:'optionalFeature',charoption:'characterOption',language:'language',psionic:'psionic',bastion:'bastion',facility:'bastion',reward:'reward',action:'action',deity:'deity',cult:'cult',boon:'boon',recipe:'recipe',homecraft:'homecraft',crochetPattern:'homecraft',vehicle:'vehicle',vehicleUpgrade:'vehicleUpgrade',itemMastery:'weaponMastery'};
  const rows=new Map(), classFeatures=new Map(), subclassFeatures=new Map();
  const norm=s=>String(s??'').toLowerCase();
  const key=(...args)=>args.map(norm).join('|');
  const addFeature=(map,k,f)=>{if(!map.has(k))map.set(k,[]);if(typeof f.name==='string'&&Number.isInteger(f.level))map.get(k).push({name:f.name,level:f.level});};
  let cursor=0;
  async function consume(){while(cursor<paths.length){const file=paths[cursor++],data=await get(file);
    for(const f of data.classFeature||[])addFeature(classFeatures,key(f.className,f.classSource),f);
    for(const f of data.subclassFeature||[])addFeature(subclassFeatures,key(f.className,f.classSource,f.subclassShortName,f.subclassSource),f);
    for(const [type,kind] of Object.entries(kinds))for(const r of Array.isArray(data[type])?data[type]:[]){
      const source=r.source||r.inherits?.source||r._copy?.source;
      if(typeof r.name!=='string'||!r.name.trim()||typeof source!=='string')continue;
      const row={kind,name:r.name,source};
      const roll=rollMetadata(r,type);if(roll)row.roll=roll;
      if(type==='subclass'){row.parent=r.className;row.parentSource=r.classSource;row.shortName=r.shortName||r.name;}
      if(type==='subrace'){const parent=r.raceName||r._copy?.raceName;row.parent=parent;row.parentSource=r.raceSource||r._copy?.raceSource;if(parent)row.name=parent+' ('+r.name+')';}
      if(type==='class'&&Number.isInteger(r.hd?.faces))row.hitDie=r.hd.faces;
      if(type==='feat'){
        if(typeof r.category==='string')row.category=r.category;
        // Only keep structured prerequisite metadata used by the builder.
        if(Array.isArray(r.prerequisite))row.prerequisite=r.prerequisite.map(p=>{const q={};if(p.level!=null)q.level=p.level;if(typeof p.other==='string')q.other=p.other;return q;});
      }
      if(type==='spell'&&Number.isInteger(r.level))row.level=r.level;
      if(type==='magicvariant')row.variantTemplate=true;
      if(r.isLegacy||r.legacy)row.legacy=true;
      const id=key(kind,row.name,source,row.parent,row.parentSource);
      // Prefer a concrete item over an identically named variant template.
      if(!rows.has(id)||rows.get(id).variantTemplate&&!row.variantTemplate)rows.set(id,row);
    }
  }}
  await Promise.all(Array.from({length:Math.max(1,Math.min(12,concurrency))},consume));
  const result=[...rows.values()];
  for(const r of result){let fs;
    if(r.kind==='class')fs=classFeatures.get(key(r.name,r.source));
    if(r.kind==='subclass')fs=subclassFeatures.get(key(r.parent,r.parentSource,r.shortName,r.source));
    if(fs?.length)r.features=[...new Map(fs.map(f=>[key(f.level,f.name),f])).values()].sort((a,b)=>a.level-b.level||a.name.localeCompare(b.name));
    delete r.shortName;
  }
  for(const kind of ['class','subclass','species','background','feat','spell','item'])if(!result.some(r=>r.kind===kind))throw Error('Incomplete catalog: missing '+kind);
  return result.sort((a,b)=>a.kind.localeCompare(b.kind)||a.name.localeCompare(b.name)||(Number(b.source==='XPHB')-Number(a.source==='XPHB'))||a.source.localeCompare(b.source)||String(a.parentSource||'').localeCompare(String(b.parentSource||'')));
}

