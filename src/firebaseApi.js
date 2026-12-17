// Couche de données de WOOB branchée sur Firebase.
//
// L'application compilée (assets/app-*.js) charge « assets/localApi-DR4RTrga.js » et
// instancie sa classe LocalApi. À l'origine, c'était une version de démonstration qui
// gardait tout dans le navigateur (vendor/localApi-demo.js). Ce fichier garde toute
// cette logique métier (séances, templates, salles…) mais remplace :
//   - les comptes : Firebase Authentication (le même projet que Foatch, donc le même compte) ;
//   - le stockage : Firestore, sous woob/{uid} (profil, préférences) et
//     woob/{uid}/{gyms|plans|scheduled|sessions|shares|tickets}/{id} (un document par élément) ;
//   - les liens de partage : woobShares/{jeton}, lisibles par quiconque a le lien.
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
  setDoc,
  updateDoc,
  writeBatch,
  serverTimestamp
} from 'firebase/firestore';
// Ces deux modules restent externes : ce sont les fichiers de l'app compilée.
import { A as ApiError, D as DEFAULT_PREFS } from './app-D0WIu3F6.js';
import { LocalApi as DemoApi } from '../vendor/localApi-demo.js';
import { firebaseConfig } from './firebase-config.js';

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
const COLS = ['gyms', 'plans', 'scheduled', 'sessions', 'shares', 'tickets'];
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
    this.saved = { main: null, items: new Map() };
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
    this.saved = { main: null, items: new Map() };
  }

  serializeMain() {
    const user = this.currentUser();
    if (!user) return null;
    const { hash, salt, ...profile } = user;
    return JSON.stringify({
      version: 1,
      user: profile,
      preferences: this.db.preferences[this.uid] ?? null,
      exerciseOverrides: this.db.exerciseOverrides,
      equipmentOverrides: this.db.equipmentOverrides,
      officialOverrides: this.db.officialOverrides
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
    if (main && main !== this.saved.main) {
      ops.push({ type: 'set', ref: doc(fs, 'woob', uid), data: { json: main, email: this.currentUser().email, updatedAt: serverTimestamp() } });
      this.saved.main = main;
    }

    const seen = new Set();
    for (const col of COLS) {
      for (const item of this.db[col]) {
        if (item.ownerId && item.ownerId !== uid) continue;
        const key = `${col}/${item.id}`;
        seen.add(key);
        const json = JSON.stringify(item);
        if (this.saved.items.get(key) === json) continue;
        const data = { json, updatedAt: serverTimestamp() };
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
        ops.push({ type: 'set', ref: doc(fs, 'woob', uid, col, item.id), data });
        this.saved.items.set(key, json);
      }
    }
    for (const key of [...this.saved.items.keys()]) {
      if (seen.has(key)) continue;
      const [col, id] = key.split('/');
      ops.push({ type: 'delete', ref: doc(fs, 'woob', uid, col, id) });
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
      this.saved = { main: null, items: new Map() };
    });
    return this.writing;
  }

  async loadUser(fbUser) {
    const uid = fbUser.uid;
    const [mainSnap, ...colSnaps] = await Promise.all([
      getDoc(doc(fs, 'woob', uid)),
      ...COLS.map((col) => getDocs(collection(fs, 'woob', uid, col)))
    ]);
    const main = mainSnap.exists() ? JSON.parse(mainSnap.data().json) : null;
    const email = (fbUser.email ?? '').toLowerCase();
    const db = emptyDb();
    const user = {
      displayName: email.split('@')[0].slice(0, 50),
      role: 'user',
      disabled: false,
      createdAt: fbUser.metadata?.creationTime ? new Date(fbUser.metadata.creationTime).toISOString() : nowIso(),
      sampleData: false,
      ...(main?.user ?? {}),
      id: uid,
      email
    };
    db.users = [user];
    db.preferences[uid] = main?.preferences ?? { ...DEFAULT_PREFS, locale: guessLocale() };
    db.exerciseOverrides = main?.exerciseOverrides ?? {};
    db.equipmentOverrides = main?.equipmentOverrides ?? {};
    db.officialOverrides = main?.officialOverrides ?? {};

    const items = new Map();
    COLS.forEach((col, i) => {
      for (const d of colSnaps[i].docs) {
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
    this.saved = { main: main ? this.serializeMain() : null, items };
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
    const promise = this.loadUser(fbUser).then(() => {
      if (this.pending?.promise === promise) this.pending = null;
      const u = this.currentUser();
      this.emit({ userId: u.id, email: u.email });
    });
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
      for (const col of COLS) for (const item of this.db[col]) if (item.ownerId === oldId) item.ownerId = uid;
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

export { FirebaseApi as LocalApi };
export const DEMO_ADMIN_EMAIL = '';
