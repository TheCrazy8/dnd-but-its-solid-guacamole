(() => {
  "use strict";

  const abilityNames = ["strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma"];
  const skillNames = ["Acrobatics", "Animal Handling", "Arcana", "Athletics", "Deception", "History", "Insight",
    "Intimidation", "Investigation", "Medicine", "Nature", "Perception", "Performance", "Persuasion",
    "Religion", "Sleight of Hand", "Stealth", "Survival"];
  const catalogKinds = {class:"class", subclass:"subclass", race:"species", subrace:"species", species:"species",
    background:"background", feat:"feat", spell:"spell", item:"item", baseitem:"item"};
  const list = value => Array.isArray(value) ? value : [];
  const string = value => typeof value === "string" ? value.trim() : "";
  const named = value => string(value?.definition?.name) || string(value?.name);
  const unique = values => [...new Set(values.filter(Boolean))];
  const numeric = value => typeof value === "number" && Number.isFinite(value);
  const rowsById = rows => abilityNames.map((_, i) => list(rows).find(row => row?.id === i + 1)?.value);

  function fromJSON(raw) {
    if (typeof raw !== "string") return raw;
    try { return JSON.parse(raw.replace(/^\uFEFF/, "")); }
    catch { throw new Error("This file does not contain valid JSON."); }
  }

  function catalog(raw) {
    const data = fromJSON(raw);
    const result = [];
    const seen = new Set();
    for (const [key, kind] of Object.entries(catalogKinds)) {
      for (const row of list(data?.[key])) {
        if (!string(row?.name)) continue;
        const parent = string(key === "subrace" ? row.raceName : row.className);
        const name = key === "subrace" && parent ? parent + " (" + string(row.name) + ")" : string(row.name);
        const source = string(row.source) || string(data?._meta?.sources?.[0]?.json) || "Homebrew";
        const id = JSON.stringify([kind, name, source, parent, row.classSource]).toLowerCase();
        if (seen.has(id)) continue;
        seen.add(id);
        const entry = {kind, name, source};
        if (parent) entry.parent = parent;
        if (string(row.classSource)) entry.parentSource = string(row.classSource);
        if (key === "class" && numeric(row.hd?.faces)) entry.hitDie = row.hd.faces;
        if (key === "spell" && numeric(row.level)) entry.level = row.level;
        if (key === "feat") {
          if (string(row.category)) entry.category = string(row.category);
          if (Array.isArray(row.prerequisite)) entry.prerequisite = row.prerequisite;
        }
        result.push(entry);
      }
    }
    return result;
  }

  function activeModifiers(data) {
    const result = [];
    for (const [group, modifiers] of Object.entries(data.modifiers || {})) {
      if (group !== "item") result.push(...list(modifiers).filter(Boolean));
    }
    for (const item of list(data.inventory)) {
      if (!item?.definition || (!item.equipped && item.definition.canEquip !== false)) continue;
      if (item.definition.canAttune && !item.isAttuned) continue;
      result.push(...list(item.definition.grantedModifiers).filter(Boolean));
    }
    return result;
  }

  function abilities(data, modifiers) {
    const stats = rowsById(data.stats);
    if (!stats.every(value => Number.isInteger(value) && value >= 1)) {
      throw new Error("This character is missing a base ability score. Finish its abilities in D&D Beyond and import it again.");
    }
    const bonuses = rowsById(data.bonusStats).map(value => numeric(value) ? value : 0);
    const overrides = rowsById(data.overrideStats);
    const fixed = Array(6).fill(null);
    for (const mod of modifiers) {
      if (string(mod.restriction) || !numeric(mod.value)) continue;
      const index = abilityNames.findIndex(name => mod.subType === name + "-score");
      if (index === -1) continue;
      if (mod.type === "bonus") bonuses[index] += mod.value;
      if (mod.type === "set" && mod.value > 0) fixed[index] = Math.max(fixed[index] || 0, mod.value);
    }
    const statOverrides = overrides.map((value, i) => numeric(value) && value > 0 ? value :
      fixed[i] > stats[i] + bonuses[i] ? fixed[i] : null);
    return {stats, bonuses, statOverrides};
  }

  function biography(data) {
    const result = [];
    for (const group of [data.traits, data.notes]) {
      if (!group || typeof group !== "object") continue;
      for (const [key, value] of Object.entries(group)) {
        if (!string(value)) continue;
        const label = key.replace(/([a-z])([A-Z])/g, "$1 $2");
        result.push(label[0].toUpperCase() + label.slice(1) + ": " + string(value));
      }
    }
    return result.join("\n\n");
  }

  function equipment(data) {
    const lines = [...list(data.inventory), ...list(data.customItems)].filter(item => named(item)).map(item => {
      const quantity = numeric(item.quantity) && item.quantity !== 1 ? " ×" + item.quantity : "";
      const flags = [item.equipped && "equipped", item.isAttuned && "attuned"].filter(Boolean);
      return named(item) + quantity + (flags.length ? " (" + flags.join(", ") + ")" : "");
    });
    const coins = ["pp","gp","ep","sp","cp"].filter(key => numeric(data.currencies?.[key]) && data.currencies[key] !== 0)
      .map(key => data.currencies[key] + " " + key);
    if (coins.length) lines.push("Coins: " + coins.join(", "));
    return lines.join("\n");
  }

  function featureLines(data, level) {
    const groups = [];
    const add = (label, names) => {
      const entries = unique(names);
      if (entries.length) groups.push(label + ": " + entries.join(", "));
    };
    const eligible = (row, atLevel) => {
      const feature = row?.definition || row;
      return feature && !feature.hideInSheet && (!feature.requiredLevel || feature.requiredLevel <= atLevel);
    };
    for (const cls of data.classes) {
      // Expanded exports list all future class features. Prefer the selected
      // character's rows, falling back to its class and subclass definitions.
      if (list(cls.classFeatures).length) {
        const unlocked = cls.classFeatures.filter(row => eligible(row, cls.level));
        const fromSubclass = row => row.definition?.isSubClassFeature ||
          (cls.subclassDefinition?.id && row.definition?.classId === cls.subclassDefinition.id);
        add(named(cls), unlocked.filter(row => !fromSubclass(row)).map(named));
        if (cls.subclassDefinition?.name) add(cls.subclassDefinition.name, unlocked.filter(fromSubclass).map(named));
      } else {
        for (const definition of [cls.definition, cls.subclassDefinition]) {
          if (definition?.name) add(definition.name, list(definition.classFeatures).filter(row => eligible(row, cls.level)).map(named));
        }
      }
    }
    add("Species", list(data.race?.racialTraits).filter(row => eligible(row, level)).map(named));
    add("Feats", list(data.feats).map(named));
    return groups.join("\n");
  }

  function hitPointFields(data) {
    const result = {};
    for (const key of ["baseHitPoints","bonusHitPoints","overrideHitPoints","removedHitPoints","temporaryHitPoints","maximumHitPoints","currentHitPoints"]) {
      if (numeric(data[key])) result[key] = data[key];
    }
    return result;
  }

  function ddb(raw) {
    const sourceRaw = fromJSON(raw);
    const data = sourceRaw?.data ?? sourceRaw;
    if (!string(data?.name) || !list(data.classes).length || !Array.isArray(data.stats)) {
      throw new Error("Choose D&D Beyond character JSON containing a name, classes, and ability scores.");
    }
    const classes = data.classes.map(row => {
      if (!named(row) || !Number.isSafeInteger(row.level) || row.level < 1) {
        throw new Error("A class in this character is missing its name or level.");
      }
      return {name:named(row), level:row.level, subclass:string(row.subclassDefinition?.name)};
    });
    const spellLists = [...Object.values(data.spells || {}).map(list), ...list(data.classSpells).map(row => list(row?.spells))];
    const mods = activeModifiers(data);
    const proficient = new Set(mods.filter(mod => ["proficiency","expertise"].includes(mod.type) && !string(mod.restriction))
      .map(mod => mod.subType));
    const level = classes.reduce((sum, row) => sum + row.level, 0);
    const languages = unique(mods.filter(mod => mod.type === "language" && !string(mod.restriction))
      .map(mod => string(mod.friendlySubtypeName) || string(mod.subType).replaceAll("-", " ")));
    const bg = data.background;
    const customName = string(bg?.customBackground?.name);
    return {
      name:string(data.name),
      classes,
      level,
      featuresText:featureLines(data, level),
      languagesText:languages.join(", "),
      ...hitPointFields(data),
      species:string(data.race?.fullName) || named(data.race) || string(data.race?.baseName) || named(data.species),
      background:(bg?.hasCustomBackground ? customName : "") || named(bg) || customName,
      ...abilities(data, mods),
      equipment:equipment(data),
      spells:unique(spellLists.flat().map(named)).join("\n"),
      feats:unique(list(data.feats).map(named)),
      skills:skillNames.filter(skill => proficient.has(skill.toLowerCase().replaceAll(" ", "-"))),
      notes:biography(data),
      sourceRaw
    };
  }

  window.InkImport = Object.freeze({ddb, catalog});
})();
