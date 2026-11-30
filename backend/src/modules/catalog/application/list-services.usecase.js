class ListServicesUseCase {
  /** @param {import('../domain/service.port')} serviceRepository */
  constructor(serviceRepository) {
    this.serviceRepository = serviceRepository;
  }

  /** La vitrina solo ve los visibles; el panel los ve todos */
  async execute({ onlyVisible = true } = {}) {
    return this.serviceRepository.listAll({ onlyVisible });
  }
}

module.exports = ListServicesUseCase;
