import type { Feria } from '@/types/feria';
import { cuandoAbre, proximoDia } from '@/utils/dias';
import { COLORES } from '@/utils/tema';

// Lo que comparten el mapa de la web (mapa-ferias.web.tsx, con <iframe>) y el del
// celu (mapa-ferias.tsx, con WebView): el HTML de Leaflet + OpenStreetMap y cómo
// leer el mensaje que manda el globito al tocar "Ver feria →".

// Pin rosa en forma de gota (SVG), 30×42. La punta de abajo marca el lugar exacto.
// Lo usa el mapa del administrador (admin/mapa-ubicacion.web.tsx). El mapa de la home,
// desde la identidad "detección" (2026-12-18), usa un pin cuadrado (ver más abajo).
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

// Arma la página completa del mapa con un pin por feria, con la identidad "detección":
// mapa en grises, pines cuadrados rosa y, al tocar uno, un recuadro verde que lo
// "detecta" y un globito con forma de etiqueta.
// Si viene `slugAbierto` (cuando se llega desde el mapita de una ficha), el mapa
// se centra en esa feria y le abre el globito.
// `fecha` ("2026-12-18", de useFechaDeHoy) es para el "● Abre hoy" del globito.
// Los textos se ponen con textContent (nunca como HTML) y el JSON va con `<` escapado,
// así ningún nombre o dirección puede romper el mapa.
export function armarHtmlMapa(ferias: Feria[], slugAbierto?: string, fecha?: string | null): string {
  // Solo los datos que necesita el globito del mapa
  const datosMapa = conCoordenadas(ferias).map((f) => ({
    slug: f.slug,
    nombre: f.nombre,
    lugar: [f.direccion?.trim(), f.barrio?.trim()].filter(Boolean).join(', '),
    cuando: cuandoAbre(f),
    estado: fecha ? proximoDia(f.dias_semana, fecha) : '',
    foto: f.foto_perfil,
    lat: f.lat,
    lng: f.lng,
  }));
  // `<` escapado para que ningún texto pueda cerrar el <script> del mapa
  const datosMapaJson = JSON.stringify(datosMapa).replace(/</g, '\\u003c');
  const slugAbiertoJson = JSON.stringify(slugAbierto ?? null).replace(/</g, '\\u003c');
  const c = COLORES;

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <!-- El mapa es una página aparte y no ve las letras del sitio: las pide a Google Fonts -->
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&display=swap" />
        <style>
          body, html, #map { height: 100%; margin: 0; padding: 0; }
          #map { background: ${c.grisClaro}; font-family: 'Space Mono', ui-monospace, monospace; }

          /* Mapa en grises: los nombres de calles y barrios se siguen leyendo */
          .leaflet-tile-pane { filter: grayscale(1) contrast(1.08); }

          /* Pin cuadrado rosa. Al abrir su globito, un recuadro verde lo "detecta" */
          .pin-feria { background: ${c.rosa}; border: 2px solid ${c.negro}; box-sizing: border-box; }
          .pin-feria.detectado::after {
            content: ''; position: absolute; left: -17px; top: -17px; width: 44px; height: 44px;
            border: 2px solid ${c.verde}; box-sizing: border-box;
          }

          /* Globito con forma de etiqueta: sin bordes redondeados, sombra ni "piquito" */
          .leaflet-popup-content-wrapper { border-radius: 0; padding: 0; border: 2px solid ${c.negro}; box-shadow: none; }
          .leaflet-popup-tip-container { display: none; }
          .leaflet-popup-content { margin: 0; width: 240px !important; font-size: 12px; line-height: 1.45; color: ${c.negro}; }
          .leaflet-container a.leaflet-popup-close-button { color: ${c.negro}; font: 700 18px 'Space Mono', monospace; top: 3px; right: 4px; }
          .globito-nombre { background: ${c.verde}; font-weight: 700; text-transform: uppercase; padding: 7px 30px 7px 10px; }
          .globito-foto { display: block; width: 100%; height: 110px; object-fit: cover; background: ${c.grisClaro}; }
          .globito-info { padding: 8px 10px; }
          .globito-estado { display: inline-block; margin: 0 10px 10px; padding: 3px 6px; background: ${c.negro};
            color: ${c.verde}; font-weight: 700; font-size: 11px; text-transform: uppercase; }
          .globito-boton { display: block; width: 100%; padding: 10px; border: none; border-radius: 0; background: ${c.negro};
            color: ${c.papel}; font: 700 12px 'Space Mono', monospace; text-transform: uppercase; text-align: left; cursor: pointer; }

          /* Zoom (+ / −) cuadrado, abajo a la izquierda */
          .leaflet-touch .leaflet-bar, .leaflet-bar { border: 2px solid ${c.negro}; border-radius: 0; box-shadow: none; }
          .leaflet-touch .leaflet-bar a, .leaflet-bar a { border-radius: 0 !important; width: 40px; height: 40px; line-height: 40px;
            color: ${c.negro}; font: 700 18px 'Space Mono', monospace; }
          .leaflet-control-attribution { font-family: 'Space Mono', monospace; font-size: 10px; }

          /* "N ferias en el mapa", arriba a la izquierda */
          #contador { position: absolute; top: 10px; left: 10px; z-index: 1000; background: ${c.negro}; color: ${c.verde};
            font: 700 11px 'Space Mono', monospace; text-transform: uppercase; padding: 5px 8px; }
        </style>
      </head>
      <body>
        <div id="map"></div>
        <div id="contador"></div>
        <script>
          var map = L.map('map', { zoomControl: false });
          L.control.zoom({ position: 'bottomleft' }).addTo(map);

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

          // Pin cuadrado de 14×14 con el centro en el lugar exacto de la feria
          var iconoFeria = L.divIcon({
            className: 'pin-feria',
            html: '',
            iconSize: [14, 14],
            iconAnchor: [7, 7],
            popupAnchor: [0, -26], // el globito se abre arriba del recuadro verde
          });

          var ferias = ${datosMapaJson};
          var slugAbierto = ${slugAbiertoJson}; // feria a mostrar con el globito abierto
          var marcadorAbierto = null;
          var puntos = []; // posición de cada pin, para encuadrar el mapa al final

          document.getElementById('contador').textContent =
            ferias.length + (ferias.length === 1 ? ' feria en el mapa' : ' ferias en el mapa');

          ferias.forEach(function(f) {
            puntos.push([f.lat, f.lng]);
            var globito = document.createElement('div');
            globito.appendChild(crear('div', 'globito-nombre', f.nombre));

            // La foto se baja recién cuando se abre el globito (ver 'popupopen' más abajo)
            var foto = null;
            if (f.foto) {
              foto = crear('img', 'globito-foto');
              foto.alt = f.nombre;
              globito.appendChild(foto);
            }

            var info = crear('div', 'globito-info');
            if (f.lugar) info.appendChild(crear('div', '', f.lugar));
            if (f.cuando) info.appendChild(crear('div', '', f.cuando));
            globito.appendChild(info);
            if (f.estado) globito.appendChild(crear('div', 'globito-estado', f.estado));

            var boton = crear('button', 'globito-boton', 'Ver feria →');
            boton.onclick = function() { abrirFeria(f.slug); };
            globito.appendChild(boton);

            var marcador = L.marker([f.lat, f.lng], { icon: iconoFeria }).addTo(map).bindPopup(globito, { minWidth: 240, maxWidth: 240 });
            marcador.on('popupopen', function() {
              if (foto && !foto.getAttribute('src')) foto.src = f.foto;
              marcador.getElement().classList.add('detectado');
              marcador.setZIndexOffset(1000); // el detectado queda arriba de los demás pines
            });
            marcador.on('popupclose', function() {
              marcador.getElement().classList.remove('detectado');
              marcador.setZIndexOffset(0);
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
