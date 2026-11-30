const { availableSlots } = require('../domain/availability');
const { slotsFor, BOOKING_HORIZON_DAYS } = require('./slot-finder');
const { loadServiceAndProfessional, professionalsFor } = require('./context');
const { partsOf, toMinutes, addDays, to12h } = require('../../../core/time/clinic-time');
const { BusinessError } = require('../../../core/http/public-error');

class GetAvailabilityUseCase {
  constructor(serviceRepository, professionalRepository, appointmentRepository) {
    this.serviceRepository = serviceRepository;
    this.professionalRepository = professionalRepository;
    this.appointmentRepository = appointmentRepository;
  }

  /** Profesionales candidatos: el elegido o todos los que hacen el servicio ("cualquiera") */
  async candidates(serviceId, professionalId, forPatient) {
    if (professionalId && professionalId !== 'any') {
      const { service, professional } = await loadServiceAndProfessional({
        serviceRepository: this.serviceRepository, professionalRepository: this.professionalRepository, serviceId, professionalId, forPatient,
      });
      return { service, pros: [professional] };
    }
    const service = await this.serviceRepository.findById(serviceId);
    if (!service || (forPatient && !service.visible)) throw new BusinessError('Servicio no disponible', 404);
    return { service, pros: await professionalsFor(service, this.professionalRepository) };
  }

  /**
   * Horas libres de un día (paso 3 del agendamiento).
   * Con "cualquier profesional" cada hora se asigna al que tenga menos citas ese día.
   * @returns {{ date, slots: { time, label, professionalId, professionalName }[] }}
   */
  async execute({ serviceId, professionalId, date, exceptId = null, forPatient = true }) {
    const { service, pros } = await this.candidates(serviceId, professionalId, forPatient);
    const byTime = new Map();
    for (const professional of pros) {
      const load = (await this.appointmentRepository.listBusy(professional.id, date, exceptId)).length;
      const slots = await slotsFor({ service, professional, date, appointmentRepository: this.appointmentRepository, exceptId });
      for (const time of slots) {
        const prev = byTime.get(time);
        if (!prev || load < prev.load) byTime.set(time, { time, label: to12h(time), professionalId: professional.id, professionalName: professional.fullName, load });
      }
    }
    const slots = [...byTime.values()].sort((a, b) => a.time.localeCompare(b.time)).map(({ load, ...s }) => s);
    return { date, durationMin: service.durationMin, slots };
  }

  /**
   * Calendario: cuantas horas libres hay cada día (para pintar días con y sin cupo).
   * Una consulta por profesional para todo el rango, no una por día.
   */
  async calendar({ serviceId, professionalId, from, days = 35, forPatient = true }) {
    const { service, pros } = await this.candidates(serviceId, professionalId, forPatient);
    const n = partsOf();
    const start = from && from > n.date ? from : n.date;
    const last = addDays(n.date, BOOKING_HORIZON_DAYS);
    const span = Math.min(Number(days) || 35, 62);
    const end = addDays(start, span - 1);
    const busyByPro = new Map();
    for (const p of pros) busyByPro.set(p.id, await this.appointmentRepository.listBusyRange(p.id, start, end));

    const result = [];
    for (let i = 0; i < span; i += 1) {
      const date = addDays(start, i);
      const times = new Set();
      if (date <= last) {
        for (const p of pros) {
          const busy = busyByPro.get(p.id).filter((b) => b.date === date);
          availableSlots({
            date, durationMin: service.durationMin, schedule: p.schedule, blocks: p.blocks, busy,
            nowMin: date === n.date ? toMinutes(n.time) : null,
          }).forEach((t) => times.add(t));
        }
      }
      result.push({ date, free: times.size });
    }
    return result;
  }
}

module.exports = GetAvailabilityUseCase;
