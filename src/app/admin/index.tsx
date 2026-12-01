import { ScrollView, StyleSheet } from 'react-native';

import { ListaAdmin } from '@/components/admin/lista-admin';

// /admin: la lista de ferias. El login y la barra de arriba están en admin/_layout.tsx.
export default function AdminLista() {
  return (
    <ScrollView contentContainerStyle={styles.contenido}>
      <ListaAdmin />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  contenido: { width: '100%', maxWidth: 720, alignSelf: 'center', padding: 16 },
});
