import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EncabezadoHome, type Vista } from '@/components/encabezado-home';
import { FeriaCard } from '@/components/feria-card';
import { GrillaFerias } from '@/components/grilla-ferias';
import { MapaFerias } from '@/components/mapa-ferias';
import { useFerias } from '@/hooks/use-ferias';
import { useFiltros } from '@/hooks/use-filtros';
import { BORDE, COLORES, FUENTES } from '@/utils/tema';

// La home: trae las ferias, aplica los filtros y muestra el encabezado con la lista
// (grilla en la web) o el mapa. Cada parte vive en su archivo:
//   datos → hooks/use-ferias.ts         filtros → hooks/use-filtros.ts
//   encabezado → components/encabezado-home.tsx
//   card → components/feria-card.tsx    mapa → components/mapa-ferias(.web).tsx
export default function HomeScreen() {
  const router = useRouter();
  const { ferias, cargando, refrescando, refrescar } = useFerias();
  const filtros = useFiltros(ferias);
  const { feriasFiltradas } = filtros;

  // La vista (lista o mapa) se guarda en la URL (/?vista=mapa). Así, al volver
  // de una ficha, al recargar o al compartir el link, se mantiene la vista elegida.
  // `feria` también viene en la URL cuando se llega desde el mapita de una ficha
  // (/?vista=mapa&feria=camom): el mapa abre el globito de esa feria.
  const { vista, feria } = useLocalSearchParams<{ vista?: string; feria?: string }>();
  const vistaActual: Vista = vista === 'mapa' ? 'mapa' : 'lista';
  const cambiarVista = (nueva: Vista) => {
    // Al cambiar de vista se olvida la feria, para no reabrir su globito cada vez
    router.setParams({ vista: nueva === 'mapa' ? 'mapa' : undefined, feria: undefined });
  };

  const emptyList = (
    <View style={styles.emptyContainer}>
      <Text style={styles.emptyTexto}>Ninguna feria detectada con esos filtros.</Text>
      <TouchableOpacity style={styles.botonLimpiarEmpty} onPress={filtros.limpiar}>
        <Text style={styles.textoLimpiarEmpty}>Limpiar filtros</Text>
      </TouchableOpacity>
    </View>
  );

  // En la vista Lista el encabezado va adentro de lo que se scrollea (así en el celu
  // no ocupa media pantalla todo el tiempo); en la vista Mapa queda fijo arriba.
  const encabezado = (
    <EncabezadoHome
      filtros={filtros}
      total={ferias.length}
      cargando={cargando}
      vista={vistaActual}
      onCambiarVista={cambiarVista}
    />
  );

  return (
    <SafeAreaView style={styles.container}>
      {cargando ? (
        // Mientras carga Supabase
        <>
          {encabezado}
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORES.negro} />
            <Text style={styles.loadingTexto}>Buscando ferias…</Text>
          </View>
        </>
      ) : vistaActual === 'lista' ? (
        Platform.OS === 'web' ? (
          <ScrollView>
            {encabezado}
            <View style={styles.listaContainer} nativeID="lista-ferias">
              {feriasFiltradas.length === 0 ? (
                emptyList
              ) : (
                <GrillaFerias ferias={feriasFiltradas} />
              )}
            </View>
          </ScrollView>
        ) : (
          <FlatList
            data={feriasFiltradas}
            keyExtractor={(item) => item.id}
            ListHeaderComponent={encabezado}
            ListHeaderComponentStyle={styles.encabezadoLista}
            contentContainerStyle={styles.listaNativa}
            onRefresh={refrescar}
            refreshing={refrescando}
            ListEmptyComponent={emptyList}
            renderItem={({ item }) => (
              <View style={styles.itemLista}>
                <FeriaCard feria={item} />
              </View>
            )}
          />
        )
      ) : (
        // Vista Mapa: encabezado fijo arriba y el mapa ocupa el resto
        <>
          {encabezado}
          {/* El mapa va en una caja con borde negro, con el mismo ancho máximo que el encabezado */}
          <View style={styles.marcoMapa} nativeID="marco-mapa">
            <MapaFerias ferias={feriasFiltradas} feriaAbierta={feria} />
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORES.papel,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingTexto: {
    marginTop: 12,
    fontFamily: FUENTES.mono,
    fontSize: 13,
    color: COLORES.gris,
    textTransform: 'uppercase',
  },
  marcoMapa: {
    flex: 1,
    // En la compu, global.css lo alinea con el encabezado (#marco-mapa)
    marginHorizontal: 16,
    marginBottom: 16,
    borderWidth: BORDE,
    borderColor: COLORES.negro,
    overflow: 'hidden',
  },
  // En la compu la grilla no ocupa toda la pantalla: tiene el mismo ancho máximo que
  // el encabezado (1440) y queda centrada, con márgenes vacíos a los costados.
  // global.css (#lista-ferias) le pone 32px a los costados, como al encabezado.
  listaContainer: {
    width: '100%',
    maxWidth: 1440,
    alignSelf: 'center',
    padding: 16,
  },
  // Celu: el encabezado ocupa todo el ancho y las cards llevan margen a los costados
  encabezadoLista: {
    marginBottom: 16,
  },
  listaNativa: {
    paddingBottom: 16,
  },
  itemLista: {
    paddingHorizontal: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emptyTexto: {
    fontFamily: FUENTES.mono,
    fontSize: 13,
    color: COLORES.gris,
    textAlign: 'center',
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  botonLimpiarEmpty: {
    backgroundColor: COLORES.blanco,
    borderWidth: BORDE,
    borderColor: COLORES.negro,
    paddingHorizontal: 16,
    minHeight: 44,
    justifyContent: 'center',
  },
  textoLimpiarEmpty: {
    fontFamily: FUENTES.monoNegrita,
    fontSize: 13,
    color: COLORES.negro,
    textTransform: 'uppercase',
  },
});