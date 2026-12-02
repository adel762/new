import { initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
  apiKey: 'AIzaSyDnUhU5sNb3YTm0VIKDPTclMuNT4bvkYV0',
  authDomain: 'my-love-ddfaa.firebaseapp.com',
  databaseURL: 'https://my-love-ddfaa-default-rtdb.firebaseio.com',
  projectId: 'my-love-ddfaa',
  storageBucket: 'my-love-ddfaa.firebasestorage.app',
  messagingSenderId: '519007802026',
  appId: '1:519007802026:web:c9a5daad5c65672fd9b6d3',
};

export const isFirebaseConfigured = Object.values(firebaseConfig).every(
  (v) => typeof v === 'string' && v.length > 0 && !v.startsWith('PASTE_'),
);

export const firebaseApp = isFirebaseConfigured ? initializeApp(firebaseConfig) : null;
export const db = firebaseApp ? getDatabase(firebaseApp) : null;