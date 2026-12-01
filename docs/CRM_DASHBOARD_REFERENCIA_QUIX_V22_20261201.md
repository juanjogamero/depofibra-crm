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
