const { validateSchedule } = require('../../appointments/domain/availability');

/**
 * Un profesional (optómetra) con su horario semanal y sus bloqueos
 * (vacaciones, capacitaciones, citas medicas...). La agenda solo ofrece horas dentro del
 * horario y fuera de los bloqueos (HU-08).
 */
class Professional {
  constructor({ id = null, fullName, title = 'Optómetra', specialty = '', license = '', color = '#0F766E', active = true, schedule = [], blocks = [] }) {
    this.id = id;
    this.fullName = typeof fullName === 'string' ? fullName.trim() : fullName;
    this.title = String(title || '').trim();
    this.specialty = String(specialty || '').trim();
    this.license = String(license || '').trim();
    this.color = /^#[0-9a-fA-F]{6}$/.test(color) ? color : '#0F766E';
    this.active = Boolean(active);
    this.schedule = (schedule || []).map((s) => ({ weekday: Number(s.weekday), start: s.start, end: s.end }))
      .sort((a, b) => a.weekday - b.weekday);
    this.blocks = blocks || [];
    this.validate();
  }

  validate() {
    if (!this.fullName || this.fullName.length < 3) throw new Error('El profesional requiere un nombre de al menos 3 caracteres');
    if (this.fullName.length > 80) throw new Error('El nombre no puede superar 80 caracteres');
    validateSchedule(this.schedule);
  }

  /** Datos publicos para la vitrina y el paso "elige profesional" (sin bloqueos ni motivos) */
  toPublic() {
    const { id, fullName, title, specialty, license, color, schedule } = this;
    return { id, fullName, title, specialty, license, color, schedule };
  }
}

module.exports = Professional;
