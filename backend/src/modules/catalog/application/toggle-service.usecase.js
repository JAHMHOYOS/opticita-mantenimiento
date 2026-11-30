const { BusinessError } = require('../../../core/http/public-error');

class ToggleServiceUseCase {
  /** @param {import('../domain/service.port')} serviceRepository */
  constructor(serviceRepository) {
    this.serviceRepository = serviceRepository;
  }

  /** Ocultar no borra: las citas ya agendadas se conservan */
  async execute(id, visible) {
    if (!(await this.serviceRepository.findById(id))) throw new BusinessError('Servicio no encontrado', 404);
    return this.serviceRepository.setVisible(Number(id), Boolean(visible));
  }
}

module.exports = ToggleServiceUseCase;
