const { repositories } = require('../../../core/database/repositories');
const ListProfessionalsUseCase = require('../application/list-professionals.usecase');
const CreateProfessionalUseCase = require('../application/create-professional.usecase');
const UpdateScheduleUseCase = require('../application/update-schedule.usecase');
const AddBlockUseCase = require('../application/add-block.usecase');
const RemoveBlockUseCase = require('../application/remove-block.usecase');
const { sendError } = require('../../../core/http/public-error');

const { professionals, appointments } = repositories();
const listProfessionals = new ListProfessionalsUseCase(professionals);
const createProfessional = new CreateProfessionalUseCase(professionals);
const updateSchedule = new UpdateScheduleUseCase(professionals);
const addBlock = new AddBlockUseCase(professionals, appointments);
const removeBlock = new RemoveBlockUseCase(professionals);

async function listPublic(req, res) {
  try { res.json(await listProfessionals.execute({ isPublic: true })); } catch (err) { sendError(res, err); }
}

async function listAll(req, res) {
  try { res.json(await listProfessionals.execute({ isPublic: false })); } catch (err) { sendError(res, err); }
}

async function getOne(req, res) {
  try { res.json(await listProfessionals.findOne(req.params.id)); } catch (err) { sendError(res, err); }
}

async function create(req, res) {
  try { res.status(201).json(await createProfessional.execute(req.body)); } catch (err) { sendError(res, err); }
}

async function setSchedule(req, res) {
  try { res.json(await updateSchedule.execute(req.params.id, req.body.schedule)); } catch (err) { sendError(res, err); }
}

async function createBlock(req, res) {
  try { res.status(201).json(await addBlock.execute(req.params.id, req.body)); } catch (err) { sendError(res, err); }
}

async function deleteBlock(req, res) {
  try { res.json(await removeBlock.execute(req.params.id, req.params.blockId)); } catch (err) { sendError(res, err); }
}

module.exports = { listPublic, listAll, getOne, create, setSchedule, createBlock, deleteBlock };
