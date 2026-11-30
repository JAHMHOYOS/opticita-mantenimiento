class AppointmentRepositoryPort {
  async findById(_id) { throw new Error('findById() no implementado'); }
  /** Citas activas de un profesional en una fecha: [{ start, end }] */
  async listBusy(_professionalId, _date, _exceptId) { throw new Error('listBusy() no implementado'); }
  /** Citas activas de un profesional entre dos fechas (para el calendario) */
  async listBusyRange(_professionalId, _from, _to) { throw new Error('listBusyRange() no implementado'); }
  /**
   * Guarda la cita SOLO si el horario sigue libre (en una transaccion o de forma atomica).
   * Si otro paciente lo tomo un instante antes, lanza el error de horario ocupado.
   */
  async createIfFree(_appointment) { throw new Error('createIfFree() no implementado'); }
  /** Mueve la cita a otra fecha/hora SOLO si el nuevo horario está libre */
  async rescheduleIfFree(_appointment) { throw new Error('rescheduleIfFree() no implementado'); }
  async updateStatus(_appointment) { throw new Error('updateStatus() no implementado'); }
  async listByPatient(_patientId) { throw new Error('listByPatient() no implementado'); }
  /** Agenda con filtros: { from, to, professionalId } */
  async listAgenda(_filters) { throw new Error('listAgenda() no implementado'); }
}

module.exports = AppointmentRepositoryPort;
module.exports.SLOT_TAKEN = 'Ese horario acaba de ser ocupado. Elige otra hora.';
