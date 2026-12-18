import { Link } from 'expo-router';
import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { Etiqueta } from '@/components/etiqueta';
import { FiltroChips } from '@/components/filtro-chips';
import type { Filtros } from '@/hooks/use-filtros';
import { BORDE, COLORES, FUENTES } from '@/utils/tema';

export type Vista = 'lista' | 'mapa';

type Props = {
  filtros: Filtros;
  // Cuántas ferias hay en total (sin filtrar), para la barra de arriba
  total: number;
  cargando: boolean;
  vista: Vista;
  onCambiarVista: (vista: Vista) => void;
};

const LINK_SUMAR_FERIA = 'https://forms.gle/hrpUULd6UGmay2JC9';
const LINK_INSTAGRAM = 'https://instagram.com/estoesdeunaferia';

// Encabezado de la home con la identidad "detección":
//   1. barra negra de arriba: "● REC", ubicación, cuántas ferias hay y "Sumá tu feria"
//   2. título en dos franjas (verde y rosa), lema en amarillo y link a Instagram
//   3. fila de controles: Filtrar ferias, filtros activos (con × para quitarlos) y Lista/Mapa
//   4. panel de filtros, si está abierto
// Está pensado primero para el celu (todo en columna). En la compu (web, desde 768px),
// src/global.css agranda el título y pone los controles en una fila. Los nativeID
// son los que usa ese CSS.
export function EncabezadoHome({ filtros, total, cargando, vista, onCambiarVista }: Props) {
  const { totalActivos, panelAbierto } = filtros;
  const cantidad = filtros.feriasFiltradas.length;
  // En la vista Mapa el encabezado queda fijo arriba: título más chico y sin el link
  // de Instagram de abajo, para dejarle más lugar al mapa.
  const enMapa = vista === 'mapa';

  // Cada opción marcada, con su texto y cómo quitarla
  const activos = filtros.grupos.flatMap((grupo) =>
    grupo.seleccionados.map((valor) => ({
      clave: `${grupo.clave}-${valor}`,
      texto: grupo.opciones.find((o) => o.valor === valor)?.etiqueta ?? valor,
      quitar: () => grupo.onCambiar(grupo.seleccionados.filter((v) => v !== valor)),
    })),
  );

  const textoTotal = cargando ? 'Buscando ferias…' : `${total} ferias detectadas`;

  return (
    <View>
      {/* 1. Barra negra de arriba. El texto del medio (ciudad e Instagram) va solo en
          la compu: en el celu el CSS lo oculta, y en la app no se dibuja. */}
      <View style={styles.barraNegra}>
        <Text style={styles.textoBarra}>● Guía de ferias americanas</Text>
        {Platform.OS === 'web' && (
          <Text style={styles.textoBarra} nativeID="barra-medio">
            Buenos Aires, AR ·{' '}
            <Link href={LINK_INSTAGRAM} target="_blank" style={styles.linkBarraVerde}>
              @estoesdeunaferia
            </Link>
          </Text>
        )}
        <Text style={[styles.textoBarra, styles.textoBarraClaro]}>
          {textoTotal} —{' '}
          <Link href={LINK_SUMAR_FERIA} target="_blank" style={styles.linkSumar}>
            Sumá tu feria
          </Link>
        </Text>
      </View>

      <View style={styles.contenido} nativeID="encabezado-contenido">
        {/* 2. Título, lema e Instagram */}
        <View style={styles.titulo}>
          <View role="heading" aria-level={1} style={styles.franjas}>
            <View style={[styles.franja, styles.franjaVerde]}>
              <Text
                style={[styles.textoTitulo, enMapa && styles.textoTituloMapa]}
                nativeID={enMapa ? 'titulo-mapa-1' : 'titulo-1'}
              >
                Esto es de
              </Text>
            </View>
            <View style={[styles.franja, styles.franjaRosa]} nativeID="titulo-corrida">
              <Text
                style={[styles.textoTitulo, enMapa && styles.textoTituloMapa]}
                nativeID={enMapa ? 'titulo-mapa-2' : 'titulo-2'}
              >
                una feria
              </Text>
            </View>
          </View>
          <Etiqueta
            texto="Todos tienen derecho a vestirse increíble"
            fondo="amarillo"
            style={styles.lema}
          />
          {/* En la web es un <a> de verdad; en el celu abre Instagram */}
          {!enMapa && (
            <Link href={LINK_INSTAGRAM} target="_blank" style={styles.linkInstagram}>
              Guía por @estoesdeunaferia ↗
            </Link>
          )}
        </View>

        {/* 3. Fila de controles */}
        <View style={styles.controles} nativeID="encabezado-controles">
          <View style={styles.ladoFiltros} nativeID="encabezado-filtros">
            <TouchableOpacity
              style={[styles.botonFiltrar, panelAbierto && styles.botonFiltrarAbierto]}
              onPress={filtros.alternarPanel}
              accessibilityRole="button"
              accessibilityState={{ expanded: panelAbierto }}
            >
              <Text style={[styles.textoBoton, panelAbierto && styles.textoBotonAbierto]}>
                Filtrar ferias{totalActivos > 0 ? ` (${totalActivos})` : ''}
              </Text>
              <Text style={[styles.textoBoton, panelAbierto && styles.textoBotonAbierto]}>
                {panelAbierto ? '▴ Cerrar' : '▾'}
              </Text>
            </TouchableOpacity>

            {activos.length > 0 && (
              <View style={styles.activos}>
                <Text style={styles.textoCuantas}>
                  {cantidad} de {total}:
                </Text>
                {activos.map(({ clave, texto, quitar }) => (
                  <TouchableOpacity
                    key={clave}
                    style={styles.chipActivo}
                    onPress={quitar}
                    accessibilityRole="button"
                    accessibilityLabel={`Quitar filtro ${texto}`}
                    hitSlop={6}
                  >
                    <Text style={styles.textoChipActivo}>{texto} ×</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          <SelectorVista vista={vista} onCambiar={onCambiarVista} />
        </View>

        {/* 4. Panel desplegable de filtros: los grupos (con scroll propio en el Mapa)
            y abajo, siempre a la vista, Limpiar y "Ver N ferias" (que cierra el panel). */}
        {panelAbierto && (
          <View style={styles.panel}>
            <ScrollView
              style={vista === 'mapa' && styles.gruposMapa}
              contentContainerStyle={styles.grupos}
              nestedScrollEnabled
            >
              {filtros.grupos.map((grupo) => (
                <FiltroChips
                  key={grupo.clave}
                  numero={grupo.numero}
                  titulo={grupo.titulo}
                  opciones={grupo.opciones}
                  seleccionados={grupo.seleccionados}
                  onCambiar={grupo.onCambiar}
                  limite={grupo.limite}
                />
              ))}
            </ScrollView>

            <View style={styles.piePanel} nativeID="panel-pie">
              {totalActivos > 0 && (
                <TouchableOpacity
                  style={styles.limpiar}
                  onPress={filtros.limpiar}
                  accessibilityRole="button"
                >
                  <Text style={styles.textoLimpiar}>Limpiar ({totalActivos})</Text>
                </TouchableOpacity>
              )}
              <View style={styles.contenedorVer} nativeID="panel-ver">
                <TouchableOpacity
                  style={styles.botonVer}
                  onPress={filtros.alternarPanel}
                  accessibilityRole="button"
                >
                  <Text style={styles.textoBotonVer}>
                    Ver {cantidad} {cantidad === 1 ? 'feria' : 'ferias'} →
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

// Lista / Mapa: una caja blanca con un bloque verde en la opción elegida,
// y casillas [■] / [ ] para que se entienda cuál está prendida (opción "5B" del boceto).
function SelectorVista({ vista, onCambiar }: { vista: Vista; onCambiar: (v: Vista) => void }) {
  const opciones: { valor: Vista; texto: string }[] = [
    { valor: 'lista', texto: 'Lista' },
    { valor: 'mapa', texto: 'Mapa' },
  ];

  return (
    <View style={styles.selector} nativeID="encabezado-vista" accessibilityLabel="Vista">
      {opciones.map(({ valor, texto }) => {
        const elegida = vista === valor;
        return (
          <TouchableOpacity
            key={valor}
            style={[styles.opcionSelector, elegida && styles.opcionElegida]}
            onPress={() => onCambiar(valor)}
            accessibilityRole="button"
            accessibilityState={{ selected: elegida }}
          >
            <Text style={[styles.textoOpcion, elegida && styles.textoOpcionElegida]}>
              {elegida ? '[■]' : '[ ]'} {texto}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// Medidas pensadas para el celu. Las de la compu están en src/global.css.
const styles = StyleSheet.create({
  // 1. Barra negra
  barraNegra: {
    backgroundColor: COLORES.negro,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: 24,
    rowGap: 4,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  textoBarra: {
    fontFamily: FUENTES.mono,
    fontSize: 11,
    lineHeight: 16,
    letterSpacing: 0.5,
    color: COLORES.verde,
    textTransform: 'uppercase',
  },
  textoBarraClaro: {
    color: COLORES.papel,
  },
  linkBarraVerde: {
    color: COLORES.verde,
    textDecorationLine: 'underline',
  },
  linkSumar: {
    color: COLORES.papel,
    textDecorationLine: 'underline',
  },

  contenido: {
    width: '100%',
    maxWidth: 1440,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: 28,
    paddingBottom: 16,
    gap: 20,
  },

  // 2. Título
  titulo: {
    alignItems: 'center',
    gap: 6,
  },
  franjas: {
    alignItems: 'flex-start',
    gap: 5,
  },
  franja: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  franjaVerde: {
    backgroundColor: COLORES.verde,
  },
  franjaRosa: {
    backgroundColor: COLORES.rosa,
    marginLeft: 40, // la segunda franja va corrida, como en las referencias
  },
  textoTitulo: {
    fontFamily: FUENTES.monoNegrita,
    fontSize: 38,
    lineHeight: 42,
    letterSpacing: -1,
    color: COLORES.negro,
    textTransform: 'uppercase',
  },
  textoTituloMapa: {
    fontSize: 26,
    lineHeight: 30,
  },
  lema: {
    marginTop: 10,
  },
  linkInstagram: {
    fontFamily: FUENTES.mono,
    fontSize: 12,
    lineHeight: 16,
    color: COLORES.negro,
    textTransform: 'uppercase',
    textDecorationLine: 'underline',
    paddingVertical: 6,
  },

  // 3. Controles: en el celu, uno abajo del otro y a todo el ancho
  controles: {
    gap: 10,
  },
  ladoFiltros: {
    gap: 10,
  },
  botonFiltrar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
    minHeight: 48,
    paddingHorizontal: 16,
    backgroundColor: COLORES.blanco,
    borderWidth: BORDE,
    borderColor: COLORES.negro,
  },
  botonFiltrarAbierto: {
    backgroundColor: COLORES.negro,
  },
  textoBoton: {
    fontFamily: FUENTES.monoNegrita,
    fontSize: 13,
    color: COLORES.negro,
    textTransform: 'uppercase',
  },
  textoBotonAbierto: {
    color: COLORES.papel,
  },
  activos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  textoCuantas: {
    fontFamily: FUENTES.mono,
    fontSize: 12,
    color: COLORES.gris,
    textTransform: 'uppercase',
    marginRight: 2,
  },
  chipActivo: {
    backgroundColor: COLORES.negro,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  textoChipActivo: {
    fontFamily: FUENTES.monoNegrita,
    fontSize: 12,
    lineHeight: 14,
    color: COLORES.papel,
    textTransform: 'uppercase',
  },
  selector: {
    flexDirection: 'row',
    gap: 3,
    padding: 3,
    backgroundColor: COLORES.blanco,
    borderWidth: BORDE,
    borderColor: COLORES.negro,
  },
  opcionSelector: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 40,
    paddingHorizontal: 20,
  },
  opcionElegida: {
    backgroundColor: COLORES.verde,
  },
  textoOpcion: {
    fontFamily: FUENTES.mono,
    fontSize: 13,
    color: COLORES.gris,
    textTransform: 'uppercase',
  },
  textoOpcionElegida: {
    fontFamily: FUENTES.monoNegrita,
    color: COLORES.negro,
  },

  // 4. Panel de filtros
  panel: {
    backgroundColor: COLORES.blanco,
    borderWidth: BORDE,
    borderColor: COLORES.negro,
  },
  grupos: {
    paddingHorizontal: 14,
  },
  // En el Mapa el encabezado no se scrollea: los grupos se limitan y se scrollean por dentro
  gruposMapa: {
    maxHeight: 300,
  },
  piePanel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    backgroundColor: COLORES.papel,
  },
  limpiar: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  textoLimpiar: {
    fontFamily: FUENTES.monoNegrita,
    fontSize: 12,
    color: COLORES.negro,
    textTransform: 'uppercase',
    textDecorationLine: 'underline',
  },
  contenedorVer: {
    flex: 1,
  },
  botonVer: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORES.verde,
    borderWidth: BORDE,
    borderColor: COLORES.negro,
  },
  textoBotonVer: {
    fontFamily: FUENTES.monoNegrita,
    fontSize: 14,
    color: COLORES.negro,
    textTransform: 'uppercase',
  },
});
