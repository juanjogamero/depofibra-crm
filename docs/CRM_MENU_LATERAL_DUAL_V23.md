# Depofibra CRM · Menú lateral dual V23

**Fecha:** 01/12/2026 · **Estado:** código de V23 corregido por indicación posterior de Dirección. La publicación revisada pasa por CI; validación visual pendiente. VPS V21 NO MODIFICADO.

**Referencia de Dirección:** captura enviada en la conversación de 01/12/2026, aplicación MicroCast con barra vertical estrecha de iconos separada de un panel lateral blanco y agrupaciones («Create»/«Main»), espaciados generosos, activo con fondo delicado y remates redondeados. No reutilizamos nombre/marca/fotografía de la referencia. **Directriz aprobada:** reproducir el patrón y apariencia adaptados al sistema visual Depofibra sin añadir/quitar funcionalidades.

## Enlaces y versiones

- Rama independiente de trabajo: `feat/crm-v23-menu-lateral-referencia-20261201` basada en V22.
- PR de revisión **DRAFT:** https://github.com/juanjogamero/depofibra-crm/pull/129
- Demo V23: https://juanjogamero.github.io/depofibra-crm/sidebar-v23/
- Demo V22 conservada: https://juanjogamero.github.io/depofibra-crm/ux-v22/
- Demo original conservada: https://juanjogamero.github.io/depofibra-crm/
- Primera ejecución GitHub Actions V23 `46645575910` SUCCESS (TypeScript, tests, builds y Pages). Último ajuste de submenú móvil `c37dcce` y run `46645662561` requieren verificar resultado definitivo.

## Diseño implementado (solo sidebar)

- **Escritorio desplegado (corrección expresa):** **SOLO** panel textual de 264px; NO debe mostrarse simultáneamente el rail. Fondo azul profundo corporativo con degradado estático `#002D59` → `#063C6B`, textos claros y selección hielo `#EAF2FB`, con contraste visible frente a la pantalla central.
- **Contraído:** **SOLO** rail de iconos de **76px**, panel textual oculto, todas las rutas existentes disponibles mediante scroll y botón para expandir.
- **Rail:** aparece únicamente al pulsar «Contraer». Se genera a partir de los grupos de rutas existentes (sin eliminar Clientes, Finanzas, Comisiones, Transporte ni otros), con estado activo azul claro y contador si existe; acceso a panel de cuenta.
- **Panel principal:** logo Depofibra, subtítulo «CRM COMERCIAL», grupo de creación vinculado a la RUTA YA EXISTENTE `/oportunidades/nueva`, y **todas** las secciones del menú original con sus etiquetas, badges y submenú desplegable Resultados.
- **Cuenta:** perfil, configuración/seguridad y salida siguen disponibles con handlers originales.
- **Móvil ≤840px:** cajón clásico **único** con panel textual completo; el rail no aparece, se conserva cierre/backdrop y submenú Resultados aunque el estado contraído proceda del escritorio.
- **Colores/tipo/espacio:** por corrección del propietario el lateral utiliza #002D59 y #063C6B en gradiente suave, con Inter, textos de alto contraste, selección #EAF2FB y separación por el fondo claro de la pantalla; solo se modificó el lateral.

## Alcance preservado y pruebas

- Archivos: `src/App.tsx`, `src/main.tsx`, nuevo `src/crm-sidebar-dual-reference-v23.css`, prueba `tests/unit/crm-sidebar-v23.test.mjs`, ajuste de `tests/unit/crm-editorial-v22.test.mjs`, workflow `.github/workflows/crm-v23-sidebar-pages-preview.yml`.
- Conserva rutas de Dirección, vista Fábrica de demostración, oportunidad nueva, permisos existentes, sesión, guardado, alertas, menús de Resultados y navegación de cliente. No cambia API, PostgreSQL, finanzas, pedidos, campos, formularios ni flujos operativos.
- Publicación estática con datos ficticios; no es prueba de que el CRM del VPS esté listo para clientes reales. T-097 sigue EN CURSO.
- **PENDIENTES de QA visual:** anchos 1440/1280/1024/768/390, interacción real de contraer/expandir, menús de Resultados/usuario, navegación con teclado, estados de hover/foco, contraste e iconos; la CI comprueba código/rutas, NO sustituye esta revisión.
- No fusionar ni desplegar a VPS hasta aceptación expresa de Dirección tras revisar la preview.

## Continuidad documental

Se intentó crear un documento de componente en Drive, pero API devolvió **403 `storageQuotaExceeded`**; un intento de insertar en la bitácora del CRM existente dio **403 `PERMISSION_DENIED`**. La anotación en documentos maestros y tarea T-121 **está PENDIENTE y no verificada**. El contenido de este documento GitHub queda como fuente provisional hasta que Drive permita escribir. No confundir documentación provisional en rama pública con registro maestro privado.

**Próximo paso:** Dirección abre y revisa menú V23; aplicar correcciones estéticas en la misma rama sin modificar funcionalidades. Una vez aprobada visualmente, revisar QA de regresión y documentar decisión para eventual promoción al VPS por el propietario.

## Rectificación visual solicitada (01/12/2026)

Dirección revisó la primera demo V23 y notificó dos problemas: **(1)** se mostraban a la vez la columna de iconos y el panel con los mismos menús, y **(2)** faltaba contraste entre navegación y pantalla principal. Orden expresa de corregir: rail **únicamente cuando se comprime el ancho**, panel único al expandir y **azul oscuro corporativo** para distinguir el lateral del contenido. Esta instrucción prevalece sobre la propuesta original de mostrar dos superficies blancas simultáneas. Cambio implementado en la misma rama V23 en `src/App.tsx`, `src/crm-sidebar-dual-reference-v23.css` y `tests/unit/crm-sidebar-v23.test.mjs`, con pruebas específicas de exclusión mutua, móvil y paleta. **No se ha cambiado ninguna ruta, permiso, dato o proceso funcional.** La última versión debe confirmarse por CI y revisarse visualmente en la misma URL `/sidebar-v23/`.

Documentación Google Drive sigue **PENDIENTE** de actualización por error 403 (cuota/permisos) detectado durante V23; la ficha GitHub es registro provisional, no sustituye al registro maestro.
