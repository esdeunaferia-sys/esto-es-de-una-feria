// Forma de una fila de la tabla `ferias` de Supabase.
// Vive en su propio archivo porque la usan varias pantallas (home y ficha).
export type Feria = {
  id: string;
  slug: string; // nombre corto para el link: /feria/<slug>
  nombre: string;
  foto_perfil: string | null;
  fotos: string[] | null;
  barrio: string;
  direccion: string;
  dias_semana: string[] | null;
  horario: string | null;
  observaciones_dias: string | null;
  // Texto libre con datos extra (ej: "Una vestuarista te asesora").
  // Puede faltar si la columna todavía no existe.
  observaciones?: string | null;
  // Un solo valor del enum `modalidad_feria` (ej: 'Showroom fijo'). Antes era una lista
  // (['Showroom fijo']); se acepta igual por si llega en el formato viejo. Leerla siempre
  // con `modalidadDe(feria)`.
  modalidad: string | string[] | null;
  precio: string[] | null;
  tipo: string[] | null;
  instagram: string | null;
  whatsapp: string | null;
  lat: number | null;
  lng: number | null;
  compra_ropa: boolean | null;
  // false por defecto. Puede faltar si la columna todavía no existe.
  acepta_donaciones?: boolean;
  // false por defecto. Puede faltar si la columna todavía no existe.
  acepta_cambios?: boolean;
  // La feria destacada del mes (borde y resplandor dorados en la card, y va primera).
  // false por defecto. Puede faltar si la columna todavía no existe.
  destacada?: boolean;
  orden: number | null;
  // Si se muestra en el sitio. La home y las fichas solo ven las activas;
  // el administrador (/admin) ve todas.
  activa: boolean;
  // Tamaño de la card en la home. En Supabase es un enum `tamano_feria`
  // ('chica' | 'normal' | 'grande'; 'normal' por defecto). Puede faltar si la columna todavía no existe.
  tamano?: 'chica' | 'normal' | 'grande';
};

// Valores fijos de algunas columnas. Las modalidades tienen que coincidir con el
// enum `modalidad_feria` de Supabase (si se agrega una allá, sumarla acá).
export const PRECIOS = ['$', '$$', '$$$', '$$$$', '$$$$$'];
export const MODALIDADES = ['Local a la calle', 'Showroom fijo', 'Online', 'Taller'];

// La modalidad de una feria como texto, venga en el formato nuevo ('Showroom fijo')
// o en el viejo (['Showroom fijo']). Devuelve null si no tiene.
export function modalidadDe(feria: Feria): string | null {
  const m = feria.modalidad;
  if (Array.isArray(m)) return m[0] ?? null;
  return m || null;
}
