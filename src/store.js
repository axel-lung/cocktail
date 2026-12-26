import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { builtin, DEFAULT_ACCENT, ING } from '../shared/catalog.js';
import { api, AUTH_LOST, enqueue, newId } from './lib.js';

const DEFAULT_PREFS = { noAlc: false, barOnly: false, accent: DEFAULT_ACCENT };
const EMPTY = { user: null, stock: [], favs: [], prefs: DEFAULT_PREFS, customIng: {}, recipes: [], photos: {}, videos: {} };

// Visiteur (sans compte) : son bar, ses favoris et ses réglages restent dans ce navigateur.
const VISITOR_KEY = 'shaker:visitor';
function readVisitor() {
  try {
    const { stock, favs, prefs } = JSON.parse(localStorage.getItem(VISITOR_KEY)) || {};
    const ids = (l) => (Array.isArray(l) ? l.filter((x) => typeof x === 'string') : []);
    return { stock: ids(stock), favs: ids(favs), prefs };
  } catch {
    return {}; // stockage bloqué ou illisible : on repart de zéro
  }
}
function saveVisitor({ stock, favs, prefs }) {
  try { localStorage.setItem(VISITOR_KEY, JSON.stringify({ stock, favs, prefs })); } catch { /* stockage bloqué ou plein */ }
}

const personal = ({ stock, favs, prefs }, customIng) => ({
  stock: (stock || []).filter((id) => ING[id] || customIng[id]),
  favs: favs || [],
  prefs: { ...DEFAULT_PREFS, ...(prefs || {}) },
});

// user : null (visiteur) ou { username, role } avec role = 'admin' | 'manager'.
// Pour l'admin le serveur ne renvoie que { user } : il ne sert qu'à gérer les comptes.
function fromServer(d) {
  if (d.user?.role === 'admin') return { ...EMPTY, user: d.user };
  const customIng = Object.fromEntries((d.ingredients || []).map((i) => [i.id, [i.name, i.grp, i.color]]));
  return { user: d.user, ...personal(d.user ? d : readVisitor(), customIng), customIng, recipes: d.recipes || [], photos: d.photos || {}, videos: d.videos || {} };
}

export function useStore(toast) {
  const [s, setS] = useState({ ...EMPTY, loaded: false, loadError: false });
  const ref = useRef(s);
  // Erreur d'enregistrement : rien à dire si la session est perdue (déjà signalé).
  const report = useCallback((e) => { if (!e.authLost) toast(e.message); }, [toast]);
  const update = useCallback((fn) => {
    setS((prev) => { const next = { ...prev, ...fn(prev) }; ref.current = next; return next; });
  }, []);

  // ----- chargement -----
  const load = useCallback(async () => {
    try {
      const d = await api('GET', '/api/me');
      update(() => ({ ...fromServer(d), loaded: true, loadError: false }));
    } catch {
      update(() => ({ loaded: true, loadError: true }));
    }
  }, [update]);
  useEffect(() => { load(); }, [load]);

  // ----- enregistrement du bar, des favoris et des préférences (regroupé) -----
  // Sur le serveur pour un gestionnaire, dans le navigateur pour un visiteur.
  const timer = useRef(null);
  const pushState = useCallback((keepalive = false) => {
    clearTimeout(timer.current);
    timer.current = null;
    if (!ref.current.user) {
      saveVisitor(ref.current);
      return Promise.resolve();
    }
    return enqueue(() => {
      const { stock, favs, prefs } = ref.current;
      return api('PUT', '/api/state', { stock, favs, prefs }, { keepalive });
    }).catch(report);
  }, [report]);
  const scheduleState = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => pushState(), 350);
  }, [pushState]);
  const flush = useCallback(() => (timer.current ? pushState() : Promise.resolve()), [pushState]);
  // Session perdue (expirée, compte supprimé depuis un autre appareil…) : on
  // redevient visiteur, et on recharge les recettes (l'admin ne les avait pas).
  useEffect(() => {
    const onLost = () => {
      if (!ref.current.user) return;
      clearTimeout(timer.current);
      timer.current = null;
      update((p) => ({ user: null, ...personal(readVisitor(), p.customIng) }));
      toast('Ta session a expiré : reconnecte-toi.');
      load();
    };
    window.addEventListener(AUTH_LOST, onLost);
    return () => window.removeEventListener(AUTH_LOST, onLost);
  }, [update, toast, load]);

  useEffect(() => {
    const onHide = () => { if (document.visibilityState === 'hidden' && timer.current) pushState(true); };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onHide);
    return () => { document.removeEventListener('visibilitychange', onHide); window.removeEventListener('pagehide', onHide); };
  }, [pushState]);

  const actions = useMemo(() => {
    const setLocal = (fn) => { update(fn); scheduleState(); };
    const toggleIn = (key, id) => setLocal((p) => ({ [key]: p[key].includes(id) ? p[key].filter((x) => x !== id) : [...p[key], id] }));
    return {
      toggleStock: (id) => toggleIn('stock', id),
      toggleFav: (id) => toggleIn('favs', id),
      addStock: (ids) => setLocal((p) => ({ stock: [...p.stock, ...ids.filter((id) => !p.stock.includes(id))] })),
      removeStock: (ids) => setLocal((p) => ({ stock: p.stock.filter((id) => !ids.includes(id)) })),
      clearStock: () => setLocal(() => ({ stock: [] })),
      setPref: (k, v) => setLocal((p) => ({ prefs: { ...p.prefs, [k]: v } })),

      createIngredient: ({ name, grp, color, inStock }) => {
        const id = newId('u');
        update((p) => ({ customIng: { ...p.customIng, [id]: [name, grp, color] }, stock: inStock ? [...p.stock, id] : p.stock }));
        enqueue(() => api('POST', '/api/ingredients', { id, name, grp, color })).catch((e) => {
          report(e);
          update((p) => {
            const { [id]: _gone, ...rest } = p.customIng;
            return { customIng: rest, stock: p.stock.filter((x) => x !== id) };
          });
        });
        if (inStock) scheduleState();
        return id;
      },
      deleteIngredient: (id) => {
        const used = ref.current.recipes.filter((r) => r.ing.some((x) => x[0] === id));
        if (used.length) {
          toast(`Utilisé dans ${used.map((r) => r.name).join(', ')} : retire-le d’abord de ${used.length > 1 ? 'ces recettes' : 'cette recette'}.`);
          return false;
        }
        update((p) => {
          const { [id]: _gone, ...rest } = p.customIng;
          return { customIng: rest, stock: p.stock.filter((x) => x !== id) };
        });
        enqueue(() => api('DELETE', `/api/ingredients/${id}`)).catch(report);
        return true;
      },

      // Attend la réponse du serveur : si l'enregistrement échoue, le brouillon reste dans l'éditeur.
      saveRecipe: async (r) => {
        let saved;
        try {
          ({ recipe: saved } = await enqueue(() => api('PUT', `/api/recipes/${r.id}`, r)));
        } catch (e) {
          report(e);
          throw e;
        }
        update((p) => ({ recipes: p.recipes.some((x) => x.id === saved.id) ? p.recipes.map((x) => (x.id === saved.id ? saved : x)) : [...p.recipes, saved] }));
        return saved;
      },
      // blob : nouvelle photo ; null : on retire celle qui avait été importée.
      savePhoto: async (id, blob) => {
        let version;
        try {
          ({ version } = await enqueue(() => api(blob ? 'PUT' : 'DELETE', `/api/recipes/${id}/photo`, blob || undefined)));
        } catch (e) {
          report(e);
          throw e;
        }
        update((p) => {
          const { [id]: _old, ...rest } = p.photos;
          return { photos: version ? { ...rest, [id]: version } : rest };
        });
      },
      // Même principe. Hors de la file d'attente : l'envoi peut être long et ne doit
      // pas retarder l'enregistrement du bar ou des favoris.
      saveVideo: async (id, blob) => {
        let version;
        try {
          ({ version } = await api(blob ? 'PUT' : 'DELETE', `/api/recipes/${id}/video`, blob || undefined));
        } catch (e) {
          report(e);
          throw e;
        }
        update((p) => {
          const { [id]: _old, ...rest } = p.videos;
          return { videos: version ? { ...rest, [id]: version } : rest };
        });
      },
      // Pour une recette de base : rétablit la version d'origine, qui reste en favori.
      deleteRecipe: (id) => {
        update((p) => ({ recipes: p.recipes.filter((x) => x.id !== id), favs: builtin(id) ? p.favs : p.favs.filter((x) => x !== id) }));
        enqueue(() => api('DELETE', `/api/recipes/${id}`)).catch(report);
      },

      // ----- compte -----
      auth: async (kind, body) => {
        await flush();
        const d = await enqueue(() => api('POST', kind === 'login' ? '/api/auth/login' : '/api/auth/logout', body));
        update(() => fromServer(d));
        return d;
      },
      changePassword: (current, password) => enqueue(() => api('POST', '/api/me/password', { current, password })),
    };
  }, [update, scheduleState, flush, toast, report]);

  return { s, actions, reload: load };
}
