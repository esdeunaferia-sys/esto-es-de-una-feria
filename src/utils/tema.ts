// Identidad visual "detección" (boceto del 2026-12-18).
// Todos los colores y letras del sitio salen de acá: si hay que cambiar un tono,
// se cambia en un solo lugar.
import { SpaceGrotesk_500Medium } from '@expo-google-fonts/space-grotesk/500Medium';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold';
import { SpaceMono_400Regular } from '@expo-google-fonts/space-mono/400Regular';
import { SpaceMono_700Bold } from '@expo-google-fonts/space-mono/700Bold';

// Paleta. Sin rojo: por decisión de Brian no se usa nunca.
// Contraste: texto NEGRO sobre verde, amarillo y rosa; texto BLANCO solo sobre azul y negro.
export const COLORES = {
  verde: '#1FE05F', // detección: recuadros de las fotos, elegido (chips, Lista/Mapa)
  amarillo: '#FFE600', // feria del mes, lema, "Acepta cambios"
  rosa: '#FF8AD8', // rosa chicle: título, "Acepta donaciones", Instagram, pines del mapa
  azul: '#2C3BEB', // "Compra ropa"
  negro: '#111111', // texto y bordes
  papel: '#F2F0EA', // fondo general
  blanco: '#FFFFFF', // cards, cajas, botones
  gris: '#5E5B54', // datos secundarios (etiquetas DÓNDE, CUÁNDO…) y lo apagado
  grisClaro: '#D9D6CE', // líneas finas que separan filas
  grisSobreNegro: '#A9A69D', // datos secundarios sobre fondo negro (card destacada)
  grisApagado: '#C4C1B8', // lo que "no está", ej. los $ que no tiene una feria
} as const;

// Letras. Cada peso es una familia aparte: con fuentes cargadas así, poner
// `fontWeight: 'bold'` no elige la versión negrita (en la web la "dibuja" más gruesa
// y queda fea). Para negrita, usar la familia que termina en "Negrita".
export const FUENTES = {
  // Space Mono: títulos, etiquetas, botones y datos (en MAYÚSCULAS).
  mono: 'SpaceMono_400Regular',
  monoNegrita: 'SpaceMono_700Bold',
  // Space Grotesk: nombres de ferias y textos largos.
  texto: 'SpaceGrotesk_500Medium',
  textoNegrita: 'SpaceGrotesk_700Bold',
} as const;

// Lo que se le pasa a useFonts() en src/app/_layout.tsx.
export const ARCHIVOS_DE_FUENTES = {
  [FUENTES.mono]: SpaceMono_400Regular,
  [FUENTES.monoNegrita]: SpaceMono_700Bold,
  [FUENTES.texto]: SpaceGrotesk_500Medium,
  [FUENTES.textoNegrita]: SpaceGrotesk_700Bold,
};

// Bordes: negros de 2px, sin redondear y sin sombras.
export const BORDE = 2;
