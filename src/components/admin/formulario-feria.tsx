import { Link, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';

import {
  Campo,
  ChipsUno,
  ChipsVarios,
  Etiqueta,
  Interruptor,
  Seccion,
} from '@/components/admin/campos-admin';
import { FotosAdmin } from '@/components/admin/fotos-admin';
import { MapaUbicacion, type Punto } from '@/components/admin/mapa-ubicacion';
import { ZonaBorrar } from '@/components/admin/zona-borrar';
import { guardarFeria, type DatosFeria } from '@/hooks/use-ferias-admin';
import { MODALIDADES, PRECIOS, modalidadDe, type Feria } from '@/types/feria';
import { DIAS_SEMANA } from '@/utils/dias';
import { subirFotos, type FotoForm } from '@/utils/fotos-admin';
import { buscarDireccion } from '@/utils/geocodificar';
import { armarSlug, slugValido } from '@/utils/slug';

// Lo que se escribe en el formulario. Los textos van como texto (vacío = sin dato)
// y recién al guardar se convierten a lo que espera la base (ver `aFila`).
type Formulario = {
  nombre: string;
  slug: string;
  barrio: string;
  direccion: string;
  lat: number | null;
  lng: number | null;
  dias_semana: string[];
  horario: string;
  observaciones_dias: string;
  modalidad: string | null;
  precio: string[];
  tipo: string[];
  compra_ropa: boolean;
  acepta_donaciones: boolean;
  acepta_cambios: boolean;
  observaciones: string;
  instagram: string;
  whatsapp: string;
  activa: boolean;
  tamano: 'chica' | 'normal' | 'grande';
  destacada: boolean;
  orden: string;
};

function desdeFeria(f: Feria | null): Formulario {
  return {
    nombre: f?.nombre ?? '',
    slug: f?.slug ?? '',
    barrio: f?.barrio ?? '',
    direccion: f?.direccion ?? '',
    lat: f?.lat ?? null,
    lng: f?.lng ?? null,
    dias_semana: f?.dias_semana ?? [],
    horario: f?.horario ?? '',
    observaciones_dias: f?.observaciones_dias ?? '',
    modalidad: f ? modalidadDe(f) : null,
    precio: f?.precio ?? [],
    tipo: f?.tipo ?? [],
    compra_ropa: f?.compra_ropa === true,
    acepta_donaciones: f?.acepta_donaciones === true,
    acepta_cambios: f?.acepta_cambios === true,
    observaciones: f?.observaciones ?? '',
    instagram: f?.instagram ?? '',
    whatsapp: f?.whatsapp ?? '',
    activa: f?.activa ?? true,
    tamano: f?.tamano ?? 'normal',
    destacada: f?.destacada === true,
    orden: String(f?.orden ?? 999),
  };
}

const textoONull = (t: string) => t.trim() || null;

// "instagram.com/camom.arg/" o "camom.arg" → "@camom.arg" (como ya están cargadas)
function normalizarInstagram(texto: string): string | null {
  const usuario = texto
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, '')
    .split(/[/?#]/)[0]
    .replace(/^@/, '');
  return usuario ? `@${usuario}` : null;
}

// Las fotos de una feria en una sola lista: la portada primero, después la galería
// (sin repetir, igual que en la ficha).
function fotosDeFeria(f: Feria | null): FotoForm[] {
  if (!f) return [];
  const urls = [...new Set([f.foto_perfil, ...(f.fotos ?? [])].filter((u): u is string => !!u))];
  return urls.map((url) => ({ tipo: 'subida', url }));
}

// Del formulario a una fila de la tabla `ferias`. `urls` son las fotos ya subidas,
// en orden: la primera es la portada.
function aFila(d: Formulario, urls: string[]): DatosFeria {
  const orden = Number.parseInt(d.orden, 10);
  return {
    foto_perfil: urls[0] ?? null,
    fotos: urls.length > 1 ? urls.slice(1) : null,
    nombre: d.nombre.trim(),
    slug: d.slug.trim(),
    barrio: d.barrio.trim(),
    direccion: d.direccion.trim(),
    lat: d.lat,
    lng: d.lng,
    // En el orden de la semana y de más barato a más caro, aunque se hayan tocado salteados
    dias_semana: DIAS_SEMANA.map((x) => x.valor).filter((v) => d.dias_semana.includes(v)),
    horario: textoONull(d.horario),
    observaciones_dias: textoONull(d.observaciones_dias),
    modalidad: d.modalidad,
    precio: PRECIOS.filter((p) => d.precio.includes(p)),
    tipo: d.tipo,
    compra_ropa: d.compra_ropa,
    acepta_donaciones: d.acepta_donaciones,
    acepta_cambios: d.acepta_cambios,
    observaciones: textoONull(d.observaciones),
    instagram: normalizarInstagram(d.instagram),
    whatsapp: textoONull(d.whatsapp),
    activa: d.activa,
    tamano: d.tamano,
    destacada: d.destacada,
    orden: Number.isFinite(orden) ? orden : 999,
  };
}

// Devuelve qué falta o está mal, o null si se puede guardar.
function validar(d: Formulario): string | null {
  if (!d.nombre.trim()) return 'Falta el nombre.';
  if (!slugValido(d.slug.trim()))
    return 'El link (slug) solo puede tener letras minúsculas, números y guiones. Ej: feria-de-ana';
  if (!d.barrio.trim()) return 'Falta el barrio.';
  if (!d.direccion.trim()) return 'Falta la dirección.';
  return null;
}

// Saca tildes y mayúsculas para comparar textos ("nunez" = "Núñez")
const normalizar = (t: string) =>
  t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

type Props = {
  feria: Feria | null; // null = feria nueva
  todas: Feria[]; // todas las ferias, para sugerir barrios y tipos ya usados
};

// Formulario para crear o editar una feria.
export function FormularioFeria({ feria, todas }: Props) {
  const router = useRouter();
  const [datos, setDatos] = useState(() => desdeFeria(feria));
  const [fotos, setFotos] = useState(() => fotosDeFeria(feria));
  // En una feria nueva, el link se arma solo con el nombre hasta que se lo toque a mano.
  // En una existente no se cambia solo: cambiarlo rompe los links ya compartidos.
  const [slugTocado, setSlugTocado] = useState(feria !== null);
  const [nuevoTipo, setNuevoTipo] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Ubicación: `centroMapa` solo cambia al buscar la dirección (y rearma el mapa);
  // arrastrar el pin cambia lat/lng sin rearmarlo.
  const [centroMapa, setCentroMapa] = useState<Punto | null>(
    feria?.lat != null && feria?.lng != null ? { lat: feria.lat, lng: feria.lng } : null,
  );
  const [buscando, setBuscando] = useState(false);
  const [avisoUbicacion, setAvisoUbicacion] = useState<string | null>(null);

  const cambiar = <K extends keyof Formulario>(campo: K, valor: Formulario[K]) =>
    setDatos((d) => ({ ...d, [campo]: valor }));

  const cambiarNombre = (nombre: string) =>
    setDatos((d) => ({ ...d, nombre, slug: slugTocado ? d.slug : armarSlug(nombre) }));

  // --- Sugerencias a partir de las otras ferias ---
  const barriosUsados = [...new Set(todas.map((f) => f.barrio?.trim()).filter(Boolean))].sort();
  const sugerenciasBarrio =
    normalizar(datos.barrio).length >= 2
      ? barriosUsados
          .filter((b) => normalizar(b).includes(normalizar(datos.barrio)) && b !== datos.barrio.trim())
          .slice(0, 6)
      : [];

  const tiposUsados = [...new Set([...todas.flatMap((f) => f.tipo ?? []), ...datos.tipo])].sort(
    (a, b) => a.localeCompare(b, 'es'),
  );
  const agregarTipo = () => {
    const texto = nuevoTipo.trim();
    if (!texto) return;
    // Si ya existe (con otras mayúsculas o tildes), se usa el que ya está
    const existente = tiposUsados.find((t) => normalizar(t) === normalizar(texto)) ?? texto;
    if (!datos.tipo.includes(existente)) cambiar('tipo', [...datos.tipo, existente]);
    setNuevoTipo('');
  };

  const otraDestacada = todas.find((f) => f.destacada && f.id !== feria?.id);

  // --- Ubicación ---
  const ubicar = async () => {
    setBuscando(true);
    setAvisoUbicacion(null);
    try {
      const r = await buscarDireccion(datos.direccion, datos.barrio);
      if (r) {
        setCentroMapa({ lat: r.lat, lng: r.lng });
        setDatos((d) => ({ ...d, lat: r.lat, lng: r.lng }));
        setAvisoUbicacion(
          r.exacta
            ? `✓ Encontrada: ${r.lugar}. Fijate que sea el lugar correcto.`
            : `⚠️ Encontré la calle, pero no la altura exacta (${r.lugar}). El pin quedó en algún punto de la calle: arrastralo hasta la feria.`,
        );
      } else {
        setAvisoUbicacion(
          'No encontré esa dirección. Probá escribirla distinto (ej: "Av. Cabildo 2040") o hacé clic en el mapa donde va la feria.',
        );
      }
    } catch {
      setAvisoUbicacion('No se pudo conectar con el buscador de direcciones. Probá de nuevo en un rato.');
    }
    setBuscando(false);
  };
  const moverPin = (punto: Punto) => setDatos((d) => ({ ...d, lat: punto.lat, lng: punto.lng }));

  // --- Guardar ---
  const guardar = async () => {
    const problema = validar(datos);
    if (problema) {
      setError(problema);
      return;
    }
    setGuardando(true);
    setError(null);

    // 1) Subir las fotos nuevas (las que ya estaban quedan igual)
    let urls: string[];
    try {
      urls = await subirFotos(datos.slug.trim(), fotos);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setGuardando(false);
      return;
    }
    // Ya subidas: si después falla el guardado y se reintenta, no se suben de nuevo
    setFotos(urls.map((url) => ({ tipo: 'subida', url })));

    // 2) Guardar la feria
    const resultado = await guardarFeria(aFila(datos, urls), feria?.id);
    if ('error' in resultado) {
      setError(resultado.error);
      setGuardando(false);
      return;
    }
    // Vuelve a la lista, que muestra el aviso de "guardada"
    router.replace({ pathname: '/admin', params: { hecho: 'guardada', nombre: datos.nombre.trim() } });
  };

  return (
    <View>
      <Text style={styles.titulo}>{feria ? `Editar: ${feria.nombre}` : 'Nueva feria'}</Text>

      <Seccion titulo="Datos básicos">
        <Campo etiqueta="Nombre" value={datos.nombre} onChangeText={cambiarNombre} placeholder="Ej: Feria de Ana" />

        <View style={{ gap: 6 }}>
          <Campo
            etiqueta="Link de la ficha (slug)"
            ayuda={`Se arma solo con el nombre. Queda: estoesdeunaferia.com.ar/feria/${datos.slug || '…'}`}
            value={datos.slug}
            onChangeText={(t) => {
              setSlugTocado(true);
              cambiar('slug', t.toLowerCase());
            }}
            autoCapitalize="none"
          />
          {feria && datos.slug !== feria.slug && (
            <Text style={styles.alerta}>
              ⚠️ Si cambiás el link, los links viejos a esta feria (por ejemplo, los compartidos en Instagram) dejan de
              andar.
            </Text>
          )}
        </View>

        <View style={{ gap: 6 }}>
          <Campo
            etiqueta="Barrio"
            value={datos.barrio}
            onChangeText={(t) => cambiar('barrio', t)}
            placeholder="Ej: Palermo"
          />
          {sugerenciasBarrio.length > 0 && (
            <View style={styles.sugerencias}>
              <Text style={styles.ayuda}>Ya cargados:</Text>
              {sugerenciasBarrio.map((b) => (
                <TouchableOpacity key={b} onPress={() => cambiar('barrio', b)} accessibilityRole="button">
                  <Text style={styles.sugerencia}>{b}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        <Campo
          etiqueta="Dirección"
          ayuda="Calle y altura, como la buscarías en un mapa."
          value={datos.direccion}
          onChangeText={(t) => cambiar('direccion', t)}
          placeholder="Ej: Av. Cabildo 2040"
        />
      </Seccion>

      <Seccion titulo="Fotos">
        <FotosAdmin fotos={fotos} onCambiar={setFotos} />
      </Seccion>

      <Seccion titulo="Ubicación en el mapa">
        <Text style={styles.ayuda}>
          Tocá el botón para buscar la dirección. Si el pin no queda justo en el lugar, arrastralo. También podés
          hacer clic en el mapa para poner el pin ahí.
        </Text>
        <TouchableOpacity
          style={[styles.botonSecundario, (!datos.direccion.trim() || buscando) && styles.apagado]}
          onPress={ubicar}
          disabled={!datos.direccion.trim() || buscando}
          accessibilityRole="button"
        >
          {buscando ? (
            <ActivityIndicator color="#3182CE" />
          ) : (
            <Text style={styles.textoBotonSecundario}>📍 Ubicar en el mapa</Text>
          )}
        </TouchableOpacity>
        {avisoUbicacion && <Text style={styles.ayuda}>{avisoUbicacion}</Text>}
        <MapaUbicacion centro={centroMapa} onMover={moverPin} />
        <Text style={styles.ayuda}>
          {datos.lat != null && datos.lng != null
            ? `Coordenadas: ${datos.lat.toFixed(5)}, ${datos.lng.toFixed(5)}`
            : '⚠️ Todavía sin ubicación: la feria no va a aparecer en el mapa del sitio.'}
        </Text>
      </Seccion>

      <Seccion titulo="Cuándo abre">
        <View>
          <Etiqueta texto="Días" ayuda="Si no tiene días fijos, dejalos sin marcar y explicalo abajo." />
          <ChipsVarios
            opciones={DIAS_SEMANA}
            elegidos={datos.dias_semana}
            onCambiar={(v) => cambiar('dias_semana', v)}
          />
        </View>
        <Campo
          etiqueta="Horario"
          value={datos.horario}
          onChangeText={(t) => cambiar('horario', t)}
          placeholder="Ej: 10 a 19 hs"
        />
        <Campo
          etiqueta="Aclaración sobre los días (opcional)"
          ayuda="Se muestra en lugar de los días si no hay ninguno marcado."
          value={datos.observaciones_dias}
          onChangeText={(t) => cambiar('observaciones_dias', t)}
          placeholder="Ej: Solo en fechas especiales"
        />
      </Seccion>

      <Seccion titulo="Qué ofrece">
        <View>
          <Etiqueta texto="Modalidad" ayuda="Tocá la elegida de nuevo para dejarla sin modalidad." />
          <ChipsUno
            opciones={MODALIDADES.map((m) => ({ valor: m, etiqueta: m }))}
            elegido={datos.modalidad}
            onCambiar={(v) => cambiar('modalidad', v)}
            sePuedeVaciar
          />
        </View>
        <View>
          <Etiqueta texto="Precio" />
          <ChipsVarios
            opciones={PRECIOS.map((p) => ({ valor: p, etiqueta: p }))}
            elegidos={datos.precio}
            onCambiar={(v) => cambiar('precio', v)}
          />
        </View>
        <View style={{ gap: 8 }}>
          <Etiqueta
            texto="Estilo / Tipo"
            ayuda="Qué vende y para quién (mujer, hombre, unisex). Son los mismos que aparecen en los filtros."
          />
          <ChipsVarios
            opciones={tiposUsados.map((t) => ({ valor: t, etiqueta: t }))}
            elegidos={datos.tipo}
            onCambiar={(v) => cambiar('tipo', v)}
          />
          <View style={styles.filaAgregar}>
            <TextInput
              style={styles.inputAgregar}
              value={nuevoTipo}
              onChangeText={setNuevoTipo}
              onSubmitEditing={agregarTipo}
              placeholder="Agregar otro tipo"
              placeholderTextColor="#A0AEC0"
            />
            <TouchableOpacity style={styles.botonSecundario} onPress={agregarTipo} accessibilityRole="button">
              <Text style={styles.textoBotonSecundario}>Agregar</Text>
            </TouchableOpacity>
          </View>
        </View>
        <Interruptor
          etiqueta="🛍️ Compra ropa"
          valor={datos.compra_ropa}
          onCambiar={(v) => cambiar('compra_ropa', v)}
        />
        <Interruptor
          etiqueta="🤝 Acepta donaciones"
          valor={datos.acepta_donaciones}
          onCambiar={(v) => cambiar('acepta_donaciones', v)}
        />
        <Interruptor
          etiqueta="🔄 Acepta cambios"
          valor={datos.acepta_cambios}
          onCambiar={(v) => cambiar('acepta_cambios', v)}
        />
        <Campo
          etiqueta="Observaciones (opcional)"
          ayuda="Se muestra solo en la ficha, en un recuadro gris."
          value={datos.observaciones}
          onChangeText={(t) => cambiar('observaciones', t)}
          placeholder="Ej: Una vestuarista te asesora"
          multiline
        />
      </Seccion>

      <Seccion titulo="Contacto">
        <Campo
          etiqueta="Instagram"
          ayuda="El usuario o el link del perfil: queda guardado como @usuario."
          value={datos.instagram}
          onChangeText={(t) => cambiar('instagram', t)}
          placeholder="@feriadeana"
          autoCapitalize="none"
        />
        <Campo
          etiqueta="WhatsApp"
          ayuda="Con código de país y sin el 15. Ej: +5491123456789"
          value={datos.whatsapp}
          onChangeText={(t) => cambiar('whatsapp', t)}
          placeholder="+549…"
          keyboardType="phone-pad"
        />
      </Seccion>

      <Seccion titulo="Cómo se muestra en el sitio">
        <Interruptor
          etiqueta="Visible en el sitio"
          ayuda="Apagado: la feria queda guardada pero oculta (no aparece en la home, el mapa ni tiene ficha)."
          valor={datos.activa}
          onCambiar={(v) => cambiar('activa', v)}
        />
        <View>
          <Etiqueta texto="Tamaño de la card" ayuda="Grande: foto alta y va antes. Chica: foto baja y menos datos." />
          <ChipsUno
            opciones={[
              { valor: 'chica', etiqueta: 'Chica' },
              { valor: 'normal', etiqueta: 'Normal' },
              { valor: 'grande', etiqueta: 'Grande' },
            ]}
            elegido={datos.tamano}
            onCambiar={(v) => v && cambiar('tamano', v as Formulario['tamano'])}
          />
        </View>
        <View style={{ gap: 6 }}>
          <Interruptor
            etiqueta="⭐ Destacada del mes"
            ayuda="Borde dorado y va primera en la home. Lo ideal es una sola por mes."
            valor={datos.destacada}
            onCambiar={(v) => cambiar('destacada', v)}
          />
          {datos.destacada && otraDestacada && (
            <Text style={styles.alerta}>
              ⚠️ “{otraDestacada.nombre}” también está destacada. Acordate de sacársela.
            </Text>
          )}
        </View>
        <Campo
          etiqueta="Orden"
          ayuda="Número más chico = aparece antes (dentro de su tamaño). Por defecto, 999."
          value={datos.orden}
          onChangeText={(t) => cambiar('orden', t.replace(/[^0-9]/g, ''))}
          keyboardType="number-pad"
        />
      </Seccion>

      {error && <Text style={styles.error}>{error}</Text>}

      <View style={styles.botones}>
        <TouchableOpacity
          style={[styles.botonPrincipal, guardando && styles.apagado]}
          onPress={guardar}
          disabled={guardando}
          accessibilityRole="button"
        >
          {guardando ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.textoBotonPrincipal}>{feria ? 'Guardar cambios' : 'Crear feria'}</Text>
          )}
        </TouchableOpacity>
        <Link href="/admin" style={styles.cancelar}>
          Cancelar
        </Link>
      </View>
      <Text style={[styles.ayuda, styles.centrado]}>
        Después de guardar, el sitio se actualiza solo en unos 2 minutos.
      </Text>

      {feria && <ZonaBorrar feria={feria} />}
    </View>
  );
}

const styles = StyleSheet.create({
  titulo: { fontSize: 22, fontWeight: 'bold', color: '#2D3748', marginBottom: 16 },
  ayuda: { fontSize: 12, color: '#718096' },
  centrado: { textAlign: 'center', marginTop: 10, marginBottom: 40 },
  alerta: { fontSize: 13, color: '#975A16', backgroundColor: '#FEFCBF', borderRadius: 8, padding: 8 },
  error: {
    fontSize: 14,
    color: '#9B2C2C',
    backgroundColor: '#FED7D7',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
  },
  sugerencias: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  sugerencia: { fontSize: 13, color: '#3182CE', fontWeight: '600' },
  filaAgregar: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  inputAgregar: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: '#2D3748',
  },
  botones: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  botonPrincipal: {
    flex: 1,
    backgroundColor: '#3182CE',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  textoBotonPrincipal: { color: '#FFFFFF', fontWeight: 'bold', fontSize: 16 },
  botonSecundario: {
    borderWidth: 1,
    borderColor: '#3182CE',
    borderRadius: 10,
    paddingVertical: 9,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  textoBotonSecundario: { color: '#3182CE', fontWeight: '600', fontSize: 14 },
  apagado: { opacity: 0.5 },
  cancelar: { color: '#718096', fontSize: 15, fontWeight: '600' },
});
