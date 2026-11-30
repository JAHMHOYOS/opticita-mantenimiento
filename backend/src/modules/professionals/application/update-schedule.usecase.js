const { validateSchedule } = require('../../appointments/domain/availability');
const { BusinessError } = require('../../../core/http/public-error');

class UpdateScheduleUseCase {
  /** @param {import('../domain/professional.port')} professionalRepository */
  constructor(professionalRepository) {
    this.professionalRepository = professionalRepository;
  }

  /**
   * Cambia el horario semanal. Las citas ya agendadas se conservan; el cambio aplica
   * a las horas que se ofrecen de aqui en adelante.
   */
  async execute(id, schedule) {
    if (!(await this.professionalRepository.findById(id))) throw new BusinessError('Profesional no encontrado', 404);
    const clean = validateSchedule((schedule || []).map((s) => ({ weekday: Number(s.weekday), start: s.start, end: s.end })));
    return this.professionalRepository.updateSchedule(Number(id), clean);
  }
}

module.exports = UpdateScheduleUseCase;
