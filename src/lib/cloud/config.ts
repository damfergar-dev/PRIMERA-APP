/**
 * Configuración de Firebase (cuentas y base de datos en la nube).
 * Los valores se leen de variables de entorno VITE_FIREBASE_* en tiempo de compilación
 * (archivo .env.local en desarrollo, variables del repositorio en GitHub Actions).
 * Son identificadores públicos de la app web, no secretos: la seguridad la dan las
 * reglas de Firestore (firestore.rules), que solo permiten a cada usuario leer y escribir sus datos.
 */
const env = import.meta.env

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: env.VITE_FIREBASE_APP_ID as string | undefined,
}

/** Conectar a los emuladores locales de Firebase (desarrollo y pruebas). */
export const useEmulators = env.VITE_USE_EMULATORS === 'true'

/** ¿Están disponibles las cuentas? Si no, la app funciona solo en modo invitado. */
export const cloudEnabled = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && (firebaseConfig.appId || useEmulators))
