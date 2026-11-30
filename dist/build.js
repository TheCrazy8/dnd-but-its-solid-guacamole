(() => {
  "use strict";
  const abilities = ["Strength", "Dexterity", "Constitution", "Intelligence", "Wisdom", "Charisma", "Honor", "Sanity"];
  const skills = ["Acrobatics","Animal Handling","Arcana","Athletics","Deception","History","Insight","Intimidation","Investigation","Medicine","Nature","Perception","Performance","Persuasion","Religion","Sleight of Hand","Stealth","Survival"];
  const costs = [0,1,2,3,4,5,7,9];
  const kits = {
    Barbarian:"15 gp · explorer’s pack · greataxe · 4 handaxes",
    Bard:"19 gp · entertainer’s pack · leather armor · 2 daggers · one musical instrument",
    Cleric:"7 gp · priest’s pack · holy symbol · shield · chain shirt · mace",
    Druid:"9 gp · herbalism kit · explorer’s pack · leather armor · shield · sickle · quarterstaff focus",
    Fighter:"4 gp · dungeoneer’s pack · chain mail · greatsword · flail · 8 javelins",
    Monk:"11 gp · explorer’s pack · spear · 5 daggers · one chosen artisan’s tool or instrument",
    Paladin:"9 gp · priest’s pack · holy symbol · chain mail · shield · longsword · 6 javelins",
    Ranger:"7 gp · explorer’s pack · mistletoe focus · studded leather · scimitar · shortsword · longbow · quiver with 20 arrows",
    Rogue:"8 gp · burglar’s pack · thieves’ tools · leather armor · 2 daggers · shortsword · shortbow · quiver with 20 arrows",
    Sorcerer:"28 gp · dungeoneer’s pack · crystal focus · spear · 2 daggers",
    Warlock:"15 gp · scholar’s pack · orb focus · occult book · leather armor · sickle · 2 daggers",
    Wizard:"5 gp · scholar’s pack · spellbook · robe · quarterstaff focus · 2 daggers"
  };
  const origins = {
    Artisan:{scores:[0,1,3],feat:"Crafter",skills:["Investigation","Persuasion"],tools:"One artisan’s tool set",kit:"32 gp · traveler’s clothes · 2 pouches · chosen artisan’s tools"},
    Charlatan:{scores:[1,2,5],feat:"Skilled",skills:["Deception","Sleight of Hand"],tools:"Forgery kit",kit:"15 gp · fine clothes · costume · forgery kit"},
    Entertainer:{scores:[0,1,5],feat:"Musician",skills:["Acrobatics","Performance"],tools:"One musical instrument",kit:"11 gp · traveler’s clothes · perfume · mirror · 2 costumes · chosen instrument"},
    Farmer:{scores:[0,2,4],feat:"Tough",skills:["Animal Handling","Nature"],tools:"Carpenter’s tools",kit:"30 gp · traveler’s clothes · shovel · iron pot · healer’s kit · carpenter’s tools · sickle"},
    Guard:{scores:[0,3,4],feat:"Alert",skills:["Athletics","Perception"],tools:"One gaming set",kit:"12 gp · traveler’s clothes · manacles · hooded lantern · chosen gaming set · light crossbow · quiver with 20 bolts · spear"},
    Guide:{scores:[1,2,4],feat:"Magic Initiate (Druid)",skills:["Stealth","Survival"],tools:"Cartographer’s tools",kit:"3 gp · traveler’s clothes · tent · bedroll · cartographer’s tools · shortbow · quiver with 20 arrows"},
    Hermit:{scores:[2,4,5],feat:"Healer",skills:["Medicine","Religion"],tools:"Herbalism kit",kit:"16 gp · traveler’s clothes · 3 oil flasks · lamp · philosophy book · bedroll · herbalism kit · quarterstaff"},
    Merchant:{scores:[2,3,5],feat:"Lucky",skills:["Animal Handling","Persuasion"],tools:"Navigator’s tools",kit:"22 gp · traveler’s clothes · 2 pouches · navigator’s tools"},
    Noble:{scores:[0,3,5],feat:"Skilled",skills:["History","Persuasion"],tools:"One gaming set",kit:"29 gp · perfume · fine clothes · chosen gaming set"},
    Sailor:{scores:[0,1,4],feat:"Tavern Brawler",skills:["Acrobatics","Perception"],tools:"Navigator’s tools",kit:"20 gp · traveler’s clothes · rope · navigator’s tools · dagger"},
    Scribe:{scores:[1,3,4],feat:"Skilled",skills:["Investigation","Perception"],tools:"Calligrapher’s supplies",kit:"23 gp · 12 parchment sheets · 3 oil flasks · lamp · fine clothes · calligrapher’s supplies"},
    Wayfarer:{scores:[1,4,5],feat:"Lucky",skills:["Insight","Stealth"],tools:"Thieves’ tools",kit:"16 gp · traveler’s clothes · 2 pouches · bedroll · one gaming set · thieves’ tools · 2 daggers"},
    Acolyte:{scores:[3,4,5],feat:"Magic Initiate (Cleric)",skills:["Insight","Religion"],tools:"Calligrapher’s supplies",kit:"8 gp · robe · prayer book · holy symbol · 10 parchment sheets · calligrapher’s supplies"},
    Criminal:{scores:[1,2,3],feat:"Alert",skills:["Sleight of Hand","Stealth"],tools:"Thieves’ tools",kit:"16 gp · traveler’s clothes · 2 pouches · crowbar · thieves’ tools · 2 daggers"},
    Sage:{scores:[2,3,4],feat:"Magic Initiate (Wizard)",skills:["Arcana","History"],tools:"Calligrapher’s supplies",kit:"8 gp · robe · history book · 8 parchment sheets · calligrapher’s supplies · quarterstaff"},
    Soldier:{scores:[0,1,2],feat:"Savage Attacker",skills:["Athletics","Intimidation"],tools:"One gaming set",kit:"14 gp · traveler’s clothes · healer’s kit · gaming set · quiver with 20 arrows · spear · shortbow"}
  };
  const classDice={Barbarian:12,Fighter:10,Paladin:10,Ranger:10,Bard:8,Cleric:8,Druid:8,Monk:8,Rogue:8,Warlock:8,Sorcerer:6,Wizard:6,Artificer:8};
  const classSaves={Barbarian:"Strength, Constitution",Bard:"Dexterity, Charisma",Cleric:"Wisdom, Charisma",Druid:"Intelligence, Wisdom",Fighter:"Strength, Constitution",Monk:"Strength, Dexterity",Paladin:"Wisdom, Charisma",Ranger:"Strength, Dexterity",Rogue:"Dexterity, Intelligence",Sorcerer:"Constitution, Charisma",Warlock:"Wisdom, Charisma",Wizard:"Intelligence, Wisdom",Artificer:"Constitution, Intelligence"};
  const classSkills={
    Barbarian:[2,1,3,7,10,11,17],Bard:[3,...skills.keys()],Cleric:[2,5,6,9,13,14],
    Druid:[2,2,1,6,9,10,11,14,17],Fighter:[2,0,1,3,5,6,7,13,11,17],Monk:[2,0,3,5,6,14,16],
    Paladin:[2,3,6,7,9,13,14],Ranger:[3,1,3,6,8,10,11,16,17],Rogue:[4,0,3,4,6,7,8,11,13,15,16],
    Sorcerer:[2,2,4,6,7,13,14],Warlock:[2,2,4,5,7,8,10,14],Wizard:[2,2,5,6,8,9,10,14]
  };
  const originFeatNames=["Alert","Crafter","Healer","Lucky","Musician","Savage Attacker","Skilled","Tavern Brawler","Tough","Magic Initiate","Magic Initiate (Cleric)","Magic Initiate (Druid)","Magic Initiate (Wizard)"];
  const officialClasses = Object.keys(kits);
  const subclasses = ["Berserker","College of Lore","Life Domain","Circle of the Land","Champion","Warrior of the Open Hand","Oath of Devotion","Hunter","Thief","Draconic Sorcery","Fiend Patron","Evoker"];
  const subclassByClass = Object.fromEntries(officialClasses.map((k,i)=>[k,subclasses[i]]));
  const species = ["Aasimar","Dragonborn","Dwarf","Elf","Gnome","Goliath","Halfling","Human","Orc","Tiefling"];
  // Campaign ability scores: keep six standard array entries for DDB compatibility.
  const pointBudget = 33;
  const extraKeys = ["honor","sanity"];
  const extraDefault = c => c.sourceRaw ? 10 : 8;
  const baseScore = (c,i) => {
    const value = i<6 ? c.stats?.[i] : c[extraKeys[i-6]];
    return value===null || value===undefined || value==="" ? (i<6?8:extraDefault(c)) : Number(value);
  };
  const setBase = (c,i,value) => { if(i<6)c.stats[i]=value;else c[extraKeys[i-6]]=value; };
  const normalizeExtras = c => { for(let i=6;i<8;i++)setBase(c,i,baseScore(c,i));return c; };
  const pointCost = value => Number.isInteger(value) && value>=8 && value<=15 ? costs[value-8] : null;
  const spent = c => abilities.reduce((sum,_,i)=>sum+(pointCost(baseScore(c,i))??0),0);
  const invalidBases = c => abilities.filter((_,i)=>pointCost(baseScore(c,i))===null);
  const canBuy = (c,i,value) => {
    const next=pointCost(value), old=pointCost(baseScore(c,i))??0;
    return next!==null && (next<=old || spent(c)-old+next<=pointBudget);
  };
  const signed = v => v >= 0 ? "+"+v : String(v);
  const effective = (c,i) => i<6 ? (c.statOverrides?.[i] ?? (baseScore(c,i)+Number(c.bonuses?.[i]??0))) : baseScore(c,i);
  const imported = c => Boolean(c.sourceRaw);
  const backgroundRules = c => (!c.backgroundSource || c.backgroundSource==="XPHB") && Object.hasOwn(origins,c.background) ? origins[c.background] : null;
  const finalSkills = c => [...new Set([...(c.skills || []), ...(!imported(c) ? backgroundRules(c)?.skills || [] : [])])];
  const originFeat = c => c.originFeat || (!imported(c) && backgroundRules(c)?.feat) || "";
  function issues(c) {
    const items = [];
    if (!c.name?.trim()) items.push("Enter a character name.");
    if (!c.classes?.length || c.classes.some(k=>!k.name?.trim())) items.push("Choose a class for each level allocation.");
    if (c.classes?.some(k=>k.name && k.level>=3 && !k.subclass)) items.push("Choose the subclass for each class with 3 or more levels, if applicable.");
    if (!c.species || !c.background) items.push("Choose a species and a background.");
    if (!imported(c) && invalidBases(c).length) items.push("Set every base score to 8–15: "+invalidBases(c).join(", ")+".");
    if (!imported(c) && spent(c)!==pointBudget) items.push("Allocate all 33 point-buy points across eight abilities.");
    if (!imported(c) && (c.bonuses || []).reduce((s,v)=>s+Number(v),0)!==3) items.push("Assign three background ability increases.");
    if (!imported(c) && backgroundRules(c) && (c.bonuses || []).some((v,i)=>v && !backgroundRules(c).scores.includes(i))) items.push("Reassign ability increases to the abilities listed for this background.");
    if (!finalSkills(c).length) items.push("Select your skill proficiencies.");
    if (!originFeat(c) && !c.feats?.length) items.push("Record your origin feat.");
    if (!c.equipment?.trim()) items.push("Record your starting equipment or gold.");
    return items;
  }
  function el(tag, cls="", text="") {
    const node=document.createElement(tag);
    if(cls) node.className=cls;
    if(text!=="") node.textContent=text;
    return node;
  }
  function field(title, input) {
    const label=el("label","field"); label.append(el("span","field-label",title),input); return label;
  }
  function input(value, update, opts={}) {
    const node=el(opts.area?"textarea":"input"); node.value=value ?? "";
    if(opts.area) node.rows=opts.rows||3;
    else node.type=opts.number?"number":"text";
    if(opts.min!=null) node.min=opts.min;
    if(opts.max!=null) node.max=opts.max;
    if(opts.placeholder) node.placeholder=opts.placeholder;
    node.addEventListener(opts.number?"change":"input",()=>{
      if (opts.number && !node.checkValidity()) { node.reportValidity(); node.value=value ?? ""; return; }
      update(opts.number && node.value!==""?Number(node.value):node.value);
    });
    return node;
  }
  function button(title, fn, cls="secondary") {
    const b=el("button",cls,title); b.type="button"; b.onclick=fn; return b;
  }
  function panel(title, help) {
    const node=el("section","panel build-panel"); node.append(el("h3","",title));
    if(help) node.append(el("p","muted",help)); return node;
  }
  function select(options,value,update,placeholder="Choose an option") {
    const sel=el("select"); sel.append(new Option(placeholder,""));
    options.forEach(x=>sel.append(new Option(x.label??x,x.value??x)));
    sel.value=value??""; sel.onchange=()=>update(sel.value); return sel;
  }
  function drawStep(step,c,catalog,onChange) {
    const root=el("div","build-step");
    c.classes ||= []; c.stats ||= [8,8,8,8,8,8]; c.bonuses ||= [0,0,0,0,0,0];
    const notify=()=>onChange?.(c);
    const refresh=()=>{notify();render();};
    const simple=(key,value)=>{c[key]=value;notify();};
    function picker(kind, label, obj, key, fallback=[], filter=()=>true, after) {
      const sourceKey=key+"Source";
      const rows=(catalog||[]).filter(x=>x.kind===kind && filter(x));
      const existingNames=new Set(rows.map(x=>x.name));
      const list=[...rows,...fallback.filter(x=>!existingNames.has(x)).map(name=>({name,source:""}))].sort((a,b)=>a.name.localeCompare(b.name));
      const matches=list.findIndex(x=>x.name===obj[key] && (!obj[sourceKey] || obj[sourceKey]===x.source) && (kind!=="subclass" || !obj.subclassParentSource || obj.subclassParentSource===x.parentSource));
      const customId=key+"Custom";
      const custom=obj[customId] || (!!obj[key] && matches<0);
      const wrapper=el("div","build-picker");
      const options=list.map((x,i)=>({label:x.name+(x.source?" · "+x.source:"")+(x.parentSource&&x.kind==="subclass"?" ("+x.parentSource+")":""),value:String(i)}));
      options.push({label:"Enter a custom "+label.toLowerCase(),value:"custom"});
      wrapper.append(field(label,select(options,custom?"custom":matches<0?"":String(matches),value=>{
        obj[customId]=value==="custom";
        const item=list[Number(value)];
        obj[key]=value && value!=="custom"?item.name:""; obj[sourceKey]=value && value!=="custom"?item.source:""; if(kind==="subclass")obj.subclassParentSource=value && value!=="custom"?(item.parentSource||""):"";
        after?.();refresh();
      })));
      if(custom) wrapper.append(field("Custom "+label.toLowerCase(),input(obj[key],v=>{obj[key]=v;notify();})));
      return wrapper;
    }
    function grantedFeatures(){
      if(imported(c)) return [];
      const names=new Set();
      for(const choice of c.classes){
        for(const row of catalog){
          const matches=row.kind==='class' && row.name===choice.name && (!choice.nameSource || row.source===choice.nameSource)
            || row.kind==='subclass' && row.parent===choice.name && (!choice.subclassParentSource || !row.parentSource || row.parentSource===choice.subclassParentSource) && row.name===choice.subclass && (!choice.subclassSource || row.source===choice.subclassSource);
          if(matches) for(const feature of row.features || []) if(feature.level<=choice.level) names.add(feature.name);
        }
      }
      return [...names];
    }
    function classesStep() {
      const section=panel("Class levels","Your first class determines your starting proficiencies and equipment.");
      c.classes.forEach((entry,i)=>{
        const group=el("div","class-row"); group.append(el("h4","",i?"Additional class":"Starting class"));
        const grid=el("div","grid build-grid");
        grid.append(picker("class","Class",entry,"name",[...officialClasses,"Artificer","Pugilist","Gunslinger"],()=>true,()=>{entry.subclass="";entry.hitDie=null;entry.saveProficiencies="";entry.subclassCustom=false;entry.subclassSource="";entry.subclassParentSource="";}),
        field("Class level",input(entry.level,v=>{
          entry.level=Number(v)||1; c.level=c.classes.reduce((sum,k)=>sum+Number(k.level),0); refresh();
        },{number:true,min:1,max:20})));
        group.append(grid);
        if(["Pugilist","Gunslinger","Artificer"].includes(entry.name) || entry.nameCustom){
          const manual=el("div","grid build-grid");
          manual.append(field("Class hit die",select([4,6,8,10,12].map(n=>({label:"d"+n,value:String(n)})),entry.hitDie?String(entry.hitDie):"",v=>{entry.hitDie=Number(v)||null;refresh();},"Use source default")),
            field("Starting save proficiencies",input(entry.saveProficiencies,v=>{entry.saveProficiencies=v;notify();},{placeholder:"Enter from class source"})));
          group.append(manual);
        }
        if(entry.level>=3 || entry.subclass) group.append(picker("subclass","Subclass",entry,"subclass",subclassByClass[entry.name]?[subclassByClass[entry.name]]:[],x=>!x.parent || x.parent.toLowerCase()===String(entry.name).toLowerCase()));
        if(c.classes.length>1) group.append(button("Remove class",()=>{c.classes.splice(i,1);c.level=c.classes.reduce((s,k)=>s+Number(k.level),0);refresh();}));
        section.append(group);
      });
      section.append(button(c.classes.length?"Add another class":"Choose first class",()=>{
        c.classes.push({name:"",level:c.classes.length?1:c.level||3,subclass:""});
        c.level=c.classes.reduce((s,k)=>s+Number(k.level),0);refresh();
      }));
      root.append(section);
      const p=panel("Skill proficiencies","Select skills granted by your class, species, feats, and other choices. Built-in background skills are included automatically.");
      const choices=classSkills[c.classes[0]?.name];
      if(choices){const [count,...indices]=choices;p.append(el("p","muted",c.classes[0].name+" · Choose "+count+" from "+indices.map(i=>skills[i]).join(", ")+". "));}
      const grid=el("div","skills-grid");
      skills.forEach(s=>{
        const box=el("input");box.type="checkbox";box.checked=finalSkills(c).includes(s);box.disabled=!imported(c) && backgroundRules(c)?.skills.includes(s);
        box.onchange=()=>{c.skills=box.checked?[...new Set([...(c.skills||[]),s])]:(c.skills||[]).filter(x=>x!==s);notify();};
        const l=el("label","skill-choice");l.append(box,document.createTextNode(s));grid.append(l);
      });
      p.append(grid);root.append(p);
      const features=panel("Class features");if(grantedFeatures().length)features.append(el("p","muted",grantedFeatures().join(" · ")));features.append(field("Features and choices",input(c.featuresText,v=>simple("featuresText",v),{area:true,placeholder:"Fighting Style, Weapon Mastery, invocations…"})));root.append(features);
    }
    function originStep() {
      const p=panel("Species and background");
      const g=el("div","grid build-grid");
      g.append(picker("species","Species",c,"species",species),picker("background","Background",c,"background",Object.keys(origins)));
      p.append(g,field("Lineage or heritage",input(c.heritage,v=>simple("heritage",v),{placeholder:"e.g. Wood Elf"})));
      const defaults=!imported(c) && backgroundRules(c);
      if(defaults) p.append(el("p","muted","Background proficiencies · "+[...defaults.skills,defaults.tools].join(", ")));
      p.append(picker("feat","Origin feat",c,"originFeat",originFeatNames,x=>x.category==="O" || originFeatNames.includes(x.name)));
      if(defaults && !c.originFeat) p.append(el("p","muted","Included origin feat · "+defaults.feat));
      p.append(field("Languages",input(c.languagesText??(Array.isArray(c.languages)?c.languages.join(", "):c.languages),v=>simple("languagesText",v),{placeholder:"Enter known languages"})));
      root.append(p);
    }
    function abilityStep() {
      const isImport=imported(c);
      const p=panel(isImport?"Imported ability scores":"Point buy · 8 ability scores",isImport?"Imported bonuses and overrides are shown separately. Set Honor and Sanity for this campaign; D&D Beyond does not provide these scores.":"Distribute 33 points among Strength, Dexterity, Constitution, Intelligence, Wisdom, Charisma, Honor and Sanity. All eight use the same 8–15 cost table.");
      if(!isImport){
        const remaining=pointBudget-spent(c);
        p.append(el("strong","balance",remaining>=0?remaining+" points available":(-remaining)+" points over budget"));
        if(invalidBases(c).length)p.append(el("p","error","Choose a base score from 8–15 for: "+invalidBases(c).join(", ")+". Existing out-of-range scores are not changed automatically."));
      }
      const allowed=backgroundRules(c)?.scores;
      if(!isImport)p.append(el("p","muted","Background increases · Choose +2 and +1, or three +1s for the six standard abilities only."+(allowed?" Eligible abilities: "+allowed.map(i=>abilities[i]).join(", ")+".":" Use the abilities granted by your background.")));
      const list=el("div","ability-grid");
      abilities.forEach((a,i)=>{
        const row=el("div","ability-row");row.append(el("h4","",a));
        const base=baseScore(c,i);
        if(isImport) row.append(field("Base",input(base,v=>{if(v!=="")setBase(c,i,v);refresh();},{number:true,min:1,max:30})));
        else {
          const valid=pointCost(base)!==null;
          const sel=select(costs.map((cost,j)=>({label:(j+8)+"  ("+cost+" pt)",value:String(j+8)})),valid?String(base):"",v=>{if(v && canBuy(c,i,Number(v)))setBase(c,i,Number(v));refresh();},valid?"Choose a score":"Current: "+base+" · choose 8–15");
          for(const opt of sel.options)opt.disabled=!opt.value || !canBuy(c,i,Number(opt.value));
          row.append(field("Base",sel));
        }
        if(i>=6){
          row.append(el("span","muted","Campaign ability"));
        } else if(isImport){
          row.append(field("Bonus",input(c.bonuses[i],v=>{c.bonuses[i]=Number(v)||0;refresh();},{number:true})),field("Override",input(c.statOverrides?.[i],v=>{c.statOverrides||=Array(6).fill(null);c.statOverrides[i]=v===""?null:Number(v);refresh();},{number:true,min:1,max:30})));
        } else {
          const used=c.bonuses.slice(0,6).reduce((s,n)=>s+Number(n),0)-Number(c.bonuses[i]);
          const bonus=select(["0","1","2"],String(c.bonuses[i]),v=>{if(v!=="")c.bonuses[i]=Number(v);refresh();});
          for(const op of bonus.options)op.disabled=!op.value || Number(op.value)+used>3 || (Number(op.value)>0 && allowed && !allowed.includes(i));
          row.append(field("Background",bonus));
        }
        const final=effective(c,i);
        row.append(el("strong","ability-result",final+" ("+signed(Math.floor((final-10)/2))+")"));list.append(row);
      });
      p.append(list);root.append(p);
    }
    function loadoutStep() {
      const gear=panel("Equipment");
      const first=c.classes[0]?.name;
      function appendLine(key,line) {c[key]=[c[key],line].filter(Boolean).join("\n");refresh();}
      const lines=[first && kits[first] && [first+" starting package",kits[first]],backgroundRules(c) && [c.background+" starting package",backgroundRules(c).kit]].filter(Boolean);
      for(const [title,text] of lines) {
        const b=button("Add "+title,()=>appendLine("equipment",text));
        b.disabled=(c.equipment||"").split("\n").includes(text);gear.append(b);
      }
      function catalogAdder(parent,label,kind,key){
        const rows=(catalog||[]).filter(x=>x.kind===kind);
        if(!rows.length)return;
        const wrapper=el("div","build-picker"),query=el("input"),sel=el("select"),hint=el("p","muted");
        query.type="search";query.placeholder="Search name or source";
        function update(){const q=query.value.trim().toLowerCase();const matches=rows.filter(r=>[r.name,r.source,r.level??""].join(" ").toLowerCase().includes(q));sel.replaceChildren(new Option("Choose from catalog",""));for(const r of matches.slice(0,100)){const index=rows.indexOf(r);sel.add(new Option(r.name+" · "+r.source+(r.variantTemplate?" (template)":""),String(index)));}hint.textContent=matches.length+" matches"+(matches.length>100?" · refine your search to see more":"");}
        query.oninput=update;sel.onchange=()=>{if(sel.value!==""){const r=rows[Number(sel.value)];appendLine(key,r.name+" ["+r.source+"]");}};wrapper.append(field(label,query),sel,hint);parent.append(wrapper);update();
      }
      catalogAdder(gear,"Add an item","item","equipment");
      gear.append(field("Gear and currency",input(c.equipment,v=>simple("equipment",v),{area:true,placeholder:"Add equipment, quantities, and coins"})));root.append(gear);
      const sp=panel("Spells");catalogAdder(sp,"Add a spell","spell","spells");sp.append(field("Cantrips and spells",input(c.spells,v=>simple("spells",v),{area:true,placeholder:"List your known and prepared spells"})));root.append(sp);
      const p=panel("Additional details");
      const featRows=(catalog||[]).filter(x=>x.kind==="feat" && !(c.feats||[]).includes(x.name) && (!x.prerequisite?.length || x.prerequisite.some(r=>Number(r.level?.level ?? r.level ?? 0)<=c.level)));
      if(featRows.length) p.append(field("Add a feat",select(featRows.map((x,i)=>({label:x.name+" · "+x.source,value:String(i)})),"",i=>{if(i==="")return;c.feats=[...(c.feats||[]),featRows[Number(i)].name];refresh();},"Choose from catalog")));
      for(const name of c.feats||[]){
        const entry=(catalog||[]).find(x=>x.kind==="feat" && x.name===name);
        const requirements=entry?.prerequisite?.map(r=>[r.level && ("Level "+(r.level.level??r.level)),r.other].filter(Boolean).join(", ")).filter(Boolean);
        if(requirements?.length)p.append(el("p","muted",name+" requires "+requirements.join(" or ")));
      }
      p.append(field("Other feats",input((c.feats||[]).join("\n"),v=>simple("feats",v.split("\n").map(s=>s.trim()).filter(Boolean)),{area:true,rows:2})),field("Character notes",input(c.notes,v=>simple("notes",v),{area:true})));root.append(p);
    }
    function review() {
      const p=panel(c.name || "Unnamed adventurer");
      p.append(el("p","character-line",[c.species,c.background,"Level "+(c.level||1)].filter(Boolean).join(" · ")));
      const entries=c.classes.map(k=>[k.name||"Unchosen class",k.level,k.subclass].filter(Boolean).join(" · "));
      const bonuses=Math.min(6,2+Math.floor((Number(c.level||1)-1)/4));
      const list=el("dl","review-list");
      function pair(name,value){if(value!==null && value!==undefined && value!==""){list.append(el("dt","",name),el("dd","",String(value)));}}
      pair("Player",c.player);pair("Pronouns",c.pronouns);pair("Character concept",c.concept);
      pair("Background tool",!imported(c) ? backgroundRules(c)?.tools : null);
      pair("Classes",entries.join("\n"));pair("Proficiency bonus",signed(bonuses));
      pair("Starting class saves",c.classes[0]?.saveProficiencies || classSaves[c.classes[0]?.name]);
      if(!imported(c) && c.classes.length){
        const dice=c.classes.map(k=>k.hitDie || (catalog||[]).find(row=>row.kind==="class" && row.name===k.name && (!k.nameSource || row.source===k.nameSource))?.hitDie || classDice[k.name]);
        if(dice.every(Boolean)){
          const con=Math.floor((effective(c,2)-10)/2);
          const hp=c.classes.reduce((total,k,i)=>total+(i===0?Math.max(1,dice[i]+con):0)+Math.max(0,k.level-(i===0?1:0))*Math.max(1,Math.floor(dice[i]/2)+1+con),0);
          pair("Hit points (fixed average, before features)",hp); pair("Hit dice",c.classes.map((k,i)=>k.level+"d"+dice[i]).join(" + "));
        }
      }
      pair("Ability scores",abilities.map((a,i)=>{const n=effective(c,i);return a.slice(0,3).toUpperCase()+" "+n+" ("+signed(Math.floor((n-10)/2))+")";}).join("   ·   "));
      pair("Skills",finalSkills(c).join(", "));
      pair("Feats",[...new Set([originFeat(c),...(c.feats||[])].filter(Boolean))].join(", "));
      pair("Heritage",c.heritage);pair("Languages",c.languagesText??(Array.isArray(c.languages)?c.languages.join(", "):c.languages));
      pair("Granted class features",grantedFeatures().join(", "));pair("Features and choices",c.featuresText);pair("Equipment",c.equipment);pair("Spells",c.spells);pair("Notes",c.notes);
      p.append(list,button("Print character sheet",()=>window.print()));root.append(p);
      const todo=issues(c);
      if(todo.length){const q=panel("Still to review");const ul=el("ul");todo.forEach(x=>ul.append(el("li","",x)));q.append(ul);root.append(q);}
      if(imported(c))root.append(el("p","muted","Check conditional modifiers, homebrew effects, and class resources against your original D&D Beyond sheet."));
    }
    function render(){root.replaceChildren();({Class:classesStep,Origin:originStep,Abilities:abilityStep,Loadout:loadoutStep,Review:review})[step]?.();}
    render();return root;
  }
  window.drawStep=drawStep;
  window.buildIssues=issues;
  window.buildAbility=effective;
  window.buildFinalSkills=finalSkills;
  window.normalizeCampaignAbilities=normalizeExtras;
})();
