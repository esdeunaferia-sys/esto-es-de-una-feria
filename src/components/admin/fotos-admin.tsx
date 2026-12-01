import { Image } from 'expo-image';
import { useState, type Dispatch, type SetStateAction } from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { ANCHO_CHICO, convertirAWebp, elegirArchivos, type FotoForm } from '@/utils/fotos-admin';

type Props = {
  fotos: FotoForm[];
  // El `setFotos` del formulario (acepta la lista nueva o una función que la arma)
  onCambiar: Dispatch<SetStateAction<FotoForm[]>>;
};

// Fotos de la feria en el formulario: la primera es la portada (la de la card y el mapa),
// las demás son la galería de la ficha. Las nuevas se convierten a WebP al elegirlas
// y se suben recién al guardar.
export function FotosAdmin({ fotos, onCambiar }: Props) {
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const agregar = () =>
    elegirArchivos(async (archivos) => {
      if (archivos.length === 0) return;
      setProcesando(true);
      setError(null);
      const convertidas: FotoForm[] = [];
      const errores: string[] = [];
      for (const archivo of archivos) {
        try {
          convertidas.push(await convertirAWebp(archivo));
        } catch (e) {
          errores.push(e instanceof Error ? e.message : String(e));
        }
      }
      // Con función: se suman a la lista del momento (aunque haya cambiado mientras se convertían)
      onCambiar((actuales) => [...actuales, ...convertidas]);
      if (errores.length > 0) setError(errores.join('\n'));
      setProcesando(false);
    });

  // Mueve la foto de la posición `i` a la posición `destino`
  const mover = (i: number, destino: number) => {
    const copia = [...fotos];
    const [foto] = copia.splice(i, 1);
    copia.splice(destino, 0, foto);
    onCambiar(copia);
  };
  const quitar = (i: number) => onCambiar(fotos.filter((_, j) => j !== i));

  return (
    <View style={styles.contenedor}>
      {fotos.length === 0 && (
        <Text style={styles.ayuda}>Sin fotos todavía. Sin portada, la card muestra un recuadro gris.</Text>
      )}

      <View style={styles.grilla}>
        {fotos.map((foto, i) => {
          const uri = foto.tipo === 'subida' ? foto.url : foto.vistaPrevia;
          return (
            <View key={uri} style={styles.tarjeta}>
              <Image source={{ uri }} style={styles.foto} contentFit="cover" />
              <Text style={[styles.etiqueta, i === 0 && styles.etiquetaPortada]}>
                {i === 0 ? '⭐ Portada' : `Foto ${i + 1}`}
              </Text>
              {foto.tipo === 'nueva' && (
                <Text style={styles.detalle}>
                  Nueva · {foto.kb} KB
                  {foto.anchoOriginal < ANCHO_CHICO ? `\n⚠️ Chica (${foto.anchoOriginal}px): puede verse borrosa` : ''}
                </Text>
              )}
              <View style={styles.acciones}>
                <Boton texto="◀" activo={i > 0} onPress={() => mover(i, i - 1)} descripcion="Mover a la izquierda" />
                <Boton
                  texto="▶"
                  activo={i < fotos.length - 1}
                  onPress={() => mover(i, i + 1)}
                  descripcion="Mover a la derecha"
                />
                <Boton texto="⭐" activo={i > 0} onPress={() => mover(i, 0)} descripcion="Usar de portada" />
                <Boton texto="✕" activo onPress={() => quitar(i)} descripcion="Quitar foto" peligro />
              </View>
            </View>
          );
        })}
      </View>

      {error && <Text style={styles.error}>{error}</Text>}

      <TouchableOpacity
        style={[styles.botonAgregar, procesando && styles.apagado]}
        onPress={agregar}
        disabled={procesando}
        accessibilityRole="button"
      >
        {procesando ? (
          <ActivityIndicator color="#3182CE" />
        ) : (
          <Text style={styles.textoBotonAgregar}>📷 Agregar fotos</Text>
        )}
      </TouchableOpacity>
      <Text style={styles.ayuda}>
        Podés elegir varias a la vez. Se achican y se pasan a WebP solas (más livianas), y se suben al
        guardar. Quitar una foto la saca de la feria, pero el archivo queda guardado en Supabase.
      </Text>
    </View>
  );
}

function Boton({
  texto,
  activo,
  onPress,
  descripcion,
  peligro = false,
}: {
  texto: string;
  activo: boolean;
  onPress: () => void;
  descripcion: string;
  peligro?: boolean;
}) {
  return (
    <TouchableOpacity
      style={[styles.boton, peligro && styles.botonPeligro, !activo && styles.apagado]}
      onPress={onPress}
      disabled={!activo}
      accessibilityRole="button"
      accessibilityLabel={descripcion}
      {...{ title: descripcion }} // en la web, el cartelito al pasar el mouse
    >
      <Text style={[styles.textoBoton, peligro && styles.textoPeligro]}>{texto}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  contenedor: { gap: 10 },
  grilla: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tarjeta: { width: 150, gap: 4 },
  foto: { width: 150, height: 112, borderRadius: 8, backgroundColor: '#EDF2F7' },
  etiqueta: { fontSize: 12, fontWeight: '600', color: '#4A5568' },
  etiquetaPortada: { color: '#B7791F' },
  detalle: { fontSize: 11, color: '#718096' },
  acciones: { flexDirection: 'row', gap: 4 },
  boton: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#EDF2F7',
  },
  botonPeligro: { backgroundColor: '#FED7D7' },
  textoBoton: { fontSize: 13, color: '#2D3748' },
  textoPeligro: { color: '#9B2C2C' },
  apagado: { opacity: 0.35 },
  error: { fontSize: 13, color: '#9B2C2C', backgroundColor: '#FED7D7', borderRadius: 8, padding: 8 },
  botonAgregar: {
    borderWidth: 1,
    borderColor: '#3182CE',
    borderStyle: 'dashed',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  textoBotonAgregar: { color: '#3182CE', fontWeight: '600', fontSize: 15 },
  ayuda: { fontSize: 12, color: '#718096' },
});
