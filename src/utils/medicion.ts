import {
  type Analytics,
  getAnalytics,
  isSupported,
  setAnalyticsCollectionEnabled,
} from 'firebase/analytics';
import type { FirebaseApp } from 'firebase/app';

// Decide si Google Analytics mide (o no) a este navegador.
//
// Para que nuestras propias visitas no inflen el MAU, el navegador de quien entra
// al administrador queda marcado como "no medir". La marca se guarda en la memoria
// del navegador (localStorage) y se puede cambiar con el interruptor de /admin.
//
// Valores de la marca:
//   'no-medir' → Analytics no arranca en este navegador
//   'medir'    → se eligió a mano volver a contarlo (el admin no lo vuelve a marcar)
//   (sin marca) → navegador común: se mide
const CLAVE = 'analytics-este-navegador';

let appFirebase: FirebaseApp | null = null;
let analytics: Promise<Analytics | null> | null = null;

function leerMarca(): string | null {
  // En el armado del sitio (Node) y en el celu no hay localStorage: el try lo cubre.
  try {
    return localStorage.getItem(CLAVE);
  } catch {
    return null;
  }
}

function guardarMarca(valor: 'medir' | 'no-medir') {
  try {
    localStorage.setItem(CLAVE, valor);
  } catch {
    // Si el navegador no deja guardar (ej. bloqueó los datos del sitio), no pasa nada.
  }
}

function arrancar() {
  if (analytics || !appFirebase) return;
  const app = appFirebase;
  // isSupported() evita errores donde Analytics no funciona (ej. la app nativa)
  analytics = isSupported().then((si) => (si ? getAnalytics(app) : null));
}

// La llama firebaseConfig.js al abrir el sitio.
export function iniciarAnalytics(app: FirebaseApp) {
  appFirebase = app;
  if (leerMarca() !== 'no-medir') arrancar();
}

export function estaExcluido(): boolean {
  return leerMarca() === 'no-medir';
}

// Al entrar al admin: si este navegador nunca eligió nada, lo marca como "no medir".
// Devuelve si quedó excluido.
export function excluirSiEsLaPrimeraVez(): boolean {
  if (leerMarca() === null) ponerExcluido(true);
  return estaExcluido();
}

// El interruptor del admin. Hace efecto en el momento, sin recargar la página.
export function ponerExcluido(excluido: boolean) {
  guardarMarca(excluido ? 'no-medir' : 'medir');
  if (excluido) {
    // Si Analytics ya estaba andando en esta visita, lo frena desde ahora.
    analytics?.then((a) => a && setAnalyticsCollectionEnabled(a, false));
  } else if (analytics) {
    analytics.then((a) => a && setAnalyticsCollectionEnabled(a, true));
  } else {
    arrancar();
  }
}
