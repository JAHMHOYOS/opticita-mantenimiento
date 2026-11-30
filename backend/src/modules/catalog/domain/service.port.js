class ServiceRepositoryPort {
  /** { onlyVisible } */
  async listAll(_filters) { throw new Error('listAll() no implementado'); }
  async findById(_id) { throw new Error('findById() no implementado'); }
  async create(_service) { throw new Error('create() no implementado'); }
  async update(_service) { throw new Error('update() no implementado'); }
  async setVisible(_id, _visible) { throw new Error('setVisible() no implementado'); }
}

module.exports = ServiceRepositoryPort;
