# Depofibra CRM · Índice maestro del sistema de diseño v1.0

**Fecha:** 01/12/2026. **Estado:** documento de continuidad + inventario de pendientes. No supone aprobar estilos nuevos ni publicarlos.

**Documento canónico:** [Drive · Índice maestro del diseño CRM](https://docs.google.com/document/d/1O7RvCAIAJsBU90WRBZx0woKN7AIz-Zvf2HoCd7nHpuU/edit).

## Documentado en guías específicas

| Aspecto | Documento técnico | Estado |
| --- | --- | --- |
| Tipografía, escala y negritas | [CRM_TIPOGRAFIA_V1.md](CRM_TIPOGRAFIA_V1.md) | Criterio aprobado por delegación, implementación homogénea V22 pendiente (T-117) |
| Paleta azul y estados semánticos | [CRM_PALETA_CROMATICA_V1.md](CRM_PALETA_CROMATICA_V1.md) | Propuesta pendiente de validación y aplicación (T-118) |
| Retícula, márgenes, espaciado y gradientes | [CRM_RETICULA_ESPACIADO_GRADIENTES_V1.md](CRM_RETICULA_ESPACIADO_GRADIENTES_V1.md) | Principio aprobado expresamente; cifras y gradientes concretos propuestos, CSS pendiente (T-119) |

## Pendiente de diseñar, decidir y estandarizar

1. **Componentes**: botones, campos, selects, filtros, menús, tarjetas, tablas, pestañas, modales, chips, tooltips, notificaciones. Una sola variante por intención; nunca estilos distintos por pantalla.
2. **Interacciones**: hover, focus visible, active, selected, disabled, loading, saving, saved, error, success y confirmaciones. Éxito solo después de operación real confirmada.
3. **Navegación**: sidebar → sección → listado → ficha → retorno; no perder búsqueda/filtro al volver, mantener nombres coherentes.
4. **Densidad**: jerarquía de datos visibles y colapsados en cada vista; priorizar decisiones comerciales, no amontonar tarjetas.
5. **Iconos y textos**: misma biblioteca, tamaños y grosor de trazo; labels accesibles; lenguaje comercial coherente en español.
6. **Estados especiales**: sin registros, sin resultados, carga, error, offline, acceso denegado, sesión caducada y validación.
7. **Responsivo y accesibilidad**: 1440/1280/1024/768/390px y zoom 200%, foco, contraste AA, teclado, objetivos táctiles, no scroll/recorte injustificado.
8. **Versiones y control**: consolidar capas CSS heredadas en tokens/componentes reutilizables; CI, QA manual, aprobación expresa, PR, demo, VPS y rollback separados. La V21 operativa no cambia por documentar diseño.

Estos ocho puntos son **pendientes de especificación**, no diseños aprobados. Orden recomendado: aplicar y revisar primero tipografía, paleta y retícula/gradientes de V22; después biblioteca de componentes e interacción, navegación/densidad y QA completa.

El usuario pidió consistencia corporativa y continuidad entre conversaciones: cualquier futura modificación debe consultar este índice y las tres guías canónicas de Drive. Futura Fábrica tendrá la misma UI pero permisos separados; no exponer datos comerciales.

**IMPORTANTE:** Demo GitHub Pages V22 ≠ despliegue VPS V21 ≠ cierre de seguridad T-097. Nunca declarar operativa con datos reales una maqueta o CI.
