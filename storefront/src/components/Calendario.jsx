import Icono from './Icono';
import { mesAnio, sumarDias, mayus } from '../lib/formato';

const CAB = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'];

/** Primer dia del mes siguiente / anterior: '2026-11-01' -> '2026-12-01' */
export function moverMes(primero, n) {
  const d = new Date(`${primero}T12:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n, 1);
  return d.toISOString().slice(0, 10);
}

export const diasDelMes = (primero) => new Date(Date.UTC(+primero.slice(0, 4), +primero.slice(5, 7), 0)).getUTCDate();

/**
 * Calendario mensual. `cupos` = { 'YYYY-MM-DD': horasLibres }.
 * Los dias sin horas (domingo, festivo, lleno o pasado) se ven tachados y no se pueden elegir.
 */
export default function Calendario({ mes, cupos, cargando, elegido, hoy, onElegir, onMes, puedeAtras, puedeAdelante }) {
  const offset = (new Date(`${mes}T12:00:00Z`).getUTCDay() + 6) % 7; // lunes = 0
  const total = diasDelMes(mes);
  const dias = Array.from({ length: total }, (_, i) => sumarDias(mes, i));

  return (
    <div className="calendario">
      <div className="cab">
        <button type="button" className="btn-icono" aria-label="Mes anterior" disabled={!puedeAtras} onClick={() => onMes(-1)}><Icono n="chev_izq" /></button>
        <span>{mayus(mesAnio(mes))}</span>
        <button type="button" className="btn-icono" aria-label="Mes siguiente" disabled={!puedeAdelante} onClick={() => onMes(1)}><Icono n="chev_der" /></button>
      </div>
      <div className="dias" aria-busy={cargando}>
        {CAB.map((c) => <span key={c}>{c}</span>)}
        {Array.from({ length: offset }, (_, i) => <button key={`v${i}`} type="button" className="vacio" tabIndex={-1} aria-hidden="true" />)}
        {dias.map((d) => {
          const libres = cupos[d] || 0;
          const sinCupo = cargando || libres === 0;
          const n = Number(d.slice(8));
          return (
            <button
              key={d}
              type="button"
              className={`${sinCupo ? 'sin-cupo' : ''}${d === elegido ? ' elegido' : ''}${d === hoy ? ' hoy' : ''}`}
              aria-disabled={sinCupo}
              aria-pressed={d === elegido}
              aria-label={`${n}${sinCupo ? ', sin horarios' : `, ${libres} horas libres`}`}
              onClick={() => !sinCupo && onElegir(d)}
            >{n}</button>
          );
        })}
      </div>
      <div className="leyenda-cal"><span><i style={{ background: 'var(--primario-fondo)' }} />Con horarios</span><span><i style={{ background: '#E5E7EB' }} />Sin horarios / festivo</span></div>
    </div>
  );
}
