const { validateBlock } = require('../domain/block');
const { overlaps } = require('../../appointments/domain/availability');
const { toMinutes, today, to12h } = require('../../../core/time/clinic-time');
const { BusinessError } = require('../../../core/http/public-error');

class AddBlockUseCase {
  /**
   * @param {import('../domain/professional.port')} professionalRepository
   * @param {import('../../appointments/domain/appointment.port')} appointmentRepository
   */
  constructor(professionalRepository, appointmentRepository) {
    this.professionalRepository = professionalRepository;
    this.appointmentRepository = appointmentRepository;
  }

  /**
   * Bloquea un rango de horas. Si ya hay citas activas en ese rango NO se bloquea:
   * primero hay que reprogramarlas o cancelarlas (avisando al paciente).
   */
  async execute(id, data) {
    if (!(await this.professionalRepository.findById(id))) throw new BusinessError('Profesional no encontrado', 404);
    const block = validateBlock(data);
    if (block.date < today()) throw new Error('No se puede bloquear una fecha pasada');
    const busy = await this.appointmentRepository.listBusy(Number(id), block.date);
    const clash = busy.filter((b) => overlaps(toMinutes(block.start), toMinutes(block.end), toMinutes(b.start), toMinutes(b.end)));
    if (clash.length) {
      const horas = clash.map((c) => to12h(c.start)).join(', ');
      throw new BusinessError(`Hay ${clash.length} cita(s) en ese rango (${horas}). Reprográmalas antes de bloquear.`, 409);
    }
    return this.professionalRepository.addBlock(Number(id), block);
  }
}

module.exports = AddBlockUseCase;
