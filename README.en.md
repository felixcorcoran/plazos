# plazos

[![CI](https://github.com/felixcorcoran/plazos/actions/workflows/ci.yml/badge.svg)](https://github.com/felixcorcoran/plazos/actions/workflows/ci.yml) [![npm](https://img.shields.io/npm/v/plazos-es)](https://www.npmjs.com/package/plazos-es) [![PyPI](https://img.shields.io/pypi/v/plazos-es)](https://pypi.org/project/plazos-es/) [![MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

[Leer en español](README.md)

Works out when a legal deadline in Spain runs out. Given a date and a deadline ("10 business days", "1 month"), it returns the last day to meet it and explains every day it counted or skipped, with the reason and its source in the Boletín Oficial del Estado (BOE).

For TypeScript and Python (`plazos-es` on npm and PyPI), with no dependencies, the official calendars for 2024 to 2027 and the local holidays of every municipality in Andalucía inside and no network access while calculating. And a [web calculator](https://felixcorcoran.github.io/plazos/) that runs it in the browser.

## Why

"Ten business days" excludes Saturdays, Sundays and public holidays, but which ones? The national ones, the region's and the town's; when the person lives in one place and the authority sits in another, both (article 30.6 of Ley 39/2015). A month runs from date to date, unless the final month has no such day. And in court, August and 24 December to 6 January do not count. Holiday libraries say which days are holidays; none works out deadlines with these rules.

## Use

```bash
npm install plazos-es
pip install plazos-es
```

```ts
import { deadline } from "plazos-es";

const result = deadline({
  from: "2026-03-10", // day of the notification or publication
  amount: 10,
  unit: "business-days", // "business-days" | "calendar-days" | "months" | "years"
  regime: "administrative", // Ley 39/2015, or "civil-procedure" (LEC)
  territories: ["ES-GA"], // Galicia
  language: "en",
});

result.lastDay; // "2026-03-25"
result.steps; // every day counted or skipped, with its reason and source
```

In Python the same function takes `from_` (`from` is a keyword) and returns `last_day`. Both implementations give the same result and the same explanation word for word: they pass the same shared tests. Territories are ISO 3166-2 regions (`ES-AN`), Canary islands (`ES-CN-TF`), Arán (`ES-CT-ARAN`) or municipalities by INE code (`INE-29067`, Málaga, with its local holidays in Andalucía; `municipalities()` lists the 785 with their names). Several territories mean a day non-working in any of them does not count (article 30.6). In civil procedure the result adds `filingGrace`: a filing can still be made until 15:00 on the next working day (LEC article 135.5).

From a terminal, both packages install the same `plazos-es` command:

```console
$ npx plazos-es 2026-03-10 10 business-days -r administrative -t ES-GA --lang en
Runs out on 2026-03-25.
…
```

(`uvx plazos-es` in Python.) `-q` prints only the date and `--json` the whole result.

## What it does not do

Local holidays outside Andalucía are not in the data yet (pass them in `extraNonWorkingDays`; the result warns). Andalucía's are in for 2026 and 2027, from its bulletin, the BOJA. A year without a published calendar is an error, never a guess. Hours, other courts and substantive Civil Code periods are out of scope. It applies each law's general rule; it is not legal advice.

## Inside

The design and the ten architecture decision records are in Spanish: [design](docs/diseno.md), [decisions](docs/decisiones/README.md). The code and commits are in English.

## How it is built

I build it with [Claude Code](https://claude.com/claude-code) as an assistant. The decisions are mine: what to build, the design and every architecture decision. I review every change before it goes in, and the rules and data are checked against the text of the BOE.

## License

MIT. The calendars come from the Boletín Oficial del Estado, cited on every day.
