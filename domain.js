// ============================================================================
// TreePod Glamping · Motor de Dominio Puro (sin dependencias visuales)
// Validaciones, escandallo, mermas, reservas, comandos idempotentes,
// revisiones optimistas, persistencia segura, migración v1->v2 y conciliación.
// ============================================================================
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.TreePodDomain = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const STORAGE_KEY = 'treepod_glamping_state_v2';
  const SCHEMA_VERSION = 2;
  const TARIFA_HORA_CLP = 6000;
  const TARIFA_MINUTO_CLP = TARIFA_HORA_CLP / 60; // $100 CLP/min
  const UMBRAL_MARGEN_ALERTA = 0.30; // < 30% alerta roja

  const MERMA_BY_CAT = {
    envasados: 0.00,
    frescos: 0.05,
    carne: 0.10
  };

  const VALID_STATES = ['solicitado', 'confirmado', 'en_preparacion', 'entregado', 'cancelado'];

  const TRANSICIONES_VALIDAS = {
    solicitado: ['confirmado', 'cancelado'],
    confirmado: ['en_preparacion', 'cancelado'],
    en_preparacion: ['entregado', 'cancelado'],
    entregado: [],
    cancelado: []
  };

  // --- Utilidades de redondeo, fechas y moneda ---
  function round2(n) {
    return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  }

  function roundMoney(n) {
    return Math.round(Number(n) || 0);
  }

  function formatCLP(n) {
    if (n === null || n === undefined || Number.isNaN(Number(n))) return 'Sin datos';
    return '$' + roundMoney(n).toLocaleString('es-CL');
  }

  function formatPct(ratio) {
    if (ratio === null || ratio === undefined || Number.isNaN(Number(ratio))) return 'Sin datos';
    return (Number(ratio) * 100).toLocaleString('es-CL', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1
    }) + '%';
  }

  function parseDateISO(dateStr, timeStr) {
    const t = timeStr || '12:00';
    return new Date(`${dateStr}T${t}:00`);
  }

  function addDaysISO(dateStr, days) {
    const d = new Date(`${dateStr}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  }

  function getMonthNumber(dateStr) {
    return parseInt(String(dateStr || '').slice(5, 7), 10);
  }

  function getYearMonth(dateStr) {
    return String(dateStr || '').slice(0, 7);
  }

  function stableStringify(obj) {
    if (obj === null || typeof obj !== 'object') return JSON.stringify(obj);
    if (Array.isArray(obj)) return '[' + obj.map(stableStringify).join(',') + ']';
    const keys = Object.keys(obj).sort();
    return '{' + keys.map(k => JSON.stringify(k) + ':' + stableStringify(obj[k])).join(',') + '}';
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  // --- Cálculo de escandallo y márgenes ---
  function buildInsumosMap(insumos) {
    const map = {};
    (insumos || []).forEach(ins => { map[ins.id] = ins; });
    return map;
  }

  function calcularCostosExtra(extra, insumos) {
    const map = Array.isArray(insumos) ? buildInsumosMap(insumos) : (insumos || {});
    let costoInsumosBase = 0;
    let costoInsumosConMerma = 0;
    let costoInsumosFrescosConMerma = 0;
    const detalle = [];

    (extra.receta || []).forEach(item => {
      const ins = map[item.insumoId];
      if (!ins) return;
      const pctMerma = typeof ins.mermaPct === 'number'
        ? ins.mermaPct
        : (MERMA_BY_CAT[ins.categoriaMerma] || 0);
      const base = item.cantidad * ins.costoUnitario;
      const conMerma = base * (1 + pctMerma);
      const montoMerma = conMerma - base;

      costoInsumosBase += base;
      costoInsumosConMerma += conMerma;
      if (ins.categoriaMerma === 'frescos' || ins.categoriaMerma === 'carne' || pctMerma > 0) {
        costoInsumosFrescosConMerma += conMerma;
      }

      detalle.push({
        insumoId: ins.id,
        nombre: ins.nombre,
        unidad: ins.unidad,
        categoriaMerma: ins.categoriaMerma,
        mermaPct: pctMerma,
        cantidad: item.cantidad,
        costoUnitario: ins.costoUnitario,
        costoBase: round2(base),
        costoConMerma: round2(conMerma),
        montoMerma: round2(montoMerma),
        nota: item.nota || ''
      });
    });

    const costoManoObra = round2((extra.minutosTrabajo || 0) * TARIFA_MINUTO_CLP);
    const costoTotalBase = round2(costoInsumosBase + costoManoObra);
    const costoTotalConMerma = round2(costoInsumosConMerma + costoManoObra);
    const mermaValorizada = round2(costoInsumosConMerma - costoInsumosBase);

    const precio = Number(extra.precioCLP) || 0;
    const margenBase = precio > 0 ? (precio - costoTotalBase) / precio : null;
    const margenConMerma = precio > 0 ? (precio - costoTotalConMerma) / precio : null;
    const bajoMargen = margenConMerma !== null && margenConMerma < UMBRAL_MARGEN_ALERTA;

    return {
      extraId: extra.id,
      precioCLP: precio,
      costoInsumosBase: round2(costoInsumosBase),
      costoInsumosConMerma: round2(costoInsumosConMerma),
      costoInsumosFrescosConMerma: round2(costoInsumosFrescosConMerma),
      mermaValorizada,
      costoManoObra,
      costoTotalBase,
      costoTotalConMerma,
      margenBase,
      margenConMerma,
      bajoMargen,
      detalle
    };
  }

  function factorMultiplicador(extra, cantidad) {
    return extra && extra.unidadPrecio === 'por_persona' ? Math.max(1, Number(cantidad) || 1) : 1;
  }

  // --- Derivación de stock reservado (nunca contador independiente divergente) ---
  function calcularBalanceInsumos(state) {
    const reservadoMap = {};
    (state.insumos || []).forEach(ins => { reservadoMap[ins.id] = 0; });
    const extrasMap = {};
    (state.extras || []).forEach(e => { extrasMap[e.id] = e; });

    (state.pedidos || []).forEach(p => {
      if (p.estado === 'confirmado' || p.estado === 'en_preparacion') {
        const extra = extrasMap[p.extraId];
        if (!extra) return;
        const mult = factorMultiplicador(extra, p.cantidadPax);
        (extra.receta || []).forEach(r => {
          if (reservadoMap[r.insumoId] !== undefined) {
            reservadoMap[r.insumoId] = round2(reservadoMap[r.insumoId] + r.cantidad * mult);
          }
        });
      }
    });

    return (state.insumos || []).map(ins => {
      const reservado = round2(reservadoMap[ins.id] || 0);
      const disponible = round2(Math.max(0, ins.stockFisico - reservado));
      return {
        ...ins,
        stockReservado: reservado,
        stockDisponible: disponible,
        bajoMinimo: disponible < ins.stockMinimo,
        sinStock: disponible <= 0
      };
    });
  }

  // --- Cupo diario derivado por extra y fecha (solo encargos confirmados/en_preparacion/entregados) ---
  function calcularCupoFecha(state, extraId, fecha) {
    const extra = (state.extras || []).find(e => e.id === extraId);
    if (!extra) return { maximo: null, ocupados: 0, disponibles: 0, sinCupo: true };
    if (extra.cupoMaximoDiario === null || extra.cupoMaximoDiario === undefined) {
      return { maximo: null, ocupados: 0, disponibles: Infinity, sinCupo: false };
    }
    const ocupados = (state.pedidos || []).filter(p =>
      p.extraId === extraId &&
      p.fechaServicio === fecha &&
      (p.estado === 'confirmado' || p.estado === 'en_preparacion' || p.estado === 'entregado')
    ).length;
    const disponibles = Math.max(0, extra.cupoMaximoDiario - ocupados);
    return {
      maximo: extra.cupoMaximoDiario,
      ocupados,
      disponibles,
      sinCupo: disponibles === 0
    };
  }

  // --- Validaciones de reglas de negocio ---
  function validarAnticipacion(extra, fechaServicio, horaServicio, nowISO) {
    const now = new Date(nowISO);
    if (extra.id === 'extra_desayuno') {
      // Se pide hasta las 20:00 del día anterior (inclusive)
      const diaAnterior = addDaysISO(fechaServicio, -1);
      const limite = new Date(`${diaAnterior}T20:00:00`);
      if (now.getTime() > limite.getTime()) {
        return {
          ok: false,
          motivo: `El desayuno para el ${fechaServicio} se pide hasta las 20:00 del día anterior (${diaAnterior} 20:00).`
        };
      }
      return { ok: true };
    }
    const servicioDT = parseDateISO(fechaServicio, horaServicio || '12:00');
    const diffHoras = (servicioDT.getTime() - now.getTime()) / (1000 * 60 * 60);
    if (diffHoras < extra.anticipacionHoras) {
      return {
        ok: false,
        motivo: `Requiere al menos ${extra.anticipacionHoras} h de anticipación (quedan ${Math.max(0, round2(diffHoras))} h).`
      };
    }
    return { ok: true };
  }

  function validarTemporadaYTinaja(state, extra, domoId, fechaServicio, excludePedidoId) {
    if (extra.id !== 'extra_tinaja') return { ok: true };
    const mes = getMonthNumber(fechaServicio);
    const inicio = extra.temporadaMesInicio || 4;
    const fin = extra.temporadaMesFin || 11;
    if (mes < inicio || mes > fin) {
      return {
        ok: false,
        motivo: `La tinaja de ciprés es servicio de temporada (abril a noviembre). Fecha ${fechaServicio} fuera de temporada.`
      };
    }
    const yaTieneTinaja = (state.pedidos || []).some(p =>
      p.id !== excludePedidoId &&
      p.extraId === 'extra_tinaja' &&
      p.domoId === domoId &&
      p.fechaServicio === fechaServicio &&
      p.estado !== 'cancelado'
    );
    if (yaTieneTinaja) {
      return {
        ok: false,
        motivo: `Máximo una tinaja por domo y noche: el Domo ${domoId} ya tiene tinaja el ${fechaServicio}.`
      };
    }
    return { ok: true };
  }

  function validarRangoEstadia(estadia, fechaServicio) {
    if (!estadia) return { ok: false, motivo: 'Estadía inexistente.' };
    if (fechaServicio < estadia.checkIn || fechaServicio > estadia.checkOut) {
      return {
        ok: false,
        motivo: `Fecha ${fechaServicio} fuera del rango de la estadía (${estadia.checkIn} a ${estadia.checkOut}).`
      };
    }
    return { ok: true };
  }

  function verificarStockParaExtra(state, extra, cantidadPax) {
    const balance = calcularBalanceInsumos(state);
    const balMap = {};
    balance.forEach(b => { balMap[b.id] = b; });
    const mult = factorMultiplicador(extra, cantidadPax);
    const faltantes = [];

    (extra.receta || []).forEach(r => {
      const ins = balMap[r.insumoId];
      const req = round2(r.cantidad * mult);
      if (!ins) {
        faltantes.push({ insumoId: r.insumoId, nombre: r.insumoId, requerido: req, disponible: 0, unidad: '' });
      } else if (ins.stockDisponible + 1e-9 < req) {
        faltantes.push({
          insumoId: ins.id,
          nombre: ins.nombre,
          requerido: req,
          disponible: ins.stockDisponible,
          faltante: round2(req - ins.stockDisponible),
          unidad: ins.unidad
        });
      }
    });

    return { ok: faltantes.length === 0, faltantes };
  }

  // --- Hoja consolidada del día (encargos confirmados y en preparación) ---
  function calcularHojaConsolidadaDia(state, fecha) {
    const balance = calcularBalanceInsumos(state);
    const balMap = {};
    balance.forEach(b => { balMap[b.id] = b; });
    const extrasMap = {};
    (state.extras || []).forEach(e => { extrasMap[e.id] = e; });

    const pedidosDia = (state.pedidos || []).filter(p =>
      p.fechaServicio === fecha &&
      (p.estado === 'confirmado' || p.estado === 'en_preparacion')
    );

    const resumen = {};
    pedidosDia.forEach(p => {
      const extra = extrasMap[p.extraId];
      if (!extra) return;
      const mult = factorMultiplicador(extra, p.cantidadPax);
      (extra.receta || []).forEach(r => {
        const ins = balMap[r.insumoId];
        if (!ins) return;
        if (!resumen[ins.id]) {
          resumen[ins.id] = {
            insumoId: ins.id,
            nombre: ins.nombre,
            unidad: ins.unidad,
            categoriaMerma: ins.categoriaMerma,
            cantidadRequerida: 0,
            stockFisico: ins.stockFisico,
            stockDisponible: ins.stockDisponible,
            faltante: 0,
            detallePedidos: []
          };
        }
        const cant = round2(r.cantidad * mult);
        resumen[ins.id].cantidadRequerida = round2(resumen[ins.id].cantidadRequerida + cant);
        resumen[ins.id].detallePedidos.push({ pedidoId: p.id, domoId: p.domoId, cantidad: cant });
      });
    });

    return Object.values(resumen).map(item => ({
      ...item,
      faltante: round2(Math.max(0, item.cantidadRequerida - item.stockFisico))
    })).sort((a, b) => b.faltante - a.faltante || a.nombre.localeCompare(b.nombre));
  }

  // --- Compras sugeridas próximos 3 días ---
  function calcularComprasSugeridas(state, fechaBase) {
    const balance = calcularBalanceInsumos(state);
    const extrasMap = {};
    (state.extras || []).forEach(e => { extrasMap[e.id] = e; });

    const fechasVentana = new Set([
      fechaBase,
      addDaysISO(fechaBase, 1),
      addDaysISO(fechaBase, 2),
      addDaysISO(fechaBase, 3)
    ]);

    const req3Dias = {};
    (state.insumos || []).forEach(i => { req3Dias[i.id] = 0; });

    (state.pedidos || []).forEach(p => {
      if (fechasVentana.has(p.fechaServicio) && (p.estado === 'confirmado' || p.estado === 'en_preparacion')) {
        const extra = extrasMap[p.extraId];
        if (!extra) return;
        const mult = factorMultiplicador(extra, p.cantidadPax);
        (extra.receta || []).forEach(r => {
          if (req3Dias[r.insumoId] !== undefined) {
            req3Dias[r.insumoId] = round2(req3Dias[r.insumoId] + r.cantidad * mult);
          }
        });
      }
    });

    return balance.map(ins => {
      const requerido3Dias = req3Dias[ins.id] || 0;
      const sugerido = round2(Math.max(0, (requerido3Dias + ins.stockMinimo) - ins.stockDisponible));
      return {
        ...ins,
        requerido3Dias,
        cantidadSugerida: sugerido,
        costoEstimado: roundMoney(sugerido * ins.costoUnitario)
      };
    }).filter(x => x.cantidadSugerida > 0);
  }

  // --- Migración v1 -> v2 y validación estricta de copias ---
  function resolverEstadia(state, estadiaId, domoId) {
    const estadias = state.estadias || [];
    if (estadiaId) {
      const byId = estadias.find(e => e.id === estadiaId);
      if (byId) return byId;
    }
    if (domoId !== undefined && domoId !== null) {
      const dNum = Number(domoId);
      const domo = (state.domos || []).find(d => d.id === dNum);
      if (domo && domo.estadiaActivaId) {
        const activa = estadias.find(e => e.id === domo.estadiaActivaId);
        if (activa) return activa;
      }
      const activaDomo = estadias.find(e => e.domoId === dNum && e.estadoEstadia === 'activa');
      if (activaDomo) return activaDomo;
      const primeraDomo = estadias.find(e => e.domoId === dNum);
      if (primeraDomo) return primeraDomo;
      if (domo && domo.checkIn && domo.checkOut) return domo;
    }
    return null;
  }

  function validarIntegridadEstado(data) {
    if (!data || typeof data !== 'object') {
      return { ok: false, error: 'Formato inválido o archivo truncado.' };
    }
    if (!Array.isArray(data.domos) || !Array.isArray(data.insumos) || !Array.isArray(data.extras) || !Array.isArray(data.pedidos)) {
      return { ok: false, error: 'Faltan colecciones obligatorias (domos, insumos, extras o pedidos).' };
    }

    // Verificar ids duplicados en cada colección
    const checkDup = (arr, name) => {
      const seen = new Set();
      for (const item of arr) {
        if (!item || item.id === undefined || item.id === null || item.id === '') {
          return `Registro sin id en ${name}.`;
        }
        const key = String(item.id);
        if (seen.has(key)) return `ID duplicado «${key}» en ${name}.`;
        seen.add(key);
      }
      return null;
    };

    const cols = [[data.domos, 'domos'], [data.insumos, 'insumos'], [data.extras, 'extras'], [data.pedidos, 'pedidos']];
    if (Array.isArray(data.estadias)) cols.push([data.estadias, 'estadias']);
    for (const [arr, name] of cols) {
      const dupErr = checkDup(arr, name);
      if (dupErr) return { ok: false, error: dupErr };
    }

    const domoIds = new Set(data.domos.map(d => d.id));
    const estadiaIds = new Set((data.estadias || []).map(e => e.id));
    const insumoIds = new Set(data.insumos.map(i => i.id));
    const extraIds = new Set(data.extras.map(e => e.id));

    for (const est of (data.estadias || [])) {
      if (!domoIds.has(est.domoId)) {
        return { ok: false, error: `Referencia inexistente: la estadía «${est.id}» apunta al domo «${est.domoId}».` };
      }
      if (!est.checkIn || !est.checkOut || est.checkIn > est.checkOut) {
        return { ok: false, error: `Rango de fechas inválido en estadía «${est.id}».` };
      }
    }

    for (const extra of data.extras) {
      for (const r of (extra.receta || [])) {
        if (!insumoIds.has(r.insumoId)) {
          return { ok: false, error: `Referencia inexistente: el extra «${extra.id}» referencia al insumo «${r.insumoId}».` };
        }
      }
    }

    for (const p of data.pedidos) {
      if (!domoIds.has(p.domoId)) {
        return { ok: false, error: `Referencia inexistente: el pedido «${p.id}» apunta al domo «${p.domoId}».` };
      }
      if (p.estadiaId && data.estadias && !estadiaIds.has(p.estadiaId)) {
        return { ok: false, error: `Referencia inexistente: el pedido «${p.id}» apunta a la estadía «${p.estadiaId}».` };
      }
      if (!extraIds.has(p.extraId)) {
        return { ok: false, error: `Referencia inexistente: el pedido «${p.id}» apunta al extra «${p.extraId}».` };
      }
      if (!VALID_STATES.includes(p.estado)) {
        return { ok: false, error: `Estado inválido «${p.estado}» en pedido «${p.id}».` };
      }
    }

    return { ok: true };
  }

  function migrarYValidarBackup(rawInput) {
    let parsed = rawInput;
    if (typeof rawInput === 'string') {
      try {
        parsed = JSON.parse(rawInput);
      } catch (e) {
        return { ok: false, error: 'JSON truncado o mal formado: ' + e.message };
      }
    }

    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Copia desconocida o vacía.' };
    }

    const version = parsed.schemaVersion;
    if (version !== 1 && version !== 2) {
      return { ok: false, error: `Versión de esquema desconocida: ${String(version)}. Solo se aceptan v1 o v2.` };
    }

    let candidato = clone(parsed);
    let migradoDesdeV1 = false;

    if (version === 1) {
      // Migración v1 -> v2 preservando ids y cantidades
      candidato = {
        ...candidato,
        schemaVersion: 2,
        revision: 1,
        eventos: [],
        comandos: [],
        propuestas: Array.isArray(candidato.propuestas) ? candidato.propuestas : [],
        cierres: Array.isArray(candidato.cierres) ? candidato.cierres : [],
        ajustes: Array.isArray(candidato.ajustes) ? candidato.ajustes : []
      };
      migradoDesdeV1 = true;
    } else {
      if (typeof candidato.revision !== 'number' || !Array.isArray(candidato.eventos) || !Array.isArray(candidato.comandos)) {
        return { ok: false, error: 'Copia v2 incompleta: faltan revision, eventos o comandos.' };
      }
    }

    const chk = validarIntegridadEstado(candidato);
    if (!chk.ok) {
      return { ok: false, error: chk.error };
    }

    return { ok: true, migradoDesdeV1, state: candidato };
  }

  // --- Métricas de 6 meses y Conciliación ---
  function calcularMetricas(state, fechaBase, filtroMes) {
    const extrasMap = {};
    (state.extras || []).forEach(e => { extrasMap[e.id] = e; });
    const costosMap = {};
    (state.extras || []).forEach(e => { costosMap[e.id] = calcularCostosExtra(e, state.insumos); });
    const insMap = buildInsumosMap(state.insumos);

    const pedidosFiltrados = (state.pedidos || []).filter(p =>
      !filtroMes || getYearMonth(p.fechaServicio) === filtroMes
    );

    const activos = pedidosFiltrados.filter(p => p.estado !== 'cancelado');
    const cancelados = pedidosFiltrados.filter(p => p.estado === 'cancelado');

    let ventasTotales = 0;
    let cargosCancelacion = 0;
    let costoInsumosTotal = 0;
    let costoManoObraTotal = 0;
    let mermaValorizadaTotal = 0;

    const porEstado = { solicitado: 0, confirmado: 0, en_preparacion: 0, entregado: 0, cancelado: 0 };
    const porExtra = {};
    (state.extras || []).forEach(e => {
      porExtra[e.id] = { extra: e, cantidadPedidos: 0, unidades: 0, ventas: 0, costo: 0, costoInsumos: 0, merma: 0, margen: null };
    });
    const gastoInsumo = {};

    pedidosFiltrados.forEach(p => {
      if (porEstado[p.estado] !== undefined) porEstado[p.estado] += 1;
    });

    cancelados.forEach(p => {
      const cobro = Number(p.insumosCobradosCancelacion) || 0;
      cargosCancelacion += cobro;
    });

    activos.forEach(p => {
      const extra = extrasMap[p.extraId];
      if (!extra) return;
      const mult = factorMultiplicador(extra, p.cantidadPax);
      const c = costosMap[extra.id];

      const venta = Number(p.totalCLP) || 0;
      const cIns = p.costoInsumosCongeladoCLP !== null && p.costoInsumosCongeladoCLP !== undefined
        ? Number(p.costoInsumosCongeladoCLP)
        : roundMoney(c.costoInsumosConMerma * mult);
      const cMo = p.manoObraCongeladaCLP !== null && p.manoObraCongeladaCLP !== undefined
        ? Number(p.manoObraCongeladaCLP)
        : roundMoney(c.costoManoObra * mult);
      const merma = p.mermaCongeladaCLP !== null && p.mermaCongeladaCLP !== undefined
        ? Number(p.mermaCongeladaCLP)
        : roundMoney(c.mermaValorizada * mult);
      const costoTotal = cIns + cMo;

      ventasTotales += venta;
      costoInsumosTotal += cIns;
      costoManoObraTotal += cMo;
      mermaValorizadaTotal += merma;

      const row = porExtra[extra.id];
      row.cantidadPedidos += 1;
      row.unidades += mult;
      row.ventas += venta;
      row.costo += costoTotal;
      row.costoInsumos += cIns;
      row.merma += merma;

      (extra.receta || []).forEach(r => {
        const ins = insMap[r.insumoId];
        if (!ins) return;
        const pct = MERMA_BY_CAT[ins.categoriaMerma] || 0;
        const gasto = r.cantidad * mult * ins.costoUnitario * (1 + pct);
        if (!gastoInsumo[ins.id]) {
          gastoInsumo[ins.id] = { insumoId: ins.id, nombre: ins.nombre, unidad: ins.unidad, cantidad: 0, gastoCLP: 0 };
        }
        gastoInsumo[ins.id].cantidad = round2(gastoInsumo[ins.id].cantidad + r.cantidad * mult);
        gastoInsumo[ins.id].gastoCLP = roundMoney(gastoInsumo[ins.id].gastoCLP + gasto);
      });
    });

    const porExtraLista = Object.values(porExtra).map(r => ({
      ...r,
      ganancia: r.ventas - r.costo,
      margen: r.ventas > 0 ? (r.ventas - r.costo) / r.ventas : null
    }));

    const ingresosTotales = ventasTotales + cargosCancelacion;
    const costoOperativoTotal = costoInsumosTotal + costoManoObraTotal;
    const margenGlobal = ventasTotales > 0 ? (ventasTotales - costoOperativoTotal) / ventasTotales : null;
    const ratioInsumosSobreVentas = ventasTotales > 0 ? costoInsumosTotal / ventasTotales : null;

    const totalEstadias = Array.isArray(state.estadias) && state.estadias.length > 0
      ? state.estadias.length
      : (state.domos || []).length;
    const promedioExtrasPorEstadia = (totalEstadias > 0 && activos.length > 0)
      ? round2(activos.length / totalEstadias)
      : null;

    const top5Insumos = Object.values(gastoInsumo)
      .sort((a, b) => b.gastoCLP - a.gastoCLP)
      .slice(0, 5);

    // Serie de 6 meses (terminando en el mes de fechaBase)
    const baseYear = parseInt(String(fechaBase).slice(0, 4), 10);
    const baseMonth = parseInt(String(fechaBase).slice(5, 7), 10);
    const serie6Meses = [];
    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date(Date.UTC(baseYear, baseMonth - 1 - offset, 1));
      const ym = d.toISOString().slice(0, 7);
      const label = d.toLocaleDateString('es-CL', { month: 'short', year: '2-digit', timeZone: 'UTC' });
      const delMes = (state.pedidos || []).filter(p => p.estado !== 'cancelado' && getYearMonth(p.fechaServicio) === ym);
      let vMes = 0;
      let cMes = 0;
      delMes.forEach(p => {
        const extra = extrasMap[p.extraId];
        if (!extra) return;
        const mult = factorMultiplicador(extra, p.cantidadPax);
        const c = costosMap[extra.id];
        vMes += Number(p.totalCLP) || 0;
        cMes += (p.costoRealCLP !== null && p.costoRealCLP !== undefined)
          ? Number(p.costoRealCLP)
          : roundMoney(c.costoTotalConMerma * mult);
      });
      serie6Meses.push({
        ym,
        label,
        pedidos: delMes.length,
        ventas: vMes,
        costo: cMes,
        margen: vMes > 0 ? (vMes - cMes) / vMes : null
      });
    }

    // Conciliación: suma desde registros origen vs porExtraLista
    const sumaPorExtraVentas = porExtraLista.reduce((s, r) => s + r.ventas, 0);
    const sumaPorExtraCostos = porExtraLista.reduce((s, r) => s + r.costo, 0);
    const diferenciaVentas = ventasTotales - sumaPorExtraVentas;
    const diferenciaCostos = costoOperativoTotal - sumaPorExtraCostos;

    return {
      ventasTotales,
      cargosCancelacion,
      ingresosTotales,
      costoInsumosTotal,
      costoManoObraTotal,
      costoOperativoTotal,
      mermaValorizadaTotal,
      beneficioBruto: ventasTotales - costoOperativoTotal,
      margenGlobal,
      ratioInsumosSobreVentas,
      promedioExtrasPorEstadia,
      porEstado,
      porExtra: porExtraLista,
      top5Insumos,
      serie6Meses,
      conciliacion: {
        pedidosAnalizados: pedidosFiltrados.length,
        activos: activos.length,
        cancelados: cancelados.length,
        diferenciaVentas,
        diferenciaCostos,
        coincide: diferenciaVentas === 0 && diferenciaCostos === 0
      }
    };
  }

  function exportarPedidosCSV(state, filtroMes) {
    const extrasMap = {};
    (state.extras || []).forEach(e => { extrasMap[e.id] = e.nombre; });
    const filtrados = (state.pedidos || []).filter(p =>
      !filtroMes || getYearMonth(p.fechaServicio) === filtroMes
    );
    const header = ['id', 'estadiaId', 'domoId', 'extra', 'fechaServicio', 'horaServicio', 'cantidadPax', 'estado', 'totalCLP', 'costoEstimadoCLP', 'costoRealCLP', 'insumosCobradosCancelacion'];
    const rows = filtrados.map(p => [
      p.id,
      p.estadiaId || '',
      p.domoId,
      `"${(extrasMap[p.extraId] || p.extraId).replace(/"/g, '""')}"`,
      p.fechaServicio,
      p.horaServicio,
      p.cantidadPax,
      p.estado,
      p.totalCLP,
      p.costoEstimadoCLP ?? '',
      p.costoRealCLP ?? '',
      p.insumosCobradosCancelacion || 0
    ].join(','));
    return [header.join(','), ...rows].join('\n');
  }

  return {
    STORAGE_KEY,
    SCHEMA_VERSION,
    TARIFA_HORA_CLP,
    TARIFA_MINUTO_CLP,
    UMBRAL_MARGEN_ALERTA,
    MERMA_BY_CAT,
    VALID_STATES,
    TRANSICIONES_VALIDAS,
    round2,
    roundMoney,
    formatCLP,
    formatPct,
    parseDateISO,
    addDaysISO,
    getMonthNumber,
    getYearMonth,
    stableStringify,
    clone,
    buildInsumosMap,
    calcularCostosExtra,
    factorMultiplicador,
    calcularBalanceInsumos,
    calcularCupoFecha,
    validarAnticipacion,
    validarTemporadaYTinaja,
    validarRangoEstadia,
    resolverEstadia,
    verificarStockParaExtra,
    calcularHojaConsolidadaDia,
    calcularComprasSugeridas,
    validarIntegridadEstado,
    migrarYValidarBackup,
    calcularMetricas,
    exportarPedidosCSV
  };
});