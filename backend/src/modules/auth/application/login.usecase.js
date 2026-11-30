const bcrypt = require('bcryptjs');
const { signAccessToken } = require('../../../core/auth/access-token');
const { BusinessError } = require('../../../core/http/public-error');

// Hash de relleno: si el correo no existe se compara igual, asi la respuesta tarda lo mismo
const DUMMY_HASH = bcrypt.hashSync('no-es-una-cuenta', 10);
const INVALID = 'Correo o contraseña incorrectos';

class LoginUseCase {
  /** @param {import('../domain/account.port')} accountRepository */
  constructor(accountRepository) {
    this.accountRepository = accountRepository;
  }

  /** Un solo ingreso; el rol sale de la cuenta (paciente, profesional o admin) */
  async execute({ email, password }) {
    if (!email || !password) throw new Error('Escribe tu correo y tu contraseña');
    const account = await this.accountRepository.findByEmail(String(email).trim().toLowerCase());
    const ok = await bcrypt.compare(String(password), account ? account.passwordHash : DUMMY_HASH);
    if (!account || !ok) throw new BusinessError(INVALID, 401);
    return { token: signAccessToken(account.tokenPayload()), user: account.toPublic() };
  }
}

module.exports = LoginUseCase;
