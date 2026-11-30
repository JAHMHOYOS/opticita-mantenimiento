class ProfessionalRepositoryPort {
  /** { onlyActive } */
  async listAll(_filters) { throw new Error('listAll() no implementado'); }
  async findById(_id) { throw new Error('findById() no implementado'); }
  async create(_professional) { throw new Error('create() no implementado'); }
  async updateSchedule(_id, _schedule) { throw new Error('updateSchedule() no implementado'); }
  /** Devuelve el bloqueo creado con su id */
  async addBlock(_id, _block) { throw new Error('addBlock() no implementado'); }
  /** Devuelve true si existia */
  async removeBlock(_id, _blockId) { throw new Error('removeBlock() no implementado'); }
}

module.exports = ProfessionalRepositoryPort;
