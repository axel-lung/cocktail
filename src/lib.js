import { useEffect, useState } from 'react';
import { builtin, G, SW, GENERIC_STEPS } from '../shared/catalog.js';

// ---------- texte ----------
export const norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
export const fmt = (x) => {
  if (Math.abs(x - 0.25) < 0.01) return '¼';
  const r = Math.round(x * 10) / 10;
  if (r === 0.5) return '½';
  return String(r).replace('.', ',');
};
export const plural = (n, one, many = one + 's') => `${n} ${n > 1 ? many : one}`;
export const newId = (prefix) => prefix + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export function greeting() {
  const h = new Date().getHours();
  return h >= 5 && h < 18 ? 'Bonjour' : 'Bonsoir';
}

// Recette enregistrée (format serveur) -> cocktail affichable. C'est une recette
// maison, ou la version modifiée d'une recette de base : celle-ci garde sa catégorie,
// sa garniture et, tant qu'on n'en choisit pas d'autres, ses couleurs.
export function toCocktail(r, I) {
  const base = builtin(r.id);
  const sw = SW[r.color] || (base ? [base.drink, base.bg] : SW[0]);
  const ing = r.ing.filter((x) => I[x[0]]);
  return {
    id: r.id, name: r.name, cat: base ? base.cat : 'Création', glass: G[r.glass] ? r.glass : 'rocks',
    alc: ing.some((x) => I[x[0]][1] === 'Alcools'),
    drink: sw[0], bg: sw[1], garnish: base ? base.garnish : '#7BD88F', time: r.time, level: r.level,
    desc: r.desc || (base ? '' : 'Une recette maison.'), ing,
    steps: r.steps && r.steps.length ? r.steps : GENERIC_STEPS,
    colorIdx: r.color, mine: !base, edited: Boolean(base),
  };
}

// ---------- idées ----------
// Cocktails à proposer à partir de quelques ingrédients choisis (picks) : ceux qui en
// utilisent au moins un, en commençant par ceux qui en utilisent le plus. Un ingrédient
// choisi compte comme disponible, même s'il n'est pas dans le bar.
export function suggest(cocktails, picks, stockSet) {
  const found = cocktails
    .map((c) => {
      const ids = c.ing.map((x) => x[0]);
      return { c, used: picks.filter((id) => ids.includes(id)), miss: ids.filter((id) => !stockSet.has(id) && !picks.includes(id)) };
    })
    .filter((x) => x.used.length)
    .sort((a, b) => b.used.length - a.used.length || a.miss.length - b.miss.length);
  return { ready: found.filter((x) => !x.miss.length), almost: found.filter((x) => x.miss.length) };
}

// ---------- API ----------
// Toutes les écritures passent par une file : elles partent une par une, dans
// l'ordre.
export const AUTH_LOST = 'shaker:auth-lost';
let chain = Promise.resolve();
export function enqueue(fn) {
  const p = chain.then(fn, fn);
  chain = p.catch(() => {});
  return p;
}
export async function api(method, url, body, { keepalive = false } = {}) {
  let res;
  const file = body instanceof Blob; // photo : envoyée telle quelle
  try {
    res = await fetch(url, {
      method,
      credentials: 'same-origin',
      keepalive,
      headers: body !== undefined ? { 'Content-Type': file ? body.type : 'application/json' } : undefined,
      body: file || body === undefined ? body : JSON.stringify(body),
    });
  } catch {
    const e = new Error('Connexion impossible. Vérifie ton réseau.');
    e.network = true;
    throw e;
  }
  let data = null;
  try { data = await res.json(); } catch { /* réponse vide */ }
  if (!res.ok) {
    const e = new Error(data?.error || 'Erreur du serveur, réessaie dans un instant.');
    e.status = res.status;
    // Session expirée ou supprimée : on redevient simple visiteur.
    // (Un 401 sur /api/auth/… n'est qu'un mauvais mot de passe.)
    if (res.status === 401 && !url.startsWith('/api/auth/')) {
      e.authLost = true; // déjà signalé à l'utilisateur
      window.dispatchEvent(new Event(AUTH_LOST));
    }
    throw e;
  }
  return data;
}

// ---------- routes ----------
export const NAV_KEYS = ['home', 'recipes', 'bar', 'shaker', 'favs'];
export const PATHS = { home: '/', recipes: '/recettes', bar: '/bar', shaker: '/shaker', favs: '/favoris', ideas: '/idees', create: '/creer', login: '/connexion' };

export function parseRoute(pathname) {
  const p = pathname.replace(/\/+$/, '') || '/';
  let m;
  if (p === '/') return { screen: 'home' };
  if (p === '/recettes') return { screen: 'recipes' };
  if ((m = p.match(/^\/recettes\/([A-Za-z0-9_-]{1,40})$/))) return { screen: 'detail', id: m[1] };
  if (p === '/bar') return { screen: 'bar' };
  if (p === '/shaker') return { screen: 'shaker' };
  if (p === '/favoris') return { screen: 'favs' };
  if (p === '/idees') return { screen: 'ideas' };
  if (p === '/connexion') return { screen: 'login' };
  if (p === '/creer') return { screen: 'create' };
  if ((m = p.match(/^\/creer\/([A-Za-z0-9_-]{1,40})$/))) return { screen: 'create', id: m[1] };
  return { screen: 'notfound' };
}

const readLoc = (pop = false) => ({ path: location.pathname, state: history.state || {}, pop });

export function navigate(to, { replace = false, state = {} } = {}) {
  const cur = history.state || {};
  history.replaceState({ ...cur, scroll: window.scrollY }, '');
  const idx = (cur.idx || 0) + (replace ? 0 : 1);
  history[replace ? 'replaceState' : 'pushState']({ ...state, idx }, '', to);
  window.dispatchEvent(new Event('locationchange'));
}

// Retour arrière dans l'app si possible, sinon vers une page de repli.
export function goBack(fallback = '/') {
  if ((history.state?.idx || 0) > 0) history.back();
  else navigate(fallback, { replace: true });
}

export function useLocation() {
  const [loc, setLoc] = useState(() => readLoc());
  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    if (!history.state) history.replaceState({ idx: 0 }, '');
    const onPush = () => setLoc(readLoc(false));
    const onPop = () => setLoc(readLoc(true));
    window.addEventListener('locationchange', onPush);
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('locationchange', onPush);
      window.removeEventListener('popstate', onPop);
    };
  }, []);
  return loc;
}

// Liens internes : clic normal = navigation dans l'app, clic molette/Ctrl = nouvel onglet.
export function linkProps(to, opts) {
  return {
    href: to,
    onClick: (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      navigate(to, opts);
    },
  };
}
