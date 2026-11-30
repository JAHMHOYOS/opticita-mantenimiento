const { repositories } = require('../../../core/database/repositories');
const ListServicesUseCase = require('../application/list-services.usecase');
const SaveServiceUseCase = require('../application/save-service.usecase');
const ToggleServiceUseCase = require('../application/toggle-service.usecase');
const { sendError } = require('../../../core/http/public-error');

const { services, professionals } = repositories();
const listServices = new ListServicesUseCase(services);
const saveService = new SaveServiceUseCase(services, professionals);
const toggleService = new ToggleServiceUseCase(services);

async function listPublic(req, res) {
  try { res.json(await listServices.execute({ onlyVisible: true })); } catch (err) { sendError(res, err); }
}

async function listAll(req, res) {
  try { res.json(await listServices.execute({ onlyVisible: false })); } catch (err) { sendError(res, err); }
}

async function create(req, res) {
  try { res.status(201).json(await saveService.execute(null, req.body)); } catch (err) { sendError(res, err); }
}

async function update(req, res) {
  try { res.json(await saveService.execute(req.params.id, req.body)); } catch (err) { sendError(res, err); }
}

async function toggle(req, res) {
  try { res.json(await toggleService.execute(req.params.id, req.body.visible)); } catch (err) { sendError(res, err); }
}

module.exports = { listPublic, listAll, create, update, toggle };
