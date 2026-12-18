import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import Head from 'expo-router/head';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import '../../firebaseConfig';

import '@/global.css';
import { TITULO_SITIO } from '@/utils/sitio';
import { ARCHIVOS_DE_FUENTES } from '@/utils/tema';

// En el celu, la pantalla de inicio (splash) queda puesta hasta que cargan las letras.
// En la web esta función no hace nada.
SplashScreen.preventAutoHideAsync();

// La app está diseñada solo en modo claro (app.json: "userInterfaceStyle": "light"),
// así que usamos siempre el tema claro, aunque el celu esté en modo oscuro.
export default function RootLayout() {
  const [fuentesListas, errorFuentes] = useFonts(ARCHIVOS_DE_FUENTES);

  useEffect(() => {
    if (fuentesListas || errorFuentes) SplashScreen.hideAsync();
  }, [fuentesListas, errorFuentes]);

  // Solo en el celu esperamos a las letras. En la web no: la página ya viene armada
  // en el HTML y, si esperáramos, se borraría un instante hasta que bajen las letras.
  // Si las letras fallan, se sigue igual con las del sistema.
  if (Platform.OS !== 'web' && !fuentesListas && !errorFuentes) return null;

  return (
    <ThemeProvider value={DefaultTheme}>
      {/* Título de la pestaña y de Google. Va con <Head> (no en +html.tsx): ver el
          comentario de src/app/+html.tsx */}
      <Head>
        <title>{TITULO_SITIO}</title>
      </Head>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="feria/[slug]" />
        <Stack.Screen name="admin" />
      </Stack>
    </ThemeProvider>
  );
}
