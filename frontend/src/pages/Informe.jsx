import { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import Icono from '../components/Icono';
import { ORIGENES, hoyISO, sumarDias, pesos } from '../lib/formato';

const corta = (iso) => new Intl.DateTimeFormat('es-CO', { timeZone: 'UTC', day: 'numeric', month: 'short' }).format(new Date(`${iso}T12:00:00Z`)).replace('.', '');

/** Barras agrupadas por semana: atendidas vs. no asistio, con tooltip y tabla equivalente */
function GraficoSemanas({ semanas }) {
  const [tip, setTip] = useState(null);
  const [tabla, setTabla] = useState(false);
  const max = Math.max(1, ...semanas.map((s) => s.atendida));
  const alto = (v) => `${(v / max) * 100}%`;

  return (
    <section className="tarjeta">
      <div className="tarjeta-titulo">
        <h2 className="h4">Atendidas e inasistencias por semana</h2>
        <div className="leyenda-graf"><span><i className="c-at" />Atendidas</span><span><i className="c-no" />No asistió</span>
          <button className="btn-enlace texto-sm" onClick={() => setTabla(!tabla)}>{tabla ? 'Ver gráfico' : 'Ver tabla'}</button>
        </div>
      </div>
      {!semanas.length && <p className="vacio-estado">Sin citas en el periodo.</p>}
      {semanas.length > 0 && !tabla && (
        <div className="graf" onMouseLeave={() => setTip(null)}>
          <div className="barras" role="img" aria-label={semanas.map((s) => `Semana del ${corta(s.key)}: ${s.atendida} atendidas y ${s.no_asistio} inasistencias`).join('; ')}>
            {semanas.map((s, i) => (
              <div key={s.key} className="grupo" tabIndex={0}
                onMouseEnter={() => setTip({ s, x: ((i + 0.5) / semanas.length) * 100 })}
                onFocus={() => setTip({ s, x: ((i + 0.5) / semanas.length) * 100 })} onBlur={() => setTip(null)}>
                <div className="b b-at" style={{ height: alto(s.atendida) }} />
                <div className="b b-no" style={{ height: alto(s.no_asistio) }} />
              </div>
            ))}
          </div>
          <div className="ejes">{semanas.map((s) => <span key={s.key}>{corta(s.key)}</span>)}</div>
          {tip && (
            <div className="tip" style={{ left: `${tip.x}%` }} role="status">
              <b>Semana del {corta(tip.s.key)}</b><br />
              <i className="c-at" />{tip.s.atendida} atendidas<br />
              <i className="c-no" />{tip.s.no_asistio} no asistió · {tip.s.noShowRate} %
            </div>
          )}
        </div>
      )}
      {semanas.length > 0 && tabla && (
        <table className="tabla">
          <thead><tr><th>Semana</th><th>Atendidas</th><th>No asistió</th><th>% inasistencia</th></tr></thead>
          <tbody>{semanas.map((s) => <tr key={s.key}><td>{corta(s.key)}</td><td>{s.atendida}</td><td>{s.no_asistio}</td><td>{s.noShowRate} %</td></tr>)}</tbody>
        </table>
      )}
    </section>
  );
}

export default function Informe() {
  const { isAdmin } = useAuth();
  const hoy = hoyISO();
  const [filtro, setFiltro] = useState({ from: sumarDias(hoy, -34), to: hoy, professionalId: '' });
  const [aplicado, setAplicado] = useState(filtro);
  const [datos, setDatos] = useState(null);
  const [profesionales, setProfesionales] = useState([]);
  const [error, setError] = useState('');

  const cargar = useCallback(() => {
    setDatos(null);
    setError('');
    api.get('/reports/summary', { params: { ...aplicado, professionalId: aplicado.professionalId || undefined } })
      .then(({ data }) => setDatos(data)).catch((err) => setError(errorMessage(err)));
  }, [aplicado]);
  useEffect(cargar, [cargar]);
  useEffect(() => { if (isAdmin) api.get('/professionals').then(({ data }) => setProfesionales(data)).catch(() => {}); }, [isAdmin]);

  const exportar = async () => {
    try {
      const res = await api.get('/reports/export.csv', { params: { ...aplicado, professionalId: aplicado.professionalId || undefined }, responseType: 'blob' });
      const nombre = /filename="([^"]+)"/.exec(res.headers['content-disposition'] || '')?.[1] || 'opticita-citas.csv';
      const url = URL.createObjectURL(res.data);
      const a = Object.assign(document.createElement('a'), { href: url, download: nombre });
      document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    } catch (err) { setError(errorMessage(err)); }
  };

  const t = datos?.totals;
  return (
    <>
      <div className="barra-superior">
        <div><p className="migas">Análisis › Informe de citas</p><h1>Informe de citas e inasistencias</h1></div>
        {isAdmin && <div className="acciones"><button className="btn btn-secundario" onClick={exportar}><Icono n="descargar" />Exportar a Excel (CSV)</button></div>}
      </div>
      <form className="filtros" style={{ marginBottom: 24, flexWrap: 'wrap' }} onSubmit={(e) => { e.preventDefault(); setAplicado(filtro); }}>
        <div className="campo" style={{ margin: 0 }}><label htmlFor="fd">Desde</label><input id="fd" type="date" className="entrada" value={filtro.from} max={filtro.to} onChange={(e) => setFiltro({ ...filtro, from: e.target.value })} /></div>
        <div className="campo" style={{ margin: 0 }}><label htmlFor="fh">Hasta</label><input id="fh" type="date" className="entrada" value={filtro.to} min={filtro.from} onChange={(e) => setFiltro({ ...filtro, to: e.target.value })} /></div>
        {isAdmin && (
          <div className="campo" style={{ margin: 0 }}><label htmlFor="fp">Profesional</label>
            <select id="fp" className="entrada" value={filtro.professionalId} onChange={(e) => setFiltro({ ...filtro, professionalId: e.target.value })}>
              <option value="">Todos</option>{profesionales.map((p) => <option key={p.id} value={p.id}>{p.fullName}</option>)}
            </select>
          </div>
        )}
        <button className="btn btn-primario" style={{ alignSelf: 'flex-end' }}>Aplicar filtros</button>
      </form>

      {error && <div className="alerta alerta-error" role="alert" style={{ marginBottom: 16 }}><Icono n="circulo_x" /><span>{error}</span></div>}
      {!datos && !error && <p className="cargando">Calculando…</p>}
      {datos && (
        <>
          <section className="kpis">
            <div className="tarjeta kpi"><span className="icono i-teal"><Icono n="calendario" /></span><div><div className="valor">{t.appointments}</div><div className="nombre">Citas agendadas</div><div className="tendencia sec">{t.onlineShare} % en línea</div></div></div>
            <div className="tarjeta kpi"><span className="icono i-verde"><Icono n="circulo_check" /></span><div><div className="valor">{t.atendida}</div><div className="nombre">Atendidas</div><div className="tendencia sec">{pesos(t.estimatedIncome)} de referencia</div></div></div>
            <div className="tarjeta kpi"><span className="icono i-rojo"><Icono n="circulo_x" /></span><div><div className="valor">{t.no_asistio}</div><div className="nombre">No asistieron</div><div className="tendencia sec">{t.noShowRate} % de inasistencia</div></div></div>
            <div className="tarjeta kpi"><span className="icono i-azul"><Icono n="repetir" /></span><div><div className="valor">{t.cancelada}</div><div className="nombre">Canceladas a tiempo</div><div className="tendencia sec">{t.confirmada + t.por_confirmar} aún por atender</div></div></div>
          </section>
          <div className="dos-columnas" style={{ gridTemplateColumns: 'minmax(0,1.4fr) minmax(0,1fr)' }}>
            <GraficoSemanas semanas={datos.byWeek} />
            <section className="tarjeta">
              <h2 className="h4" style={{ marginBottom: 12 }}>Origen de las citas</h2>
              <div style={{ display: 'grid', gap: 14 }}>
                {datos.byOrigin.map((o) => {
                  const pct = t.appointments ? Math.round((o.total / t.appointments) * 100) : 0;
                  return (
                    <div key={o.key}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }} className="texto-sm"><span>{ORIGENES[o.key]}</span><b>{pct} % · {o.total}</b></div>
                      <div className="barra-h" role="img" aria-label={`${ORIGENES[o.key]}: ${pct} %`}><span className="c-at" style={{ width: `${pct}%` }} /></div>
                    </div>
                  );
                })}
              </div>
              <h2 className="h4" style={{ margin: '24px 0 12px' }}>Por profesional</h2>
              <ul className="mini-lista">
                {datos.byProfessional.map((p) => <li key={p.key}><div>{p.key}<small>{p.total} citas · {p.atendida} atendidas · {p.noShowRate} % inasistencia</small></div></li>)}
              </ul>
            </section>
          </div>
          <section className="tarjeta" style={{ padding: 0, overflow: 'hidden', marginTop: 24 }}>
            <div style={{ padding: '20px 24px 8px' }}><h2 className="h4">Detalle por servicio</h2></div>
            <div className="tabla-scroll">
              <table className="tabla">
                <thead><tr><th>Servicio</th><th>Agendadas</th><th>Atendidas</th><th>No asistió</th><th>Canceladas</th><th>% inasistencia</th></tr></thead>
                <tbody>
                  {datos.byService.map((s) => (
                    <tr key={s.key}><td><b>{s.key}</b></td><td>{s.total}</td><td>{s.atendida}</td><td>{s.no_asistio}</td><td>{s.cancelada}</td>
                      <td><span className={`chip ${s.noShowRate > 10 ? 'chip-pendiente' : 'chip-atendida'}`}>{s.noShowRate} %</span></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <p className="leyenda" style={{ marginTop: 12 }}>Inasistencia = no asistió ÷ (atendidas + no asistió). Las canceladas no cuentan: avisaron y el horario se pudo reasignar.</p>
        </>
      )}
    </>
  );
}
