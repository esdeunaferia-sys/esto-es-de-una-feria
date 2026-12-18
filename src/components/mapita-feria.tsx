import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { SVG_PIN_FERIA } from '@/components/mapa-html';

// Mapita FIJO para la ficha de una feria (no se puede mover ni hacer zoom).
// No usa Leaflet: el mapa de OpenStreetMap está hecho de "baldosas" (imágenes de
// 256×256 píxeles). Calculamos en qué baldosa cae la feria, pegamos las de alrededor
// en una grilla y ponemos el pin rosa justo en el medio. Así no hace falta iframe
// ni WebView, y funciona igual en la web y en el celu.
// Al tocarlo, abre el mapa grande de la home con el globito de esta feria abierto.

const ZOOM = 16; // nivel de cuadras: se ven las calles con sus nombres
const TAM = 256; // cada baldosa mide 256×256
const COLUMNAS = 5; // 5 × 256 = 1280 px: cubre de sobra el ancho de la ficha (máx. 720)
const FILAS = 3; // 3 × 256 = 768 px: cubre de sobra el alto del mapita
const ALTO = 200;

// El pin como imagen: el mismo SVG del mapa grande, metido en una "data URL"
const PIN = `data:image/svg+xml;utf8,${encodeURIComponent(SVG_PIN_FERIA)}`;

// `style` permite que quien lo usa le cambie el tamaño (por ejemplo, en la ficha)
type Props = { slug: string; lat: number; lng: number; style?: StyleProp<ViewStyle> };

export function MapitaFeria({ slug, lat, lng, style }: Props) {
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
    <Link
      href={{ pathname: '/', params: { vista: 'mapa', feria: slug } }}
      push
      asChild
    >
      <Pressable
        // Link con asChild no acepta una lista de estilos: hay que juntarlos en uno solo
        style={StyleSheet.flatten([styles.marco, style])} accessibilityLabel="Ver la feria en el mapa">
        {/* La grilla arranca en el centro del marco y se corre hacia arriba y a la
            izquierda lo justo para que la feria quede en el centro. */}
        <View
          style={[styles.grilla, { marginLeft: -desplazamientoX, marginTop: -desplazamientoY }]}
          pointerEvents="none"
        >
          {baldosas}
        </View>

        {/* El pin: su punta de abajo queda en el centro (= donde está la feria) */}
        <Image source={{ uri: PIN }} style={styles.pin} alt="" pointerEvents="none" />

        <View style={styles.etiqueta} pointerEvents="none">
          <Text style={styles.etiquetaTexto}>🗺️ Ver en el mapa</Text>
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
    borderRadius: 12,
    overflow: 'hidden', // recorta las baldosas que sobran
    backgroundColor: '#EDF2F7',
  },
  grilla: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: COLUMNAS * TAM,
    height: FILAS * TAM,
  },
  baldosa: {
    position: 'absolute',
    width: TAM,
    height: TAM,
  },
  pin: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    width: 30,
    height: 42,
    marginLeft: -15, // la mitad del ancho
    marginTop: -42, // todo el alto: así la punta queda en el centro
  },
  etiqueta: {
    position: 'absolute',
    left: 10,
    bottom: 10,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    boxShadow: '0 1px 4px rgba(0, 0, 0, 0.2)',
  },
  etiquetaTexto: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3182CE',
  },
  atribucion: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    paddingHorizontal: 4,
    paddingVertical: 1,
    fontSize: 10,
    color: '#4A5568',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
});
