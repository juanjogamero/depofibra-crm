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
