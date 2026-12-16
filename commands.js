// ============================================================================
// TreePod Glamping · Motor de Comandos (Idempotencia, Revisión Esperada,
// Eventos Inmutables y Persistencia Segura "guardar primero, avisar después")
// ============================================================================
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./domain.js'));
  } else {
    factory(root.TreePodDomain);
  }
})(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';

  const {
    STORAGE_KEY, TRANSICIONES_VALIDAS, stableStringify, clone, round2, roundMoney,
    formatCLP, parseDateISO, calcularCostosExtra, factorMultiplicador, calcularCupoFecha,
    validarAnticipacion, validarTemporadaYTinaja, validarRangoEstadia, resolverEstadia, verificarStockParaExtra
  } = D;

  // --- Motor de Comandos (Idempotencia + Revisión esperada + Eventos + Persistencia segura) ---
  function defaultStorageAdapter() {
    if (typeof localStorage === 'undefined') {
      const mem = {};
      return {
        getItem: (k) => (k in mem ? mem[k] : null),
        setItem: (k, v) => { mem[k] = String(v); },
        removeItem: (k) => { delete mem[k]; }
      };
    }
    return localStorage;
  }

  function ejecutarComando(state, comando, options) {
    const opts = options || {};
    const nowISO = opts.nowISO || new Date().toISOString();
    const adapter = opts.storageAdapter || null;

    if (!comando || !comando.id || !comando.tipo) {
      return { ok: false, code: 'INVALID_COMMAND', error: 'Comando incompleto: faltan id o tipo.', state };
    }

    const comandosAplicados = state.comandos || [];
    const payloadHash = stableStringify(comando.datos || {});

    // 1. Idempotencia: mismo id
    const existente = comandosAplicados.find(c => c.id === comando.id);
    if (existente) {
      if (existente.estado === 'APLICADO' && existente.payloadHash === payloadHash && existente.tipo === comando.tipo) {
        return {
          ok: true,
          idempotent: true,
          code: 'IDEMPOTENT_REPLAY',
          comando: existente,
          result: existente.resultado || null,
          state
        };
      }
      return {
        ok: false,
        code: 'IDEMPOTENCY_CONFLICT',
        error: `Conflicto de idempotencia: el comando ${comando.id} ya existe con otros datos o estado.`,
        state
      };
    }

    // 2. Revisión esperada (control de concurrencia optimista)
    if (comando.revisionEsperada !== undefined && comando.revisionEsperada !== null) {
      if (Number(comando.revisionEsperada) !== Number(state.revision)) {
        return {
          ok: false,
          code: 'REVISION_CONFLICT',
          error: `Conflicto de revisión: esperabas revisión ${comando.revisionEsperada}, pero la vigente es ${state.revision}. Actualizá los datos y volvé a revisar antes de confirmar.`,
          state
        };
      }
    }

    const next = clone(state);
    const datos = comando.datos || {};
    const actor = comando.actor || 'sistema.demo@example.com';
    let evento = null;
    let resultado = null;

    const rechazar = (code, motivo) => {
      return { ok: false, code, error: motivo, state };
    };

    const nextRev = (Number(state.revision) || 0) + 1;
    const evtId = 'EVT-' + String((next.eventos || []).length + 1).padStart(4, '0');

    // --- Dispatch por tipo de comando ---
    if (comando.tipo === 'CREAR_ENCARGO') {
      const estadia = resolverEstadia(next, datos.estadiaId, datos.domoId);
      const extra = next.extras.find(e => e.id === datos.extraId);
      if (!estadia) return rechazar('STAY_NOT_FOUND', 'No existe la estadía indicada.');
      if (!extra) return rechazar('EXTRA_NOT_FOUND', 'No existe el extra indicado.');

      const chkRango = validarRangoEstadia(estadia, datos.fechaServicio);
      if (!chkRango.ok) return rechazar('OUT_OF_STAY_RANGE', chkRango.motivo);

      const domoNum = estadia.domoId || estadia.id;
      const chkTemp = validarTemporadaYTinaja(next, extra, domoNum, datos.fechaServicio, null);
      if (!chkTemp.ok) return rechazar('TINAJA_RULE', chkTemp.motivo);

      const chkAnt = validarAnticipacion(extra, datos.fechaServicio, datos.horaServicio, nowISO);
      if (!chkAnt.ok) return rechazar('LEAD_TIME_ERROR', chkAnt.motivo);

      const cupo = calcularCupoFecha(next, extra.id, datos.fechaServicio);
      if (cupo.sinCupo) {
        return rechazar('QUOTA_EXCEEDED', `Sin cupo para «${extra.nombre}» el ${datos.fechaServicio} (máx. ${cupo.maximo}).`);
      }

      const cantidadPax = extra.unidadPrecio === 'por_persona' ? Math.max(1, parseInt(datos.cantidadPax, 10) || 1) : 1;
      const costos = calcularCostosExtra(extra, next.insumos);
      const mult = factorMultiplicador(extra, cantidadPax);
      const totalCLP = roundMoney(extra.precioCLP * mult);
      const costoEstimadoCLP = roundMoney(costos.costoTotalConMerma * mult);

      const pedidoId = datos.pedidoId || ('ENC-' + String(next.pedidos.length + 101));
      const nuevoPedido = {
        id: pedidoId,
        domoId: domoNum,
        estadiaId: estadia.domoId ? estadia.id : null,
        extraId: extra.id,
        cantidadPax,
        fechaServicio: datos.fechaServicio,
        horaServicio: datos.horaServicio || (extra.id === 'extra_desayuno' ? '09:00' : '19:30'),
        fechaSolicitud: nowISO,
        estado: 'solicitado',
        precioUnitarioCLP: extra.precioCLP,
        totalCLP,
        costoEstimadoCLP,
        costoRealCLP: null,
        costoInsumosCongeladoCLP: null,
        mermaCongeladaCLP: null,
        manoObraCongeladaCLP: null,
        notas: datos.notas || '',
        insumosCobradosCancelacion: 0,
        afectadoPorReprogramacion: false,
        cobradoCheckOut: false
      };

      next.pedidos.unshift(nuevoPedido);
      resultado = { pedidoId: nuevoPedido.id, estadiaId: nuevoPedido.estadiaId, estado: 'solicitado', totalCLP };
      evento = {
        id: evtId,
        comandoOrigenId: comando.id,
        entidad: nuevoPedido.id,
        estadoAnterior: null,
        estadoNuevo: 'solicitado',
        fecha: nowISO,
        efecto: `Encargo solicitado para ${estadia.domoNombre || estadia.nombre} (${estadia.id} · ${extra.nombre})`,
        totalCLP
      };

    } else if (comando.tipo === 'CONFIRMAR_ENCARGO') {
      const pedido = next.pedidos.find(p => p.id === datos.pedidoId);
      if (!pedido) return rechazar('ORDER_NOT_FOUND', `No existe el encargo ${datos.pedidoId}.`);
      if (!TRANSICIONES_VALIDAS[pedido.estado].includes('confirmado')) {
        return rechazar('INVALID_TRANSITION', `No se puede confirmar un encargo en estado «${pedido.estado}».`);
      }
      const estadia = resolverEstadia(next, pedido.estadiaId, pedido.domoId);
      const extra = next.extras.find(e => e.id === pedido.extraId);
      const chkRango = validarRangoEstadia(estadia, pedido.fechaServicio);
      if (!chkRango.ok) return rechazar('OUT_OF_STAY_RANGE', chkRango.motivo);

      const chkTemp = validarTemporadaYTinaja(next, extra, pedido.domoId, pedido.fechaServicio, pedido.id);
      if (!chkTemp.ok) return rechazar('TINAJA_RULE', chkTemp.motivo);

      if (!datos.omitirValidacionAnticipacion) {
        const chkAnt = validarAnticipacion(extra, pedido.fechaServicio, pedido.horaServicio, nowISO);
        if (!chkAnt.ok) return rechazar('LEAD_TIME_ERROR', chkAnt.motivo);
      }

      const cupo = calcularCupoFecha(next, extra.id, pedido.fechaServicio);
      if (cupo.sinCupo) {
        return rechazar('QUOTA_EXCEEDED', `Sin cupo para «${extra.nombre}» el ${pedido.fechaServicio}.`);
      }

      const chkStock = verificarStockParaExtra(next, extra, pedido.cantidadPax);
      if (!chkStock.ok) {
        const lista = chkStock.faltantes.map(f => `${f.nombre} (falta ${f.faltante} ${f.unidad})`).join(', ');
        return rechazar('INSUFFICIENT_STOCK', `Faltan insumos para confirmar: ${lista}. El encargo permanece Solicitado.`);
      }

      // Congelar precios y costos históricos al confirmar
      const costos = calcularCostosExtra(extra, next.insumos);
      const mult = factorMultiplicador(extra, pedido.cantidadPax);
      const estadoAnterior = pedido.estado;
      pedido.estado = 'confirmado';
      pedido.precioUnitarioCLP = extra.precioCLP;
      pedido.totalCLP = roundMoney(extra.precioCLP * mult);
      pedido.costoEstimadoCLP = roundMoney(costos.costoTotalConMerma * mult);
      pedido.costoRealCLP = roundMoney(costos.costoTotalConMerma * mult);
      pedido.costoInsumosCongeladoCLP = roundMoney(costos.costoInsumosConMerma * mult);
      pedido.mermaCongeladaCLP = roundMoney(costos.mermaValorizada * mult);
      pedido.manoObraCongeladaCLP = roundMoney(costos.costoManoObra * mult);

      resultado = { pedidoId: pedido.id, estado: 'confirmado', costoRealCLP: pedido.costoRealCLP };
      evento = {
        id: evtId,
        comandoOrigenId: comando.id,
        entidad: pedido.id,
        estadoAnterior,
        estadoNuevo: 'confirmado',
        fecha: nowISO,
        efecto: `Insumos reservados y precios congelados (${formatCLP(pedido.totalCLP)} / costo ${formatCLP(pedido.costoRealCLP)})`,
        totalCLP: pedido.totalCLP,
        costoRealCLP: pedido.costoRealCLP
      };

    } else if (comando.tipo === 'INICIAR_PREPARACION') {
      const pedido = next.pedidos.find(p => p.id === datos.pedidoId);
      if (!pedido) return rechazar('ORDER_NOT_FOUND', `No existe el encargo ${datos.pedidoId}.`);
      if (!TRANSICIONES_VALIDAS[pedido.estado].includes('en_preparacion')) {
        return rechazar('INVALID_TRANSITION', `Solo se puede iniciar preparación desde estado «confirmado».`);
      }
      const estadoAnterior = pedido.estado;
      pedido.estado = 'en_preparacion';
      resultado = { pedidoId: pedido.id, estado: 'en_preparacion' };
      evento = {
        id: evtId,
        comandoOrigenId: comando.id,
        entidad: pedido.id,
        estadoAnterior,
        estadoNuevo: 'en_preparacion',
        fecha: nowISO,
        efecto: 'Cocina inició preparación del encargo'
      };

    } else if (comando.tipo === 'ENTREGAR_ENCARGO') {
      const pedido = next.pedidos.find(p => p.id === datos.pedidoId);
      if (!pedido) return rechazar('ORDER_NOT_FOUND', `No existe el encargo ${datos.pedidoId}.`);
      if (!TRANSICIONES_VALIDAS[pedido.estado].includes('entregado')) {
        return rechazar('INVALID_TRANSITION', `Solo se puede entregar un encargo «en_preparacion».`);
      }
      const extra = next.extras.find(e => e.id === pedido.extraId);
      const mult = factorMultiplicador(extra, pedido.cantidadPax);
      const estadoAnterior = pedido.estado;

      // Descontar stock físico al entregar
      (extra.receta || []).forEach(r => {
        const ins = next.insumos.find(i => i.id === r.insumoId);
        if (ins) {
          ins.stockFisico = round2(Math.max(0, ins.stockFisico - r.cantidad * mult));
        }
      });

      pedido.estado = 'entregado';
      if (pedido.costoRealCLP === null || pedido.costoRealCLP === undefined) {
        const costos = calcularCostosExtra(extra, next.insumos);
        pedido.costoRealCLP = roundMoney(costos.costoTotalConMerma * mult);
      }
      resultado = { pedidoId: pedido.id, estado: 'entregado' };
      evento = {
        id: evtId,
        comandoOrigenId: comando.id,
        entidad: pedido.id,
        estadoAnterior,
        estadoNuevo: 'entregado',
        fecha: nowISO,
        efecto: 'Entregado en el domo y stock físico descontado',
        totalCLP: pedido.totalCLP,
        costoRealCLP: pedido.costoRealCLP
      };

    } else if (comando.tipo === 'CANCELAR_ENCARGO') {
      const pedido = next.pedidos.find(p => p.id === datos.pedidoId);
      if (!pedido) return rechazar('ORDER_NOT_FOUND', `No existe el encargo ${datos.pedidoId}.`);
      if (!TRANSICIONES_VALIDAS[pedido.estado].includes('cancelado')) {
        return rechazar('INVALID_TRANSITION', `No se puede cancelar un encargo en estado «${pedido.estado}».`);
      }
      const extra = next.extras.find(e => e.id === pedido.extraId);
      const mult = factorMultiplicador(extra, pedido.cantidadPax);
      const estadoAnterior = pedido.estado;

      const servicioDT = parseDateISO(pedido.fechaServicio, pedido.horaServicio || '12:00');
      const nowDT = new Date(nowISO);
      const diffHoras = (servicioDT.getTime() - nowDT.getTime()) / (1000 * 60 * 60);
      const tardia = diffHoras < 24 && (estadoAnterior === 'confirmado' || estadoAnterior === 'en_preparacion');

      let cobroFrescos = 0;
      if (tardia) {
        const costos = calcularCostosExtra(extra, next.insumos);
        cobroFrescos = roundMoney(costos.costoInsumosFrescosConMerma * mult);
        // Descontar solo insumos frescos ya usados del stock físico
        (extra.receta || []).forEach(r => {
          const ins = next.insumos.find(i => i.id === r.insumoId);
          if (ins && (ins.categoriaMerma === 'frescos' || ins.categoriaMerma === 'carne')) {
            ins.stockFisico = round2(Math.max(0, ins.stockFisico - r.cantidad * mult));
          }
        });
      }

      pedido.estado = 'cancelado';
      pedido.insumosCobradosCancelacion = cobroFrescos;
      pedido.costoRealCLP = cobroFrescos;
      pedido.notas = (pedido.notas ? pedido.notas + ' · ' : '') +
        (tardia
          ? `Cancelado <24h: cargo de ${formatCLP(cobroFrescos)} por insumos frescos ya usados.`
          : 'Cancelado >=24h: sin cargo, insumos liberados.');

      resultado = { pedidoId: pedido.id, estado: 'cancelado', tardia, cobroFrescos };
      evento = {
        id: evtId,
        comandoOrigenId: comando.id,
        entidad: pedido.id,
        estadoAnterior,
        estadoNuevo: 'cancelado',
        fecha: nowISO,
        efecto: tardia
          ? `Cancelación <24h: cobro frescos ${formatCLP(cobroFrescos)}, resto liberado`
          : 'Cancelación >=24h: sin cargo, insumos liberados',
        cobroFrescos
      };

    } else if (comando.tipo === 'REGISTRAR_COMPRA') {
      const ins = next.insumos.find(i => i.id === datos.insumoId);
      const cant = round2(Number(datos.cantidad));
      const precioUnit = round2(Number(datos.precioUnitario));
      if (!ins) return rechazar('INSUMO_NOT_FOUND', 'Insumo inexistente.');
      if (!(cant > 0)) return rechazar('INVALID_QTY', 'La cantidad comprada debe ser mayor a 0.');
      if (!(precioUnit > 0)) return rechazar('INVALID_PRICE', 'El precio unitario pagado debe ser mayor a 0.');

      const costoAnterior = ins.costoUnitario;
      const stockAnterior = ins.stockFisico;
      ins.stockFisico = round2(ins.stockFisico + cant);
      ins.costoUnitario = precioUnit;

      resultado = { insumoId: ins.id, stockNuevo: ins.stockFisico, costoNuevo: ins.costoUnitario };
      evento = {
        id: evtId,
        comandoOrigenId: comando.id,
        entidad: ins.id,
        estadoAnterior: `stock ${stockAnterior} / costo ${formatCLP(costoAnterior)}`,
        estadoNuevo: `stock ${ins.stockFisico} / costo ${formatCLP(ins.costoUnitario)}`,
        fecha: nowISO,
        efecto: `Compra registrada: +${cant} ${ins.unidad} a ${formatCLP(precioUnit)}/${ins.unidad}`
      };

    } else if (comando.tipo === 'ACTUALIZAR_INSUMO') {
      const ins = next.insumos.find(i => i.id === datos.insumoId);
      if (!ins) return rechazar('INSUMO_NOT_FOUND', 'Insumo inexistente.');
      const nuevoCosto = round2(Number(datos.costoUnitario));
      const nuevoStock = round2(Number(datos.stockFisico));
      const nuevoMin = datos.stockMinimo !== undefined ? round2(Number(datos.stockMinimo)) : ins.stockMinimo;
      if (!(nuevoCosto > 0) || nuevoStock < 0 || nuevoMin < 0) {
        return rechazar('INVALID_VALUES', 'Costo debe ser > 0 y stock/mínimo >= 0.');
      }
      const prevDesc = `stock ${ins.stockFisico}, costo ${ins.costoUnitario}`;
      ins.costoUnitario = nuevoCosto;
      ins.stockFisico = nuevoStock;
      ins.stockMinimo = nuevoMin;
      resultado = { insumoId: ins.id, costoUnitario: nuevoCosto, stockFisico: nuevoStock };
      evento = {
        id: evtId,
        comandoOrigenId: comando.id,
        entidad: ins.id,
        estadoAnterior: prevDesc,
        estadoNuevo: `stock ${nuevoStock}, costo ${nuevoCosto}`,
        fecha: nowISO,
        efecto: `Insumo actualizado (${ins.nombre})`
      };

    } else if (comando.tipo === 'ACTUALIZAR_PRECIO_EXTRA') {
      const extra = next.extras.find(e => e.id === datos.extraId);
      if (!extra) return rechazar('EXTRA_NOT_FOUND', 'Extra inexistente.');
      const nuevoPrecio = roundMoney(datos.precioCLP);
      if (!(nuevoPrecio > 0)) return rechazar('INVALID_PRICE', 'El precio debe ser mayor a 0.');
      const prevPrecio = extra.precioCLP;
      extra.precioCLP = nuevoPrecio;
      resultado = { extraId: extra.id, precioCLP: nuevoPrecio };
      evento = {
        id: evtId,
        comandoOrigenId: comando.id,
        entidad: extra.id,
        estadoAnterior: formatCLP(prevPrecio),
        estadoNuevo: formatCLP(nuevoPrecio),
        fecha: nowISO,
        efecto: `Precio vigente actualizado (no altera encargos ya confirmados)`
      };

    } else if (comando.tipo === 'REPROGRAMAR_ESTADIA') {
      const estadia = resolverEstadia(next, datos.estadiaId, datos.domoId);
      if (!estadia) return rechazar('STAY_NOT_FOUND', 'Estadía inexistente.');
      const nuevoIn = datos.checkIn;
      const nuevoOut = datos.checkOut;
      if (!nuevoIn || !nuevoOut || nuevoIn > nuevoOut) {
        return rechazar('INVALID_DATES', 'La fecha de llegada no puede ser posterior a la salida.');
      }
      const prevRango = `${estadia.checkIn} a ${estadia.checkOut}`;
      estadia.checkIn = nuevoIn;
      estadia.checkOut = nuevoOut;

      const afectados = [];
      const esDeEstaEstadia = (p) => estadia.domoId
        ? p.estadiaId === estadia.id
        : p.domoId === estadia.id;
      next.pedidos.forEach(p => {
        if (esDeEstaEstadia(p) && p.estado !== 'cancelado' && p.estado !== 'entregado') {
          const fuera = p.fechaServicio < nuevoIn || p.fechaServicio > nuevoOut;
          p.afectadoPorReprogramacion = fuera;
          if (fuera) afectados.push(p.id);
        }
      });

      resultado = { estadiaId: estadia.id, domoId: estadia.domoId || estadia.id, checkIn: nuevoIn, checkOut: nuevoOut, extrasAfectados: afectados };
      evento = {
        id: evtId,
        comandoOrigenId: comando.id,
        entidad: String(estadia.id),
        estadoAnterior: prevRango,
        estadoNuevo: `${nuevoIn} a ${nuevoOut}`,
        fecha: nowISO,
        efecto: afectados.length > 0
          ? `Estadía ${estadia.id} reprogramada: ${afectados.length} extra(s) señalados fuera de rango (${afectados.join(', ')}) sin borrar ni duplicar cargos`
          : `Estadía ${estadia.id} reprogramada sin extras afectados`
      };

    } else if (comando.tipo === 'CANCELAR_ESTADIA') {
      const estadia = resolverEstadia(next, datos.estadiaId, datos.domoId);
      if (!estadia) return rechazar('STAY_NOT_FOUND', 'Estadía inexistente.');
      const nowDT = new Date(nowISO);
      const tratados = [];
      let cargosTotales = 0;

      const esDeEstaEstadia = (p) => estadia.domoId
        ? p.estadiaId === estadia.id
        : p.domoId === estadia.id;
      next.pedidos.forEach(p => {
        if (esDeEstaEstadia(p) && p.estado !== 'cancelado' && p.estado !== 'entregado') {
          const extra = next.extras.find(e => e.id === p.extraId);
          const mult = factorMultiplicador(extra, p.cantidadPax);
          const diffHoras = (parseDateISO(p.fechaServicio, p.horaServicio).getTime() - nowDT.getTime()) / 3600000;
          const tardia = diffHoras < 24 && (p.estado === 'confirmado' || p.estado === 'en_preparacion');
          let cobro = 0;
          if (tardia) {
            const costos = calcularCostosExtra(extra, next.insumos);
            cobro = roundMoney(costos.costoInsumosFrescosConMerma * mult);
          }
          p.estado = 'cancelado';
          p.insumosCobradosCancelacion = cobro;
          p.costoRealCLP = cobro;
          p.notas = (p.notas ? p.notas + ' · ' : '') + `Cancelación de estadía ${estadia.id} (${tardia ? 'cargo frescos ' + formatCLP(cobro) : 'sin cargo'})`;
          cargosTotales += cobro;
          tratados.push({ pedidoId: p.id, cobro });
        }
      });

      const prevEst = estadia.estadoEstadia || 'activa';
      estadia.estadoEstadia = 'cancelada';
      resultado = { estadiaId: estadia.id, domoId: estadia.domoId || estadia.id, extrasCancelados: tratados, cargosTotales };
      evento = {
        id: evtId,
        comandoOrigenId: comando.id,
        entidad: String(estadia.id),
        estadoAnterior: prevEst,
        estadoNuevo: 'cancelada',
        fecha: nowISO,
        efecto: `Estadía ${estadia.id} cancelada: ${tratados.length} extras tratados con regla de 24h (cargos: ${formatCLP(cargosTotales)})`
      };

    } else if (comando.tipo === 'CREAR_PROPUESTA') {
      const propId = datos.propuestaId || ('PROP-' + String((next.propuestas || []).length + 1).padStart(3, '0'));
      const nueva = {
        id: propId,
        registroId: datos.registroId,
        versionPartida: next.revision,
        cambioSolicitado: datos.cambioSolicitado,
        motivo: datos.motivo || '',
        creador: actor,
        decisor: null,
        decision: 'PENDIENTE',
        fechaCreacion: nowISO
      };
      next.propuestas = [nueva, ...(next.propuestas || [])];
      resultado = { propuestaId: propId };
      evento = {
        id: evtId,
        comandoOrigenId: comando.id,
        entidad: propId,
        estadoAnterior: null,
        estadoNuevo: 'PENDIENTE',
        fecha: nowISO,
        efecto: `Propuesta creada sobre ${datos.registroId} sin alterar estado confirmado`
      };

    } else if (comando.tipo === 'DECIDIR_PROPUESTA') {
      const prop = (next.propuestas || []).find(p => p.id === datos.propuestaId);
      if (!prop) return rechazar('PROPOSAL_NOT_FOUND', 'Propuesta inexistente.');
      if (prop.decision !== 'PENDIENTE') return rechazar('ALREADY_DECIDED', 'La propuesta ya fue decidida.');
      if (prop.creador === actor) {
        return rechazar('SAME_ACTOR', 'Quien decide la propuesta debe ser un actor distinto a quien la creó.');
      }
      prop.decision = datos.decision === 'APROBADA' ? 'APROBADA' : 'RECHAZADA';
      prop.decisor = actor;
      prop.motivoDecision = datos.motivo || '';
      prop.fechaDecision = nowISO;

      // Si es aprobada, crea un ajuste vinculado sin reescribir antecedentes
      if (prop.decision === 'APROBADA') {
        const ajId = 'AJ-' + String((next.ajustes || []).length + 1).padStart(3, '0');
        next.ajustes = [{
          id: ajId,
          propuestaId: prop.id,
          registroId: prop.registroId,
          descripcion: prop.cambioSolicitado,
          autorizadoPor: actor,
          fecha: nowISO
        }, ...(next.ajustes || [])];
      }

      resultado = { propuestaId: prop.id, decision: prop.decision };
      evento = {
        id: evtId,
        comandoOrigenId: comando.id,
        entidad: prop.id,
        estadoAnterior: 'PENDIENTE',
        estadoNuevo: prop.decision,
        fecha: nowISO,
        motivo: datos.motivo || '',
        efecto: prop.decision === 'APROBADA'
          ? `Propuesta aprobada por ${actor} con ajuste vinculado`
          : `Propuesta rechazada por ${actor}`
      };

    } else if (comando.tipo === 'MARCAR_COBRO_CHECKOUT') {
      const pedido = next.pedidos.find(p => p.id === datos.pedidoId);
      if (!pedido) return rechazar('ORDER_NOT_FOUND', 'Encargo inexistente.');
      const prevCobro = Boolean(pedido.cobradoCheckOut);
      pedido.cobradoCheckOut = !prevCobro;
      resultado = { pedidoId: pedido.id, cobradoCheckOut: pedido.cobradoCheckOut };
      evento = {
        id: evtId,
        comandoOrigenId: comando.id,
        entidad: pedido.id,
        estadoAnterior: prevCobro ? 'cobrado' : 'pendiente_cobro',
        estadoNuevo: pedido.cobradoCheckOut ? 'cobrado' : 'pendiente_cobro',
        fecha: nowISO,
        efecto: pedido.cobradoCheckOut ? 'Marcado como cobrado en check-out' : 'Marcado como pendiente de cobro'
      };

    } else {
      return rechazar('UNKNOWN_COMMAND', `Tipo de comando desconocido: ${comando.tipo}`);
    }

    // Registrar comando aplicado y evento
    next.revision = nextRev;
    next.lastUpdated = nowISO;
    const cmdRecord = {
      id: comando.id,
      revision: nextRev,
      revisionEsperada: comando.revisionEsperada ?? state.revision,
      tipo: comando.tipo,
      entidad: evento ? evento.entidad : (datos.pedidoId || datos.insumoId || 'SISTEMA'),
      actor,
      fecha: nowISO,
      estado: 'APLICADO',
      motivo: comando.motivo || (evento ? evento.efecto : ''),
      payloadHash,
      resultado
    };
    next.comandos = [...(next.comandos || []), cmdRecord];
    if (evento) {
      next.eventos = [...(next.eventos || []), evento];
    }

    // Guardar PRIMERO en el adaptador y recién después confirmar éxito
    if (adapter) {
      try {
        adapter.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch (err) {
        return {
          ok: false,
          code: 'PERSISTENCE_FAILED',
          error: `No se pudo guardar en localStorage (${err.message || 'cuota excedida'}). Se conservó el estado anterior y el borrador para reintentar con el mismo id ${comando.id}.`,
          state,
          retryCommandId: comando.id
        };
      }
    }

    return { ok: true, idempotent: false, code: 'APPLIED', comando: cmdRecord, evento, result: resultado, state: next };
  }

  D.defaultStorageAdapter = defaultStorageAdapter;
  D.ejecutarComando = ejecutarComando;
  return D;
});