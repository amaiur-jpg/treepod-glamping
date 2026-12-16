# 🌲 TreePod Glamping · Extras por Encargo & Costeo de Insumos

> **Encargo Oficial Kodarvia**  
> **Cliente (alias):** TreePod Glamping · Valle Las Trancas, Chile (4 domos).  
> **Moneda:** Pesos Chilenos (`CLP $`).  
> **Stack:** React 18 + Tailwind CSS + `localStorage` (arquitectura modular sin build step, compatible con apertura directa local y GitHub Pages).

> ⚠️ **Modo demostración — Acceso local sin verificación de identidad:**  
> Esta aplicación funciona íntegramente en el navegador local con datos sintéticos (`@example.com`). El selector de rol en cabecera (**Huésped**, **Cocina**, **Administración**) permite evaluar todas las vistas sin contraseñas por defecto y **no constituye autenticación ni permisos reales entre dispositivos**.

---

## 📁 1. Arquitectura y dónde está cada cosa

El repositorio separa estrictamente el **motor de dominio puro** (cálculos, validaciones y comandos) de los **datos sintéticos**, la **suite de pruebas** y los **componentes visuales**:

| Archivo | Responsabilidad |
|---|---|
| `index.html` | Documento raíz con `<meta name="viewport" content="width=device-width, initial-scale=1.0, minimum-scale=1.0">` (responsive desde `360 px`), Google Fonts (`Merriweather` y `Mulish`), paleta oficial en Tailwind y carga ordenada de módulos. |
| `domain.js` | **Motor de dominio puro** (sin React ni DOM): escandallo y mermas (`0%` / `5%` / `10%`), mano de obra (`$6.000/h = $100/min`), stock reservado derivado, cupos diarios, reglas de tinaja y anticipación, validación de rango de estadía, migración `v1 → v2`, validación de respaldos, métricas de 6 meses y conciliación. |
| `commands.js` | **Procesador de comandos y eventos**: idempotencia por `id` + `payloadHash`, control de revisión esperada, historial inmutable de eventos, reprogramación y cancelación de estadía, propuestas con ajuste vinculado y persistencia atómica (*guardar primero, avisar después*). |
| `seed.js` | Generador determinista de **datos sintéticos**: 4 domos, **22 estadías distribuidas en las últimas y próximas 6 semanas** (`2026-10-16` a `2027-01-08`, sin solapamientos por domo, `@example.com`), 24 insumos oficiales, 5 extras, **60 encargos** en 6 meses cubriendo todos los estados (incluida la escena exacta del sábado con 1,2 kg de harina, 16 huevos y 4 paltas cuando quedan 2 en stock), 6 comandos iniciales (5 aplicados + 1 rechazado sin evento), 2 propuestas (1 pendiente + 1 rechazada), 1 cierre y 1 ajuste pendiente. |
| `tests.js` | **Suite reproducible de 14 pruebas automatizadas con reloj fijo** (`2026-11-27T15:00:00`): semilla de 22 estadías y 60 encargos, caso resuelto, escena del sábado, ciclo de stock, bloqueos de stock/anticipación/cupo, reglas de tinaja, cancelación `<24h`/`>=24h`, reprogramación de estadía, idempotencia de comandos, revisión obsoleta, fallo simulado de `localStorage`, migración `v1 → v2`, rechazo de copias corruptas, conciliación / `Sin datos` y ventana ±6 semanas sin solapamientos. |
| `ui-guest-kitchen.js` | Pantallas de **Huésped** (selector de domo activo y selector de las 22 estadías, carta de extras, cupos por fecha, modal con conservación de borrador, seguimiento y cancelación) y **Cocina** (tablero del día, hoja consolidada con números grandes e impresión). |
| `ui-admin.js` | Panel de **Administración (operación)**: Fichas técnicas & escandallo, 24 Insumos, Compras sugeridas 3 días con registro de compra y actualización de costo unitario, Métricas + gráfico de 6 meses + conciliación + exportación CSV/JSON. |
| `ui-admin-audit.js` | Panel de **Administración (control y pruebas)**: Estadías (`22` con filtros Activas/Futuras/Finalizadas), Reprogramación, Cancelación de estadía, Cobros manuales de check-out, Propuestas, Cierres y Ajustes, Log de Comandos y Eventos, Simulador de fallo `localStorage`, Migración `v1 → v2` y Ejecutor visual de las 14 pruebas. |
| `app.js` | Contenedor raíz, selector de roles, aviso de modo demostración, clave opcional del panel (`DEFAULT_PANEL_ACCESS_KEY`), respaldo/importación y reinicio de datos. |

---

## 🏛️ 2. Especificación Técnica de Dominio

### 2.1 Entidades, identificadores y clasificación de datos

El modelo distingue estrictamente **dato editable**, **cálculo derivado** e **instantánea histórica congelada** para evitar contadores divergentes y preservar la auditoría contable:

| Entidad | ID | Tipo de dato | Campos principales |
|---|---|---|---|
| **Domo** | `1..4` | Configuración base | `id`, `numero`, `nombre`, `subtitulo`, `capacidadMax`, `estadiaActivaId`. |
| **Estadía** | `EST-001..EST-022` | Dato editable (fechas/estado) | `id`, `domoId`, `huespedes`, `email` (`@example.com`), `pax`, `checkIn`, `checkOut`, `estadoEstadia` (`finalizada` \| `activa` \| `futura` \| `cancelada`). |
| **Insumo** | `ins_*` (24 ítems) | Dato editable | `id`, `nombre`, `unidad` (`kg` \| `L` \| `un`), `categoriaMerma` (`envasados` 0% \| `frescos` 5% \| `carne` 10%), `costoUnitario`, `stockFisico`, `stockMinimo`, `proveedor`. |
| **Extra** | `extra_*` (5 ítems) | Dato editable (precio/receta) | `id`, `nombre`, `precioCLP`, `unidadPrecio`, `horarioServicio`, `anticipacionHoras`, `cupoMaximoDiario`, `temporadaMesInicio..Fin`, `minutosTrabajo`, `receta[]`. |
| **Encargo** | `ENC-001..ENC-060+` | Transaccional + Instantánea | `id`, `domoId`, `estadiaId`, `extraId`, `cantidadPax`, `fechaServicio`, `horaServicio`, `estado`, `costoEstimadoCLP`, **`precioUnitarioCLP` / `totalCLP` / `costoRealCLP` / `costoInsumosCongeladoCLP` / `mermaCongeladaCLP` / `manoObraCongeladaCLP`** *(congelados al confirmar)*, `insumosCobradosCancelacion`, `afectadoPorReprogramacion`, `cobradoCheckOut`. |
| **Comando** | `CMD-*` | Instantánea inmutable | `id`, `revision`, `revisionEsperada`, `tipo`, `entidad`, `actor`, `fecha`, `estado` (`APLICADO` \| `RECHAZADO`), `motivo`, `payloadHash`, `resultado`. |
| **Evento** | `EVT-0001+` | Instantánea inmutable | `id`, `comandoOrigenId`, `entidad`, `estadoAnterior`, `estadoNuevo`, `fecha`, `efecto`. |
| **Propuesta** | `PROP-*` | Flujo de revisión | `id`, `registroId`, `versionPartida`, `cambioSolicitado`, `motivo`, `creador`, `decisor` *(distinto de creador)*, `decision` (`PENDIENTE` \| `APROBADA` \| `RECHAZADA`). |
| **Cierre / Ajuste** | `CIERRE-*` / `AJ-*` | Instantánea + corrección vinculada | Cierre mensual cerrado (`CIERRE-2026-10`) y ajustes vinculados que no reescriben antecedentes confirmados. |

**Cálculos 100% derivados (nunca persistidos como contadores independientes):**
- `stockReservado(insumo)` = suma de recetas de encargos en estado `confirmado` o `en_preparacion`.
- `stockDisponible(insumo)` = `max(0, stockFisico - stockReservado)`.
- `cupoDisponible(extra, fecha)` = `cupoMaximoDiario - count(encargos confirmados/en_preparacion/entregados en esa fecha)`.
- `comprasSugeridas(insumo)` = `max(0, (requeridoConfirmadoProximos3Dias + stockMinimo) - stockDisponible)`.
- Métricas de ventas, costos, merma valorizada, promedio por estadía (`null` → `Sin datos` cuando el denominador es 0) y conciliación.

### 2.2 Relaciones e invariantes que nunca pueden romperse

```text
Domo (1) ────────< (N) Estadía [sin solapamientos en mismo Domo; checkIn <= checkOut]
  │                       │
  │ (1)                   │ (1)
  │                       ▼
  └──────────────< (N) Encargo (N) >──────── (1) Extra (1) ────< (N) RecetaItem >── (1) Insumo
                          │
                          │ genera (solo si comando aplicado)
                          ▼
             Comando (1) ──> (0..1) Evento      Propuesta (N) ──> (0..1) Ajuste vinculado
```

**Invariantes verificados en cada comando y en `validarIntegridadEstado`:**
1. Ningún `Encargo` puede apuntar a un `domoId`, `estadiaId` (cuando está informado) o `extraId` inexistente, ni tener un `id` duplicado.
2. Ninguna receta puede referenciar un `insumoId` inexistente.
3. Todo encargo creado o confirmado debe tener `fechaServicio` dentro del rango inclusivo `[estadia.checkIn, estadia.checkOut]`.
4. La `Tinaja de ciprés` solo se acepta en temporada (`abril` a `noviembre`, meses `4..11`) y con un máximo de `1` por domo y noche.
5. El decisor de una `Propuesta` nunca puede ser el mismo actor que la creó.
6. Un `Comando` rechazado no incrementa `revision` ni genera `Evento` de dominio.

### 2.3 Tabla de transiciones válidas de estado (`Encargo`)

| Estado actual | Transición permitida | Comando | Precondiciones | Efecto en stock, cupo y costos |
|---|---|---|---|---|
| *(nuevo)* | `Solicitado` | `CREAR_ENCARGO` | Estadía y extra existen; fecha dentro de `[checkIn, checkOut]`; regla de tinaja; anticipación mínima; cupo disponible (`> 0`). | Crea encargo con `costoEstimadoCLP`. No reserva ni descuenta stock todavía. |
| `Solicitado` | `Confirmado` | `CONFIRMAR_ENCARGO` | Rango de estadía; tinaja; cupo `> 0`; **stock disponible suficiente para TODOS los insumos de la receta**. | **Reserva insumos** (derivado), resta 1 al cupo de esa fecha y **congela** `precioUnitarioCLP`, `totalCLP`, `costoRealCLP`, `costoInsumosCongeladoCLP`, `mermaCongeladaCLP` y `manoObraCongeladaCLP`. |
| `Confirmado` | `En preparación` | `INICIAR_PREPARACION` | Estado previo `confirmado`. | Mantiene insumos reservados; cocina inicia mise en place. |
| `En preparación` | `Entregado` | `ENTREGAR_ENCARGO` | Estado previo `en_preparacion`. | **Descuenta físicamente** las cantidades de la receta de `stockFisico` y libera la reserva. |
| `Solicitado` \| `Confirmado` \| `En preparación` | `Cancelado` | `CANCELAR_ENCARGO` | Estado no terminal (`!= entregado`, `!= cancelado`). | Si faltan `>= 24 h` (o estaba solo `Solicitado`): **libera insumos sin cargo (`$0`)**. Si faltan `< 24 h` y ya estaba `Confirmado`/`En preparación`: **cobra al huésped solo los insumos frescos/carne con merma**, los descuenta del stock físico y libera los envasados. |
| `Entregado` / `Cancelado` | *(ninguna)* | — | Estados terminales. | Cualquier intento de transición se rechaza (`INVALID_TRANSITION`); una corrección posterior se gestiona mediante propuesta y ajuste vinculado sin reescribir el registro histórico. |

### 2.4 Reto «Extra por estadía y costo real» y atomicidad (por qué se confirma o rechaza completa)

Cada extra solicitado pertenece a una **estadía concreta** (`estadiaId`) y distingue entre:
- **Costo estimado (`costoEstimadoCLP`):** calculado con los costos vigentes al momento de solicitar el extra.
- **Costo real (`costoRealCLP`):** congelado al confirmar (sumando insumos con su merma + mano de obra a `$100/min`) o fijado al costo de perecibles en una cancelación tardía (`< 24 h`). Si posteriormente Administración cambia el precio de un extra o el costo de un insumo, los encargos ya confirmados **conservan intactos sus valores históricos**, mientras que los cálculos nuevos usan la configuración vigente.
- **Reprogramación de estadía (`REPROGRAMAR_ESTADIA`):** al modificar `checkIn`/`checkOut`, el motor recorre los encargos activos de esa estadía y marca `afectadoPorReprogramacion = true` en aquellos cuya `fechaServicio` quedó fuera del nuevo rango, **sin borrarlos ni duplicar cargos**.
- **Cancelación de estadía (`CANCELAR_ESTADIA`):** trata explícitamente todos los encargos activos vinculados aplicando la regla de `24 h` en una única operación atómica.

**¿Por qué toda operación se confirma o se rechaza completa («todo o nada»)?**  
En `commands.js`, `ejecutarComando(state, comando, options)` ejecuta un pipeline transaccional estricto en 5 fases:
1. **Idempotencia:** si `comando.id` ya fue aplicado con el mismo `tipo` y `payloadHash`, devuelve el resultado previo sin producir un segundo efecto; si llega con datos distintos, se rechaza (`IDEMPOTENCY_CONFLICT`) sin tocar el estado.
2. **Concurrencia optimista:** si `revisionEsperada !== state.revision`, se rechaza (`REVISION_CONFLICT`) sin escribir nada.
3. **Validación integral de reglas de negocio:** se verifican todas las condiciones antes de mutar (por ejemplo, si una receta lleva 10 insumos y falta solo 1 —como las 2 paltas faltantes—, no se reservan los otros 9: la operación se rechaza entera indicando exactamente qué falta).
4. **Construcción sobre clon inmutable (`next`):** los cambios de entidades, incremento de `revision`, registro del `comando` y del `evento` se preparan sobre una copia aislada, nunca mutando `state` en vivo.
5. **Persistencia primero (`storageAdapter.setItem`):** primero se intenta persistir la instantánea completa en `localStorage`. Si el adaptador falla (p. ej. `QuotaExceededError`), el motor devuelve `PERSISTENCE_FAILED` con el **`state` anterior intacto** y el mismo `retryCommandId`, preservando el borrador del formulario para reintentar una sola vez cuando se libere espacio.

---

## 🧭 3. Recorrido de Demostración por Etapas y Decisiones de Diseño

### 3.1 Recorrido guiado paso a paso (6 etapas)

1. **Etapa 1 — Rol Huésped (22 estadías, carta y rechazos controlados):**
   - Seleccioná el rol **Huésped**. Alterná entre los 4 botones de domo activo (`Domo 1..4`) y el desplegable de las **22 estadías** (`EST-001` a `EST-022`, abarcando 6 semanas pasadas, 4 activas y 8 futuras).
   - Consultá cupos para `2026-11-28`: verás **`Sin cupo`** en *Desayuno cordillerano* (4/4 confirmados) y *Sorpresa aniversario* (1/1).
   - Pulsá **Encargar** en *Tinaja de ciprés* y elegí `2026-12-01` (diciembre, fuera de temporada) o una fecha fuera de la estadía: el sistema rechaza la operación explicando el motivo y **mantiene tus campos escritos en el modal**.
2. **Etapa 2 — Rol Cocina (escena del sábado y ciclo de estados):**
   - Pasá a **Cocina** (arranca en `Mañana 2026-11-28`). Verás el aviso de anfitrión y la **Hoja Consolidada** con cifras grandes: **`1.2 kg` de harina**, **`16 un` de huevos** y **`4 un` de palta hass** con alerta roja **`⚠️ Faltan 2 un`** (en despensa: `2 un`).
   - Probá avanzar un encargo de `Confirmado → Pasar a preparación → Entregar y descontar stock`, o cancelar con `<24h` para ver el cálculo del cargo de frescos.
3. **Etapa 3 — Rol Administración · Escandallo y Compras 3 días:**
   - En **Fichas & Costos**, verificá el banner del **Caso Resuelto** del Desayuno (`$4.415 + $1.500 = $5.915 / 57,8%` sin merma y `$6.052 / 56,8%` con merma) y la etiqueta roja **`ALERTA: Margen < 30%`** en *Parrilla a la terraza*.
   - En **Insumos (24)**, editá un costo unitario y comprobá el recálculo instantáneo del margen en Fichas sin alterar los costos congelados de encargos ya confirmados.
   - En **Compras 3 días**, verás *Palta hass madura* sugerida automáticamente. Pulsá **`Registrar compra`**, ingresá cantidad y precio pagado: suma el stock, actualiza el costo unitario y al volver a Cocina desaparece el faltante.
4. **Etapa 4 — Estadías (22), Reprogramación y Cobros Check-out:**
   - En **Estadías (22) & Cobros**, filtrá por *Activas (4)*, *Futuras (8)* y *Finalizadas (10)*.
   - Pulsá **`Reprogramar fechas`** en `EST-014` (Domo 4) acortando su salida a `2026-11-27`: sus encargos del `2026-11-28` quedan señalados como **`2 afectado(s)`** sin borrarse ni duplicar cargos.
   - Probá marcar/desmarcar un cobro manual en la tabla de Check-out.
5. **Etapa 5 — Métricas 6 meses y Conciliación:**
   - En **Métricas 6 meses**, revisá el gráfico de 6 meses (*Ventas vs. Costo Real*), rentabilidad por extra, Top 5 insumos, merma valorizada, promedio de extras por estadía y el recuadro verde de **Conciliación verificada** (`dif. $0`). Exportá CSV o JSON.
6. **Etapa 6 — Trazabilidad, Persistencia, Migración y 14 Pruebas:**
   - En **Trazabilidad & Pruebas**, pulsá **`▶ Ejecutar 14 pruebas ahora`** (debe mostrar `14/14 pruebas aprobadas` con reloj fijo `2026-11-27T15:00:00`).
   - Probá **`Probar migración v1 → v2`**, **`Probar copia truncada`**, **`Simular fallo de localStorage`** (y luego intentá guardar una edición para ver que el estado anterior queda intacto) y aprobá `PROP-001` para ver la creación de un **ajuste vinculado** sin reescribir antecedentes.

### 3.2 Decisiones de diseño tomadas

1. **Separación modular sin bundler ni Babel runtime:** cada archivo pesa menos de 35 KB (`domain.js`, `commands.js`, `seed.js`, `tests.js`, `ui-*.js`, `app.js`) y usa `React.createElement` directo. Esto evita errores CORS en `file://`, elimina tiempos de compilación, funciona directo en GitHub Pages y permite ejecutar el motor y las pruebas tanto en navegador como en Node.js.
2. **Derivación en lugar de contadores independientes:** `stockReservado`, `stockDisponible` y los cupos diarios se recalculan siempre desde la fuente de verdad (`pedidos`), haciendo imposible que queden desincronizados.
3. **Congelamiento histórico vs. configuración vigente:** al confirmar un encargo se persisten sus valores aplicados (`totalCLP`, `costoRealCLP`, desglose de insumos/merma/mano de obra), asegurando que cambios futuros en el catálogo no distorsionen reportes históricos.
4. **Identidad visual funcional de refugio:** estética de libreta de cocina cordillerana (`Merriweather` + `Mulish`, paleta bosque/pergamino/siena/mostaza/termas/alerta), cantidades grandes legibles mientras se cocina, textos breves de anfitrión, `Sin datos` cuando un denominador es 0 y diseño usable desde móviles de `360 px` y con teclado.

---

## 🚀 4. Cómo arrancar el proyecto y correr las pruebas

### Arrancar la app
No requiere `npm install`, servidores ni compiladores:
1. **En local:** abrí `index.html` directamente con doble clic en Chrome, Edge, Firefox o Safari (o serví la carpeta con `npx serve .` o `python -m http.server`).
2. **En GitHub Pages:** activá **Settings → Pages → Deploy from a branch (`main` / root)** y abrí la URL pública.

### Ejecutar la suite reproducible de 14 pruebas (reloj fijo `2026-11-27T15:00:00`)
1. **En la app:** **Administración → Trazabilidad & Pruebas → `▶ Ejecutar 14 pruebas ahora`**.
2. **En la consola del navegador (`F12`):** `TreePodTests.runAll()`.
3. **En Node.js (si está instalado):** `node tests.js`.

---

## 🎭 5. Funcionalidades simuladas y datos sintéticos

- **Datos 100% sintéticos:** las 22 estadías, los 60 encargos, el personal y los proveedores usan nombres inventados y correos `@example.com`. No hay datos reales ni servicios externos de cobro, mensajería, mapas o IA.
- **Pagos manuales:** sin pasarela online; el cobro de extras se registra a mano en el check-out.
- **Persistencia local:** instantánea versionada (`schemaVersion: 2`, `revision`) en `localStorage` bajo la clave `treepod_glamping_state_v2`. No promete sincronización simultánea entre dispositivos distintos.

### Cómo reiniciar o reemplazar los datos de ejemplo
1. **Desde la interfaz (1 clic):** pulsá **`↺ Demo`** en la cabecera y confirmá. Restaura la semilla oficial (22 estadías, 60 encargos, 24 insumos y 4 domos) tocando únicamente la clave `treepod_glamping_state_v2`.
2. **Desde DevTools del navegador (`F12`):** Application / Aplicación → Local Storage → eliminar `treepod_glamping_state_v2` (o ejecutar `localStorage.removeItem('treepod_glamping_state_v2')` en Consola) y recargar (`F5`).
3. **Reemplazar / migrar respaldo (`↓ JSON` / `↑ Importar`):** acepta copias `v2` o `v1` (migrando `v1 → v2` con `revision: 1`, `eventos: []`, `comandos: []` preservando IDs y cantidades). Cualquier copia truncada, con IDs duplicados o referencias inexistentes se rechaza sin restauración parcial.

---

## 🔐 6. Cómo cambiar o activar la clave del Panel de Administración

Por requisito del encargo, el acceso por roles arranca **sin contraseña** (`DEFAULT_PANEL_ACCESS_KEY = ''`). Para activar o cambiar una clave local del panel de Administración:

1. **En código (`app.js`, línea 19):**
   ```js
   const DEFAULT_PANEL_ACCESS_KEY = 'TREEPOD-2026';
   ```
2. **Desde la consola del navegador (sin editar archivos):**
   ```js
   // Activar o cambiar la clave:
   localStorage.setItem('treepod_panel_access_key', 'MI-NUEVA-CLAVE');
   location.reload();

   // Volver a acceso libre sin clave:
   localStorage.removeItem('treepod_panel_access_key');
   location.reload();
   ```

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
