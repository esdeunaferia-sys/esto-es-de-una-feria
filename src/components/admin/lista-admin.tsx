import { Image } from 'expo-image';
import { Link, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

import { useFeriasAdmin } from '@/hooks/use-ferias-admin';
import type { Feria } from '@/types/feria';

// Saca tildes y mayúsculas para que buscar "nunez" encuentre "Núñez".
function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

// El aviso verde de arriba, según lo que se acaba de hacer
const AVISOS: Record<string, (nombre: string) => string> = {
  guardada: (n) => `✓ “${n}” quedó guardada. El sitio se actualiza solo en unos 2 minutos.`,
  oculta: (n) => `✓ “${n}” quedó oculta. En unos 2 minutos deja de verse en el sitio.`,
  borrada: (n) => `✓ “${n}” se borró. En unos 2 minutos deja de verse en el sitio.`,
};

// Lista de todas las ferias (también las ocultas), con buscador.
export function ListaAdmin() {
  const { ferias, cargando, error, recargar } = useFeriasAdmin();
  const [busqueda, setBusqueda] = useState('');
  // Al volver del formulario llega /admin?hecho=guardada&nombre=<nombre>
  const { hecho, nombre } = useLocalSearchParams<{ hecho?: string; nombre?: string }>();
  const aviso = nombre ? AVISOS[hecho ?? '']?.(nombre) : undefined;

  const filtradas = ferias.filter((f) =>
    normalizar(`${f.nombre} ${f.barrio ?? ''}`).includes(normalizar(busqueda.trim())),
  );
  const ocultas = ferias.filter((f) => !f.activa).length;

  if (cargando) return <ActivityIndicator size="large" color="#3182CE" style={styles.cargando} />;

  if (error) {
    return (
      <View style={styles.aviso}>
        <Text style={styles.textoAviso}>No se pudieron cargar las ferias: {error}</Text>
        <TouchableOpacity onPress={recargar} accessibilityRole="button">
          <Text style={styles.link}>Reintentar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View>
      {aviso && <Text style={styles.avisoGuardada}>{aviso}</Text>}

      <Link href="/admin/feria" asChild>
        <TouchableOpacity style={styles.botonNueva} accessibilityRole="link">
          <Text style={styles.textoBotonNueva}>+ Nueva feria</Text>
        </TouchableOpacity>
      </Link>

      <TextInput
        style={styles.buscador}
        value={busqueda}
        onChangeText={setBusqueda}
        placeholder="🔍 Buscar por nombre o barrio"
        placeholderTextColor="#A0AEC0"
      />
      <Text style={styles.contador}>
        {ferias.length} ferias{ocultas > 0 ? ` (${ocultas} ocultas)` : ''}
      </Text>

      {filtradas.map((f) => (
        <FilaFeria key={f.id} feria={f} />
      ))}
      {filtradas.length === 0 && (
        <Text style={styles.textoAviso}>No hay ferias que coincidan con “{busqueda}”.</Text>
      )}
    </View>
  );
}

function FilaFeria({ feria }: { feria: Feria }) {
  return (
    <View style={[styles.fila, !feria.activa && styles.filaOculta]}>
      {feria.foto_perfil ? (
        <Image source={{ uri: feria.foto_perfil }} style={styles.foto} contentFit="cover" />
      ) : (
        <View style={[styles.foto, styles.sinFoto]}>
          <Text>📷</Text>
        </View>
      )}

      <View style={styles.datos}>
        <Text style={styles.nombre} numberOfLines={1}>
          {feria.nombre}
        </Text>
        <Text style={styles.barrio} numberOfLines={1}>
          {feria.barrio || 'Sin barrio'}
        </Text>
        <View style={styles.etiquetas}>
          {!feria.activa && <Text style={[styles.etiqueta, styles.etiquetaOculta]}>Oculta</Text>}
          {feria.destacada && <Text style={[styles.etiqueta, styles.etiquetaDestacada]}>⭐ Destacada</Text>}
          {feria.tamano && feria.tamano !== 'normal' && (
            <Text style={styles.etiqueta}>{feria.tamano === 'grande' ? 'Grande' : 'Chica'}</Text>
          )}
        </View>
      </View>

      <View style={styles.acciones}>
        <Link href={{ pathname: '/admin/feria', params: { id: feria.id } }} asChild>
          <TouchableOpacity style={styles.botonEditar} accessibilityRole="link">
            <Text style={styles.textoBotonEditar}>✏️ Editar</Text>
          </TouchableOpacity>
        </Link>
        {/* Solo las activas tienen ficha publicada en el sitio */}
        {feria.activa && (
          <Link href={{ pathname: '/feria/[slug]', params: { slug: feria.slug } }} target="_blank">
            <Text style={styles.link}>Ver en el sitio ↗</Text>
          </Link>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cargando: { marginTop: 40 },
  aviso: { alignItems: 'center', gap: 8, marginTop: 20 },
  textoAviso: { color: '#718096', fontSize: 15, textAlign: 'center', marginTop: 12 },
  link: { color: '#3182CE', fontSize: 13, fontWeight: '600' },
  avisoGuardada: {
    fontSize: 14,
    color: '#22543D',
    backgroundColor: '#C6F6D5',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  botonNueva: {
    backgroundColor: '#3182CE',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  textoBotonNueva: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 16 },
  acciones: { alignItems: 'flex-end', gap: 6 },
  botonEditar: {
    borderWidth: 1,
    borderColor: '#3182CE',
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  textoBotonEditar: { color: '#3182CE', fontWeight: '600', fontSize: 13 },
  buscador: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
    color: '#2D3748',
  },
  contador: { color: '#718096', fontSize: 13, marginVertical: 10 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
    boxShadow: '0px 2px 8px rgba(0, 0, 0, 0.06)',
  },
  // Las ocultas se ven más apagadas
  filaOculta: { opacity: 0.6 },
  foto: { width: 56, height: 56, borderRadius: 8 },
  sinFoto: { backgroundColor: '#EDF2F7', alignItems: 'center', justifyContent: 'center' },
  datos: { flex: 1, gap: 2 },
  nombre: { fontSize: 16, fontWeight: 'bold', color: '#2D3748' },
  barrio: { fontSize: 13, color: '#718096' },
  etiquetas: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  etiqueta: {
    fontSize: 11,
    color: '#4A5568',
    backgroundColor: '#EDF2F7',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  etiquetaOculta: { backgroundColor: '#FED7D7', color: '#9B2C2C' },
  etiquetaDestacada: { backgroundColor: '#FAF089', color: '#744210' },
});
