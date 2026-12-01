# Depofibra CRM · Reglas de continuidad de diseño

Para cualquier cambio de interfaz en este repositorio, antes de editar CSS o componentes:

1. Consultar [la guía tipográfica CRM v1.0](docs/CRM_TIPOGRAFIA_V1.md) y su [versión canónica de Google Drive](https://docs.google.com/document/d/19Byz0TObklT7JFLi730shQgfcRF0zElNs3bM6evGyHI/edit).
2. Mantener **Plus Jakarta Sans** para titulares y cifras destacadas, **Inter** para texto funcional y solo pesos **400, 500, 600, 700**.
3. Usar la escala compartida en todas las pantallas, con texto informativo no inferior a 12 px e inputs móviles de al menos 16 px. No inventar escalas independientes por pantalla.
4. Si se necesita una excepción, justificarla y registrarla con versión, alcance y aprobación; mantener actualizado Drive y este repositorio.
5. Separar fases de tipografía, colores, espaciado y simplificación informativa. No modificar API, base de datos, permisos ni datos por un retoque visual.
6. V21 es el entorno VPS operativo; la rama V22 y GitHub Pages son **demostración** hasta aceptación y despliegue expreso. No confundir compilación con QA funcional ni usar datos reales hasta cerrar T-097.

Estado 01/12/2026: norma de tipografía **aprobada como criterio por delegación de Dirección**, pero **pendiente de aplicar y validar** en CSS de V22. La documentación anterior sobre estilos debe contrastarse con la versión vigente de Drive.

## Contrato cromático (propuesto · 01/12/2026)

- Consultar antes de crear colores la [guía cromática CRM V1](docs/CRM_PALETA_CROMATICA_V1.md) y su [fuente canónica Drive](https://docs.google.com/document/d/1YGcY2k2t0q_HYOoIUJy-Gdh5EVZfWLF7ZXtn8o-3XW0/edit).
- Identidad corporativa conservada: azul profundo #002D59, azul acción #01488E, claro histórico #EAF2FB. Neutros propuestos: canvas #EEF4F8, panel #F9FCFD, cabecera #F0F6FA y texto #172F46/#354D62/#52697D.
- Estados de CRM deben disponer de fondo suave, texto oscuro y nombre explícito; «Nueva», «Cualificación», «Por presupuestar», «Presupuesto enviado», «Aceptada», «Perdida» y «Seguimiento» tienen correspondencias cromáticas documentadas. No modificar nombres/semántica de backend por estilo.
- Contraste mínimo 4,5:1 para texto normal, no colorear filas enteras, no usar rojo para simple pendiente, no inferir vencimientos, y no crear variaciones arbitrarias por pantalla.
- **ESTADO: propuesta pendiente de validación expresa de Dirección; NO aplicada a CSS ni a VPS.** No reemplazar la paleta actual hasta que se apruebe y se pruebe de forma aislada en V22 GitHub Pages.


## Retícula, márgenes y gradientes — regla transversal (01/12/2026)

- Consultar antes de construir o retocar cualquier pantalla la [guía de retícula, márgenes, espaciado y gradientes v1.0](docs/CRM_RETICULA_ESPACIADO_GRADIENTES_V1.md) y su [original en Drive](https://docs.google.com/document/d/1GkGmDPEZO7GHwOry7T_mkWABSFN2iy6Ojjj8sCOZT-4/edit).
- Dirección pide explícitamente **márgenes, alineaciones y separaciones sistemáticos** para que título, filtros, búsqueda, tablas, paneles y acciones compartan bordes; **también gradientes discretos en fondos**. Son criterios aprobados, no un CSS publicado.
- Unidad base propuesta 4px; espacios 4/8/12/16/20/24/32/40/48px. Márgenes exteriores propuestos 32px ≥1440, 24px portátil, 20px tablet, 16px móvil. Grid 12 columnas, separaciones 16–24px y paneles interiores 16/20/24px según viewport. No inventar cada margen por pantalla.
- Gradientes sugeridos: canvas azulado muy suave, encabezado destacado pequeño y menú azul profundo opcional. **No degradar chips, filas ni controles**; no usar contrastes fuertes ni animaciones; texto siempre accesible.
- Si la guía de paleta v1 dice evitar «gradientes amplios», se refiere a **degradados invasivos o de alto contraste**. Esta directriz posterior pide precisamente un fondo general amplio de transición suave. Es la corrección vigente del criterio, sin aprobar todavía colores exactos.
- Estado: directriz de uso **APROBADA**; valores geométricos y colores de gradient **PROPUESTOS PENDIENTES DE REVISIÓN VISUAL**; implementación técnica de V22 **PENDIENTE**; VPS V21 y datos intactos.


## Índice único y lagunas por resolver (01/12/2026)

- Consultar antes de cualquier nuevo módulo de interfaz el [índice maestro de diseño y pendientes](docs/CRM_SISTEMA_DISENO_INDICE_V1.md), cuya [fuente canónica está en Drive](https://docs.google.com/document/d/1O7RvCAIAJsBU90WRBZx0woKN7AIz-Zvf2HoCd7nHpuU/edit).
- Además de las tres guías ya documentadas, quedan **PENDIENTES de definir y aprobar**: biblioteca de componentes, interacción/feedback y estados, navegación/retorno, jerarquía de información y densidad, iconos/microcopy, pantallas vacías/error/loading, QA accesible/responsive y consolidación de CSS/gestión de versiones.
- No decidir estilos de componentes por improvisación ni declarar aprobadas estas lagunas: registrar decisión con fecha/versión y validar en demo V22 antes de VPS. No introducir datos reales ni alterar reglas de negocio por un diseño.


## Prioridad de réplica de referencias aprobadas (01/12/2026)

**Decisión expresa del propietario — APROBADA como método de trabajo:** diseñar el CRM **pieza por pieza**. Cuando Dirección entregue una captura de referencia para una pieza, **replicar fielmente su composición y patrón visual** (estructura, distribución, proporciones, jerarquía, márgenes y comportamiento visual), adaptando tipografía, colores, escalas/tamaños y detalles al sistema visual Depofibra ya registrado. No sustituir por una reinterpretación genérica ni crear diseños ajenos a la referencia. La captura debe quedar ligada a la pieza/versión que se implemente; no asumir que valida el resto de la plataforma.

**Límite funcional expresamente aprobado:** NO añadir funciones, menús, estados comerciales, flujos ni permisos; NO quitar funciones, campos, apartados o acciones. La adaptación visual debe conservar navegación existente, accesibilidad, responsividad y datos. Si una captura no muestra una función que ya existe, conservarla de forma compatible en vez de eliminarla; antes de un cambio de alcance funcional hace falta nueva decisión expresa de Dirección. No modificar API, base de datos ni VPS por la sola selección de una referencia estética.

**Fase actual:** búsqueda de referencias para MENÚ LATERAL (Pinterest); captura de referencia definitiva NO APORTADA todavía para esta pieza. No hay diseño concreto de menú lateral aprobado, implementación nueva ni despliegue. Próximo paso: Dirección comparte captura y se reproduce en rama V22 con QA visual/funcional antes de proponer publicación.
