// Busca las coordenadas de una dirección con Nominatim, el buscador gratuito de
// OpenStreetMap (el mismo mapa que usa el sitio). Lo usa el administrador.
// Reglas de Nominatim: como máximo una búsqueda por segundo. Por eso entre
// intento e intento esperamos un poco más de un segundo.
//
// No siempre es exacto: si OpenStreetMap no tiene la altura cargada, devuelve el
// medio de la calle (`exacta: false`). Por eso el formulario muestra qué encontró
// y deja arrastrar el pin.

const NOMINATIM = 'https://nominatim.openstreetmap.org/search';

export type ResultadoBusqueda = {
  lat: number;
  lng: number;
  exacta: boolean; // true si encontró la altura (la puerta), false si solo la calle o la zona
  lugar: string; // lo que encontró, para poder chequearlo. Ej: "Altolaguirre 1516, Parque Chas, Buenos Aires"
};

type RespuestaNominatim = {
  lat: string;
  lon: string;
  display_name: string;
  address?: { house_number?: string };
};

async function buscar(texto: string): Promise<ResultadoBusqueda | null> {
  const parametros = new URLSearchParams({
    q: texto,
    format: 'jsonv2',
    limit: '1',
    countrycodes: 'ar',
    addressdetails: '1',
    'accept-language': 'es',
  });
  const respuesta = await fetch(`${NOMINATIM}?${parametros}`);
  if (!respuesta.ok) throw new Error(`El buscador respondió ${respuesta.status}`);
  const [r] = (await respuesta.json()) as RespuestaNominatim[];
  if (!r) return null;
  return {
    lat: Number(r.lat),
    lng: Number(r.lon),
    exacta: Boolean(r.address?.house_number),
    // display_name es larguísimo ("..., Comuna 13, Ciudad Autónoma..., C1429, Argentina"):
    // alcanza con las primeras partes
    lugar: r.display_name.split(', ').slice(0, 4).join(', '),
  };
}

const esperar = (ms: number) => new Promise((listo) => setTimeout(listo, ms));

// Primero con el barrio y, si no aparece, con "Buenos Aires". (Sola no se busca:
// "11 de septiembre 2802" sin más datos cae en otra ciudad de la provincia.)
// Devuelve null si no la encontró.
export async function buscarDireccion(direccion: string, barrio: string): Promise<ResultadoBusqueda | null> {
  const intentos = [
    barrio.trim() ? `${direccion}, ${barrio}` : null,
    `${direccion}, Buenos Aires`,
  ].filter((t): t is string => t !== null);

  for (let i = 0; i < intentos.length; i++) {
    if (i > 0) await esperar(1100);
    const resultado = await buscar(intentos[i]);
    if (resultado) return resultado;
  }
  return null;
}
