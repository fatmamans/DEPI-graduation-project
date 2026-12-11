import { generatePortfolioContent, parseCvText } from '../services/ai.service.js';
export async function generate(req, res, next) {
  try { return res.json(await generatePortfolioContent(req.user, req.body || {})); }
  catch (error) { return next(error); }
}
export async function parseCv(req, res, next) {
  try { return res.json(await parseCvText(req.user, req.body?.text, req.body?.lang)); }
  catch (error) { return next(error); }
}
