import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_ACCENT, ING } from '../shared/catalog.js';
import { api, AUTH_LOST, enqueue, newId } from './lib.js';

const DEFAULT_PREFS = { noAlc: false, barOnly: false, accent: DEFAULT_ACCENT };
const EMPTY = { user: null, stock: [], favs: [], prefs: DEFAULT_PREFS, customIng: {}, recipes: [] };

// user : { username, role } avec role = 'admin' | 'manager' | 'user'.
// Sans compte connecté le serveur ne renvoie que { user: null }, et pour l'admin
// que { user } : il ne sert qu'à gérer les comptes.
function fromServer(d) {
  if (!d.user || d.user.role === 'admin') return { ...EMPTY, user: d.user || null };
  const customIng = Object.fromEntries((d.ingredients || []).map((i) => [i.id, [i.name, i.grp, i.color]]));
  const known = (id) => ING[id] || customIng[id];
  return {
    user: d.user,
    stock: (d.stock || []).filter(known),
    favs: d.favs || [],
    prefs: { ...DEFAULT_PREFS, ...(d.prefs || {}) },
    customIng,
    recipes: d.recipes || [],
  };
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

  // ----- synchro du bar, des favoris et des préférences (regroupée) -----
  const timer = useRef(null);
  const pushState = useCallback((keepalive = false) => {
    clearTimeout(timer.current);
    timer.current = null;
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
  // Session perdue (expirée, compte supprimé depuis un autre appareil…)
  useEffect(() => {
    const onLost = () => {
      if (!ref.current.user) return;
      clearTimeout(timer.current);
      timer.current = null;
      update(() => EMPTY);
      toast('Ta session a expiré : reconnecte-toi.');
    };
    window.addEventListener(AUTH_LOST, onLost);
    return () => window.removeEventListener(AUTH_LOST, onLost);
  }, [update, toast]);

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
      deleteRecipe: (id) => {
        update((p) => ({ recipes: p.recipes.filter((x) => x.id !== id), favs: p.favs.filter((x) => x !== id) }));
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
