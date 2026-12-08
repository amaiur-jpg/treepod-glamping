// ============================================================================
// TreePod Glamping · Panel de Administración, Costeo, Métricas, Trazabilidad y Pruebas
// ============================================================================
(function (root) {
  'use strict';

  const h = React.createElement;
  const { useState, useMemo } = React;
  const D = root.TreePodDomain;
  const { StatusBadge, EmptyState } = root.TreePodGuestKitchen;

  function AdminView({
    state,
    fechaOperativa,
    dispatchCmd,
    onImportBackup,
    simulateStorageFailure,
    setSimulateStorageFailure,
    onExportJSON,
    onExportCSV
  }) {
    const [tab, setTab] = useState('fichas');
    const [filtroMes, setFiltroMes] = useState('');
    const [compraDraft, setCompraDraft] = useState(null); // { insumo, cantidad, precioUnitario }
    const [editInsumo, setEditInsumo] = useState(null);
    const [editPrecioExtra, setEditPrecioExtra] = useState(null);
    const [reprogDraft, setReprogDraft] = useState(null);
    const [testReport, setTestReport] = useState(null);
    const [backupMsg, setBackupMsg] = useState(null);

    const balanceInsumos = useMemo(() => D.calcularBalanceInsumos(state), [state]);
    const comprasSugeridas = useMemo(() => D.calcularComprasSugeridas(state, fechaOperativa), [state, fechaOperativa]);
    const metricas = useMemo(() => D.calcularMetricas(state, fechaOperativa, filtroMes || null), [state, fechaOperativa, filtroMes]);
    const costosExtras = useMemo(() => {
      const m = {};
      state.extras.forEach(e => { m[e.id] = D.calcularCostosExtra(e, state.insumos); });
      return m;
    }, [state.extras, state.insumos]);

    const desayunoCost = costosExtras.extra_desayuno;

    const tabs = [
      ['fichas', 'Fichas & Costos'],
      ['insumos', `Insumos (${state.insumos.length})`],
      ['compras', `Compras 3 días (${comprasSugeridas.length})`],
      ['metricas', 'Métricas 6 meses'],
      ['estadias', 'Estadías & Cobros'],
      ['auditoria', 'Trazabilidad & Pruebas']
    ];

    const ejecutarSuitePruebas = () => {
      if (root.TreePodTests) {
        setTestReport(root.TreePodTests.runAll());
      }
    };

    const probarMigracionV1 = () => {
      const v1Sample = {
        schemaVersion: 1,
        domos: state.domos,
        insumos: state.insumos,
        extras: state.extras,
        pedidos: state.pedidos.slice(0, 6)
      };
      const res = D.migrarYValidarBackup(v1Sample);
      setBackupMsg(res.ok
        ? `✅ Migración v1→v2 validada: schemaVersion=${res.state.schemaVersion}, revision=${res.state.revision}, ${res.state.pedidos.length} pedidos preservados, eventos=${res.state.eventos.length}, comandos=${res.state.comandos.length}.`
        : `❌ Error: ${res.error}`);
    };

    const probarCopiaInvalida = () => {
      const res = D.migrarYValidarBackup('{"schemaVersion": 2, "domos": [');
      setBackupMsg(!res.ok
        ? `✅ Copia truncada rechazada correctamente sin tocar el estado actual (${res.error}).`
        : '❌ Fallo: aceptó copia truncada.');
    };

    return h('div', { className: 'space-y-6' },
      // Cabecera Admin + Pestañas
      h('section', { className: 'bg-white rounded-2xl p-5 shadow-refugio border border-pergamino-dark' },
        h('div', { className: 'flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-pergamino-dark' },
          h('div', null,
            h('span', { className: 'text-[11px] font-bold uppercase tracking-wider text-siena bg-siena/10 px-2.5 py-1 rounded-full' },
              `Administración · Revisión v${state.revision} · ${state.pedidos.length} encargos`
            ),
            h('h2', { className: 'text-xl sm:text-2xl font-bold font-heading text-bosque mt-1' }, 'Gestión de Costos, Despensa y Rentabilidad')
          ),
          h('div', { className: 'flex flex-wrap gap-1.5 bg-pergamino p-1 rounded-xl border border-pergamino-dark' },
            tabs.map(([id, label]) => h('button', {
              key: id, type: 'button', onClick: () => setTab(id),
              className: `px-2.5 py-1.5 text-xs font-bold rounded-lg transition-all ${tab === id ? 'bg-bosque text-pergamino shadow-xs' : 'text-carbon-muted hover:bg-white'}`
            }, label))
          )
        ),
        // Resumen KPI
        h('div', { className: 'grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4' },
          [
            ['Ventas extras', D.formatCLP(metricas.ventasTotales), `${metricas.conciliacion.activos} encargos activos`],
            ['Costo insumos (c/merma)', D.formatCLP(metricas.costoInsumosTotal), `Insumos/Ventas: ${D.formatPct(metricas.ratioInsumosSobreVentas)}`],
            ['Merma valorizada', D.formatCLP(metricas.mermaValorizadaTotal), `Mano de obra: ${D.formatCLP(metricas.costoManoObraTotal)}`],
            ['Margen bruto global', D.formatPct(metricas.margenGlobal), `Beneficio: ${D.formatCLP(metricas.beneficioBruto)}`]
          ].map(([lbl, val, sub]) => h('div', { key: lbl, className: 'bg-pergamino/50 p-3.5 rounded-xl border border-pergamino-dark' },
            h('span', { className: 'text-[11px] font-bold text-carbon-muted block' }, lbl),
            h('span', { className: 'text-xl sm:text-2xl font-black font-heading text-bosque block mt-0.5' }, val),
            h('span', { className: 'text-[11px] text-carbon-muted' }, sub)
          ))
        )
      ),

      // ==================== TAB 1: FICHAS TÉCNICAS ====================
      tab === 'fichas' && h('div', { className: 'space-y-5' },
        desayunoCost && h('div', { className: 'bg-amber-50 border-2 border-mostaza rounded-2xl p-4' },
          h('span', { className: 'text-[11px] font-black uppercase text-siena' }, 'Caso Resuelto Verificado · Desayuno Cordillerano ($14.000 CLP)'),
          h('p', { className: 'text-xs text-carbon mt-1 leading-relaxed' },
            `Sin merma: insumos ${D.formatCLP(desayunoCost.costoInsumosBase)} + 15 min trabajo ${D.formatCLP(desayunoCost.costoManoObra)} = `,
            h('strong', null, `${D.formatCLP(desayunoCost.costoTotalBase)} (Margen ${D.formatPct(desayunoCost.margenBase)})`),
            ` · Con merma (5% frescos): insumos ${D.formatCLP(desayunoCost.costoInsumosConMerma)} + trabajo = `,
            h('strong', null, `${D.formatCLP(desayunoCost.costoTotalConMerma)} (Margen ${D.formatPct(desayunoCost.margenConMerma)})`),
            '.'
          )
        ),
        state.extras.map(extra => {
          const c = costosExtras[extra.id];
          return h('article', { key: extra.id, className: 'bg-white rounded-2xl p-5 shadow-refugio border border-pergamino-dark' },
            h('div', { className: 'flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-pergamino-dark' },
              h('div', null,
                h('div', { className: 'flex flex-wrap items-center gap-2' },
                  h('h3', { className: 'text-lg font-bold font-heading text-bosque' }, extra.nombre),
                  c.bajoMargen
                    ? h('span', { className: 'text-xs font-extrabold bg-alerta text-white px-2.5 py-0.5 rounded-full' }, 'ALERTA: Margen < 30%')
                    : h('span', { className: 'text-xs font-bold bg-emerald-100 text-emerald-900 px-2.5 py-0.5 rounded-full' }, 'Margen saludable')
                ),
                h('p', { className: 'text-xs text-carbon-muted mt-0.5' },
                  `Trabajo: ${extra.minutosTrabajo} min (${D.formatCLP(c.costoManoObra)} a $6.000/h) · Cupo: ${extra.cupoMaximoDiario ?? 'Sin cupo'}`
                )
              ),
              h('div', { className: 'flex items-center gap-4' },
                h('div', { className: 'text-right' },
                  h('span', { className: 'text-[11px] text-carbon-muted block' }, 'Precio vigente'),
                  h('strong', { className: 'text-xl font-heading text-bosque' }, D.formatCLP(extra.precioCLP)),
                  h('button', {
                    type: 'button',
                    onClick: () => setEditPrecioExtra({ extra, precio: extra.precioCLP }),
                    className: 'block ml-auto text-[11px] font-bold text-siena hover:underline'
                  }, 'Editar precio')
                ),
                h('div', { className: 'text-right pl-4 border-l border-pergamino-dark' },
                  h('span', { className: 'text-[11px] text-carbon-muted block' }, 'Margen c/merma'),
                  h('strong', { className: `text-xl font-heading ${c.bajoMargen ? 'text-alerta' : 'text-emerald-800'}` }, D.formatPct(c.margenConMerma)),
                  h('span', { className: 'text-[11px] text-carbon-muted block' }, `Sin merma: ${D.formatPct(c.margenBase)}`)
                )
              )
            ),
            h('div', { className: 'mt-3 overflow-x-auto' },
              h('table', { className: 'w-full text-left text-xs' },
                h('thead', null,
                  h('tr', { className: 'bg-pergamino/60 text-carbon-muted uppercase border-b border-pergamino-dark' },
                    h('th', { className: 'py-2 px-2.5' }, 'Insumo'),
                    h('th', { className: 'py-2 px-2.5' }, 'Merma'),
                    h('th', { className: 'py-2 px-2.5 text-right' }, 'Cant.'),
                    h('th', { className: 'py-2 px-2.5 text-right' }, 'Costo unit.'),
                    h('th', { className: 'py-2 px-2.5 text-right' }, 'Base'),
                    h('th', { className: 'py-2 px-2.5 text-right' }, 'Con merma')
                  )
                ),
                h('tbody', { className: 'divide-y divide-pergamino' },
                  c.detalle.map(d => h('tr', { key: d.insumoId },
                    h('td', { className: 'py-2 px-2.5 font-semibold' }, d.nombre),
                    h('td', { className: 'py-2 px-2.5 capitalize' }, `${d.categoriaMerma} (${Math.round(d.mermaPct * 100)}%)`),
                    h('td', { className: 'py-2 px-2.5 text-right font-mono' }, `${d.cantidad} ${d.unidad}`),
                    h('td', { className: 'py-2 px-2.5 text-right font-mono' }, D.formatCLP(d.costoUnitario)),
                    h('td', { className: 'py-2 px-2.5 text-right font-mono' }, D.formatCLP(d.costoBase)),
                    h('td', { className: 'py-2 px-2.5 text-right font-mono font-bold text-bosque' }, D.formatCLP(d.costoConMerma))
                  )),
                  h('tr', { className: 'bg-amber-50/60 font-semibold' },
                    h('td', { colSpan: 4, className: 'py-2 px-2.5 text-siena' }, `Mano de obra (${extra.minutosTrabajo} min × $100/min)`),
                    h('td', { className: 'py-2 px-2.5 text-right font-mono' }, D.formatCLP(c.costoManoObra)),
                    h('td', { className: 'py-2 px-2.5 text-right font-mono text-siena font-bold' }, D.formatCLP(c.costoManoObra))
                  ),
                  h('tr', { className: 'bg-pergamino font-bold text-bosque' },
                    h('td', { colSpan: 4, className: 'py-2 px-2.5' }, 'TOTAL COSTO DEL EXTRA'),
                    h('td', { className: 'py-2 px-2.5 text-right font-mono' }, `Base: ${D.formatCLP(c.costoTotalBase)}`),
                    h('td', { className: 'py-2 px-2.5 text-right font-mono text-siena font-black' }, `Real: ${D.formatCLP(c.costoTotalConMerma)}`)
                  )
                )
              )
            )
          );
        })
      ),

      // ==================== TAB 2: INSUMOS (24) ====================
      tab === 'insumos' && h('section', { className: 'bg-white rounded-2xl p-5 shadow-refugio border border-pergamino-dark' },
        h('div', { className: 'flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4' },
          h('div', null,
            h('h3', { className: 'text-lg font-bold font-heading text-bosque' }, 'Despensa e Insumos (24 registros)'),
            h('p', { className: 'text-xs text-carbon-muted' }, 'Reservado se calcula en vivo desde encargos confirmados. Cambiar un costo recalcula todas las fichas.')
          )
        ),
        h('div', { className: 'overflow-x-auto' },
          h('table', { className: 'w-full text-left text-xs' },
            h('thead', null,
              h('tr', { className: 'bg-pergamino/60 text-carbon-muted uppercase border-b border-pergamino-dark' },
                h('th', { className: 'py-2.5 px-2.5' }, 'Insumo'),
                h('th', { className: 'py-2.5 px-2.5' }, 'Merma'),
                h('th', { className: 'py-2.5 px-2.5 text-right' }, 'Costo unit.'),
                h('th', { className: 'py-2.5 px-2.5 text-right' }, 'Físico'),
                h('th', { className: 'py-2.5 px-2.5 text-right' }, 'Reservado'),
                h('th', { className: 'py-2.5 px-2.5 text-right' }, 'Disponible'),
                h('th', { className: 'py-2.5 px-2.5 text-right' }, 'Mínimo'),
                h('th', { className: 'py-2.5 px-2.5 text-center' }, 'Editar')
              )
            ),
            h('tbody', { className: 'divide-y divide-pergamino' },
              balanceInsumos.map(ins => h('tr', { key: ins.id, className: ins.bajoMinimo ? 'bg-alerta-bg/50' : '' },
                h('td', { className: 'py-2.5 px-2.5' },
                  h('strong', { className: 'text-bosque block' }, ins.nombre),
                  h('span', { className: 'text-[10px] text-carbon-muted' }, ins.proveedor)
                ),
                h('td', { className: 'py-2.5 px-2.5 capitalize' }, `${ins.categoriaMerma} (${Math.round((D.MERMA_BY_CAT[ins.categoriaMerma] || 0) * 100)}%)`),
                h('td', { className: 'py-2.5 px-2.5 text-right font-mono font-bold' }, `${D.formatCLP(ins.costoUnitario)}/${ins.unidad}`),
                h('td', { className: 'py-2.5 px-2.5 text-right font-mono' }, `${ins.stockFisico} ${ins.unidad}`),
                h('td', { className: 'py-2.5 px-2.5 text-right font-mono text-siena font-bold' }, `${ins.stockReservado} ${ins.unidad}`),
                h('td', { className: `py-2.5 px-2.5 text-right font-mono font-black ${ins.bajoMinimo ? 'text-alerta' : 'text-emerald-800'}` }, `${ins.stockDisponible} ${ins.unidad}`),
                h('td', { className: 'py-2.5 px-2.5 text-right font-mono text-carbon-muted' }, `${ins.stockMinimo} ${ins.unidad}`),
                h('td', { className: 'py-2.5 px-2.5 text-center' },
                  h('button', {
                    type: 'button',
                    onClick: () => setEditInsumo({ ins, costo: ins.costoUnitario, stock: ins.stockFisico, minimo: ins.stockMinimo }),
                    className: 'px-2 py-1 rounded-lg bg-pergamino border border-pergamino-dark font-bold'
                  }, 'Editar')
                )
              ))
            )
          )
        )
      ),

      // ==================== TAB 3: COMPRAS SUGERIDAS 3 DÍAS ====================
      tab === 'compras' && h('section', { className: 'bg-white rounded-2xl p-5 shadow-refugio border border-pergamino-dark' },
        h('div', { className: 'flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-pergamino-dark' },
          h('div', null,
            h('h3', { className: 'text-lg font-bold font-heading text-bosque' }, 'Compras Sugeridas · Próximos 3 días'),
            h('p', { className: 'text-xs text-carbon-muted' }, `Fórmula: (Confirmados ${fechaOperativa} a ${D.addDaysISO(fechaOperativa, 3)} + Stock mínimo) − Disponible. Registrar una compra suma stock y actualiza el costo unitario.`)
          ),
          h('div', { className: 'text-right' },
            h('span', { className: 'text-[11px] text-carbon-muted block' }, 'Estimado de compra'),
            h('strong', { className: 'text-xl font-heading text-siena' },
              D.formatCLP(comprasSugeridas.reduce((s, c) => s + c.costoEstimado, 0))
            )
          )
        ),
        comprasSugeridas.length === 0
          ? h(EmptyState, { title: 'Despensa cubierta para los próximos 3 días', subtitle: 'Todos los insumos superan el mínimo y los encargos confirmados.' })
          : h('div', { className: 'mt-4 overflow-x-auto' },
              h('table', { className: 'w-full text-left text-xs' },
                h('thead', null,
                  h('tr', { className: 'bg-pergamino/60 text-carbon-muted uppercase border-b border-pergamino-dark' },
                    h('th', { className: 'py-2.5 px-2.5' }, 'Insumo'),
                    h('th', { className: 'py-2.5 px-2.5 text-right' }, 'Req. 3 días'),
                    h('th', { className: 'py-2.5 px-2.5 text-right' }, 'Mínimo'),
                    h('th', { className: 'py-2.5 px-2.5 text-right' }, 'Disponible'),
                    h('th', { className: 'py-2.5 px-2.5 text-right text-siena' }, 'Comprar'),
                    h('th', { className: 'py-2.5 px-2.5 text-right' }, 'Estimado'),
                    h('th', { className: 'py-2.5 px-2.5 text-center' }, 'Recepción')
                  )
                ),
                h('tbody', { className: 'divide-y divide-pergamino' },
                  comprasSugeridas.map(item => h('tr', { key: item.id },
                    h('td', { className: 'py-2.5 px-2.5 font-bold text-bosque' }, item.nombre),
                    h('td', { className: 'py-2.5 px-2.5 text-right font-mono' }, `${item.requerido3Dias} ${item.unidad}`),
                    h('td', { className: 'py-2.5 px-2.5 text-right font-mono' }, `${item.stockMinimo} ${item.unidad}`),
                    h('td', { className: 'py-2.5 px-2.5 text-right font-mono' }, `${item.stockDisponible} ${item.unidad}`),
                    h('td', { className: 'py-2.5 px-2.5 text-right font-mono font-black text-siena' }, `+${item.cantidadSugerida} ${item.unidad}`),
                    h('td', { className: 'py-2.5 px-2.5 text-right font-mono font-bold' }, D.formatCLP(item.costoEstimado)),
                    h('td', { className: 'py-2.5 px-2.5 text-center' },
                      h('button', {
                        type: 'button',
                        onClick: () => setCompraDraft({ insumo: item, cantidad: item.cantidadSugerida, precioUnitario: item.costoUnitario }),
                        className: 'px-2.5 py-1 rounded-lg bg-bosque text-pergamino font-bold'
                      }, 'Registrar compra')
                    )
                  ))
                )
              )
            )
      ),

      // ==================== TAB 4: MÉTRICAS 6 MESES & CONCILIACIÓN ====================
      tab === 'metricas' && h('div', { className: 'space-y-5' },
        // Filtro por mes y botones de exportación
        h('div', { className: 'bg-white rounded-2xl p-4 shadow-refugio border border-pergamino-dark flex flex-wrap items-center justify-between gap-3' },
          h('div', { className: 'flex items-center gap-2 text-xs' },
            h('label', { htmlFor: 'filtro-mes', className: 'font-bold text-carbon-muted' }, 'Filtrar por mes:'),
            h('select', {
              id: 'filtro-mes', value: filtroMes, onChange: (e) => setFiltroMes(e.target.value),
              className: 'font-bold text-bosque bg-pergamino/50 border border-pergamino-dark rounded-lg px-2.5 py-1'
            },
              h('option', { value: '' }, 'Todos los meses (6 meses)'),
              metricas.serie6Meses.map(m => h('option', { key: m.ym, value: m.ym }, `${m.ym} (${m.pedidos} encargos)`))
            )
          ),
          h('div', { className: 'flex items-center gap-2 text-xs' },
            h('button', { type: 'button', onClick: onExportCSV, className: 'px-3 py-1.5 rounded-lg bg-pergamino border border-pergamino-dark font-bold' }, 'Exportar CSV'),
            h('button', { type: 'button', onClick: onExportJSON, className: 'px-3 py-1.5 rounded-lg bg-bosque text-pergamino font-bold' }, 'Exportar JSON')
          )
        ),

        // Gráfico de 6 meses Ventas vs Costo (SVG limpio)
        h('section', { className: 'bg-white rounded-2xl p-5 shadow-refugio border border-pergamino-dark' },
          h('h3', { className: 'text-lg font-bold font-heading text-bosque' }, 'Evolución 6 Meses: Ventas vs. Costo Real'),
          h('p', { className: 'text-xs text-carbon-muted mb-4' }, 'Comparativa mensual conciliada directamente con los 60 encargos.'),
          (() => {
            const maxVal = Math.max(...metricas.serie6Meses.map(m => Math.max(m.ventas, m.costo)), 1);
            return h('div', { className: 'grid grid-cols-6 gap-2 sm:gap-4 items-end h-52 pt-6 pb-2 border-b border-pergamino-dark' },
              metricas.serie6Meses.map(m => {
                const hV = Math.round((m.ventas / maxVal) * 145);
                const hC = Math.round((m.costo / maxVal) * 145);
                return h('div', { key: m.ym, className: 'flex flex-col items-center gap-1' },
                  h('span', { className: 'text-[10px] font-mono font-bold text-bosque' }, m.ventas > 0 ? D.formatCLP(m.ventas) : 'Sin datos'),
                  h('div', { className: 'flex items-end gap-1 h-36' },
                    h('div', { style: { height: `${Math.max(4, hV)}px` }, className: 'w-4 sm:w-6 bg-bosque rounded-t', title: `Ventas ${m.ym}: ${D.formatCLP(m.ventas)}` }),
                    h('div', { style: { height: `${Math.max(4, hC)}px` }, className: 'w-4 sm:w-6 bg-siena rounded-t', title: `Costo ${m.ym}: ${D.formatCLP(m.costo)}` })
                  ),
                  h('span', { className: 'text-[11px] font-bold text-carbon-muted uppercase' }, m.label)
                );
              })
            );
          })(),
          h('div', { className: 'mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-carbon-muted' },
            h('div', { className: 'flex items-center gap-4' },
              h('span', { className: 'flex items-center gap-1.5 font-bold text-bosque' }, h('span', { className: 'w-3 h-3 rounded bg-bosque inline-block' }), 'Ventas'),
              h('span', { className: 'flex items-center gap-1.5 font-bold text-siena' }, h('span', { className: 'w-3 h-3 rounded bg-siena inline-block' }), 'Costo total')
            ),
            h('span', null, `Promedio extras/estadía: `, h('strong', { className: 'text-bosque' }, metricas.promedioExtrasPorEstadia !== null ? metricas.promedioExtrasPorEstadia : 'Sin datos'))
          )
        ),

        // Ventas/Costo/Margen por extra + Top 5 Insumos
        h('div', { className: 'grid grid-cols-1 lg:grid-cols-2 gap-5' },
          h('section', { className: 'bg-white rounded-2xl p-5 shadow-refugio border border-pergamino-dark' },
            h('h3', { className: 'text-base font-bold font-heading text-bosque mb-3' }, 'Rentabilidad por Extra'),
            h('div', { className: 'space-y-3' },
              metricas.porExtra.map(row => h('div', { key: row.extra.id, className: 'p-3 rounded-xl bg-pergamino/40 border border-pergamino-dark text-xs' },
                h('div', { className: 'flex justify-between gap-2 font-bold text-bosque' },
                  h('span', null, `${row.extra.nombre} (${row.cantidadPedidos})`),
                  h('span', { className: row.margen !== null && row.margen < 0.3 ? 'text-alerta' : 'text-emerald-800' }, D.formatPct(row.margen))
                ),
                h('div', { className: 'flex justify-between text-[11px] text-carbon-muted mt-1' },
                  h('span', null, `Ventas: ${D.formatCLP(row.ventas)}`),
                  h('span', null, `Costo: ${D.formatCLP(row.costo)} · Merma: ${D.formatCLP(row.merma)}`)
                )
              ))
            )
          ),
          h('section', { className: 'bg-white rounded-2xl p-5 shadow-refugio border border-pergamino-dark space-y-4' },
            h('div', null,
              h('h3', { className: 'text-base font-bold font-heading text-bosque mb-2' }, 'Top 5 Insumos que más pesan en el costo'),
              metricas.top5Insumos.length === 0
                ? h(EmptyState, { title: 'Sin datos de consumo para este filtro' })
                : h('div', { className: 'space-y-2' },
                    metricas.top5Insumos.map((ins, i) => h('div', { key: ins.insumoId, className: 'flex justify-between text-xs p-2 rounded-lg bg-pergamino/40 border border-pergamino-dark' },
                      h('span', { className: 'font-bold text-carbon' }, `${i + 1}. ${ins.nombre} (${ins.cantidad} ${ins.unidad})`),
                      h('strong', { className: 'font-mono text-siena' }, D.formatCLP(ins.gastoCLP))
                    ))
                  )
            ),
            h('div', { className: 'pt-3 border-t border-pergamino-dark' },
              h('h4', { className: 'text-xs font-bold uppercase text-carbon-muted mb-2' }, 'Encargos por estado'),
              h('div', { className: 'flex flex-wrap gap-2' },
                Object.entries(metricas.porEstado).map(([est, cnt]) => h('span', { key: est, className: 'text-xs font-bold px-2.5 py-1 rounded-lg bg-pergamino border border-pergamino-dark' }, `${est}: ${cnt}`))
              )
            ),
            h('div', { className: `p-3 rounded-xl border text-xs ${metricas.conciliacion.coincide ? 'bg-emerald-50 border-emerald-200 text-emerald-900' : 'bg-alerta-bg border-alerta text-alerta'}` },
              h('strong', null, metricas.conciliacion.coincide ? '✅ Conciliación verificada: ' : '⚠️ Diferencia detectada: '),
              `totales de panel y tabla por extra coinciden al 100% sobre ${metricas.conciliacion.pedidosAnalizados} encargos (dif. ventas ${D.formatCLP(metricas.conciliacion.diferenciaVentas)}, dif. costo ${D.formatCLP(metricas.conciliacion.diferenciaCostos)}).`
            )
          )
        )
      ),

      (tab === 'estadias' || tab === 'auditoria') && root.TreePodAdminAudit && h(root.TreePodAdminAudit.AdminExtraTabs, { tab, state, dispatchCmd, setReprogDraft, ejecutarSuitePruebas, testReport, simulateStorageFailure, setSimulateStorageFailure, probarMigracionV1, probarCopiaInvalida, backupMsg }),

      // ==================== MODALES ADMIN ====================
      compraDraft && h('div', { className: 'fixed inset-0 z-50 flex items-center justify-center p-3 bg-carbon/60' },
        h('div', { className: 'bg-white rounded-2xl max-w-sm w-full p-5 shadow-refugio-lg border border-pergamino-dark space-y-3' },
          h('h3', { className: 'text-base font-bold font-heading text-bosque' }, `Registrar compra · ${compraDraft.insumo.nombre}`),
          h('p', { className: 'text-xs text-carbon-muted' }, 'Suma al stock físico y actualiza el costo unitario vigente con el precio pagado.'),
          h('div', null,
            h('label', { className: 'text-xs font-bold block mb-1' }, `Cantidad (${compraDraft.insumo.unidad})`),
            h('input', {
              type: 'number', step: 'any', value: compraDraft.cantidad,
              onChange: (e) => setCompraDraft({ ...compraDraft, cantidad: e.target.value }),
              className: 'w-full p-2 rounded-xl border border-pergamino-dark font-mono text-sm'
            })
          ),
          h('div', null,
            h('label', { className: 'text-xs font-bold block mb-1' }, `Último precio pagado (CLP / ${compraDraft.insumo.unidad})`),
            h('input', {
              type: 'number', step: 'any', value: compraDraft.precioUnitario,
              onChange: (e) => setCompraDraft({ ...compraDraft, precioUnitario: e.target.value }),
              className: 'w-full p-2 rounded-xl border border-pergamino-dark font-mono text-sm'
            })
          ),
          h('div', { className: 'flex gap-2 pt-1' },
            h('button', { type: 'button', onClick: () => setCompraDraft(null), className: 'flex-1 py-2 text-xs font-bold rounded-xl bg-pergamino border border-pergamino-dark' }, 'Cancelar'),
            h('button', {
              type: 'button',
              onClick: () => {
                const res = dispatchCmd({
                  id: 'CMD-COMPRA-' + Date.now(), tipo: 'REGISTRAR_COMPRA',
                  actor: 'admin.refugio@example.com', revisionEsperada: state.revision,
                  datos: { insumoId: compraDraft.insumo.id, cantidad: Number(compraDraft.cantidad), precioUnitario: Number(compraDraft.precioUnitario) }
                });
                if (res.ok) setCompraDraft(null);
              },
              className: 'flex-1 py-2 text-xs font-bold rounded-xl bg-bosque text-pergamino'
            }, 'Guardar compra')
          )
        )
      ),

      editInsumo && h('div', { className: 'fixed inset-0 z-50 flex items-center justify-center p-3 bg-carbon/60' },
        h('div', { className: 'bg-white rounded-2xl max-w-sm w-full p-5 shadow-refugio-lg border border-pergamino-dark space-y-3' },
          h('h3', { className: 'text-base font-bold font-heading text-bosque' }, `Editar ${editInsumo.ins.nombre}`),
          h('div', null,
            h('label', { className: 'text-xs font-bold block mb-1' }, `Costo unitario (CLP / ${editInsumo.ins.unidad})`),
            h('input', { type: 'number', step: 'any', value: editInsumo.costo, onChange: (e) => setEditInsumo({ ...editInsumo, costo: e.target.value }), className: 'w-full p-2 rounded-xl border border-pergamino-dark font-mono text-sm' })
          ),
          h('div', null,
            h('label', { className: 'text-xs font-bold block mb-1' }, `Stock físico (${editInsumo.ins.unidad})`),
            h('input', { type: 'number', step: 'any', value: editInsumo.stock, onChange: (e) => setEditInsumo({ ...editInsumo, stock: e.target.value }), className: 'w-full p-2 rounded-xl border border-pergamino-dark font-mono text-sm' })
          ),
          h('div', null,
            h('label', { className: 'text-xs font-bold block mb-1' }, `Stock mínimo (${editInsumo.ins.unidad})`),
            h('input', { type: 'number', step: 'any', value: editInsumo.minimo, onChange: (e) => setEditInsumo({ ...editInsumo, minimo: e.target.value }), className: 'w-full p-2 rounded-xl border border-pergamino-dark font-mono text-sm' })
          ),
          h('div', { className: 'flex gap-2 pt-1' },
            h('button', { type: 'button', onClick: () => setEditInsumo(null), className: 'flex-1 py-2 text-xs font-bold rounded-xl bg-pergamino border border-pergamino-dark' }, 'Cancelar'),
            h('button', {
              type: 'button',
              onClick: () => {
                const res = dispatchCmd({
                  id: 'CMD-INS-' + Date.now(), tipo: 'ACTUALIZAR_INSUMO',
                  actor: 'admin.refugio@example.com', revisionEsperada: state.revision,
                  datos: { insumoId: editInsumo.ins.id, costoUnitario: Number(editInsumo.costo), stockFisico: Number(editInsumo.stock), stockMinimo: Number(editInsumo.minimo) }
                });
                if (res.ok) setEditInsumo(null);
              },
              className: 'flex-1 py-2 text-xs font-bold rounded-xl bg-bosque text-pergamino'
            }, 'Guardar')
          )
        )
      ),

      editPrecioExtra && h('div', { className: 'fixed inset-0 z-50 flex items-center justify-center p-3 bg-carbon/60' },
        h('div', { className: 'bg-white rounded-2xl max-w-sm w-full p-5 shadow-refugio-lg border border-pergamino-dark space-y-3' },
          h('h3', { className: 'text-base font-bold font-heading text-bosque' }, `Precio de ${editPrecioExtra.extra.nombre}`),
          h('p', { className: 'text-xs text-carbon-muted' }, 'Los encargos ya confirmados conservan su precio histórico congelado.'),
          h('input', { type: 'number', value: editPrecioExtra.precio, onChange: (e) => setEditPrecioExtra({ ...editPrecioExtra, precio: e.target.value }), className: 'w-full p-2 rounded-xl border border-pergamino-dark font-mono text-sm' }),
          h('div', { className: 'flex gap-2' },
            h('button', { type: 'button', onClick: () => setEditPrecioExtra(null), className: 'flex-1 py-2 text-xs font-bold rounded-xl bg-pergamino border border-pergamino-dark' }, 'Cancelar'),
            h('button', {
              type: 'button',
              onClick: () => {
                const res = dispatchCmd({
                  id: 'CMD-PRECIO-' + Date.now(), tipo: 'ACTUALIZAR_PRECIO_EXTRA',
                  actor: 'admin.refugio@example.com', revisionEsperada: state.revision,
                  datos: { extraId: editPrecioExtra.extra.id, precioCLP: Number(editPrecioExtra.precio) }
                });
                if (res.ok) setEditPrecioExtra(null);
              },
              className: 'flex-1 py-2 text-xs font-bold rounded-xl bg-bosque text-pergamino'
            }, 'Actualizar')
          )
        )
      ),

      reprogDraft && h('div', { className: 'fixed inset-0 z-50 flex items-center justify-center p-3 bg-carbon/60' },
        h('div', { className: 'bg-white rounded-2xl max-w-sm w-full p-5 shadow-refugio-lg border border-pergamino-dark space-y-3' },
          h('h3', { className: 'text-base font-bold font-heading text-bosque' }, `Reprogramar ${reprogDraft.domo.nombre}`),
          h('div', null,
            h('label', { className: 'text-xs font-bold block mb-1' }, 'Nueva llegada'),
            h('input', { type: 'date', value: reprogDraft.checkIn, onChange: (e) => setReprogDraft({ ...reprogDraft, checkIn: e.target.value }), className: 'w-full p-2 rounded-xl border border-pergamino-dark text-sm' })
          ),
          h('div', null,
            h('label', { className: 'text-xs font-bold block mb-1' }, 'Nueva salida'),
            h('input', { type: 'date', value: reprogDraft.checkOut, onChange: (e) => setReprogDraft({ ...reprogDraft, checkOut: e.target.value }), className: 'w-full p-2 rounded-xl border border-pergamino-dark text-sm' })
          ),
          h('div', { className: 'flex gap-2' },
            h('button', { type: 'button', onClick: () => setReprogDraft(null), className: 'flex-1 py-2 text-xs font-bold rounded-xl bg-pergamino border border-pergamino-dark' }, 'Cancelar'),
            h('button', {
              type: 'button',
              onClick: () => {
                const res = dispatchCmd({
                  id: 'CMD-REPROG-' + Date.now(), tipo: 'REPROGRAMAR_ESTADIA',
                  actor: 'admin.refugio@example.com', revisionEsperada: state.revision,
                  datos: { domoId: reprogDraft.domo.id, checkIn: reprogDraft.checkIn, checkOut: reprogDraft.checkOut }
                });
                if (res.ok) setReprogDraft(null);
              },
              className: 'flex-1 py-2 text-xs font-bold rounded-xl bg-bosque text-pergamino'
            }, 'Reprogramar')
          )
        )
      )
    );
  }

  root.TreePodAdmin = { AdminView };
})(typeof self !== 'undefined' ? self : this);