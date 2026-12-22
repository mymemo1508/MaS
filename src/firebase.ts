import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'

const testing = import.meta.env.MODE === 'emulator'
const settings = testing
  ? { projectId:'demo-mas', apiKey:'demo-key', appId:'demo-mas',authDomain:'demo-mas.firebaseapp.com' }
  : import.meta.env.VITE_FIREBASE_CONFIG && JSON.parse(import.meta.env.VITE_FIREBASE_CONFIG)
const app = settings ? initializeApp(settings, 'mas') : null
export const auth = app && getAuth(app)
export const db = app && getFirestore(app)
if (testing && auth && db) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8088)
}

export async function login() {
  if (!auth) throw Error('Firebase 설정이 필요합니다.')
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({prompt: 'select_account'})
  await signInWithPopup(auth, provider)
}
export async function logout() {
  if (auth) await signOut(auth)
}
