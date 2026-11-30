import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../api/axiosClient';
import Encabezado from '../components/Encabezado';
import Pie from '../components/Pie';
import Icono from '../components/Icono';
import { pesos, hora12, iniciales } from '../lib/formato';

const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const AVATAR = ['', 'a2', 'a3', 'a4'];

/** 'Lun a vie · 8:00 a. m. a 12:00 m.' a partir del horario semanal */
function textoHorario(schedule = []) {
  if (!schedule.length) return 'Horario por confirmar';
  const dias = schedule.map((s) => s.weekday);
  const seguidos = dias.every((d, i) => i === 0 || d === dias[i - 1] + 1);
  const nombres = seguidos && dias.length > 2 ? `${DIAS[dias[0]]} a ${DIAS[dias[dias.length - 1]].toLowerCase()}` : dias.map((d) => DIAS[d]).join(', ');
  const s = schedule[0];
  return `${nombres} · ${hora12(s.start)} a ${hora12(s.end)}`;
}

const MONTURAS = [
  { nombre: 'Redonda clásica', detalle: 'Acetato negro · $180.000', svg: <g fill="none" stroke="#1F2937" strokeWidth="4"><circle cx="30" cy="27" r="18" /><circle cx="90" cy="27" r="18" /><path d="M48 24q12-8 24 0M12 22L2 18M108 22l10-4" /></g> },
  { nombre: 'Rectangular ligera', detalle: 'TR90 verde · $150.000', svg: <g fill="none" stroke="#0F766E" strokeWidth="4"><rect x="10" y="12" width="40" height="28" rx="6" /><rect x="70" y="12" width="40" height="28" rx="6" /><path d="M50 22q10-6 20 0M10 18L2 16M110 18l8-2" /></g> },
  { nombre: 'Ojo de gato carey', detalle: 'Acetato carey · $210.000', svg: <g fill="none" stroke="#B45309" strokeWidth="4"><path d="M10 14q20-6 40 2q-2 24-20 24q-18 0-20-26zM110 14q-20-6-40 2q2 24 20 24q18 0 20-26z" /><path d="M50 20q10-6 20 0" /></g> },
  { nombre: 'Infantil flexible', detalle: 'Silicona morada · $120.000', svg: <g fill="none" stroke="#7C3AED" strokeWidth="3"><path d="M10 16h40v8q0 16-20 16t-20-16zM70 16h40v8q0 16-20 16t-20-16z" /><path d="M50 20h20M10 16L2 14M110 16l8-2" /></g> },
];

export default function Inicio() {
  const [servicios, setServicios] = useState(null);
  const [profesionales, setProfesionales] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([api.get('/services'), api.get('/professionals')])
      .then(([s, p]) => { setServicios(s.data); setProfesionales(p.data); })
      .catch((err) => setError(errorMessage(err)));
  }, []);

  return (
    <>
      <a className="sr-only" href="#contenido">Saltar al contenido</a>
      <Encabezado />
      <main id="contenido">
        <section className="heroe">
          <div className="contenedor">
            <div>
              <span className="sobretitulo">Óptica y optometría en Montería</span>
              <h1>Agenda tu examen visual en minutos, a la hora que quieras</h1>
              <p className="texto-lg sec">Elige el servicio, el profesional y un horario libre. Te confirmamos al instante y te recordamos la cita un día antes.</p>
              <div className="botones">
                <Link className="btn btn-primario btn-lg" to="/agendar">Agendar mi cita<Icono n="flecha_der" /></Link>
                <a className="btn btn-secundario btn-lg" href="#servicios">Ver servicios y precios</a>
              </div>
              <div className="datos-confianza">
                <div><Icono n="reloj" />Agenda abierta 24/7</div>
                <div><Icono n="campana" />Recordatorio 24 h antes</div>
                <div><Icono n="escudo" />Datos protegidos (Ley 1581)</div>
              </div>
            </div>
            <div className="ilustracion" role="img" aria-label="Carta de optotipos para examen visual">
              <div className="carta-optotipos"><span>E</span><span>F P</span><span>T O Z</span><span>L P E D</span><span>P E C F D</span></div>
              <div className="flotante f1"><span className="avatar avatar-sm">LM</span><div><b>Mañana 9:00 a. m.</b><span className="sec">Examen visual · confirmada</span></div></div>
              <div className="flotante f2"><Icono n="circulo_check" className="ico-lg" style={{ color: 'var(--exito)' }} /><div><b>Cita confirmada</b><span className="sec">Revisa tu correo</span></div></div>
            </div>
          </div>
        </section>

        <section className="seccion contenedor" id="servicios" aria-labelledby="t-servicios">
          <div className="seccion-titulo">
            <div><span className="sobretitulo">Servicios</span><h2 id="t-servicios">¿Qué necesitas hoy?</h2><p>Valores de referencia. El precio final se confirma en la consulta.</p></div>
          </div>
          {error && <div className="alerta alerta-error" role="alert"><Icono n="circulo_x" /><span>{error}</span></div>}
          {!servicios && !error && <p className="cargando">Cargando servicios…</p>}
          <div className="rejilla-3">
            {servicios?.map((s) => (
              <article className="tarjeta servicio" key={s.id}>
                <div className="icono-servicio"><Icono n={s.icon} className="ico-lg" /></div>
                <h3>{s.name}</h3>
                <p>{s.description}</p>
                <div className="meta"><div className="precio">{pesos(s.price)}<small>valor de referencia</small></div><span className="duracion"><Icono n="reloj" />{s.durationMin} min</span></div>
                <Link className="btn btn-primario btn-bloque" to={`/agendar?servicio=${s.id}`}>Agendar este servicio</Link>
              </article>
            ))}
          </div>
        </section>

        <section className="seccion contenedor" id="profesionales" aria-labelledby="t-prof">
          <div className="seccion-titulo"><div><span className="sobretitulo">Equipo</span><h2 id="t-prof">Nuestros profesionales</h2></div></div>
          <div className="rejilla-3">
            {profesionales.map((p, i) => (
              <article className="tarjeta profesional" key={p.id}>
                <span className={`avatar ${AVATAR[i % 4]}`}>{iniciales(p.fullName)}</span>
                <div>
                  <h4>{p.fullName}</h4>
                  <p className="sec texto-sm">{p.title} · {p.specialty}</p>
                  <p className="texto-sm">{textoHorario(p.schedule)}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="seccion contenedor" id="monturas" aria-labelledby="t-mont">
          <div className="seccion-titulo"><div><span className="sobretitulo">Catálogo</span><h2 id="t-mont">Monturas disponibles</h2><p>Pruébatelas en la óptica después de tu examen.</p></div></div>
          <div className="rejilla-4">
            {MONTURAS.map((m) => (
              <article className="tarjeta montura" key={m.nombre}>
                <div className="foto"><svg viewBox="0 0 120 50" aria-hidden="true">{m.svg}</svg></div>
                <div className="info"><h4>{m.nombre}</h4><p className="sec texto-sm">{m.detalle}</p></div>
              </article>
            ))}
          </div>
        </section>

        <section className="seccion contenedor" id="promociones" aria-labelledby="t-promo">
          <div className="promo">
            <div>
              <span className="chip chip-promo">Promoción del mes</span>
              <h2 id="t-promo" style={{ margin: '12px 0 8px' }}>Examen visual + 20 % en monturas</h2>
              <p className="sec">Agenda tu examen en línea y obtén 20 % de descuento en monturas seleccionadas. Válido hasta el 31 de diciembre de 2026.</p>
            </div>
            <Link className="btn btn-primario btn-lg" to="/agendar?servicio=1">Aprovechar la promoción</Link>
          </div>
        </section>
      </main>
      <Pie />
    </>
  );
}
