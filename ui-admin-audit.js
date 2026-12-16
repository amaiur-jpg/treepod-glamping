// ============================================================================
// TreePod Glamping · Sub-vistas Admin: Estadías, Reprogramación, Trazabilidad y Pruebas
// ============================================================================
(function (root) {
  'use strict';

  const h = React.createElement;
  const { useState } = React;
  const D = root.TreePodDomain;
  const { StatusBadge } = root.TreePodGuestKitchen;

  function AdminExtraTabs({
    tab, state, dispatchCmd, setReprogDraft,
    ejecutarSuitePruebas, testReport,
    simulateStorageFailure, setSimulateStorageFailure,
    probarMigracionV1, probarCopiaInvalida, backupMsg
  }) {
    const [filtroEstadia, setFiltroEstadia] = useState('todas');
    const estadiasAll = state.estadias || state.domos;
    const estadiasFiltradas = filtroEstadia === 'todas'
      ? estadiasAll
      : estadiasAll.filter(e => (e.estadoEstadia || 'activa') === filtroEstadia);

    return h(React.Fragment, null,
      // ==================== TAB 5: ESTADÍAS (22 EN ±6 SEMANAS), REPROGRAMACIÓN & COBROS ====================
      tab === 'estadias' && h('div', { className: 'space-y-5' },
        h('section', { className: 'bg-white rounded-2xl p-5 shadow-refugio border border-pergamino-dark' },
          h('div', { className: 'flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4' },
            h('div', null,
              h('h3', { className: 'text-lg font-bold font-heading text-bosque' }, `Estadías de los 4 Domos (${estadiasAll.length} en ±6 semanas)`),
              h('p', { className: 'text-xs text-carbon-muted' }, 'Al reprogramar una estadía, los extras fuera del nuevo rango se señalan sin borrarse ni duplicar sus cargos. Al cancelar se aplica la regla de 24 h.')
            ),
            h('div', { className: 'flex flex-wrap gap-1 bg-pergamino p-1 rounded-xl border border-pergamino-dark text-xs font-bold' },
              [
                ['todas', `Todas (${estadiasAll.length})`],
                ['activa', `Activas (${estadiasAll.filter(e => e.estadoEstadia === 'activa').length})`],
                ['futura', `Futuras (${estadiasAll.filter(e => e.estadoEstadia === 'futura').length})`],
                ['finalizada', `Finalizadas (${estadiasAll.filter(e => e.estadoEstadia === 'finalizada').length})`]
              ].map(([id, lbl]) => h('button', {
                key: id, type: 'button', onClick: () => setFiltroEstadia(id),
                className: `px-2.5 py-1 rounded-lg ${filtroEstadia === id ? 'bg-bosque text-pergamino' : 'text-carbon-muted hover:bg-white'}`
              }, lbl))
            )
          ),
          h('div', { className: 'grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[34rem] overflow-y-auto pr-1' },
            estadiasFiltradas.map(est => {
              const pEst = state.pedidos.filter(p => (est.domoId ? p.estadiaId === est.id : p.domoId === est.id) && p.estado !== 'cancelado');
              const afect = pEst.filter(p => p.afectadoPorReprogramacion);
              const badgeCls = est.estadoEstadia === 'activa' ? 'bg-emerald-100 text-emerald-900'
                : est.estadoEstadia === 'futura' ? 'bg-sky-100 text-sky-900'
                : est.estadoEstadia === 'cancelada' ? 'bg-rose-100 text-rose-900'
                : 'bg-pergamino-dark text-carbon-muted';
              return h('div', { key: est.id, className: 'p-3.5 rounded-xl bg-pergamino/40 border border-pergamino-dark space-y-2' },
                h('div', { className: 'flex justify-between items-start gap-2' },
                  h('div', null,
                    h('div', { className: 'flex flex-wrap items-center gap-1.5' },
                      h('span', { className: 'font-mono text-xs font-bold text-siena' }, est.id),
                      h('strong', { className: 'text-sm font-heading text-bosque' }, est.domoNombre || est.nombre),
                      h('span', { className: `text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${badgeCls}` }, est.estadoEstadia || 'activa')
                    ),
                    h('span', { className: 'text-xs text-carbon-muted block mt-0.5' }, `${est.huespedes} (${est.pax} pers.) · ${est.email}`),
                    h('span', { className: 'text-xs font-bold text-siena block mt-0.5' }, `${est.checkIn} al ${est.checkOut} · ${pEst.length} extra(s)`)
                  ),
                  afect.length > 0 && h('span', { className: 'text-[11px] font-bold bg-alerta text-white px-2 py-0.5 rounded-full shrink-0' }, `${afect.length} afectado(s)`)
                ),
                h('div', { className: 'flex flex-wrap gap-2 pt-1' },
                  h('button', {
                    type: 'button',
                    onClick: () => setReprogDraft({ estadia: est, checkIn: est.checkIn, checkOut: est.checkOut }),
                    className: 'px-2.5 py-1 rounded-lg bg-bosque text-pergamino text-xs font-bold'
                  }, 'Reprogramar fechas'),
                  est.estadoEstadia !== 'cancelada' && est.estadoEstadia !== 'finalizada' && h('button', {
                    type: 'button',
                    onClick: () => {
                      if (window.confirm(`¿Cancelar la estadía ${est.id} (${est.domoNombre || est.nombre})? Sus extras pendientes se cancelarán aplicando la regla de 24 h.`)) {
                        dispatchCmd({
                          id: 'CMD-CANC-STAY-' + Date.now(),
                          tipo: 'CANCELAR_ESTADIA',
                          actor: 'admin.refugio@example.com',
                          revisionEsperada: state.revision,
                          datos: { estadiaId: est.domoId ? est.id : null, domoId: est.domoId || est.id }
                        });
                      }
                    },
                    className: 'px-2.5 py-1 rounded-lg bg-white border border-alerta/40 text-alerta text-xs font-bold'
                  }, 'Cancelar estadía')
                )
              );
            })
          )
        ),

        // Cobro manual en check-out
        h('section', { className: 'bg-white rounded-2xl p-5 shadow-refugio border border-pergamino-dark' },
          h('h3', { className: 'text-base font-bold font-heading text-bosque mb-2' }, 'Control manual de cobro en Check-out (últimos 15 encargos)'),
          h('div', { className: 'overflow-x-auto' },
            h('table', { className: 'w-full text-left text-xs' },
              h('thead', null,
                h('tr', { className: 'bg-pergamino/60 text-carbon-muted uppercase border-b border-pergamino-dark' },
                  h('th', { className: 'py-2 px-2.5' }, 'ID'),
                  h('th', { className: 'py-2 px-2.5' }, 'Domo'),
                  h('th', { className: 'py-2 px-2.5' }, 'Fecha'),
                  h('th', { className: 'py-2 px-2.5 text-right' }, 'Total'),
                  h('th', { className: 'py-2 px-2.5 text-center' }, 'Estado'),
                  h('th', { className: 'py-2 px-2.5 text-center' }, 'Cobrado check-out')
                )
              ),
              h('tbody', { className: 'divide-y divide-pergamino' },
                state.pedidos.slice(0, 15).map(p => h('tr', { key: p.id },
                  h('td', { className: 'py-2 px-2.5 font-mono font-bold text-siena' }, p.id),
                  h('td', { className: 'py-2 px-2.5' }, `Domo ${p.domoId}`),
                  h('td', { className: 'py-2 px-2.5' }, p.fechaServicio),
                  h('td', { className: 'py-2 px-2.5 text-right font-mono font-bold' }, D.formatCLP(p.estado === 'cancelado' ? p.insumosCobradosCancelacion : p.totalCLP)),
                  h('td', { className: 'py-2 px-2.5 text-center' }, h(StatusBadge, { estado: p.estado })),
                  h('td', { className: 'py-2 px-2.5 text-center' },
                    h('button', {
                      type: 'button',
                      onClick: () => dispatchCmd({
                        id: 'CMD-COBRO-' + Date.now(),
                        tipo: 'MARCAR_COBRO_CHECKOUT',
                        actor: 'admin.refugio@example.com',
                        revisionEsperada: state.revision,
                        datos: { pedidoId: p.id }
                      }),
                      className: `px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${p.cobradoCheckOut ? 'bg-emerald-100 text-emerald-900 border-emerald-300' : 'bg-pergamino text-carbon-muted border-pergamino-dark'}`
                    }, p.cobradoCheckOut ? 'Cobrado ✓' : 'Pendiente')
                  )
                ))
              )
            )
          )
        )
      ),

      // ==================== TAB 6: TRAZABILIDAD, PROPUESTAS, MIGRACIÓN & PRUEBAS ====================
      tab === 'auditoria' && h('div', { className: 'space-y-5' },
        // Runner de Pruebas Automatizadas con Reloj Fijo
        h('section', { className: 'bg-white rounded-2xl p-5 shadow-refugio border-2 border-bosque/30' },
          h('div', { className: 'flex flex-col sm:flex-row sm:items-center justify-between gap-3' },
            h('div', null,
              h('h3', { className: 'text-lg font-bold font-heading text-bosque' }, 'Suite Reproducible de Pruebas de Dominio (Reloj Fijo)'),
              h('p', { className: 'text-xs text-carbon-muted' }, 'Verifica caso resuelto, stock, tinaja, reprogramación, idempotencia, revisión obsoleta, fallo de localStorage y migración v1→v2.')
            ),
            h('button', {
              type: 'button', onClick: ejecutarSuitePruebas,
              className: 'px-4 py-2 rounded-xl bg-bosque hover:bg-bosque-dark text-pergamino text-xs font-bold shrink-0'
            }, '▶ Ejecutar 14 pruebas ahora')
          ),
          testReport && h('div', { className: 'mt-4 space-y-2' },
            h('div', { className: `p-3 rounded-xl text-xs font-bold border ${testReport.failed === 0 ? 'bg-emerald-50 text-emerald-900 border-emerald-300' : 'bg-alerta-bg text-alerta border-alerta'}` },
              `Resultado: ${testReport.passed}/${testReport.total} pruebas aprobadas · Reloj fijo: ${testReport.fixedClock}`
            ),
            h('div', { className: 'grid grid-cols-1 gap-1.5 max-h-72 overflow-y-auto' },
              testReport.results.map(r => h('div', {
                key: r.id,
                className: `p-2 rounded-lg text-xs border flex items-start justify-between gap-2 ${r.pass ? 'bg-pergamino/30 border-pergamino-dark' : 'bg-alerta-bg border-alerta'}`
              },
                h('span', null, h('strong', { className: 'font-mono mr-1.5' }, r.id), r.name, r.error ? ` — ${r.error}` : ''),
                h('span', { className: `font-bold shrink-0 ${r.pass ? 'text-emerald-800' : 'text-alerta'}` }, r.pass ? 'PASS ✓' : 'FAIL ✕')
              ))
            )
          )
        ),

        // Simulador de fallo de guardado & Migración v1 -> v2
        h('section', { className: 'bg-white rounded-2xl p-5 shadow-refugio border border-pergamino-dark space-y-3' },
          h('h3', { className: 'text-base font-bold font-heading text-bosque' }, 'Pruebas interactivas de Persistencia y Migración v1 → v2'),
          h('div', { className: 'flex flex-wrap items-center gap-2 text-xs' },
            h('button', {
              type: 'button', onClick: () => setSimulateStorageFailure(!simulateStorageFailure),
              className: `px-3 py-1.5 rounded-lg font-bold border ${simulateStorageFailure ? 'bg-alerta text-white border-alerta' : 'bg-pergamino text-carbon border-pergamino-dark'}`
            }, simulateStorageFailure ? '⚠️ Fallo localStorage ACTIVO (desactivar)' : 'Simular fallo de localStorage'),
            h('button', { type: 'button', onClick: probarMigracionV1, className: 'px-3 py-1.5 rounded-lg bg-termas text-white font-bold' }, 'Probar migración v1 → v2'),
            h('button', { type: 'button', onClick: probarCopiaInvalida, className: 'px-3 py-1.5 rounded-lg bg-pergamino border border-pergamino-dark font-bold' }, 'Probar copia truncada')
          ),
          backupMsg && h('p', { className: 'text-xs font-semibold bg-pergamino/50 p-2.5 rounded-xl border border-pergamino-dark' }, backupMsg)
        ),

        // Propuestas y Cierres/Ajustes
        h('div', { className: 'grid grid-cols-1 lg:grid-cols-2 gap-5' },
          h('section', { className: 'bg-white rounded-2xl p-5 shadow-refugio border border-pergamino-dark' },
            h('h3', { className: 'text-base font-bold font-heading text-bosque mb-3' }, `Propuestas (${(state.propuestas || []).length})`),
            h('div', { className: 'space-y-2.5' },
              (state.propuestas || []).map(pr => h('div', { key: pr.id, className: 'p-3 rounded-xl bg-pergamino/40 border border-pergamino-dark text-xs space-y-1' },
                h('div', { className: 'flex justify-between font-bold' },
                  h('span', { className: 'font-mono text-siena' }, `${pr.id} · ${pr.registroId} (rev. ${pr.versionPartida})`),
                  h('span', { className: pr.decision === 'PENDIENTE' ? 'text-amber-800' : pr.decision === 'APROBADA' ? 'text-emerald-800' : 'text-alerta' }, pr.decision)
                ),
                h('p', { className: 'font-semibold text-bosque' }, pr.cambioSolicitado),
                h('p', { className: 'text-carbon-muted' }, `Motivo: ${pr.motivo} · Creador: ${pr.creador}${pr.decisor ? ` · Decisor: ${pr.decisor}` : ''}`),
                pr.decision === 'PENDIENTE' && h('div', { className: 'flex gap-2 pt-1' },
                  h('button', {
                    type: 'button',
                    onClick: () => dispatchCmd({
                      id: 'CMD-PROP-OK-' + Date.now(), tipo: 'DECIDIR_PROPUESTA',
                      actor: 'admin.refugio@example.com', revisionEsperada: state.revision,
                      datos: { propuestaId: pr.id, decision: 'APROBADA', motivo: 'Aprobada con ajuste vinculado' }
                    }),
                    className: 'px-2.5 py-1 rounded-lg bg-emerald-800 text-white font-bold'
                  }, 'Aprobar (crear ajuste)'),
                  h('button', {
                    type: 'button',
                    onClick: () => dispatchCmd({
                      id: 'CMD-PROP-NO-' + Date.now(), tipo: 'DECIDIR_PROPUESTA',
                      actor: 'admin.refugio@example.com', revisionEsperada: state.revision,
                      datos: { propuestaId: pr.id, decision: 'RECHAZADA', motivo: 'Rechazada en revisión' }
                    }),
                    className: 'px-2.5 py-1 rounded-lg bg-white border border-alerta/40 text-alerta font-bold'
                  }, 'Rechazar')
                )
              ))
            )
          ),
          h('section', { className: 'bg-white rounded-2xl p-5 shadow-refugio border border-pergamino-dark space-y-3' },
            h('h3', { className: 'text-base font-bold font-heading text-bosque' }, 'Cierres y Ajustes vinculados'),
            (state.cierres || []).map(ci => h('div', { key: ci.id, className: 'p-3 rounded-xl bg-pergamino/40 border border-pergamino-dark text-xs' },
              h('strong', { className: 'text-bosque block' }, `${ci.id} · Período ${ci.periodo} (${ci.estado})`),
              h('span', { className: 'text-carbon-muted' }, `${ci.observacion} · Por ${ci.cerradoPor}`)
            )),
            (state.ajustes || []).map(aj => h('div', { key: aj.id, className: 'p-3 rounded-xl bg-amber-50/70 border border-mostaza text-xs' },
              h('strong', { className: 'text-siena block' }, `${aj.id} · ${aj.estado || 'VINCULADO'} (${aj.registroId})`),
              h('span', { className: 'text-carbon' }, aj.descripcion)
            ))
          )
        ),

        // Log de Comandos y Eventos
        h('section', { className: 'bg-white rounded-2xl p-5 shadow-refugio border border-pergamino-dark' },
          h('h3', { className: 'text-base font-bold font-heading text-bosque mb-3' }, `Comandos (${(state.comandos || []).length}) y Eventos (${(state.eventos || []).length})`),
          h('div', { className: 'overflow-x-auto max-h-64' },
            h('table', { className: 'w-full text-left text-xs' },
              h('thead', null,
                h('tr', { className: 'bg-pergamino/60 text-carbon-muted uppercase border-b border-pergamino-dark' },
                  h('th', { className: 'py-2 px-2' }, 'Cmd ID'),
                  h('th', { className: 'py-2 px-2' }, 'Rev.'),
                  h('th', { className: 'py-2 px-2' }, 'Tipo'),
                  h('th', { className: 'py-2 px-2' }, 'Actor'),
                  h('th', { className: 'py-2 px-2' }, 'Estado'),
                  h('th', { className: 'py-2 px-2' }, 'Motivo / Efecto')
                )
              ),
              h('tbody', { className: 'divide-y divide-pergamino' },
                [...(state.comandos || [])].reverse().map(c => h('tr', { key: c.id },
                  h('td', { className: 'py-1.5 px-2 font-mono font-bold text-siena' }, c.id),
                  h('td', { className: 'py-1.5 px-2 font-mono' }, c.revision ?? '—'),
                  h('td', { className: 'py-1.5 px-2 font-semibold' }, c.tipo),
                  h('td', { className: 'py-1.5 px-2 font-mono text-[11px]' }, c.actor),
                  h('td', { className: `py-1.5 px-2 font-bold ${c.estado === 'APLICADO' ? 'text-emerald-800' : 'text-alerta'}` }, c.estado),
                  h('td', { className: 'py-1.5 px-2 text-carbon-muted' }, c.motivo)
                ))
              )
            )
          )
        )
      ),
    );
  }

  root.TreePodAdminAudit = { AdminExtraTabs };
})(typeof self !== 'undefined' ? self : this);