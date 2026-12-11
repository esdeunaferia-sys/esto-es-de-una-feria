import { initializeApp } from 'firebase/app';

import { iniciarAnalytics } from './src/utils/medicion';

// Datos del proyecto en Firebase. Son públicos por diseño (no son contraseñas).
const firebaseConfig = {
  apiKey: "AIzaSyCPQM_ppQppkLo0tzoEc2pGVY8XB1bz7Ho",
  authDomain: "esto-es-de-una-feria.firebaseapp.com",
  projectId: "esto-es-de-una-feria",
  storageBucket: "esto-es-de-una-feria.firebasestorage.app",
  messagingSenderId: "1002779607978",
  appId: "1:1002779607978:web:a1972c52498d2e495321d3",
  measurementId: "G-CLHX3QSQT4"
};

// Inicializamos Firebase
const app = initializeApp(firebaseConfig);

// Arranca Google Analytics, salvo en los navegadores marcados como "no medir"
// (los de quienes usan el administrador). Ver src/utils/medicion.ts.
iniciarAnalytics(app);

export { app };
