const ServiceRepositoryPort = require('../../domain/service.port');
const Service = require('../../domain/service.entity');
const { store, nextId } = require('../../../../core/database/memory-store');

const toEntity = (row) => new Service({ ...row });

class MemoryServiceRepository extends ServiceRepositoryPort {
  async listAll({ onlyVisible = true } = {}) {
    return store.services.filter((s) => !onlyVisible || s.visible).map(toEntity);
  }

  async findById(id) {
    const row = store.services.find((s) => s.id === Number(id));
    return row ? toEntity(row) : null;
  }

  async create(service) {
    const row = { ...service, id: nextId('services') };
    store.services.push(row);
    return toEntity(row);
  }

  async update(service) {
    const row = store.services.find((s) => s.id === service.id);
    Object.assign(row, { ...service });
    return toEntity(row);
  }

  async setVisible(id, visible) {
    const row = store.services.find((s) => s.id === id);
    row.visible = visible;
    return toEntity(row);
  }
}

module.exports = MemoryServiceRepository;
