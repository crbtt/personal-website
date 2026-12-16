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

export const scale = (base, people, servings) => (base * people) / servings;

// To 5 g from 100 g up, 1 g from 10 to 100, 0.5 g from 1 to 10, 0.1 g below 1 (never down to 0).
export function roundGrams(g) {
  if (g >= 100) return Math.round(g / 5) * 5;
  if (g >= 10) return Math.round(g);
  if (g >= 1) return Math.round(g * 2) / 2;
  return Math.max(1, Math.round(g * 10)) / 10;
}
export const formatGrams = (g) => `${roundGrams(g)} g`;

// Things you count: nearest half, never below a half, with "about" when rounding changed the number.
// unit is [singular, plural]: "6 cloves", "½ clove", "about 2½ peppers".
export function formatCount(n, [one, many]) {
  const r = Math.max(0.5, Math.round(n * 2) / 2);
  const whole = Math.floor(r);
  const num = `${whole || ''}${r > whole ? '½' : ''}`;
  return `${Math.abs(r - n) > 1e-9 ? 'about ' : ''}${num} ${r <= 1 ? one : many}`;
}

// Splits step and note text into plain strings and { g, name } parts. {id} is an ingredient's weight and
// short name; {g:N} is a plain base weight with no name.
export function parseText(text, ingredients) {
  return text.split(/(\{[^}]+\})/).filter(Boolean).map((part) => {
    const token = /^\{(.+)\}$/.exec(part)?.[1];
    if (!token) return part;
    if (token.startsWith('g:')) return { g: Number(token.slice(2)) };
    const it = ingredients.find((x) => x.id === token);
    if (!it) throw new Error(`Recipe text names an unknown ingredient: {${token}}`);
    return { g: it.g, name: it.short || it.name };
  });
}
