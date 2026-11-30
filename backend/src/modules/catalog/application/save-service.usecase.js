const Service = require('../domain/service.entity');
const { BusinessError } = require('../../../core/http/public-error');

class SaveServiceUseCase {
  /**
   * @param {import('../domain/service.port')} serviceRepository
   * @param {import('../../professionals/domain/professional.port')} professionalRepository
   */
  constructor(serviceRepository, professionalRepository) {
    this.serviceRepository = serviceRepository;
    this.professionalRepository = professionalRepository;
  }

  /** Crea (sin id) o actualiza (con id) un servicio (HU-07) */
  async execute(id, data) {
    const service = new Service({ ...data, id: id ? Number(id) : null });
    for (const profId of service.professionalIds) {
      if (!(await this.professionalRepository.findById(profId))) throw new Error('Uno de los profesionales elegidos no existe');
    }
    if (!id) return this.serviceRepository.create(service);
    if (!(await this.serviceRepository.findById(id))) throw new BusinessError('Servicio no encontrado', 404);
    return this.serviceRepository.update(service);
  }
}

module.exports = SaveServiceUseCase;
