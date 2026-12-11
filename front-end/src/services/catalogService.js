import { apiRequest } from '../lib/api.js';

export async function listTemplates() { const data = await apiRequest('/catalog/templates'); return data.templates || []; }
export async function listPlans() { const data = await apiRequest('/catalog/plans'); return data.plans || []; }
export async function getMyPlan() { const data = await apiRequest('/catalog/me'); return data.plan; }
export async function listMyPayments() { const data = await apiRequest('/billing/payments'); return data.payments || []; }
