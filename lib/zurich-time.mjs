const ZONE = "Europe/Zurich";

function parts(utcMs) {
  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone: ZONE,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(utcMs));
  const map = {};
  for (const part of formatted) {
    if (part.type !== "literal") map[part.type] = part.value;
  }
  let hour = Number(map.hour);
  if (hour === 24) hour = 0;
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour,
    minute: Number(map.minute),
    second: Number(map.second),
  };
}

function sameLocal(utcMs, year, month, day, hour, minute) {
  const local = parts(utcMs);
  return local.year === year && local.month === month && local.day === day && local.hour === hour && local.minute === minute;
}

export function zurichLocalToUtc(year, month, day, hour, minute) {
  if (!Number.isInteger(hour) || !Number.isInteger(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return { ok: false, reason: "invalid" };
  }
  const guess = Date.UTC(year, month - 1, day, hour, minute, 0);
  const candidates = [];
  for (let delta = -3; delta <= 3; delta += 1) {
    const utc = guess + delta * 3_600_000;
    if (sameLocal(utc, year, month, day, hour, minute) && !candidates.includes(utc)) candidates.push(utc);
  }
  if (candidates.length === 0) return { ok: false, reason: "gap" };
  if (candidates.length > 1) return { ok: false, reason: "ambiguous" };
  return { ok: true, utc: new Date(candidates[0]) };
}

export function isoWeekday(year, month, day) {
  const noon = zurichLocalToUtc(year, month, day, 12, 0);
  if (!noon.ok) throw new Error("Midi n'existe pas à Zurich");
  const name = new Intl.DateTimeFormat("en-US", { timeZone: ZONE, weekday: "short" }).format(noon.utc);
  return { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 }[name];
}

const WEEKDAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

export function spokenZurich(date) {
  const local = parts(date.getTime());
  const weekday = new Intl.DateTimeFormat("fr-FR", { timeZone: ZONE, weekday: "long" }).format(date);
  const known = WEEKDAYS.includes(weekday) ? weekday : WEEKDAYS[new Date(date).getUTCDay()];
  const minute = String(local.minute).padStart(2, "0");
  return `${known} ${local.day} ${MONTHS[local.month - 1]} ${local.year} à ${local.hour} h ${minute}`;
}

export function formatZurich(date) {
  const local = parts(date.getTime());
  const pad = (value) => String(value).padStart(2, "0");
  const spoken = spokenZurich(date);
  return {
    date: `${local.year}-${pad(local.month)}-${pad(local.day)}`,
    time: `${pad(local.hour)}:${pad(local.minute)}`,
    label: `${pad(local.day)}.${pad(local.month)}.${local.year} ${pad(local.hour)}:${pad(local.minute)}`,
    spoken,
  };
}

export function parseDateParts(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = zurichLocalToUtc(year, month, day, 12, 0);
  if (!probe.ok) return null;
  const back = formatZurich(probe.utc);
  if (back.date !== `${match[1]}-${match[2]}-${match[3]}`) return null;
  return { year, month, day };
}

export function zurichDayBounds(year, month, day) {
  const start = zurichLocalToUtc(year, month, day, 0, 0);
  const next = new Date(Date.UTC(year, month - 1, day + 1, 12, 0));
  const nextParts = parts(next.getTime());
  const end = zurichLocalToUtc(nextParts.year, nextParts.month, nextParts.day, 0, 0);
  if (!start.ok || !end.ok) return null;
  return { start: start.utc, end: end.utc };
}
