# Instructions for agents

## Before working on interfaces

- **Before creating or modifying any interface, read [STYLES.md](STYLES.md) in full and consult the references for the relevant category in `/styles`, relative to the project root.** Do not assume these documents were loaded automatically.
- `STYLES.md` is the normative source of design and user-experience principles, agnostic to frameworks and languages. Keep the doctrine in that document, without duplicating it here.
- `/styles` is the primary reference for the parent styles, examples and doctrines specific to each category. These references refine the principles of `STYLES.md` without contradicting its mandatory rules.
- Each category holds whole-screen scenarios (`scenarios.jsx`). When building a screen that resembles one (live data over a socket, a chat with meta-information, a DevOps or infra dashboard, a market view), start from that scenario and adapt it.
- If `/styles` or the relevant category does not exist, follow `STYLES.md`. Do not invent missing references.
- Before concluding, apply the verification section of `STYLES.md` to the implemented interface.

## Language

- Write everything in English: code, comments, identifiers, documentation, commit messages and the files in this repository, including file and folder names.
- English is the source language of user-facing text, held in the message catalog. Other languages are translations of it.

## Internationalization

- **Every app and every design system must support internationalization.** `STYLES.md` holds the doctrine; this section holds the technology choices.
- Do not write user-visible text inline. Put it in the message catalog and refer to it by identifier, with named placeholders and plural rules. Include accessible names, placeholders, titles and alternative text.
- For JavaScript frontends, use **i18next** as the message engine. Its core is framework-agnostic, so reach it only through a thin local wrapper: the framework-independent logic lives in a plain module and the framework binding is one small file. The reference implementation is in `/styles/i18n` (`core.js` and `react.jsx`). Components import the wrapper, never `i18next`. Do not write your own message engine; write only the binding.
- Set technical text (ids, hosts, paths, numbers, times, codes) in monospace, always left-to-right. In catalog messages mark it with the `<m>…</m>` tag, which the wrapper renders as mono; the tag stays inside the message so a translator can move it.
- Plural forms use CLDR categories as i18next key suffixes (`key_one`, `key_other`, and for languages such as Arabic `key_zero`, `key_two`, `key_few`, `key_many`). Never assume two forms.
- Use `Intl` for dates, numbers, currency, units, lists and relative time, with the user's locale and never a fixed one.
- Set `lang` and `dir` on `<html>` from the active locale, and update them when the locale changes.
- With Tailwind, use logical utilities and never physical ones: `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`, `border-s-*`, `border-e-*`, `rounded-s-*`, `rounded-e-*`. Do not use `ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right`, `border-l-*` or `border-r-*`. Use the `rtl:` variant only to mirror directional icons.
- For other languages and platforms, preserve the principles of `STYLES.md` and use the platform's native internationalization facilities.
- Keep the source language and at least one right-to-left locale in the catalogs, plus a pseudo-locale (expanded, accented text), so layouts can be tested.

## Framework-agnostic by default

- When implementing anything, prefer framework-agnostic options: standards (the web platform, CSS, `Intl`, CLDR, plain JSON) over framework features, and libraries with a framework-independent core and thin adapters over libraries tied to one framework.
- Keep logic, state, formatting, data access and internationalization in plain modules that import no UI framework. Put the framework in a thin layer at the edge (components, hooks, bindings), so replacing it rewrites that layer and nothing under it.
- Design assets follow the same rule: tokens are CSS variables, not a framework's theme objects.
- If a framework-specific option is clearly better, use it and record why next to the choice.

## Implementing JavaScript frontends

- For every JavaScript frontend, use **React** and **Tailwind CSS** for styling.
- React is the UI layer; the section above governs everything beneath it. This technology choice is specific to JavaScript frontends. When deriving rules for other languages or platforms, preserve the principles of `STYLES.md` and use the appropriate native capabilities, without imposing React or Tailwind outside that context.
