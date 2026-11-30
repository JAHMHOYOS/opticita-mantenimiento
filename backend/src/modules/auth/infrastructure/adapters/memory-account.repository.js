const AccountRepositoryPort = require('../../domain/account.port');
const { EMAIL_TAKEN } = require('../../domain/account.port');
const Account = require('../../domain/account.entity');
const { store, nextId } = require('../../../../core/database/memory-store');
const { BusinessError } = require('../../../../core/http/public-error');

const toEntity = (row) => new Account({ ...row });

class MemoryAccountRepository extends AccountRepositoryPort {
  async findByEmail(email) {
    const row = store.accounts.find((a) => a.email === String(email).toLowerCase());
    return row ? toEntity(row) : null;
  }

  async findById(id) {
    const row = store.accounts.find((a) => a.id === Number(id));
    return row ? toEntity(row) : null;
  }

  async create(account) {
    if (store.accounts.some((a) => a.email === account.email)) throw new BusinessError(EMAIL_TAKEN, 409);
    const row = { ...account, id: nextId('accounts') };
    store.accounts.push(row);
    return toEntity(row);
  }
}

module.exports = MemoryAccountRepository;
