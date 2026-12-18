import { useSyncExternalStore } from 'react';

// La fecha de hoy ("2026-12-18") según el reloj de quien está mirando la página.
//
// Las páginas de la web se arman una sola vez, cuando Vercel construye el sitio.
// Si calculáramos "hoy" en ese momento, una página armada un viernes seguiría
// diciendo "abre hoy" el domingo. Por eso:
//   - al armar el sitio (y en el primer dibujo del navegador) devuelve `null`
//   - enseguida después, en el navegador, devuelve la fecha real.
// Así lo que depende del día ("● ABRE HOY") aparece un instante después de cargar,
// pero siempre es correcto. En el celu devuelve la fecha desde el principio.
//
// Devuelve un texto (y no un Date) porque useSyncExternalStore necesita un valor
// que no cambie entre una lectura y la siguiente.

function fechaDeHoy(): string {
  const hoy = new Date();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${hoy.getFullYear()}-${mes}-${dia}`;
}

// No avisamos cambios (si alguien deja la página abierta pasada la medianoche,
// se actualiza al recargar).
const sinAvisos = () => () => {};

export function useFechaDeHoy(): string | null {
  return useSyncExternalStore(sinAvisos, fechaDeHoy, () => null);
}
