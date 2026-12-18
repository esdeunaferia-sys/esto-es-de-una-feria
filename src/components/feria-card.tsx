import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { BadgesFeria } from '@/components/badges-feria';
import { Etiqueta } from '@/components/etiqueta';
import { useFechaDeHoy } from '@/hooks/use-fecha-de-hoy';
import type { Feria } from '@/types/feria';
import { cuandoAbre, proximoDia } from '@/utils/dias';
import { BORDE, COLORES, FUENTES } from '@/utils/tema';

// La card de una feria en la home (grilla de la web y lista del celu), con la
// identidad "detección": la foto lleva un recuadro verde, como una cámara que
// "detecta" la feria, con el barrio arriba y cuándo abre abajo.
//
// Cada card es un link de verdad a la ficha (en la web, un <a href="/feria/...">):
// Google puede seguirlo y se puede abrir en otra pestaña con Ctrl+clic o la ruedita.
// Solo pasamos el slug: la ficha busca el resto de los datos en Supabase.
//
// Tres tamaños (columna `tamano` en Supabase):
//   grande: foto de 320px y nombre más grande, para destacarla
//   normal: foto de 160px con todos los datos
//   chica:  foto de 90px y solo nombre, dirección y días (sin badges, precios ni estilos)
// La feria `destacada` (una por mes) va en negro, con recuadro amarillo y la barra
// "● Feria del mes" arriba.

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

export function FeriaCard({ feria }: { feria: Feria }) {
  const fecha = useFechaDeHoy(); // null mientras se arma el sitio: ver el hook
  const cuando = cuandoAbre(feria);
  const grande = feria.tamano === 'grande';
  const chica = feria.tamano === 'chica';
  const destacada = feria.destacada === true;

  // Colores que cambian en la destacada (card negra)
  const marco = destacada ? COLORES.amarillo : COLORES.verde;
  const letra = destacada ? COLORES.papel : COLORES.negro;
  const letraSecundaria = destacada ? COLORES.grisSobreNegro : COLORES.gris;

  const estado = !chica && fecha ? proximoDia(feria.dias_semana, fecha) : '';
  const [anio, mes] = fecha ? fecha.split('-').map(Number) : [];
  // Sin dirección cargada, al menos el barrio
  const donde = feria.direccion?.trim() || feria.barrio;

  return (
    <Link href={{ pathname: '/feria/[slug]', params: { slug: feria.slug } }} asChild>
      {/* Adentro de un Link con asChild, Expo Router pide UN estilo y no una lista:
          por eso `StyleSheet.flatten` combina el normal y el de la destacada en uno solo */}
      <TouchableOpacity
        style={StyleSheet.flatten([styles.card, destacada && styles.cardDestacada])}
      >
        {destacada && (
          <View style={styles.barraDelMes}>
            <Text style={styles.textoBarraDelMes}>● Feria del mes</Text>
            {fecha ? (
              <Text style={styles.textoBarraDelMes}>
                {MESES[mes - 1]} {anio}
              </Text>
            ) : null}
          </View>
        )}

        <View style={[styles.foto, grande && styles.fotoGrande, chica && styles.fotoChica]}>
          {feria.foto_perfil ? (
            <Image
              source={{ uri: feria.foto_perfil }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              transition={200} // aparece con un fundido suave de 0,2 segundos
              alt={feria.nombre}
            />
          ) : (
            <View style={styles.sinImagen}>
              <Text style={styles.textoSinImagen}>Sin imagen</Text>
            </View>
          )}

          {/* El recuadro de "detección" y sus etiquetas, encima de la foto */}
          <View style={[styles.recuadro, { borderColor: marco }]} pointerEvents="none" />
          {feria.barrio ? (
            <Etiqueta
              texto={feria.barrio}
              fondo={destacada ? 'amarillo' : 'verde'}
              tamano="chico"
              style={styles.etiquetaBarrio}
            />
          ) : null}
          {estado ? (
            <Etiqueta
              texto={estado}
              fondo="negro"
              colorLetra={marco}
              tamano="chico"
              style={styles.etiquetaEstado}
            />
          ) : null}
        </View>

        <View style={[styles.contenido, chica && styles.contenidoChica]}>
          <Text
            style={[
              styles.nombre,
              grande && styles.nombreGrande,
              chica && styles.nombreChico,
              { color: letra },
            ]}
          >
            {feria.nombre}
          </Text>

          <View style={styles.datos}>
            <Dato titulo="Dónde" valor={donde} color={letra} colorTitulo={letraSecundaria} />
            {cuando ? (
              <Dato titulo="Cuándo" valor={cuando} color={letra} colorTitulo={letraSecundaria} />
            ) : null}
            {!chica && feria.precio && feria.precio.length > 0 ? (
              <Dato
                titulo="Precio"
                valor={feria.precio.join(' ')}
                color={letra}
                colorTitulo={letraSecundaria}
              />
            ) : null}
          </View>

          {!chica && <BadgesFeria feria={feria} tamano="chico" />}

          {/* Los estilos como "#ROPA_POR_KILO". El Instagram y el WhatsApp no van en
              la card: están como botones en la ficha */}
          {!chica && feria.tipo && feria.tipo.length > 0 && (
            <View style={styles.estilos}>
              {feria.tipo.map((tipo, index) => (
                <Text key={`${tipo}-${index}`} style={[styles.estilo, { color: letraSecundaria }]}>
                  #{tipo.trim().replace(/\s+/g, '_')}
                </Text>
              ))}
            </View>
          )}
        </View>
      </TouchableOpacity>
    </Link>
  );
}

// Un renglón de datos: "DÓNDE   Estados Unidos 657"
function Dato({
  titulo,
  valor,
  color,
  colorTitulo,
}: {
  titulo: string;
  valor: string;
  color: string;
  colorTitulo: string;
}) {
  return (
    <View style={styles.dato}>
      <Text style={[styles.datoTitulo, { color: colorTitulo }]}>{titulo}</Text>
      <Text style={[styles.datoValor, { color }]}>{valor}</Text>
    </View>
  );
}

// Margen entre el borde de la foto y el recuadro verde
const MARGEN_RECUADRO = 12;

// Sin bordes redondeados ni sombras: borde negro de 2px y colores planos.
const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORES.blanco,
    borderWidth: BORDE,
    borderColor: COLORES.negro,
    marginBottom: 16,
  },
  cardDestacada: {
    backgroundColor: COLORES.negro,
  },
  barraDelMes: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: COLORES.amarillo,
    borderBottomWidth: BORDE,
    borderBottomColor: COLORES.negro,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  textoBarraDelMes: {
    fontFamily: FUENTES.monoNegrita,
    fontSize: 12,
    color: COLORES.negro,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  foto: {
    height: 160,
    backgroundColor: COLORES.grisClaro, // de fondo mientras la foto carga
    overflow: 'hidden',
  },
  fotoGrande: {
    height: 320, // el doble que la normal
  },
  fotoChica: {
    height: 90,
  },
  sinImagen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textoSinImagen: {
    fontFamily: FUENTES.mono,
    fontSize: 12,
    color: COLORES.gris,
    textTransform: 'uppercase',
  },
  recuadro: {
    position: 'absolute',
    top: MARGEN_RECUADRO,
    left: MARGEN_RECUADRO,
    right: MARGEN_RECUADRO,
    bottom: MARGEN_RECUADRO,
    borderWidth: BORDE,
  },
  // El barrio, pegado a la esquina de arriba del recuadro
  etiquetaBarrio: {
    position: 'absolute',
    top: MARGEN_RECUADRO,
    left: MARGEN_RECUADRO,
    maxWidth: '75%',
  },
  // Cuándo abre, en la esquina de abajo
  etiquetaEstado: {
    position: 'absolute',
    right: MARGEN_RECUADRO,
    bottom: MARGEN_RECUADRO,
  },
  contenido: {
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 16,
    gap: 10,
  },
  contenidoChica: {
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 6,
  },
  nombre: {
    fontFamily: FUENTES.textoNegrita,
    fontSize: 21,
    lineHeight: 23,
    letterSpacing: -0.4,
    textTransform: 'uppercase',
  },
  nombreGrande: {
    fontSize: 28,
    lineHeight: 30,
  },
  nombreChico: {
    fontSize: 16,
    lineHeight: 18,
  },
  datos: {
    gap: 4,
  },
  dato: {
    flexDirection: 'row',
    gap: 8,
  },
  datoTitulo: {
    fontFamily: FUENTES.mono,
    fontSize: 12,
    lineHeight: 16,
    width: 52,
    textTransform: 'uppercase',
  },
  datoValor: {
    fontFamily: FUENTES.mono,
    fontSize: 12,
    lineHeight: 16,
    flex: 1,
  },
  estilos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 10,
    rowGap: 4,
  },
  estilo: {
    fontFamily: FUENTES.mono,
    fontSize: 11,
    lineHeight: 15,
    textTransform: 'uppercase',
  },
});
