const AppointmentRepositoryPort = require('../../domain/appointment.port');
const { SLOT_TAKEN } = require('../../domain/appointment.port');
const Appointment = require('../../domain/appointment.entity');
const { overlaps } = require('../../domain/availability');
const { store, nextId } = require('../../../../core/database/memory-store');
const { toMinutes } = require('../../../../core/time/clinic-time');
const { BusinessError } = require('../../../../core/http/public-error');

const ACTIVE = Appointment.ACTIVE;
const toEntity = (row) => new Appointment({ ...row });
const byTime = (a, b) => `${a.date} ${a.start}`.localeCompare(`${b.date} ${b.start}`);

/**
 * Node ejecuta este código en un solo hilo y aqui no hay await entre la verificacion y el
 * guardado: la comprobacion "está libre -> guardar" es atomica. En MySQL eso lo da la transaccion.
 */
function clashes(appt, exceptId = null) {
  return store.appointments.some((a) => a.professionalId === appt.professionalId && a.date === appt.date
    && ACTIVE.includes(a.status) && a.id !== exceptId
    && overlaps(toMinutes(appt.start), toMinutes(appt.end), toMinutes(a.start), toMinutes(a.end)));
}

class MemoryAppointmentRepository extends AppointmentRepositoryPort {
  async findById(id) {
    const row = store.appointments.find((a) => a.id === Number(id));
    return row ? toEntity(row) : null;
  }

  async listBusy(professionalId, date, exceptId = null) {
    return store.appointments
      .filter((a) => a.professionalId === Number(professionalId) && a.date === date && ACTIVE.includes(a.status) && a.id !== Number(exceptId))
      .map(({ start, end }) => ({ start, end }));
  }

  async listBusyRange(professionalId, from, to) {
    return store.appointments
      .filter((a) => a.professionalId === Number(professionalId) && a.date >= from && a.date <= to && ACTIVE.includes(a.status))
      .map(({ date, start, end }) => ({ date, start, end }));
  }

  async createIfFree(appt) {
    if (clashes(appt)) throw new BusinessError(SLOT_TAKEN, 409);
    const id = nextId('appointments');
    const row = { ...appt, id, code: Appointment.codeFor(id) };
    store.appointments.push(row);
    return toEntity(row);
  }

  async rescheduleIfFree(appt) {
    if (clashes(appt, appt.id)) throw new BusinessError(SLOT_TAKEN, 409);
    const row = store.appointments.find((a) => a.id === appt.id);
    Object.assign(row, { date: appt.date, start: appt.start, end: appt.end, professionalId: appt.professionalId });
    return toEntity(row);
  }

  async updateStatus(appt) {
    const row = store.appointments.find((a) => a.id === appt.id);
    Object.assign(row, { status: appt.status, cancelReason: appt.cancelReason });
    return toEntity(row);
  }

  async listByPatient(patientId) {
    return store.appointments.filter((a) => a.patientId === Number(patientId)).map(toEntity);
  }

  async listAgenda({ from, to, professionalId = null }) {
    return store.appointments
      .filter((a) => a.date >= from && a.date <= to && (!professionalId || a.professionalId === Number(professionalId)))
      .sort(byTime)
      .map(toEntity);
  }
}

module.exports = MemoryAppointmentRepository;
