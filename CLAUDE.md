# CLAUDE.md — Esto es de una feria

@AGENTS.md

## 0. Cómo trabajar con Brian
- Brian está aprendiendo programación sobre la marcha (viene del diseño de imagen y sonido). Explicá los cambios en lenguaje simple, sin jerga innecesaria, y contá el *por qué* de cada decisión.
- Respondé en español rioplatense (voseo).
- Cambios chicos y de a uno. Antes de algo grande o riesgoso, explicá el plan y esperá el OK.
- No hacer `git commit` ni `git push` sin que Brian lo pida: él revisa el diff en VS Code y publica.
- Antes de dar algo por terminado: `npx tsc --noEmit` y `npx expo lint`, y pedirle a Brian que lo mire en el navegador.

---

## 1. Descripción del Proyecto y Objetivo
- **Nombre:** Esto es de una feria (`esto-es-de-una-feria`)
- **Producción:** https://estoesdeunaferia.com.ar
- **Propósito:** Directorio web responsive (con proyección a app móvil nativa en iOS/Android) para descubrir ferias locales, showrooms y ferias americanas en Buenos Aires y Argentina.
- **Modelo de negocio y KPI:** Monetización futura mediante venta de espacios publicitarios y auspicios a ferias y marcas. La métrica principal actual es el volumen de **Usuarios Activos Mensuales (MAU)** para armar un media kit comercial.

---

## 2. Stack Tecnológico
- **Framework:** React Native + **Expo SDK 57** con **Expo Router** (rutas por archivo en `src/app/`, `typedRoutes: true`, `reactCompiler: true`). Un solo código para web (React Native Web) e iOS/Android.
- **Configuración (`app.json`):** `scheme: estoesdeunaferia`, `web.output: static`, plugins `expo-router` y `expo-splash-screen`. El nombre, colores del splash (`#208AEF`) e íconos todavía son los del template de Expo.
- **Base de datos:** **Supabase** (PostgreSQL). Cliente en `src/supabase.ts`.
  - La URL y la `anon key` están escritas en el código. La anon key es pública por diseño, así que la seguridad depende de las políticas RLS de la tabla. **Nunca** usar ni pegar la `service_role` key en el frontend.
- **Analíticas:** **Firebase Analytics** (SDK modular `firebase`), solo tráfico general/MAU.
  - Inicializado en `/firebaseConfig.js` validando `isSupported()` antes de `getAnalytics(app)`.
  - Importado globalmente en `src/app/_layout.tsx`.
  - **Tráfico interno excluido (2026-12-11):** `src/utils/medicion.ts` decide si se mide cada navegador con una marca en `localStorage` (`analytics-este-navegador`). La primera vez que alguien entra a `/admin` como admin, su navegador queda marcado `no-medir` y Analytics no arranca más ahí. Se puede cambiar con el interruptor "📊 Este navegador no se cuenta · Volver a contarme" de la barra del admin (`interruptor-medicion.tsx`), que hace efecto al instante con `setAnalyticsCollectionEnabled`. Si se elige "Volver a contarme" queda `medir` y el admin no lo vuelve a marcar solo. Para probar Analytics sin tocar la marca: ventana de incógnito.
- **Mapa:** Leaflet + OpenStreetMap, armado como un HTML en texto por `armarHtmlMapa()` en `src/components/mapa-html.ts`. Se muestra con el componente `MapaFerias`, que tiene dos versiones y Expo elige sola según la plataforma: `mapa-ferias.web.tsx` (`<iframe>`) y `mapa-ferias.tsx` (`react-native-webview`, celu).. (`react-native-maps` se desinstaló porque no se usaba).
  - Encuadre automático: `fitBounds` con todos los pines (margen 40px, zoom máx. 15). Con una sola feria, zoom 15 sobre ella; sin ninguna, centro de Buenos Aires con zoom 12. Como el HTML del mapa se rearma al cambiar los filtros, siempre encuadra las ferias que quedaron.
  - **Look "detección" (2026-12-18):** baldosas en grises (`.leaflet-tile-pane` con `filter: grayscale(1) contrast(1.08)`), letra Space Mono (el iframe la pide a Google Fonts, porque no comparte las letras de la página), zoom cuadrado abajo a la izquierda y arriba a la izquierda el contador "N FERIAS EN EL MAPA".
  - Pines: cuadraditos rosas (`#FF8AD8`) de 14px con borde negro, un `L.divIcon` con la clase `pin-feria`. Al abrir el globito, el pin suma la clase `detectado` (un recuadro verde de 44px alrededor) y pasa adelante de los demás; al cerrarlo, la pierde. `SVG_PIN_FERIA` (la gota rosa vieja) queda solo para el mapa del admin.
  - Globito de cada pin: sin bordes redondeados ni piquito, borde negro; arriba el nombre en verde, la foto de portada, dirección y barrio, días/horario, cuándo abre ("● ABRE HOY", "ABRE MAÑANA", "PRÓXIMO: SÁBADO", con la fecha de `useFechaDeHoy()` que le pasa `MapaFerias`) y el botón negro "VER FERIA →". Se arma con `textContent`, nunca concatenando HTML, y el JSON se inyecta con `<` escapado.
  - En la home, el mapa va en una caja con borde negro de 2px (`marcoMapa`, `nativeID="marco-mapa"`), con 16px de margen en el celu y alineada con el encabezado en la compu (`global.css`). En la vista Mapa el título del encabezado se achica (26 → 44 en la compu, `titulo-mapa-1/2`) y no se muestra el link de Instagram de abajo del título.
  - Si recibe `feriaAbierta` (la home lo lee de `/?vista=mapa&feria=<slug>`), se centra en esa feria con zoom 16 y le abre el globito. Al cambiar de vista, la home borra `feria` de la URL.
  - **Mapita de la ficha** (`src/components/mapita-feria.tsx`, 2026-12-11; estilo "detección" desde 2026-12-18): imagen fija sin Leaflet, armada con 5×3 baldosas de OpenStreetMap (zoom 16), 180px de alto, borde negro de 2px y en grises (`filter: grayscale(1)`: anda en la web y Android; en iPhone se ve en color). Al medio, el pin cuadrado rosa con un recuadro verde y el nombre de la feria arriba (negro con letra verde); "VER EN EL MAPA →" abajo a la derecha y "© OpenStreetMap" abajo a la izquierda. Es un `<Link push>` a `/?vista=mapa&feria=<slug>` (`push` = home nueva con filtros limpios, así la feria aparece). Solo se muestra si la feria tiene `lat` y `lng`.
  - Para abrir la ficha, el mapa manda un mensaje `{ tipo: 'abrir-feria', slug }`: en la web con `window.parent.postMessage` (la home lo acepta solo si viene de su propio iframe) y en el celu con `window.ReactNativeWebView.postMessage` (`onMessage` del WebView). La home navega con `router.push`.
- **Hosting y CI/CD:** Repo en **GitHub** conectado a **Vercel**. Cada `git push` dispara el build estático y publica en `estoesdeunaferia.com.ar` (que redirige a `www.`, el dominio principal).
  - `vercel.json` fija `buildCommand: npm run build` y `outputDirectory: dist`, más `cleanUrls: true`. `npm run build` = `expo export -p web` + `scripts/despues-del-build.js`, que agrega `dist/404.html` (copia de `+not-found.html`) y `dist/sitemap.xml` (home + una entrada por feria activa, pedidas a Supabase). Si el script falla, el build se corta y Vercel deja publicada la versión anterior.
  - `public/robots.txt` (Expo lo copia tal cual a `dist/`) apunta al sitemap.
  - En `app.json`, el plugin `expo-router` tiene `sitemap: false` para no publicar la página `/_sitemap` de Expo.

---

## 3. Estructura de Archivos Principal
Raíz: `C:\Users\Brian\esto-es-de-una-feria\` (Windows 11, Node v22, npm 10).
- `app.json`, `package.json`, `tsconfig.json` (alias `@/*` → `src/*`).
- `firebaseConfig.js`: inicialización de Firebase App y Analytics.
- `src/supabase.ts`: cliente de Supabase (con adaptador de AsyncStorage seguro para el render estático).
- `src/global.css`: fuentes y la fila del encabezado de la home en pantallas anchas.
- `src/app/+not-found.tsx`: página "No encontramos esta página" para cualquier dirección que no existe. Se publica como `404.html`. Con la identidad "detección" (2026-12-18): barra negra, un recuadro verde vacío con "404" y las etiquetas "SIN SEÑAL" y "0 FERIAS DETECTADAS", y el botón verde "VER TODAS LAS FERIAS →".
- `src/app/+html.tsx`: HTML base de todas las páginas web (solo corre al armar el sitio, en Node). Tiene `lang="es-AR"`, la descripción, las etiquetas `og:` para la vista previa al compartir, `theme-color` y `color-scheme`. Usa `useServerDocumentContext()` (ya es la forma del SDK 58). **El `<title>` no va acá:** en SDK 57 Expo Router siempre pone al principio del `<head>` un `<title>` propio (react-helmet, `data-rh`) y el navegador usa el primero; si queda vacío, la pestaña muestra la dirección. Por eso el título va con `<Head>` de `expo-router/head` en `_layout.tsx`.
- `src/utils/sitio.ts`: `TITULO_SITIO` y `DESCRIPCION_SITIO`, compartidos por `+html.tsx` y `_layout.tsx`.
- `src/utils/tema.ts` (2026-12-18): paleta (`COLORES`, sin rojo) y letras (`FUENTES`) de la identidad nueva "detección". Space Mono y Space Grotesk vienen de `@expo-google-fonts` y se cargan con `useFonts` en `_layout.tsx`: en el celu la splash espera a las letras; en la web no (la página ya viene en el HTML con las letras precargadas). Cada peso es una familia aparte: para negrita usar `FUENTES.monoNegrita`/`textoNegrita`, nunca `fontWeight`. Boceto: https://claude.ai/artifact/VomJ1GniJVzFXgxiJ9dK1P
- `src/app/_layout.tsx`: layout raíz (Stack sin header, siempre tema claro, Firebase, y el título del sitio con `<Head>`).
- `src/app/index.tsx`: **home** (~160 líneas, casi todo estilos): usa `useFerias` y `useFiltros`, muestra `EncabezadoHome` y elige entre lista/grilla de `FeriaCard` y `MapaFerias`. La vista (lista/mapa) vive en la URL.
- `src/hooks/use-ferias.ts`: trae las ferias activas de Supabase (`pedirFerias()`); devuelve `ferias`, `cargando`, `refrescando` y `refrescar` (deslizar para refrescar en el celu).
- `src/hooks/use-filtros.ts`: todo lo de los filtros: qué está marcado (un solo estado con las 6 categorías), las opciones de cada grupo, `feriasFiltradas`, `totalActivos`, `limpiar` y si el panel está abierto. Para sumar un filtro nuevo se agrega su grupo en `definiciones`.
- `src/components/encabezado-home.tsx`: barra negra de arriba (con "Sumá tu feria"), título, filtrar, filtros activos, Lista/Mapa y panel de filtros.
- `src/components/grilla-ferias.tsx`: grilla tipo Pinterest de la web, que se lee de izquierda a derecha (ver sección 5).
- `src/components/feria-card.tsx`: la card de una feria en la home (link a la ficha, foto, nombre, badges, datos y chips de tipo), con sus estilos.
- `src/components/mapa-ferias.web.tsx` / `mapa-ferias.tsx` / `mapa-html.ts`: el mapa (ver sección 2).
- `src/components/badges-feria.tsx`: los badges de una feria (Compra ropa azul → Acepta donaciones rosa → Acepta cambios amarillo → modalidad con contorno, sin emojis desde el 2026-12-18), compartidos por la card (`tamano="chico"`) y la ficha. Para sumar un badge nuevo se agrega en un solo lugar.
- `src/components/etiqueta.tsx` (2026-12-18): `Etiqueta`, la pieza básica de la identidad nueva: texto en Space Mono negrita y mayúsculas sobre un bloque de color plano (`fondo`: verde, amarillo, rosa, azul, negro o `contorno`). La letra va blanca solo sobre azul y negro. La usan los badges.
- `src/components/filtro-chips.tsx`: grupo de chips de filtro con título y selección múltiple (lo usan todos los filtros de la home).
- `src/app/feria/[slug].tsx`: ficha de una feria (`/feria/<slug>`). Busca la feria en Supabase por `slug` (solo `activa = true`). `generateStaticParams` pide los slugs en el build y genera un HTML por feria.
- `src/types/feria.ts`: tipo `Feria` (forma de una fila de la tabla).
- `src/utils/dias.ts`: lista de días (`DIAS_SEMANA`, valor y etiqueta) y `formatearDias()`, que arma el texto lindo ("Lunes a viernes", "Martes, jueves y sábado", "Todos los días"). Se usa en el filtro, la card, el mapa y la ficha. También `cuandoAbre(feria)`: "Lunes a viernes • 10 a 19 hs" (o la observación de días si no tiene días fijos), para la card y el mapa.

---

## 4. Datos (Supabase)
- Tabla **`ferias`**. La home trae `select('*')` filtrando `activa = true`, ordenando por `orden` (ascendente, orden manual 1, 2, 3…) y después por `created_at` (descendente). Después `use-ferias.ts` las reordena: primero la `destacada`, después las `grande`, las `normal` y al final las `chica`, respetando ese orden dentro de cada grupo.
- Campos que usa la app: `id`, `slug`, `nombre`, `foto_perfil`, `fotos[]`, `barrio`, `direccion`, `dias_semana[]` (lista del enum `dia_semana`: `lunes` … `domingo`, minúscula y sin tilde; la base rechaza cualquier otro valor. Las ferias sin días fijos van con `dias_semana` vacío y el texto en `observaciones_dias`, ej. "Solo en fechas especiales", que la card y el mapa muestran en lugar de los días), `horario`, `observaciones_dias`, `observaciones` (texto libre opcional, ej. "Una vestuarista te asesora"; se muestra solo en la ficha, como fila "NOTA" de la ficha técnica, y no en la card para no alargarla), `modalidad` (**un solo valor** del enum `modalidad_feria`: `Local a la calle`, `Showroom fijo`, `Online`, `Taller`; en el Table Editor aparece como desplegable y la base rechaza cualquier otro valor. Hasta el 2026-11-30 era una lista (`modalidad_feria[]`), pero ninguna feria usaba más de una y una lista no tiene desplegable. En el código leerla siempre con `modalidadDe(feria)` de `src/types/feria.ts`, que acepta los dos formatos. Agregar opciones con `alter type modalidad_feria add value '...'` o en Database → Enumerated Types; renombrar con `rename value`; borrar una no se puede directo), `precio[]`, `tipo[]` (también incluye a quién va dirigida: "mujer", "hombre", "unisex"; la columna `genero` se borró el 2026-11-20), `instagram`, `whatsapp`, `lat`, `lng`, `compra_ropa` (boolean; si es `true` se muestra el badge azul "COMPRA ROPA" en la card y en la ficha, y si es `false` o `null` no aparece nada; nunca mostrar "No compra"), `acepta_donaciones` (boolean, `not null default false`; si es `true` se muestra el badge rosa "ACEPTA DONACIONES" en la card y en la ficha, y si es `false` no aparece nada. El filtro de la home tiene "Todas" / "Acepta donaciones"), `acepta_cambios` (boolean, `not null default false`; igual que donaciones pero con badge amarillo "ACEPTA CAMBIOS" y filtro "Todas" / "Acepta cambios"), `destacada` (boolean, `not null default false`; la feria destacada del mes, ~1 por mes: en la card va en negro con recuadro amarillo y la barra "● FERIA DEL MES" (ver sección 5), y en la home va primera, antes que las grandes), `orden`, `activa`, `created_at`, `tamano` (enum `tamano_feria`: `chica` | `normal` | `grande`, por defecto `normal`; en el Table Editor aparece como desplegable).
- Valores fijos en los filtros: precios `$`…`$$$$$`; días en minúscula y **sin tilde** (`miercoles`, `sabado`), aunque en pantalla se muestran con mayúscula y tilde (`formatearDias()`). Barrios, tipos y modalidades salen de los datos (todos los valores que aparezcan al menos una vez, en orden alfabético).
- **Filtros de la home** (2026-11-20), en este orden: Día, Barrio, Precio, Estilo / Tipo, Modalidad y Extras (Compra ropa, Acepta donaciones, Acepta cambios). Panel con la identidad nueva (2026-12-18, `filtro-chips.tsx`): cada grupo numerado (01 DÍA, 02 BARRIO…) con cuántos tiene marcados; chips blancos con borde negro, y marcados en verde con "■ "; Barrio y Estilo muestran las primeras 12 y 10 opciones y "+ VER N MÁS" (las marcadas se ven siempre); abajo "LIMPIAR (n)" y el botón verde "VER N FERIAS →", que cierra el panel. Todos son de selección múltiple y no tienen chip "Todos": sin nada marcado no filtra, y tocar un chip marcado lo desmarca. Dentro de una categoría alcanza con una coincidencia (sábado **o** domingo); entre categorías se tienen que cumplir todas. Extras funciona igual: alcanza con que cumpla uno de los marcados (por decisión de Brian). No hay opción "No compra". El panel muestra cuántas ferias quedan, y el botón "Filtros (n)" cuenta los chips marcados. Los chips bajan de renglón en vez de deslizarse al costado.

---

## 5. Arquitectura Visual y Diseño UI/UX
- **Solo modo claro:** `app.json` tiene `userInterfaceStyle: "light"`, el layout usa siempre `DefaultTheme` y `+html.tsx` tiene `<meta name="color-scheme" content="light">`. Todas las pantallas tienen colores fijos pensados para fondo claro; un modo oscuro de verdad sería un trabajo aparte.
- **Fondo general de la home:** papel `#F2F0EA` (`COLORES.papel`), sin header blanco.
- **Encabezado de la home** (identidad "detección", 2026-12-18): arriba una **barra negra** en Space Mono: "● GUÍA DE FERIAS AMERICANAS", "BUENOS AIRES, AR · @ESTOESDEUNAFERIA" (link a Instagram) y "23 FERIAS DETECTADAS — SUMÁ TU FERIA" (link subrayado al Google Form; ya no hay botón "¡Sumá tu feria!"). En el celu, sin el texto del medio. Debajo, el **título** "ESTO ES DE / UNA FERIA" en dos franjas desfasadas (verde y rosa, es el `<h1>`), el lema en una `Etiqueta` amarilla y "GUÍA POR @ESTOESDEUNAFERIA ↗". Después la **fila de controles**: botón "FILTRAR FERIAS (n) ▾" (blanco con borde negro; negro con "▴ CERRAR" si el panel está abierto), los filtros activos como etiquetas negras con × para quitarlos de a uno (con "9 DE 23:" adelante), y el **selector Lista/Mapa** (caja blanca, la opción elegida en bloque verde con "[■]", la otra gris con "[ ]"). El código está pensado para el celu (todo en columna, a todo el ancho); desde 768px `src/global.css` (con los `nativeID`) muestra el texto del medio de la barra, agranda el título (38 → 60) y pone los controles en una fila. No se elige el diseño con `useWindowDimensions` porque la página se arma sin saber el ancho y "saltaría" al cargar. En la vista **Lista** todo el encabezado se scrollea junto con las cards (en la web va adentro del `ScrollView`; en el celu es el `ListHeaderComponent` de la `FlatList`), para que en el celu no ocupe media pantalla. En la vista **Mapa** queda fijo arriba, y el panel de filtros tiene `maxHeight: 360` con scroll propio. El pull-to-refresh del celu usa su propio estado (`refrescando`), separado de `loading`.
- **Grilla:** en web, `GrillaFerias` (`src/components/grilla-ferias.tsx`), dentro de una caja de 1440px de ancho máximo centrada (como el encabezado; desde 768px con 32px a los costados, `#lista-ferias` en `global.css`), así en pantallas grandes quedan márgenes vacíos. 1 columna, 2 desde 560px, 3 desde 900px, 4 desde 1280px (según `useWindowDimensions`). Se lee de **izquierda a derecha**: las ferias se reparten en orden y cada una va a la columna más corta en ese momento (con un alto estimado por tamaño: chica 190, normal 360, grande 540), así la 2ª queda a la derecha de la 1ª y las columnas quedan parejas. No usar columnas de CSS (`column-count`): llenan cada columna de arriba a abajo y la 2ª queda debajo de la 1ª. En el celu, `FlatList` de una columna con pull-to-refresh.
- **Card de feria** (identidad "detección", 2026-12-18, `src/components/feria-card.tsx`):
  - Es un link de verdad a la ficha: `<Link href={{ pathname: '/feria/[slug]', params: { slug } }} asChild>` envolviendo el `TouchableOpacity`. En la web queda como `<a href="/feria/...">`, así Google encuentra las fichas y se puede abrir en otra pestaña (Ctrl+clic, ruedita, clic derecho).
  - Contenedor blanco con borde negro de 2px, sin bordes redondeados ni sombra.
  1. **Foto:** 160px de alto (320px si `tamano = 'grande'`, 90px si `'chica'`; mismo ancho siempre para no romper la grilla). Encima, un **recuadro verde** a 12px del borde (como una cámara que "detecta" la feria), con el **barrio** como etiqueta verde arriba a la izquierda y **cuándo abre** abajo a la derecha (negro con letra verde): "● Abre hoy", "Abre mañana" o "Próximo: sábado" (`proximoDia()` en `src/utils/dias.ts`; solo mira el día, no la hora, porque `horario` es texto libre; sin días fijos no aparece). "Hoy" sale de `useFechaDeHoy()` (`src/hooks/use-fecha-de-hoy.ts`): al armar el sitio devuelve `null` y en el navegador la fecha real, así una página armada otro día nunca muestra un día viejo.
  2. **Nombre** en Space Grotesk negrita y mayúsculas (21; 28 en grande; 16 en chica).
  3. **Datos** en Space Mono: "DÓNDE" (dirección; si no hay, el barrio), "CUÁNDO" (días • horario) y "PRECIO".
  4. **Badges** (ver `badges-feria.tsx`) y **estilos** como `#ROPA_POR_KILO` en gris.
  - `chica`: solo nombre, dónde y cuándo (sin "abre hoy", precio, badges ni estilos).
  - **Destacada** (feria del mes): card negra con letras claras, recuadro y etiqueta del barrio en amarillo, y una barra amarilla arriba "● FERIA DEL MES · DIC 2026" (el mes también sale de `useFechaDeHoy`).
  - Sin Instagram ni WhatsApp (se sacaron el 2026-11-20: eran texto que no se podía tocar y la card entera ya lleva a la ficha, donde están como botones). Si la feria no tiene tipos, no queda el espacio vacío de los chips.
- **Ficha de feria (`/feria/[slug]`)** (identidad "detección", 2026-12-18): fondo papel y **barra negra** arriba con "← VOLVER A LAS FERIAS" y el barrio en verde. Desde 900px de ancho, **dos columnas** (foto a la izquierda, datos a la derecha; máx. 1180px); en el celu, una. Se decide con `useWindowDimensions` porque los datos llegan recién en el navegador (el HTML armado solo trae el "cargando"), así que no hay salto. **Foto** 4:3 con borde negro y recuadros de "detección" en %: verde con el nombre, amarillo con los días (si tiene días fijos), la dirección en rosa abajo y "FOTO 1/3" arriba a la derecha (las etiquetas de nombre y días van en un renglón, con "…", y nunca más anchas que su recuadro). Miniaturas de 88×66 (la elegida con borde verde, las demás más claras). A la derecha: nombre en Space Grotesk negrita (52; 34 en el celu, es el `<h1>`), badges y la **ficha técnica** en tabla (BARRIO, DIRECCIÓN, DÍAS con `observaciones_dias` en gris, HORARIO, PRECIO (siempre los 5 "$", con los de la feria en negrita y el resto apagados), ESTILO como `#TAGS` y NOTA con `observaciones` en letra de lectura). Debajo el mapita y los botones INSTAGRAM ↗ (rosa) y WHATSAPP ↗ (verde).
- **Favicon** (2026-12-18): opción "Visor" del boceto: fondo negro, las 4 esquinas verdes del visor de la cámara y el pin rosa al medio, dibujado en una grilla de 32×32 solo con rectángulos (sin letras, que a 16px no se leen). Vive en `assets/images/favicon.png` (512×512) y `app.json` (`web.favicon`) lo apunta; al armar el sitio Expo genera `dist/favicon.ico` con 16, 32 y 48px. El mismo dibujo en 180×180 está en `public/apple-touch-icon.png` (con su `<link>` en `+html.tsx`): es el ícono del acceso directo cuando alguien toca "Agregar a inicio" en el iPhone.
- **Fotos:** se suben a Supabase Storage (bucket `fotos-feria`) **en WebP, máx. 1200px de ancho, calidad ~75** (100–200 KB). Nombre: `<slug>-<n>.webp`, donde 1 = portada. Nunca subir fotos en PNG: pesan 5 a 10 veces más.
- Paleta actual: azul `#3182CE` para acciones/chips activos, grises tipo Tailwind (`#2D3748`, `#4A5568`, `#718096`, `#E2E8F0`).

---

## 6. Entorno Local y Flujo de Despliegue
- **Servidor de desarrollo:** `npx expo start --port 8082` → `http://localhost:8082` (o `w` en la terminal de Expo).
  - En Brave, desactivar los Shields para verificar Firebase Analytics en local.
  - **No prenderlo con `CI=1`** (por ejemplo para correrlo en segundo plano): en ese modo Metro no vigila los archivos y los cambios del código no aparecen hasta reiniciarlo.
  - Si un cambio en el código no aparece en local, apagarlo con Ctrl+C y prenderlo con `npx expo start --port 8082 --clear`, que arma todo de cero. Después recargar con Ctrl+F5.
  - **Es lento a propósito, no sirve para medir velocidad.** Arma cada página en el momento (4–10 s por pedido) y manda ~8 MB de JS sin comprimir. Después de cada cambio en el código recompila todo, y mientras tanto se ve "Cargando ferias desde la nube...", aunque Supabase responde en ~0,2 s. En producción el HTML tarda ~0,2 s y el JS pesa ~0,6 MB comprimido.
- **Probar la velocidad real en local:** `npm run build` (arma el sitio en `dist/`, igual que Vercel) y después `npx expo serve` (normalmente en `http://localhost:8081`).
- **Instalar paquetes:** siempre `npx expo install <paquete>` (no `npm install <paquete>`), para que elija versiones compatibles con el SDK.
- **Publicar a producción (Vercel):**
  ```bash
  git add .
  git commit -m "Descripción clara del cambio"
  git push
  ```
  *(Los warnings de Git sobre `LF` → `CRLF` en Windows son normales.)*

---

## 7. Hoja de Ruta
**Hecho**
- Firebase Analytics en producción (solo MAU).
- Ajuste visual de la home: fondo `#F5F5F7` y cards blancas con radio 12 y sombra sutil.
- Seguridad en Supabase (RLS), verificada el 2026-11-19: la tabla `ferias` tiene RLS activado y una sola política, "Permitir lectura publica de ferias activas" (`SELECT` para `public` con `activa = true`). Desde el 2026-12-01 hay además políticas para el administrador (ver abajo): solo los usuarios de la tabla `admins` pueden ver ferias ocultas y crear, modificar o borrar. `anon` sigue pudiendo solo leer las activas.

- Rutas de detalle `/feria/[slug]` (2026-11-19): columna `slug` en Supabase (obligatoria, única y con formato `minusculas-con-guiones`, chequeado por la base). Una página estática por feria generada en el build. Se borró `detalle.tsx`. Se agregó `vercel.json` con `cleanUrls: true` (sin eso Vercel solo servía `/feria/x.html` y `/feria/x` daba 404 al abrir un link directo). En la ficha, `compra_ropa = null` ya no se muestra.

- Redeploy automático (2026-11-19): las páginas de feria solo existen para los slugs que había al momento del build. Por eso hay un *Database Webhook* en Supabase (`rearmar_sitio_vercel`, tabla `ferias`, Insert/Update/Delete, POST) que llama a un *Deploy Hook* de Vercel (`supabase-ferias`, rama `main`). Cualquier cambio en la tabla rearma el sitio en ~2 minutos. La URL del hook es secreta: vive solo en Supabase, nunca en el repo. Al cargar una feria a mano en Supabase (en vez de usar `/admin`), completar `slug`.
- ESLint configurado (`eslint.config.js`, `eslint-config-expo`) y sin errores (2026-11-19). Ojo con la regla `react-hooks/set-state-in-effect`: dentro de un `useEffect` no llamar funciones que cambian el estado antes de un `await`. Patrón usado: una función que solo trae datos (`pedirFerias()` en `src/hooks/use-ferias.ts`) y el `setState` dentro del `.then(...)`.
- Fotos comprimidas (2026-11-20): las 19 fotos pasaron de PNG/JPG a WebP (de 6,3 MB a 0,9 MB). Las originales siguen en Storage como respaldo: borrarlas cuando se confirme que todo anda bien. Algunas originales son chicas (ej. Monogatari galería 322×441, Misericordia 442×342) y conviene reemplazarlas por versiones más grandes.
- Rediseño de la ficha (2026-11-20): columna centrada de 720px, ver sección 5.
- Globito del mapa con foto y botón a la ficha, y textos escapados (2026-11-20). Ver sección 2.
- La vista de la home (lista/mapa) vive en la URL (`/?vista=mapa`, leída con `useLocalSearchParams` y cambiada con `router.setParams`), no en un `useState`. Así se mantiene al volver de una ficha, al recargar y al compartir el link (2026-11-20).
- Fotos con `expo-image` en la card de la home y en la ficha (foto principal y miniaturas), con `contentFit="cover"` y `transition={200}` (2026-11-20). En la web carga en modo *lazy* por defecto: solo baja las fotos que están por aparecer en pantalla. La foto principal de la ficha usa `loading="eager"`. Usar siempre `Image` de `expo-image`, no el de `react-native`. En el mapa, la foto de cada globito se baja recién en `popupopen`.

- Limpieza del template de Expo (2026-11-20): se borraron la página `/explore`, los componentes, hooks, imágenes y script de ejemplo, la animación de carga con el logo de Expo, y los paquetes sin uso (`react-native-maps`, `expo-symbols`, `expo-glass-effect`, `@expo/ui`, `expo-device`, `expo-web-browser`). README nuevo en español.

- Título, descripción e idioma del sitio (2026-11-20) en `src/app/+html.tsx`. Por ahora todas las páginas, fichas incluidas, comparten el mismo título; falta una imagen para `og:image` (cuando haya logo).

- Sitemap, robots.txt y página 404 propia (2026-11-20). Ver sección 2, Hosting.

- `index.tsx` separado en partes (2026-11-20): badges compartidos, card, mapa (web/celu), hooks de datos y filtros, y encabezado. Pasó de ~830 a ~160 líneas. Ver sección 3.

- **Administrador `/admin`** (2026-12-01), solo web. Login con **Supabase Auth** (email + contraseña; un solo usuario, registro de usuarios nuevos apagado en Supabase). Los permisos están en `supabase/admin.sql` (ya corrido en Supabase): tabla `admins` (sin políticas: solo se toca desde el panel), función `es_admin()` y políticas de `SELECT`/`INSERT`/`UPDATE`/`DELETE` en `ferias` y en `storage.objects` (bucket `fotos-feria`) para quien esté en `admins`. La seguridad está en la base, no en las pantallas. Tiene `noindex` y `Disallow: /admin` en `robots.txt`.
  - Páginas: `src/app/admin/_layout.tsx` (login o "sin permiso" según `useSesionAdmin`, y barra de arriba), `admin/index.tsx` (lista con buscador, "+ Nueva feria" y "Editar") y `admin/feria.tsx` (formulario: `/admin/feria` nueva, `/admin/feria?id=<uuid>` editar; va con `?id=` y no con `[id]` porque el sitio es estático). Componentes en `src/components/admin/`; datos en `src/hooks/use-ferias-admin.ts` y `use-sesion-admin.ts`.
  - Slug automático desde el nombre (`src/utils/slug.ts`), solo en ferias nuevas. Barrios y tipos sugeridos a partir de los ya cargados.
  - Ubicación: botón "📍 Ubicar en el mapa" que busca la dirección en **Nominatim** (OpenStreetMap, gratis, máx. 1 búsqueda por segundo; `src/utils/geocodificar.ts`) y un mapa Leaflet en iframe con el pin rosa arrastrable (`mapa-ubicacion.web.tsx`, con el mismo `SVG_PIN_FERIA` de `mapa-html.ts`). Nominatim no siempre tiene la altura: en ese caso devuelve el medio de la calle y el formulario avisa que hay que mover el pin. Sin barrio puede caer en otra ciudad, por eso no se busca la dirección sola.
  - Fotos (`src/utils/fotos-admin.ts`): se convierten en el navegador a WebP (1200px, calidad 0,75) y se suben al guardar como `<slug>-<n>.webp` con el primer `n` libre (nunca se pisa un archivo). La primera es `foto_perfil`, el resto `fotos`. Quitar una foto o borrar una feria **no** borra los archivos de Storage. Safari no sabe crear WebP y Chrome no abre HEIC: el admin avisa.
  - Borrar pide confirmación y ofrece ocultarla (`activa = false`) en su lugar (`zona-borrar.tsx`). Cada guardado dispara el webhook y rearma el sitio (~2 min).
  - `PRECIOS` y `MODALIDADES` viven en `src/types/feria.ts` (los usan los filtros y el admin). Si se agrega una modalidad al enum de Supabase, sumarla ahí.

**Próximo**
1. **Título y meta tags por feria (SEO y vista previa al compartir):** dejarlo para cuando se actualice a Expo SDK 58, donde los *data loaders* son estables y se usa `generateMetadata()`. En SDK 57 son experimentales (`unstable_useServerDataLoaders`) y `<Head>` cambia en 58.

**Pendientes detectados (sin prioridad todavía)**
- Filtros en la URL (para compartir un link ya filtrado).
- Separar "Tipo" en "A quién va dirigida" (mujer, hombre, unisex) y "Estilo": hoy elegir *mujer + vintage* trae las de mujer **o** vintage.
- **Color de la barra del navegador en el celu** (visto el 2026-12-18): `theme-color` en `src/app/+html.tsx` sigue en `#FFFFFF`, de cuando el encabezado era blanco. Ahora arriba va la barra negra, así que en el celu se ve una franja blanca (la de la hora y la batería) arriba de la negra. Arreglo: pasarlo a `#111111` (`COLORES.negro`). Chrome en Android lo respeta siempre; Safari en iPhone a veces lo ignora y toma el fondo de la página: si sigue blanco, ver ese segundo arreglo. Brian decidió dejarlo para más adelante.
- Personalizar nombre, ícono de la app y splash en `app.json` (siguen los de Expo). El favicon ya está hecho (ver sección 5).
- **Avisos de `npm audit`** (revisado el 2026-12-18, se decidió no hacer nada por ahora): 16 avisos (2 críticos, 9 altos, 5 moderados), ninguno es un riesgo real para el sitio publicado.
  - **Herramientas que solo corren en la compu** (nunca llegan al sitio): `cross-spawn` (ESLint y Expo CLI), `ws`, `semver`, `minimatch` (servidor de desarrollo y Expo), `terser` (comprime el código al armar el sitio), `zod` (ESLint).
  - **Partes de Firebase que no se usan:** `@grpc/grpc-js` (Firestore) y `websocket-driver` (Realtime Database). Solo se usa Analytics; verificado que ese código no está en el JS de `dist/`.
  - **El único que llega al sitio:** `decode-uri-component` (lo usa `expo-router` vía `query-string` para leer las direcciones). Un link armado con `%` raros puede congelar la pestaña de quien lo abre; no roba datos ni afecta a nadie más. Se arregla con `expo-router` 58, o sea al pasar al **SDK 58** (ver "Próximo").
  - **No correr `npm audit fix --force`:** instalaría `expo@52` y `expo-router@58`, versiones que no son del SDK 57, y rompería el proyecto. `npm audit fix` sin `--force` es seguro (sube solo lo que no rompe nada y cambia solo `package-lock.json`) pero gana poco: verificarlo con `tsc`, lint, `npm run build` y el navegador antes de publicar.
  - Al pasar al SDK 58, volver a correr `npm audit` y ver qué queda.

---

## 8. Reglas y Límites de Alcance (Qué NO hacer)
- **No agregar eventos personalizados de Analytics (`logEvent`):** por decisión de producto, alcanza con el conteo automático de MAU.
- **No calcular `aspectRatio` al vuelo (`Image.getSize`):** se descartó para evitar saltos de layout y complejidad. La estandarización de proporciones de imagen queda para más adelante.
- **Compatibilidad multiplataforma:** usar componentes de React Native/Expo y `StyleSheet` para que todo funcione en la web estática y en iOS/Android. Si algo es solo para web, separarlo con `Platform.OS` o archivos `.web.tsx`.
- **Pragmatismo:** nada de sobre-ingeniería; código claro, directo y fácil de mantener.
