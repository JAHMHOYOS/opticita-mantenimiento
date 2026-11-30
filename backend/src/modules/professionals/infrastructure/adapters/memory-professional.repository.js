const ProfessionalRepositoryPort = require('../../domain/professional.port');
const Professional = require('../../domain/professional.entity');
const { store, nextId } = require('../../../../core/database/memory-store');
const { today } = require('../../../../core/time/clinic-time');

// Solo se muestran los bloqueos de hoy en adelante
const toEntity = (row) => new Professional({ ...row, blocks: row.blocks.filter((b) => b.date >= today()) });

class MemoryProfessionalRepository extends ProfessionalRepositoryPort {
  async listAll({ onlyActive = true } = {}) {
    return store.professionals.filter((p) => !onlyActive || p.active).map(toEntity);
  }

  async findById(id) {
    const row = store.professionals.find((p) => p.id === Number(id));
    return row ? toEntity(row) : null;
  }

  async create(professional) {
    const row = { ...professional, id: nextId('professionals'), blocks: [] };
    store.professionals.push(row);
    return toEntity(row);
  }

  async updateSchedule(id, schedule) {
    const row = store.professionals.find((p) => p.id === id);
    row.schedule = schedule;
    return toEntity(row);
  }

  async addBlock(id, block) {
    const row = store.professionals.find((p) => p.id === id);
    const created = { id: nextId('blocks'), ...block };
    row.blocks.push(created);
    return created;
  }

  async removeBlock(id, blockId) {
    const row = store.professionals.find((p) => p.id === id);
    if (!row) return false;
    const before = row.blocks.length;
    row.blocks = row.blocks.filter((b) => b.id !== blockId);
    return row.blocks.length < before;
  }
}

module.exports = MemoryProfessionalRepository;
