import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Etiqueta } from '@/components/etiqueta';
import { BORDE, COLORES, FUENTES } from '@/utils/tema';

// Una opción del filtro: `valor` es lo que se compara con los datos
// (ej: 'miercoles') y `etiqueta` es lo que ve la gente (ej: 'Miércoles').
export type OpcionFiltro = { valor: string; etiqueta: string };

type Props = {
  // "01", "02"… (el orden del grupo en el panel)
  numero: string;
  titulo: string;
  opciones: OpcionFiltro[];
  // Valores marcados. Si está vacío, el filtro no filtra nada.
  seleccionados: string[];
  onCambiar: (nuevos: string[]) => void;
  // Si hay muchas opciones (barrios, estilos), cuántas mostrar antes de "+ Ver N más".
  // Sin límite se muestran todas.
  limite?: number;
};

// Un grupo de chips del panel de filtros, con número y título, donde se pueden
// marcar varios a la vez. Tocar un chip lo prende (verde, con "■"); tocarlo de
// nuevo lo apaga.
export function FiltroChips({ numero, titulo, opciones, seleccionados, onCambiar, limite }: Props) {
  const [verTodas, setVerTodas] = useState(false);
  if (opciones.length === 0) return null;

  const alternar = (valor: string) => {
    onCambiar(
      seleccionados.includes(valor)
        ? seleccionados.filter((v) => v !== valor)
        : [...seleccionados, valor],
    );
  };

  // Con límite: las primeras N y, además, las marcadas que hayan quedado afuera
  // (una opción marcada siempre tiene que verse, para poder desmarcarla).
  const recortar = limite !== undefined && !verTodas && opciones.length > limite;
  const visibles = recortar
    ? opciones.filter((o, i) => i < limite || seleccionados.includes(o.valor))
    : opciones;
  const escondidas = opciones.length - visibles.length;
  const mostrarVerMenos = limite !== undefined && verTodas && opciones.length > limite;

  return (
    <View style={styles.grupo}>
      <View style={styles.cabecera}>
        <Etiqueta texto={numero} fondo="negro" tamano="chico" />
        <Text style={styles.titulo}>{titulo}</Text>
        {seleccionados.length > 0 && (
          <Text style={styles.marcados}>
            {seleccionados.length} {seleccionados.length === 1 ? 'marcado' : 'marcados'}
          </Text>
        )}
      </View>

      {/* flexWrap: los chips que no entran bajan de renglón */}
      <View style={styles.chips}>
        {visibles.map(({ valor, etiqueta }) => {
          const marcado = seleccionados.includes(valor);
          return (
            <TouchableOpacity
              key={valor}
              style={[styles.chip, marcado && styles.chipMarcado]}
              onPress={() => alternar(valor)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: marcado }}
            >
              <Text style={[styles.textoChip, marcado && styles.textoChipMarcado]}>
                {marcado ? `■ ${etiqueta}` : etiqueta}
              </Text>
            </TouchableOpacity>
          );
        })}

        {escondidas > 0 && (
          <TouchableOpacity style={styles.verMas} onPress={() => setVerTodas(true)} accessibilityRole="button">
            <Text style={styles.textoVerMas}>+ Ver {escondidas} más</Text>
          </TouchableOpacity>
        )}
        {mostrarVerMenos && (
          <TouchableOpacity style={styles.verMas} onPress={() => setVerTodas(false)} accessibilityRole="button">
            <Text style={styles.textoVerMas}>− Ver menos</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: {
    paddingVertical: 14,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORES.grisClaro,
  },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  titulo: {
    fontFamily: FUENTES.monoNegrita,
    fontSize: 12,
    color: COLORES.negro,
    textTransform: 'uppercase',
  },
  marcados: {
    marginLeft: 'auto',
    fontFamily: FUENTES.mono,
    fontSize: 11,
    color: COLORES.gris,
    textTransform: 'uppercase',
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 10,
    backgroundColor: COLORES.blanco,
    borderWidth: BORDE,
    borderColor: COLORES.negro,
  },
  chipMarcado: {
    backgroundColor: COLORES.verde,
  },
  textoChip: {
    fontFamily: FUENTES.mono,
    fontSize: 12,
    color: COLORES.negro,
    textTransform: 'uppercase',
  },
  textoChipMarcado: {
    fontFamily: FUENTES.monoNegrita,
  },
  verMas: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  textoVerMas: {
    fontFamily: FUENTES.monoNegrita,
    fontSize: 12,
    color: COLORES.negro,
    textTransform: 'uppercase',
    textDecorationLine: 'underline',
  },
});
