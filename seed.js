// ============================================================================
// TreePod Glamping · Semilla Sintética Determinista (Datos 100% de ejemplo)
// 4 domos/estadías (@example.com), 24 insumos oficiales, 5 extras con recetas
// íntegras, 60 encargos en 6 meses y todos los estados, 6 comandos (5 aplicados
// + 1 rechazado), 2 propuestas (1 pendiente + 1 rechazada), 1 cierre y 1 ajuste.
// ============================================================================
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./domain.js'));
  } else {
    root.TreePodSeed = factory(root.TreePodDomain);
  }
})(typeof self !== 'undefined' ? self : this, function (Domain) {
  'use strict';

  const DEFAULT_TODAY = '2026-11-27'; // Viernes a la tarde en Valle Las Trancas
  const DEFAULT_TOMORROW = '2026-11-28'; // Sábado con la escena del briefing

  function buildDomos() {
    return [
      {
        id: 1,
        numero: 1,
        nombre: 'Domo 1 · Alerce',
        subtitulo: 'Cobijado entre robles y canelos nativos',
        huespedes: 'Matías Silva & Francisca Valenzuela',
        email: 'matias.silva@example.com',
        pax: 2,
        checkIn: '2026-11-26',
        checkOut: '2026-11-30',
        telefono: '+56 9 5550 1101',
        estadoEstadia: 'activa'
      },
      {
        id: 2,
        numero: 2,
        nombre: 'Domo 2 · Coigüe',
        subtitulo: 'Junto al sonido del Río Renegado',
        huespedes: 'Camila Morales & Diego Rivas',
        email: 'camila.morales@example.com',
        pax: 2,
        checkIn: '2026-11-27',
        checkOut: '2026-11-30',
        telefono: '+56 9 5550 1102',
        estadoEstadia: 'activa'
      },
      {
        id: 3,
        numero: 3,
        nombre: 'Domo 3 · Roble',
        subtitulo: 'Mirador panorámico al Volcán Chillán',
        huespedes: 'Familia Krause (Ignacio & 3 pers)',
        email: 'ignacio.krause@example.com',
        pax: 4,
        checkIn: '2026-11-27',
        checkOut: '2026-12-01',
        telefono: '+56 9 5550 1103',
        estadoEstadia: 'activa'
      },
      {
        id: 4,
        numero: 4,
        nombre: 'Domo 4 · Canelo',
        subtitulo: 'Refugio íntimo en la ladera alta',
        huespedes: 'Valentina Soto & Joaquín Baeza',
        email: 'valentina.soto@example.com',
        pax: 2,
        checkIn: '2026-11-26',
        checkOut: '2026-11-29',
        telefono: '+56 9 5550 1104',
        estadoEstadia: 'activa'
      }
    ];
  }

  // Exactamente 24 insumos con unidades en kg, L o un
  function buildInsumos() {
    return [
      // 10 insumos del Desayuno cordillerano (valores literales del briefing)
      { id: 'ins_harina', nombre: 'Harina de trigo seleccionada', unidad: 'kg', categoriaMerma: 'envasados', costoUnitario: 1100, stockFisico: 6.5, stockMinimo: 2.5, proveedor: 'Molino San Carlos · molino@example.com' },
      { id: 'ins_huevos', nombre: 'Huevos de campo libres', unidad: 'un', categoriaMerma: 'frescos', costoUnitario: 220, stockFisico: 42, stockMinimo: 18, proveedor: 'Granja El Roble · granja@example.com' },
      { id: 'ins_queso', nombre: 'Queso chanco mantecoso', unidad: 'kg', categoriaMerma: 'frescos', costoUnitario: 9000, stockFisico: 3.2, stockMinimo: 1.2, proveedor: 'Quesería Cordillera · queseria@example.com' },
      { id: 'ins_jamon', nombre: 'Jamón pierna artesanal', unidad: 'kg', categoriaMerma: 'frescos', costoUnitario: 11000, stockFisico: 2.4, stockMinimo: 1.0, proveedor: 'Cecinas San Carlos · cecinas@example.com' },
      { id: 'ins_mermelada', nombre: 'Mermelada casera del valle', unidad: 'kg', categoriaMerma: 'envasados', costoUnitario: 4000, stockFisico: 3.5, stockMinimo: 1.2, proveedor: 'Conservas Nevados · conservas@example.com' },
      { id: 'ins_palta', nombre: 'Palta hass madura', unidad: 'un', categoriaMerma: 'frescos', costoUnitario: 1600, stockFisico: 2, stockMinimo: 6, proveedor: 'Almacén del Valle · almacen@example.com' },
      { id: 'ins_fruta', nombre: 'Fruta fresca de estación', unidad: 'kg', categoriaMerma: 'frescos', costoUnitario: 2000, stockFisico: 4.5, stockMinimo: 2.0, proveedor: 'Huerto Las Trancas · huerto@example.com' },
      { id: 'ins_cafe_capsula', nombre: 'Cápsula de café de especialidad', unidad: 'un', categoriaMerma: 'envasados', costoUnitario: 450, stockFisico: 48, stockMinimo: 20, proveedor: 'Tostaduría Ñuble · cafe@example.com' },
      { id: 'ins_jugo', nombre: 'Jugo natural prensado', unidad: 'L', categoriaMerma: 'envasados', costoUnitario: 1500, stockFisico: 7.5, stockMinimo: 3.0, proveedor: 'Jugos del Valle · jugos@example.com' },
      { id: 'ins_leche', nombre: 'Leche entera fresca de campo', unidad: 'L', categoriaMerma: 'frescos', costoUnitario: 1100, stockFisico: 6.0, stockMinimo: 2.5, proveedor: 'Lácteos San Fabián · lacteos@example.com' },

      // Leña para Tinaja ($260/kg, 18 kg por servicio)
      { id: 'ins_lena_kg', nombre: 'Leña seca seleccionada roble', unidad: 'kg', categoriaMerma: 'envasados', costoUnitario: 260, stockFisico: 160, stockMinimo: 72, proveedor: 'Forestal Las Trancas · forestal@example.com' },

      // Insumos Parrilla a la terraza (6 insumos)
      { id: 'ins_lomo', nombre: 'Lomo vetado premium', unidad: 'kg', categoriaMerma: 'carne', costoUnitario: 18000, stockFisico: 4.2, stockMinimo: 2.0, proveedor: 'Carnes Ñuble · carnes@example.com' },
      { id: 'ins_chorizo', nombre: 'Chorizo artesanal parrillero', unidad: 'un', categoriaMerma: 'carne', costoUnitario: 1400, stockFisico: 18, stockMinimo: 8, proveedor: 'Cecinas Chillán · cecinas.chillan@example.com' },
      { id: 'ins_carbon', nombre: 'Bolsa carbón de espino 3 kg', unidad: 'un', categoriaMerma: 'envasados', costoUnitario: 3200, stockFisico: 10, stockMinimo: 4, proveedor: 'Leñas & Carbón Pinto · carbon@example.com' },
      { id: 'ins_ensalada_mix', nombre: 'Mix tomate y cebolla ensalada', unidad: 'kg', categoriaMerma: 'frescos', costoUnitario: 2000, stockFisico: 5.0, stockMinimo: 2.0, proveedor: 'Feria Valle Central · feria@example.com' },
      { id: 'ins_papas', nombre: 'Papas cordilleranas al plomo', unidad: 'kg', categoriaMerma: 'frescos', costoUnitario: 1200, stockFisico: 9.0, stockMinimo: 3.5, proveedor: 'Agrícola San Carlos · agricola@example.com' },
      { id: 'ins_chimi', nombre: 'Chimichurri con cilantro fresco', unidad: 'L', categoriaMerma: 'frescos', costoUnitario: 8000, stockFisico: 1.5, stockMinimo: 0.5, proveedor: 'Elaboración Refugio · cocina@example.com' },

      // Insumos Canasta productos del valle (5 insumos)
      { id: 'ins_vino', nombre: 'Vino Carménère Reserva Itata', unidad: 'un', categoriaMerma: 'envasados', costoUnitario: 5500, stockFisico: 14, stockMinimo: 5, proveedor: 'Viñas Itata · vinas@example.com' },
      { id: 'ins_frutos_secos', nombre: 'Mix frutos secos tostados', unidad: 'kg', categoriaMerma: 'envasados', costoUnitario: 12000, stockFisico: 2.8, stockMinimo: 1.0, proveedor: 'Frutos Coihueco · frutos@example.com' },
      { id: 'ins_miel', nombre: 'Frasco miel pura de ulmo 250 g', unidad: 'un', categoriaMerma: 'envasados', costoUnitario: 2900, stockFisico: 12, stockMinimo: 4, proveedor: 'Colmenares Shangri-La · miel@example.com' },
      { id: 'ins_queso_cabra', nombre: 'Queso madurado de cabra', unidad: 'kg', categoriaMerma: 'frescos', costoUnitario: 14000, stockFisico: 2.2, stockMinimo: 0.8, proveedor: 'Quesos San Fabián · quesos@example.com' },
      { id: 'ins_chocolates', nombre: 'Caja bombones avellana nativa', unidad: 'un', categoriaMerma: 'envasados', costoUnitario: 2400, stockFisico: 12, stockMinimo: 4, proveedor: 'Chocolatería Termas · cacao@example.com' },

      // Insumos Sorpresa aniversario (2 insumos)
      { id: 'ins_espumante', nombre: 'Espumante Brut Método Tradicional', unidad: 'un', categoriaMerma: 'envasados', costoUnitario: 7500, stockFisico: 9, stockMinimo: 3, proveedor: 'Viña Cucha Cucha · espumante@example.com' },
      { id: 'ins_deco_flores', nombre: 'Ramillete silvestre y set velas LED', unidad: 'un', categoriaMerma: 'frescos', costoUnitario: 7200, stockFisico: 5, stockMinimo: 2, proveedor: 'Floristería Recinto · flores@example.com' }
    ];
  }

  function buildExtras() {
    return [
      {
        id: 'extra_desayuno',
        nombre: 'Desayuno cordillerano en el domo',
        categoria: 'Gastronomía',
        descripcion: 'Canasta tibia llevada al domo: pan amasado del día con harina seleccionada, huevos de campo, queso chanco, jamón, mermelada casera, media palta, fruta fresca, 2 cápsulas de café, jugo natural y leche.',
        precioCLP: 14000,
        unidadPrecio: 'por_persona',
        horarioServicio: '08:30 - 10:30',
        anticipacionHoras: 12,
        reglaAnticipacion: 'Se pide hasta las 20:00 del día anterior.',
        cupoMaximoDiario: 4,
        temporada: 'Todo el año',
        temporadaMesInicio: 1,
        temporadaMesFin: 12,
        minutosTrabajo: 15,
        icono: 'coffee',
        receta: [
          { insumoId: 'ins_harina', cantidad: 0.15, nota: '150 g harina para pan del día' },
          { insumoId: 'ins_huevos', cantidad: 2, nota: '2 huevos de campo' },
          { insumoId: 'ins_queso', cantidad: 0.06, nota: '60 g queso chanco' },
          { insumoId: 'ins_jamon', cantidad: 0.05, nota: '50 g jamón pierna' },
          { insumoId: 'ins_mermelada', cantidad: 0.04, nota: '40 g mermelada casera' },
          { insumoId: 'ins_palta', cantidad: 0.5, nota: 'Media palta hass' },
          { insumoId: 'ins_fruta', cantidad: 0.15, nota: '150 g fruta fresca' },
          { insumoId: 'ins_cafe_capsula', cantidad: 2, nota: '2 cápsulas de café' },
          { insumoId: 'ins_jugo', cantidad: 0.3, nota: '300 ml jugo natural' },
          { insumoId: 'ins_leche', cantidad: 0.1, nota: '100 ml leche fresca' }
        ]
      },
      {
        id: 'extra_parrilla',
        nombre: 'Parrilla a la terraza del domo',
        categoria: 'Fuego & Parrilla',
        descripcion: 'Brasas encendidas en la terraza privada con 350 g de lomo vetado, chorizo artesanal, ensalada chilena recién aliñada, papas al plomo y chimichurri casero.',
        precioCLP: 21000,
        unidadPrecio: 'por_persona',
        horarioServicio: '19:00 - 21:00',
        anticipacionHoras: 24,
        reglaAnticipacion: 'Mínimo 24 horas de anticipación.',
        cupoMaximoDiario: 2,
        temporada: 'Todo el año',
        temporadaMesInicio: 1,
        temporadaMesFin: 12,
        minutosTrabajo: 35,
        icono: 'flame',
        receta: [
          { insumoId: 'ins_lomo', cantidad: 0.35, nota: '350 g lomo vetado (carne 10% merma)' },
          { insumoId: 'ins_chorizo', cantidad: 1, nota: '1 chorizo artesanal (carne 10% merma)' },
          { insumoId: 'ins_carbon', cantidad: 0.5, nota: '1/2 bolsa carbón de espino' },
          { insumoId: 'ins_ensalada_mix', cantidad: 0.3, nota: '300 g tomate y cebolla' },
          { insumoId: 'ins_papas', cantidad: 0.3, nota: '300 g papas al plomo' },
          { insumoId: 'ins_chimi', cantidad: 0.05, nota: '50 ml chimichurri casero' }
        ]
      },
      {
        id: 'extra_canasta',
        nombre: 'Canasta de productos del valle',
        categoria: 'Bienvenida & Despensa',
        descripcion: 'Selección regional entregada en el check-in: Carménère del Valle de Itata, frutos secos tostados, miel pura de ulmo, queso madurado de cabra y bombones artesanales.',
        precioCLP: 25000,
        unidadPrecio: 'por_canasta',
        horarioServicio: 'Entrega en check-in',
        anticipacionHoras: 48,
        reglaAnticipacion: 'Mínimo 48 horas de anticipación.',
        cupoMaximoDiario: null,
        temporada: 'Todo el año',
        temporadaMesInicio: 1,
        temporadaMesFin: 12,
        minutosTrabajo: 15,
        icono: 'basket',
        receta: [
          { insumoId: 'ins_vino', cantidad: 1, nota: '1 botella Carménère Itata' },
          { insumoId: 'ins_frutos_secos', cantidad: 0.12, nota: '120 g frutos secos' },
          { insumoId: 'ins_miel', cantidad: 1, nota: '1 frasco miel de ulmo' },
          { insumoId: 'ins_queso_cabra', cantidad: 0.12, nota: '120 g queso de cabra' },
          { insumoId: 'ins_chocolates', cantidad: 1, nota: '1 caja bombones avellana' }
        ]
      },
      {
        id: 'extra_aniversario',
        nombre: 'Sorpresa de aniversario o celebración',
        categoria: 'Celebración',
        descripcion: 'Ambientación armada en el domo antes de la llegada: Espumante Brut helado, ramillete de flores silvestres del bosque, velas cálidas y bombones finos.',
        precioCLP: 35000,
        unidadPrecio: 'por_servicio',
        horarioServicio: 'Armado antes de la llegada',
        anticipacionHoras: 72,
        reglaAnticipacion: 'Mínimo 72 horas de anticipación.',
        cupoMaximoDiario: 1,
        temporada: 'Todo el año',
        temporadaMesInicio: 1,
        temporadaMesFin: 12,
        minutosTrabajo: 45,
        icono: 'gift',
        receta: [
          { insumoId: 'ins_espumante', cantidad: 1, nota: '1 botella Espumante Brut' },
          { insumoId: 'ins_deco_flores', cantidad: 1, nota: '1 ramo silvestre y set velas' },
          { insumoId: 'ins_chocolates', cantidad: 1, nota: '1 caja bombones artesanales' }
        ]
      },
      {
        id: 'extra_tinaja',
        nombre: 'Tinaja de ciprés privada temperada a leña',
        categoria: 'Bienestar & Montaña',
        descripcion: 'Sesión nocturna de tinaja privada a 39 °C calentada con 18 kg de leña seca de roble nativo bajo el cielo cordillerano.',
        precioCLP: 48000,
        unidadPrecio: 'por_servicio',
        horarioServicio: '18:00 - 23:00',
        anticipacionHoras: 24,
        reglaAnticipacion: 'Temporada abril a noviembre. Máx. 1 por domo y noche.',
        cupoMaximoDiario: 3,
        temporada: 'Abril a Noviembre',
        temporadaMesInicio: 4,
        temporadaMesFin: 11,
        minutosTrabajo: 40,
        icono: 'bath',
        receta: [
          { insumoId: 'ins_lena_kg', cantidad: 18, nota: '18 kg de leña seca a $260/kg' }
        ]
      }
    ];
  }

  function makeOrder(id, domoId, extra, cantidadPax, fechaServicio, horaServicio, estado, notas, insumos, extraOpts) {
    const c = Domain.calcularCostosExtra(extra, insumos);
    const mult = Domain.factorMultiplicador(extra, cantidadPax);
    const totalCLP = Domain.roundMoney(extra.precioCLP * mult);
    const costoEstimadoCLP = Domain.roundMoney(c.costoTotalConMerma * mult);
    const opts = extraOpts || {};

    let costoRealCLP = null;
    let costoInsumosCongeladoCLP = null;
    let mermaCongeladaCLP = null;
    let manoObraCongeladaCLP = null;
    let insumosCobradosCancelacion = 0;

    if (estado === 'confirmado' || estado === 'en_preparacion' || estado === 'entregado') {
      costoRealCLP = costoEstimadoCLP;
      costoInsumosCongeladoCLP = Domain.roundMoney(c.costoInsumosConMerma * mult);
      mermaCongeladaCLP = Domain.roundMoney(c.mermaValorizada * mult);
      manoObraCongeladaCLP = Domain.roundMoney(c.costoManoObra * mult);
    } else if (estado === 'cancelado' && opts.tardia) {
      insumosCobradosCancelacion = Domain.roundMoney(c.costoInsumosFrescosConMerma * mult);
      costoRealCLP = insumosCobradosCancelacion;
    }

    return {
      id,
      domoId,
      extraId: extra.id,
      cantidadPax: extra.unidadPrecio === 'por_persona' ? cantidadPax : 1,
      fechaServicio,
      horaServicio,
      fechaSolicitud: Domain.addDaysISO(fechaServicio, -2) + 'T15:00:00Z',
      estado,
      precioUnitarioCLP: extra.precioCLP,
      totalCLP,
      costoEstimadoCLP,
      costoRealCLP,
      costoInsumosCongeladoCLP,
      mermaCongeladaCLP,
      manoObraCongeladaCLP,
      notas: notas || '',
      insumosCobradosCancelacion,
      afectadoPorReprogramacion: false,
      cobradoCheckOut: estado === 'entregado'
    };
  }

  // Genera exactamente 60 encargos deterministas en 6 meses (Junio a Noviembre 2026)
  // incluyendo la escena exacta del viernes/sábado del briefing
  function build60Pedidos(extras, insumos) {
    const byId = {};
    extras.forEach(e => { byId[e.id] = e; });
    const pedidos = [];
    let seq = 1;
    const nextId = () => 'ENC-' + String(seq++).padStart(3, '0');

    // --- A) 44 encargos históricos (Junio a Octubre 2026 + principios de Noviembre) ---
    // Meses: 2026-06 (8), 2026-07 (9), 2026-08 (9), 2026-09 (9), 2026-10 (9) = 44 encargos
    const historialPlan = [
      { ym: '2026-06', count: 8 },
      { ym: '2026-07', count: 9 },
      { ym: '2026-08', count: 9 },
      { ym: '2026-09', count: 9 },
      { ym: '2026-10', count: 9 }
    ];
    const extraCycle = ['extra_desayuno', 'extra_tinaja', 'extra_parrilla', 'extra_canasta', 'extra_desayuno', 'extra_aniversario', 'extra_desayuno', 'extra_parrilla', 'extra_tinaja'];
    const horasByExtra = {
      extra_desayuno: '09:00',
      extra_parrilla: '20:00',
      extra_canasta: '15:00',
      extra_aniversario: '16:30',
      extra_tinaja: '21:00'
    };

    historialPlan.forEach((m, mIdx) => {
      for (let i = 0; i < m.count; i++) {
        const extraId = extraCycle[(i + mIdx) % extraCycle.length];
        const extra = byId[extraId];
        const domoId = ((i + mIdx) % 4) + 1;
        const day = String(Math.min(28, 3 + i * 3)).padStart(2, '0');
        const fecha = `${m.ym}-${day}`;
        const pax = extra.unidadPrecio === 'por_persona' ? (domoId === 3 ? 4 : 2) : 1;
        // 1 cancelado por mes para mostrar métricas reales (alternando tardía y a tiempo)
        const isCancel = (i === m.count - 1);
        const estado = isCancel ? 'cancelado' : 'entregado';
        const tardia = isCancel && (mIdx % 2 === 0);
        const nota = isCancel
          ? (tardia ? 'Cancelado <24h: cargo de insumos frescos.' : 'Cancelado >=24h sin cargo.')
          : 'Servicio entregado y cobrado en check-out.';
        pedidos.push(makeOrder(nextId(), domoId, extra, pax, fecha, horasByExtra[extraId], estado, nota, insumos, { tardia }));
      }
    });

    // --- B) 4 encargos entregados a principios de Noviembre 2026 (2026-11) ---
    pedidos.push(makeOrder(nextId(), 1, byId.extra_desayuno, 2, '2026-11-07', '08:30', 'entregado', 'Pan amasado recién salido.', insumos));
    pedidos.push(makeOrder(nextId(), 2, byId.extra_parrilla, 2, '2026-11-08', '19:30', 'entregado', 'Carne a punto.', insumos));
    pedidos.push(makeOrder(nextId(), 3, byId.extra_tinaja, 1, '2026-11-14', '20:30', 'entregado', 'Leña de roble bien seca.', insumos));
    pedidos.push(makeOrder(nextId(), 4, byId.extra_canasta, 1, '2026-11-15', '15:00', 'entregado', 'Entregada en el check-in.', insumos));

    // --- C) Viernes 2026-11-27 (hoy): 2 en_preparacion + 1 entregado + 1 cancelado <24h ---
    pedidos.push(makeOrder(nextId(), 1, byId.extra_desayuno, 2, DEFAULT_TODAY, '08:30', 'entregado', 'Entregado temprano al Domo 1.', insumos));
    pedidos.push(makeOrder(nextId(), 4, byId.extra_canasta, 1, DEFAULT_TODAY, '15:30', 'en_preparacion', 'Armando canasta de bienvenida.', insumos));
    pedidos.push(makeOrder(nextId(), 2, byId.extra_tinaja, 1, DEFAULT_TODAY, '20:00', 'en_preparacion', 'Calentando agua con 18 kg de leña.', insumos));
    pedidos.push(makeOrder(nextId(), 1, byId.extra_parrilla, 2, DEFAULT_TODAY, '19:30', 'cancelado', 'Cancelado <24h por cambio de itinerario.', insumos, { tardia: true }));

    // --- D) Sábado 2026-11-28 (LA ESCENA EXACTA DEL BRIEFING): ---
    // 4 desayunos en el domo (4 domos x 2 pax = 8 pax -> 1,2 kg harina, 16 huevos, 4 paltas y solo hay 2 en stock!),
    // 1 parrilla en terraza, 1 sorpresa aniversario, 2 tinajas -> 8 encargos confirmados
    pedidos.push(makeOrder(nextId(), 1, byId.extra_desayuno, 2, DEFAULT_TOMORROW, '08:30', 'confirmado', 'Desayuno sábado Domo 1 (2 pax).', insumos));
    pedidos.push(makeOrder(nextId(), 2, byId.extra_desayuno, 2, DEFAULT_TOMORROW, '09:00', 'confirmado', 'Desayuno sábado Domo 2 (2 pax).', insumos));
    pedidos.push(makeOrder(nextId(), 3, byId.extra_desayuno, 2, DEFAULT_TOMORROW, '09:30', 'confirmado', 'Desayuno sábado adultos Domo 3 (2 pax).', insumos));
    pedidos.push(makeOrder(nextId(), 4, byId.extra_desayuno, 2, DEFAULT_TOMORROW, '10:00', 'confirmado', 'Desayuno sábado Domo 4 (2 pax).', insumos));
    pedidos.push(makeOrder(nextId(), 3, byId.extra_parrilla, 4, DEFAULT_TOMORROW, '19:30', 'confirmado', 'Parrilla familiar en terraza Domo 3.', insumos));
    pedidos.push(makeOrder(nextId(), 2, byId.extra_aniversario, 1, DEFAULT_TOMORROW, '17:00', 'confirmado', 'Aniversario 5 años · tarjeta en mesa.', insumos));
    pedidos.push(makeOrder(nextId(), 1, byId.extra_tinaja, 1, DEFAULT_TOMORROW, '20:00', 'confirmado', 'Tinaja bajo estrellas Domo 1.', insumos));
    pedidos.push(makeOrder(nextId(), 4, byId.extra_tinaja, 1, DEFAULT_TOMORROW, '21:30', 'confirmado', 'Tinaja nocturna Domo 4.', insumos));

    // Total hasta acá: 44 + 4 + 4 + 8 = 60? Espera, verifiquemos:
    // 44 + 4 = 48; + 4 (hoy) = 52; + 8 (sábado) = 60!
    // Añadamos 2 encargos en estado 'solicitado' reemplazando 2 históricos para que haya TODOS los estados (incluyendo solicitado) y exactamente 60 encargos!
    pedidos.shift(); // quita 2 históricos viejos
    pedidos.shift();
    pedidos.push(makeOrder('ENC-059', 1, byId.extra_desayuno, 2, '2026-11-29', '09:00', 'solicitado', 'Pendiente de confirmar (esperando reposición de paltas).', insumos));
    pedidos.push(makeOrder('ENC-060', 3, byId.extra_canasta, 1, '2026-11-29', '12:00', 'solicitado', 'Pedido para excursión del domingo.', insumos));

    // Re-numerar IDs ordenados cronológicamente (más recientes primero en vista, IDs únicos ENC-001..ENC-060)
    return pedidos.map((p, idx) => ({
      ...p,
      id: 'ENC-' + String(idx + 1).padStart(3, '0')
    })).reverse();
  }

  function createInitialSeed() {
    const domos = buildDomos();
    const insumos = buildInsumos();
    const extras = buildExtras();
    const pedidos = build60Pedidos(extras, insumos);

    // Referencias reales existentes en la semilla
    const pedidoConfirmado = pedidos.find(p => p.estado === 'confirmado' && p.extraId === 'extra_desayuno') || pedidos[0];
    const pedidoParrilla = pedidos.find(p => p.estado === 'confirmado' && p.extraId === 'extra_parrilla') || pedidos[1];
    const pedidoEntregado = pedidos.find(p => p.estado === 'entregado') || pedidos[2];
    const pedidoSolicitado = pedidos.find(p => p.estado === 'solicitado') || pedidos[3];

    // 6 comandos: 5 aplicados (revisiones consecutivas 1..5) + 1 rechazado sin evento de dominio
    const comandos = [
      {
        id: 'CMD-001',
        revision: 1,
        revisionEsperada: 0,
        tipo: 'CREAR_ENCARGO',
        entidad: pedidoEntregado.id,
        actor: 'matias.silva@example.com',
        fecha: '2026-11-26T17:10:00Z',
        estado: 'APLICADO',
        motivo: 'Solicitud inicial de desayuno cordillerano Domo 1',
        payloadHash: 'seed-cmd-001',
        resultado: { pedidoId: pedidoEntregado.id, estado: 'solicitado' }
      },
      {
        id: 'CMD-002',
        revision: 2,
        revisionEsperada: 1,
        tipo: 'CONFIRMAR_ENCARGO',
        entidad: pedidoEntregado.id,
        actor: 'cocina.refugio@example.com',
        fecha: '2026-11-26T18:00:00Z',
        estado: 'APLICADO',
        motivo: 'Stock verificado, insumos reservados y costo congelado',
        payloadHash: 'seed-cmd-002',
        resultado: { pedidoId: pedidoEntregado.id, estado: 'confirmado' }
      },
      {
        id: 'CMD-003',
        revision: 3,
        revisionEsperada: 2,
        tipo: 'ENTREGAR_ENCARGO',
        entidad: pedidoEntregado.id,
        actor: 'cocina.refugio@example.com',
        fecha: '2026-11-27T08:40:00Z',
        estado: 'APLICADO',
        motivo: 'Despacho a Domo 1 y descuento físico de stock',
        payloadHash: 'seed-cmd-003',
        resultado: { pedidoId: pedidoEntregado.id, estado: 'entregado' }
      },
      {
        id: 'CMD-004',
        revision: 4,
        revisionEsperada: 3,
        tipo: 'CONFIRMAR_ENCARGO',
        entidad: pedidoConfirmado.id,
        actor: 'admin.refugio@example.com',
        fecha: '2026-11-27T11:15:00Z',
        estado: 'APLICADO',
        motivo: 'Confirmación de desayuno sábado en tablero de cocina',
        payloadHash: 'seed-cmd-004',
        resultado: { pedidoId: pedidoConfirmado.id, estado: 'confirmado' }
      },
      {
        id: 'CMD-005',
        revision: 5,
        revisionEsperada: 4,
        tipo: 'CONFIRMAR_ENCARGO',
        entidad: pedidoParrilla.id,
        actor: 'admin.refugio@example.com',
        fecha: '2026-11-27T12:00:00Z',
        estado: 'APLICADO',
        motivo: 'Confirmación de parrilla familiar Domo 3 y reserva de lomo',
        payloadHash: 'seed-cmd-005',
        resultado: { pedidoId: pedidoParrilla.id, estado: 'confirmado' }
      },
      {
        id: 'CMD-006',
        revision: null,
        revisionEsperada: 5,
        tipo: 'CONFIRMAR_ENCARGO',
        entidad: pedidoSolicitado.id,
        actor: 'cocina.refugio@example.com',
        fecha: '2026-11-27T16:20:00Z',
        estado: 'RECHAZADO',
        motivo: 'Rechazado sin evento: faltan paltas hass disponibles (solo 2 en stock físico y 4 ya reservadas para el sábado)',
        payloadHash: 'seed-cmd-006',
        resultado: null
      }
    ];

    // 5 eventos correspondientes a los 5 comandos aplicados (CMD-006 rechazado NO genera evento)
    const eventos = [
      { id: 'EVT-0001', comandoOrigenId: 'CMD-001', entidad: pedidoEntregado.id, estadoAnterior: null, estadoNuevo: 'solicitado', fecha: '2026-11-26T17:10:00Z', efecto: 'Encargo creado en estado solicitado' },
      { id: 'EVT-0002', comandoOrigenId: 'CMD-002', entidad: pedidoEntregado.id, estadoAnterior: 'solicitado', estadoNuevo: 'confirmado', fecha: '2026-11-26T18:00:00Z', efecto: 'Insumos reservados y precios congelados' },
      { id: 'EVT-0003', comandoOrigenId: 'CMD-003', entidad: pedidoEntregado.id, estadoAnterior: 'en_preparacion', estadoNuevo: 'entregado', fecha: '2026-11-27T08:40:00Z', efecto: 'Entregado en el domo y stock descontado' },
      { id: 'EVT-0004', comandoOrigenId: 'CMD-004', entidad: pedidoConfirmado.id, estadoAnterior: 'solicitado', estadoNuevo: 'confirmado', fecha: '2026-11-27T11:15:00Z', efecto: 'Desayuno sábado confirmado y cupo descontado' },
      { id: 'EVT-0005', comandoOrigenId: 'CMD-005', entidad: pedidoParrilla.id, estadoAnterior: 'solicitado', estadoNuevo: 'confirmado', fecha: '2026-11-27T12:00:00Z', efecto: 'Parrilla sábado confirmada y carne reservada' }
    ];

    // 2 propuestas (1 pendiente y 1 rechazada) con 2 actores sintéticos distintos
    const propuestas = [
      {
        id: 'PROP-001',
        registroId: pedidoParrilla.id,
        versionPartida: 5,
        cambioSolicitado: 'Atrasar horario de parrilla de 19:30 a 20:15 por regreso de caminata',
        motivo: 'Familia del Domo 3 avisó demora en sendero a Laguna del Huemul',
        creador: 'cocina.refugio@example.com',
        decisor: null,
        decision: 'PENDIENTE',
        fechaCreacion: '2026-11-27T16:45:00Z'
      },
      {
        id: 'PROP-002',
        registroId: 'ins_lomo',
        versionPartida: 4,
        cambioSolicitado: 'Bajar costo unitario de lomo vetado a $14.000/kg sin factura',
        motivo: 'Supuesto descuento verbal aún no confirmado por proveedor',
        creador: 'cocina.refugio@example.com',
        decisor: 'admin.refugio@example.com',
        decision: 'RECHAZADA',
        motivoDecision: 'No se modifica costo base sin boleta o factura de compra registrada',
        fechaCreacion: '2026-11-27T13:10:00Z',
        fechaDecision: '2026-11-27T14:05:00Z'
      }
    ];

    // 1 cierre mensual + 1 propuesta de ajuste vinculada aún no aplicada
    const cierres = [
      {
        id: 'CIERRE-2026-10',
        periodo: '2026-10',
        fechaCierre: '2026-11-01T10:00:00Z',
        cerradoPor: 'admin.refugio@example.com',
        estado: 'CERRADO',
        observacion: 'Cierre contable de octubre 2026 conciliado con encargos entregados y mermas.'
      }
    ];

    const ajustes = [
      {
        id: 'AJ-001',
        cierreId: 'CIERRE-2026-10',
        registroId: 'ins_lena_kg',
        descripcion: 'Propuesta de ajuste de merma operativa de leña húmeda en cierre 2026-10 (+$4.680)',
        creador: 'cocina.refugio@example.com',
        autorizadoPor: null,
        estado: 'PENDIENTE',
        fecha: '2026-11-03T09:30:00Z'
      }
    ];

    return {
      schemaVersion: 2,
      revision: 5,
      lastUpdated: '2026-11-27T16:45:00Z',
      fechaOperativa: DEFAULT_TODAY,
      domos,
      insumos,
      extras,
      pedidos,
      comandos,
      eventos,
      propuestas,
      cierres,
      ajustes
    };
  }

  return {
    DEFAULT_TODAY,
    DEFAULT_TOMORROW,
    createInitialSeed
  };
});
