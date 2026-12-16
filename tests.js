// ============================================================================
// TreePod Glamping · Suite Reproducible de Pruebas de Dominio (Reloj Fijo)
// Ejecutable desde la pestaña "Pruebas" del navegador o por consola (Node/Chrome).
// ============================================================================
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    const Domain = require('./domain.js');
    require('./commands.js');
    const Seed = require('./seed.js');
    const suite = factory(Domain, Seed);
    module.exports = suite;
    if (require.main === module) {
      const report = suite.runAll();
      report.results.forEach(r => {
        console.log(`${r.pass ? '[PASS]' : '[FAIL]'} ${r.id} · ${r.name}${r.error ? ' -> ' + r.error : ''}`);
      });
      console.log(`\nResumen: ${report.passed}/${report.total} pruebas aprobadas (reloj fijo: ${report.fixedClock})`);
      process.exit(report.failed > 0 ? 1 : 0);
    }
  } else {
    root.TreePodTests = factory(root.TreePodDomain, root.TreePodSeed);
  }
})(typeof self !== 'undefined' ? self : this, function (Domain, Seed) {
  'use strict';

  const FIXED_CLOCK = '2026-11-27T15:00:00'; // Viernes 27 nov 2026, 15:00 (reloj fijo determinista)

  function assert(cond, msg) {
    if (!cond) throw new Error(msg || 'Assertion failed');
  }

  function assertEq(actual, expected, msg) {
    if (actual !== expected) {
      throw new Error(`${msg || 'Mismatch'}: esperado ${JSON.stringify(expected)}, obtenido ${JSON.stringify(actual)}`);
    }
  }

  function assertClose(actual, expected, tol, msg) {
    if (Math.abs(actual - expected) > (tol || 0.01)) {
      throw new Error(`${msg || 'Numeric mismatch'}: esperado ~${expected}, obtenido ${actual}`);
    }
  }

  function makeMemoryAdapter(shouldFail) {
    const store = {};
    return {
      store,
      fail: Boolean(shouldFail),
      getItem(k) { return k in store ? store[k] : null; },
      setItem(k, v) {
        if (this.fail) throw new Error('QuotaExceededError: almacenamiento lleno simulado');
        store[k] = String(v);
      },
      removeItem(k) { delete store[k]; }
    };
  }

  function runAll() {
    const tests = [
      {
        id: 'T01',
        name: 'Semilla oficial: 22 estadías, 60 encargos, 24 insumos, 6 comandos (5 aplicados + 1 rechazado), 2 propuestas',
        fn() {
          const s = Seed.createInitialSeed();
          assertEq(s.domos.length, 4, 'Debe haber 4 domos');
          assertEq(s.estadias.length, 22, 'Debe haber 22 estadías en la semilla');
          assertEq(s.insumos.length, 24, 'Debe haber 24 insumos');
          assertEq(s.extras.length, 5, 'Debe haber 5 extras');
          assertEq(s.pedidos.length, 60, 'Debe haber 60 encargos en la semilla');
          assertEq(s.comandos.length, 6, 'Debe haber 6 comandos iniciales');
          assertEq(s.comandos.filter(c => c.estado === 'APLICADO').length, 5, '5 comandos aplicados');
          assertEq(s.comandos.filter(c => c.estado === 'RECHAZADO').length, 1, '1 comando rechazado');
          assertEq(s.eventos.length, 5, '5 eventos de dominio (el rechazado no genera evento)');
          assertEq(s.propuestas.length, 2, '2 propuestas iniciales');
          assertEq(s.propuestas.filter(p => p.decision === 'PENDIENTE').length, 1, '1 propuesta pendiente');
          assertEq(s.propuestas.filter(p => p.decision === 'RECHAZADA').length, 1, '1 propuesta rechazada');
          assert(s.estadias.every(e => e.email.endsWith('@example.com')), 'Correos sintéticos @example.com en las 22 estadías');
          const chk = Domain.validarIntegridadEstado(s);
          assert(chk.ok, 'Integridad referencial de semilla falló: ' + chk.error);
        }
      },
      {
        id: 'T02',
        name: 'Caso resuelto Desayuno: $4.415 insumos + $1.500 trabajo = $5.915 (57,8%) y recálculo con mermas',
        fn() {
          const s = Seed.createInitialSeed();
          const des = s.extras.find(e => e.id === 'extra_desayuno');
          const c = Domain.calcularCostosExtra(des, s.insumos);
          assertClose(c.costoInsumosBase, 4415, 0.01, 'Insumos sin merma');
          assertClose(c.costoManoObra, 1500, 0.01, 'Mano de obra 15 min');
          assertClose(c.costoTotalBase, 5915, 0.01, 'Costo total sin merma');
          assertClose(c.margenBase * 100, 57.75, 0.06, 'Margen base ~57,8%');
          assert(c.costoTotalConMerma > c.costoTotalBase, 'Con merma sube el costo');
          assert(c.margenConMerma < c.margenBase, 'Con merma baja el margen');

          // Cambiar un costo recalcula margen dinámicamente
          const insumosMod = Domain.clone(s.insumos);
          insumosMod.find(i => i.id === 'ins_palta').costoUnitario = 3200;
          const c2 = Domain.calcularCostosExtra(des, insumosMod);
          assert(c2.costoTotalConMerma > c.costoTotalConMerma, 'Subir costo palta sube el costo del desayuno');
          assert(c2.margenConMerma < c.margenConMerma, 'Subir costo palta baja el margen');
        }
      },
      {
        id: 'T03',
        name: 'Escena del sábado: hoja consolidada suma 1,2 kg harina, 16 huevos y 4 paltas (faltan 2)',
        fn() {
          const s = Seed.createInitialSeed();
          const hoja = Domain.calcularHojaConsolidadaDia(s, Seed.DEFAULT_TOMORROW);
          const harina = hoja.find(h => h.insumoId === 'ins_harina');
          const huevos = hoja.find(h => h.insumoId === 'ins_huevos');
          const palta = hoja.find(h => h.insumoId === 'ins_palta');
          assertClose(harina.cantidadRequerida, 1.2, 0.01, 'Harina sábado = 1,2 kg');
          assertEq(huevos.cantidadRequerida, 16, 'Huevos sábado = 16');
          assertEq(palta.cantidadRequerida, 4, 'Paltas sábado = 4');
          assertEq(palta.stockFisico, 2, 'Stock físico de palta = 2');
          assertEq(palta.faltante, 2, 'Faltan 2 paltas');

          const compras = Domain.calcularComprasSugeridas(s, Seed.DEFAULT_TODAY);
          const compraPalta = compras.find(c => c.id === 'ins_palta');
          assert(compraPalta && compraPalta.cantidadSugerida > 0, 'Palta aparece en compras sugeridas 3 días');
        }
      },
      {
        id: 'T04',
        name: 'Ciclo de stock: confirmar reserva, entregar descuenta físico, cancelar >=24h libera sin cargo',
        fn() {
          let s = Seed.createInitialSeed();
          const stockInicialVino = s.insumos.find(i => i.id === 'ins_vino').stockFisico;
          // Crear canasta para 2026-11-30 (cumple 48h desde 27 nov 15:00)
          let r1 = Domain.ejecutarComando(s, {
            id: 'TEST-CAN-1',
            tipo: 'CREAR_ENCARGO',
            actor: 'matias.silva@example.com',
            revisionEsperada: s.revision,
            datos: { pedidoId: 'ENC-T4', domoId: 1, extraId: 'extra_canasta', cantidadPax: 1, fechaServicio: '2026-11-30', horaServicio: '16:00' }
          }, { nowISO: FIXED_CLOCK });
          assert(r1.ok, 'Crear canasta falló: ' + r1.error);
          s = r1.state;

          // Confirmar -> reserva 1 vino
          let r2 = Domain.ejecutarComando(s, {
            id: 'TEST-CAN-2',
            tipo: 'CONFIRMAR_ENCARGO',
            actor: 'cocina.refugio@example.com',
            revisionEsperada: s.revision,
            datos: { pedidoId: 'ENC-T4' }
          }, { nowISO: FIXED_CLOCK });
          assert(r2.ok, 'Confirmar canasta falló: ' + r2.error);
          s = r2.state;
          const balConf = Domain.calcularBalanceInsumos(s).find(i => i.id === 'ins_vino');
          assertEq(balConf.stockFisico, stockInicialVino, 'Al confirmar no cambia stock físico');
          assert(balConf.stockReservado >= 1, 'Al confirmar aumenta reservado');

          // Preparar y entregar -> descuenta stock físico
          let r3 = Domain.ejecutarComando(s, {
            id: 'TEST-CAN-3', tipo: 'INICIAR_PREPARACION', actor: 'cocina.refugio@example.com', revisionEsperada: s.revision, datos: { pedidoId: 'ENC-T4' }
          }, { nowISO: FIXED_CLOCK });
          assert(r3.ok); s = r3.state;

          let r4 = Domain.ejecutarComando(s, {
            id: 'TEST-CAN-4', tipo: 'ENTREGAR_ENCARGO', actor: 'cocina.refugio@example.com', revisionEsperada: s.revision, datos: { pedidoId: 'ENC-T4' }
          }, { nowISO: FIXED_CLOCK });
          assert(r4.ok); s = r4.state;
          const stockFinalVino = s.insumos.find(i => i.id === 'ins_vino').stockFisico;
          assertEq(stockFinalVino, stockInicialVino - 1, 'Al entregar descuenta 1 botella del stock físico');
        }
      },
      {
        id: 'T05',
        name: 'Bloqueo por falta de stock, anticipación vencida o cupo agotado (Sin cupo)',
        fn() {
          const s = Seed.createInitialSeed();
          // 1) Falta de stock: confirmar ENC-059 (desayuno domingo) falla porque falta palta
          const solDesayuno = s.pedidos.find(p => p.estado === 'solicitado' && p.extraId === 'extra_desayuno');
          const rStock = Domain.ejecutarComando(s, {
            id: 'TEST-BLK-STOCK', tipo: 'CONFIRMAR_ENCARGO', actor: 'cocina.refugio@example.com',
            revisionEsperada: s.revision, datos: { pedidoId: solDesayuno.id }
          }, { nowISO: FIXED_CLOCK });
          assert(!rStock.ok && rStock.code === 'INSUFFICIENT_STOCK', 'Debe rechazar confirmación si faltan paltas');

          // 2) Anticipación vencida: desayuno para mañana pedido a las 20:05 del día anterior
          const rLead = Domain.ejecutarComando(s, {
            id: 'TEST-BLK-LEAD', tipo: 'CREAR_ENCARGO', actor: 'matias.silva@example.com',
            revisionEsperada: s.revision,
            datos: { domoId: 1, extraId: 'extra_desayuno', cantidadPax: 2, fechaServicio: '2026-11-28', horaServicio: '09:00' }
          }, { nowISO: '2026-11-27T20:05:00' });
          assert(!rLead.ok && rLead.code === 'LEAD_TIME_ERROR', 'Debe rechazar desayuno pedido después de las 20:00');

          // 3) Cupo agotado: sábado 2026-11-28 ya tiene 4 desayunos confirmados (máx 4)
          const cupo = Domain.calcularCupoFecha(s, 'extra_desayuno', Seed.DEFAULT_TOMORROW);
          assert(cupo.sinCupo && cupo.disponibles === 0, 'Sábado desayuno debe estar Sin cupo (0 disponibles)');
          const rCupo = Domain.ejecutarComando(s, {
            id: 'TEST-BLK-CUPO', tipo: 'CREAR_ENCARGO', actor: 'matias.silva@example.com',
            revisionEsperada: s.revision,
            datos: { domoId: 1, extraId: 'extra_desayuno', cantidadPax: 2, fechaServicio: Seed.DEFAULT_TOMORROW, horaServicio: '09:00' }
          }, { nowISO: FIXED_CLOCK });
          assert(!rCupo.ok && rCupo.code === 'QUOTA_EXCEEDED', 'Debe rechazar extra con cupo agotado');
        }
      },
      {
        id: 'T06',
        name: 'Tinaja: rechazo fuera de temporada (dic-mar) y máximo 1 por domo y noche',
        fn() {
          const s = Seed.createInitialSeed();
          // Domo 3 tiene checkOut 2026-12-01 (diciembre = fuera de temporada abr-nov)
          const rTemp = Domain.ejecutarComando(s, {
            id: 'TEST-TIN-TEMP', tipo: 'CREAR_ENCARGO', actor: 'ignacio.krause@example.com',
            revisionEsperada: s.revision,
            datos: { domoId: 3, extraId: 'extra_tinaja', cantidadPax: 1, fechaServicio: '2026-12-01', horaServicio: '20:00' }
          }, { nowISO: FIXED_CLOCK });
          assert(!rTemp.ok && rTemp.code === 'TINAJA_RULE', 'Debe rechazar tinaja en diciembre (fuera de temporada)');

          // Domo 1 ya tiene tinaja el sábado 2026-11-28
          const rDup = Domain.ejecutarComando(s, {
            id: 'TEST-TIN-DUP', tipo: 'CREAR_ENCARGO', actor: 'matias.silva@example.com',
            revisionEsperada: s.revision,
            datos: { domoId: 1, extraId: 'extra_tinaja', cantidadPax: 1, fechaServicio: Seed.DEFAULT_TOMORROW, horaServicio: '22:00' }
          }, { nowISO: FIXED_CLOCK });
          assert(!rDup.ok && rDup.code === 'TINAJA_RULE', 'Debe rechazar segunda tinaja el mismo domo y noche');
        }
      },
      {
        id: 'T07',
        name: 'Cancelación <24h cobra insumos frescos ya usados y >=24h libera sin cargo',
        fn() {
          const s = Seed.createInitialSeed();
          // Cancelar desayuno del sábado 2026-11-28 08:30 a las 2026-11-27 15:00 (~17.5h -> <24h)
          const desSab = s.pedidos.find(p => p.fechaServicio === Seed.DEFAULT_TOMORROW && p.extraId === 'extra_desayuno' && p.estado === 'confirmado');
          const rTardia = Domain.ejecutarComando(s, {
            id: 'TEST-CANC-LATE', tipo: 'CANCELAR_ENCARGO', actor: 'matias.silva@example.com',
            revisionEsperada: s.revision, datos: { pedidoId: desSab.id }
          }, { nowISO: FIXED_CLOCK });
          assert(rTardia.ok && rTardia.result.tardia === true, 'Cancelación <24h debe marcarse tardía');
          assert(rTardia.result.cobroFrescos > 0, 'Cancelación <24h debe cobrar insumos frescos');

          // Cancelar mismo desayuno con reloj 30h antes (>=24h) -> sin cargo
          const rTiempo = Domain.ejecutarComando(s, {
            id: 'TEST-CANC-OK', tipo: 'CANCELAR_ENCARGO', actor: 'matias.silva@example.com',
            revisionEsperada: s.revision, datos: { pedidoId: desSab.id }
          }, { nowISO: '2026-11-26T15:00:00' });
          assert(rTiempo.ok && rTiempo.result.tardia === false && rTiempo.result.cobroFrescos === 0, 'Cancelación >=24h sin cargo');
        }
      },
      {
        id: 'T08',
        name: 'Reto dominio: extra fuera de estadía rechazado + reprogramar señala afectados sin borrar ni duplicar',
        fn() {
          let s = Seed.createInitialSeed();
          // Domo 4 estadía 2026-11-26 a 2026-11-29 -> intentar pedir para 2026-12-02 debe fallar
          const rFuera = Domain.ejecutarComando(s, {
            id: 'TEST-STAY-OUT', tipo: 'CREAR_ENCARGO', actor: 'valentina.soto@example.com',
            revisionEsperada: s.revision,
            datos: { domoId: 4, extraId: 'extra_canasta', cantidadPax: 1, fechaServicio: '2026-12-02', horaServicio: '12:00' }
          }, { nowISO: FIXED_CLOCK });
          assert(!rFuera.ok && rFuera.code === 'OUT_OF_STAY_RANGE', 'Debe rechazar extra fuera del rango de la estadía');

          // Reprogramar Domo 4 para que salga el 2026-11-27 (afecta sus extras del 2026-11-28)
          const countAntes = s.pedidos.filter(p => p.domoId === 4).length;
          const totalAntes = s.pedidos.filter(p => p.domoId === 4 && p.estado !== 'cancelado').reduce((a, p) => a + p.totalCLP, 0);

          const rReprog = Domain.ejecutarComando(s, {
            id: 'TEST-STAY-MOVE', tipo: 'REPROGRAMAR_ESTADIA', actor: 'admin.refugio@example.com',
            revisionEsperada: s.revision, datos: { domoId: 4, checkIn: '2026-11-26', checkOut: '2026-11-27' }
          }, { nowISO: FIXED_CLOCK });
          assert(rReprog.ok, 'Reprogramar estadía falló: ' + rReprog.error);
          assert(rReprog.result.extrasAfectados.length >= 2, 'Debe señalar los extras del sábado como afectados');

          const s2 = rReprog.state;
          const countDespues = s2.pedidos.filter(p => p.domoId === 4).length;
          const totalDespues = s2.pedidos.filter(p => p.domoId === 4 && p.estado !== 'cancelado').reduce((a, p) => a + p.totalCLP, 0);
          assertEq(countDespues, countAntes, 'No debe borrar ningún extra al reprogramar');
          assertEq(totalDespues, totalAntes, 'No debe duplicar ni alterar cargos al reprogramar');
        }
      },
      {
        id: 'T09',
        name: 'Idempotencia de comandos: mismo id + mismos datos = 1 efecto; otros datos = rechazo sin escritura',
        fn() {
          const s = Seed.createInitialSeed();
          const cmd = {
            id: 'TEST-IDEM-01', tipo: 'REGISTRAR_COMPRA', actor: 'admin.refugio@example.com',
            revisionEsperada: s.revision, datos: { insumoId: 'ins_palta', cantidad: 10, precioUnitario: 1700 }
          };
          const r1 = Domain.ejecutarComando(s, cmd, { nowISO: FIXED_CLOCK });
          assert(r1.ok && !r1.idempotent, 'Primera ejecución aplica normalmente');
          const stockTras1 = r1.state.insumos.find(i => i.id === 'ins_palta').stockFisico;
          assertEq(stockTras1, 12, 'Stock palta subió de 2 a 12');
          assertEq(r1.state.insumos.find(i => i.id === 'ins_palta').costoUnitario, 1700, 'Compra actualiza costo unitario');

          // Mismo id + mismos datos -> mismo resultado sin sumar de nuevo
          const r2 = Domain.ejecutarComando(r1.state, cmd, { nowISO: FIXED_CLOCK });
          assert(r2.ok && r2.idempotent === true, 'Segunda ejecución idéntica debe ser idempotente');
          assertEq(r2.state.insumos.find(i => i.id === 'ins_palta').stockFisico, 12, 'No debe duplicar stock');
          assertEq(r2.state.revision, r1.state.revision, 'No debe incrementar revisión');

          // Mismo id + datos distintos -> rechazo sin escrituras
          const cmdDiff = { ...cmd, datos: { insumoId: 'ins_palta', cantidad: 99, precioUnitario: 1700 } };
          const r3 = Domain.ejecutarComando(r1.state, cmdDiff, { nowISO: FIXED_CLOCK });
          assert(!r3.ok && r3.code === 'IDEMPOTENCY_CONFLICT', 'Mismo id con datos distintos debe rechazarse');
          assertEq(r3.state.insumos.find(i => i.id === 'ins_palta').stockFisico, 12, 'Estado intacto tras rechazo');
        }
      },
      {
        id: 'T10',
        name: 'Revisión esperada desactualizada produce conflicto explícito y ninguna escritura',
        fn() {
          const s = Seed.createInitialSeed();
          const r = Domain.ejecutarComando(s, {
            id: 'TEST-REV-STALE', tipo: 'ACTUALIZAR_PRECIO_EXTRA', actor: 'admin.refugio@example.com',
            revisionEsperada: s.revision - 1, datos: { extraId: 'extra_desayuno', precioCLP: 15000 }
          }, { nowISO: FIXED_CLOCK });
          assert(!r.ok && r.code === 'REVISION_CONFLICT', 'Debe rechazar con REVISION_CONFLICT');
          assertEq(r.state.extras.find(e => e.id === 'extra_desayuno').precioCLP, 14000, 'No debe escribir el precio');
        }
      },
      {
        id: 'T11',
        name: 'Fallo del adaptador de guardado conserva estado y borrador; reintentar guarda una sola operación',
        fn() {
          const s = Seed.createInitialSeed();
          const adapter = makeMemoryAdapter(true); // Fuerza fallo en setItem
          const cmd = {
            id: 'TEST-PERSIST-01', tipo: 'REGISTRAR_COMPRA', actor: 'admin.refugio@example.com',
            revisionEsperada: s.revision, datos: { insumoId: 'ins_palta', cantidad: 8, precioUnitario: 1650 }
          };
          const rFail = Domain.ejecutarComando(s, cmd, { nowISO: FIXED_CLOCK, storageAdapter: adapter });
          assert(!rFail.ok && rFail.code === 'PERSISTENCE_FAILED', 'Debe fallar antes de confirmar');
          assertEq(rFail.state.insumos.find(i => i.id === 'ins_palta').stockFisico, 2, 'Estado anterior intacto');
          assertEq(rFail.retryCommandId, 'TEST-PERSIST-01', 'Conserva id de comando para reintento');

          // Recuperar adaptador y reintentar con mismo id
          adapter.fail = false;
          const rOk = Domain.ejecutarComando(rFail.state, cmd, { nowISO: FIXED_CLOCK, storageAdapter: adapter });
          assert(rOk.ok, 'Reintento exitoso');
          assertEq(rOk.state.insumos.find(i => i.id === 'ins_palta').stockFisico, 10, 'Guarda una sola operación (+8)');
        }
      },
      {
        id: 'T12',
        name: 'Migración v1->v2 preserva ids/cantidades; copias corruptas o con referencias inválidas se rechazan',
        fn() {
          const s = Seed.createInitialSeed();
          const v1 = {
            schemaVersion: 1,
            domos: s.domos,
            estadias: s.estadias,
            insumos: s.insumos,
            extras: s.extras,
            pedidos: s.pedidos.slice(0, 5)
          };
          const m = Domain.migrarYValidarBackup(v1);
          assert(m.ok && m.migradoDesdeV1 === true, 'Migración v1->v2 válida');
          assertEq(m.state.schemaVersion, 2, 'Esquema migrado a 2');
          assertEq(m.state.revision, 1, 'Revisión inicializada en 1');
          assertEq(m.state.eventos.length, 0, 'Eventos vacíos');
          assertEq(m.state.comandos.length, 0, 'Comandos vacíos');
          assertEq(m.state.estadias.length, 22, 'Conserva las 22 estadías');
          assertEq(m.state.pedidos.length, 5, 'Conserva pedidos e ids');

          // Copia truncada
          assert(!Domain.migrarYValidarBackup('{"schemaVersion": 2, "domos": [').ok, 'Debe rechazar JSON truncado');

          // Referencia inexistente
          const badRef = Domain.clone(v1);
          badRef.pedidos[0].extraId = 'extra_fantasma';
          assert(!Domain.migrarYValidarBackup(badRef).ok, 'Debe rechazar referencia inexistente');

          // ID duplicado
          const badDup = Domain.clone(v1);
          badDup.pedidos[1].id = badDup.pedidos[0].id;
          assert(!Domain.migrarYValidarBackup(badDup).ok, 'Debe rechazar ID duplicado');
        }
      },
      {
        id: 'T13',
        name: 'Conciliación, CSV filtrado, precios históricos congelados, ajuste vinculado y Sin datos',
        fn() {
          const s = Seed.createInitialSeed();
          const met = Domain.calcularMetricas(s, Seed.DEFAULT_TODAY, null);
          assert(met.conciliacion.coincide, 'Métricas deben conciliar con registros origen');
          assertEq(met.serie6Meses.length, 6, 'Serie de 6 meses exacta');
          assertEq(met.top5Insumos.length, 5, 'Top 5 insumos');

          // CSV filtrado por mes concilia con métricas del mismo mes
          const metOct = Domain.calcularMetricas(s, Seed.DEFAULT_TODAY, '2026-10');
          const csvOctLines = Domain.exportarPedidosCSV(s, '2026-10').split('\n').length - 1;
          assertEq(csvOctLines, metOct.conciliacion.pedidosAnalizados, 'CSV filtrado debe coincidir con registros del mes');

          // Cambiar precio vigente no altera encargos ya confirmados
          const confAntes = s.pedidos.find(p => p.estado === 'confirmado' && p.extraId === 'extra_desayuno');
          const rPrecio = Domain.ejecutarComando(s, {
            id: 'TEST-FREEZE-01', tipo: 'ACTUALIZAR_PRECIO_EXTRA', actor: 'admin.refugio@example.com',
            revisionEsperada: s.revision, datos: { extraId: 'extra_desayuno', precioCLP: 18000 }
          }, { nowISO: FIXED_CLOCK });
          assert(rPrecio.ok);
          const confDespues = rPrecio.state.pedidos.find(p => p.id === confAntes.id);
          assertEq(confDespues.totalCLP, confAntes.totalCLP, 'Precio histórico confirmado queda congelado');

          // Aprobar propuesta por actor distinto crea ajuste vinculado sin borrar antecedentes
          const rProp = Domain.ejecutarComando(rPrecio.state, {
            id: 'TEST-PROP-APP', tipo: 'DECIDIR_PROPUESTA', actor: 'admin.refugio@example.com',
            revisionEsperada: rPrecio.state.revision, datos: { propuestaId: 'PROP-001', decision: 'APROBADA', motivo: 'OK' }
          }, { nowISO: FIXED_CLOCK });
          assert(rProp.ok && rProp.state.ajustes.length === rPrecio.state.ajustes.length + 1, 'Aprobar propuesta crea ajuste vinculado');

          // Estado vacío -> denominadores en 0 deben devolver null ("Sin datos"), nunca 0%
          const vacio = { ...s, pedidos: [] };
          const metVacio = Domain.calcularMetricas(vacio, Seed.DEFAULT_TODAY, null);
          assertEq(metVacio.margenGlobal, null, 'Margen global sin datos debe ser null');
          assertEq(metVacio.promedioExtrasPorEstadia, null, 'Promedio extras sin datos debe ser null');
          assertEq(Domain.formatPct(metVacio.margenGlobal), 'Sin datos', 'Formateo devuelve Sin datos');
        }
      },
      {
        id: 'T14',
        name: '22 estadías distribuidas en ±6 semanas sin solapamientos por domo y encargos dentro de rango',
        fn() {
          const s = Seed.createInitialSeed();
          const minDate = Domain.addDaysISO(Seed.DEFAULT_TODAY, -42); // -6 semanas
          const maxDate = Domain.addDaysISO(Seed.DEFAULT_TODAY, 42);  // +6 semanas
          assertEq(s.estadias.length, 22, 'Exactamente 22 estadías');
          assertEq(s.estadias.filter(e => e.estadoEstadia === 'finalizada').length, 10, '10 estadías pasadas');
          assertEq(s.estadias.filter(e => e.estadoEstadia === 'activa').length, 4, '4 estadías activas');
          assertEq(s.estadias.filter(e => e.estadoEstadia === 'futura').length, 8, '8 estadías futuras');

          // Todas dentro de ±6 semanas y sin solapamientos por domo
          s.estadias.forEach(e => {
            assert(e.checkIn >= minDate && e.checkOut <= maxDate, `Estadía ${e.id} fuera de ventana ±6 semanas`);
          });
          [1, 2, 3, 4].forEach(domoId => {
            const delDomo = s.estadias.filter(e => e.domoId === domoId).sort((a, b) => a.checkIn.localeCompare(b.checkIn));
            assert(delDomo.length >= 5, `Domo ${domoId} tiene ocupación histórica, activa y futura`);
            for (let i = 1; i < delDomo.length; i++) {
              assert(delDomo[i].checkIn >= delDomo[i - 1].checkOut, `Solapamiento en Domo ${domoId}: ${delDomo[i - 1].id} y ${delDomo[i].id}`);
            }
          });

          // Todo encargo con estadiaId debe caer dentro de [checkIn, checkOut] de su estadía
          const estMap = {};
          s.estadias.forEach(e => { estMap[e.id] = e; });
          const vinculados = s.pedidos.filter(p => p.estadiaId);
          assert(vinculados.length >= 36, 'Al menos 36 encargos vinculados a las 22 estadías');
          vinculados.forEach(p => {
            const est = estMap[p.estadiaId];
            assert(est && p.fechaServicio >= est.checkIn && p.fechaServicio <= est.checkOut,
              `Encargo ${p.id} (${p.fechaServicio}) fuera del rango de ${p.estadiaId}`);
          });
        }
      }
    ];

    const results = tests.map(t => {
      try {
        t.fn();
        return { id: t.id, name: t.name, pass: true, error: null };
      } catch (err) {
        return { id: t.id, name: t.name, pass: false, error: err.message || String(err) };
      }
    });

    const passed = results.filter(r => r.pass).length;
    return {
      fixedClock: FIXED_CLOCK,
      total: results.length,
      passed,
      failed: results.length - passed,
      results
    };
  }

  return { FIXED_CLOCK, runAll };
});
