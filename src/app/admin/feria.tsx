import { Link, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { FormularioFeria } from '@/components/admin/formulario-feria';
import { pedirFeria, pedirTodasLasFerias } from '@/hooks/use-ferias-admin';
import type { Feria } from '@/types/feria';

// /admin/feria         → feria nueva
// /admin/feria?id=...  → editar esa feria
// (Va con ?id= y no con /admin/feria/[id] porque el sitio es estático: una página
// con [id] necesitaría armarse de antemano para cada feria.)
type Carga =
  | { estado: 'cargando' }
  | { estado: 'error'; mensaje: string }
  | { estado: 'listo'; feria: Feria | null; todas: Feria[] };

// Trae la feria a editar (si hay id) y todas las demás (para las sugerencias).
async function cargar(id: string | undefined): Promise<Carga> {
  const todas = await pedirTodasLasFerias();
  if ('error' in todas) return { estado: 'error', mensaje: todas.error };
  if (!id) return { estado: 'listo', feria: null, todas: todas.ferias };

  const una = await pedirFeria(id);
  if ('error' in una) return { estado: 'error', mensaje: una.error };
  if (!una.feria) return { estado: 'error', mensaje: 'No encontramos esa feria. Puede que la hayan borrado.' };
  return { estado: 'listo', feria: una.feria, todas: todas.ferias };
}

export default function AdminFeria() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [carga, setCarga] = useState<Carga>({ estado: 'cargando' });

  // El estado cambia recién en el `.then` (regla set-state-in-effect)
  useEffect(() => {
    cargar(id).then(setCarga);
  }, [id]);

  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <Link href="/admin" style={styles.volver}>
        ← Volver a la lista
      </Link>
      {carga.estado === 'cargando' ? (
        <ActivityIndicator size="large" color="#3182CE" style={styles.cargando} />
      ) : carga.estado === 'error' ? (
        <View style={styles.cargando}>
          <Text style={styles.error}>{carga.mensaje}</Text>
        </View>
      ) : (
        // `key`: si se pasa de editar una feria a otra, el formulario arranca de cero
        <FormularioFeria key={id ?? 'nueva'} feria={carga.feria} todas={carga.todas} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: 16 },
  volver: { color: '#3182CE', fontSize: 15, fontWeight: '600', marginBottom: 12 },
  cargando: { marginTop: 40 },
  error: { color: '#718096', fontSize: 15, textAlign: 'center' },
});
