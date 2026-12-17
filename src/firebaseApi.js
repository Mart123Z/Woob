// Couche de données de WOOB branchée sur Firebase.
//
// L'application compilée (assets/app-*.js) charge « assets/localApi-DR4RTrga.js » et
// instancie sa classe LocalApi. À l'origine, c'était une version de démonstration qui
// gardait tout dans le navigateur (vendor/localApi-demo.js). Ce fichier garde toute
// cette logique métier (séances, templates, salles…) mais remplace :
//   - les comptes : Firebase Authentication (le même projet que Foatch, donc le même compte) ;
//   - le stockage : Firestore, sous woob/{uid} (profil, préférences) et
//     woob/{uid}/{gyms|plans|scheduled|sessions|shares}/{id} (un document par élément) ;
//   - les liens de partage : woobShares/{jeton}, lisibles par quiconque a le lien ;
//   - l'administration : woobTickets/{id} (demandes au support), woobCatalog/overrides
//     (machines et exercices modifiés par un admin), woobRoles/{uid} et woobBans/{uid}.
//     Est admin : une adresse de ADMIN_EMAILS (firebase-config.js) ou un compte promu par un admin.
// Le build (scripts/build.mjs) le compile à la place de l'ancien fichier.

import { initializeApp } from 'firebase/app';
import {
  getAuth,
  connectAuthEmulator,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  sendPasswordResetEmail,
  updatePassword as fbUpdatePassword,
  deleteUser
} from 'firebase/auth';
import {
  initializeFirestore,
  connectFirestoreEmulator,
  persistentLocalCache,
  persistentMultipleTabManager,
  doc,
  collection,
  getDoc,
  getDocs,
  query,
  where,
  setDoc,
  deleteDoc,
  updateDoc,
  writeBatch,
  serverTimestamp
} from 'firebase/firestore';
// Ces deux modules restent externes : ce sont les fichiers de l'app compilée.
import { A as ApiError, D as DEFAULT_PREFS } from './app-D0WIu3F6.js';
import { LocalApi as DemoApi } from '../vendor/localApi-demo.js';
import { firebaseConfig, ADMIN_EMAILS } from './firebase-config.js';
import { EXTRA_EQUIPMENT, EXTRA_EXERCISES } from './catalog-extra.js';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const fs = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
});
// Tests locaux uniquement (WOOB_EMULATOR=1 npm run build) : émulateurs Firebase.
if (__WOOB_EMULATOR__) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(fs, '127.0.0.1', 8080);
}

// Collections de l'ancienne base locale enregistrées en sous-collections Firestore.
const COLS = ['gyms', 'plans', 'scheduled', 'sessions', 'shares'];
// Les demandes au support sont dans une collection commune, pour que l'admin les voie.
const ALL_COLS = [...COLS, 'tickets'];
const ADMINS = ADMIN_EMAILS.map((e) => e.trim().toLowerCase()).filter(Boolean);
const OLD_SESSION_KEY = 'woob-demo-session';

const emptyDb = () => ({
  version: 1,
  users: [],
  preferences: {},
  exerciseOverrides: {},
  equipmentOverrides: {},
  officialOverrides: {},
  gyms: [],
  plans: [],
  scheduled: [],
  sessions: [],
  shares: [],
  tickets: [],
  errors: [],
  rate: {}
});

const clone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
const nowIso = () => new Date().toISOString();
const guessLocale = () => (document.documentElement.lang === 'en' ? 'en' : 'fr');

function mapAuthError(err) {
  const code = err?.code ?? '';
  if (err instanceof ApiError) return err;
  if (code === 'auth/email-already-in-use') return new ApiError('email_taken');
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    code === 'auth/invalid-login-credentials'
  ) {
    return new ApiError('invalid_credentials');
  }
  if (code === 'auth/user-disabled') return new ApiError('account_disabled');
  if (code === 'auth/too-many-requests') return new ApiError('rate_limited');
  if (code === 'auth/network-request-failed' || code === 'unavailable') return new ApiError('network');
  if (code === 'auth/requires-recent-login') return new ApiError('not_authenticated');
  if (code === 'auth/invalid-email' || code === 'auth/weak-password') return new ApiError('invalid');
  console.error('[WOOB] Firebase', err);
  return new ApiError('unknown');
}

class FirebaseApi extends DemoApi {
  constructor() {
    super();
    this.mode = 'firebase';
    this.uid = null;
    this.suspend = false; // pas d'écriture pendant les opérations internes
    this.muted = false; // pas d'événement de connexion pendant l'inscription
    this.signingUp = false;
    this.pending = null; // { uid, promise } : chargement en cours
    this.saved = { main: null, catalog: null, items: new Map() };
    this.timer = null;
    this.writing = Promise.resolve();

    this.ready = new Promise((resolve) => {
      let first = true;
      onAuthStateChanged(auth, async (user) => {
        try {
          await this.handleAuth(user);
        } catch (e) {
          console.error('[WOOB] chargement du compte', e);
        }
        if (first) {
          first = false;
          resolve();
        }
      });
    });

    if (typeof window !== 'undefined') {
      const flushNow = () => {
        if (document.visibilityState === 'hidden') this.flush();
      };
      document.addEventListener('visibilitychange', flushNow);
      window.addEventListener('pagehide', () => this.flush());
    }
  }

  // ----- Catalogue : machines et exercices ajoutés ---------------------------------------

  equipmentMap() {
    const map = super.equipmentMap();
    for (const e of EXTRA_EQUIPMENT) if (!map.has(e.id)) map.set(e.id, e);
    return map;
  }

  exercisesMap() {
    const map = super.exercisesMap();
    for (const e of EXTRA_EXERCISES) if (!map.has(e.id)) map.set(e.id, e);
    return map;
  }

  // ----- Base locale en mémoire -------------------------------------------------------

  load() {
    // Appelé par le constructeur parent : on part d'une base vide, remplie à la connexion.
    return this.db ?? emptyDb();
  }

  currentUser() {
    if (!this.uid) return null;
    return this.db.users.find((u) => u.id === this.uid) ?? null;
  }

  emit(session) {
    if (!this.muted) super.emit(session);
  }

  reset() {
    clearTimeout(this.timer);
    this.timer = null;
    this.uid = null;
    this.db = emptyDb();
    this.saved = { main: null, catalog: null, items: new Map() };
  }

  isAdmin() {
    return this.currentUser()?.role === 'admin';
  }

  serializeCatalog() {
    return JSON.stringify({
      exerciseOverrides: this.db.exerciseOverrides,
      equipmentOverrides: this.db.equipmentOverrides,
      officialOverrides: this.db.officialOverrides
    });
  }

  itemRef(uid, col, id) {
    return col === 'tickets' ? doc(fs, 'woobTickets', id) : doc(fs, 'woob', uid, col, id);
  }

  serializeMain() {
    const user = this.currentUser();
    if (!user) return null;
    const { hash, salt, role, disabled, completedSessions, ...profile } = user;
    return JSON.stringify({
      version: 1,
      user: profile,
      preferences: this.db.preferences[this.uid] ?? null
    });
  }

  // ----- Synchronisation avec Firestore -----------------------------------------------

  save() {
    if (this.suspend || !this.uid) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), 250);
  }

  // Écrit seulement ce qui a changé depuis le dernier enregistrement.
  flush() {
    clearTimeout(this.timer);
    this.timer = null;
    const uid = this.uid;
    if (!uid || this.suspend) return this.writing;

    const ops = [];
    const main = this.serializeMain();
    const completedSessions = this.db.sessions.filter((x) => x.ownerId === uid && x.status === 'completed').length;
    const mainKey = `${main}|${completedSessions}`;
    if (main && mainKey !== this.saved.main) {
      ops.push({
        type: 'set',
        ref: doc(fs, 'woob', uid),
        data: { json: main, email: this.currentUser().email, completedSessions, updatedAt: serverTimestamp() }
      });
      this.saved.main = mainKey;
    }
    if (this.isAdmin()) {
      const catalog = this.serializeCatalog();
      if (catalog !== this.saved.catalog) {
        ops.push({ type: 'set', ref: doc(fs, 'woobCatalog', 'overrides'), data: { json: catalog, updatedAt: serverTimestamp() } });
        this.saved.catalog = catalog;
      }
    }

    const seen = new Set();
    for (const col of ALL_COLS) {
      for (const item of this.db[col]) {
        if (item.ownerId && item.ownerId !== uid && !(col === 'tickets' && this.isAdmin())) continue;
        const key = `${col}/${item.id}`;
        seen.add(key);
        const json = JSON.stringify(item);
        if (this.saved.items.get(key) === json) continue;
        const data = { json, updatedAt: serverTimestamp() };
        if (col === 'tickets') data.ownerId = item.ownerId;
        if (col === 'sessions') {
          // Champs lisibles directement (pour Foatch plus tard : calories dépensées, etc.)
          Object.assign(data, {
            status: item.status ?? null,
            name: item.name ?? null,
            category: item.category ?? null,
            startedAt: item.startedAt ?? null,
            finishedAt: item.finishedAt ?? null,
            durationSec: item.durationSec ?? null
          });
        }
        ops.push({ type: 'set', ref: this.itemRef(uid, col, item.id), data });
        this.saved.items.set(key, json);
      }
    }
    for (const key of [...this.saved.items.keys()]) {
      if (seen.has(key)) continue;
      const [col, id] = key.split('/');
      ops.push({ type: 'delete', ref: this.itemRef(uid, col, id) });
      this.saved.items.delete(key);
    }
    if (!ops.length) return this.writing;

    // Firestore garde les écritures en cache (hors ligne compris) et les envoie dès que possible.
    const commits = [];
    for (let i = 0; i < ops.length; i += 400) {
      const batch = writeBatch(fs);
      ops.slice(i, i + 400).forEach((op) => (op.type === 'set' ? batch.set(op.ref, op.data) : batch.delete(op.ref)));
      commits.push(batch.commit());
    }
    this.writing = Promise.all(commits).catch((e) => {
      console.error('[WOOB] enregistrement Firestore', e);
      // On oubliera ces éléments : ils seront réécrits au prochain enregistrement.
      this.saved = { main: null, catalog: null, items: new Map() };
    });
    return this.writing;
  }

  async loadUser(fbUser) {
    const uid = fbUser.uid;
    const email = (fbUser.email ?? '').toLowerCase();
    const optional = (promise) => promise.catch(() => null); // collections d'admin : absentes ou interdites
    const [roleSnap, banSnap, catalogSnap] = await Promise.all([
      optional(getDoc(doc(fs, 'woobRoles', uid))),
      optional(getDoc(doc(fs, 'woobBans', uid))),
      optional(getDoc(doc(fs, 'woobCatalog', 'overrides')))
    ]);
    const admin = ADMINS.includes(email) || roleSnap?.data()?.role === 'admin';
    const ticketsQuery = admin
      ? collection(fs, 'woobTickets')
      : query(collection(fs, 'woobTickets'), where('ownerId', '==', uid));
    const [mainSnap, ticketSnap, usersSnap, ...colSnaps] = await Promise.all([
      getDoc(doc(fs, 'woob', uid)),
      optional(getDocs(ticketsQuery)),
      admin ? optional(getDocs(collection(fs, 'woob'))) : null,
      ...COLS.map((col) => getDocs(collection(fs, 'woob', uid, col)))
    ]);
    const main = mainSnap.exists() ? JSON.parse(mainSnap.data().json) : null;
    const db = emptyDb();
    const user = {
      displayName: email.split('@')[0].slice(0, 50),
      createdAt: fbUser.metadata?.creationTime ? new Date(fbUser.metadata.creationTime).toISOString() : nowIso(),
      sampleData: false,
      ...(main?.user ?? {}),
      id: uid,
      email,
      role: admin ? 'admin' : 'user',
      disabled: Boolean(banSnap?.exists())
    };
    db.users = [user];
    if (user.disabled) {
      // Compte désactivé par un admin : on le déconnecte.
      await fbSignOut(auth).catch(() => {});
      throw new ApiError('account_disabled');
    }
    if (usersSnap) {
      // Admin : liste des comptes WOOB (profil + nombre de séances terminées).
      const roles = await optional(getDocs(collection(fs, 'woobRoles')));
      const bans = await optional(getDocs(collection(fs, 'woobBans')));
      const adminIds = new Set((roles?.docs ?? []).filter((d) => d.data().role === 'admin').map((d) => d.id));
      const banned = new Set((bans?.docs ?? []).map((d) => d.id));
      for (const d of usersSnap.docs) {
        if (d.id === uid) continue;
        try {
          const other = JSON.parse(d.data().json).user ?? {};
          const otherEmail = (d.data().email ?? other.email ?? '').toLowerCase();
          db.users.push({
            displayName: otherEmail.split('@')[0],
            createdAt: nowIso(),
            sampleData: false,
            ...other,
            id: d.id,
            email: otherEmail,
            role: adminIds.has(d.id) || ADMINS.includes(otherEmail) ? 'admin' : 'user',
            disabled: banned.has(d.id),
            completedSessions: d.data().completedSessions ?? 0
          });
        } catch {
          /* profil illisible : ignoré */
        }
      }
    }
    db.preferences[uid] = main?.preferences ?? { ...DEFAULT_PREFS, locale: guessLocale() };
    let catalog = {};
    try {
      catalog = catalogSnap?.exists() ? JSON.parse(catalogSnap.data().json) : {};
    } catch {
      /* catalogue illisible : celui de l'app */
    }
    db.exerciseOverrides = catalog.exerciseOverrides ?? {};
    db.equipmentOverrides = catalog.equipmentOverrides ?? {};
    db.officialOverrides = catalog.officialOverrides ?? {};

    const items = new Map();
    const snaps = [...colSnaps, ticketSnap];
    ALL_COLS.forEach((col, i) => {
      for (const d of snaps[i]?.docs ?? []) {
        try {
          const raw = d.data().json;
          db[col].push(JSON.parse(raw));
          items.set(`${col}/${d.id}`, raw);
        } catch {
          /* document illisible : ignoré */
        }
      }
    });

    this.db = db;
    this.uid = uid;
    const completed = db.sessions.filter((x) => x.ownerId === uid && x.status === 'completed').length;
    this.saved = {
      main: main ? `${this.serializeMain()}|${completed}` : null,
      catalog: this.serializeCatalog(),
      items
    };
    if (!main) this.save(); // premier passage sur WOOB avec ce compte (ex. compte créé dans Foatch)
  }

  handleAuth(fbUser) {
    if (this.signingUp) return Promise.resolve();
    if (!fbUser) {
      const wasSignedIn = Boolean(this.uid);
      this.pending = null;
      this.reset();
      if (wasSignedIn) this.emit(null);
      return Promise.resolve();
    }
    if (this.uid === fbUser.uid) return Promise.resolve();
    if (this.pending?.uid === fbUser.uid) return this.pending.promise;
    const promise = this.loadUser(fbUser).then(
      () => {
        if (this.pending?.promise === promise) this.pending = null;
        const u = this.currentUser();
        this.emit({ userId: u.id, email: u.email });
      },
      (e) => {
        if (this.pending?.promise === promise) this.pending = null;
        throw e;
      }
    );
    this.pending = { uid: fbUser.uid, promise };
    return promise;
  }

  // ----- Comptes ----------------------------------------------------------------------

  async getAuthSession() {
    await this.ready;
    if (this.pending) await this.pending.promise.catch(() => {});
    const u = this.currentUser();
    return u ? { userId: u.id, email: u.email } : null;
  }

  async signUp(email, password, locale, options) {
    this.signingUp = true;
    let cred;
    try {
      cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    } catch (e) {
      this.signingUp = false;
      throw mapAuthError(e);
    }
    try {
      // On réutilise la création de compte de la démo (préférences, données d'exemple),
      // puis on remplace son identifiant par celui de Firebase.
      this.reset();
      this.suspend = true;
      this.muted = true;
      await super.signUp(email, password, locale, options);
      const user = this.db.users[0];
      const oldId = user.id;
      const uid = cred.user.uid;
      delete user.hash;
      delete user.salt;
      user.id = uid;
      for (const col of ALL_COLS) for (const item of this.db[col]) if (item.ownerId === oldId) item.ownerId = uid;
      if (ADMINS.includes(user.email)) user.role = 'admin';
      this.db.preferences = { [uid]: this.db.preferences[oldId] };
      try {
        localStorage.removeItem(OLD_SESSION_KEY);
      } catch {
        /* rien */
      }
      this.uid = uid;
    } finally {
      this.suspend = false;
      this.muted = false;
      this.signingUp = false;
    }
    this.save();
    if (this.isAdmin()) {
      // Admin : charge aussi les comptes, les tickets et le catalogue communs.
      await this.flush();
      await this.loadUser(cred.user).catch((e) => console.error('[WOOB] chargement admin', e));
    }
    this.emit({ userId: this.uid, email: this.currentUser().email });
    return { needsConfirmation: false };
  }

  async signIn(email, password) {
    let cred;
    try {
      cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (e) {
      throw mapAuthError(e);
    }
    try {
      await this.handleAuth(cred.user);
    } catch (e) {
      throw mapAuthError(e);
    }
  }

  async signInDemoAdmin() {
    throw new ApiError('forbidden');
  }

  async signOut() {
    await this.flush();
    const wasSignedIn = Boolean(this.uid);
    this.reset();
    await fbSignOut(auth);
    if (wasSignedIn) this.emit(null);
  }

  async requestPasswordReset(email, locale) {
    auth.languageCode = locale === 'en' ? 'en' : 'fr';
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (e) {
      // Ne pas révéler si l'adresse a un compte.
      if (e?.code !== 'auth/user-not-found') throw mapAuthError(e);
    }
  }

  async updatePassword(password) {
    this.requireUser();
    try {
      await fbUpdatePassword(auth.currentUser, password);
    } catch (e) {
      throw mapAuthError(e);
    }
  }

  // Supprime les données WOOB. Le compte lui-même n'est supprimé que s'il ne sert pas à Foatch.
  async deleteAccount() {
    const user = this.requireUser();
    const uid = user.id;
    clearTimeout(this.timer);
    this.suspend = true;
    try {
      const refs = [doc(fs, 'woob', uid)];
      for (const col of COLS) {
        const snap = await getDocs(collection(fs, 'woob', uid, col));
        snap.docs.forEach((d) => refs.push(d.ref));
      }
      this.db.shares.forEach((s) => refs.push(doc(fs, 'woobShares', s.token)));
      this.db.tickets.filter((t) => t.ownerId === uid).forEach((t) => refs.push(doc(fs, 'woobTickets', t.id)));
      for (let i = 0; i < refs.length; i += 400) {
        const batch = writeBatch(fs);
        refs.slice(i, i + 400).forEach((r) => batch.delete(r));
        await batch.commit();
      }
      let usedByFoatch = false;
      try {
        usedByFoatch = (await getDoc(doc(fs, 'users', uid))).exists();
      } catch {
        usedByFoatch = true; // dans le doute, on garde le compte
      }
      if (!usedByFoatch) {
        try {
          await deleteUser(auth.currentUser);
        } catch (e) {
          console.warn('[WOOB] compte Firebase conservé', e);
        }
      }
    } catch (e) {
      throw mapAuthError(e);
    } finally {
      this.suspend = false;
    }
    this.reset();
    await fbSignOut(auth).catch(() => {});
    this.emit(null);
  }

  // ----- Liens de partage (lisibles sans compte) -----------------------------------------

  async createShareLink(planId) {
    const result = await super.createShareLink(planId);
    const share = this.db.shares.find((s) => s.token === result.token);
    try {
      await setDoc(doc(fs, 'woobShares', share.token), {
        uid: this.uid,
        expiresAt: share.expiresAt,
        revokedAt: null,
        json: JSON.stringify({
          name: share.snapshot.name,
          description: share.snapshot.description,
          category: share.snapshot.category,
          items: share.snapshot.items
        })
      });
    } catch (e) {
      this.db.shares = this.db.shares.filter((s) => s !== share);
      this.save();
      throw mapAuthError(e);
    }
    return result;
  }

  async revokeShareLink(id) {
    await super.revokeShareLink(id);
    const share = this.db.shares.find((s) => s.id === id);
    if (share) {
      await updateDoc(doc(fs, 'woobShares', share.token), { revokedAt: share.revokedAt }).catch((e) =>
        console.error('[WOOB] révocation du lien', e)
      );
    }
  }

  async getSharedPlan(token) {
    if (!/^[0-9a-f]{36}$/.test(token)) return { status: 'not_found' };
    let snap;
    try {
      snap = await getDoc(doc(fs, 'woobShares', token));
    } catch {
      return { status: 'not_found' };
    }
    if (!snap.exists()) return { status: 'not_found' };
    const data = snap.data();
    if (data.revokedAt) return { status: 'not_found' };
    if (new Date(data.expiresAt).getTime() <= Date.now()) return { status: 'expired' };
    const plan = JSON.parse(data.json);
    return { status: 'ok', plan: clone({ ...plan, expiresAt: data.expiresAt }) };
  }
}

// ----- Support et administration ---------------------------------------------------------

FirebaseApi.prototype.createTicket = async function createTicket(input) {
  const id = await DemoApi.prototype.createTicket.call(this, input);
  const ticket = this.db.tickets.find((t) => t.id === id);
  if (ticket) ticket.ownerEmail = this.currentUser().email;
  this.save();
  return id;
};

FirebaseApi.prototype.adminListUsers = async function adminListUsers() {
  this.requireAdmin();
  return this.db.users.map((u) => ({
    id: u.id,
    email: u.email,
    displayName: u.displayName,
    role: u.role,
    disabled: u.disabled,
    createdAt: u.createdAt,
    sessionCount:
      u.id === this.uid
        ? this.db.sessions.filter((x) => x.ownerId === u.id && x.status === 'completed').length
        : u.completedSessions ?? 0
  }));
};

FirebaseApi.prototype.adminListTickets = async function adminListTickets() {
  this.requireAdmin();
  return clone(
    this.db.tickets
      .map((t) => ({ ...t, ownerEmail: t.ownerEmail ?? this.db.users.find((u) => u.id === t.ownerId)?.email ?? '—' }))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  );
};

FirebaseApi.prototype.adminSetRole = async function adminSetRole(userId, role) {
  const target = this.db.users.find((u) => u.id === userId);
  if (target && role !== 'admin' && ADMINS.includes(target.email)) throw new ApiError('forbidden'); // admin par config
  await DemoApi.prototype.adminSetRole.call(this, userId, role);
  const ref = doc(fs, 'woobRoles', userId);
  await (role === 'admin' ? setDoc(ref, { role: 'admin', updatedAt: serverTimestamp() }) : deleteDoc(ref)).catch((e) => {
    throw mapAuthError(e);
  });
};

FirebaseApi.prototype.adminSetDisabled = async function adminSetDisabled(userId, disabled) {
  await DemoApi.prototype.adminSetDisabled.call(this, userId, disabled);
  const ref = doc(fs, 'woobBans', userId);
  await (disabled ? setDoc(ref, { at: serverTimestamp() }) : deleteDoc(ref)).catch((e) => {
    throw mapAuthError(e);
  });
};

export { FirebaseApi as LocalApi };
export const DEMO_ADMIN_EMAIL = '';
