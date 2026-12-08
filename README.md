# 🌲 TreePod Glamping · Extras por Encargo & Costeo de Insumos

> **Encargo Oficial Kodarvia**  
> **Cliente (alias):** TreePod Glamping · Valle Las Trancas, Chile (4 domos).  
> **Moneda:** Pesos Chilenos (`CLP $`).  
> **Stack:** React 18 + Tailwind CSS + `localStorage` (arquitectura modular sin build step, compatible con apertura directa local y GitHub Pages).

> ⚠️ **Modo demostración — Acceso local sin verificación de identidad:**  
> Esta aplicación funciona íntegramente en el navegador local con datos sintéticos (`@example.com`). El selector de rol en cabecera (**Huésped**, **Cocina**, **Administración**) permite evaluar todas las vistas sin contraseñas por defecto y **no constituye autenticación ni permisos reales entre dispositivos**.

---

## 📁 1. Arquitectura y dónde está cada cosa

El repositorio está organizado en archivos pequeños y modulares separando el **motor de reglas de dominio** de las **pantallas visuales**, tal como pide el encargo:

| Archivo | Responsabilidad |
|---|---|
| `index.html` | Documento raíz con `<meta name="viewport" content="width=device-width, initial-scale=1.0, minimum-scale=1.0">` (responsive desde `360 px`), Google Fonts (`Merriweather` y `Mulish`), paleta oficial en Tailwind y carga ordenada de módulos. |
| `domain.js` | **Motor de dominio puro** (sin React ni DOM): fórmula de escandallo y mermas (`0%` / `5%` / `10%`), mano de obra (`$6.000/h = $100/min`), stock reservado derivado, cupos diarios, reglas de tinaja y anticipación, validación de rango de estadía, migración `v1 → v2`, validación de respaldos, métricas de 6 meses y conciliación. |
| `commands.js` | **Procesador de comandos y eventos**: idempotencia por `id`, control de revisión esperada, historial inmutable de eventos, reprogramación/cancelación de estadía, propuestas con ajuste vinculado y persistencia segura (*guardar primero, avisar después*). |
| `seed.js` | Generador determinista de **datos sintéticos**: 4 domos/estadías (`@example.com`), 24 insumos oficiales, 5 extras, **60 encargos** en 6 meses cubriendo todos los estados (incluida la escena exacta del sábado con 1,2 kg de harina, 16 huevos y 4 paltas cuando quedan 2 en stock), 6 comandos iniciales (5 aplicados + 1 rechazado sin evento), 2 propuestas (1 pendiente + 1 rechazada), 1 cierre y 1 ajuste pendiente. |
| `tests.js` | **Suite reproducible de 13 pruebas automatizadas con reloj fijo** (`2026-11-27T15:00:00`): caso resuelto, escena del sábado, ciclo de stock, bloqueos de stock/anticipación/cupo, reglas de tinaja, cancelación `<24h`/`>=24h`, reprogramación de estadía, idempotencia de comandos, revisión obsoleta, fallo simulado de `localStorage`, migración `v1 → v2`, rechazo de copias corruptas y conciliación / `Sin datos`. |
| `ui-guest-kitchen.js` | Pantallas de **Huésped** (carta de extras, cupos por fecha, modal con conservación de borrador, seguimiento y cancelación) y **Cocina** (tablero del día, hoja consolidada con números grandes y botón de impresión). |
| `ui-admin.js` | Panel de **Administración** (parte operativa): Fichas técnicas & escandallo, 24 Insumos, Compras sugeridas 3 días con registro de compra y actualización de costo unitario, Métricas + gráfico de 6 meses + conciliación + exportación CSV/JSON. |
| `ui-admin-audit.js` | Panel de **Administración** (parte de control y pruebas): Estadías/Reprogramación/Cobros check-out, Propuestas, Cierres y Ajustes, Log de Comandos y Eventos, Simulador de fallo `localStorage`, Migración `v1 → v2` y Ejecutor visual de Pruebas. |
| `app.js` | Contenedor raíz, selector de roles, aviso de modo demostración, clave opcional del panel (`DEFAULT_PANEL_ACCESS_KEY`), respaldo/importación y reinicio de datos. |

---

## 🚀 2. Cómo arrancar el proyecto

No requiere `npm install`, servidores ni compiladores:

1. **En local:** abrí `index.html` directamente con doble clic en Chrome, Edge, Firefox o Safari (o levantá cualquier servidor estático en la carpeta, ej. `npx serve .` o `python -m http.server`).
2. **En GitHub Pages:** activá **Settings → Pages → Deploy from a branch (`main` / root)** y abrí la URL pública generada.

---

## 🧪 3. Cómo ejecutar la suite reproducible de pruebas

La suite de **13 pruebas con reloj fijo** (`2026-11-27T15:00:00`) se puede ejecutar de tres formas:

1. **Desde la interfaz web:** entrá en **Administración → Trazabilidad & Pruebas** y hacé clic en **`▶ Ejecutar 13 pruebas ahora`**.
2. **Desde la consola del navegador (F12):** ejecutá `TreePodTests.runAll()`.
3. **Desde Node.js (si está instalado):** ejecutá `node tests.js` en la raíz del proyecto.

---

## 🎭 4. Funcionalidades simuladas y alcance local

- **Correos y proveedores:** todos los correos de huéspedes, personal y proveedores son 100% sintéticos terminados en `@example.com`. No se envían correos reales ni mensajes de WhatsApp.
- **Pagos en línea:** no existen pasarelas de pago; los extras se cargan a la estadía y se marcan manualmente como cobrados en el check-out desde **Administración → Estadías & Cobros**.
- **Reservas de domos:** las 4 estadías vienen cargadas como ejemplo y sirven para vincular los encargos, validar rangos de fechas y probar reprogramaciones/cancelaciones.
- **Persistencia local:** el estado se guarda como instantánea versionada (`schemaVersion: 2`, `revision`) en `localStorage` bajo la clave propia `treepod_glamping_state_v2`. No hay sincronización ni bloqueo simultáneo entre dispositivos distintos.

---

## 🔄 5. Cómo preparar, reemplazar o reiniciar los datos sintéticos

### Preparación de la semilla (`seed.js`)
Al abrir la aplicación por primera vez (cuando no existe la clave `treepod_glamping_state_v2` en `localStorage`), `TreePodSeed.createInitialSeed()` genera automáticamente:
- **4 estadías** (Domo 1 Alerce, Domo 2 Coigüe, Domo 3 Roble, Domo 4 Canelo).
- **24 insumos** en `kg`, `L` o `un` con mermas de `0%` (envasados), `5%` (frescos) y `10%` (carne).
- **5 extras** del catálogo oficial con precios en CLP y recetas verificadas.
- **60 encargos** repartidos en **6 meses** (`2026-06` a `2026-11`) en los 5 estados (`solicitado`, `confirmado`, `en_preparacion`, `entregado`, `cancelado`).
- **6 comandos** (5 aplicados con revisiones 1..5 y 1 rechazado sin evento), **2 propuestas** (1 pendiente y 1 rechazada con actores distintos), **1 cierre** y **1 ajuste pendiente**.

### Cómo reiniciar los datos de ejemplo
1. **Desde la app (1 clic):** pulsá el botón **`↺ Demo`** en la barra superior y confirmá el diálogo. Restaura la semilla oficial tocando únicamente la clave `treepod_glamping_state_v2`.
2. **Manualmente desde el navegador (DevTools):**
   - Abrí las herramientas de desarrollador (`F12`) → pestaña **Application / Aplicación** → **Local Storage**.
   - Eliminá la clave `treepod_glamping_state_v2` (o ejecutá `localStorage.removeItem('treepod_glamping_state_v2')` en la Consola) y recargá la página (`F5`).

### Cómo reemplazar o migrar datos (respaldos v1 / v2)
- Pulsá **`↓ JSON`** para descargar una copia completa de respaldo (`schemaVersion: 2`).
- Pulsá **`↑ Importar`** para cargar un respaldo `v2` o una copia legacy **`v1`** (`schemaVersion: 1`, sin eventos ni comandos): el motor valida toda la integridad referencial y migra a `v2` (`revision: 1`, `eventos: []`, `comandos: []`) preservando IDs y cantidades antes de confirmar el reemplazo. Las copias truncadas, con IDs duplicados o referencias inexistentes se rechazan sin restauración parcial.

---

## 🔐 6. Cómo cambiar o activar la clave del Panel de Administración

Por requisito del encargo, el acceso por roles arranca **sin contraseña** para facilitar la evaluación local (`DEFAULT_PANEL_ACCESS_KEY = ''`). Si el negocio o un evaluador desea proteger el ingreso a la vista **Administración** con una clave local, existen dos formas:

1. **En el código (`app.js`, línea 19):**
   Cambiá el valor de la constante:
   ```js
   const DEFAULT_PANEL_ACCESS_KEY = 'TREEPOD-2026';
   ```
2. **En caliente desde la consola del navegador (sin tocar archivos):**
   - Activar o cambiar clave:
     ```js
     localStorage.setItem('treepod_panel_access_key', 'MI-NUEVA-CLAVE');
     location.reload();
     ```
   - Volver al acceso abierto sin contraseña:
     ```js
     localStorage.removeItem('treepod_panel_access_key');
     location.reload();
     ```

*(Nota: al igual que los perfiles locales, esta clave opera solo en el navegador local y no reemplaza un sistema de autenticación en servidor).*

---

## 📐 7. Caso resuelto oficial (Desayuno cordillerano · $14.000 CLP)

| Insumo | Merma | Cantidad | Costo Unit. | Costo Base | Costo c/Merma |
|---|---|---|---|---|---|
| Harina seleccionada | Envasados (0%) | 0,15 kg | $1.100/kg | $165 | $165 |
| Huevos de campo | Frescos (5%) | 2 un | $220/un | $440 | $462 |
| Queso chanco | Frescos (5%) | 0,06 kg | $9.000/kg | $540 | $567 |
| Jamón artesanal | Frescos (5%) | 0,05 kg | $11.000/kg | $550 | $577,50 |
| Mermelada casera | Envasados (0%) | 0,04 kg | $4.000/kg | $160 | $160 |
| Palta hass | Frescos (5%) | 0,5 un | $1.600/un | $800 | $840 |
| Fruta fresca | Frescos (5%) | 0,15 kg | $2.000/kg | $300 | $315 |
| Cápsula de café | Envasados (0%) | 2 un | $450/un | $900 | $900 |
| Jugo natural | Envasados (0%) | 0,3 L | $1.500/L | $450 | $450 |
| Leche fresca | Frescos (5%) | 0,1 L | $1.100/L | $110 | $115,50 |
| **Subtotal insumos** | — | — | — | **$4.415** | **$4.552** |
| **Mano de obra (15 min)** | $6.000/h ($100/min) | 15 min | $100/min | **$1.500** | **$1.500** |
| **COSTO TOTAL** | — | — | — | **$5.915** | **$6.052** |
| **MARGEN sobre $14.000** | — | — | — | **57,8%** | **56,8%** |

---
*TreePod Glamping · Valle Las Trancas, Chile · Kodarvia 2026*
