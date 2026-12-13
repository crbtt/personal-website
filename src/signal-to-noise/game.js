// Signal to Noise: pure game logic (no React, no DOM). Try it in the console via the module.
import { artworks } from './artworks.js';

// The blur at each look, in px: four attempts, then 0 on reveal.
export const BLUR = [28, 18, 10, 4];
export const ATTEMPTS = BLUR.length;
// Clarity bonus per correct field, by the look it was solved on.
const CLARITY = [75, 50, 25, 0];
export const POINTS = {
  typed: { title: 100, artist: 100 },
  choices: { title: 50, artist: 50 },
  nationality: 50,
  slot: 50,
  allSlots: 100,
};

const rand = (rng = Math.random) => rng();
export function shuffle(list, rng = Math.random) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand(rng) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Lower case, no accents, no punctuation, no leading article, single spaces.
export function normalize(s) {
  return String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^(the|a|an) /, '');
}

function levenshtein(a, b) {
  if (Math.abs(a.length - b.length) > 1) return 2;
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

const close = (guess, answer) => guess === answer || (answer.length > 5 && levenshtein(guess, answer) <= 1);

// Is a typed guess right for this field ('title' or 'artist')?
export function matches(art, field, guess) {
  const g = normalize(guess);
  if (!g) return false;
  const answers =
    field === 'title'
      ? [art.title, ...(art.aliases || [])]
      : [art.artist, ...(art.artistAliases || []), art.artist.split(' ').pop()];
  return answers.some((a) => close(g, normalize(a)));
}

export const nationalityOk = (art, nat) => nat === art.nationality || (art.nationalityAliases || []).includes(nat);

// Five paintings: four classics and one deep cut, shuffled together. Avoids the ids in `avoid`
// (last game's five) when there are enough others.
export function pickGame(avoid = [], rng = Math.random, pool = artworks) {
  const take = (tier, n) => {
    const all = pool.filter((a) => a.tier === tier);
    const fresh = all.filter((a) => !avoid.includes(a.id));
    const from = fresh.length >= n ? fresh : all;
    return shuffle(from, rng).slice(0, n);
  };
  return shuffle([...take('classic', 4), ...take('deep', 1)], rng);
}

// Four options for a field: the right answer and three others. Artists are all different; titles
// prefer works by other artists.
export function choicesFor(art, field, rng = Math.random, pool = artworks) {
  if (field === 'artist') {
    const others = shuffle([...new Set(pool.map((a) => a.artist).filter((n) => n !== art.artist))], rng).slice(0, 3);
    return shuffle([art.artist, ...others], rng);
  }
  const otherArtists = shuffle(pool.filter((a) => a.artist !== art.artist), rng).map((a) => a.title);
  const sameArtist = pool.filter((a) => a.artist === art.artist && a.id !== art.id).map((a) => a.title);
  const others = [...new Set([...otherArtists, ...sameArtist])].slice(0, 3);
  return shuffle([art.title, ...others], rng);
}

// Points for one correct field. `look` is the attempt index it was solved on (0–3); `mode` is
// 'typed' or 'choices' (nationality pays the same in both).
export function scoreField(field, look, mode = 'typed') {
  const base = field === 'nationality' ? POINTS.nationality : POINTS[mode][field];
  return base + (CLARITY[look] ?? 0);
}

// The timeline: `order` is the player's list of artworks, oldest first. Scores the longest run of
// cards already in date order (not necessarily next to each other; ties count either way round),
// so one card in the wrong place costs one card, not every card it pushed along.
export function scoreTimeline(order) {
  const len = order.map(() => 1);
  const prev = order.map(() => -1);
  for (let i = 0; i < order.length; i++) {
    for (let j = 0; j < i; j++) {
      if (order[j].year <= order[i].year && len[j] + 1 > len[i]) {
        len[i] = len[j] + 1;
        prev[i] = j;
      }
    }
  }
  const right = order.map(() => false);
  let k = len.indexOf(Math.max(0, ...len));
  while (k >= 0) {
    right[k] = true;
    k = prev[k];
  }
  const n = right.filter(Boolean).length;
  const all = n === order.length;
  return { right, n, points: n * POINTS.slot + (all ? POINTS.allSlots : 0), all };
}

// For a wrong card: the slot (1-based) it belongs in.
export function rightSlot(order, art) {
  const sorted = order.slice().sort((a, b) => a.year - b.year);
  return sorted.findIndex((a) => a.year === art.year) + 1;
}

// Shuffle, but never hand back a list already in date order.
export function shuffleNotSorted(list, rng = Math.random) {
  const years = list.map((a) => a.year);
  if (new Set(years).size < 2) return list.slice();
  for (let i = 0; i < 50; i++) {
    const s = shuffle(list, rng);
    if (!s.every((a, k) => k === 0 || s[k - 1].year <= a.year)) return s;
  }
  return list.slice().reverse();
}

export const MAX_SCORE = 5 * (POINTS.typed.title + POINTS.typed.artist + POINTS.nationality + 3 * CLARITY[0]) + 5 * POINTS.slot + POINTS.allSlots;
