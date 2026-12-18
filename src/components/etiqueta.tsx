import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { COLORES, FUENTES } from '@/utils/tema';

// La pieza básica de la identidad "detección": texto en Space Mono negrita y
// MAYÚSCULAS sobre un bloque de color plano (como una etiquetadora o un resaltador).
// Se usa en los badges y, más adelante, en títulos, filtros y recuadros de las fotos.

// 'contorno' = fondo blanco con borde negro fino (para lo que no lleva color, ej. modalidad).
export type FondoEtiqueta = 'verde' | 'amarillo' | 'rosa' | 'azul' | 'negro' | 'contorno';

type Props = {
  texto: string;
  fondo: FondoEtiqueta;
  // 'chico' en la card de la home (letra 11), 'normal' en la ficha (letra 12)
  tamano?: 'chico' | 'normal';
  // Para cambiar el color automático de la letra (ej. verde sobre negro en "● Abre hoy")
  colorLetra?: string;
  // Para que no pase de un renglón (corta con "…"), ej. sobre una foto
  unRenglon?: boolean;
  style?: StyleProp<ViewStyle>;
};

// Contraste: letra blanca solo sobre azul y negro; sobre el resto, negra.
const LETRA_BLANCA: FondoEtiqueta[] = ['azul', 'negro'];

// Relleno (horizontal, vertical) de cada tamaño
const RELLENO = { chico: [7, 4], normal: [8, 5] } as const;

export function Etiqueta({ texto, fondo, tamano = 'normal', colorLetra, unRenglon = false, style }: Props) {
  const contorno = fondo === 'contorno';
  // El borde de 1px ocupa lugar: se descuenta del relleno para que todas midan igual.
  const descuento = contorno ? 1 : 0;
  const [rellenoH, rellenoV] = RELLENO[tamano];

  return (
    <View
      style={[
        {
          paddingHorizontal: rellenoH - descuento,
          paddingVertical: rellenoV - descuento,
          backgroundColor: contorno ? COLORES.blanco : COLORES[fondo],
        },
        contorno && styles.contorno,
        style,
      ]}
    >
      <Text
        numberOfLines={unRenglon ? 1 : undefined}
        style={[
          styles.texto,
          tamano === 'chico' && styles.textoChico,
          { color: colorLetra ?? (LETRA_BLANCA.includes(fondo) ? COLORES.blanco : COLORES.negro) },
        ]}
      >
        {texto}
      </Text>
    </View>
  );
}

// Sin bordes redondeados ni sombra: bloque plano.
const styles = StyleSheet.create({
  contorno: {
    borderWidth: 1,
    borderColor: COLORES.negro,
  },
  texto: {
    fontFamily: FUENTES.monoNegrita,
    fontSize: 12,
    lineHeight: 14,
    textTransform: 'uppercase',
  },
  textoChico: {
    fontSize: 11,
    lineHeight: 13,
  },
});
