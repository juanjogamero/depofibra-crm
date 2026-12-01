# Depofibra CRM · Sistema cromático y etiquetas v1.0

**Fecha:** 01/12/2026. **Estado:** PROPUESTA de diseño, pendiente de validación expresa por Dirección. **Implementación en CSS:** NO REALIZADA. **Producción en VPS:** V21 permanece sin cambios.

**Fuente canónica de continuidad:** [Manual cromático completo de Drive](https://docs.google.com/document/d/1YGcY2k2t0q_HYOoIUJy-Gdh5EVZfWLF7ZXtn8o-3XW0/edit).

**Referencia:** captura de Solicitudes aportada por Dirección el 01/12/2026. Sus etiquetas inspiran la semántica y la delicadeza de los tonos; no se han recuperado los colores CSS originales. No confundir propuesta con aprobación visual ni con versión desplegada.

## Identidad de agua y marca

| Token recomendado | Color | Uso |
| --- | --- | --- |
| --crm-color-navy | #002D59 | Navegación lateral y selección; azul profundo corporativo |
| --crm-color-primary | #01488E | Acción primaria, enlaces y acento principal corporativo |
| --crm-color-primary-hover | #003C77 | Hover de botones y enlaces |
| --crm-color-water | #438FBC | Acento acuático, gráficos; evitar texto pequeño |
| --crm-color-ice | #BBDDEB | Decoración mínima, detalles gráficos |
| --crm-color-soft-brand | #EAF2FB | Azul claro corporativo ya existente |
| --crm-color-focus | #2F80B7 | Contorno de foco visible de 2px y separación |

## Neutros fríos, superficies y texto

| Token recomendado | Color | Uso |
| --- | --- | --- |
| --crm-color-canvas | #EEF4F8 | Fondo principal |
| --crm-color-surface | #F9FCFD | Paneles y tablas |
| --crm-color-field | #FFFFFF | Inputs y superficies editables |
| --crm-color-table-head | #F0F6FA | Cabecera de tabla |
| --crm-color-row-hover | #E8F2F9 | Hover de fila |
| --crm-color-border | #D8E5ED | Divisores finos |
| --crm-color-title | #172F46 | Títulos y valores protagonistas |
| --crm-color-text | #354D62 | Lectura |
| --crm-color-muted | #52697D | Fechas, canal y detalles secundarios |

## Estados / etiquetas

Los estados usan **fondo suave + texto oscuro**, borde fino opcional y siempre una palabra legible. Texto: **Inter 12px / 600**, según [guía tipográfica v1.0](CRM_TIPOGRAFIA_V1.md). No colorear toda la fila ni usar color como único indicador.

| Etiqueta visual | Fondo | Texto | Borde |
| --- | --- | --- | --- |
| Nueva | #E7F3FD | #175A87 | #C9E5F8 |
| Contactada / Cualificación | #E3F5F1 | #126D68 | #C1E8DF |
| Por presupuestar | #FFF3D9 | #82521B | #F4DFAC |
| Presupuestada / Presupuesto enviado | #EEEAFE | #5A4392 | #DED5FA |
| Ganada / Aceptada | #E2F3EA | #17633F | #C4E5D2 |
| Perdida | #FCEBED | #A02E3E | #F1CDD3 |
| Seguimiento / En espera | #EEF1F5 | #455568 | #D8E0E7 |
| Vencida / Error | #FDEAE8 | #A13331 | #F0CFCB |
| Próximo vencimiento / Aviso | #FFF3DA | #7E551D | #F2DFB2 |
| Inactiva / No disponible | #EEF2F4 | #5A6D7E | #DCE4E9 |

**Importante:** «Contactada», «Presupuestada» y «Ganada» son etiquetas visuales de la referencia. El CRM tiene denominaciones técnicas distintas como «Cualificación», «Presupuesto enviado» o «Aceptada». No crear ni cambiar fases del backend por una modificación cromática. Solo usar verde para un resultado confirmado, no para importes pagados sin comprobar; rojo para pérdida real o vencimiento demostrado, nunca por defecto.

## Reglas de composición

1. **Predominio de neutros**: aproximadamente 80% fondo/panel, 15% azules de marca y 5% acentos funcionales; orientación de diseño, no cálculo técnico.
2. Una acción primaria por vista/bloque. Azul profundo principalmente en navegación, no banners enormes y oscuros.
3. Evitar gradientes **amplios de alto contraste o decorativos**, sombras marcadas, bordes gruesos, chips decorativos redundantes y texto excesivamente pálido. Por instrucción más reciente de Dirección (01/12/2026), se permiten y se solicitan gradientes **amplios pero muy suaves** para el fondo general y, opcionalmente, un bloque destacado; ver [retícula, márgenes y gradientes v1.0](CRM_RETICULA_ESPACIADO_GRADIENTES_V1.md).
4. Si el espacio falta, disminuir contenido visible o agrupar campos, nunca reducir contraste o letra para encajar todo.
5. Contraste WCAG AA mínimo 4,5:1 para texto normal. Comprobación calculada de los pares de texto/fondo anteriores: **nueva ~6,54; contactada ~5,45; presupuesto pendiente ~6,01; presupuestada ~6,72; ganada ~6,31; perdida ~6,17; seguimiento ~6,73; vencida ~5,97**. Esto verifica los pares **propuestos**, no el contraste real una vez el CSS se aplique a otros fondos.
6. Foco de teclado visible y errores con texto/icono, nunca exclusivamente por color. Mantener contrastes en impresión y responsive.

## Contrato de implementación futura

Crear tokens globales para marca, superficies, texto y cada estado (--crm-status-*-bg, --crm-status-*-text, --crm-status-*-border). Un único origen CSS; prohibido añadir nuevos hex sueltos por pantalla salvo excepción revisada. Aplicar primero estados y botones, después superficies/neutros, en la rama V22. Registrar diffs y comprobar Inicio, Oportunidades, Fichas, Presupuestos, Pedidos, Agenda y Fábrica con vista previa y QA; obtener validación antes de mover a VPS.

**Relación con diseño anterior:** mantener la identidad #01488E / #002D59 / #EAF2FB; la norma tipográfica fue definida por separado y todavía no se ha aplicado de forma homogénea. **No se ha hecho despliegue de esta nueva paleta a GitHub Pages o al VPS**, ni se ha modificado la web comercial.

**Estados:** PROPUESTO (criterio cromático), IMPLEMENTACIÓN PENDIENTE y PUBLICACIÓN PENDIENTE. La aprobación del usuario cambiará esta clasificación y se registrará en Drive y GitHub.


### Complemento posterior: gradientes y geometría (01/12/2026)

**APROBADO como criterio por instrucción expresa:** el CRM debe emplear patrones de márgenes y alineación coherentes, y utilizar gradientes en fondos/puntos adecuados. La medida exacta de la retícula y las paradas de gradiente están PROPUESTAS para QA en la [guía transversal de espaciado y gradientes](CRM_RETICULA_ESPACIADO_GRADIENTES_V1.md), fuente canónica [Drive](https://docs.google.com/document/d/1GkGmDPEZO7GHwOry7T_mkWABSFN2iy6Ojjj8sCOZT-4/edit). Los chips y estados continúan en colores planos. Esta aclaración NO equivale a aprobación de todos los hex cromáticos anteriores ni a aplicación CSS o despliegue V22/VPS.
