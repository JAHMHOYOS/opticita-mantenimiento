const DURATIONS = [15, 30, 45, 60];
const ICONS = ['ojo', 'lente', 'nino', 'gafas'];

/**
 * Un servicio de la óptica (examen visual, adaptación de lentes...).
 * La duración define cuantos espacios ocupa en la agenda (mejora de la Actividad 1).
 * visible = false lo oculta de la vitrina y del agendamiento SIN borrar sus citas.
 */
class Service {
  constructor({ id = null, name, description = '', durationMin, price, icon = 'ojo', professionalIds = [], visible = true }) {
    this.id = id;
    this.name = typeof name === 'string' ? name.trim() : name;
    this.description = typeof description === 'string' ? description.trim() : '';
    this.durationMin = Number(durationMin);
    this.price = Number(price);
    this.icon = ICONS.includes(icon) ? icon : 'ojo';
    this.professionalIds = [...new Set((professionalIds || []).map(Number))].filter(Boolean);
    this.visible = Boolean(visible);
    this.validate();
  }

  validate() {
    if (!this.name || this.name.length < 3) throw new Error('El servicio requiere un nombre de al menos 3 caracteres');
    if (this.name.length > 80) throw new Error('El nombre no puede superar 80 caracteres');
    if (this.description.length > 160) throw new Error('La descripción no puede superar 160 caracteres');
    if (!DURATIONS.includes(this.durationMin)) throw new Error('La duración debe ser de 15, 30, 45 o 60 minutos');
    if (!Number.isFinite(this.price) || this.price < 0) throw new Error('El valor de referencia no es válido');
    if (!this.professionalIds.length) throw new Error('Elige al menos un profesional que atienda el servicio');
  }

  offeredBy(professionalId) {
    return this.professionalIds.includes(Number(professionalId));
  }
}

module.exports = Service;
module.exports.DURATIONS = DURATIONS;
