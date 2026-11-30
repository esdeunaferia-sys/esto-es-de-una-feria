import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { BadgesFeria } from '@/components/badges-feria';
import type { Feria } from '@/types/feria';
import { cuandoAbre } from '@/utils/dias';

// La card de una feria en la home (grilla de la web y lista del celu).
// Cada card es un link de verdad a la ficha (en la web, un <a href="/feria/...">):
// Google puede seguirlo y se puede abrir en otra pestaña con Ctrl+clic o la ruedita.
// Solo pasamos el slug: la ficha busca el resto de los datos en Supabase.
//
// Tres tamaños (columna `tamano` en Supabase):
//   grande: foto de 320px y nombre más grande, para destacarla
//   normal: foto de 160px con todos los datos
//   chica:  foto de 90px y solo nombre, dirección y días (sin badges, precios ni chips)
// La feria `destacada` (una por mes) además lleva borde y resplandor dorados.
export function FeriaCard({ feria }: { feria: Feria }) {
  const cuando = cuandoAbre(feria);
  const grande = feria.tamano === 'grande';
  const chica = feria.tamano === 'chica';
  const estiloFoto = [
    styles.imagenPortada,
    grande && styles.imagenPortadaGrande,
    chica && styles.imagenPortadaChica,
  ];

  return (
    <Link href={{ pathname: '/feria/[slug]', params: { slug: feria.slug } }} asChild>
      {/* Adentro de un Link con asChild, Expo Router pide UN estilo y no una lista:
          por eso `StyleSheet.flatten` combina el normal y el dorado en uno solo */}
      <TouchableOpacity
        style={StyleSheet.flatten([styles.cardFeria, feria.destacada === true && styles.cardDestacada])}
      >
        {feria.foto_perfil ? (
          <Image
            source={{ uri: feria.foto_perfil }}
            style={estiloFoto}
            contentFit="cover"
            transition={200} // aparece con un fundido suave de 0,2 segundos
            alt={feria.nombre}
          />
        ) : (
          <View style={[estiloFoto, styles.imagenPlaceholder]}>
            <Text style={styles.sinImagenTexto}>Sin imagen</Text>
          </View>
        )}

        <View style={[styles.cardContenido, chica && styles.cardContenidoChica]}>
          <View style={[styles.cardHeader, chica && styles.cardHeaderChica]}>
            <Text
              style={[
                styles.nombreFeria,
                grande && styles.nombreFeriaGrande,
                chica && styles.nombreFeriaChica,
              ]}
            >
              {feria.nombre}
            </Text>
            {!chica && <BadgesFeria feria={feria} tamano="chico" style={styles.badgesCard} />}
          </View>

          <Text style={styles.infoText}>📍 {feria.direccion} ({feria.barrio})</Text>
          {cuando ? <Text style={styles.infoText}>🗓️ {cuando}</Text> : null}
          {!chica && feria.precio && feria.precio.length > 0 && (
            <Text style={styles.infoText}>🏷️ Precios: {feria.precio.join(', ')}</Text>
          )}

          {/* El Instagram y el WhatsApp no van en la card: están como botones en la ficha */}
          {!chica && feria.tipo && feria.tipo.length > 0 && (
            <View style={styles.tagsContainer}>
              {feria.tipo.map((tipo, index) => (
                <View key={`${tipo}-${index}`} style={styles.tag}><Text style={styles.tagText}>{tipo}</Text></View>
              ))}
            </View>
          )}
        </View>
      </TouchableOpacity>
    </Link>
  );
}

const styles = StyleSheet.create({
  cardFeria: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 16,
    // Sombra sutil multiplataforma (iOS, Android y web) para despegar la card del fondo
    boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06), 0 1px 2px rgba(0, 0, 0, 0.04)',
  },
  // Dorado: un aro de 2px y un resplandor, los dos hechos con sombra (boxShadow).
  // Así no cambia el tamaño de la card ni hay que tocar las esquinas de la foto.
  cardDestacada: {
    boxShadow: '0 0 0 2px #D4AF37, 0 4px 18px rgba(212, 175, 55, 0.55)',
  },
  imagenPortada: {
    width: '100%',
    height: 160,
    backgroundColor: '#EDF2F7', // gris de fondo mientras la foto carga
    // Redondeamos solo la imagen (en vez de overflow: 'hidden' en la card) para no recortar la sombra
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  imagenPortadaGrande: {
    height: 320, // el doble que la normal
  },
  imagenPortadaChica: {
    height: 90,
  },
  imagenPlaceholder: {
    backgroundColor: '#EDF2F7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardContenido: {
    padding: 16,
  },
  cardContenidoChica: {
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  cardHeaderChica: {
    marginBottom: 4,
  },
  nombreFeria: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1A202C',
    flex: 1,
    marginRight: 8,
  },
  nombreFeriaGrande: {
    fontSize: 22,
  },
  nombreFeriaChica: {
    fontSize: 15,
  },
  // Badges de la card: a la derecha del nombre
  badgesCard: {
    justifyContent: 'flex-end',
    flexShrink: 1,
  },
  infoText: {
    fontSize: 13,
    color: '#4A5568',
    marginBottom: 4,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  tag: {
    backgroundColor: '#EDF2F7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 16,
  },
  tagText: {
    fontSize: 11,
    color: '#4A5568',
    fontWeight: '600',
  },
  sinImagenTexto: {
    color: '#A0AEC0',
  },
});
