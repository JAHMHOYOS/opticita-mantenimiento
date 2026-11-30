const { BusinessError } = require('../../../core/http/public-error');

class RemoveBlockUseCase {
  /** @param {import('../domain/professional.port')} professionalRepository */
  constructor(professionalRepository) {
    this.professionalRepository = professionalRepository;
  }

  async execute(id, blockId) {
    const removed = await this.professionalRepository.removeBlock(Number(id), Number(blockId));
    if (!removed) throw new BusinessError('Bloqueo no encontrado', 404);
    return { ok: true };
  }
}

module.exports = RemoveBlockUseCase;
