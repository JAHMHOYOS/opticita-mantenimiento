const { minutesUntil, toMinutes, fromMinutes } = require('../../../core/time/clinic-time');

const STATUSES = ['por_confirmar', 'confirmada', 'atendida', 'no_asistio', 'cancelada'];
const ACTIVE = ['por_confirmar', 'confirmada'];
const ORIGINS = ['en_linea', 'telefono', 'presencial'];
/** El paciente puede cambiar su cita hasta 2 horas antes (RF-09) */
const PATIENT_CHANGE_LIMIT_MIN = 120;

/**
 * Una cita. Reglas:
 * - Solo las citas activas (por confirmar o confirmadas) ocupan horario.
 * - La asistencia (atendida / no asistió) se marca solo cuando la cita ya empezó (HU-10).
 * - Una cita cancelada, atendida o con inasistencia ya no cambia.
 */
class Appointment {
  constructor(data) {
    Object.assign(this, {
      id: null, code: null, patientId: null, patientName: '', patientPhone: '', serviceId: null, professionalId: null,
      date: null, start: null, end: null, reason: '', notes: '', status: 'confirmada', origin: 'en_linea',
      reminderEmail: true, reminderWhatsapp: false, cancelReason: null, createdAt: null,
    }, data);
    if (!this.code && this.id) this.code = Appointment.codeFor(this.id);
    this.validate();
  }

  static codeFor(id) {
    return `OPT-${String(id).padStart(5, '0')}`;
  }

  /** Arma una cita nueva a partir del servicio elegido (la hora de fin sale de su duración) */
  static fromBooking({ service, date, start, ...rest }) {
    return new Appointment({ ...rest, serviceId: service.id, date, start, end: fromMinutes(toMinutes(start) + service.durationMin) });
  }

  validate() {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(this.date || '')) throw new Error('Fecha inválida');
    if (!/^\d{2}:\d{2}$/.test(this.start || '')) throw new Error('Hora inválida');
    if (!this.serviceId || !this.professionalId) throw new Error('La cita requiere servicio y profesional');
    if (!String(this.patientName || '').trim()) throw new Error('La cita requiere el nombre del paciente');
    if (!STATUSES.includes(this.status)) throw new Error('Estado de cita inválido');
    if (!ORIGINS.includes(this.origin)) throw new Error('Origen de cita inválido');
    if (String(this.notes || '').length > 300) throw new Error('Los detalles no pueden superar 300 caracteres');
  }

  get isActive() {
    return ACTIVE.includes(this.status);
  }

  /** ¿El paciente todavia puede reprogramar o cancelar? */
  canPatientChange(now = new Date()) {
    return this.isActive && minutesUntil(this.date, this.start, now) >= PATIENT_CHANGE_LIMIT_MIN;
  }

  assertPatientCanChange(now = new Date()) {
    if (!this.isActive) throw new Error('Esta cita ya no se puede modificar');
    if (!this.canPatientChange(now)) throw new Error('Solo puedes cambiar la cita hasta 2 horas antes. Escríbenos por WhatsApp.');
  }

  cancel(reason = null) {
    if (!this.isActive) throw new Error('Esta cita ya no se puede cancelar');
    this.status = 'cancelada';
    this.cancelReason = reason;
  }

  /** Atendida / no asistió (solo cuando la cita ya empezó); confirmada (llamada de confirmacion) */
  setStatus(status, now = new Date()) {
    if (!['confirmada', 'atendida', 'no_asistio'].includes(status)) throw new Error('Estado no permitido');
    if (status === 'confirmada') {
      if (this.status !== 'por_confirmar') throw new Error('Solo se confirman citas por confirmar');
    } else {
      if (!this.isActive && !['atendida', 'no_asistio'].includes(this.status)) throw new Error('Esta cita fue cancelada');
      if (minutesUntil(this.date, this.start, now) > 0) throw new Error('La asistencia se marca cuando la cita ya empezó');
    }
    this.status = status;
  }

  /** Deshacer una marca de asistencia (vuelve a confirmada) */
  undoAttendance() {
    if (!['atendida', 'no_asistio'].includes(this.status)) throw new Error('No hay asistencia que deshacer');
    this.status = 'confirmada';
  }
}

module.exports = Appointment;
module.exports.STATUSES = STATUSES;
module.exports.ACTIVE = ACTIVE;
module.exports.ORIGINS = ORIGINS;
module.exports.PATIENT_CHANGE_LIMIT_MIN = PATIENT_CHANGE_LIMIT_MIN;
