const { repositories } = require('../../../core/database/repositories');
const GetAvailabilityUseCase = require('../application/get-availability.usecase');
const BookAppointmentUseCase = require('../application/book-appointment.usecase');
const ChangeAppointmentUseCase = require('../application/change-appointment.usecase');
const ListAppointmentsUseCase = require('../application/list-appointments.usecase');
const { sendError } = require('../../../core/http/public-error');

const { services, professionals, appointments, accounts } = repositories();
const getAvailability = new GetAvailabilityUseCase(services, professionals, appointments);
const bookAppointment = new BookAppointmentUseCase(services, professionals, appointments, accounts);
const changeAppointment = new ChangeAppointmentUseCase(services, professionals, appointments);
const listAppointments = new ListAppointmentsUseCase(services, professionals, appointments);

/** GET /availability?serviceId=1&professionalId=any&date=2026-11-20 */
async function availability(req, res) {
  try {
    const { serviceId, professionalId, date, exceptId } = req.query;
    res.json(await getAvailability.execute({ serviceId: Number(serviceId), professionalId, date, exceptId: exceptId ? Number(exceptId) : null }));
  } catch (err) { sendError(res, err); }
}

/** GET /calendar?serviceId=1&professionalId=any&from=2026-11-01&days=35 */
async function calendar(req, res) {
  try {
    const { serviceId, professionalId, from, days } = req.query;
    res.json(await getAvailability.calendar({ serviceId: Number(serviceId), professionalId, from, days }));
  } catch (err) { sendError(res, err); }
}

async function book(req, res) {
  try { res.status(201).json(await bookAppointment.execute(req.user, req.body)); } catch (err) { sendError(res, err); }
}

async function mine(req, res) {
  try { res.json(await listAppointments.mine(req.user)); } catch (err) { sendError(res, err); }
}

async function agenda(req, res) {
  try { res.json(await listAppointments.agenda(req.user, req.query)); } catch (err) { sendError(res, err); }
}

async function reschedule(req, res) {
  try { res.json(await changeAppointment.reschedule(req.user, req.params.id, req.body)); } catch (err) { sendError(res, err); }
}

async function cancel(req, res) {
  try { res.json(await changeAppointment.cancel(req.user, req.params.id, req.body.reason)); } catch (err) { sendError(res, err); }
}

async function setStatus(req, res) {
  try { res.json(await changeAppointment.setStatus(req.user, req.params.id, req.body.status)); } catch (err) { sendError(res, err); }
}

module.exports = { availability, calendar, book, mine, agenda, reschedule, cancel, setStatus };
