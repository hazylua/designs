// Catalog check for styles/i18n/messages.js.
//   - every key of the source language (en) exists in every locale, and no locale has a key en lacks
//   - a plural base (a key with a CLDR suffix: _zero, _one, _two, _few, _many, _other) has every category the locale uses,
//     as Intl.PluralRules reports it (pt-BR needs _many, Arabic all six), and no category the locale does not use
//   - placeholders ({{name}}, by name) and <m> tags match en: for a plain key exactly; for a plural, the _other form
//     exactly, and the other forms may drop them (Arabic zero and one spell the number out) but not add any
//   - <m> and <b> tags are balanced; en-XA (the pseudo-locale) has exactly the keys of en
//   - call sites: every literal key passed to t(), rich() or runs() exists, and a tagged message goes through rich() or runs()
// Usage: node styles/checks/i18n.mjs [styles-folder]
import { existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { cli, failure, ignores, lineIndex, read, stylesRoot, walk } from "./lib.mjs";

const CATEGORIES = ["zero", "one", "two", "few", "many", "other"];
const PLURAL = new RegExp(`^(.+)_(${CATEGORIES.join("|")})$`);
const SOURCE = "en";

const placeholders = (text) => [...new Set([...text.matchAll(/\{\{\s*([\w.]+)[^}]*\}\}/g)].map((m) => m[1]))].sort();
const count = (text, re) => (text.match(re) ?? []).length;
const mTags = (text) => count(text, /<m>/g);

export async function check(root = stylesRoot()) {
  const file = join(root, "i18n", "messages.js");
  if (!existsSync(file)) return [failure(root, file, 0, "i18n", "the catalog does not exist")];
  const src = read(file);
  const at = lineIndex(src);
  const out = [];

  let resources;
  try {
    ({ resources } = await import(pathToFileURL(file).href));
  } catch (e) {
    return [failure(root, file, 0, "i18n", `the catalog does not load as a plain module: ${e.message}`)];
  }
  if (!resources?.[SOURCE]?.translation) return [failure(root, file, 0, "i18n", "the catalog exports no resources.en.translation")];

  // The line of a key (or of its first plural form) inside a locale's `const <name> = {` block, for the report.
  const blockStart = (locale) => {
    const quoted = locale.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const name = src.match(new RegExp(`["']?${quoted}["']?\\s*:\\s*\\{\\s*translation\\s*:\\s*([\\w$]+)`))?.[1];
    const at = name ? src.search(new RegExp(`(?:const|let|var)\\s+${name.replace(/\$/g, "\\$")}\\s*=`)) : -1;
    return at;
  };
  const lineOf = (locale, key) => {
    const start = blockStart(locale);
    if (start < 0) return 0;
    const re = new RegExp(`["']${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:_(?:${CATEGORIES.join("|")}))?["']\\s*:`, "g");
    re.lastIndex = start;
    const hit = re.exec(src);
    return hit ? at(hit.index) : at(start);
  };
  const report = (locale, key, message) => out.push(failure(root, file, lineOf(locale, key), "i18n", `${locale} ${key}: ${message}`));

  /** Groups a catalog by base key: { base: { plural: bool, forms: { category|"": text } } }. */
  const group = (catalog) => {
    const bases = new Map();
    for (const [key, text] of Object.entries(catalog)) {
      const m = key.match(PLURAL);
      const base = m ? m[1] : key;
      const entry = bases.get(base) ?? { plural: false, forms: {} };
      if (m) entry.plural = true;
      entry.forms[m ? m[2] : ""] = String(text);
      bases.set(base, entry);
    }
    return bases;
  };

  const source = group(resources[SOURCE].translation);
  const enKeys = Object.keys(resources[SOURCE].translation).sort();

  for (const [locale, { translation }] of Object.entries(resources)) {
    const catalog = group(translation ?? {});
    let categories;
    try {
      categories = new Intl.PluralRules(locale).resolvedOptions().pluralCategories;
    } catch {
      out.push(failure(root, file, 0, "i18n", `${locale}: Intl.PluralRules does not know this locale`));
      continue;
    }

    if (locale === "en-XA") {
      const keys = Object.keys(translation ?? {}).sort();
      if (keys.join("\n") !== enKeys.join("\n")) out.push(failure(root, file, 0, "i18n", "en-XA: the pseudo-locale must have exactly the keys of en"));
    }

    for (const [base, entry] of catalog) if (!source.has(base)) report(locale, base, "not in en (en is the source: add it there or remove it here)");

    for (const [base, en] of source) {
      const entry = catalog.get(base);
      if (!entry) {
        report(SOURCE, base, `missing in ${locale}`);
        continue;
      }
      // Counts and ages are technical text: their placeholder sits inside <m>…</m> (rendered mono with rich()).
      // en-XA is generated from en, so en reports it once.
      const bare = new Set();
      for (const text of Object.values(entry.forms)) {
        for (const p of placeholders(text.replace(/<m>[\s\S]*?<\/m>/g, ""))) if (p === "count" || p === "age") bare.add(p);
      }
      if (bare.size && locale !== "en-XA") report(locale, base, `${[...bare].map((p) => `{{${p}}}`).join(" and ")} outside <m>…</m>: wrap counts and ages in <m>`);
      for (const [form, text] of Object.entries(entry.forms)) {
        for (const tag of ["m", "b"]) {
          if (count(text, new RegExp(`<${tag}>`, "g")) !== count(text, new RegExp(`</${tag}>`, "g"))) report(locale, keyOf(base, form), `unbalanced <${tag}> tags`);
        }
      }
      if (en.plural !== entry.plural) {
        report(locale, base, en.plural ? "en has plural forms; this locale has a plain key" : "en has a plain key; this locale has plural forms");
        continue;
      }
      if (!entry.plural) {
        compare(locale, base, en.forms[""], entry.forms[""], true);
        continue;
      }
      const have = Object.keys(entry.forms);
      const missing = categories.filter((c) => !have.includes(c));
      const extra = have.filter((c) => !categories.includes(c));
      if (missing.length) report(locale, base, `plural forms missing for CLDR categories: ${missing.map((c) => `${base}_${c}`).join(", ")}`);
      if (extra.length) report(locale, base, `plural forms for categories ${locale} does not use: ${extra.map((c) => `${base}_${c}`).join(", ")}`);
      const enOther = en.forms.other ?? "";
      for (const [form, text] of Object.entries(entry.forms)) {
        if (locale === SOURCE && form === "other") continue;
        compare(locale, keyOf(base, form), enOther, text, form === "other");
      }
    }
  }

  function compare(locale, key, enText, text, exact) {
    if (locale === SOURCE && exact) return;
    const want = placeholders(enText);
    const got = placeholders(text);
    if (exact) {
      if (want.join() !== got.join()) report(locale, key, `placeholders {{${got.join("}}, {{")}}} differ from en {{${want.join("}}, {{")}}}`.replace(/\{\{\}\}/g, "none"));
      if (mTags(enText) !== mTags(text)) report(locale, key, `${mTags(text)} <m> tag(s), en has ${mTags(enText)}`);
    } else {
      const added = got.filter((p) => !want.includes(p));
      if (added.length) report(locale, key, `placeholders not in en: {{${added.join("}}, {{")}}}`);
      if (mTags(text) > mTags(enText)) report(locale, key, `${mTags(text)} <m> tag(s), more than en's ${mTags(enText)}`);
    }
  }

  // Call sites: a literal key passed to t(), rich() or runs() must exist in en, and a message with a <m> or <b> tag must go through
  // rich() or runs() (t() would print the tag). A t() call whose result is embedded in another rich() message says so with
  // `check-ignore: t-tagged <reason>`.
  const enBases = group(resources[SOURCE].translation);
  for (const source of walk(root, [".jsx", ".js"])) {
    if (/[\\/](checks|i18n)[\\/]/.test(source)) continue;
    const text = read(source);
    const line = lineIndex(text);
    const { ignored } = ignores(text);
    for (const m of text.matchAll(/\b(t|rich|runs)\(\s*["']([\w.-]+)["']/g)) {
      const [, fn, key] = m;
      const entry = enBases.get(key);
      if (!entry) {
        out.push(failure(root, source, line(m.index), "i18n", `${fn}("${key}"): the key is not in the catalog`));
      } else if (fn === "t" && Object.values(entry.forms).some((v) => /<[bm]>/.test(v)) && !ignored(line(m.index), "t-tagged")) {
        out.push(failure(root, source, line(m.index), "i18n", `t("${key}"): the message has tags, render it with rich()`));
      }
    }
  }

  return out;
}

const keyOf = (base, form) => (form ? `${base}_${form}` : base);

await cli(import.meta.url, "i18n", check);
