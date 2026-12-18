import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { FeriaCard } from '@/components/feria-card';
import type { Feria } from '@/types/feria';

// Grilla tipo Pinterest de la web, que se lee de izquierda a derecha.
//
// La cantidad de columnas depende del ancho de la pantalla. Las ferias se reparten en
// orden: cada una va a la columna que en ese momento está más corta (si empatan, la de
// más a la izquierda). Así la 1ª queda arriba a la izquierda, la 2ª a su derecha, etc.,
// y las columnas quedan parejas aunque haya cards de distintos tamaños.
//
// (Antes se usaban columnas de CSS, que llenan cada columna de arriba a abajo como un
// diario: la 2ª feria quedaba DEBAJO de la 1ª.)

// Columnas según el ancho de la pantalla
function columnasPara(ancho: number): number {
  if (ancho >= 1280) return 4;
  if (ancho >= 900) return 3;
  if (ancho >= 560) return 2;
  return 1;
}

// Alto aproximado de cada tamaño de card (foto + textos), solo para repartir parejo.
// No hace falta que sea exacto.
// (Actualizado el 2026-12-18 para la card nueva, que tiene más renglones de datos.)
const ALTO_ESTIMADO = { chica: 190, normal: 360, grande: 540 };

export function GrillaFerias({ ferias }: { ferias: Feria[] }) {
  const { width } = useWindowDimensions();
  const cantidad = columnasPara(width);

  const columnas: Feria[][] = Array.from({ length: cantidad }, () => []);
  const altos: number[] = Array(cantidad).fill(0);
  for (const feria of ferias) {
    const masCorta = altos.indexOf(Math.min(...altos));
    columnas[masCorta].push(feria);
    altos[masCorta] += ALTO_ESTIMADO[feria.tamano ?? 'normal'];
  }

  return (
    <View style={styles.fila}>
      {columnas.map((lista, i) => (
        <View key={i} style={styles.columna}>
          {lista.map((f) => (
            <FeriaCard key={f.id} feria={f} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
  },
  // Todas las columnas del mismo ancho
  columna: {
    flex: 1,
    minWidth: 0,
  },
});
