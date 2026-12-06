import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

// These values are NOT secrets - they identify the project in the browser.
// Access is enforced by firestore.rules. Paste yours from:
// Firebase console > Project settings > General > Your apps > Web app (SDK setup and configuration)
const firebaseConfig = {
  apiKey: 'AIzaSyCeR2pAoi4vxaZJNWToGECwYFzHKXTq2lU',
  authDomain: 'iceleaderboard-55951.firebaseapp.com',
  projectId: 'iceleaderboard-55951',
  storageBucket: 'iceleaderboard-55951.firebasestorage.app',
  messagingSenderId: '620885266420',
  appId: '1:620885266420:web:f4427bccc0f95ebe6af3a1',
}

const app = initializeApp(firebaseConfig)

export const db = getFirestore(app)
export const auth = getAuth(app)
export const googleProvider = new GoogleAuthProvider()
