import type { Feria } from '@/types/feria';
import { cuandoAbre } from '@/utils/dias';

// Lo que comparten el mapa de la web (mapa-ferias.web.tsx, con <iframe>) y el del
// celu (mapa-ferias.tsx, con WebView): el HTML de Leaflet + OpenStreetMap y cómo
// leer el mensaje que manda el globito al tocar "Ver feria →".

// Pin rosa en forma de gota (SVG), 30×42. La punta de abajo marca el lugar exacto.
// Lo usan el mapa de la home y el del administrador (admin/mapa-ubicacion.web.tsx).
export const SVG_PIN_FERIA =
  '<svg width="30" height="42" viewBox="-1 -1 32 44" xmlns="http://www.w3.org/2000/svg">' +
  '<path d="M15 0C6.7 0 0 6.7 0 15c0 11.2 15 27 15 27s15-15.8 15-27C30 6.7 23.3 0 15 0z"' +
  ' fill="#D53F8C" stroke="#FFFFFF" stroke-width="1.5"/>' +
  '<circle cx="15" cy="15" r="5.5" fill="#FFFFFF"/>' +
  '</svg>';

// Solo las ferias que tienen coordenadas cargadas
export function conCoordenadas(ferias: Feria[]): Feria[] {
  return ferias.filter((f) => f.lat !== null && f.lng !== null);
}

// El mapa manda mensajes del tipo { tipo: 'abrir-feria', slug: 'camom' }.
// Devuelve el slug si el mensaje tiene esa forma, o null si es cualquier otra cosa.
export function slugDelMensajeDelMapa(mensaje: unknown): string | null {
  if (typeof mensaje !== 'object' || mensaje === null) return null;
  const { tipo, slug } = mensaje as { tipo?: unknown; slug?: unknown };
  return tipo === 'abrir-feria' && typeof slug === 'string' ? slug : null;
}

// Arma la página completa del mapa con un pin por feria.
// Si viene `slugAbierto` (cuando se llega desde el mapita de una ficha), el mapa
// se centra en esa feria y le abre el globito.
// Los textos se ponen con textContent (nunca como HTML) y el JSON va con `<` escapado,
// así ningún nombre o dirección puede romper el mapa.
export function armarHtmlMapa(ferias: Feria[], slugAbierto?: string): string {
  // Solo los datos que necesita el globito del mapa
  const datosMapa = conCoordenadas(ferias).map((f) => ({
    slug: f.slug,
    nombre: f.nombre,
    lugar: [f.direccion, f.barrio ? `(${f.barrio})` : ''].filter(Boolean).join(' '),
    cuando: cuandoAbre(f),
    foto: f.foto_perfil,
    lat: f.lat,
    lng: f.lng,
  }));
  // `<` escapado para que ningún texto pueda cerrar el <script> del mapa
  const datosMapaJson = JSON.stringify(datosMapa).replace(/</g, '\\u003c');
  const slugAbiertoJson = JSON.stringify(slugAbierto ?? null).replace(/</g, '\\u003c');

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
          body, html, #map { height: 100%; margin: 0; padding: 0; }
          .leaflet-popup-content-wrapper { border-radius: 12px; padding: 0; overflow: hidden; }
          .leaflet-popup-content { margin: 0; width: 220px !important; font-family: system-ui, sans-serif; }
          .globito-foto { display: block; width: 100%; height: 120px; object-fit: cover; background: #EDF2F7; }
          .globito-info { padding: 10px 12px 12px; }
          .globito-nombre { font-size: 15px; font-weight: 700; color: #1A202C; margin-bottom: 4px; }
          .globito-dato { font-size: 12px; color: #4A5568; margin-top: 2px; }
          /* Pin rosa: sin el fondo y el borde blancos que Leaflet pone a los íconos propios */
          .pin-feria { background: none; border: none; filter: drop-shadow(0 2px 2px rgba(0, 0, 0, 0.3)); }
          .globito-boton { display: block; width: 100%; margin-top: 10px; padding: 8px; border: none;
            border-radius: 8px; background: #3182CE; color: #fff; font-size: 13px; font-weight: 700; cursor: pointer; }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <script>
          var map = L.map('map');

          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap'
          }).addTo(map);

          // Le avisa a la app qué feria abrir (en la web y en el celu el "buzón" es distinto)
          function abrirFeria(slug) {
            var mensaje = { tipo: 'abrir-feria', slug: slug };
            if (window.ReactNativeWebView) {
              window.ReactNativeWebView.postMessage(JSON.stringify(mensaje));
            } else {
              window.parent.postMessage(mensaje, '*');
            }
          }

          // Crea un elemento con texto. Usamos textContent (no HTML) para que
          // ningún nombre o dirección pueda romper el mapa.
          function crear(etiqueta, clase, texto) {
            var el = document.createElement(etiqueta);
            el.className = clase;
            if (texto) el.textContent = texto;
            return el;
          }

          // Pin rosa en forma de gota (SVG). La punta de abajo marca el lugar exacto.
          var iconoFeria = L.divIcon({
            className: 'pin-feria',
            html: ${JSON.stringify(SVG_PIN_FERIA)},
            iconSize: [30, 42],
            iconAnchor: [15, 42], // la punta del pin
            popupAnchor: [0, -38], // el globito se abre arriba del pin
          });

          var ferias = ${datosMapaJson};
          var slugAbierto = ${slugAbiertoJson}; // feria a mostrar con el globito abierto
          var marcadorAbierto = null;
          var puntos = []; // posición de cada pin, para encuadrar el mapa al final
          ferias.forEach(function(f) {
            puntos.push([f.lat, f.lng]);
            var globito = document.createElement('div');

            // La foto se baja recién cuando se abre el globito (ver 'popupopen' más abajo)
            var foto = null;
            if (f.foto) {
              foto = crear('img', 'globito-foto');
              foto.alt = f.nombre;
              globito.appendChild(foto);
            }

            var info = crear('div', 'globito-info');
            info.appendChild(crear('div', 'globito-nombre', f.nombre));
            if (f.lugar) info.appendChild(crear('div', 'globito-dato', '📍 ' + f.lugar));
            if (f.cuando) info.appendChild(crear('div', 'globito-dato', '🗓️ ' + f.cuando));

            var boton = crear('button', 'globito-boton', 'Ver feria →');
            boton.onclick = function() { abrirFeria(f.slug); };
            info.appendChild(boton);
            globito.appendChild(info);

            var marcador = L.marker([f.lat, f.lng], { icon: iconoFeria }).addTo(map).bindPopup(globito, { minWidth: 220, maxWidth: 220 });
            marcador.on('popupopen', function() {
              if (foto && !foto.getAttribute('src')) foto.src = f.foto;
            });
            if (f.slug === slugAbierto) marcadorAbierto = marcador;
          });

          // Encuadre: el mapa se acomoda para que se vean todos los pines (con un margen).
          // Como el mapa se rearma al cambiar los filtros, siempre muestra las que quedaron.
          if (marcadorAbierto) {
            // Llegó desde el mapita de una ficha: centrado en esa feria y con su globito
            map.setView(marcadorAbierto.getLatLng(), 16);
            marcadorAbierto.openPopup();
          } else if (puntos.length > 1) {
            map.fitBounds(puntos, { padding: [40, 40], maxZoom: 15 });
          } else if (puntos.length === 1) {
            map.setView(puntos[0], 15); // una sola feria: zoom de barrio
          } else {
            map.setView([-34.6037, -58.3816], 12); // ninguna: centro de Buenos Aires
          }
        </script>
      </body>
    </html>
  `;
}
