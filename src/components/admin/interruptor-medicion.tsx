import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { excluirSiEsLaPrimeraVez, ponerExcluido } from '@/utils/medicion';

// Renglón de la barra del admin que dice si este navegador cuenta en Google
// Analytics y permite cambiarlo. La primera vez que se entra al admin desde un
// navegador, queda excluido solo (para que nuestras visitas no inflen el MAU).
// Solo se muestra después de confirmar que es admin, ya en el navegador.
export function InterruptorMedicion() {
  const [excluido, setExcluido] = useState(() => excluirSiEsLaPrimeraVez());

  function cambiar() {
    ponerExcluido(!excluido);
    setExcluido(!excluido);
  }

  return (
    <View style={styles.fila}>
      <Text style={styles.texto}>
        📊 Este navegador <Text style={styles.negrita}>{excluido ? 'no se cuenta' : 'se cuenta'}</Text>{' '}
        en Analytics ·{' '}
      </Text>
      <TouchableOpacity onPress={cambiar} accessibilityRole="button">
        <Text style={styles.link}>{excluido ? 'Volver a contarme' : 'No contarme'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  fila: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 10,
  },
  texto: { fontSize: 13, color: '#718096' },
  negrita: { fontWeight: 'bold', color: '#4A5568' },
  link: { fontSize: 13, color: '#3182CE', fontWeight: '600' },
});
