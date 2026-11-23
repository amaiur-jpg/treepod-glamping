# 🌲 TreePod Glamping · Extras por Encargo & Costeo de Insumos

> **Tercer Encargo Oficial de Kodarvia**  
> **Cliente:** TreePod Glamping · Valle Las Trancas, Región de Ñuble, Chile (4 domos de montaña).  
> **Moneda:** Pesos Chilenos (CLP $).  
> **Arquitectura:** Single Page Application (SPA) completa y autónoma en un único archivo `index.html` (React 18 + Tailwind CSS + Lucide Icons + LocalStorage v2).

---

## 🏔️ 1. Identidad y Concepto de Diseño

TreePod Glamping es un refugio exclusivo situado en la cordillera de los Andes chilenos (Valle Las Trancas, camino a las Termas de Chillán), compuesto por 4 domos geodésicos inmersos en bosque nativo.

- **Estilo visual:** *Cuaderno de cocina de refugio de montaña*, leña, humo aromático y bosque andino. Textos concisos, legibles y con números grandes para fácil visualización tanto en dispositivos móviles de los huéspedes como en el taller de cocina.
- **Tipografía Oficial Google Fonts:**
  - **Títulos y encabezados:** `Merriweather` (serif cálido, editorial y rústico).
  - **Cuerpo de texto y cifras:** `Mulish` (sans-serif contemporáneo con alta legibilidad en números).
- **Paleta Oficial:**
  - 🌲 **Verde Bosque:** `#2F4A3A` (Cabeceras, marca y botones primarios)
  - 📜 **Crema Pergamino:** `#F3EEE4` (Fondo de refugio y descanso visual)
  - 🪵 **Siena Madera:** `#A0522D` (Acentos cálidos, brasas y fuego)
  - 🍯 **Mostaza Cálido:** `#E3B04B` (Badges de cortesía y destacados)
  - ♨️ **Azul Termas:** `#5C7C8A` (Tinajas calientes y notas de agua)
  - 🚨 **Rojo Alerta / Bajo Margen:** `#B33F3F` (Alertas de stock crítico y margen < 30%)
  - 🖤 **Carbón:** `#1E2421` (Texto principal de alto contraste)

---

## 👥 2. Roles y Navegación

En la barra superior se encuentra el selector de rol (acceso directo sin contraseñas, diseñado para evaluación y funcionamiento local):

### 1. 🛖 Huésped (Domo 1 al 4)
- **Selección de domo:** Permite al huésped elegir en cuál de los 4 domos se hospeda (*Domo 1 · Alerce*, *Domo 2 · Coigüe*, *Domo 3 · Roble*, *Domo 4 · Canelo*), visualizando los datos de su estadía activa (fechas, acompañantes y teléfono de contacto).
- **Carta de Extras:** 5 experiencias cordilleranas con fotografías evocadoras, horarios de servicio, horas de anticipación requeridas y disponibilidad de cupos en tiempo real para la fecha deseada.
- **Formulario de Encargo Modal:** Calcula el total en CLP de forma automática según la cantidad de personas o unidades, verifica el cupo diario disponible y valida si se cumple la anticipación mínima requerida.
- **Trazabilidad en «Mis Encargos»:** Historial de pedidos realizados por ese domo con estado en vivo (*Solicitado*, *Confirmado*, *En preparación*, *Entregado*, *Cancelado*) y botón para cancelar aplicando la política de cancelación.

### 2. 🍳 Cocina & Taller de Producción
- **Tablero del Día:** Visualización cronológica de todos los servicios programados para la fecha activa (por defecto hoy, con selector de fecha interactivo).
- **Control de Flujo:** Botones rápidos para avanzar el encargo:
  - *Confirmar e Iniciar* (reserva insumos).
  - *Iniciar Preparación* (avisa que los insumos están en fuego o montaje).
  - *Marcar como Entregado* (descuenta físicamente los insumos del stock del almacén).
- **Hoja Consolidada de Insumos del Día (Mise en Place):** Suma exacta de cada ingrediente necesario para el servicio diario (ej. kilos de lomo vetado, unidades de pan amasado, litros de leche fresca, sacos de leña), con indicación de si hay suficiente existencia en la despensa del refugio.
- **Botón de Impresión:** Permite imprimir limpiamente la orden de producción del día para la tabla de la cocina.

### 3. 💼 Administración & Costeo Integral
- **Fichas Técnicas & Escandallo:** Desglose pormenorizado de los 5 extras, detallando ingrediente por ingrediente, categoría de merma, coste base, merma calculada, mano de obra y margen comercial con alerta roja si es inferior al 30%.
- **Insumos & Inventario (24 ítems):** Tabla exhaustiva de los 24 insumos con su coste unitario, stock físico real, stock reservado por pedidos activos, stock disponible, stock mínimo de seguridad y proveedor cordillerano.
- **Compras Sugeridas (3 Días):** Cálculo automático con ventana móvil de 72 horas para anticipar faltantes antes de que impacten la operación:
  $$\text{Cantidad a Comprar} = \max(0, (\text{Requerido en 3 Días} + \text{Stock Mínimo}) - \text{Stock Disponible})$$
  Incluye botón de **Recepción Rápida de Stock** para registrar entregas de proveedores en un clic.
- **Métricas & Rentabilidad:** Gráficos de ingresos vs. costes por extra, análisis de ganancia neta, ranking de los insumos con mayor gasto acumulado y medidores de ocupación de cupos diarios.

---

## 🍽️ 3. Catálogo de Extras & Reglas de Negocio

| Extra | Precio (CLP) | Tipo | Horario | Anticipación | Cupo Diario | Temporada |
|---|---|---|---|---|---|---|
| **Desayuno cordillerano en el domo** | $14.000 / persona | Pax | 08:30 - 10:30 | 12h (límite 20:00 día anterior) | Máx 4 domos / mañana | Todo el año |
| **Parrilla a la terraza del domo** | $21.000 / persona | Pax | 19:00 - 21:00 | 24 horas | Máx 2 servicios / noche | Todo el año |
| **Canasta productos del valle** | $25.000 / canasta | Unidad | Check-in / Recepción | 48 horas | Sin cupo diario | Todo el año |
| **Sorpresa aniversario en el domo** | $35.000 / servicio | Unidad | Montaje previo a llegada | 72 horas | Máx 1 por día | Todo el año |
| **Tinaja de ciprés a leña** | $48.000 / servicio | Unidad | 18:00 - 23:00 (turnos 90 min) | 24 horas | Máx 3 por noche (1 por domo) | Abril a Noviembre |

---

## 📐 4. Fórmula Oficial de Costeo y Caso Resuelto

### 4.1 Fórmulas Matemáticas

$$\text{Costo Extra} = \sum \Big(\text{Cantidad} \times \text{Costo Unitario} \times (1 + \%\text{Merma})\Big) + (\text{Minutos de Trabajo} \times \$100/\text{min})$$

$$\text{Margen Bruto} = \frac{\text{Precio Venta} - \text{Costo Total}}{\text{Precio Venta}}$$

- **Categorías de Merma Oficiales:**
  - 📦 **Envasados:** `0%` (factor $1.00$)
  - 🥬 **Frescos y Perecibles:** `5%` (factor $1.05$)
  - 🥩 **Carne:** `10%` (factor $1.10$)
- **Tarifa de Mano de Obra:** $\$6.000\text{ CLP/hora} = \$100\text{ CLP/minuto}$.
- **Umbral de Rentabilidad:** Si el Margen es inferior al **30%**, la interfaz destaca una etiqueta roja `ALERTA: Margen bajo (<30%)`.

### 4.2 Verificación del Caso Resuelto Oficial: 1 Desayuno Cordillerano ($14.000 CLP)

Desglose exacto de los 10 ingredientes del escandallo oficial:

| Insumo | Categoría Merma | Cantidad | Costo Unitario | Costo Base | % Merma | Costo c/Merma |
|---|---|---|---|---|---|---|
| Harina seleccionada | Envasados | 150 g (0,15 kg) | $1.100 / kg | $165 | 0% | $165,00 |
| Huevos de campo libres | Frescos | 2 un | $220 / un | $440 | 5% | $462,00 |
| Queso chanco mantecoso | Frescos | 60 g (0,06 kg) | $9.000 / kg | $540 | 5% | $567,00 |
| Jamón pierna artesanal | Carne | 50 g (0,05 kg) | $11.000 / kg | $550 | 10% | $605,00 |
| Mermelada casera del valle | Envasados | 40 g (0,04 kg) | $4.000 / kg | $160 | 0% | $160,00 |
| Palta hass madura | Frescos | 0,5 un (media palta) | $1.600 / un | $800 | 5% | $840,00 |
| Fruta fresca de estación | Frescos | 150 g (0,15 kg) | $2.000 / kg | $300 | 5% | $315,00 |
| Cápsulas de café especialidad | Envasados | 2 un | $450 / un | $900 | 0% | $900,00 |
| Jugo natural exprimido | Envasados | 300 ml (0,3 L) | $1.500 / L | $450 | 0% | $450,00 |
| Leche entera de campo | Frescos | 100 ml (0,1 L) | $1.100 / L | $110 | 5% | $115,50 |
| **Total Insumos** | — | — | — | **$4.415** | — | **$4.514,50** |
| **Mano de Obra (15 min)** | Especializada | 15 min | $100 / min | **$1.500** | 0% | **$1.500,00** |
| **TOTAL COSTO SERVICIO** | — | — | — | **$5.915** | — | **$6.014,50** |

- **Margen Base (Sin Merma):**
  $$\text{Margen Base} = \frac{\$14.000 - \$5.915}{\$14.000} = \frac{\$8.085}{\$14.000} = \mathbf{57,75\% \approx 57,8\%}$$
- **Margen Operativo Real (Con Mermas):**
  $$\text{Margen Real} = \frac{\$14.000 - \$6.014,50}{\$14.000} = \frac{\$7.985,50}{\$14.000} = \mathbf{57,04\% \approx 57,0\%}$$

Ambos valores se visualizan en paralelo en la Ficha Técnica para total transparencia entre costo teórico y costo operativo real.

---

## 🔄 5. Ciclo de Vida del Encargo y Stock

1. **Solicitado:** El huésped crea el encargo desde su domo. No compromete stock todavía.
2. **Confirmado:** Cocina o Administración aprueba el pedido. El sistema verifica que haya **Stock Disponible** ($\text{Físico} - \text{Reservado}$).
   - Si falta algún insumo, el sistema **bloquea la confirmación** e indica con precisión qué ingrediente falta y en qué cantidad.
   - Si hay suficiente, los insumos pasan a **Stock Reservado**.
3. **En preparación:** El taller de cocina inicia el montaje, fuego o mise en place.
4. **Entregado:** Se entrega el servicio en el domo correspondiente. El sistema **descuenta físicamente del stock de almacén** y libera la reserva.
5. **Cancelación:**
   - **Con $\ge 24\text{ horas}$ de antelación:** Cancelación gratuita para el huésped ($0 CLP) y liberación íntegra de insumos reservados.
   - **Con $< 24\text{ horas}$ de antelación:** Se cobra al huésped el coste exacto de los insumos frescos y carnes ya procesados con su merma; los insumos secos no perecibles se devuelven al stock sin recargo.

---

## 💾 6. Persistencia y Control de Datos

- **Almacenamiento Local:** Se guarda de forma automática en el navegador bajo la clave `treepod_glamping_state_v2` (`schemaVersion: 2, revision: 1`).
- **Botón Restablecer Demostración:** Vuelve en cualquier momento a la semilla inicial de 4 domos, 24 insumos, 5 extras y pedidos de prueba.
- **Exportación / Importación JSON:** Copias de seguridad completas en archivo `.json` para respaldar o restaurar datos sin conexión.

---

## 🛡️ 7. Cumplimiento de las Normas Estrictas de Entrega Kodarvia

Este proyecto implementa rigurosamente los estándares oficiales de entrega de Kodarvia:

1. **Etiqueta Viewport Móvil de 360 px:**
   - Cabecera HTML configurada con `<meta name="viewport" content="width=device-width, initial-scale=1.0, minimum-scale=1.0">` y estilos CSS con `min-width: 360px`.
   - Diseño responsivo probado para evitar scroll horizontal, cortes de texto o desbordamiento en pantallas móviles estrechas desde 360 px.
2. **Datos Sintéticos con `@example.com`:**
   - Todos los huéspedes ficticios cuentan con correos de prueba terminados en `@example.com` (`matias.silva@example.com`, `camila.morales@example.com`, `ignacio.krause@example.com`, `valentina.soto@example.com`).
   - Nombres de fantasía y proveedores locales ficticios sin exposición de datos personales reales.
3. **Advertencia en Pantalla de Acceso Local por Rol sin Contraseña:**
   - Banner visible fijado en la cabecera:  
     *«Modo demostración: Acceso local por rol sin verificación de identidad (sin contraseña para evaluación técnica). Datos 100% sintéticos (@example.com).»*
4. **Repositorio Limpio:**
   - La carpeta del proyecto contiene única y exclusivamente dos archivos:
     - `index.html` (SPA completa con todo el código, librerías por CDN y lógica).
     - `README.md` (documentación exhaustiva del negocio y técnica).
5. **Persistencia Segura («Guardar primero, avisar después»):**
   - El estado se mantiene íntegro en memoria ante cualquier saturación de `localStorage`, evitando la pérdida de información en formularios o rotura de stock.

---

## 🚀 8. Cómo Abrir la Aplicación

No requiere instalar Node.js, compiladores ni servidores locales:
1. Haz doble clic directamente en el archivo:
   `C:\Users\panba\OneDrive\Escritorio\PROYECTOS\TreePodGlamping\index.html`
2. Se abrirá de inmediato en cualquier navegador web moderno (Google Chrome, Microsoft Edge, Firefox o Safari).

---
*TreePod Glamping · Valle Las Trancas, Ñuble, Chile · Kodarvia 2026*
