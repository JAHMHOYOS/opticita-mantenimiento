class AccountRepositoryPort {
  async findByEmail(_email) { throw new Error('findByEmail() no implementado'); }
  async findById(_id) { throw new Error('findById() no implementado'); }
  /** Lanza 'EMAIL_TAKEN' si el correo ya existe */
  async create(_account) { throw new Error('create() no implementado'); }
}

module.exports = AccountRepositoryPort;
module.exports.EMAIL_TAKEN = 'Ya existe una cuenta con ese correo. Ingresa o recupera tu contraseña.';
