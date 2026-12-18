import { Link } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Etiqueta } from '@/components/etiqueta';
import { BORDE, COLORES, FUENTES } from '@/utils/tema';

// Página para cualquier dirección que no existe (ej: /ferias-viejas).
// Al armar el sitio, scripts/despues-del-build.js la copia como 404.html,
// que es la que Vercel muestra (con código 404) cuando no encuentra una página.
// Con la identidad "detección": un recuadro verde vacío, porque la cámara no encontró nada.
export default function NoEncontrada() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.barraNegra}>
        <Text style={styles.textoBarra}>● Guía de ferias americanas</Text>
      </View>

      <View style={styles.centrado}>
        {/* El recuadro de "detección", vacío */}
        <View style={styles.recuadro}>
          <Etiqueta texto="Sin señal" fondo="verde" tamano="chico" style={styles.etiquetaArriba} />
          <Text style={styles.numero}>404</Text>
          <Etiqueta
            texto="0 ferias detectadas"
            fondo="negro"
            colorLetra={COLORES.verde}
            tamano="chico"
            style={styles.etiquetaAbajo}
          />
        </View>

        <Text style={styles.titulo} role="heading" aria-level={1}>
          No encontramos esta página
        </Text>
        <Text style={styles.texto}>
          Puede que el link esté mal escrito o que la página ya no exista.
        </Text>
        <Link href="/" asChild>
          <TouchableOpacity style={styles.boton}>
            <Text style={styles.textoBoton}>Ver todas las ferias →</Text>
          </TouchableOpacity>
        </Link>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORES.papel,
  },
  barraNegra: {
    backgroundColor: COLORES.negro,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  textoBarra: {
    fontFamily: FUENTES.mono,
    fontSize: 12,
    color: COLORES.blanco,
    textTransform: 'uppercase',
  },
  centrado: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  recuadro: {
    width: 240,
    height: 160,
    borderWidth: 3,
    borderColor: COLORES.verde,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24, // lugar para la etiqueta que sobresale arriba
    marginBottom: 40, // y para la de abajo
  },
  // Las etiquetas "cuelgan" del recuadro, como en las fotos de las cards
  etiquetaArriba: {
    position: 'absolute',
    left: -3,
    bottom: '100%',
  },
  etiquetaAbajo: {
    position: 'absolute',
    right: -3,
    top: '100%',
  },
  numero: {
    fontFamily: FUENTES.textoNegrita,
    fontSize: 72,
    color: COLORES.negro,
  },
  titulo: {
    fontFamily: FUENTES.textoNegrita,
    fontSize: 24,
    color: COLORES.negro,
    textTransform: 'uppercase',
    marginBottom: 8,
    textAlign: 'center',
  },
  texto: {
    fontFamily: FUENTES.texto,
    fontSize: 15,
    color: COLORES.gris,
    marginBottom: 20,
    textAlign: 'center',
  },
  boton: {
    backgroundColor: COLORES.verde,
    borderWidth: BORDE,
    borderColor: COLORES.negro,
    paddingHorizontal: 20,
    minHeight: 48,
    justifyContent: 'center',
  },
  textoBoton: {
    fontFamily: FUENTES.monoNegrita,
    fontSize: 13,
    color: COLORES.negro,
    textTransform: 'uppercase',
  },
});
