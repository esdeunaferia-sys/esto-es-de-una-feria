import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Etiqueta, type FondoEtiqueta } from '@/components/etiqueta';
import { modalidadDe, type Feria } from '@/types/feria';

// Los badges de una feria, en el mismo orden en la card de la home y en la ficha:
// Compra ropa (azul) → Acepta donaciones (rosa) → Acepta cambios (amarillo) → modalidad (contorno).
// Los sí/no solo aparecen cuando son `true` (nunca se muestra "No compra", etc.).
// Para sumar un badge nuevo, se agrega una línea en `badgesDe()`.

type Props = {
  feria: Feria;
  // 'chico' en la card de la home (letra 11), 'normal' en la ficha (letra 12)
  tamano?: 'chico' | 'normal';
  // Para que cada pantalla lo acomode (márgenes, alineación)
  style?: StyleProp<ViewStyle>;
};

function badgesDe(feria: Feria): { texto: string; fondo: FondoEtiqueta }[] {
  const badges: { texto: string; fondo: FondoEtiqueta }[] = [];
  if (feria.compra_ropa === true) badges.push({ texto: 'Compra ropa', fondo: 'azul' });
  if (feria.acepta_donaciones === true) badges.push({ texto: 'Acepta donaciones', fondo: 'rosa' });
  if (feria.acepta_cambios === true) badges.push({ texto: 'Acepta cambios', fondo: 'amarillo' });
  const modalidad = modalidadDe(feria);
  if (modalidad) badges.push({ texto: modalidad, fondo: 'contorno' });
  return badges;
}

export function BadgesFeria({ feria, tamano = 'normal', style }: Props) {
  const badges = badgesDe(feria);
  if (badges.length === 0) return null;

  return (
    <View style={[styles.contenedor, style]}>
      {badges.map(({ texto, fondo }) => (
        <Etiqueta key={texto} texto={texto} fondo={fondo} tamano={tamano} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  // Si no entran en una línea, pasan a la siguiente
  contenedor: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
});
