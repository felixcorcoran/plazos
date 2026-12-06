import type { Language } from "../../packages/js/src/index.js";

export const UI = {
  es: {
    page: "plazos · cuándo vence un plazo en España",
    title: "Calcula cuándo vence un plazo",
    lead: "Días hábiles, naturales, meses y años, con los calendarios oficiales del BOE y la explicación de cada día.",
    notified: "Día de la notificación o publicación",
    amount: "Plazo",
    units: {
      "business-days": "días hábiles",
      "calendar-days": "días naturales",
      months: "meses",
      years: "años",
    },
    regime: "Se cuenta según",
    administrative: "Ley 39/2015 (administrativo)",
    civil: "Ley de Enjuiciamiento Civil (juzgados)",
    urgent: "Actuaciones urgentes: agosto cuenta (art. 133.2)",
    territory: "Dónde",
    second: "Y también (art. 30.6: interesado y órgano en sitios distintos)",
    none: "Ninguno más",
    communities: "Comunidades y ciudades autónomas",
    islands: "Islas de Canarias",
    other: "Otros",
    municipality: "Municipio de Andalucía",
    municipalityHint:
      "Opcional: cuenta sus dos fiestas locales. Escribe el nombre, por ejemplo Málaga.",
    municipalityUnknown:
      "No hay ningún municipio de Andalucía con ese nombre: elige uno de la lista.",
    extra:
      "Otros días inhábiles (festivos locales fuera de Andalucía, por ejemplo)",
    extraHint:
      "Fechas separadas por comas, por ejemplo 2026-09-08, 2026-10-24.",
    due: "Vence el",
    lastDay: "Último día para presentar",
    grace: (date: string) =>
      `En un juzgado, aún puedes presentar el escrito hasta las 15:00 del ${date} (LEC, art. 135.5).`,
    explanation: "Cómo se ha calculado",
    calendar: "Calendario del plazo",
    legend: {
      notified: "Notificación",
      counted: "Cuenta",
      skipped: "No cuenta",
      last: "Vence",
      grace: "Hasta las 15:00",
    },
    days: (n: number) => (n === 1 ? "1 día" : `${n} días`),
    copy: "Copiar enlace a este cálculo",
    copied: "Enlace copiado.",
    copyFailed:
      "No se ha podido copiar: copia la dirección de la barra del navegador.",
    addToCalendar: "Añadir al calendario",
    icsReady:
      "Descargado el archivo .ics: ábrelo para añadir el vencimiento a tu calendario, con un aviso el día antes.",
    ics: {
      title: (amount: string) => `Vence el plazo de ${amount}`,
      notified: (date: string) => `Notificación o publicación: ${date}.`,
      deadline: (amount: string, regime: string, places: string) =>
        `Plazo de ${amount}, según la ${regime}, en ${places}.`,
      link: (url: string) => `Cálculo y explicación: ${url}`,
    },
    language: "English",
    footer:
      "Calculado en tu navegador con plazos-es. Aplica la regla general de cada ley: una norma especial puede decir otra cosa. No es asesoramiento jurídico.",
    sources:
      "Calendarios: resoluciones anuales de días inhábiles publicadas en el BOE; fiestas locales de Andalucía, del BOJA.",
    code: "Código y documentación",
    error: "Revisa los datos",
  },
  en: {
    page: "plazos · when a deadline runs out in Spain",
    title: "Work out when a deadline runs out",
    lead: "Business days, calendar days, months and years in Spain, with the official BOE calendars and an explanation of every day.",
    notified: "Day of the notification or publication",
    amount: "Deadline",
    units: {
      "business-days": "business days",
      "calendar-days": "calendar days",
      months: "months",
      years: "years",
    },
    regime: "Counted under",
    administrative: "Ley 39/2015 (administrative)",
    civil: "Ley de Enjuiciamiento Civil (courts)",
    urgent: "Urgent proceedings: August counts (art. 133.2)",
    territory: "Where",
    second: "And also (art. 30.6: party and authority in different places)",
    none: "No other",
    communities: "Regions and autonomous cities",
    islands: "Canary Islands",
    other: "Other",
    municipality: "Municipality in Andalucía",
    municipalityHint:
      "Optional: counts its two local holidays. Type its name, such as Málaga.",
    municipalityUnknown:
      "There is no municipality in Andalucía with that name: choose one from the list.",
    extra: "Other non-working days (such as local holidays outside Andalucía)",
    extraHint: "Dates separated by commas, such as 2026-09-08, 2026-10-24.",
    due: "Runs out on",
    lastDay: "Last day to file",
    grace: (date: string) =>
      `In court, a filing can still be made until 15:00 on ${date} (LEC, art. 135.5).`,
    explanation: "How it was worked out",
    calendar: "Calendar of the deadline",
    legend: {
      notified: "Notification",
      counted: "Counts",
      skipped: "Does not count",
      last: "Due",
      grace: "Until 15:00",
    },
    days: (n: number) => (n === 1 ? "1 day" : `${n} days`),
    copy: "Copy a link to this result",
    copied: "Link copied.",
    copyFailed: "Could not copy: copy the address from the browser bar.",
    addToCalendar: "Add to calendar",
    icsReady:
      "Downloaded the .ics file: open it to add the deadline to your calendar, with a reminder the day before.",
    ics: {
      title: (amount: string) => `Deadline of ${amount} runs out`,
      notified: (date: string) => `Notified or published: ${date}.`,
      deadline: (amount: string, regime: string, places: string) =>
        `Deadline of ${amount}, under ${regime}, in ${places}.`,
      link: (url: string) => `Calculation and explanation: ${url}`,
    },
    language: "Español",
    footer:
      "Worked out in your browser with plazos-es. It applies each law's general rule: a special rule may say otherwise. Not legal advice.",
    sources:
      "Calendars: the yearly resolutions of non-working days published in the BOE; local holidays in Andalucía, from the BOJA.",
    code: "Code and documentation",
    error: "Check the details",
  },
} as const satisfies Record<Language, unknown>;
