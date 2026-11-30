const { repositories } = require('../../../core/database/repositories');
const GetReportUseCase = require('../application/get-report.usecase');
const { sendError } = require('../../../core/http/public-error');

const { services, professionals, appointments } = repositories();
const getReport = new GetReportUseCase(services, professionals, appointments);

async function summary(req, res) {
  try { res.json(await getReport.execute(req.user, req.query)); } catch (err) { sendError(res, err); }
}

async function exportCsv(req, res) {
  try {
    const { filename, content } = await getReport.csv(req.user, req.query);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(content);
  } catch (err) { sendError(res, err); }
}

module.exports = { summary, exportCsv };
