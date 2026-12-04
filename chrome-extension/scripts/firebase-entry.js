// The only Firebase the extension uses, bundled into js/vendor/firebase.js by `npm run build:firebase`.
// MV3 forbids loading Firebase from a CDN, so it must ship inside the extension. Re-run only to upgrade Firebase.
export { initializeApp } from 'firebase/app';
export {
    getAuth, onAuthStateChanged, signInWithCredential, signOut, GoogleAuthProvider
} from 'firebase/auth/web-extension';
export {
    getFirestore, collection, addDoc, query, where, getDocs, doc, setDoc, getDoc, serverTimestamp, Timestamp,
    orderBy, limitToLast, onSnapshot, getCountFromServer
} from 'firebase/firestore';
