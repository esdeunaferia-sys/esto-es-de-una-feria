import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { BORDE, COLORES, FUENTES } from '@/utils/tema';

// Mapita FIJO para la ficha de una feria (no se puede mover ni hacer zoom).
// No usa Leaflet: el mapa de OpenStreetMap está hecho de "baldosas" (imágenes de
// 256×256 píxeles). Calculamos en qué baldosa cae la feria, pegamos las de alrededor
// en una grilla y ponemos el pin justo en el medio. Así no hace falta iframe
// ni WebView, y funciona igual en la web y en el celu.
// Al tocarlo, abre el mapa grande de la home con el globito de esta feria abierto.
//
// Identidad "detección": mapa en grises (los nombres de las calles se siguen leyendo),
// pin cuadrado rosa con un recuadro verde alrededor y el nombre de la feria.
// El gris es un filtro de color: anda en la web y en Android; en iPhone se ve en color.

const ZOOM = 16; // nivel de cuadras: se ven las calles con sus nombres
const TAM = 256; // cada baldosa mide 256×256
const COLUMNAS = 5; // 5 × 256 = 1280 px: cubre de sobra el ancho de la ficha
const FILAS = 3; // 3 × 256 = 768 px: cubre de sobra el alto del mapita
const ALTO = 180;
const PIN = 12; // lado del pin cuadrado
const RECUADRO = 44; // lado del recuadro verde alrededor del pin

// `style` permite que quien lo usa le cambie el tamaño
type Props = {
  slug: string;
  nombre: string;
  lat: number;
  lng: number;
  style?: StyleProp<ViewStyle>;
};

export function MapitaFeria({ slug, nombre, lat, lng, style }: Props) {
  // Posición de la feria en el "mundo" de baldosas de este zoom (cuenta estándar
  // de OpenStreetMap). La parte entera dice qué baldosa; los decimales, en qué
  // lugar de esa baldosa.
  const n = 2 ** ZOOM;
  const x = ((lng + 180) / 360) * n;
  const latRad = (lat * Math.PI) / 180;
  const y = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;

  // Primera baldosa (arriba a la izquierda) de la grilla, con la de la feria al medio
  const x0 = Math.floor(x) - Math.floor(COLUMNAS / 2);
  const y0 = Math.floor(y) - Math.floor(FILAS / 2);

  // Cuántos píxeles hay desde la esquina de la grilla hasta la feria
  const desplazamientoX = (x - x0) * TAM;
  const desplazamientoY = (y - y0) * TAM;

  const baldosas = [];
  for (let fila = 0; fila < FILAS; fila++) {
    for (let col = 0; col < COLUMNAS; col++) {
      baldosas.push(
        <Image
          key={`${col}-${fila}`}
          source={{ uri: `https://tile.openstreetmap.org/${ZOOM}/${x0 + col}/${y0 + fila}.png` }}
          style={[styles.baldosa, { left: col * TAM, top: fila * TAM }]}
          alt=""
        />,
      );
    }
  }

  return (
    // `push`: abre la home de cero (con los filtros limpios), así la feria seguro aparece
    <Link href={{ pathname: '/', params: { vista: 'mapa', feria: slug } }} push asChild>
      <Pressable
        // Link con asChild no acepta una lista de estilos: hay que juntarlos en uno solo
        style={StyleSheet.flatten([styles.marco, style])}
        accessibilityLabel="Ver la feria en el mapa"
      >
        {/* La grilla arranca en el centro del marco y se corre hacia arriba y a la
            izquierda lo justo para que la feria quede en el centro. */}
        <View
          style={[styles.grilla, { marginLeft: -desplazamientoX, marginTop: -desplazamientoY }]}
          pointerEvents="none"
        >
          {baldosas}
        </View>

        {/* El pin "detectado": recuadro verde, pin rosa al medio y el nombre arriba */}
        <View style={styles.recuadro} pointerEvents="none" />
        <View style={styles.pin} pointerEvents="none" />
        <View style={styles.contenedorNombre} pointerEvents="none">
          <Text style={styles.nombre} numberOfLines={1}>
            {nombre}
          </Text>
        </View>

        <View style={styles.verEnMapa} pointerEvents="none">
          <Text style={styles.textoVerEnMapa}>Ver en el mapa →</Text>
        </View>

        {/* OpenStreetMap pide que siempre se lo nombre */}
        <Text style={styles.atribucion} pointerEvents="none">
          © OpenStreetMap
        </Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  marco: {
    width: '100%',
    height: ALTO,
    overflow: 'hidden', // recorta las baldosas que sobran
    backgroundColor: COLORES.grisClaro,
    borderWidth: BORDE,
    borderColor: COLORES.negro,
  },
  grilla: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: COLUMNAS * TAM,
    height: FILAS * TAM,
    filter: 'grayscale(1) contrast(1.08)',
  },
  baldosa: {
    position: 'absolute',
    width: TAM,
    height: TAM,
  },
  recuadro: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: RECUADRO,
    height: RECUADRO,
    marginLeft: -RECUADRO / 2,
    marginTop: -RECUADRO / 2,
    borderWidth: BORDE,
    borderColor: COLORES.verde,
  },
  pin: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: PIN,
    height: PIN,
    marginLeft: -PIN / 2,
    marginTop: -PIN / 2,
    backgroundColor: COLORES.rosa,
    borderWidth: BORDE,
    borderColor: COLORES.negro,
  },
  // El nombre, pegado arriba del recuadro (de la esquina izquierda del recuadro
  // hasta el borde derecho del mapita, por si el nombre es largo)
  contenedorNombre: {
    position: 'absolute',
    left: '50%',
    right: 8,
    bottom: '50%',
    marginLeft: -RECUADRO / 2,
    marginBottom: RECUADRO / 2,
    alignItems: 'flex-start',
  },
  nombre: {
    backgroundColor: COLORES.negro,
    color: COLORES.verde,
    fontFamily: FUENTES.monoNegrita,
    fontSize: 11,
    lineHeight: 14,
    paddingHorizontal: 6,
    paddingVertical: 3,
    textTransform: 'uppercase',
  },
  verEnMapa: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    backgroundColor: COLORES.negro,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  textoVerEnMapa: {
    fontFamily: FUENTES.monoNegrita,
    fontSize: 12,
    color: COLORES.papel,
    textTransform: 'uppercase',
  },
  atribucion: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    paddingHorizontal: 6,
    paddingVertical: 2,
    fontFamily: FUENTES.mono,
    fontSize: 10,
    color: COLORES.gris,
    backgroundColor: COLORES.blanco,
  },
});
