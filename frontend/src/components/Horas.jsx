/** Horas libres agrupadas en manana y tarde */
export default function Horas({ slots, elegida, onElegir, mostrarProfesional }) {
  const grupos = [
    ['Mañana', slots.filter((s) => s.time < '12:00')],
    ['Tarde', slots.filter((s) => s.time >= '12:00')],
  ].filter(([, l]) => l.length);

  return grupos.map(([titulo, lista]) => (
    <div className="franja" key={titulo}>
      <h4>{titulo}</h4>
      <div className="horas" role="radiogroup" aria-label={`Horas de la ${titulo.toLowerCase()}`}>
        {lista.map((s) => (
          <button
            key={s.time}
            type="button"
            role="radio"
            aria-checked={elegida === s.time}
            className={`hora${elegida === s.time ? ' elegida' : ''}`}
            title={mostrarProfesional ? `Con ${s.professionalName}` : undefined}
            onClick={() => onElegir(s)}
          >{s.label}</button>
        ))}
      </div>
    </div>
  ));
}
