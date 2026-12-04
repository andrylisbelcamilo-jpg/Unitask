// Importar las herramientas de Firebase.
import { initializeApp }
    from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";

import { getAuth, GoogleAuthProvider }
    from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    doc,
    updateDoc,
    deleteDoc
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";


// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyA-ytrFps162H0i-4XkKx3190NKioQYPHk",
  authDomain: "unitask-719d0.firebaseapp.com",
  projectId: "unitask-719d0",
  storageBucket: "unitask-719d0.firebasestorage.app",
  messagingSenderId: "366855387895",
  appId: "1:366855387895:web:be8e26a59e6dcc45d0f1f2"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Preparar la autenticación de usuarios.
export const auth = getAuth(app);

export const db = getFirestore(app);

// Preparar el inicio de sesión con Google.
export const googleProvider = new GoogleAuthProvider();

console.log("UniTask está conectado con Firebase.");