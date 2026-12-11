import { Link, Slot } from 'expo-router';
import Head from 'expo-router/head';
import { ActivityIndicator, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { InterruptorMedicion } from '@/components/admin/interruptor-medicion';
import { LoginAdmin } from '@/components/admin/login-admin';
import { cerrarSesion, useSesionAdmin } from '@/hooks/use-sesion-admin';

// Envuelve todas las páginas del administrador (/admin y /admin/feria): solo las
// muestra si quien entra es admin; si no, el login. Solo para la web.
// La seguridad NO depende de esto: aunque alguien vea las pantallas, Supabase solo
// deja ver ferias ocultas y escribir a los usuarios de la tabla `admins`
// (ver supabase/admin.sql).
export default function LayoutAdmin() {
  const { estado, email } = useSesionAdmin();

  return (
    <SafeAreaView style={styles.pantalla}>
      {/* Que Google no la muestre en los resultados */}
      <Head>
        <title>Administrador · Esto es de una feria</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>

      {Platform.OS !== 'web' ? (
        <Centrado>
          <Text style={styles.texto}>El administrador se usa desde la compu, en la web.</Text>
        </Centrado>
      ) : estado === 'cargando' ? (
        <Centrado>
          <ActivityIndicator size="large" color="#3182CE" />
        </Centrado>
      ) : estado === 'sin-sesion' ? (
        <Centrado>
          <LoginAdmin />
        </Centrado>
      ) : estado === 'no-admin' ? (
        <Centrado>
          <Text style={styles.texto}>
            El usuario {email} no tiene permiso para administrar las ferias.
          </Text>
          <TouchableOpacity onPress={cerrarSesion} accessibilityRole="button">
            <Text style={styles.link}>Salir</Text>
          </TouchableOpacity>
        </Centrado>
      ) : (
        <View style={styles.pantalla}>
          {/* Barra de arriba, fija en todas las páginas del admin */}
          <View style={styles.barra}>
            <View style={styles.barraContenido}>
              <Link href="/admin" style={styles.barraTitulo}>
                Administrador
              </Link>
              <Text style={styles.usuario} numberOfLines={1}>
                {email}
              </Text>
              <TouchableOpacity onPress={cerrarSesion} accessibilityRole="button">
                <Text style={styles.link}>Salir</Text>
              </TouchableOpacity>
            </View>
            <InterruptorMedicion />
          </View>
          <Slot />
        </View>
      )}
    </SafeAreaView>
  );
}

function Centrado({ children }: { children: React.ReactNode }) {
  return <View style={styles.centrado}>{children}</View>;
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: '#F5F5F7' },
  centrado: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  barra: { backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  barraContenido: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  barraTitulo: { fontSize: 18, fontWeight: 'bold', color: '#2D3748' },
  usuario: { flex: 1, fontSize: 13, color: '#718096', textAlign: 'right' },
  texto: { fontSize: 15, color: '#4A5568', textAlign: 'center' },
  link: { color: '#3182CE', fontSize: 15, fontWeight: '600' },
});
