# Depofibra CRM · Retícula, márgenes, espaciado y gradientes v1.0

**Fecha:** 01/12/2026. **Directrices aprobadas por instrucción expresa de Dirección:** uniformidad de márgenes/alineaciones en TODAS las pantallas y uso intencionado de gradientes en fondos. **Medidas numéricas y gradientes propuestos por diseño:** pendientes de revisión visual. **Implementación:** pendiente; V22 GitHub Pages actual y VPS V21 NO modificados.

**Fuente canónica de continuidad:** [Manual completo en Google Drive](https://docs.google.com/document/d/1GkGmDPEZO7GHwOry7T_mkWABSFN2iy6Ojjj8sCOZT-4/edit).

La captura aportada por Dirección es referencia de alineación de bordes, ritmo de espacio y compacidad; no se han medido píxeles de CSS a partir de la captura. Conservar [tipografía](CRM_TIPOGRAFIA_V1.md) y [colores/etiquetas](CRM_PALETA_CROMATICA_V1.md) como documentos complementarios.

## 1. Escala única de espaciado (unidad base: 4px)

| Token | Valor | Uso |
| --- | ---: | --- |
| `--crm-space-1` | 4px | Separación micro, título y ayuda inmediata |
| `--crm-space-2` | 8px | Icono y texto, metadatos relacionados |
| `--crm-space-3` | 12px | Controles y elementos del mismo grupo |
| `--crm-space-4` | 16px | Contenido dentro de paneles y formularios |
| `--crm-space-5` | 20px | Padding medio y grupos |
| `--crm-space-6` | 24px | Separación de secciones y paneles |
| `--crm-space-8` | 32px | Margen de página y agrupaciones amplias |
| `--crm-space-10` | 40px | Corte entre zonas mayores, excepcional |
| `--crm-space-12` | 48px | Excepcional, no usar por defecto |

No inventar 13/17/19/27/35px para arreglar puntualmente un componente. Evitar doble padding en padre e hijo. La uniformidad se mide por ejes compartidos, no por que todas las distancias sean iguales.

## 2. Contrato responsive y alineación

| Ventana | Margen interior de página | Espacio entre paneles | Padding de panel |
| --- | ---: | ---: | ---: |
| ≥1440px | 32px | 20–24px | 24px |
| 1024–1439px | 24px | 16–20px | 20px |
| 768–1023px | 20px | 16px | 20px |
| <768px | 16px | 12–16px | 16px |

- El borde izquierdo de título, descripción, filtros, búsqueda y tabla coincide. El de botones Lista/Tablero y el de tablas/paneles coincide a la derecha.
- Grid de 12 columnas en escritorio: paneles 8/4 o 7/5, gaps 20px (24px en pantallas anchas). En tablet/móvil, apilar cuando haya riesgo de ilegibilidad.
- Límite orientativo de contenido habitual 1600px, centrado en pantallas muy anchas. Tablas densas pueden necesitar ocupar ancho útil; nunca truncar datos importantes sin mecanismo para verlos.
- Sección tras H1 20–24px; subtítulo bajo H1 4–8px; título de panel a contenido 16px; filtros 8–12px; filas de tabla mínimo orientativo 56px y autoaltura para segunda línea.
- Controles 40px de alto, búsqueda/select 42–44px cuando proceda, filtros 36px; icono 16–18px con 8px de separación. **Tipografía se rige exclusivamente por el sistema tipográfico.**
- Radio de controles/chips 8px, paneles 12px. Bordes finos; no recrear espaciado con sombras.

## 3. Gradientes permitidos y tokens propuestos

**Norma aprobada:** usar gradientes **suaves y estáticos** como recurso de identidad relacionado con agua. No son obligatorios en cada tarjeta. Máximo un gradiente de fondo general por pantalla y opcionalmente uno en un bloque destacado de dimensión contenida.

```css
:root {
  --crm-gradient-canvas: linear-gradient(120deg, #EEF4F8 0%, #E6F1F8 58%, #F4F9FC 100%);
  --crm-gradient-feature: linear-gradient(110deg, #E5F0F7 0%, #D7EAF5 100%);
  --crm-gradient-sidebar: linear-gradient(180deg, #002D59 0%, #063C6B 100%);
  --crm-background-solid: #EEF4F8;
}
```

- **Canvas:** gradiente claro suave como fondo de la zona central, fallback sólido `#EEF4F8`.
- **Cabecera breve / bloque prioritario:** gradiente azul muy ligero con texto sólido `#172F46`. Evitar un banner oscuro sobredimensionado.
- **Sidebar:** opcional, de azul corporativo profundo a una variante cercana. Si disminuye el contraste, usar azul profundo plano.
- **NO** utilizar degradados en chips, etiquetas de estado, errores, tablas, formularios ni botones ordinarios. No animar, no incorporar brillos ni añadir varias capas de textura.
- El texto debe conservar al menos 4,5:1 de contraste sobre todos los puntos del gradiente. Probar zoom 200%, accesibilidad de teclado y modo contraste aumentado.

**Resolución del aparente conflicto anterior:** la guía cromática v1.0 desaconsejaba «gradientes amplios» para evitar decoraciones invasivas. La instrucción más reciente de Dirección autoriza específicamente **gradientes de fondo amplios pero sutiles**. Se sigue evitando un gradiente intenso/de alto contraste, pero no el suave de fondo aquí propuesto.

## 4. Misma geometría en todos los módulos

- **Inicio:** título, prioridades, tareas y calendario sobre ejes coherentes; ninguna tarjeta independiente adopta un margen distinto.
- **Solicitudes/Oportunidades:** título y filtros/búsqueda/tabla alineados; el selector Lista/Tablero comparte el margen derecho. Un único color de estado por fila.
- **Detalle:** encabezado, pestañas y bloques de información alineados; grid 7/5 u 8/4 según función; colapsar el detalle secundario si es conveniente sin ocultar datos.
- **Presupuestos/Pedidos/Clientes:** mismas distancias de componentes, elementos de acción, formularios y tablas.
- **Agenda/Catálogo/Informes/Fábrica:** respetar los tokens y ejes; si un módulo requiere excepción, documentar por qué, fecha, antes/después y decisión.

## 5. Gobierno y comprobaciones

Fases separadas: (1) aplicar tipografía v1.0, (2) validar y aplicar paleta cromática, (3) aplicar retícula/gradientes, (4) revisar densidad y estructura. No aplicar una nueva capa CSS por encima de docenas de reglas contradictorias sin revisión de precedencia.

Revisión visual y funcional obligatoria en 1440×900, 1280×800, 1024×768, 768×1024, 390×844 y zoom 200 %. Comprobar alineación de bordes, ausencia de saltos/desbordamiento, scroll interno innecesario, contraste y funcionalidad existente.

**Estados de forma inequívoca:** criterio de coherencia y uso de gradientes **APROBADO como directriz** por Dirección; **medidas y paradas de gradientes PROPUESTAS para QA**; **CSS no implementado ni publicado**; VPS V21 conservado. Este documento no aprueba la paleta cromática v1.0, que mantiene su propio estado.

**Siguiente paso:** cuando toque implementar, aplicar tokens centralizados y revisar primero en demo V22, solicitar aceptación visual y no modificar VPS hasta autorización.
