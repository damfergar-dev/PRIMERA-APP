/**
 * Cuentas (Firebase Authentication) y datos en la nube (Cloud Firestore).
 *
 * Estructura en Firestore (solo accesible para su propietario, ver firestore.rules):
 *   users/{uid}                    → { settings, createdAt, updatedAt }
 *   users/{uid}/assessments/{id}   → evaluaciones completas
 *   users/{uid}/state/draft        → test en curso
 *   users/{uid}/checkins/{fecha}   → check-ins diarios
 *   users/{uid}/journal/{id}       → diario de reflexión
 *   users/{uid}/pulses/{id}        → mini-tests de seguimiento
 */
import { initializeApp, type FirebaseApp } from 'firebase/app'
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  updateProfile,
  type Auth,
  type User,
} from 'firebase/auth'
import {
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  initializeFirestore,
  onSnapshot,
  persistentLocalCache,
  persistentMultipleTabManager,
  serverTimestamp,
  setDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore'
import { firebaseConfig, useEmulators } from './config'
import type { Repo } from '../repo'
import {
  DEFAULT_SETTINGS,
  isValidAssessment,
  normalizeAssessment,
  normalizeCheckin,
  normalizeJournal,
  normalizePulse,
  sortCheckins,
  sortJournal,
  sortPulses,
} from '../storage'
import type { AppData, Assessment, AuthUser, Draft, Settings } from '../types'

let app: FirebaseApp
let auth: Auth
let db: Firestore

function init() {
  if (app) return
  app = initializeApp(firebaseConfig as Record<string, string>)
  auth = getAuth(app)
  auth.languageCode = 'es'
  let cache
  try {
    cache = persistentLocalCache({ tabManager: persistentMultipleTabManager() })
  } catch {
    cache = undefined
  }
  db = initializeFirestore(app, { ignoreUndefinedProperties: true, ...(cache ? { localCache: cache } : {}) })
  if (useEmulators) {
    const host = location.hostname || '127.0.0.1'
    connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true })
    connectFirestoreEmulator(db, host, 8080)
  }
}

// ---------------------------------------------------------------------------
// Autenticación
// ---------------------------------------------------------------------------
function toAuthUser(u: User): AuthUser {
  return {
    uid: u.uid,
    email: u.email,
    displayName: u.displayName,
    providers: u.providerData.map((p) => p.providerId),
    emailVerified: u.emailVerified,
    createdAt: u.metadata.creationTime ? new Date(u.metadata.creationTime).toISOString() : null,
  }
}

export function onAuth(cb: (u: AuthUser | null) => void) {
  init()
  return onAuthStateChanged(auth, (u) => cb(u ? toAuthUser(u) : null))
}

const MESSAGES: Record<string, string> = {
  'auth/email-already-in-use': 'Ya existe una cuenta con este correo. Inicia sesión o recupera tu contraseña.',
  'auth/invalid-email': 'El correo electrónico no es válido.',
  'auth/weak-password': 'La contraseña es demasiado débil. Usa al menos 8 caracteres.',
  'auth/missing-password': 'Escribe tu contraseña.',
  'auth/invalid-credential': 'Correo o contraseña incorrectos.',
  'auth/wrong-password': 'Correo o contraseña incorrectos.',
  'auth/user-not-found': 'No hay ninguna cuenta con este correo.',
  'auth/user-disabled': 'Esta cuenta está desactivada.',
  'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos y vuelve a intentarlo.',
  'auth/network-request-failed': 'No hay conexión. Comprueba tu red e inténtalo de nuevo.',
  'auth/popup-closed-by-user': 'Has cerrado la ventana de Google antes de terminar.',
  'auth/cancelled-popup-request': 'Se ha cancelado el inicio de sesión con Google.',
  'auth/requires-recent-login': 'Por seguridad, cierra sesión, vuelve a entrar y repite la operación.',
  'auth/operation-not-allowed': 'Este método de acceso no está activado en la configuración de Firebase.',
  'auth/unauthorized-domain': 'Este dominio no está autorizado en Firebase. Añádelo en Authentication → Configuración → Dominios autorizados.',
}

export function authErrorMessage(e: unknown): string {
  const code = (e as { code?: string })?.code ?? ''
  return MESSAGES[code] ?? 'No se ha podido completar la operación. Inténtalo de nuevo.'
}

export async function signUp(email: string, password: string, name: string) {
  init()
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password)
  if (name.trim()) await updateProfile(cred.user, { displayName: name.trim() })
  // La verificación es opcional: si falla el envío, la cuenta sigue funcionando.
  sendEmailVerification(cred.user).catch(() => {})
  return toAuthUser(cred.user)
}

export async function signIn(email: string, password: string) {
  init()
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password)
  return toAuthUser(cred.user)
}

export async function signInWithGoogle() {
  init()
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  try {
    await signInWithPopup(auth, provider)
  } catch (e) {
    const code = (e as { code?: string })?.code
    // En móviles o navegadores que bloquean ventanas emergentes, se usa la redirección.
    if (code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment') {
      await signInWithRedirect(auth, provider)
      return
    }
    throw e
  }
}

export async function resetPassword(email: string) {
  init()
  await sendPasswordResetEmail(auth, email.trim())
}

export async function resendVerification() {
  init()
  if (auth.currentUser) await sendEmailVerification(auth.currentUser)
}

export async function signOut() {
  init()
  await fbSignOut(auth)
}

export async function updateDisplayName(name: string) {
  init()
  if (auth.currentUser) await updateProfile(auth.currentUser, { displayName: name.trim() || null })
}

/** Elimina todos los datos del usuario en Firestore y después la cuenta. */
export async function deleteAccount() {
  init()
  const user = auth.currentUser
  if (!user) throw new Error('No hay sesión iniciada.')
  await wipeUserData(user.uid)
  await deleteDoc(doc(db, 'users', user.uid))
  await deleteUser(user)
}

async function wipeUserData(uid: string) {
  for (const c of ['assessments', 'checkins', 'journal', 'pulses', 'state']) {
    const snap = await getDocs(collection(db, 'users', uid, c))
    for (let i = 0; i < snap.docs.length; i += 400) {
      const batch = writeBatch(db)
      snap.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref))
      await batch.commit()
    }
  }
}

// ---------------------------------------------------------------------------
// Repositorio en la nube
// ---------------------------------------------------------------------------
const clean = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T

export function createCloudRepo(uid: string): Repo {
  init()
  const userRef = doc(db, 'users', uid)
  const col = (name: string) => collection(db, 'users', uid, name)
  const draftRef = doc(db, 'users', uid, 'state', 'draft')

  return {
    kind: 'cloud',
    subscribe(cb, onError) {
      const err = (e: unknown) => onError?.(e)
      const unsubs = [
        onSnapshot(
          userRef,
          (s) => {
            const settings = (s.data()?.settings ?? {}) as Partial<Settings>
            cb({ settings: { ...DEFAULT_SETTINGS, ...settings } })
          },
          err,
        ),
        onSnapshot(
          col('assessments'),
          (s) => {
            const list = s.docs
              .map((d) => d.data())
              .filter(isValidAssessment)
              .map((a) => normalizeAssessment(a as Assessment))
              .sort((a, b) => a.completedAt.localeCompare(b.completedAt))
            cb({ history: list })
          },
          err,
        ),
        onSnapshot(draftRef, (s) => cb({ draft: s.exists() ? (s.data() as Draft) : null }), err),
        onSnapshot(col('checkins'), (s) => cb({ checkins: sortCheckins(s.docs.map((d) => normalizeCheckin(d.data())).filter((x) => x !== null)) }), err),
        onSnapshot(col('journal'), (s) => cb({ journal: sortJournal(s.docs.map((d) => normalizeJournal(d.data())).filter((x) => x !== null)) }), err),
        onSnapshot(col('pulses'), (s) => cb({ pulses: sortPulses(s.docs.map((d) => normalizePulse(d.data())).filter((x) => x !== null)) }), err),
      ]
      return () => unsubs.forEach((u) => u())
    },
    saveSettings: (s) => setDoc(userRef, { settings: clean(s), updatedAt: serverTimestamp() }, { merge: true }),
    putAssessment: (a) => setDoc(doc(col('assessments'), a.id), clean(a)),
    deleteAssessment: (id) => deleteDoc(doc(col('assessments'), id)),
    async clearAssessments(ids) {
      for (let i = 0; i < ids.length; i += 400) {
        const batch = writeBatch(db)
        ids.slice(i, i + 400).forEach((id) => batch.delete(doc(col('assessments'), id)))
        await batch.commit()
      }
    },
    saveDraft: (d) => setDoc(draftRef, clean(d)),
    clearDraft: () => deleteDoc(draftRef),
    putCheckin: (c) => setDoc(doc(col('checkins'), c.date), clean(c)),
    putJournal: (j) => setDoc(doc(col('journal'), j.id), clean(j)),
    deleteJournal: (id) => deleteDoc(doc(col('journal'), id)),
    putPulse: (p) => setDoc(doc(col('pulses'), p.id), clean(p)),
    deletePulse: (id) => deleteDoc(doc(col('pulses'), id)),
    async wipe() {
      await wipeUserData(uid)
      await setDoc(userRef, { settings: clean(DEFAULT_SETTINGS), updatedAt: serverTimestamp() }, { merge: true })
    },
  }
}

/** Sube a la cuenta datos de invitado (sin duplicar: se usan los mismos identificadores). */
export async function uploadLocalData(uid: string, data: Pick<AppData, 'history' | 'checkins' | 'journal' | 'pulses'>, existingCheckinDates: Set<string>) {
  init()
  const ops: Array<[ReturnType<typeof doc>, unknown]> = []
  data.history.forEach((a) => ops.push([doc(db, 'users', uid, 'assessments', a.id), a]))
  data.checkins.filter((c) => !existingCheckinDates.has(c.date)).forEach((c) => ops.push([doc(db, 'users', uid, 'checkins', c.date), c]))
  data.journal.forEach((j) => ops.push([doc(db, 'users', uid, 'journal', j.id), j]))
  data.pulses.forEach((p) => ops.push([doc(db, 'users', uid, 'pulses', p.id), p]))
  for (let i = 0; i < ops.length; i += 400) {
    const batch = writeBatch(db)
    ops.slice(i, i + 400).forEach(([ref, value]) => batch.set(ref, clean(value)))
    await batch.commit()
  }
  return ops.length
}

/** Crea el documento de usuario en el primer acceso. Devuelve true si era nuevo. */
export async function ensureUserDoc(uid: string, settings: Settings): Promise<boolean> {
  init()
  const ref = doc(db, 'users', uid)
  const snap = await getDoc(ref)
  if (snap.exists()) return false
  await setDoc(ref, { createdAt: serverTimestamp(), settings: clean(settings) }, { merge: true })
  return true
}
