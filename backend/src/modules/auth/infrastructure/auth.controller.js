const { repositories } = require('../../../core/database/repositories');
const RegisterPatientUseCase = require('../application/register-patient.usecase');
const LoginUseCase = require('../application/login.usecase');
const GetMeUseCase = require('../application/get-me.usecase');
const { sendError } = require('../../../core/http/public-error');

const { accounts } = repositories();
const registerPatient = new RegisterPatientUseCase(accounts);
const login = new LoginUseCase(accounts);
const getMe = new GetMeUseCase(accounts);

async function register(req, res) {
  try { res.status(201).json(await registerPatient.execute(req.body || {})); } catch (err) { sendError(res, err); }
}

async function signIn(req, res) {
  try { res.json(await login.execute(req.body || {})); } catch (err) { sendError(res, err); }
}

async function me(req, res) {
  try { res.json(await getMe.execute(req.user)); } catch (err) { sendError(res, err); }
}

module.exports = { register, signIn, me };
