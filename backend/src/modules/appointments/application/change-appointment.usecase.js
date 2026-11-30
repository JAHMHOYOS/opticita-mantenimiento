const { SLOT_TAKEN } = require('../domain/appointment.port');
const { toMinutes, fromMinutes } = require('../../../core/time/clinic-time');
const { slotsFor } = require('./slot-finder');
const { lookups, present, assertCanAccess } = require('./context');
const { BusinessError } = require('../../../core/http/public-error');

/**
 * Cambios sobre una cita existente: reprogramar, cancelar, marcar estado y deshacer.
 * El paciente solo puede reprogramar o cancelar hasta 2 horas antes (RF-09);
 * el personal de la óptica puede hacerlo en cualquier momento.
 */
class ChangeAppointmentUseCase {
  constructor(serviceRepository, professionalRepository, appointmentRepository) {
    this.serviceRepository = serviceRepository;
    this.professionalRepository = professionalRepository;
    this.appointmentRepository = appointmentRepository;
  }

  async load(user, id) {
    const appt = await this.appointmentRepository.findById(id);
    if (!appt) throw new BusinessError('Cita no encontrada', 404);
    assertCanAccess(user, appt);
    return appt;
  }

  async done(appt) {
    return present(appt, await lookups(this.serviceRepository, this.professionalRepository));
  }

  /** Reprogramar: misma cita (mismo código), nueva fecha y hora con el mismo profesional */
  async reschedule(user, id, { date, start } = {}) {
    const appt = await this.load(user, id);
    if (user.role === 'paciente') appt.assertPatientCanChange();
    else if (!appt.isActive) throw new Error('Esta cita ya no se puede modificar');

    const service = await this.serviceRepository.findById(appt.serviceId);
    const professional = await this.professionalRepository.findById(appt.professionalId);
    const slots = await slotsFor({ service, professional, date, appointmentRepository: this.appointmentRepository, exceptId: appt.id });
    if (!slots.includes(start)) throw new BusinessError(SLOT_TAKEN, 409);

    appt.date = date;
    appt.start = start;
    appt.end = fromMinutes(toMinutes(start) + service.durationMin);
    appt.validate();
    return this.done(await this.appointmentRepository.rescheduleIfFree(appt));
  }

  async cancel(user, id, reason) {
    const appt = await this.load(user, id);
    if (user.role === 'paciente') appt.assertPatientCanChange();
    appt.cancel(String(reason || '').trim().slice(0, 120) || (user.role === 'paciente' ? 'Cancelada por el paciente' : 'Cancelada por la óptica'));
    return this.done(await this.appointmentRepository.updateStatus(appt));
  }

  /** confirmada | atendida | no_asistio | deshacer (HU-10) */
  async setStatus(user, id, status) {
    if (user.role === 'paciente') throw new BusinessError('No tienes permiso para esta acción', 403);
    const appt = await this.load(user, id);
    if (status === 'deshacer') appt.undoAttendance();
    else appt.setStatus(status);
    return this.done(await this.appointmentRepository.updateStatus(appt));
  }
}

module.exports = ChangeAppointmentUseCase;
