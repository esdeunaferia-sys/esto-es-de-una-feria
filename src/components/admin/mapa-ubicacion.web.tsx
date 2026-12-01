import { useEffect, useRef } from 'react';

import { SVG_PIN_FERIA } from '@/components/mapa-html';

export type Punto = { lat: number; lng: number };

type Props = {
  // Dónde se arma el mapa con el pin. Si cambia (ej: al buscar la dirección),
  // el mapa se rearma. Si es null, se ve Buenos Aires sin pin.
  centro: Punto | null;
  // Se llama cada vez que se arrastra el pin o se hace clic en el mapa.
  onMover: (punto: Punto) => void;
};

// Mapa del administrador para ubicar una feria: un pin rosa que se puede arrastrar,
// o mover haciendo clic en el mapa. Mismo Leaflet + OpenStreetMap que el mapa de la home.
// Ojo: arrastrar NO cambia `centro` (si no, el mapa se rearmaría a cada rato).
export function MapaUbicacion({ centro, onMover }: Props) {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Solo aceptamos mensajes de NUESTRO iframe, y con la forma esperada.
  useEffect(() => {
    const alRecibirMensaje = (evento: MessageEvent) => {
      if (evento.source !== iframeRef.current?.contentWindow) return;
      const { tipo, lat, lng } = (evento.data ?? {}) as { tipo?: unknown; lat?: unknown; lng?: unknown };
      if (tipo === 'ubicacion' && Number.isFinite(lat) && Number.isFinite(lng)) {
        onMover({ lat: lat as number, lng: lng as number });
      }
    };
    window.addEventListener('message', alRecibirMensaje);
    return () => window.removeEventListener('message', alRecibirMensaje);
  }, [onMover]);

  return (
    <iframe
      ref={iframeRef}
      srcDoc={armarHtmlUbicacion(centro)}
      style={{ width: '100%', height: 320, border: 'none', borderRadius: 12 }}
      title="Ubicación de la feria"
    />
  );
}

function armarHtmlUbicacion(centro: Punto | null): string {
  // Solo números: no hace falta escapar nada
  const pin = centro ? `[${centro.lat}, ${centro.lng}]` : 'null';
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
          body, html, #map { height: 100%; margin: 0; padding: 0; }
          .pin-feria { background: none; border: none; filter: drop-shadow(0 2px 2px rgba(0, 0, 0, 0.3)); }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          var map = L.map('map');
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap'
          }).addTo(map);

          var icono = L.divIcon({
            className: 'pin-feria',
            html: ${JSON.stringify(SVG_PIN_FERIA)},
            iconSize: [30, 42],
            iconAnchor: [15, 42],
          });

          // Le avisa al formulario dónde quedó el pin
          function avisar(punto) {
            window.parent.postMessage({ tipo: 'ubicacion', lat: punto.lat, lng: punto.lng }, '*');
          }

          var marcador = null;
          function ponerPin(punto) {
            if (marcador) {
              marcador.setLatLng(punto);
            } else {
              marcador = L.marker(punto, { icon: icono, draggable: true }).addTo(map);
              marcador.on('dragend', function() { avisar(marcador.getLatLng()); });
            }
          }

          var inicio = ${pin};
          if (inicio) {
            map.setView(inicio, 16);
            ponerPin(inicio);
          } else {
            map.setView([-34.6037, -58.3816], 12); // Buenos Aires
          }

          // Clic en el mapa: el pin va ahí
          map.on('click', function(e) {
            ponerPin(e.latlng);
            avisar(e.latlng);
          });
        </script>
      </body>
    </html>
  `;
}
