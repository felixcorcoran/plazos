import {
  PlazosError,
  deadline,
  municipalities,
  type DeadlineResult,
  type Language,
  type Regime,
  type Step,
  type Unit,
} from "../../packages/js/src/index.js";
import { TERRITORIES } from "../../packages/js/src/data.generated.js";
import { deadlineIcs } from "./ics.js";
import { UI } from "./i18n.js";

// ------------------------------------------------------------------ state

interface State {
  from: string;
  amount: number;
  unit: Unit;
  regime: Regime;
  urgent: boolean;
  territory: string;
  /** A municipality of Andalucía as typed; it counts when territory is ES-AN. */
  municipality: string;
  second: string;
  extra: string;
  lang: Language;
}

const UNITS: Unit[] = ["business-days", "calendar-days", "months", "years"];

function today(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** The form lives in the address, so a calculation can be shared as a link. */
function readState(): State {
  const q = new URLSearchParams(location.search);
  const unit = q.get("u") as Unit;
  const lang =
    q.get("lang") === "en" ||
    (!q.get("lang") && navigator.language.startsWith("en"))
      ? "en"
      : "es";
  return {
    from: q.get("f") ?? today(),
    amount: Number(q.get("n") ?? 10) || 10,
    unit: UNITS.includes(unit) ? unit : "business-days",
    regime:
      q.get("r") === "civil-procedure" ? "civil-procedure" : "administrative",
    urgent: q.get("urg") === "1",
    territory: q.get("t") ?? "ES-MD",
    municipality: municipalityName(q.get("m") ?? ""),
    second: q.get("t2") ?? "",
    extra: q.get("x") ?? "",
    lang,
  };
}

function writeState(s: State): void {
  const q = new URLSearchParams({
    f: s.from,
    n: String(s.amount),
    u: s.unit,
    r: s.regime,
    t: s.territory,
    lang: s.lang,
  });
  const place = municipalityCode(s);
  if (place) q.set("m", place);
  if (s.second) q.set("t2", s.second);
  if (s.extra.trim()) q.set("x", s.extra.trim());
  if (s.urgent && s.regime === "civil-procedure") q.set("urg", "1");
  history.replaceState(null, "", `?${q}`);
}

// ------------------------------------------------------------ municipalities

/** "Málaga", "malaga" and "MÁLAGA" are the same: no accents, case or extra spaces. */
function plain(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const BY_NAME = new Map(municipalities().map((m) => [plain(m.name), m.code]));

function municipalityName(code: string): string {
  return municipalities().find((m) => m.code === code)?.name ?? "";
}

/** The INE code of the municipality typed, if it counts and is one of the list. */
function municipalityCode(s: State): string | undefined {
  return s.territory === "ES-AN"
    ? BY_NAME.get(plain(s.municipality))
    : undefined;
}

// ------------------------------------------------------------------ helpers

const $ = <T extends HTMLElement>(id: string) =>
  document.getElementById(id) as T;

function escape(text: string): string {
  return text.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!,
  );
}

function utc(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d));
}

function fullDate(iso: string, lang: Language): string {
  return new Intl.DateTimeFormat(lang === "es" ? "es-ES" : "en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(utc(iso));
}

function shortDate(iso: string, lang: Language): string {
  return new Intl.DateTimeFormat(lang === "es" ? "es-ES" : "en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(utc(iso));
}

function addDays(iso: string, n: number): string {
  const d = utc(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// ------------------------------------------------------------------ form

function territoryOptions(
  lang: Language,
  selected: string,
  allowNone: boolean,
): string {
  const t = UI[lang];
  const option = (code: string, name: string) =>
    `<option value="${code}"${code === selected ? " selected" : ""}>${escape(name)}</option>`;
  const regions = TERRITORIES.filter((x) => x.parent === "ES").sort((a, b) =>
    a.name.localeCompare(b.name, "es"),
  );
  const islands = TERRITORIES.filter((x) => x.parent === "ES-CN");
  const others = TERRITORIES.filter((x) => x.code === "ES-CT-ARAN");
  return [
    allowNone ? option("", t.none) : "",
    `<optgroup label="${t.communities}">${regions.map((x) => option(x.code, x.name)).join("")}</optgroup>`,
    `<optgroup label="${t.islands}">${islands.map((x) => option(x.code, x.name)).join("")}</optgroup>`,
    `<optgroup label="${t.other}">${others.map((x) => option(x.code, `${x.name} (Cataluña)`)).join("")}</optgroup>`,
  ].join("");
}

function renderForm(s: State): void {
  const t = UI[s.lang];
  document.documentElement.lang = s.lang;
  document.title = t.page;
  $("title").textContent = t.title;
  $("lead").textContent = t.lead;
  $("lang").textContent = t.language;
  $("lang").setAttribute("lang", s.lang === "es" ? "en" : "es");
  $("form").innerHTML = `
    <label class="field">
      <span>${t.notified}</span>
      <input type="date" id="from" value="${escape(s.from)}" required>
    </label>
    <div class="field">
      <span id="amount-label">${t.amount}</span>
      <div class="row">
        <input type="number" id="amount" min="1" max="3660" value="${s.amount}" aria-labelledby="amount-label" inputmode="numeric">
        <select id="unit" aria-labelledby="amount-label">
          ${UNITS.map((u) => `<option value="${u}"${u === s.unit ? " selected" : ""}>${t.units[u]}</option>`).join("")}
        </select>
      </div>
    </div>
    <fieldset class="field">
      <legend>${t.regime}</legend>
      <label class="choice"><input type="radio" name="regime" value="administrative"${s.regime === "administrative" ? " checked" : ""}> ${t.administrative}</label>
      <label class="choice"><input type="radio" name="regime" value="civil-procedure"${s.regime === "civil-procedure" ? " checked" : ""}> ${t.civil}</label>
      <label class="choice sub"${s.regime === "civil-procedure" ? "" : " hidden"} id="urgent-row"><input type="checkbox" id="urgent"${s.urgent ? " checked" : ""}> ${t.urgent}</label>
    </fieldset>
    <label class="field">
      <span>${t.territory}</span>
      <select id="territory">${territoryOptions(s.lang, s.territory, false)}</select>
    </label>
    <div class="field" id="municipality-row"${s.territory === "ES-AN" ? "" : " hidden"}>
      <label for="municipality">${t.municipality}</label>
      <input type="text" id="municipality" list="municipalities" value="${escape(s.municipality)}" aria-describedby="municipality-hint" autocomplete="off" spellcheck="false">
      <small id="municipality-hint">${t.municipalityHint}</small>
      <small id="municipality-error" class="field-error" hidden>${t.municipalityUnknown}</small>
      <datalist id="municipalities">${municipalities()
        .map((m) => `<option value="${escape(m.name)}"></option>`)
        .join("")}</datalist>
    </div>
    <label class="field">
      <span>${t.second}</span>
      <select id="second">${territoryOptions(s.lang, s.second, true)}</select>
    </label>
    <label class="field">
      <span>${t.extra}</span>
      <input type="text" id="extra" value="${escape(s.extra)}" aria-describedby="extra-hint" autocomplete="off" spellcheck="false">
      <small id="extra-hint">${t.extraHint}</small>
    </label>`;
}

function stateFromForm(previous: State): State {
  return {
    ...previous,
    from: $<HTMLInputElement>("from").value,
    amount: Number($<HTMLInputElement>("amount").value),
    unit: $<HTMLSelectElement>("unit").value as Unit,
    regime: (
      document.querySelector('input[name="regime"]:checked') as HTMLInputElement
    ).value as Regime,
    urgent: $<HTMLInputElement>("urgent").checked,
    territory: $<HTMLSelectElement>("territory").value,
    municipality: $<HTMLInputElement>("municipality").value,
    second: $<HTMLSelectElement>("second").value,
    extra: $<HTMLInputElement>("extra").value,
  };
}

// ------------------------------------------------------------------ result

const ERRORS: Record<string, { es: string; en: string }> = {
  "invalid-date": {
    es: "Escribe una fecha válida.",
    en: "Enter a valid date.",
  },
  "invalid-amount": {
    es: "El plazo tiene que ser un número entero, al menos 1.",
    en: "The deadline must be a whole number, at least 1.",
  },
  "no-data-for-year": {
    es: "El plazo llega a un año cuyo calendario de días inhábiles aún no se ha publicado.",
    en: "The deadline reaches a year whose calendar of non-working days is not published yet.",
  },
  "unknown-territory": {
    es: "Elige un territorio de la lista.",
    en: "Choose a territory from the list.",
  },
};

type DayMark =
  "notified" | "counted" | "range" | "weekend" | "skipped" | "last" | "grace";

function marks(
  result: DeadlineResult,
  from: string,
): Map<string, { mark: DayMark; why?: string }> {
  const out = new Map<string, { mark: DayMark; why?: string }>();
  // Calendar days, months and years count every day; only the end has steps.
  for (let d = addDays(from, 1); d < result.lastDay; d = addDays(d, 1))
    out.set(d, { mark: "range" });
  for (const step of result.steps) {
    if (step.kind === "counted")
      out.set(step.date, { mark: "counted", why: step.text });
    if (step.kind === "skipped" || step.kind === "extended") {
      const weekend =
        step.reason?.kind === "saturday" || step.reason?.kind === "sunday";
      out.set(step.date, {
        mark: weekend ? "weekend" : "skipped",
        why: step.reason?.text ?? step.text,
      });
    }
  }
  out.set(from, { mark: "notified" });
  out.set(result.lastDay, { mark: "last" });
  if (result.filingGrace) out.set(result.filingGrace.date, { mark: "grace" });
  return out;
}

function monthGrid(
  year: number,
  month: number,
  days: Map<string, { mark: DayMark; why?: string }>,
  lang: Language,
): string {
  const name = new Intl.DateTimeFormat(lang === "es" ? "es-ES" : "en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
  const heads =
    lang === "es"
      ? ["L", "M", "X", "J", "V", "S", "D"]
      : ["M", "T", "W", "T", "F", "S", "S"];
  const first = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const cells: string[] = Array.from({ length: first }, () => `<td></td>`);
  for (let day = 1; day <= length; day++) {
    const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const info = days.get(iso);
    const label = info
      ? `${shortDate(iso, lang)}: ${UI[lang].legend[legendKey(info.mark)]}${info.why ? `. ${info.why}` : ""}`
      : "";
    cells.push(
      info
        ? `<td class="d ${info.mark}" title="${escape(label)}"><span aria-label="${escape(label)}">${day}</span></td>`
        : `<td class="d">${day}</td>`,
    );
  }
  while (cells.length % 7) cells.push("<td></td>");
  const rows: string[] = [];
  for (let i = 0; i < cells.length; i += 7)
    rows.push(`<tr>${cells.slice(i, i + 7).join("")}</tr>`);
  return `<table class="month"><caption>${escape(name)}</caption>
    <thead><tr>${heads.map((h) => `<th scope="col" aria-hidden="true">${h}</th>`).join("")}</tr></thead>
    <tbody>${rows.join("")}</tbody></table>`;
}

function legendKey(mark: DayMark): keyof (typeof UI)["es"]["legend"] {
  if (mark === "weekend" || mark === "skipped") return "skipped";
  if (mark === "range") return "counted";
  return mark;
}

function calendar(
  result: DeadlineResult,
  from: string,
  lang: Language,
): string {
  const days = marks(result, from);
  const end = result.filingGrace?.date ?? result.lastDay;
  const months: [number, number][] = [];
  let [y, m] = from.split("-").map(Number) as [number, number];
  const [ey, em] = end.split("-").map(Number) as [number, number];
  while (y < ey || (y === ey && m <= em)) {
    months.push([y, m]);
    m += 1;
    if (m > 12) [y, m] = [y + 1, 1];
  }
  // Long deadlines: the first month and the last two, with a gap between.
  const shown =
    months.length > 4 ? [months[0]!, null, ...months.slice(-2)] : months;
  return shown
    .map((ym) =>
      ym
        ? monthGrid(ym[0], ym[1], days, lang)
        : `<div class="gap" aria-hidden="true">…</div>`,
    )
    .join("");
}

/**
 * The explanation, shortened for reading: a run of counted days is one line,
 * and so is a run of days that do not count, whatever the reasons (August
 * broken up by weekends reads as one line, with each reason and source once).
 */
function grouped(steps: readonly Step[], lang: Language): string {
  interface Line {
    from: string;
    to: string;
    kind: "counted" | "skip" | "other";
    steps: Step[];
  }
  const lines: Line[] = [];
  for (const step of steps) {
    const kind =
      step.kind === "counted"
        ? "counted"
        : step.kind === "skipped"
          ? "skip"
          : "other";
    const last = lines.at(-1);
    if (
      last &&
      kind !== "other" &&
      last.kind === kind &&
      last.to === addDays(step.date, -1)
    ) {
      last.to = step.date;
      last.steps.push(step);
      continue;
    }
    lines.push({ from: step.date, to: step.date, kind, steps: [step] });
  }
  let counted = 0;
  return lines
    .map((line) => {
      const when =
        line.from === line.to
          ? shortDate(line.from, lang)
          : `${shortDate(line.from, lang)} – ${shortDate(line.to, lang)}`;
      let text: string;
      const sources = new Map<string, string>();
      if (line.kind === "counted") {
        const first = counted + 1;
        counted += line.steps.length;
        text =
          lang === "es"
            ? first === counted
              ? `Día hábil ${first}`
              : `Días hábiles ${first} a ${counted}`
            : first === counted
              ? `Business day ${first}`
              : `Business days ${first} to ${counted}`;
      } else if (line.kind === "skip" && line.steps.length > 1) {
        // Each distinct reason once; when there are several, each with its days.
        const reasons: { text: string; dates: string[] }[] = [];
        let weekendDays = 0;
        for (const step of line.steps) {
          const kind = step.reason?.kind;
          const source = step.reason?.source;
          if (source) sources.set(source.id, source.url ?? "#");
          if (kind === "saturday" || kind === "sunday") {
            weekendDays += 1;
            continue;
          }
          const known = reasons.find((r) => r.text === step.text);
          if (known) known.dates.push(step.date);
          else reasons.push({ text: step.text, dates: [step.date] });
        }
        const weekend =
          weekendDays === 2
            ? lang === "es"
              ? "el fin de semana"
              : "the weekend"
            : lang === "es"
              ? "sábados y domingos"
              : "Saturdays and Sundays";
        const parts =
          reasons.length === 1
            ? [reasons[0]!.text]
            : reasons.map(
                (r) =>
                  `${r.dates.map((d) => shortDate(d, lang)).join(", ")}: ${r.text}`,
              );
        if (parts.length === 0)
          text = lang === "es" ? "Fin de semana" : "Weekend";
        else if (weekendDays === 0) text = parts.join("; ");
        else
          text = `${parts.join("; ")}; ${lang === "es" ? "además," : "and"} ${weekend}`;
      } else {
        const step = line.steps[0]!;
        text = step.text;
        const source = step.reason?.source ?? step.source;
        if (source) sources.set(source.id, source.url ?? "#");
      }
      const links = [...sources]
        .map(
          ([id, url]) =>
            ` <a class="src" href="${escape(url)}" target="_blank" rel="noopener">${escape(id)}</a>`,
        )
        .join("");
      const css = line.kind === "skip" ? "skipped" : line.steps[0]!.kind;
      return `<li class="${css}"><span class="when">${when}</span><span class="what">${escape(text)}${links}</span></li>`;
    })
    .join("");
}

function renderResult(s: State): void {
  const t = UI[s.lang];
  const out = $("result");
  const extra = s.extra
    .split(/[\s,;]+/)
    .map((x) => x.trim())
    .filter(Boolean);
  let result: DeadlineResult;
  try {
    result = deadline({
      from: s.from,
      amount: s.amount,
      unit: s.unit,
      regime: s.regime,
      territories: places(s),
      extraNonWorkingDays: extra,
      language: s.lang,
      urgent: s.urgent,
    });
  } catch (error) {
    const code = error instanceof PlazosError ? error.code : "";
    const text =
      ERRORS[code]?.[s.lang] ??
      (error instanceof Error ? error.message : String(error));
    out.innerHTML = `<div class="error" role="alert"><strong>${t.error}.</strong> ${escape(text)}</div>`;
    return;
  }
  const warnings = result.warnings.filter(
    (w) => w.code !== "civil-procedure-grace-period",
  );
  out.innerHTML = `
    <div class="due">
      <p class="label">${t.due}</p>
      <p class="date">${escape(fullDate(result.lastDay, s.lang))}</p>
      ${result.filingGrace ? `<p class="grace">${escape(t.grace(fullDate(result.filingGrace.date, s.lang)))}</p>` : ""}
      ${warnings.map((w) => `<p class="warning">${escape(w.text)}</p>`).join("")}
    </div>
    <section aria-labelledby="cal-title">
      <h2 id="cal-title">${t.calendar}</h2>
      <ul class="legend" aria-hidden="true">
        <li><i class="notified"></i>${t.legend.notified}</li>
        <li><i class="counted"></i>${t.legend.counted}</li>
        <li><i class="skipped"></i>${t.legend.skipped}</li>
        <li><i class="last"></i>${t.legend.last}</li>
        ${result.filingGrace ? `<li><i class="grace"></i>${t.legend.grace}</li>` : ""}
      </ul>
      <div class="months">${calendar(result, s.from, s.lang)}</div>
    </section>
    <section aria-labelledby="steps-title">
      <h2 id="steps-title">${t.explanation}</h2>
      <ol class="steps">${grouped(result.steps, s.lang)}</ol>
    </section>
    <div class="actions">
      <button type="button" id="ics" class="action">${t.addToCalendar}</button>
      <button type="button" id="copy" class="action">${t.copy}</button>
    </div>
    <p id="action-status" class="status" role="status"></p>`;
  $("ics").addEventListener("click", () => downloadIcs(s, result));
  $("copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      $("action-status").textContent = t.copied;
    } catch {
      $("action-status").textContent = t.copyFailed;
    }
  });
}

/** Where the deadline runs: the municipality stands for Andalucía, as it is in it. */
function places(s: State): string[] {
  const first = municipalityCode(s) ?? s.territory;
  return s.second && s.second !== s.territory ? [first, s.second] : [first];
}

function placeName(code: string): string {
  return (
    TERRITORIES.find((x) => x.code === code)?.name ??
    (municipalityName(code) || code)
  );
}

function downloadIcs(s: State, result: DeadlineResult): void {
  const t = UI[s.lang];
  const where = places(s).map(placeName).join(", ");
  const amount = `${s.amount} ${t.units[s.unit]}`;
  const lines = [
    t.ics.notified(fullDate(s.from, s.lang)),
    t.ics.deadline(
      amount,
      s.regime === "administrative" ? t.administrative : t.civil,
      where,
    ),
  ];
  if (result.filingGrace)
    lines.push(t.grace(fullDate(result.filingGrace.date, s.lang)));
  lines.push(t.ics.link(location.href));
  const file = deadlineIcs({
    lastDay: result.lastDay,
    title: t.ics.title(amount),
    description: lines.join("\n"),
    url: location.href,
    now: new Date(),
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([file], { type: "text/calendar;charset=utf-8" }),
  );
  link.download = `plazo-${result.lastDay}.ics`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  $("action-status").textContent = t.icsReady;
}

function renderFooter(s: State): void {
  const t = UI[s.lang];
  $("footer").innerHTML = `<p>${t.footer}</p><p>${t.sources}</p>
    <p><a href="https://github.com/felixcorcoran/plazos">${t.code}</a> · npm: <code>plazos-es</code> · PyPI: <code>plazos-es</code></p>`;
}

// ------------------------------------------------------------------ wiring

let state = readState();

function render(all: boolean): void {
  if (all) {
    renderForm(state);
    renderFooter(state);
  }
  renderResult(state);
  writeState(state);
}

/**
 * A name that is not in the list is marked once the person leaves the field,
 * not while they type; it clears as soon as the name is right.
 */
function checkMunicipality(final: boolean): void {
  const input = $<HTMLInputElement>("municipality");
  const unknown =
    state.territory === "ES-AN" &&
    plain(state.municipality) !== "" &&
    !municipalityCode(state);
  if (unknown && !final && input.getAttribute("aria-invalid") !== "true")
    return;
  input.setAttribute("aria-invalid", String(unknown));
  input.setAttribute(
    "aria-describedby",
    unknown ? "municipality-hint municipality-error" : "municipality-hint",
  );
  $("municipality-error").hidden = !unknown;
}

$("form").addEventListener("input", () => {
  state = stateFromForm(state);
  $("urgent-row").hidden = state.regime !== "civil-procedure";
  $("municipality-row").hidden = state.territory !== "ES-AN";
  checkMunicipality(false);
  render(false);
});
$("form").addEventListener("change", () => checkMunicipality(true));
$("lang").addEventListener("click", () => {
  state = { ...state, lang: state.lang === "es" ? "en" : "es" };
  render(true);
});
render(true);
