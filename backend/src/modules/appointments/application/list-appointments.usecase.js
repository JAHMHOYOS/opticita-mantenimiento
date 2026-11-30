const { lookups, present } = require('./context');
const { today, addDays, mondayOf, minutesUntil } = require('../../../core/time/clinic-time');

class ListAppointmentsUseCase {
  constructor(serviceRepository, professionalRepository, appointmentRepository) {
    this.serviceRepository = serviceRepository;
    this.professionalRepository = professionalRepository;
    this.appointmentRepository = appointmentRepository;
  }

  /** "Mis citas" del paciente: proximas (activas y por venir) e historial */
  async mine(user) {
    const now = new Date();
    const idx = await lookups(this.serviceRepository, this.professionalRepository);
    const list = (await this.appointmentRepository.listByPatient(Number(user.sub))).map((a) => present(a, idx, now));
    const isUpcoming = (a) => a.isActive && minutesUntil(a.date, a.end, now) > 0;
    const key = (a) => `${a.date} ${a.start}`;
    return {
      upcoming: list.filter(isUpcoming).sort((a, b) => key(a).localeCompare(key(b))),
      history: list.filter((a) => !isUpcoming(a)).sort((a, b) => key(b).localeCompare(key(a))),
    };
  }

  /**
   * Agenda del panel. El profesional solo ve la suya (aunque pida otra).
   * Sin fechas: la semana actual.
   */
  async agenda(user, { from, to, professionalId, status } = {}) {
    const start = /^\d{4}-\d{2}-\d{2}$/.test(from || '') ? from : mondayOf(today());
    let end = /^\d{4}-\d{2}-\d{2}$/.test(to || '') ? to : addDays(start, 6);
    if (end < start) end = start;
    if (end > addDays(start, 92)) end = addDays(start, 92); // maximo un trimestre por consulta
    const profId = user.role === 'profesional' ? Number(user.professionalId) : (professionalId ? Number(professionalId) : null);

    const idx = await lookups(this.serviceRepository, this.professionalRepository);
    let list = await this.appointmentRepository.listAgenda({ from: start, to: end, professionalId: profId });
    if (status) list = list.filter((a) => a.status === status);
    return { from: start, to: end, appointments: list.map((a) => present(a, idx)) };
  }
}

module.exports = ListAppointmentsUseCase;
