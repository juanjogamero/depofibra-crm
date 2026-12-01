# Depofibra CRM · Sistema tipográfico transversal

**Versión:** 1.0 · **Fecha:** 01/12/2026  
**Estado de decisión:** APROBADO COMO ESTÁNDAR DE TRABAJO POR DELEGACIÓN DE DIRECCIÓN.  
**Estado de implementación:** PENDIENTE de aplicar y validar en V22. La V21 del VPS no cambia por este documento.  
**Fuente canónica en Drive:** [Sistema tipográfico transversal v1.0](https://docs.google.com/document/d/19Byz0TObklT7JFLi730shQgfcRF0zElNs3bM6evGyHI/edit)

## Decisión

La captura que Dirección aportó el 01/12/2026 es referencia de **proporciones, compacidad, escala y equilibrio**; no permite identificar de modo fiable la fuente original ni recuperar medidas CSS exactas. Se conserva la pareja corporativa establecida:

- **Plus Jakarta Sans** para titulares, secciones y métricas destacadas.
- **Inter** para texto funcional, formularios, navegación, tablas, botones, chips y estados.
- No introducir terceras familias ni pesos aleatorios.
- No confundir la adopción de este estándar con su implantación actual: V22 contiene capas CSS heredadas que aún deben normalizarse.

## Escala obligatoria para todas las pantallas

| Uso | Familia | Tamaño | Peso | Interlínea |
| --- | --- | ---: | ---: | ---: |
| H1 de pantalla | Plus Jakarta Sans | 26px | 700 | 32px |
| Mensaje principal de Dashboard | Plus Jakarta Sans | 20px | 700 | 28px |
| H2 de tarjeta/panel | Plus Jakarta Sans | 15px | 700 | 22px |
| H3 de subsección | Plus Jakarta Sans | 14px | 600 | 20px |
| Métrica importante | Plus Jakarta Sans | 23px | 700 | 29px |
| Párrafo / texto base | Inter | 14px | 400 | 21px |
| Cliente, producto o dato principal de fila | Inter | 13.5px | 600 | 20px |
| Valor ordinario de tabla | Inter | 13px | 400 | 20px |
| Fecha / detalle secundario | Inter | 12px | 400 | 18px |
| Menú lateral | Inter | 13px | 500 (activo 600) | 20px |
| Botones, enlaces de acción | Inter | 13px | 600 | 20px |
| Inputs, selects y textarea | Inter | 14px | 400 | 21px |
| Label de formulario / cabecera de tabla | Inter | 12px | 600 | 18px |
| Estado, chip, contador | Inter | 12px | 600 | 18px |
| Fecha del encabezado / metainformación | Inter | 12px | 400–500 | 18px |

Pesos autorizados: **400, 500, 600, 700**. No usar 450/550/650/730/750/780/800 como atajo de contraste; 700 debe ser excepcional y justificado salvo títulos y cifras. Un registro tiene **una** jerarquía principal, no varios elementos simultáneamente en negrita.

No bajar de **12px** para información necesaria. No reducir la fuente por falta de espacio: redistribuir columnas, densidad y detalles progresivos. Evitar mayúsculas salvo etiquetas de tabla breves.

### Móvil

- Menos de 768px: H1 23/29px; título de resumen 19/26px; H2 15/22px; cuerpo 14/21px.
- Entre 768 y 1023px: H1 24/30px y resto escala estándar.
- Inputs y selects móviles: **mínimo 16px** para evitar zoom inesperado en iOS.
- Ningún texto necesario se sustituye por icono, color o puntos suspensivos sin acceso al dato.

### Ritmo y color de texto

- Tracking estándar **0** para Inter. H1 -0.03em, H2 -0.02em, H3 -0.01em.
- Contrastes de referencia para textos sobre fondo claro: título #172F46, cuerpo #354D62, secundario #52697D; la paleta integral se trabajará separadamente.
- Compatible con los azules de marca #01488e, #002d59, #eaf2fb.
- Respetar zoom 200%, preferencias de movimiento reducido y foco de teclado.

## Tokens a introducir en la siguiente fase de implementación

~~~css
:root {
  --crm-font-display: "Plus Jakarta Sans", Inter, Arial, sans-serif;
  --crm-font-body: Inter, Arial, sans-serif;
  --crm-type-page: 26px;
  --crm-type-summary: 20px;
  --crm-type-section: 15px;
  --crm-type-subsection: 14px;
  --crm-type-metric: 23px;
  --crm-type-body: 14px;
  --crm-type-row: 13.5px;
  --crm-type-table: 13px;
  --crm-type-secondary: 12px;
  --crm-type-control: 13px;
  --crm-type-input: 14px;
  --crm-weight-regular: 400;
  --crm-weight-medium: 500;
  --crm-weight-semibold: 600;
  --crm-weight-bold: 700;
}
~~~

## Gobernanza y QA

1. Antes de editar Inicio, Oportunidades, Presupuestos, Clientes, Pedidos, Comisiones, Agenda, Catálogo, Resultados, Ajustes o Fábrica, usar **estos mismos roles y tamaños**, sin estilos diferentes por autor/chat.
2. Contrastar con guía Drive, bitácora CRM V2, registro maestro y tareas. No introducir un segundo sistema visual.
3. En V22 hay CSS histórico con pesos 730/750/780 y tamaños libres: **deuda técnica identificada**, a corregir solo en la fase de implementación tipográfica, con tests; no presuponer que está resuelta.
4. QA en 1440×900, 1280×800, 1024×768, 768×1024, 390×844, zoom 200%; comprobar la lectura de cliente, estado, cifras, botones, controles y errores.
5. Conservar datos, rutas, permisos y seguridad; la demo GitHub Pages contiene solo datos ficticios. V21 VPS no se modifica sin decisión posterior. T-097 sigue abierto para datos reales.
6. Cualquier excepción se documenta con motivo, pantalla, valor anterior/nuevo y aprobación. Registrar versión y vigencia en Drive.

**Próximo paso:** aplicar **solo tipografía** a la V22 sobre este contrato y comprobar visualmente antes de tocar colores, espaciado o arquitectura. La decisión sobre el sistema tipográfico está aprobada por delegación; el **resultado visual implementado** seguirá pendiente de aceptación.
