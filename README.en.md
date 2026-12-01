# plazos

[Leer en español](README.md)

A library that works out when a legal deadline in Spain runs out. Given a date and a deadline ("10 business days", "1 month"), it returns the last day to meet it and explains every day it counted or skipped, with the reason and its source in the Boletín Oficial del Estado (BOE).

For TypeScript and Python (`plazos-es` on npm and PyPI), with the official calendars inside and no network access while calculating.

> **In development.** This is the base (milestone M0): date arithmetic, shared tests and CI. Deadlines arrive in M1. The plan is in the [design](docs/diseno.md#8-hitos), in Spanish.

## Why

"Ten business days" excludes Saturdays, Sundays and public holidays, but which ones? The national ones, the region's and the town's; when the person lives in one place and the authority sits in another, both (article 30.6 of Ley 39/2015). A month runs from date to date, unless the final month has no such day. And in court, August and 24 December to 6 January do not count. Holiday libraries say which days are holidays; none works out deadlines with these rules.

## How it will be used

```ts
import { deadline } from "plazos-es";

const result = deadline({
  from: "2026-03-10", // day of the notification
  amount: 10,
  unit: "business-days",
  regime: "administrative", // Ley 39/2015
  territories: ["ES-AN"], // Andalusia
});

result.lastDay; // "2026-03-24"
result.steps; // each day counted or skipped, with the reason and the source
```

The design and the nine architecture decision records are in Spanish: [design](docs/diseno.md), [decisions](docs/decisiones/README.md). The code and commits are in English.

## How it is built

I build it with [Claude Code](https://claude.com/claude-code) as an assistant. The decisions are mine: what to build, the design and every architecture decision. I review every change before it goes in, and the rules are checked against the text of the BOE.

## License

MIT. The calendars come from the Boletín Oficial del Estado, cited on every day.
