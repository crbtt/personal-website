// Recipe scaling: pure functions, no React. Everything is worked out from the recipe's base grams, so
// rounding never builds up; numbers are rounded only when they are shown.

export const MIN_PEOPLE = 1;
export const MAX_PEOPLE = 50;

// A whole number of people from 1 to 50, or null for anything else (empty, "3.5", "abc", 0, 51).
export function parsePeople(text) {
  const s = String(text).trim();
  if (!/^\d+$/.test(s)) return null;
  const n = Number(s);
  return n >= MIN_PEOPLE && n <= MAX_PEOPLE ? n : null;
}

// To 5 g from 100 g up, 1 g from 10 to 100, 0.5 g from 1 to 10, 0.1 g below 1 (never down to 0).
export function roundGrams(g) {
  if (g >= 100) return Math.round(g / 5) * 5;
  if (g >= 10) return Math.round(g);
  if (g >= 1) return Math.round(g * 2) / 2;
  return Math.max(1, Math.round(g * 10)) / 10;
}

// A recipe's scale: `f` multiplies every base amount; `by` is the weight someone typed, { id, g }, which
// shows exactly as typed, or null when scaled by people.
export const byPeople = (people, servings) => ({ f: Math.min(MAX_PEOPLE, Math.max(MIN_PEOPLE, people)) / servings, by: null });
export function byWeight(it, g, servings) {
  const f = Math.min(MAX_PEOPLE / servings, Math.max(MIN_PEOPLE / servings, g / it.g));
  return { f, by: { id: it.id, g: Math.abs(f - g / it.g) < 1e-9 ? g : roundGrams(it.g * f) } };
}
// The weight to show for an ingredient ({ id, g }; no id for a plain {g:N} amount), in grams.
export const gramsAt = (it, { f, by }) => (by && it.id === by.id ? by.g : roundGrams(it.g * f));
export const formatGrams = (it, scale) => `${gramsAt(it, scale)} g`;

// "700", "8.5", "8,5" or "700 g" as a number above 0, or null.
export function parseWeight(text) {
  const s = String(text).trim().replace(/\s*g$/i, '').replace(',', '.');
  if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return null;
  return Number(s) > 0 ? Number(s) : null;
}

// "6", or "4.2" between whole numbers.
export const isWhole = (people) => Math.abs(people - Math.round(people)) < 1e-6;
export const formatPeople = (people) => (isWhole(people) ? String(Math.round(people)) : people.toFixed(1));

// Things you count: nearest half, never below a half, with "about" when rounding changed the number.
// unit is [singular, plural]: "6 cloves", "½ clove", "about 2½ peppers".
export function formatCount(n, [one, many]) {
  const r = Math.max(0.5, Math.round(n * 2) / 2);
  const whole = Math.floor(r);
  const num = `${whole || ''}${r > whole ? '½' : ''}`;
  return `${Math.abs(r - n) > 1e-9 ? 'about ' : ''}${num} ${r <= 1 ? one : many}`;
}

// Splits step and note text into plain strings and { id, g, name } parts. {id} is an ingredient's weight and
// short name; {g:N} is a plain base weight with no name.
export function parseText(text, ingredients) {
  return text.split(/(\{[^}]+\})/).filter(Boolean).map((part) => {
    const token = /^\{(.+)\}$/.exec(part)?.[1];
    if (!token) return part;
    if (token.startsWith('g:')) return { g: Number(token.slice(2)) };
    const it = ingredients.find((x) => x.id === token);
    if (!it) throw new Error(`Recipe text names an unknown ingredient: {${token}}`);
    return { id: it.id, g: it.g, name: it.short || it.name };
  });
}

// ---- timers (seconds)

export const MAX_TIME = 86400;
const two = (n) => String(n).padStart(2, '0');

// 25:00, 0:30, 1:30:00
export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}

// 30 sec, 25 min, 1 hr 30 min
export function formatDuration(s) {
  const parts = [[Math.floor(s / 3600), 'hr'], [Math.floor(s / 60) % 60, 'min'], [s % 60, 'sec']];
  return parts.filter(([n]) => n).map(([n, u]) => `${n} ${u}`).join(' ');
}

// "25" is minutes, "1:30" minutes and seconds, "1:30:00" hours. 1 second to 24 hours, or null.
export function parseTime(text) {
  const parts = String(text).trim().split(':');
  if (parts.length > 3 || parts.some((p) => !/^\d+$/.test(p))) return null;
  const n = parts.map(Number);
  const s = n.length === 1 ? n[0] * 60 : n.reduce((a, b) => a * 60 + b, 0);
  return s >= 1 && s <= MAX_TIME ? s : null;
}

// − and +: 5 s up to 1 minute, 30 s up to 10 minutes, 1 minute up to an hour, then 5 minutes.
const stepSize = (s) => (s <= 60 ? 5 : s <= 600 ? 30 : s <= 3600 ? 60 : 300);
export const moreTime = (s) => Math.min(MAX_TIME, s ? s + stepSize(s + 1) : 60);
export const lessTime = (s) => (s > 5 ? Math.max(5, s - stepSize(s)) : s);
