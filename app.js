// ============================================================================
// TreePod Glamping · Aplicación Principal (Selector de rol local, persistencia
// segura "guardar primero, avisar después", clave opcional de panel y respaldos)
// ============================================================================
(function (root) {
  'use strict';

  const h = React.createElement;
  const { useState, useCallback } = React;
  const D = root.TreePodDomain;
  const Seed = root.TreePodSeed;
  const { GuestView, KitchenView } = root.TreePodGuestKitchen;
  const { AdminView } = root.TreePodAdmin;

  // Clave opcional de acceso al panel de Administración.
  // Por defecto vacía ('') para permitir acceso local sin contraseñas en evaluación.
  // Para activar una clave local, cambiá este valor (ej: 'TREEPOD-2026') o configurá
  // localStorage.setItem('treepod_panel_access_key', 'TU-CLAVE') como indica el README.
  const DEFAULT_PANEL_ACCESS_KEY = '';
  const PANEL_KEY_STORAGE = 'treepod_panel_access_key';

  function getConfiguredPanelKey() {
    try {
      const custom = localStorage.getItem(PANEL_KEY_STORAGE);
      if (custom !== null) return custom;
    } catch (_) {}
    return DEFAULT_PANEL_ACCESS_KEY;
  }

  function loadInitialState() {
    try {
      const raw = localStorage.getItem(D.STORAGE_KEY);
      if (raw) {
        const migrated = D.migrarYValidarBackup(raw);
        if (migrated.ok && Array.isArray(migrated.state.estadias) && migrated.state.estadias.length > 0) {
          if (migrated.migradoDesdeV1) {
            localStorage.setItem(D.STORAGE_KEY, JSON.stringify(migrated.state));
          }
          return migrated.state;
        }
      }
    } catch (e) {
      console.error('Error al cargar estado local:', e);
    }
    const seed = Seed.createInitialSeed();
    try {
      localStorage.setItem(D.STORAGE_KEY, JSON.stringify(seed));
    } catch (_) {}
    return seed;
  }

  function App() {
    const [state, setState] = useState(loadInitialState);
    const [role, setRole] = useState('huesped'); // 'huesped' | 'cocina' | 'admin'
    const [selectedDomoId, setSelectedDomoId] = useState(1);
    const [fechaCocina, setFechaCocina] = useState(Seed.DEFAULT_TOMORROW); // Sábado con la escena del briefing
    const [toast, setToast] = useState(null);
    const [simulateStorageFailure, setSimulateStorageFailure] = useState(false);

    // Soporte de clave opcional de panel (solo pide clave si se configuró una no vacía)
    const [adminUnlocked, setAdminUnlocked] = useState(() => getConfiguredPanelKey() === '');
    const [keyInput, setKeyInput] = useState('');
    const [keyError, setKeyError] = useState(null);

    const fechaOperativa = state.fechaOperativa || Seed.DEFAULT_TODAY;

    const notify = useCallback((msg, type) => {
      setToast({ msg, type: type || 'ok' });
      window.clearTimeout(App._toastTimer);
      App._toastTimer = window.setTimeout(() => setToast(null), 5000);
    }, []);

    // Despacho de comandos con "guardar primero, avisar después"
    const dispatchCmd = useCallback((comando) => {
      const adapter = simulateStorageFailure
        ? {
            getItem: (k) => localStorage.getItem(k),
            setItem: () => { throw new Error('QuotaExceededError (fallo simulado de localStorage)'); },
            removeItem: (k) => localStorage.removeItem(k)
          }
        : D.defaultStorageAdapter();

      const nowISO = `${fechaOperativa}T15:00:00`;
      const res = D.ejecutarComando(state, comando, { nowISO, storageAdapter: adapter });

      if (!res.ok) {
        notify(res.error, 'error');
        return res;
      }

      setState(res.state);
      notify(res.idempotent
        ? `Comando ${comando.id} ya aplicado (idempotente).`
        : (res.evento ? res.evento.efecto : 'Operación guardada correctamente.'),
        'ok'
      );
      return res;
    }, [state, simulateStorageFailure, fechaOperativa, notify]);

    const handleResetDemo = () => {
      if (!window.confirm('¿Restaurar todos los datos a la semilla inicial de ejemplo (22 estadías, 60 encargos, 24 insumos y 4 domos)? Solo afecta a esta aplicación.')) {
        return;
      }
      const fresh = Seed.createInitialSeed();
      try {
        localStorage.setItem(D.STORAGE_KEY, JSON.stringify(fresh));
        setState(fresh);
        setFechaCocina(Seed.DEFAULT_TOMORROW);
        notify('Datos de ejemplo restaurados correctamente.', 'ok');
      } catch (err) {
        notify('No se pudo restaurar en localStorage: ' + err.message, 'error');
      }
    };

    const handleExportJSON = () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `TreePod_Glamping_v2_rev${state.revision}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notify('Copia JSON versionada (v2) exportada.', 'ok');
    };

    const handleExportCSV = (filtroMes) => {
      const csv = D.exportarPedidosCSV(state, filtroMes || null);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `TreePod_Encargos_${filtroMes || fechaOperativa}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      notify('Listado CSV de encargos exportado.', 'ok');
    };

    const handleImportBackup = (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const res = D.migrarYValidarBackup(ev.target.result);
        if (!res.ok) {
          notify(`Importación rechazada sin tocar el estado actual: ${res.error}`, 'error');
          return;
        }
        if (!window.confirm(`Copia válida (${res.migradoDesdeV1 ? 'migrada de v1 a v2' : 'esquema v2'}, ${res.state.pedidos.length} encargos). ¿Reemplazar los datos actuales de esta app?`)) {
          return;
        }
        try {
          localStorage.setItem(D.STORAGE_KEY, JSON.stringify(res.state));
          setState(res.state);
          notify(res.migradoDesdeV1 ? 'Copia v1 migrada a v2 e importada con éxito.' : 'Copia v2 importada con éxito.', 'ok');
        } catch (err) {
          notify('Error al guardar la copia importada: ' + err.message, 'error');
        }
      };
      reader.readAsText(file, 'UTF-8');
      e.target.value = '';
    };

    const handleRoleChange = (nextRole) => {
      setRole(nextRole);
      if (nextRole === 'admin') {
        const required = getConfiguredPanelKey();
        if (!required) setAdminUnlocked(true);
      }
    };

    const handleUnlockAdmin = (e) => {
      e.preventDefault();
      const required = getConfiguredPanelKey();
      if (keyInput === required) {
        setAdminUnlocked(true);
        setKeyError(null);
      } else {
        setKeyError('Clave incorrecta. Revisá la sección «Cómo cambiar la clave del panel» en el README.');
      }
    };

    return h('div', { className: 'min-h-screen flex flex-col bg-pergamino text-carbon' },
      // Cabecera principal
      h('header', { className: 'bg-bosque text-pergamino border-b border-bosque-dark sticky top-0 z-40 shadow-refugio no-print' },
        h('div', { className: 'max-w-7xl mx-auto px-3 sm:px-6 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3' },
          h('div', { className: 'flex items-center gap-3' },
            h('div', { className: 'w-9 h-9 rounded-xl bg-siena text-pergamino flex items-center justify-center font-heading font-black text-lg shrink-0' }, '▲'),
            h('div', null,
              h('h1', { className: 'text-lg sm:text-xl font-bold font-heading leading-tight flex items-center gap-2' },
                'TreePod Glamping',
                h('span', { className: 'text-[10px] font-sans font-bold bg-mostaza text-carbon px-2 py-0.5 rounded-full' }, 'CHILE')
              ),
              h('p', { className: 'text-[11px] text-pergamino-dark/90' }, 'Valle Las Trancas · 4 Domos · Extras & Costeo (CLP $)')
            )
          ),
          h('div', { className: 'flex flex-wrap items-center gap-2' },
            h('nav', { className: 'bg-bosque-dark p-1 rounded-xl flex items-center gap-1 border border-bosque-light/30 text-xs font-bold', 'aria-label': 'Selector de rol' },
              [
                ['huesped', 'Huésped'],
                ['cocina', 'Cocina'],
                ['admin', 'Administración']
              ].map(([id, label]) => h('button', {
                key: id, type: 'button', onClick: () => handleRoleChange(id),
                className: `px-2.5 sm:px-3 py-1.5 rounded-lg transition-all ${role === id ? 'bg-mostaza text-carbon font-extrabold' : 'text-pergamino-dark hover:text-pergamino'}`
              }, label))
            ),
            h('div', { className: 'flex items-center gap-1' },
              h('button', {
                type: 'button', onClick: handleResetDemo, title: 'Restaurar datos de ejemplo',
                className: 'px-2.5 py-1.5 rounded-lg bg-bosque-light hover:bg-siena text-pergamino text-xs font-bold'
              }, '↺ Demo'),
              h('button', {
                type: 'button', onClick: handleExportJSON, title: 'Exportar copia JSON v2',
                className: 'px-2.5 py-1.5 rounded-lg bg-bosque-light hover:bg-siena text-pergamino text-xs font-bold'
              }, '↓ JSON'),
              h('label', {
                title: 'Importar respaldo JSON (v1 o v2)',
                className: 'px-2.5 py-1.5 rounded-lg bg-bosque-light hover:bg-siena text-pergamino text-xs font-bold cursor-pointer'
              },
                '↑ Importar',
                h('input', { type: 'file', accept: '.json', onChange: handleImportBackup, className: 'hidden' })
              )
            )
          )
        ),
        // Banner obligatorio de acceso local sin verificación de identidad
        h('div', { className: 'bg-amber-950/95 text-amber-100 text-[11px] sm:text-xs text-center py-1.5 px-3 border-t border-amber-500/30' },
          h('strong', null, 'Modo demostración: '),
          'Acceso local por rol sin verificación de identidad (sin contraseñas por defecto). Datos sintéticos (@example.com) guardados en localStorage de este navegador.'
        )
      ),

      // Toast flotante
      toast && h('div', { className: 'fixed bottom-4 right-4 left-4 sm:left-auto z-50 max-w-md', role: 'status' },
        h('div', {
          className: `px-4 py-3 rounded-xl shadow-refugio-lg text-xs font-bold border ${toast.type === 'error' ? 'bg-alerta text-white border-alerta-dark' : 'bg-bosque text-pergamino border-mostaza'}`
        }, toast.msg)
      ),

      // Contenido principal
      h('main', { className: 'max-w-7xl mx-auto px-3 sm:px-6 py-6 flex-1 w-full' },
        role === 'huesped' && h(GuestView, {
          state,
          selectedDomoId,
          setSelectedDomoId,
          fechaOperativa,
          dispatchCmd
        }),
        role === 'cocina' && h(KitchenView, {
          state,
          fechaCocina,
          setFechaCocina,
          fechaOperativa,
          dispatchCmd
        }),
        role === 'admin' && (
          adminUnlocked
            ? h(AdminView, {
                state,
                fechaOperativa,
                dispatchCmd,
                onImportBackup: handleImportBackup,
                simulateStorageFailure,
                setSimulateStorageFailure,
                onExportJSON: handleExportJSON,
                onExportCSV: handleExportCSV
              })
            : h('section', { className: 'max-w-md mx-auto bg-white rounded-2xl p-6 shadow-refugio border border-pergamino-dark space-y-3' },
                h('h2', { className: 'text-lg font-bold font-heading text-bosque' }, 'Clave local del Panel de Administración'),
                h('p', { className: 'text-xs text-carbon-muted' }, 'Se configuró una clave local opcional para el panel. Ingresala para continuar.'),
                h('form', { onSubmit: handleUnlockAdmin, className: 'space-y-3' },
                  h('input', {
                    type: 'password', value: keyInput, onChange: (e) => setKeyInput(e.target.value),
                    placeholder: 'Ingresá la clave del panel',
                    className: 'w-full p-2.5 rounded-xl border border-pergamino-dark text-sm'
                  }),
                  keyError && h('p', { className: 'text-xs text-alerta font-bold' }, keyError),
                  h('button', { type: 'submit', className: 'w-full py-2.5 rounded-xl bg-bosque text-pergamino text-xs font-bold' }, 'Ingresar al panel')
                )
              )
        )
      ),

      h('footer', { className: 'bg-white border-t border-pergamino-dark py-4 px-4 text-xs text-carbon-muted text-center no-print' },
        `TreePod Glamping · Valle Las Trancas, Chile · Clave localStorage: ${D.STORAGE_KEY} (schemaVersion ${state.schemaVersion}, rev. ${state.revision})`
      )
    );
  }

  const rootEl = document.getElementById('root');
  if (rootEl) {
    ReactDOM.createRoot(rootEl).render(h(App));
  }
})(typeof self !== 'undefined' ? self : this);
