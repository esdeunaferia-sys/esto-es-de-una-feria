import type { Feria } from '@/types/feria';

// Días de la semana. En Supabase `dias_semana` es una lista del enum `dia_semana`
// (minúscula y sin tilde: 'miercoles', 'sabado'). Acá está cómo se muestran.

export const DIAS_SEMANA = [
  { valor: 'lunes', etiqueta: 'Lunes' },
  { valor: 'martes', etiqueta: 'Martes' },
  { valor: 'miercoles', etiqueta: 'Miércoles' },
  { valor: 'jueves', etiqueta: 'Jueves' },
  { valor: 'viernes', etiqueta: 'Viernes' },
  { valor: 'sabado', etiqueta: 'Sábado' },
  { valor: 'domingo', etiqueta: 'Domingo' },
];

// Convierte la lista de la base en un texto lindo:
//   todos                        → "Todos los días"
//   lunes…viernes                → "Lunes a viernes"
//   lunes…viernes + domingo      → "Lunes a viernes y domingo"
//   martes, jueves, sabado       → "Martes, jueves y sábado"
// Tres o más días seguidos se juntan con "a". Devuelve '' si no hay días.
export function formatearDias(dias: string[] | null | undefined): string {
  // Posiciones (0 = lunes … 6 = domingo), ordenadas y sin repetir
  const posiciones = DIAS_SEMANA.map((d, i) => (dias?.includes(d.valor) ? i : -1)).filter(
    (i) => i >= 0,
  );
  if (posiciones.length === 0) return '';
  if (posiciones.length === 7) return 'Todos los días';

  // Agrupa los días seguidos: [0,1,2,3,4,6] → [[0..4], [6]]
  const tramos: number[][] = [];
  for (const i of posiciones) {
    const ultimo = tramos[tramos.length - 1];
    if (ultimo && ultimo[ultimo.length - 1] === i - 1) ultimo.push(i);
    else tramos.push([i]);
  }

  const nombre = (i: number) => DIAS_SEMANA[i].etiqueta.toLowerCase();
  const partes = tramos.flatMap((t) =>
    t.length >= 3 ? [`${nombre(t[0])} a ${nombre(t[t.length - 1])}`] : t.map(nombre),
  );

  const texto =
    partes.length === 1
      ? partes[0]
      : `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}`;
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// Para la etiqueta de la foto de la card, según los días fijos de la feria:
//   abre hoy        → "● Abre hoy"
//   abre mañana     → "Abre mañana"
//   abre otro día   → "Próximo: sábado"
// Si no tiene días fijos (ej. "Solo en fechas especiales") devuelve '' y no se muestra.
// `fecha` es "2026-12-18" (ver useFechaDeHoy). Solo mira el día, no la hora: el
// horario está cargado como texto libre y no se puede calcular "abierto ahora".
export function proximoDia(dias: string[] | null | undefined, fecha: string): string {
  if (!dias || dias.length === 0) return '';
  const [anio, mes, dia] = fecha.split('-').map(Number);
  // getDay(): 0 = domingo … 6 = sábado. Lo pasamos a 0 = lunes … 6 = domingo.
  const hoy = (new Date(anio, mes - 1, dia).getDay() + 6) % 7;

  for (let falta = 0; falta < 7; falta++) {
    const d = DIAS_SEMANA[(hoy + falta) % 7];
    if (!dias.includes(d.valor)) continue;
    if (falta === 0) return '● Abre hoy';
    if (falta === 1) return 'Abre mañana';
    return `Próximo: ${d.etiqueta.toLowerCase()}`;
  }
  return '';
}

// "Lunes a viernes • 10 a 19 hs". Si la feria no tiene días fijos, usa la
// observación de días (ej: "Solo en fechas especiales"). Solo lo que haya.
export function cuandoAbre(f: Feria): string {
  const dias = formatearDias(f.dias_semana) || f.observaciones_dias?.trim();
  return [dias, f.horario?.trim()].filter(Boolean).join(' • ');
}
