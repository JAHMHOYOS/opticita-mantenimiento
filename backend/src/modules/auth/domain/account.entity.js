const ROLES = ['paciente', 'profesional', 'admin'];

/**
 * Cuenta de acceso. Un solo inicio de sesión para todos: el rol se detecta al ingresar
 * (mejora de la prueba de usabilidad: se quito el selector "Ingresar como").
 */
class Account {
  constructor({ id = null, email, passwordHash = null, role = 'paciente', fullName, phone = '', document = '', professionalId = null, acceptsPromos = false, createdAt = null }) {
    this.id = id;
    this.email = String(email || '').trim().toLowerCase();
    this.passwordHash = passwordHash;
    this.role = role;
    this.fullName = String(fullName || '').trim();
    this.phone = String(phone || '').replace(/\D/g, '');
    this.document = String(document || '').replace(/\D/g, '');
    this.professionalId = professionalId ? Number(professionalId) : null;
    this.acceptsPromos = Boolean(acceptsPromos);
    this.createdAt = createdAt;
    this.validate();
  }

  validate() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(this.email)) throw new Error('Escribe un correo válido');
    if (!ROLES.includes(this.role)) throw new Error('Rol inválido');
    if (this.fullName.length < 3) throw new Error('Escribe tu nombre completo');
    if (this.fullName.length > 80) throw new Error('El nombre no puede superar 80 caracteres');
    if (this.phone && !/^3\d{9}$/.test(this.phone)) throw new Error('El celular debe tener 10 dígitos y empezar por 3');
    if (this.document && !/^\d{6,10}$/.test(this.document)) throw new Error('El documento debe tener entre 6 y 10 dígitos');
    if (this.role === 'profesional' && !this.professionalId) throw new Error('La cuenta de profesional requiere su ficha');
  }

  /** Regla de contraseña: 8 o más caracteres, una mayúscula, un número y un símbolo */
  static checkPassword(password) {
    const p = String(password || '');
    const missing = [];
    if (p.length < 8) missing.push('8 caracteres');
    if (!/[A-Z]/.test(p)) missing.push('una mayúscula');
    if (!/\d/.test(p)) missing.push('un número');
    if (!/[^A-Za-z0-9]/.test(p)) missing.push('un símbolo');
    if (missing.length) throw new Error(`La contraseña necesita ${missing.join(', ')}`);
  }

  /** Lo que viaja en el token */
  tokenPayload() {
    return { sub: this.id, role: this.role, name: this.fullName, ...(this.professionalId && { professionalId: this.professionalId }) };
  }

  /** Nunca se devuelve el hash */
  toPublic() {
    const { passwordHash, ...rest } = this;
    return rest;
  }
}

module.exports = Account;
module.exports.ROLES = ROLES;
