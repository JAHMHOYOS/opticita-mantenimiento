const { BusinessError } = require('../../../core/http/public-error');
const { to12h } = require('../../../core/time/clinic-time');

/**
 * Utilidades compartidas por los casos de uso de citas:
 * cargar servicio/profesional validos y "presentar" la cita con nombres y horas legibles.
 */
async function loadServiceAndProfessional({ serviceRepository, professionalRepository, serviceId, professionalId, forPatient }) {
  const service = await serviceRepository.findById(serviceId);
  if (!service || (forPatient && !service.visible)) throw new BusinessError('Servicio no disponible', 404);
  const professional = await professionalRepository.findById(professionalId);
  if (!professional || !professional.active) throw new BusinessError('Profesional no disponible', 404);
  if (!service.offeredBy(professional.id)) throw new Error(`${professional.fullName} no atiende ${service.name}`);
  return { service, professional };
}

/** Profesionales activos que ofrecen el servicio (para "cualquier profesional") */
async function professionalsFor(service, professionalRepository) {
  const all = await professionalRepository.listAll({ onlyActive: true });
  return all.filter((p) => service.offeredBy(p.id));
}

/** Indices por id para presentar listas sin consultar uno a uno */
async function lookups(serviceRepository, professionalRepository) {
  const [services, professionals] = await Promise.all([
    serviceRepository.listAll({ onlyVisible: false }),
    professionalRepository.listAll({ onlyActive: false }),
  ]);
  return {
    services: new Map(services.map((s) => [s.id, s])),
    professionals: new Map(professionals.map((p) => [p.id, p])),
  };
}

function present(appt, { services, professionals }, now = new Date()) {
  const s = services.get(appt.serviceId);
  const p = professionals.get(appt.professionalId);
  return {
    ...appt,
    serviceName: s ? s.name : 'Servicio',
    durationMin: s ? s.durationMin : null,
    price: s ? s.price : null,
    professionalName: p ? p.fullName : 'Profesional',
    professionalColor: p ? p.color : '#0F766E',
    startLabel: to12h(appt.start),
    endLabel: to12h(appt.end),
    isActive: appt.isActive,
    canPatientChange: appt.canPatientChange(now),
  };
}

/** Quien puede tocar la cita: el paciente duenio, el profesional de la cita o el admin */
function assertCanAccess(user, appt) {
  if (user.role === 'admin') return;
  if (user.role === 'profesional' && Number(user.professionalId) === appt.professionalId) return;
  if (user.role === 'paciente' && Number(user.sub) === appt.patientId) return;
  throw new BusinessError('Cita no encontrada', 404); // no revela que la cita existe
}

module.exports = { loadServiceAndProfessional, professionalsFor, lookups, present, assertCanAccess };
