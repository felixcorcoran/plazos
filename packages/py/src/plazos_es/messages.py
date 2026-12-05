"""Texts of the explanation, in Spanish and English. The same wording as the
TypeScript package."""

from __future__ import annotations

from plazos_es.dates import to_date
from plazos_es.types import Language, Regime, Unit

MONTHS = {
    "es": ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
           "septiembre", "octubre", "noviembre", "diciembre"],
    "en": ["January", "February", "March", "April", "May", "June", "July", "August",
           "September", "October", "November", "December"],
}  # fmt: skip

UNITS = {
    "es": {"business-days": ("día hábil", "días hábiles"), "calendar-days": ("día natural", "días naturales"), "months": ("mes", "meses"), "years": ("año", "años")},
    "en": {"business-days": ("business day", "business days"), "calendar-days": ("calendar day", "calendar days"), "months": ("month", "months"), "years": ("year", "years")},
}  # fmt: skip

LAW: dict[Regime, dict[str, str]] = {
    "administrative": {
        "name": "Ley 39/2015",
        "url": "https://www.boe.es/buscar/act.php?id=BOE-A-2015-10565",
        "start": "art. 30.3",
        "start_months": "art. 30.4",
        "business": "art. 30.2",
        "non_working": "art. 30.2",
        "months": "art. 30.4",
        "extension": "art. 30.5",
    },
    "civil-procedure": {
        "name": "Ley de Enjuiciamiento Civil",
        "url": "https://www.boe.es/buscar/act.php?id=BOE-A-2000-323",
        "start": "art. 133.1",
        "start_months": "art. 133.1",
        "business": "art. 133.2",
        "non_working": "art. 130.2",
        "months": "art. 133.3",
        "extension": "art. 133.4",
    },
}


def long_date(value: str, language: Language) -> str:
    d = to_date(value)
    name = MONTHS[language][d.month - 1]
    return f"{d.day} de {name} de {d.year}" if language == "es" else f"{d.day} {name} {d.year}"


def amount_text(amount: int, unit: Unit, language: Language) -> str:
    one, many = UNITS[language][unit]
    return f"{amount} {one if amount == 1 else many}"


def _list_of(items: list[int], and_: str) -> str:
    """'2027', '2027 y 2028', '2027, 2028 y 2029'."""
    words = [str(i) for i in items]
    return words[0] if len(words) == 1 else f"{', '.join(words[:-1])} {and_} {words[-1]}"


def text(language: Language, key: str, *args: object) -> str:
    es = language == "es"
    match key:
        case "saturday":
            return "Sábado" if es else "Saturday"
        case "sunday":
            return "Domingo" if es else "Sunday"
        case "holiday":
            return f"Inhábil en {args[0]}" if es else f"Non-working day in {args[0]}"
        case "local_holiday":
            return "fiesta local" if es else "local holiday"
        case "no_local_holidays":
            name, years = args
            assert isinstance(years, list)
            if es:
                when = f" para {_list_of(years, 'y')}" if years else ""
                return (
                    f"Los festivos locales de {name}{when} aún no están en los datos: "
                    "añádelos en extra_non_working_days."
                )
            when = f" for {_list_of(years, 'and')}" if years else ""
            return (
                f"The local holidays of {name}{when} are not in the data yet: "
                "add them in extra_non_working_days."
            )
        case "extra":
            return (
                "Día inhábil añadido en extra_non_working_days"
                if es
                else "Non-working day added in extra_non_working_days"
            )
        case "august":
            return (
                "Agosto es inhábil a efectos procesales (LEC, art. 130.2)"
                if es
                else "August is non-working for court proceedings (LEC, art. 130.2)"
            )
        case "christmas":
            return (
                "Del 24 de diciembre al 6 de enero es inhábil a efectos procesales (LEC, art. 130.2)"
                if es
                else "24 December to 6 January is non-working for court proceedings (LEC, art. 130.2)"
            )
        case "start":
            date, amount, article = args
            if es:
                return (
                    f"Notificación o publicación el {long_date(str(date), 'es')}. Plazo de "
                    f"{amount}; se cuenta desde el día siguiente ({article})."
                )
            return (
                f"Notified or published on {long_date(str(date), 'en')}. Deadline of {amount}, "
                f"counted from the next day ({article})."
            )
        case "counted":
            n, total = args
            return f"Día hábil {n} de {total}" if es else f"Business day {n} of {total}"
        case "target_days":
            return (
                f"{args[0]} después de la notificación"
                if es
                else f"{args[0]} after the notification"
            )
        case "target_same_day":
            return (
                "Mismo día del mes que la notificación (de fecha a fecha)"
                if es
                else "Same day of the month as the notification (date to date)"
            )
        case "target_last_day":
            return (
                "El mes de vencimiento no tiene ese día: vence el último día del mes"
                if es
                else "The final month has no such day: the deadline ends on its last day"
            )
        case "extended":
            return (
                f"El último día es inhábil: el plazo pasa al siguiente día hábil ({args[0]})"
                if es
                else f"The last day is non-working: the deadline moves to the next working day ({args[0]})"
            )
        case "end":
            when = long_date(str(args[0]), language)
            return f"Último día del plazo: {when}" if es else f"Last day of the deadline: {when}"
        case "grace":
            when = long_date(str(args[0]), language)
            if es:
                return (
                    "En procesal civil, un escrito sujeto a este plazo puede presentarse hasta las "
                    f"15:00 del {when} (LEC, art. 135.5)."
                )
            return (
                "In civil procedure, a filing subject to this deadline can be made until 15:00 on "
                f"{when} (LEC, art. 135.5)."
            )
    raise KeyError(key)
