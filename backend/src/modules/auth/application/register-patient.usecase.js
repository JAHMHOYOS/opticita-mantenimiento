const bcrypt = require('bcryptjs');
const Account = require('../domain/account.entity');
const { EMAIL_TAKEN } = require('../domain/account.port');
const { signAccessToken } = require('../../../core/auth/access-token');
const { BusinessError } = require('../../../core/http/public-error');

class RegisterPatientUseCase {
  /** @param {import('../domain/account.port')} accountRepository */
  constructor(accountRepository) {
    this.accountRepository = accountRepository;
  }

  /**
   * Registro de paciente (HU-05). Solo crea cuentas de paciente: el rol no viene del cliente.
   * Requiere aceptar el tratamiento de datos (Ley 1581 de 2012). Devuelve la sesión iniciada.
   */
  async execute({ fullName, document, phone, email, password, acceptsData, acceptsPromos }) {
    if (!acceptsData) throw new Error('Debes aceptar la política de tratamiento de datos');
    if (!phone) throw new Error('Escribe tu celular para los recordatorios');
    Account.checkPassword(password);
    const account = new Account({ email, fullName, phone, document, role: 'paciente', acceptsPromos });
    if (await this.accountRepository.findByEmail(account.email)) throw new BusinessError(EMAIL_TAKEN, 409);
    account.passwordHash = await bcrypt.hash(String(password), 10);
    account.createdAt = new Date().toISOString();
    const saved = await this.accountRepository.create(account);
    return { token: signAccessToken(saved.tokenPayload()), user: saved.toPublic() };
  }
}

module.exports = RegisterPatientUseCase;
