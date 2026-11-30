const { BusinessError } = require('../../../core/http/public-error');

class ListProfessionalsUseCase {
  /** @param {import('../domain/professional.port')} professionalRepository */
  constructor(professionalRepository) {
    this.professionalRepository = professionalRepository;
  }

  /** Publico: solo nombre, titulo y especialidad. Panel: todo (horario y bloqueos). */
  async execute({ isPublic = true } = {}) {
    const list = await this.professionalRepository.listAll({ onlyActive: isPublic });
    return isPublic ? list.map((p) => p.toPublic()) : list;
  }

  async findOne(id) {
    const p = await this.professionalRepository.findById(id);
    if (!p) throw new BusinessError('Profesional no encontrado', 404);
    return p;
  }
}

module.exports = ListProfessionalsUseCase;
