// ============================================================================
// TreePod Glamping · Vistas Huésped, Cocina & Componentes Compartidos
// React 18 sin transpilación (compatible con file:// y GitHub Pages)
// ============================================================================
(function (root) {
  'use strict';

  const h = React.createElement;
  const { useState } = React;
  const D = root.TreePodDomain;

  const STATUS_META = {
    solicitado: { label: 'Solicitado', cls: 'bg-amber-100 text-amber-900 border-amber-300' },
    confirmado: { label: 'Confirmado', cls: 'bg-sky-100 text-sky-900 border-sky-300' },
    en_preparacion: { label: 'En preparación', cls: 'bg-purple-100 text-purple-900 border-purple-300' },
    entregado: { label: 'Entregado', cls: 'bg-emerald-100 text-emerald-900 border-emerald-300' },
    cancelado: { label: 'Cancelado', cls: 'bg-rose-100 text-rose-900 border-rose-300' }
  };

  function StatusBadge({ estado }) {
    const m = STATUS_META[estado] || { label: estado, cls: 'bg-gray-100 text-gray-800 border-gray-300' };
    return h('span', { className: `inline-block text-xs font-bold px-2.5 py-0.5 rounded-full border ${m.cls}` }, m.label);
  }

  function EmptyState({ title, subtitle }) {
    return h('div', { className: 'text-center py-8 px-4 bg-pergamino/40 rounded-xl border border-dashed border-pergamino-dark' },
      h('p', { className: 'text-sm font-bold text-bosque' }, title),
      subtitle ? h('p', { className: 'text-xs text-carbon-muted mt-1' }, subtitle) : null
    );
  }

  // --- Modal para crear nuevo encargo (conserva borrador si localStorage falla) ---
  function ModalNuevoPedido({ extra, estadia, state, fechaOperativa, dispatchCmd, onClose }) {
    const defaultDate = estadia.checkIn <= fechaOperativa && fechaOperativa <= estadia.checkOut
      ? D.addDaysISO(fechaOperativa, 1) <= estadia.checkOut ? D.addDaysISO(fechaOperativa, 1) : fechaOperativa
      : estadia.checkIn;
    const defaultHora = extra.id === 'extra_desayuno' ? '09:00'
      : extra.id === 'extra_parrilla' ? '19:30'
      : extra.id === 'extra_tinaja' ? '20:00' : '15:00';

    const [fecha, setFecha] = useState(defaultDate);
    const [hora, setHora] = useState(defaultHora);
    const [cantidadPax, setCantidadPax] = useState(extra.unidadPrecio === 'por_persona' ? estadia.pax : 1);
    const [notas, setNotas] = useState('');
    const [errorMsg, setErrorMsg] = useState(null);
    const [pendingCmdId, setPendingCmdId] = useState(() => 'CMD-' + Date.now() + '-' + Math.floor(Math.random() * 900));

    const cupo = D.calcularCupoFecha(state, extra.id, fecha);
    const mult = D.factorMultiplicador(extra, cantidadPax);
    const totalCLP = D.roundMoney(extra.precioCLP * mult);

    const handleSubmit = (e) => {
      e.preventDefault();
      setErrorMsg(null);
      const res = dispatchCmd({
        id: pendingCmdId,
        tipo: 'CREAR_ENCARGO',
        actor: estadia.email,
        revisionEsperada: state.revision,
        datos: {
          domoId: estadia.domoId || estadia.id,
          estadiaId: estadia.domoId ? estadia.id : null,
          extraId: extra.id,
          cantidadPax: Number(cantidadPax),
          fechaServicio: fecha,
          horaServicio: hora,
          notas
        }
      });

      if (res.ok) {
        onClose();
      } else {
        // Conserva borrador y mismo pendingCmdId si falló persistencia para reintentar sin duplicar
        setErrorMsg(res.error);
        if (res.code !== 'PERSISTENCE_FAILED') {
          setPendingCmdId('CMD-' + Date.now() + '-' + Math.floor(Math.random() * 900));
        }
      }
    };

    return h('div', { className: 'fixed inset-0 z-50 flex items-center justify-center p-3 bg-carbon/60', role: 'dialog', 'aria-modal': 'true' },
      h('div', { className: 'bg-white rounded-2xl max-w-lg w-full p-5 shadow-refugio-lg border border-pergamino-dark max-h-[92vh] overflow-y-auto' },
        h('div', { className: 'flex items-start justify-between gap-2 pb-3 border-b border-pergamino-dark' },
          h('div', null,
            h('span', { className: 'text-xs font-bold uppercase text-siena' }, `Pedido para ${estadia.domoNombre || estadia.nombre} · ${estadia.id}`),
            h('h3', { className: 'text-lg font-bold font-heading text-bosque' }, extra.nombre),
            h('p', { className: 'text-xs text-carbon-muted' }, `Estadía válida: ${estadia.checkIn} al ${estadia.checkOut}`)
          ),
          h('button', { type: 'button', onClick: onClose, className: 'px-2 py-1 text-sm font-bold text-carbon-muted hover:text-carbon rounded-lg', 'aria-label': 'Cerrar' }, '✕')
        ),
        h('form', { onSubmit: handleSubmit, className: 'mt-4 space-y-3' },
          extra.cupoMaximoDiario !== null && h('div', {
            className: `p-2.5 rounded-xl text-xs flex items-center justify-between border ${cupo.sinCupo ? 'bg-alerta-bg text-alerta border-alerta/30 font-bold' : 'bg-emerald-50 text-emerald-900 border-emerald-200'}`
          },
            h('span', null, `Cupo para ${fecha}:`),
            h('strong', null, cupo.sinCupo ? 'Sin cupo' : `${cupo.disponibles} de ${cupo.maximo} disponibles`)
          ),
          h('div', { className: 'grid grid-cols-1 sm:grid-cols-2 gap-3' },
            h('div', null,
              h('label', { className: 'text-xs font-bold text-carbon-muted block mb-1' }, 'Fecha del servicio'),
              h('input', {
                type: 'date', required: true, value: fecha,
                onChange: (e) => setFecha(e.target.value),
                className: 'w-full text-sm font-semibold p-2 rounded-xl border border-pergamino-dark bg-pergamino/30'
              })
            ),
            h('div', null,
              h('label', { className: 'text-xs font-bold text-carbon-muted block mb-1' }, `Hora (${extra.horarioServicio})`),
              h('input', {
                type: 'time', required: true, value: hora,
                onChange: (e) => setHora(e.target.value),
                className: 'w-full text-sm font-semibold p-2 rounded-xl border border-pergamino-dark bg-pergamino/30'
              })
            )
          ),
          extra.unidadPrecio === 'por_persona'
            ? h('div', null,
                h('label', { className: 'text-xs font-bold text-carbon-muted block mb-1' }, 'Cantidad de personas'),
                h('div', { className: 'grid grid-cols-4 gap-2' },
                  [1, 2, 3, 4].map(n => h('button', {
                    type: 'button', key: n, onClick: () => setCantidadPax(n),
                    className: `py-2 text-xs font-bold rounded-xl border ${cantidadPax === n ? 'bg-bosque text-pergamino border-bosque' : 'bg-pergamino/40 text-carbon border-pergamino-dark'}`
                  }, `${n} pers.`))
                )
              )
            : h('p', { className: 'text-xs text-carbon-muted bg-pergamino/40 p-2.5 rounded-xl border border-pergamino-dark' },
                `Precio fijo por servicio / unidad: ${D.formatCLP(extra.precioCLP)}.`
              ),
          h('div', null,
            h('label', { className: 'text-xs font-bold text-carbon-muted block mb-1' }, 'Notas para cocina o anfitriones'),
            h('textarea', {
              rows: 2, value: notas, onChange: (e) => setNotas(e.target.value),
              placeholder: 'Alergias, punto de la carne o horario exacto...',
              className: 'w-full text-xs p-2.5 rounded-xl border border-pergamino-dark bg-pergamino/30'
            })
          ),
          h('p', { className: 'text-[11px] text-carbon-muted' }, `Regla: ${extra.reglaAnticipacion} Se cobra en el check-out.`),
          errorMsg && h('div', { className: 'p-3 rounded-xl bg-alerta-bg border border-alerta/40 text-xs text-alerta font-semibold' },
            `⚠️ ${errorMsg}`
          ),
          h('div', { className: 'p-3 rounded-xl bg-pergamino/70 border border-pergamino-dark flex items-center justify-between' },
            h('div', null,
              h('span', { className: 'text-xs text-carbon-muted block' }, 'Total a cargar al check-out'),
              h('span', { className: 'text-xs font-semibold' }, extra.unidadPrecio === 'por_persona' ? `${cantidadPax} × ${D.formatCLP(extra.precioCLP)}` : '1 servicio')
            ),
            h('span', { className: 'text-2xl font-black font-heading text-bosque' }, D.formatCLP(totalCLP))
          ),
          h('div', { className: 'flex gap-2 pt-1' },
            h('button', { type: 'button', onClick: onClose, className: 'flex-1 py-2.5 text-xs font-bold rounded-xl bg-pergamino border border-pergamino-dark' }, 'Cancelar'),
            h('button', { type: 'submit', className: 'flex-1 py-2.5 text-xs font-bold rounded-xl bg-bosque hover:bg-bosque-dark text-pergamino' }, 'Enviar encargo')
          )
        )
      )
    );
  }

  // --- VISTA 1: HUÉSPED ---
  function GuestView({ state, selectedDomoId, setSelectedDomoId, fechaOperativa, dispatchCmd }) {
    const [modalExtra, setModalExtra] = useState(null);
    const [selectedEstadiaId, setSelectedEstadiaId] = useState(null);
    const [fechaConsulta, setFechaConsulta] = useState(D.addDaysISO(fechaOperativa, 1));
    const estadias = state.estadias || [];
    const estadia = D.resolverEstadia(state, selectedEstadiaId, selectedDomoId) || state.domos[0];
    const domoActivoId = estadia.domoId || estadia.id;
    const pedidosDomo = state.pedidos.filter(p =>
      estadia.domoId ? p.estadiaId === estadia.id : p.domoId === estadia.id
    );
    const extrasMap = {};
    state.extras.forEach(e => { extrasMap[e.id] = e; });

    const afectados = pedidosDomo.filter(p => p.afectadoPorReprogramacion && p.estado !== 'cancelado');

    const handleCancelar = (pedido) => {
      const ok = window.confirm(
        `¿Cancelar el encargo ${pedido.id}?\n• Con 24 h o más de anticipación: sin cargo.\n• Con menos de 24 h (si ya estaba confirmado): se cobra el costo de los insumos frescos ya usados.`
      );
      if (!ok) return;
      dispatchCmd({
        id: 'CMD-CANC-' + Date.now(),
        tipo: 'CANCELAR_ENCARGO',
        actor: estadia.email,
        revisionEsperada: state.revision,
        datos: { pedidoId: pedido.id }
      });
    };

    const badgeEst = estadia.estadoEstadia === 'cancelada' ? 'Estadía cancelada'
      : estadia.estadoEstadia === 'futura' ? 'Estadía futura · Datos de ejemplo'
      : estadia.estadoEstadia === 'finalizada' ? 'Estadía finalizada · Historial'
      : 'Estadía activa · Datos de ejemplo';

    return h('div', { className: 'space-y-6' },
      // Cabecera de estadía activa
      h('section', { className: 'bg-white rounded-2xl p-5 shadow-refugio border border-pergamino-dark' },
        h('div', { className: 'flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-pergamino-dark' },
          h('div', null,
            h('span', { className: 'text-[11px] font-bold uppercase tracking-wider text-siena bg-siena/10 px-2.5 py-1 rounded-full' },
              `${estadia.id} · ${badgeEst}`
            ),
            h('h2', { className: 'text-xl sm:text-2xl font-bold font-heading text-bosque mt-1' }, estadia.domoNombre || estadia.nombre),
            h('p', { className: 'text-xs sm:text-sm text-carbon-muted mt-0.5' },
              `${estadia.huespedes} (${estadia.pax} pers.) · `,
              h('span', { className: 'font-mono text-xs text-siena' }, estadia.email)
            ),
            h('p', { className: 'text-xs text-carbon-muted mt-1' },
              `Llegada: ${estadia.checkIn} · Salida: ${estadia.checkOut} · Sin pagos online (se cobra en el check-out)`
            )
          ),
          h('div', { className: 'flex flex-col gap-2' },
            h('span', { className: 'text-[11px] font-bold uppercase text-carbon-muted' }, 'Elegí tu domo (estadía activa):'),
            h('div', { className: 'grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-pergamino p-1 rounded-xl border border-pergamino-dark' },
              state.domos.map(d => h('button', {
                key: d.id, type: 'button',
                onClick: () => { setSelectedDomoId(d.id); setSelectedEstadiaId(d.estadiaActivaId || null); },
                className: `px-2.5 py-1.5 text-xs font-bold rounded-lg transition-all ${d.id === domoActivoId && estadia.estadoEstadia === 'activa' ? 'bg-bosque text-pergamino shadow-xs' : 'text-carbon-muted hover:bg-white'}`
              }, `Domo ${d.numero}`))
            ),
            estadias.length > 0 && h('select', {
              'aria-label': 'Seleccionar entre las 22 estadías',
              value: estadia.id,
              onChange: (e) => {
                const chosen = estadias.find(x => x.id === e.target.value);
                if (chosen) { setSelectedEstadiaId(chosen.id); setSelectedDomoId(chosen.domoId); }
              },
              className: 'text-xs font-semibold text-bosque bg-pergamino/50 border border-pergamino-dark rounded-lg px-2.5 py-1.5'
            },
              estadias.map(es => h('option', { key: es.id, value: es.id },
                `${es.id} · Domo ${es.domoId} · ${es.checkIn}→${es.checkOut} (${es.estadoEstadia})`
              ))
            )
          )
        ),
        afectados.length > 0 && h('div', { className: 'mt-3 p-3 rounded-xl bg-alerta-bg border border-alerta/40 text-xs text-alerta font-semibold' },
          `⚠️ Tu estadía fue reprogramada: tenés ${afectados.length} encargo(s) fuera del nuevo rango (${afectados.map(a => a.id).join(', ')}). No se borraron ni se duplicaron cargos; revisalos en tu lista.`
        )
      ),

      // Catálogo de Extras
      h('section', null,
        h('div', { className: 'flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4' },
          h('div', null,
            h('h3', { className: 'text-xl font-bold font-heading text-bosque' }, 'Carta de Extras del Refugio'),
            h('p', { className: 'text-xs text-carbon-muted' }, 'Pan amasado del día, leña nativa y sabores del Valle Las Trancas.')
          ),
          h('div', { className: 'flex items-center gap-2 text-xs bg-white px-3 py-1.5 rounded-xl border border-pergamino-dark' },
            h('label', { htmlFor: 'fecha-cupo', className: 'font-bold text-carbon-muted' }, 'Ver cupo para:'),
            h('input', {
              id: 'fecha-cupo', type: 'date', value: fechaConsulta,
              onChange: (e) => setFechaConsulta(e.target.value),
              className: 'font-bold text-bosque bg-pergamino/40 rounded px-2 py-0.5 border border-pergamino-dark'
            })
          )
        ),
        h('div', { className: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' },
          state.extras.map(extra => {
            const cupo = D.calcularCupoFecha(state, extra.id, fechaConsulta);
            const mes = D.getMonthNumber(fechaConsulta);
            const fueraTemp = extra.id === 'extra_tinaja' && (mes < extra.temporadaMesInicio || mes > extra.temporadaMesFin);

            return h('article', { key: extra.id, className: 'bg-white rounded-2xl p-5 shadow-refugio border border-pergamino-dark flex flex-col justify-between' },
              h('div', null,
                h('div', { className: 'flex items-center justify-between gap-2 mb-2' },
                  h('span', { className: 'text-[11px] font-bold uppercase text-siena' }, extra.categoria),
                  extra.cupoMaximoDiario !== null
                    ? h('span', { className: `text-[11px] font-bold px-2 py-0.5 rounded-full border ${cupo.sinCupo ? 'bg-alerta-bg text-alerta border-alerta/30' : 'bg-emerald-50 text-emerald-900 border-emerald-200'}` },
                        cupo.sinCupo ? 'Sin cupo' : `${cupo.disponibles}/${cupo.maximo} cupos`
                      )
                    : h('span', { className: 'text-[11px] font-semibold px-2 py-0.5 rounded-full bg-pergamino text-carbon-muted border border-pergamino-dark' }, 'Sin límite diario')
                ),
                h('h4', { className: 'text-base font-bold font-heading text-bosque' }, extra.nombre),
                h('p', { className: 'text-xs text-carbon-muted mt-1.5 leading-relaxed' }, extra.descripcion),
                h('div', { className: 'mt-3 space-y-1 text-xs bg-pergamino/50 p-3 rounded-xl border border-pergamino-dark' },
                  h('div', { className: 'flex justify-between gap-2' }, h('span', { className: 'text-carbon-muted' }, 'Horario:'), h('strong', null, extra.horarioServicio)),
                  h('div', { className: 'flex justify-between gap-2' }, h('span', { className: 'text-carbon-muted' }, 'Pedido:'), h('strong', { className: 'text-right' }, extra.reglaAnticipacion)),
                  extra.id === 'extra_tinaja' && h('div', { className: `font-bold ${fueraTemp ? 'text-alerta' : 'text-termas'}` },
                    fueraTemp ? `Fuera de temporada en ${fechaConsulta} (solo abr–nov)` : 'Temporada activa: abril a noviembre'
                  )
                )
              ),
              h('div', { className: 'mt-4 pt-3 border-t border-pergamino flex items-center justify-between gap-3' },
                h('div', null,
                  h('span', { className: 'text-xl font-black font-heading text-bosque block leading-none' }, D.formatCLP(extra.precioCLP)),
                  h('span', { className: 'text-[11px] text-carbon-muted' }, extra.unidadPrecio === 'por_persona' ? 'por persona' : 'por servicio')
                ),
                h('button', {
                  type: 'button',
                  onClick: () => setModalExtra(extra),
                  className: 'px-3.5 py-2 rounded-xl bg-bosque hover:bg-bosque-dark text-pergamino text-xs font-bold shadow-xs'
                }, 'Encargar')
              )
            );
          })
        )
      ),

      // Lista de encargos del domo
      h('section', { className: 'bg-white rounded-2xl p-5 shadow-refugio border border-pergamino-dark' },
        h('div', { className: 'flex items-center justify-between gap-2 mb-4' },
          h('div', null,
            h('h3', { className: 'text-lg font-bold font-heading text-bosque' }, `Mis Encargos · ${estadia.domoNombre || estadia.nombre} (${estadia.id})`),
            h('p', { className: 'text-xs text-carbon-muted' }, 'Seguimiento en vivo de todos los servicios de tu estadía.')
          ),
          h('span', { className: 'text-xs font-bold bg-pergamino px-2.5 py-1 rounded-full border border-pergamino-dark' }, `${pedidosDomo.length} registros`)
        ),
        pedidosDomo.length === 0
          ? h(EmptyState, { title: 'Todavía no tenés encargos en este domo', subtitle: 'Elegí un extra de la carta de arriba para sumarlo a tu estadía.' })
          : h('div', { className: 'overflow-x-auto' },
              h('table', { className: 'w-full text-left text-xs' },
                h('thead', null,
                  h('tr', { className: 'bg-pergamino/60 text-carbon-muted uppercase border-b border-pergamino-dark' },
                    h('th', { className: 'py-2.5 px-3' }, 'ID'),
                    h('th', { className: 'py-2.5 px-3' }, 'Extra'),
                    h('th', { className: 'py-2.5 px-3' }, 'Fecha y hora'),
                    h('th', { className: 'py-2.5 px-3 text-center' }, 'Cant.'),
                    h('th', { className: 'py-2.5 px-3 text-right' }, 'Total'),
                    h('th', { className: 'py-2.5 px-3 text-center' }, 'Estado'),
                    h('th', { className: 'py-2.5 px-3 text-center' }, 'Acción')
                  )
                ),
                h('tbody', { className: 'divide-y divide-pergamino' },
                  pedidosDomo.slice(0, 18).map(p => {
                    const ex = extrasMap[p.extraId];
                    const canCancel = p.estado === 'solicitado' || p.estado === 'confirmado' || p.estado === 'en_preparacion';
                    return h('tr', { key: p.id, className: p.afectadoPorReprogramacion ? 'bg-alerta-bg/60' : 'hover:bg-pergamino/20' },
                      h('td', { className: 'py-2.5 px-3 font-mono font-bold text-siena' }, p.id),
                      h('td', { className: 'py-2.5 px-3' },
                        h('strong', { className: 'text-bosque block' }, ex ? ex.nombre : p.extraId),
                        p.afectadoPorReprogramacion && h('span', { className: 'text-[11px] font-bold text-alerta block' }, '⚠️ Fuera del rango reprogramado'),
                        p.notas && h('span', { className: 'text-[11px] text-carbon-muted block' }, p.notas)
                      ),
                      h('td', { className: 'py-2.5 px-3 whitespace-nowrap' }, `${p.fechaServicio} · ${p.horaServicio}`),
                      h('td', { className: 'py-2.5 px-3 text-center font-bold' }, p.cantidadPax),
                      h('td', { className: 'py-2.5 px-3 text-right font-bold font-heading text-bosque' },
                        D.formatCLP(p.totalCLP),
                        p.estado === 'cancelado' && p.insumosCobradosCancelacion > 0 && h('span', { className: 'block text-[10px] text-alerta font-sans' }, `Cargo frescos: ${D.formatCLP(p.insumosCobradosCancelacion)}`)
                      ),
                      h('td', { className: 'py-2.5 px-3 text-center' }, h(StatusBadge, { estado: p.estado })),
                      h('td', { className: 'py-2.5 px-3 text-center' },
                        canCancel
                          ? h('button', { type: 'button', onClick: () => handleCancelar(p), className: 'text-alerta font-bold hover:underline' }, 'Cancelar')
                          : h('span', { className: 'text-carbon-muted' }, '—')
                      )
                    );
                  })
                )
              )
            )
      ),

      modalExtra && h(ModalNuevoPedido, {
        extra: modalExtra,
        estadia,
        state,
        fechaOperativa,
        dispatchCmd,
        onClose: () => setModalExtra(null)
      })
    );
  }

  // --- VISTA 2: COCINA & PRODUCCIÓN DEL DÍA ---
  function KitchenView({ state, fechaCocina, setFechaCocina, fechaOperativa, dispatchCmd }) {
    const extrasMap = {};
    state.extras.forEach(e => { extrasMap[e.id] = e; });
    const domosMap = {};
    state.domos.forEach(d => { domosMap[d.id] = d; });

    const pedidosDia = state.pedidos
      .filter(p => p.fechaServicio === fechaCocina && p.estado !== 'cancelado')
      .sort((a, b) => (a.horaServicio || '').localeCompare(b.horaServicio || ''));

    const hojaConsolidada = D.calcularHojaConsolidadaDia(state, fechaCocina);
    const faltantesHoja = hojaConsolidada.filter(i => i.faltante > 0);
    const desayunosDia = pedidosDia.filter(p => p.extraId === 'extra_desayuno').length;

    const runAction = (tipo, pedidoId) => {
      dispatchCmd({
        id: `CMD-${tipo}-${Date.now()}`,
        tipo,
        actor: 'cocina.refugio@example.com',
        revisionEsperada: state.revision,
        datos: { pedidoId }
      });
    };

    return h('div', { className: 'space-y-6' },
      // Encabezado estilo libreta de cocina
      h('section', { className: 'bg-white rounded-2xl p-5 shadow-refugio border border-pergamino-dark' },
        h('div', { className: 'flex flex-col md:flex-row md:items-center justify-between gap-4' },
          h('div', null,
            h('span', { className: 'text-[11px] font-bold uppercase tracking-wider text-bosque bg-bosque-subtle px-2.5 py-1 rounded-full' }, 'Cocina & Taller del Refugio'),
            h('h2', { className: 'text-xl sm:text-2xl font-bold font-heading text-bosque mt-1' }, `Tablero de Producción · ${fechaCocina}`),
            h('p', { className: 'text-xs text-siena font-semibold mt-0.5' },
              faltantesHoja.length > 0
                ? `Aviso de anfitrión: para el ${fechaCocina} hay ${desayunosDia} desayunos y faltan ${faltantesHoja.map(f => `${f.faltante} ${f.unidad} de ${f.nombre.toLowerCase()}`).join(', ')}.`
                : `Para el ${fechaCocina} hay ${pedidosDia.length} servicio(s) en agenda con despensa cubierta.`
            )
          ),
          h('div', { className: 'flex flex-wrap items-center gap-2 no-print' },
            h('button', {
              type: 'button', onClick: () => setFechaCocina(fechaOperativa),
              className: `px-2.5 py-1.5 text-xs font-bold rounded-lg border ${fechaCocina === fechaOperativa ? 'bg-bosque text-pergamino border-bosque' : 'bg-pergamino text-carbon border-pergamino-dark'}`
            }, `Hoy (${fechaOperativa})`),
            h('button', {
              type: 'button', onClick: () => setFechaCocina(D.addDaysISO(fechaOperativa, 1)),
              className: `px-2.5 py-1.5 text-xs font-bold rounded-lg border ${fechaCocina === D.addDaysISO(fechaOperativa, 1) ? 'bg-bosque text-pergamino border-bosque' : 'bg-pergamino text-carbon border-pergamino-dark'}`
            }, `Mañana (${D.addDaysISO(fechaOperativa, 1)})`),
            h('input', {
              type: 'date', value: fechaCocina, onChange: (e) => setFechaCocina(e.target.value),
              className: 'text-xs font-bold text-bosque bg-pergamino/50 border border-pergamino-dark rounded-lg px-2 py-1.5'
            }),
            h('button', {
              type: 'button', onClick: () => window.print(),
              className: 'px-3 py-1.5 text-xs font-bold rounded-lg bg-siena text-pergamino'
            }, 'Imprimir hoja')
          )
        ),
        // KPIs grandes legibles mientras se cocina
        h('div', { className: 'grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4' },
          [
            ['Total del día', pedidosDia.length, 'text-bosque'],
            ['Solicitados', pedidosDia.filter(p => p.estado === 'solicitado').length, 'text-amber-800'],
            ['Confirmados / Prep.', pedidosDia.filter(p => p.estado === 'confirmado' || p.estado === 'en_preparacion').length, 'text-sky-900'],
            ['Entregados', pedidosDia.filter(p => p.estado === 'entregado').length, 'text-emerald-800']
          ].map(([lbl, val, cls]) => h('div', { key: lbl, className: 'bg-pergamino/60 p-3 rounded-xl border border-pergamino-dark' },
            h('span', { className: 'text-[11px] font-bold text-carbon-muted block' }, lbl),
            h('span', { className: `text-3xl font-black font-heading ${cls}` }, val)
          ))
        )
      ),

      // Hoja consolidada del día con números grandes
      h('section', { className: 'bg-white rounded-2xl p-5 shadow-refugio border border-pergamino-dark' },
        h('div', { className: 'flex items-center justify-between gap-2 mb-3' },
          h('div', null,
            h('h3', { className: 'text-lg font-bold font-heading text-bosque' }, 'Hoja Consolidada de Insumos del Día'),
            h('p', { className: 'text-xs text-carbon-muted' }, 'Suma exacta de todos los encargos confirmados y en preparación de la fecha seleccionada.')
          ),
          h('span', { className: 'text-xs font-bold bg-bosque text-pergamino px-2.5 py-1 rounded-full' }, `${hojaConsolidada.length} insumos`)
        ),
        hojaConsolidada.length === 0
          ? h(EmptyState, { title: 'Sin insumos confirmados para esta fecha', subtitle: 'Cambiá de fecha o confirmá un encargo solicitado para calcular la mise en place.' })
          : h('div', { className: 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3' },
              hojaConsolidada.map(item => h('div', {
                key: item.insumoId,
                className: `p-3.5 rounded-xl border flex items-center justify-between gap-2 ${item.faltante > 0 ? 'bg-alerta-bg border-alerta/50' : 'bg-pergamino/40 border-pergamino-dark'}`
              },
                h('div', null,
                  h('strong', { className: 'text-sm text-bosque block' }, item.nombre),
                  h('span', { className: 'text-[11px] text-carbon-muted block' }, `En despensa: ${item.stockFisico} ${item.unidad}`),
                  item.faltante > 0 && h('span', { className: 'text-xs font-extrabold text-alerta block mt-0.5' }, `⚠️ Faltan ${item.faltante} ${item.unidad}`)
                ),
                h('div', { className: 'text-right shrink-0' },
                  h('span', { className: 'text-2xl sm:text-3xl font-black font-heading text-siena block leading-none' }, item.cantidadRequerida),
                  h('span', { className: 'text-xs font-bold text-carbon-muted' }, item.unidad)
                )
              ))
            )
      ),

      // Cronograma de encargos del día
      h('section', { className: 'bg-white rounded-2xl p-5 shadow-refugio border border-pergamino-dark' },
        h('h3', { className: 'text-lg font-bold font-heading text-bosque mb-3' }, 'Servicios agendados'),
        pedidosDia.length === 0
          ? h(EmptyState, { title: `No hay servicios agendados para el ${fechaCocina}`, subtitle: 'Probá seleccionando Mañana (2026-11-28) para ver la jornada completa del sábado.' })
          : h('div', { className: 'space-y-3' },
              pedidosDia.map(p => {
                const ex = extrasMap[p.extraId];
                const domo = domosMap[p.domoId];
                const est = D.resolverEstadia(state, p.estadiaId, p.domoId);
                return h('div', { key: p.id, className: 'p-4 rounded-xl border border-pergamino-dark bg-pergamino/25 flex flex-col md:flex-row md:items-center justify-between gap-3' },
                  h('div', { className: 'flex items-start gap-3' },
                    h('div', { className: 'bg-bosque text-pergamino font-mono text-sm font-bold px-3 py-2 rounded-xl text-center min-w-[66px]' }, p.horaServicio),
                    h('div', null,
                      h('div', { className: 'flex flex-wrap items-center gap-2' },
                        h('strong', { className: 'text-sm sm:text-base text-bosque font-heading' }, ex ? ex.nombre : p.extraId),
                        h(StatusBadge, { estado: p.estado }),
                        h('span', { className: 'text-xs font-bold bg-siena/10 text-siena px-2 py-0.5 rounded-full' }, domo ? domo.nombre : `Domo ${p.domoId}`)
                      ),
                      h('p', { className: 'text-xs text-carbon-muted mt-0.5' }, `${p.id}${p.estadiaId ? ' · ' + p.estadiaId : ''} · ${p.cantidadPax} ${ex && ex.unidadPrecio === 'por_persona' ? 'personas' : 'servicio'} · ${est ? est.huespedes : ''}`),
                      p.notas && h('p', { className: 'text-xs text-siena-dark mt-1 font-medium' }, `Nota: ${p.notas}`)
                    )
                  ),
                  h('div', { className: 'flex flex-wrap gap-2 no-print' },
                    p.estado === 'solicitado' && h('button', {
                      type: 'button', onClick: () => runAction('CONFIRMAR_ENCARGO', p.id),
                      className: 'px-3 py-1.5 rounded-xl bg-sky-800 text-white text-xs font-bold'
                    }, 'Confirmar y reservar'),
                    p.estado === 'confirmado' && h('button', {
                      type: 'button', onClick: () => runAction('INICIAR_PREPARACION', p.id),
                      className: 'px-3 py-1.5 rounded-xl bg-purple-800 text-white text-xs font-bold'
                    }, 'Pasar a preparación'),
                    p.estado === 'en_preparacion' && h('button', {
                      type: 'button', onClick: () => runAction('ENTREGAR_ENCARGO', p.id),
                      className: 'px-3 py-1.5 rounded-xl bg-emerald-800 text-white text-xs font-bold'
                    }, 'Entregar y descontar stock'),
                    p.estado !== 'entregado' && h('button', {
                      type: 'button', onClick: () => runAction('CANCELAR_ENCARGO', p.id),
                      className: 'px-3 py-1.5 rounded-xl bg-white border border-alerta/40 text-alerta text-xs font-bold'
                    }, 'Cancelar')
                  )
                );
              })
            )
      )
    );
  }

  root.TreePodGuestKitchen = {
    StatusBadge,
    EmptyState,
    GuestView,
    KitchenView
  };
})(typeof self !== 'undefined' ? self : this);
