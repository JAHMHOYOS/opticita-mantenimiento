const { buildReport, toCsv } = require('../domain/report');
const { lookups, present } = require('../../appointments/application/context');
const { today, addDays } = require('../../../core/time/clinic-time');

class GetReportUseCase {
  /**
   * Reutiliza el puerto de citas: el informe no tiene tablas propias.
   * @param {import('../../appointments/domain/appointment.port')} appointmentRepository
   */
  constructor(serviceRepository, professionalRepository, appointmentRepository) {
    this.serviceRepository = serviceRepository;
    this.professionalRepository = professionalRepository;
    this.appointmentRepository = appointmentRepository;
  }

  /** Periodo por defecto: las últimas 5 semanas hasta hoy */
  range({ from, to }) {
    const iso = /^\d{4}-\d{2}-\d{2}$/;
    const end = iso.test(to || '') ? to : today();
    let start = iso.test(from || '') ? from : addDays(end, -34);
    if (start > end) start = end;
    if (start < addDays(end, -366)) start = addDays(end, -366);
    return { from: start, to: end };
  }

  async load(user, query) {
    const { from, to } = this.range(query);
    const professionalId = user.role === 'profesional' ? Number(user.professionalId) : (query.professionalId ? Number(query.professionalId) : null);
    const idx = await lookups(this.serviceRepository, this.professionalRepository);
    const list = (await this.appointmentRepository.listAgenda({ from, to, professionalId })).map((a) => present(a, idx));
    return { from, to, list };
  }

  async execute(user, query = {}) {
    const { from, to, list } = await this.load(user, query);
    return buildReport(list, { from, to });
  }

  async csv(user, query = {}) {
    const { from, to, list } = await this.load(user, query);
    return { filename: `opticita-citas-${from}-a-${to}.csv`, content: toCsv(list) };
  }
}

module.exports = GetReportUseCase;
