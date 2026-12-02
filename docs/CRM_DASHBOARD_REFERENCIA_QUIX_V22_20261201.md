# Depofibra CRM · Dashboard V22 basado en referencia visual (01/12/2026)

**Estado:** IMPLEMENTADO EN RAMA DEMO · PENDIENTE DE VALIDACIÓN VISUAL DE DIRECCIÓN. NO APROBADO PARA VPS.

## Referencia y alcance

Dirección aportó una captura de un dashboard Quixotic en tonos claros, con cabecera redondeada, saludo grande, tarjetas en tres columnas, gráfica central y tabla inferior. Encargo: «Hazla así a ver como queda».

Se reutiliza la composición visual con identidad Depofibra (#01488e, #002d59, grises claros, Plus Jakarta Sans/Inter), sin trasladar pagos, saldos, nombres de terceros ni cifras inventadas. La navegación lateral y la barra superior existentes se mantienen; la barra superior se presenta como cápsula blanca en Inicio.

## Propuesta implementada

- Bienvenida grande con fecha y atajo a la agenda.
- Búsqueda global ya existente.
- Tarjeta azul de oportunidades abiertas, nuevas y con seguimiento; segunda tarjeta de pendientes de presupuesto.
- Gráfica de oportunidades registradas por mes con fechas de entrada reales, sin valores de muestra fabricados en código; en la demo se ven únicamente datos ficticios ya existentes.
- Tarjeta de presupuestos con conteos del CRM y línea mensual derivada de fechas reales de registros, sin graficar ingresos o balances no verificados.
- Lista existente de oportunidades recientes y por atender, con sus enlaces, estados y fechas.
- Calendario interactivo existente con navegación mensual, tareas y enlace a la agenda.
- Diseño responsive que reorganiza columnas y permite desplazamiento vertical cuando no cabe todo.

Archivos: `src/pages/Dashboard.tsx`, `src/crm-dashboard-quix-v22.css`, `src/main.tsx`. Rama: `feat/crm-v22-estudio-ux-20261201`; PR#128 sigue DRAFT.

## Límites operativos

Este diseño solo afecta al Dashboard de demostración V22 en GitHub Pages; no cambia API, CRM V21 del VPS, PostgreSQL, SMTP, permisos, sidebar funcional, clientes ni web comercial pública. Sin nuevos estados ni oportunidades reales.

**Pendiente:** pruebas de CI/Pages del último commit, revisión visual real a 1440/1280/1024/768/390 y zoom 200%, comprobar clics, búsqueda, calendario y contraste, aprobación o correcciones del propietario. No hacer merge ni desplegar al VPS sin autorización.

Fuente original: imagen facilitada directamente por Dirección en la conversación de diseño UX/UI del 01/12/2026.

## Segunda iteración de fidelidad y ajuste a pantalla · 01/12/2026

**Corrección expresa de Dirección:** la primera adaptación resultó demasiado genérica y con desplazamiento vertical; se solicita mayor fidelidad en retícula/proporciones y que todo el Dashboard entre en la pantalla de escritorio.

**Realizado en código de desarrollo:** se ajusta `src/crm-dashboard-quix-v22.css` mediante el bloque identificador `REG-CRM-V22-QUIX-FIT-20261201`: fondo gris neutro, cabecera blanca cápsula de altura reducida, saludo sin rótulo superfluo, controles discretos, distribución compacta de tres columnas superiores y dos inferiores, tarjeta de valor azul Depofibra, gráfica y textos contenidos, lista de cinco oportunidades y calendario en tarjetas sin bordes pesados. Para escritorios >=1000 px y >=690 px de alto el Dashboard usa cuadrícula proporcional dentro de viewport y scroll general desactivado; para móviles, tablets estrechas, poco alto o zoom alto se conserva scroll vertical por accesibilidad y para evitar recortes. Se corrige específicamente el antiguo salto a dos columnas de 1000–1100 px. No se usa `:nth-child(n+5) {display:none}`: los cinco registros permanecen disponibles.

**Estado:** propuesta implementada en PR#128 DRAFT, pendiente de evaluación visual de Dirección. No se ha tocado el VPS V21 ni las rutas/roles/datos del CRM. Confirmar CI, Pages, QA de scroll real en navegador y accesibilidad antes de considerar validada la interacción a todos los tamaños.

## Tercera iteración: fluidez e interacciones (01/12/2026)

**Solicitud expresa de Dirección:** el Dashboard V22 se percibe «super estático y básico»; hacer la misma composición más moderna mediante animaciones, hover y fluidez.

**Implementado solo en demo:** capa `REG-CRM-V22-MOTION-20261201` al final de `src/crm-dashboard-quix-v22.css`, y dos atributos de presentación en `src/pages/Dashboard.tsx` para mostrar el valor real del mes al pasar por una barra y animar el cambio de mes del calendario. Entradas discretas escalonadas (48 centésimas de segundo), barras del gráfico con crecimiento progresivo, línea de presupuestos dibujada una vez, transiciones moderadas en tarjetas y botones, hover con elevación de 1–2px, indicador de desplazamiento en filas y respuesta suave del calendario. Se aplica `@media (hover: hover) and (pointer: fine)` para no simular hover pegajoso en pantallas táctiles y `prefers-reduced-motion: reduce` para desactivar movimiento. Los datos visibles siguen calculados de los registros existentes; no hay cifras inventadas ni cambios de navegación o almacenamiento.

Se añade la prueba estática `tests/unit/crm-dashboard-motion-v22.test.mjs` para proteger el alcance, el diseño sin scroll y las rutas existentes.

**Estado:** propuesta de diseño implementada en PR#128 DRAFT; publicación de demo y comprobación técnica a confirmar; QA visual y aceptación por Dirección pendientes. No afecta al VPS V21 ni a permisos, base de datos, comunicaciones o clientes reales.


## Cuarta iteración: Dashboard esencial en vivo · 01/12/2026

**Instrucción expresa de Dirección:** no entregar otra imagen. Montar la última referencia directamente en el entorno interactivo. Mantener bienvenida, fecha, hora, una única gráfica útil con periodo diario/semanal, indicadores comerciales, oportunidades recientes, calendario y presupuestos; mejorar el tamaño de lectura y encajar en una pantalla de escritorio sin hacerlo recargado.

**Realizado en código de la rama V22 (PR #128 DRAFT):**
- Dashboard.tsx: abandona la retícula 3+3 con varias mini-gráficas y la sustituye por dos módulos superiores («Resumen comercial» con 4 KPIs reales y «Entradas de oportunidades» con UNA gráfica de barras) y tres inferiores (lista existente, calendario interactivo existente y resumen de presupuestos SIN gráfica). KPI: oportunidades abiertas, nuevas entradas del día, pendientes de presupuestar y seguimientos con fecha de hoy o vencida. Presupuestos: registrados, enviados y restantes. No inventa ingresos, importes, porcentajes ni estados.
- Fecha y reloj local con refresco cada 30 segundos. Selector de gráfica «Últimas 8 semanas / Últimos 8 días». La agrupación utiliza las fechas de oportunidad guardadas en el CRM, sin simulación de crecimientos. Muestra 0 cuando el dato es 0. La búsqueda real, campana, acceso de nueva oportunidad y las demás rutas no cambian.
- CSS añadido «src/crm-dashboard-essentials-v22.css» y cargado desde main.tsx antes de la capa editorial V22 (la norma de test exige que siga siendo la última). Paneles claros, tipografía legible y efectos hover sobrios, prioridad a ocupar una sola pantalla en escritorio suficientemente ancho/alto; en móvil, zoom o ventanas reducidas se permite scroll para no ocultar nada.
- Actualizadas pruebas estáticas en tests/unit/crm-dashboard-smart-v22.test.mjs y crm-dashboard-motion-v22.test.mjs conforme al nuevo layout.

**Alcance y estados:** PROPUESTO / código implementado en la rama de desarrollo. PUBLICADO SOLO DEMO cuando el workflow de GitHub Pages de su commit resulte SUCCESS; en todo caso es una vista de datos ficticios del entorno de desarrollo, no un panel conectado a la base real. QA visual multi-resolución y aprobación expresa PENDIENTES. PR#128 sigue DRAFT, sin merge, sin cambios VPS V21, base de datos, emails, permisos o web comercial pública.

**Continuidad:** pedir feedback sobre tamaño de la lista, calendario y métricas. Si no cabe a determinado alto o zoom, permitir desplazamiento antes que reducir tipografía o esconder datos.


## Quinta iteración: referencia «Inventory» con bloques 1, 2 y 3 · 02/12/2026

**Orden expresa de Dirección:** tomar como nueva referencia la captura Inventory marcada en rojo. Mantener el Dashboard real del CRM en una prueba aislada, no generar imagen. Distribuir:
1. **Cuatro KPIs rápidos en una fila:** oportunidades en estado «Nueva», presupuestos registrados, clientes y pedidos (datos de la demo, enlazados a sus secciones).
2. **Gráfica principal a la izquierda:** evolución de entradas de oportunidades registrada por fechas reales, línea suavizada y área tenue, filtro interactivo 8 semanas / 30 días / 6 meses, tooltip por punto. Se reproduce la composición de la referencia sin simular importes, stock ni ingresos.
3. **Derecha:** últimas oportunidades **ordenadas cronológicamente por entrada**, con contacto, producto, estado, fecha y enlace a ficha. No priorizar las antiguas como hacía la vista anterior.
4. **ELIMINAR** toda la fila inferior anterior: calendario, seguimientos, resumen independiente de presupuestos y demás paneles; no quedan montados ni ocultos por CSS.

**Acabado visual:** conserva sidebar, cabecera con controles independientes, bienvenida, fecha/hora y botón de nueva oportunidad; tarjetas superiores horizontales, primera oscura y tres claras. Dos paneles grandes inferiores, líneas suaves, hover discreto y textos legibles. Se redondea **la esquina superior izquierda del contenedor principal** del Dashboard para reproducir la captura de la app. Sin scroll general en escritorio alto y ancho; en pantallas bajas o con zoom puede aparecer desplazamiento para no truncar contenido.

**Archivos vigentes de esta propuesta:** src/pages/Dashboard.tsx; nuevo src/crm-dashboard-inventory-v22.css; src/main.tsx; tests/unit/crm-dashboard-smart-v22.test.mjs y crm-dashboard-motion-v22.test.mjs. Los CSS históricos siguen en el repositorio para reversión, pero la última capa específica Inventory controla el Dashboard. Se conserva crm-estudio-ux-v22.css como última importación según tests transversales. No cambiar otros apartados.

**Estado:** IMPLEMENTADO SOLO EN CÓDIGO de \`feat/crm-v22-estudio-ux-20261201\` / PR#128 DRAFT; publicación de preview, QA visual multiresolución y aprobación expresa por Dirección **PENDIENTES** hasta pruebas del último commit. Ningún cambio en VPS V21, main, API, base de datos, permisos ni datos comerciales reales.

**Siguiente paso:** abrir la demo, evaluar tamaño/proporciones y corregir si Dirección lo pide. No consolidar o publicar en VPS sin autorización.


## Sexta iteración: fidelidad de la primera fila KPI · 02/12/2026

**Nueva corrección expresa de Dirección:** «No estás generando correctamente las secciones. Vamos a generarlas de una en una. Analiza a fondo la captura para verla en detalle y replicarla correctamente». Captura 432×93 píxeles facilitada por Dirección, con cuatro tarjetas KPI. La referencia fue ampliada 4× solo para inspección, sin inferir letras o cifras ilegibles como datos del negocio.

**Interpretación visual corroborada:** cuatro tarjetas a igual altura y espacio estrecho; primera grafito #262628, etiqueta y cifra blancas, icono lima con halo, flecha diagonal circular; segunda blanca, icono neón lima, cifra principal a la izquierda; tercera blanca con semicírculo lima integrado en la mitad derecha; cuarta blanca con semicírculo rosa. Las cuatro llevan una zona inferior de etiqueta pequeña. No hay un panel superior común ni cuatro tarjetas idénticas.

**REALIZADO SOLO PRIMERA SECCIÓN:** JSX modificado únicamente para la fila KPI de src/pages/Dashboard.tsx; CSS nuevo delimitado por REG-CRM-V22-KPI-REFERENCE-0212 al final de src/crm-dashboard-inventory-v22.css. Se mantienen los cuatro productos comerciales aprobados: oportunidades nuevas, presupuestos, clientes, pedidos. Datos usados: oportunidades estado «Nueva»; presupuestos totales y enviados; clientes totales y clientes con \`customerId\` explícito en pedidos; pedidos totales y pedidos con estado de fábrica \`Entregado\`. Los arcos representan proporciones calculadas, no crecimientos especulativos. Sin inferencia de vinculación de clientes por nombre. Hover de 2px y foco visible; tablet/móvil usa 2 columnas.

**NO TOCADO EN ESTA ITERACIÓN:** gráfica de la zona 2, tabla de oportunidades de la zona 3, navegación, cabecera, CRM de producción, API, datos y permisos. Se añade tests/unit/crm-dashboard-kpi-reference-v22.test.mjs y se adapta la prueba heredada que exigía el literal antiguo «En estado Nueva».

**Estado:** PROPUESTO / IMPLEMENTADO EN CÓDIGO de la rama feat/crm-v22-estudio-ux-20261201, PR #128 DRAFT; publicación de prueba y QA visual aún pendientes en el momento de registrar esta nota. Siguiente: verificar último workflow GitHub Pages, confirmar DOM publicado y solicitar valoración de Dirección sobre **solo** las cuatro tarjetas.


## Séptima iteración: zonas 2 y 3 según Inventory, ajuste sin scroll · 02/12/2026

**Solicitud expresa de Dirección:** replicar el gráfico de evolución y la tabla de oportunidades de la referencia Inventory adjunta, manteniendo el estilo de las cuatro tarjetas ya validables y el nuevo menú lateral; hacer que, en la medida posible, el contenido entre en la ventana del portátil sin scroll general.

**Referencia analizada:** izquierda: panel blanco, título pequeño superior, leyenda en verde lima, curva suavizada verde pálida con área de relleno casi imperceptible, guías tenues y tooltip flotante oscuro con cifra verde; controles inferiores discretos con pestaña activa grafito. Derecha: panel blanco, subtítulo, fila de pestañas con activa grafito y tabla con separadores finos, datos organizados en columnas y contacto con avatar. Se evita copiar los datos financieros/stock de la muestra (no son de Depofibra).

**Implementado en V22:**
- \`src/pages/Dashboard.tsx\` mantiene exclusivamente cuatro KPIs, una gráfica y una tabla. La gráfica \`ActivityLine\` sigue trabajando con las fechas reales de recepción/creación de oportunidades, sin importes ni crecimientos inventados. Recibe leyenda «Entradas registradas», línea lima tenue con área degradada y marcadores, tooltip oscuro en el punto enfocado y selector al pie «8 semanas / 30 días / 6 meses»; se puede interactuar con ratón o teclado.
- \`LatestOpportunities\` conserva orden cronológico descendente y acceso a expediente. Añade filtros reales de estado «Todas / Nuevas / Por presupuestar / Seguimiento / Cerradas» que cambian las filas visibles. Muestra contacto, producto, estado y entrada; máximo siete registros en el panel para no saturar. Si hay más, el listado general sigue accesible.
- La capa específica \`REG-CRM-V22-CHART-TABLE-FIT-0212\` al final de \`src/crm-dashboard-inventory-v22.css\` sustituye alturas/padding de las zonas 2 y 3 sin tocar la navegación ni las tarjetas. Fondo blanco, jerarquía legible, pestañas suaves, líneas verdes y tabla más compacta.
- **No-scroll razonable:** para escritorio ancho ≥1100 px y navegador con alto útil ≥600 px el área principal distribuye bienvenida, cuatro tarjetas y dos módulos en una sola pantalla. La tabla puede tener scroll **interno** si hay más filas de las que caben. Para alturas inferiores, zoom o móviles se permite scroll de página antes que recortar registros o hacer ilegibles los textos. Ajuste extra de arco de las tarjetas en portátiles bajos para evitar solape.
- Prueba nueva \`tests/unit/crm-dashboard-inventory-chart-table-v22.test.mjs\` que protege la fuente real de los datos, los filtros, el enlace a fichas, el comportamiento de teclado y la ausencia de scroll de página en escritorio compatible.

**Alcance:** solo demo en rama \`feat/crm-v22-estudio-ux-20261201\` y PR #128 DRAFT; sin cambio en main/VPS V21, permisos, API, BD ni datos de clientes reales. **Estado:** implementado; pendiente del resultado final de GitHub Actions/Pages y aceptación visual de Dirección. No implica aprobación del diseño final ni despliegue operativo.

**Próximo paso:** confirmar la publicación de la demo, inspeccionar DOM y validación visual/responsive cuando sea posible; Dirección decidirá si ajustar densidad o tamaño de los módulos.


## Octava iteración: legibilidad y hover integral de la gráfica · 02/12/2026

**Corrección expresa de Dirección:** el Dashboard V22 se ve comprimido y demasiado blanco; la bienvenida ocupa altura, las oportunidades muestran demasiados registros, la gráfica presenta permanentemente el globo «1 entrada», se ve borroso/deformado y el hover solo funciona sobre puntos. Pide **aplicar y desplegar directamente**, sin explicaciones de diseño.

**Ejecutado únicamente en la rama V22 / PR#128 DRAFT:**
- \`src/pages/Dashboard.tsx\`: se elimina el subtítulo de la bienvenida; se mantiene saludo, fecha/hora. La tabla de oportunidades conserva el filtro y el orden cronológico pero su lista ahora admite hasta 20 resultados internos y muestra solo unas cuatro filas a la vez con scroll dentro del panel; se retira el código identificador secundario bajo los contactos para disminuir ruido visual.
- \`ActivityLine\`: el tooltip SVG oscuro incrustado —cuyo texto se deformaba con \`preserveAspectRatio="none"\`— se **sustituye por un tooltip HTML nítido** que se renderiza únicamente al pasar el ratón o enfocar un punto de la gráfica. El contenedor completo \`inventory-chart-stage\` escucha \`onMouseMove\` y calcula el intervalo más cercano a la posición horizontal; la guía vertical y el punto aparecen solo durante la interacción, y el tooltip se recoloca por encima o por debajo para no recortarse en los extremos. Se conservan controles de intervalo, navegación y datos basados en las fechas reales del CRM demo. La línea SVG ya no anima la longitud de trazo, eliminando el efecto visual de borrosidad durante su carga.
- \`src/crm-dashboard-inventory-v22.css\`: nueva capa \`REG-CRM-V22-READABILITY-HOVER-0212\` con fondo exterior azul/gris suave #e9eef2, tarjetas blanco-grisáceas #f6f9fa, bordes y sombras más perceptibles sin exceso, cabecera de 43 px, paneles menos planos, tooltip HTML con fuente Inter legible y tabla con \`max-height:206px; overflow-y:auto\`. Se mantiene el diseño sin scroll **general** en el tamaño escritorio compatible; si faltan dimensiones, prevalece la accesibilidad y el scroll de página permitido.
- Pruebas heredadas actualizadas al tooltip HTML y a 20 resultados internos. Test específico \`tests/unit/crm-dashboard-ux-feedback-v22.test.mjs\` para asegurar hover integral, ausencia de etiqueta permanente y scroll interno.

**ESTADO:** cambios IMPLEMENTADOS EN CÓDIGO DE DEMO. Pendiente de comprobar el último workflow GitHub Pages, revisar DOM publicado, QA visual real en el portátil de Dirección y aceptación expresa. **No se ha cambiado** VPS V21, main, API, BD, usuarios reales, precios ni permisos. Sin compras o créditos nuevos.


## Novena iteración: espacio, paleta azul y fecha/hora · 02/12/2026

**Corrección expresa de Dirección:** la última captura muestra cuatro KPIs sin aire, saludo demasiado cerca de la parte superior y de la primera tarjeta, fecha/hora en dos pastillas genéricas, tabla de oportunidades con una franja vacía bajo cuatro filas (a pesar de más registros) y colores verde lima/rosa que no casan con la identidad visual. Dirección pide aplicar y desplegar directamente la modificación en https://juanjogamero.github.io/depofibra-crm/ux-v22/ .

**Implementado solamente en rama demo** \`feat/crm-v22-estudio-ux-20261201\` / PR #128 DRAFT:
- \`src/pages/Dashboard.tsx\`: fecha/hora ahora comparten un módulo de información con iconos de calendario/reloj, etiquetas y fecha completa; actualización del reloj cada 30 segundos permanece. Gráfica de oportunidades y arcos KPI cambian a tonos azules de marca. Los conteos de oportunidades/clientes/pedidos/presupuestos siguen procediendo de los datos existentes del CRM demo; no se crean fichas o contactos ficticios.
- Nueva capa aislada \`REG-CRM-V22-BRAND-AIR-20261202\` al final de \`src/crm-dashboard-inventory-v22.css\`: fondo #eaf2fb, titulares azul oscuro #002d59, acentos #01488e, secundarios azules suaves; radios, márgenes y sombras equilibrados en paneles. Saludo y fecha/hora disponen de más espacio arriba, abajo y entre elementos. Cuatro tarjetas KPI mantienen una fila de escritorio y el azul corporativo sustituye al verde y rosa de la referencia.
- **Corrección de franja vacía:** se elimina el antiguo límite de \`max-height:206px\` de la lista; \`.inventory-list-rows\` ahora consume el alto libre del panel, con filas de altura flexible y \`overflow-y:auto\` cuando hay demasiadas oportunidades. El listado sigue ordenado por fecha, filtrable y enlazado a fichas. Ninguna oportunidad artificial se añade para «rellenar».
- El layout del escritorio compatible mantiene tres filas (bienvenida; cuatro KPIs; gráfica + oportunidades) y scroll solo interno en tabla si es necesario. Para alturas reducidas, zoom y móviles sigue permitiendo desplazamiento de página en lugar de recortar registros.
- Prueba nueva \`tests/unit/crm-dashboard-brand-air-v22.test.mjs\` para paleta, fecha/hora y comportamiento de lista.

**Estado:** PROPUESTO / IMPLEMENTADO SOLO EN CÓDIGO V22. La publicación y CI del último HEAD han de verificarse, así como una evaluación visual/hover en navegador y la aceptación de Dirección. No hay merge, aprobación de producción, cambios en VPS V21, BD, API, permisos, clientes reales ni gasto.

**Siguiente paso:** comprobar el workflow GitHub Pages y la demo publicada; recoger correcciones visuales del propietario antes de considerar aprobada la fase.


## Décima iteración: aire y estructura real de tarjetas · 02/12/2026

**Corrección expresa de Dirección:** la tarjeta «Clientes» sigue teniendo cifra, indicador circular y pie demasiado juntos; pide corregir márgenes y fatiga visual en **todos los módulos pertinentes** del Dashboard. Confirmado que la demo V22 es la superficie de revisión. No solicitar diseño por texto ni generar imagen; hacer cambios y desplegar para valoración.

**Hallazgo técnico:** la fila KPI V22 utilizaba un medidor semicircular con \`position:absolute\` y \`top\` fijado en varias capas CSS, a la vez que la tarjeta forzaba alturas compactas. Esto hacía que el porcentaje y el pie se acercaran o superpusieran. Añadir solo márgenes sin corregir la estructura no resolvía el problema.

**Implementado en rama V22 / PR#128 DRAFT:**
- \`src/pages/Dashboard.tsx\` crea contenedor estructural \`inventory-metric-body\` dentro de cada una de las cuatro tarjetas. En las tarjetas Clientes y Pedidos engloba **valor y medidor** en el mismo flujo flex; el medidor deja de depender de posicionamiento absoluto. Los cuatro pies permanecen bajo la fila de contenido y separados por un borde discreto.
- \`src/crm-dashboard-inventory-v22.css\`: se incorpora bloque versionado \`REG-CRM-V22-SPACING-SYSTEM-20261202\`. Aumenta el respiro entre bienvenida y tarjetas, entre los cuatro KPI y entre gráfica y tabla. Tarjetas de altura controlada, icono/flecha arriba, cifra y gauge en fila central, pie con padding y separación real. Ajusta cabecera, fecha y hora, filtros, cabeceras, filas y controles inferiores de ambos módulos para una lectura más clara con la paleta azul aprobada.
- **Responsive sin datos recortados:** a partir de 1200 px de viewport y 600 px de alto útil se mantiene la retícula 4 KPI + 2 módulos con scroll interno de oportunidades. Por debajo de 1200 px se muestran KPI 2×2 y puede aparecer desplazamiento general (antes que comprimir tipografía); por debajo de 620 px las tarjetas pasan a una columna. Se respeta \`prefers-reduced-motion\`.
- Nuevo test \`tests/unit/crm-dashboard-spacing-system-v22.test.mjs\` que exige estructura interna en las cuatro tarjetas, separación de pie/medidor, rejilla adaptable, preservación de gráfica, tabla, rutas y colores corporativos.

**Estado:** IMPLEMENTADO EN CÓDIGO DE LA DEMO; comprobación CI/Pages y verificación de URL pendientes al escribir esta entrada. Sin modificación de VPS V21, main, API, BD, pedidos o contactos reales. Pendiente aprobación visual expresa de Dirección. Continúa PR#128 DRAFT, sin mezcla con producción.


## Undécima iteración: fecha sin contenedor, neutralidad y estados escasos · 02/12/2026

**Corrección expresa de Dirección:** las capturas posteriores al rediseño muestran: (1) fecha y hora como una caja excesiva; quiere composición minimalista sin marcos; (2) saturación de azul en el fondo, tarjetas y tabla; (3) indicadores KPI aún con jerarquía demasiado apretada; (4) tabla de oportunidades genérica y demasiado azul; (5) al filtrar a una sola oportunidad, su fila se estira hasta llenar todo el panel, y en cero registros aparece un bloque vacío muy grande. Pide ver cambios en la misma URL de demo V22, sin maquetas ni explicaciones prolongadas.

**Realización técnica — aislada en V22:**
- \`src/pages/Dashboard.tsx\` cambia el módulo de fecha/hora por **dos elementos \`time\` tipográficos** y separador simple; se quitan las cajas/etiquetas/iconos. La hora continúa actualizándose. \`LatestOpportunities\` añade clase \`is-sparse\` cuando el filtro devuelve 0 o 1 resultados; sin modificar filtros, registros, orden cronológico ni enlaces.
- \`src/crm-dashboard-inventory-v22.css\`: nueva capa \`REG-CRM-V22-NEUTRAL-DETAIL-20261202\`. Fondo general gris casi blanco \`#f4f5f6\`, paneles blancos, bordes y sombras neutros discretos, manteniendo el azul \`#002d59\` solo en KPI primario y \`#01488e\` como acento interactivo. Las cuatro tarjetas reciben separación vertical entre icono, etiqueta, cifra y pie, colores secundarios grisáceos, medidores en flujo con tamaño moderado. Fecha y hora no tienen fondo, borde, iconos ni sombra.
- Tabla \`Últimas oportunidades\`: se retiran los rellenos azulados y filas alternas, sustituyéndolos por filas blancas, divisores horizontales suaves, encabezados sobrios y pestañas activas mediante línea inferior azul corporativa. Las etiquetas de estado son de baja saturación.
- Los registros de la tabla **nunca se estiran** por flex; cuando hay cero o una oportunidad filtrada, el panel derecho usa altura natural \`is-sparse\`, la única fila conserva 56 px y el mensaje vacío se presenta de forma compacta. El panel de gráfica puede seguir alto, pero no queda una franja azul gigante en la tarjeta de oportunidades. Con varios registros permanece scroll interno.
- Se actualiza la prueba de fecha en \`tests/unit/crm-dashboard-brand-air-v22.test.mjs\`, y se crea \`tests/unit/crm-dashboard-neutral-polish-v22.test.mjs\` para fecha tipográfica, superficies neutras y filas escasas.

**Estado:** IMPLEMENTADO SOLO EN CÓDIGO de \`feat/crm-v22-estudio-ux-20261201\` / PR#128 DRAFT; publicación de último HEAD y aceptación visual pendientes hasta comprobar el workflow Pages. Sin cambios en producción VPS V21, main, API, BD, usuarios, precios ni datos; sin gasto.
