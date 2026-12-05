import type { IsoDate } from "./dates.js";
import { toDayNumber, toParts } from "./dates.js";
import type { Language, Regime, Unit } from "./types.js";

const MONTHS = {
  es: ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
    "septiembre", "octubre", "noviembre", "diciembre"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August",
    "September", "October", "November", "December"],
}; // prettier-ignore

/** "10 de marzo de 2026" or "10 March 2026". */
export function longDate(date: IsoDate, language: Language): string {
  const [year, month, day] = toParts(toDayNumber(date));
  const name = MONTHS[language][month - 1];
  return language === "es"
    ? `${day} de ${name} de ${year}`
    : `${day} ${name} ${year}`;
}

const UNITS = {
  es: { "business-days": ["día hábil", "días hábiles"], "calendar-days": ["día natural", "días naturales"], months: ["mes", "meses"], years: ["año", "años"] },
  en: { "business-days": ["business day", "business days"], "calendar-days": ["calendar day", "calendar days"], months: ["month", "months"], years: ["year", "years"] },
} as const; // prettier-ignore

export function amountText(
  amount: number,
  unit: Unit,
  language: Language,
): string {
  const [one, many] = UNITS[language][unit];
  return `${amount} ${amount === 1 ? one : many}`;
}

/** "2027", "2027 y 2028", "2027, 2028 y 2029". */
function listOf(items: readonly number[], and: string): string {
  const words = items.map(String);
  return words.length < 2
    ? words.join("")
    : `${words.slice(0, -1).join(", ")} ${and} ${words.at(-1)}`;
}

/** The article each rule comes from, by regime. */
export const LAW = {
  administrative: {
    name: "Ley 39/2015",
    url: "https://www.boe.es/buscar/act.php?id=BOE-A-2015-10565",
    start: "art. 30.3",
    startMonths: "art. 30.4",
    business: "art. 30.2",
    nonWorking: "art. 30.2",
    months: "art. 30.4",
    extension: "art. 30.5",
  },
  "civil-procedure": {
    name: "Ley de Enjuiciamiento Civil",
    url: "https://www.boe.es/buscar/act.php?id=BOE-A-2000-323",
    start: "art. 133.1",
    startMonths: "art. 133.1",
    business: "art. 133.2",
    nonWorking: "art. 130.2",
    months: "art. 133.3",
    extension: "art. 133.4",
  },
} as const satisfies Record<Regime, object>;

export const T = {
  es: {
    saturday: "Sábado",
    sunday: "Domingo",
    holiday: (where: string) => `Inhábil en ${where}`,
    localHoliday: "fiesta local",
    noLocalHolidays: (name: string, years: readonly number[]) =>
      `Los festivos locales de ${name}${years.length ? ` para ${listOf(years, "y")}` : ""} aún no están en los datos: añádelos en extraNonWorkingDays.`,
    extra: "Día inhábil añadido en extraNonWorkingDays",
    august: "Agosto es inhábil a efectos procesales (LEC, art. 130.2)",
    christmas: "Del 24 de diciembre al 6 de enero es inhábil a efectos procesales (LEC, art. 130.2)",
    start: (date: IsoDate, amount: string, article: string) =>
      `Notificación o publicación el ${longDate(date, "es")}. Plazo de ${amount}; se cuenta desde el día siguiente (${article}).`,
    counted: (n: number, total: number) => `Día hábil ${n} de ${total}`,
    targetDays: (amount: string) => `${amount} después de la notificación`,
    targetSameDay: "Mismo día del mes que la notificación (de fecha a fecha)",
    targetLastDay: "El mes de vencimiento no tiene ese día: vence el último día del mes",
    extended: (article: string) => `El último día es inhábil: el plazo pasa al siguiente día hábil (${article})`,
    end: (date: IsoDate) => `Último día del plazo: ${longDate(date, "es")}`,
    grace: (date: IsoDate) =>
      `En procesal civil, un escrito sujeto a este plazo puede presentarse hasta las 15:00 del ${longDate(date, "es")} (LEC, art. 135.5).`,
  },
  en: {
    saturday: "Saturday",
    sunday: "Sunday",
    holiday: (where: string) => `Non-working day in ${where}`,
    localHoliday: "local holiday",
    noLocalHolidays: (name: string, years: readonly number[]) =>
      `The local holidays of ${name}${years.length ? ` for ${listOf(years, "and")}` : ""} are not in the data yet: add them in extraNonWorkingDays.`,
    extra: "Non-working day added in extraNonWorkingDays",
    august: "August is non-working for court proceedings (LEC, art. 130.2)",
    christmas: "24 December to 6 January is non-working for court proceedings (LEC, art. 130.2)",
    start: (date: IsoDate, amount: string, article: string) =>
      `Notified or published on ${longDate(date, "en")}. Deadline of ${amount}, counted from the next day (${article}).`,
    counted: (n: number, total: number) => `Business day ${n} of ${total}`,
    targetDays: (amount: string) => `${amount} after the notification`,
    targetSameDay: "Same day of the month as the notification (date to date)",
    targetLastDay: "The final month has no such day: the deadline ends on its last day",
    extended: (article: string) => `The last day is non-working: the deadline moves to the next working day (${article})`,
    end: (date: IsoDate) => `Last day of the deadline: ${longDate(date, "en")}`,
    grace: (date: IsoDate) =>
      `In civil procedure, a filing subject to this deadline can be made until 15:00 on ${longDate(date, "en")} (LEC, art. 135.5).`,
  },
} as const; // prettier-ignore
