import { supabase } from '@/supabase';

// Fotos del administrador (solo web): elegirlas de la compu, achicarlas y pasarlas
// a WebP en el navegador, y subirlas a Supabase Storage (bucket `fotos-feria`).
// Regla del proyecto: WebP, máx. 1200px de ancho, calidad ~75, nombre <slug>-<n>.webp.

const BUCKET = 'fotos-feria';
const ANCHO_MAXIMO = 1200;
const CALIDAD = 0.75;
// Por debajo de este ancho la foto se ve borrosa en la ficha
export const ANCHO_CHICO = 800;

// Una foto del formulario: ya subida (tiene url) o recién elegida (todavía en la compu).
export type FotoForm =
  | { tipo: 'subida'; url: string }
  | {
      tipo: 'nueva';
      archivo: Blob; // ya convertida a WebP
      vistaPrevia: string; // dirección temporal para mostrarla antes de subirla
      anchoOriginal: number;
      kb: number;
    };

// Abre la ventana de "elegir archivos" del navegador. Si se cancela, no pasa nada.
export function elegirArchivos(alElegir: (archivos: File[]) => void) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.multiple = true;
  input.onchange = () => alElegir(Array.from(input.files ?? []));
  input.click();
}

// Achica la foto a 1200px de ancho como máximo y la pasa a WebP.
// Tira un error con un mensaje en castellano si no se puede.
export async function convertirAWebp(archivo: File): Promise<FotoForm> {
  let imagen: ImageBitmap;
  try {
    // 'from-image': respeta si la foto se sacó con el celu girado
    imagen = await createImageBitmap(archivo, { imageOrientation: 'from-image' });
  } catch {
    throw new Error(
      `No se pudo abrir "${archivo.name}". Si es una foto de iPhone (HEIC), pasala antes a JPG.`,
    );
  }

  const escala = Math.min(1, ANCHO_MAXIMO / imagen.width);
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(imagen.width * escala);
  lienzo.height = Math.round(imagen.height * escala);
  lienzo.getContext('2d')?.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  const anchoOriginal = imagen.width;
  imagen.close();

  const blob = await new Promise<Blob | null>((listo) => lienzo.toBlob(listo, 'image/webp', CALIDAD));
  // Algunos navegadores (Safari) no saben crear WebP y devuelven PNG
  if (!blob || blob.type !== 'image/webp') {
    throw new Error('Este navegador no puede convertir fotos a WebP. Usá Chrome, Brave, Edge o Firefox.');
  }
  return {
    tipo: 'nueva',
    archivo: blob,
    vistaPrevia: URL.createObjectURL(blob),
    anchoOriginal,
    kb: Math.round(blob.size / 1024),
  };
}

// Los números ya usados en el bucket para este slug (camom-1.webp, camom-2.webp → {1, 2})
async function numerosUsados(slug: string): Promise<Set<number>> {
  const { data, error } = await supabase.storage.from(BUCKET).list('', { search: slug, limit: 1000 });
  if (error) throw new Error(`No se pudo leer la lista de fotos: ${error.message}`);
  const patron = new RegExp(`^${slug}-(\\d+)\\.webp$`);
  return new Set(
    (data ?? []).map((f) => Number(f.name.match(patron)?.[1])).filter((n) => Number.isInteger(n)),
  );
}

// Sube las fotos nuevas y devuelve la lista de URLs en el mismo orden (las que ya
// estaban subidas quedan igual). Cada foto nueva toma el primer número libre:
// nunca se pisa un archivo existente (así el navegador no muestra una versión vieja guardada).
export async function subirFotos(slug: string, fotos: FotoForm[]): Promise<string[]> {
  const nuevas = fotos.some((f) => f.tipo === 'nueva');
  const usados = nuevas ? await numerosUsados(slug) : new Set<number>();
  let n = 1;

  const urls: string[] = [];
  for (const foto of fotos) {
    if (foto.tipo === 'subida') {
      urls.push(foto.url);
      continue;
    }
    while (usados.has(n)) n++;
    const nombre = `${slug}-${n}.webp`;
    const { error } = await supabase.storage.from(BUCKET).upload(nombre, foto.archivo, {
      contentType: 'image/webp',
      cacheControl: '31536000', // un año: el nombre nunca se reusa
      upsert: false,
    });
    if (error) throw new Error(`No se pudo subir ${nombre}: ${error.message}`);
    usados.add(n);
    urls.push(supabase.storage.from(BUCKET).getPublicUrl(nombre).data.publicUrl);
  }
  return urls;
}
