const Professional = require('../domain/professional.entity');

class CreateProfessionalUseCase {
  /** @param {import('../domain/professional.port')} professionalRepository */
  constructor(professionalRepository) {
    this.professionalRepository = professionalRepository;
  }

  async execute(data) {
    const professional = new Professional({ ...data, id: null, blocks: [] });
    return this.professionalRepository.create(professional);
  }
}

module.exports = CreateProfessionalUseCase;
