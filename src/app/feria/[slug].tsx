import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { supabase } from '@/supabase';
import { BadgesFeria } from '@/components/badges-feria';
import { Etiqueta } from '@/components/etiqueta';
import { MapitaFeria } from '@/components/mapita-feria';
import type { Feria } from '@/types/feria';
import { formatearDias } from '@/utils/dias';
import { BORDE, COLORES, FUENTES } from '@/utils/tema';

// Se ejecuta UNA vez, cuando Vercel arma el sitio (no en el navegador).
// Le pide a Supabase la lista de ferias activas y Expo genera un HTML
// por cada una: /feria/camom, /feria/feria-capri, etc.
export async function generateStaticParams(): Promise<{ slug: string }[]> {
  const { data, error } = await supabase
    .from('ferias')
    .select('slug')
    .eq('activa', true);

  // Si Supabase falla, preferimos que el build falle (y quede online la
  // versión anterior) antes que publicar un sitio sin páginas de ferias.
  if (error) throw error;

  return (data ?? []).map((fila) => ({ slug: fila.slug }));
}

type Estado = 'cargando' | 'lista' | 'no-encontrada' | 'error';

// Desde este ancho, foto a la izquierda y datos a la derecha; si no, uno abajo del otro.
// (Acá se puede decidir con el ancho de la pantalla porque los datos de la feria
// llegan recién en el navegador: el HTML armado solo trae el "cargando".)
const ANCHO_DOS_COLUMNAS = 900;

// La ficha de una feria con la identidad "detección": barra negra con "Volver",
// foto con recuadros que "detectan" el nombre, los días y la dirección, ficha
// técnica en tabla, mapita y botones de contacto.
export default function FeriaScreen() {
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();

  const [feria, setFeria] = useState<Feria | null>(null);
  const [estado, setEstado] = useState<Estado>('cargando');
  const [fotoElegida, setFotoElegida] = useState<string | null>(null);

  const { width } = useWindowDimensions();
  const dosColumnas = width >= ANCHO_DOS_COLUMNAS;

  // Buscar la feria en Supabase según el slug de la URL
  useEffect(() => {
    let cancelado = false; // por si el usuario se va antes de que llegue la respuesta

    supabase
      .from('ferias')
      .select('*')
      .eq('slug', slug)
      .eq('activa', true)
      .maybeSingle() // devuelve null (en vez de error) si no hay ninguna
      .then(({ data, error }) => {
        if (cancelado) return;
        if (error) {
          console.error('Error al cargar la feria:', error.message);
          setEstado('error');
        } else if (!data) {
          setEstado('no-encontrada');
        } else {
          setFeria(data as Feria);
          setEstado('lista');
        }
      });

    return () => {
      cancelado = true;
    };
  }, [slug]);

  // Si la persona llegó por un link compartido no hay pantalla anterior
  // a la cual "volver", así que la mandamos a la home.
  const volver = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  // La barra ocupa todo el ancho, pero lo de adentro usa el mismo ancho máximo
  // y margen que el contenido: así "Volver" arranca alineado con la foto.
  const barra = (
    <View style={[styles.barraNegra, dosColumnas && styles.barraNegraAncha]}>
      <View style={styles.barraAdentro}>
        <TouchableOpacity onPress={volver} accessibilityRole="link" style={styles.botonVolver}>
          <Text style={[styles.textoBarra, styles.textoVolver]}>← Volver a las ferias</Text>
        </TouchableOpacity>
        {feria?.barrio ? <Text style={styles.textoBarra}>● {feria.barrio}</Text> : null}
      </View>
    </View>
  );

  if (estado === 'cargando') {
    return (
      <SafeAreaView style={styles.container}>
        {barra}
        <View style={styles.centrado}>
          <ActivityIndicator size="large" color={COLORES.negro} />
          <Text style={styles.textoCargando}>Buscando la feria…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (estado !== 'lista' || !feria) {
    return (
      <SafeAreaView style={styles.container}>
        {barra}
        <View style={styles.centrado}>
          <Text style={styles.mensajeTitulo}>
            {estado === 'error' ? 'No pudimos cargar la feria' : 'No encontramos esta feria'}
          </Text>
          <Text style={styles.mensajeTexto}>
            {estado === 'error'
              ? 'Revisá tu conexión e intentá de nuevo.'
              : 'Puede que el link esté mal escrito o que la feria ya no esté publicada.'}
          </Text>
          <TouchableOpacity style={styles.botonInicio} onPress={() => router.replace('/')}>
            <Text style={styles.textoBotonInicio}>Ver todas las ferias</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Portada + galería en una sola lista (sin repetidas), para poder volver a la portada
  const todasLasFotos = [
    ...new Set([feria.foto_perfil, ...(feria.fotos ?? [])].filter((f): f is string => !!f)),
  ];
  const fotoActiva = fotoElegida ?? todasLasFotos[0] ?? null;
  const numeroFoto = fotoActiva ? todasLasFotos.indexOf(fotoActiva) + 1 : 0;

  const dias = formatearDias(feria.dias_semana);
  // Precio: cuántos "$" tiene (si hay varios cargados, el más alto). Se muestran los 5
  // signos, con los de la feria en negrita y el resto apagados.
  const signosPrecio = Math.max(0, ...(feria.precio ?? []).map((p) => p.trim().length));
  const estilos = (feria.tipo ?? []).map((t) => `#${t.trim().replace(/\s+/g, '_')}`).join(' ');
  const direccionCompleta = [feria.direccion?.trim(), feria.barrio?.trim()]
    .filter(Boolean)
    .join(', ');

  const abrirInstagram = () => {
    if (feria.instagram) {
      const usuario = feria.instagram.replace('@', '').trim();
      Linking.openURL(`https://instagram.com/${usuario}`);
    }
  };

  const abrirWhatsApp = () => {
    if (feria.whatsapp) {
      const numero = feria.whatsapp.replace(/[^0-9]/g, '');
      Linking.openURL(`https://wa.me/${numero}`);
    }
  };

  const columnaFoto = (
    <View style={[styles.columnaFoto, dosColumnas && styles.columnaFotoAncha]}>
      {/* Foto principal 4:3 con los recuadros de "detección" encima */}
      <View style={styles.fotoPrincipal}>
        {fotoActiva ? (
          <Image
            source={{ uri: fotoActiva }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={200} // fundido suave al cargar o al elegir otra miniatura
            loading="eager" // es lo primero que se ve: que cargue ya, sin esperar
            alt={feria.nombre}
          />
        ) : (
          <View style={styles.sinImagen}>
            <Text style={styles.textoSinImagen}>Sin imágenes</Text>
          </View>
        )}

        {/* Recuadro verde con el nombre (la etiqueta va pegada arriba del recuadro) */}
        <View style={[styles.recuadro, styles.recuadroNombre]} pointerEvents="none" />
        <Etiqueta texto={feria.nombre} fondo="verde" unRenglon style={styles.etiquetaNombre} />

        {/* Recuadro amarillo con los días, solo si tiene días fijos */}
        {dias ? (
          <>
            <View style={[styles.recuadro, styles.recuadroDias]} pointerEvents="none" />
            <Etiqueta texto={dias} fondo="amarillo" unRenglon style={styles.etiquetaDias} />
          </>
        ) : null}

        {direccionCompleta ? (
          <Etiqueta texto={direccionCompleta} fondo="rosa" style={styles.etiquetaDireccion} />
        ) : null}

        {todasLasFotos.length > 1 ? (
          <Etiqueta
            texto={`Foto ${numeroFoto}/${todasLasFotos.length}`}
            fondo="negro"
            colorLetra={COLORES.verde}
            tamano="chico"
            style={styles.etiquetaNumeroFoto}
          />
        ) : null}
      </View>

      {/* Miniaturas si hay más de una foto */}
      {todasLasFotos.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.miniaturas}
        >
          {todasLasFotos.map((url, i) => (
            <TouchableOpacity
              key={url}
              onPress={() => setFotoElegida(url)}
              accessibilityLabel={`Ver foto ${i + 1}`}
            >
              <Image
                source={{ uri: url }}
                style={[styles.miniatura, fotoActiva === url && styles.miniaturaActiva]}
                contentFit="cover"
                alt=""
              />
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </View>
  );

  const columnaDatos = (
    <View style={[styles.columnaDatos, dosColumnas && styles.columnaDatosAncha]}>
      <Text role="heading" aria-level={1} style={[styles.titulo, dosColumnas && styles.tituloGrande]}>
        {feria.nombre}
      </Text>

      <BadgesFeria feria={feria} />

      {/* Ficha técnica: una fila por dato, solo los que haya */}
      <View style={styles.ficha}>
        <Text style={styles.cabeceraFicha}>Ficha técnica</Text>
        {feria.barrio ? <Fila titulo="Barrio">{feria.barrio}</Fila> : null}
        {feria.direccion?.trim() ? <Fila titulo="Dirección">{feria.direccion.trim()}</Fila> : null}
        {dias || feria.observaciones_dias ? (
          <Fila titulo="Días">
            {dias}
            {dias && feria.observaciones_dias ? '\n' : ''}
            {feria.observaciones_dias ? (
              <Text style={styles.valorSecundario}>{feria.observaciones_dias}</Text>
            ) : null}
          </Fila>
        ) : null}
        {feria.horario?.trim() ? <Fila titulo="Horario">{feria.horario.trim()}</Fila> : null}
        {signosPrecio > 0 ? (
          <Fila titulo="Precio">
            <Text style={styles.precioMarcado}>{'$'.repeat(signosPrecio)}</Text>
            <Text style={styles.precioApagado}>{'$'.repeat(Math.max(0, 5 - signosPrecio))}</Text>
          </Fila>
        ) : null}
        {estilos ? <Fila titulo="Estilo">{estilos}</Fila> : null}
        {/* Observaciones: texto libre, en letra de lectura (no mono) */}
        {feria.observaciones?.trim() ? (
          <Fila titulo="Nota" textoLargo>
            {feria.observaciones.trim()}
          </Fila>
        ) : null}
      </View>

      {/* Mapita fijo con el pin: al tocarlo abre el mapa grande con esta feria */}
      {feria.lat !== null && feria.lng !== null ? (
        <MapitaFeria slug={feria.slug} nombre={feria.nombre} lat={feria.lat} lng={feria.lng} />
      ) : null}

      {/* Botones de contacto, uno al lado del otro */}
      {feria.instagram || feria.whatsapp ? (
        <View style={styles.contacto}>
          {feria.instagram ? (
            <TouchableOpacity
              style={[styles.botonContacto, styles.botonInstagram]}
              onPress={abrirInstagram}
              accessibilityRole="link"
            >
              <Text style={styles.textoBotonContacto}>Instagram ↗</Text>
            </TouchableOpacity>
          ) : null}

          {feria.whatsapp ? (
            <TouchableOpacity
              style={[styles.botonContacto, styles.botonWhatsapp]}
              onPress={abrirWhatsApp}
              accessibilityRole="link"
            >
              <Text style={styles.textoBotonContacto}>WhatsApp ↗</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {barra}
      <ScrollView contentContainerStyle={[styles.scrollContent, dosColumnas && styles.scrollAncho]}>
        <View style={[styles.contenido, dosColumnas && styles.contenidoDosColumnas]}>
          {columnaFoto}
          {columnaDatos}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// Una fila de la ficha técnica: "DIRECCIÓN   Olazabal 5432"
function Fila({
  titulo,
  children,
  textoLargo = false,
}: {
  titulo: string;
  children: ReactNode;
  textoLargo?: boolean;
}) {
  return (
    <View style={styles.fila}>
      <Text style={styles.tituloFila}>{titulo}</Text>
      <Text style={[styles.valorFila, textoLargo && styles.valorTextoLargo]}>{children}</Text>
    </View>
  );
}

// Medidas de los recuadros sobre la foto, en % para que acompañen cualquier tamaño
const NOMBRE = { left: '6%', top: '10%', width: '52%', height: '68%' } as const;
const DIAS = { left: '50%', top: '42%', width: '44%', height: '48%' } as const;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORES.papel,
  },

  // Barra negra de arriba
  barraNegra: {
    backgroundColor: COLORES.negro,
    paddingHorizontal: 16,
  },
  barraNegraAncha: {
    paddingHorizontal: 32, // igual que el contenido en la compu
  },
  barraAdentro: {
    width: '100%',
    maxWidth: 1180, // igual que el contenido
    alignSelf: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    columnGap: 24,
  },
  botonVolver: {
    minHeight: 44,
    justifyContent: 'center',
  },
  textoBarra: {
    fontFamily: FUENTES.mono,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.5,
    color: COLORES.verde,
    textTransform: 'uppercase',
  },
  textoVolver: {
    color: COLORES.papel,
  },

  // Cargando y errores
  centrado: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  textoCargando: {
    marginTop: 12,
    fontFamily: FUENTES.mono,
    fontSize: 13,
    color: COLORES.gris,
    textTransform: 'uppercase',
  },
  mensajeTitulo: {
    fontFamily: FUENTES.textoNegrita,
    fontSize: 24,
    color: COLORES.negro,
    textTransform: 'uppercase',
    marginBottom: 8,
    textAlign: 'center',
  },
  mensajeTexto: {
    fontFamily: FUENTES.texto,
    fontSize: 15,
    color: COLORES.gris,
    marginBottom: 20,
    textAlign: 'center',
  },
  botonInicio: {
    backgroundColor: COLORES.blanco,
    borderWidth: BORDE,
    borderColor: COLORES.negro,
    paddingHorizontal: 20,
    minHeight: 48,
    justifyContent: 'center',
  },
  textoBotonInicio: {
    fontFamily: FUENTES.monoNegrita,
    fontSize: 13,
    color: COLORES.negro,
    textTransform: 'uppercase',
  },

  // Armado general: en el celu una columna; en la compu, dos
  scrollContent: {
    padding: 16,
    paddingBottom: 48,
  },
  scrollAncho: {
    paddingHorizontal: 32,
    paddingTop: 36,
  },
  contenido: {
    width: '100%',
    maxWidth: 1180,
    alignSelf: 'center',
    gap: 24,
  },
  contenidoDosColumnas: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 32,
  },
  columnaFoto: {
    gap: 10,
  },
  columnaDatos: {
    gap: 18,
  },
  // Con dos columnas se reparten el ancho: la foto un poco más que los datos.
  // (Solo ahí: en el celu, uno abajo del otro, `flex` las estiraría a lo alto.)
  columnaFotoAncha: {
    flex: 1.2,
  },
  columnaDatosAncha: {
    flex: 1,
  },

  // Foto principal
  fotoPrincipal: {
    width: '100%',
    aspectRatio: 4 / 3,
    backgroundColor: COLORES.grisClaro,
    borderWidth: BORDE,
    borderColor: COLORES.negro,
    overflow: 'hidden',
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
    borderWidth: BORDE,
  },
  recuadroNombre: {
    ...NOMBRE,
    borderColor: COLORES.verde,
  },
  recuadroDias: {
    ...DIAS,
    borderColor: COLORES.amarillo,
  },
  // Las etiquetas de los recuadros van pegadas arriba de cada uno: su borde de abajo
  // queda donde empieza el recuadro (bottom = 100% − top)
  etiquetaNombre: {
    position: 'absolute',
    left: NOMBRE.left,
    bottom: '90%',
    maxWidth: NOMBRE.width, // nunca más ancha que su recuadro
  },
  etiquetaDias: {
    position: 'absolute',
    left: DIAS.left,
    bottom: '58%',
    maxWidth: DIAS.width, // nunca más ancha que su recuadro
  },
  etiquetaDireccion: {
    position: 'absolute',
    left: 14,
    bottom: 14,
    maxWidth: '44%',
  },
  etiquetaNumeroFoto: {
    position: 'absolute',
    right: 14,
    top: 14,
  },
  miniaturas: {
    gap: 10,
  },
  miniatura: {
    width: 88,
    height: 66,
    borderWidth: BORDE,
    borderColor: COLORES.negro,
    backgroundColor: COLORES.grisClaro,
    opacity: 0.6,
  },
  miniaturaActiva: {
    borderWidth: 3,
    borderColor: COLORES.verde,
    opacity: 1,
  },

  // Datos
  titulo: {
    fontFamily: FUENTES.textoNegrita,
    fontSize: 34,
    lineHeight: 34,
    letterSpacing: -1,
    color: COLORES.negro,
    textTransform: 'uppercase',
  },
  tituloGrande: {
    fontSize: 52,
    lineHeight: 50,
  },
  ficha: {
    backgroundColor: COLORES.blanco,
    borderWidth: BORDE,
    borderColor: COLORES.negro,
  },
  cabeceraFicha: {
    backgroundColor: COLORES.negro,
    color: COLORES.papel,
    fontFamily: FUENTES.monoNegrita,
    fontSize: 11,
    letterSpacing: 1,
    textTransform: 'uppercase',
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  fila: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: COLORES.grisClaro,
  },
  tituloFila: {
    width: 104,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: FUENTES.mono,
    fontSize: 12,
    lineHeight: 18,
    color: COLORES.gris,
    textTransform: 'uppercase',
  },
  valorFila: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: FUENTES.mono,
    fontSize: 13,
    lineHeight: 18,
    color: COLORES.negro,
  },
  valorSecundario: {
    color: COLORES.gris,
  },
  precioMarcado: {
    fontFamily: FUENTES.monoNegrita,
  },
  precioApagado: {
    color: COLORES.grisApagado,
  },
  valorTextoLargo: {
    fontFamily: FUENTES.texto,
    fontSize: 15,
    lineHeight: 21,
  },

  // Contacto
  contacto: {
    flexDirection: 'row',
    gap: 10,
  },
  botonContacto: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: BORDE,
    borderColor: COLORES.negro,
  },
  botonInstagram: {
    backgroundColor: COLORES.rosa,
  },
  botonWhatsapp: {
    backgroundColor: COLORES.verde,
  },
  textoBotonContacto: {
    fontFamily: FUENTES.monoNegrita,
    fontSize: 14,
    color: COLORES.negro,
    textTransform: 'uppercase',
  },
});
