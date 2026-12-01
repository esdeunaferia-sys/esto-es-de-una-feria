// Versión para el celu del mapa del administrador: no hace nada, porque el
// administrador se usa solo en la web (ver mapa-ubicacion.web.tsx).
export type Punto = { lat: number; lng: number };

export function MapaUbicacion(_props: { centro: Punto | null; onMover: (punto: Punto) => void }) {
  return null;
}
