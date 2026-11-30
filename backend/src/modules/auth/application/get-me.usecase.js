const { BusinessError } = require('../../../core/http/public-error');

class GetMeUseCase {
  /** @param {import('../domain/account.port')} accountRepository */
  constructor(accountRepository) {
    this.accountRepository = accountRepository;
  }

  async execute(user) {
    const account = await this.accountRepository.findById(user.sub);
    if (!account) throw new BusinessError('Tu sesión ya no es válida. Ingresa de nuevo.', 401);
    return account.toPublic();
  }
}

module.exports = GetMeUseCase;
