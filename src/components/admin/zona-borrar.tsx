import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Seccion } from '@/components/admin/campos-admin';
import { borrarFeria, cambiarVisibilidad } from '@/hooks/use-ferias-admin';
import type { Feria } from '@/types/feria';

// Última tarjeta del formulario (solo al editar): ocultar la feria o borrarla para siempre.
// Borrar pide confirmación y antes ofrece la opción suave: ocultarla.
export function ZonaBorrar({ feria }: { feria: Feria }) {
  const router = useRouter();
  const [confirmando, setConfirmando] = useState(false);
  const [trabajando, setTrabajando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Hace la acción y, si sale bien, vuelve a la lista con el aviso
  const hacer = async (accion: () => Promise<string | null>, hecho: 'oculta' | 'borrada') => {
    setTrabajando(true);
    setError(null);
    const mensaje = await accion();
    if (mensaje) {
      setError(mensaje);
      setTrabajando(false);
      return;
    }
    router.replace({ pathname: '/admin', params: { hecho, nombre: feria.nombre } });
  };
  const ocultar = () => hacer(() => cambiarVisibilidad(feria.id, false), 'oculta');
  const borrar = () => hacer(() => borrarFeria(feria.id), 'borrada');

  return (
    <Seccion titulo="Ocultar o borrar">
      {!confirmando ? (
        <View style={styles.fila}>
          {feria.activa && (
            <TouchableOpacity
              style={[styles.boton, styles.botonSuave]}
              onPress={ocultar}
              disabled={trabajando}
              accessibilityRole="button"
            >
              <Text style={styles.textoSuave}>🙈 Ocultar del sitio</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.boton, styles.botonPeligro]}
            onPress={() => setConfirmando(true)}
            disabled={trabajando}
            accessibilityRole="button"
          >
            <Text style={styles.textoPeligro}>🗑️ Borrar feria</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.confirmacion}>
          <Text style={styles.pregunta}>¿Seguro que querés borrar “{feria.nombre}”?</Text>
          <Text style={styles.explicacion}>
            Se borra para siempre, con todos sus datos, y no se puede deshacer. Su ficha deja de existir y los links
            compartidos dan error.
            {feria.activa
              ? '\n\nSi solo querés que no se vea (por ejemplo, si cerró por un tiempo), mejor ocultala: queda guardada y la podés volver a mostrar cuando quieras.'
              : ''}
          </Text>
          <View style={styles.fila}>
            <TouchableOpacity
              style={[styles.boton, styles.botonBorrarDeVerdad, trabajando && styles.apagado]}
              onPress={borrar}
              disabled={trabajando}
              accessibilityRole="button"
            >
              {trabajando ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.textoBorrarDeVerdad}>Sí, borrar para siempre</Text>
              )}
            </TouchableOpacity>
            {feria.activa && (
              <TouchableOpacity
                style={[styles.boton, styles.botonSuave]}
                onPress={ocultar}
                disabled={trabajando}
                accessibilityRole="button"
              >
                <Text style={styles.textoSuave}>Mejor ocultarla</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={() => setConfirmando(false)} disabled={trabajando} accessibilityRole="button">
              <Text style={styles.cancelar}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
      {error && <Text style={styles.error}>{error}</Text>}
      <Text style={styles.ayuda}>
        Ocultar o borrar no espera al botón de guardar: se hace en el momento. Las fotos de la feria quedan guardadas
        en Supabase.
      </Text>
    </Seccion>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12 },
  boton: { borderRadius: 10, paddingVertical: 10, paddingHorizontal: 16, alignItems: 'center', borderWidth: 1 },
  botonSuave: { borderColor: '#A0AEC0' },
  textoSuave: { color: '#4A5568', fontWeight: '600', fontSize: 14 },
  botonPeligro: { borderColor: '#E53E3E' },
  textoPeligro: { color: '#C53030', fontWeight: '600', fontSize: 14 },
  confirmacion: { backgroundColor: '#FFF5F5', borderRadius: 10, padding: 14, gap: 10 },
  pregunta: { fontSize: 16, fontWeight: 'bold', color: '#9B2C2C' },
  explicacion: { fontSize: 14, color: '#4A5568' },
  botonBorrarDeVerdad: { backgroundColor: '#E53E3E', borderColor: '#E53E3E' },
  textoBorrarDeVerdad: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 14 },
  apagado: { opacity: 0.5 },
  cancelar: { color: '#718096', fontWeight: '600', fontSize: 14 },
  error: { fontSize: 13, color: '#9B2C2C', backgroundColor: '#FED7D7', borderRadius: 8, padding: 8 },
  ayuda: { fontSize: 12, color: '#718096' },
});
