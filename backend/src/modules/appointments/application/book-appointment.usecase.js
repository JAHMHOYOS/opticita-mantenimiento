const Appointment = require('../domain/appointment.entity');
const { SLOT_TAKEN } = require('../domain/appointment.port');
const { slotsFor } = require('./slot-finder');
const { loadServiceAndProfessional, professionalsFor, lookups, present } = require('./context');
const { BusinessError } = require('../../../core/http/public-error');

const STAFF_ORIGINS = ['telefono', 'presencial'];

class BookAppointmentUseCase {
  constructor(serviceRepository, professionalRepository, appointmentRepository, accountRepository) {
    this.serviceRepository = serviceRepository;
    this.professionalRepository = professionalRepository;
    this.appointmentRepository = appointmentRepository;
    this.accountRepository = accountRepository;
  }

  /**
   * Agenda una cita (HU-01..HU-04 y cita telefónica HU-09).
   * - Paciente: los datos salen de su cuenta; la cita queda confirmada y "en linea".
   * - Admin / profesional: registra la cita de alguien que llamo o llego a la óptica.
   * La hora se vuelve a validar contra la disponibilidad real y se guarda de forma atomica.
   */
  async execute(user, data) {
    const isPatient = user.role === 'paciente';
    if (!data || !data.serviceId || !data.date || !data.start) throw new Error('Elige servicio, fecha y hora');

    let patient;
    if (isPatient) {
      const account = await this.accountRepository.findById(user.sub);
      if (!account) throw new BusinessError('Tu sesión ya no es válida. Ingresa de nuevo.', 401);
      patient = { patientId: account.id, patientName: account.fullName, patientPhone: account.phone, origin: 'en_linea' };
    } else {
      const name = String(data.patientName || '').trim();
      const phone = String(data.patientPhone || '').replace(/\D/g, '');
      if (name.length < 3) throw new Error('Escribe el nombre del paciente');
      if (!/^3\d{9}$/.test(phone)) throw new Error('El celular debe tener 10 dígitos y empezar por 3');
      patient = { patientId: null, patientName: name, patientPhone: phone, origin: STAFF_ORIGINS.includes(data.origin) ? data.origin : 'telefono' };
    }

    // Profesional: el elegido o, con "cualquiera", el primero que tenga libre esa hora
    let professionalId = data.professionalId;
    if (user.role === 'profesional') professionalId = user.professionalId;
    const service = await this.serviceRepository.findById(data.serviceId);
    if (!service || (isPatient && !service.visible)) throw new BusinessError('Servicio no disponible', 404);
    const pros = professionalId && professionalId !== 'any'
      ? [(await loadServiceAndProfessional({ serviceRepository: this.serviceRepository, professionalRepository: this.professionalRepository, serviceId: service.id, professionalId, forPatient: isPatient })).professional]
      : await professionalsFor(service, this.professionalRepository);

    let chosen = null;
    for (const professional of pros) {
      const slots = await slotsFor({ service, professional, date: data.date, appointmentRepository: this.appointmentRepository });
      if (slots.includes(data.start)) { chosen = professional; break; }
    }
    if (!chosen) throw new BusinessError(SLOT_TAKEN, 409);

    const appt = Appointment.fromBooking({
      service,
      date: data.date,
      start: data.start,
      professionalId: chosen.id,
      ...patient,
      reason: String(data.reason || '').trim().slice(0, 80),
      notes: String(data.notes || '').trim(),
      status: 'confirmada',
      reminderEmail: data.reminderEmail !== false,
      reminderWhatsapp: Boolean(data.reminderWhatsapp),
      createdAt: new Date().toISOString(),
    });
    const saved = await this.appointmentRepository.createIfFree(appt);
    return present(saved, await lookups(this.serviceRepository, this.professionalRepository));
  }
}

module.exports = BookAppointmentUseCase;
