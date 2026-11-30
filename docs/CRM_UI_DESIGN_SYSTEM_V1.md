# DEPOFIBRA CRM | Sistema visual transversal v1 (30/11/2026)

**Estado:** reglas de diseño solicitadas por Dirección, implementadas en rama de revisión V9. La revisión visual del resultado completo está **pendiente**. No implica despliegue del CRM real.

## Contrato visual para todas las pestañas

- **Marca:** azul primario `#01488e`, azul oscuro `#002d59`, azul claro `#eaf2fb`. Los estados de aviso/error pueden conservar colores semánticos justificados; la decoración emplea únicamente tonos azules y neutros.
- **Tipografía:** Plus Jakarta Sans (titulares, encabezados de sección, indicadores principales). Inter (texto, menús, botones, tablas, filtros, campos y ayudas).
- **Jerarquía:** titular de página 26px, sección 17px, cuerpo 14px, acciones 13px, texto secundario y etiquetas 12px. En tablas extensas se permite variación de ±1px donde resulte necesaria para mantener legibilidad.
- **Espaciado:** unidades de 4px, 8px, 12px, 16px, 20px y 24px. Emplear primero 8, 16 y 24. No usar márgenes arbitrarios para cada nuevo módulo.
- **Bordes:** controles de 8px de radio, paneles de 12px, 1px sólido `#dfe8f0`. Evitar la línea ornamental azul en la izquierda de las fichas, sombras fuertes, gradientes o tarjetas decorativas sin utilidad.
- **Estados e interacción:** foco visible azul; enlaces con destino real y controles con efecto verificable. Respetar `prefers-reduced-motion` y conservar animación funcional de la barra lateral.
- **Código fuente único:** `src/depofibra-ui-system-v1.css` define tokens y superficies comunes; los módulos deben consumir esas variables. No duplicar reglas a partir de capturas ni añadir fuentes alternativas.

## Contrato del Inicio

El dashboard es una **pantalla de aterrizaje sin scroll vertical** en ordenadores habituales (comprobación automatizada en 1280x720, 1366x768, 1440x900 y 1920x1080). La estructura adapta altura y enseña tres gestiones, dos presupuestos, dos tareas y accesos a los listados completos. Los filtros, la búsqueda y la agenda mantienen navegación funcional. No esconder información sin acceso alternativo.

**Excepción por accesibilidad:** en móviles, tablets, pantallas muy bajas o zoom elevado prima la lectura y el acceso a acciones, permitiéndose scroll vertical en lugar de cortar datos u obligar a letra ilegible.

## Versiones y seguridad

V8 sigue como referencia de revisión previa. V9 deriva de ella sin reconstruir el CRM; se incorpora un CSS transversal y otro CSS especializado en Inicio. Las ramas de diseño no se fusionan en la aplicación real sin aprobación. Las vistas de GitHub Pages deben compilar con `VITE_APP_MODE=demo` y datos exclusivamente ficticios; no tocar PostgreSQL, autenticación, VPS, precios privados ni datos comerciales.

## Criterios técnicos de aceptación

1. Ejecutar tests unitarios, build demo y build real sin despliegue.
2. Ejecutar Playwright E2E en todas las rutas y resoluciones referidas, con comprobación numérica de `scrollHeight - clientHeight` en Inicio.
3. Comprobar rutas, botones, filtros, foco, móvil, y que el cambio de tokens no recorte formularios o tablas de otras pestañas.
4. Publicar una URL aislada de GitHub Pages para revisión humana. La publicación técnica no equivale a aprobación estética ni a puesta en producción.

## Revisión Dirección 30/11/2026 — V11 corporativa (en revisión)

Dirección ha rechazado expresamente la composición en mosaicos de V10, las tarjetas redondeadas, ilustraciones y secciones con apariencia de plantilla generada por IA. La autorización para modificar el color **no** supone aprobar una nueva paleta definitiva. Se propone un diseño editorial empresarial de una sola superficie: fondo blanco, tinta azul grafito, azul Depofibra solo en interacción, contraste y marca, sin fondos de tarjeta en KPIs, sin sombras, gradientes ni decoración.

En Inicio:
- Cabecera de herramienta compacta, saludo y fecha; indicadores de negocio solo con tipografía y reglas verticales.
- Tabla de gestiones comerciales como contenido principal; filtros auténticos y acceso a los registros completos.
- Agenda y borradores como listados junto a la tabla, con una única línea divisoria; tareas y próximo seguimiento en una banda inferior sin tarjetas.
- Objetivo sin scroll vertical de Inicio a 1280×720, 1366×768, 1440×900, 1920×1080; en móvil se permite scroll para preservar legibilidad.
- El sistema global anterior **se conserva** para los demás módulos y no se cambia sin validación; estilos V11 solo en Inicio, sin tocar datos ni API.

**Estados:** requisito de revisión de Dirección = CONFIRMADO; interfaz en rama V11 = IMPLEMENTADO; publicación GitHub Pages = pendiente de CI; aprobación visual de la V11 y producción = PENDIENTE. El prototipo no prueba aprobación estética. 
