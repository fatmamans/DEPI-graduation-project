import fs from 'node:fs';

const envPath = process.argv[2] || '.env';
if (!fs.existsSync(envPath)) {
  console.error(`Missing ${envPath}. Copy .env.deploy.example to .env first.`);
  process.exit(1);
}

const raw = fs.readFileSync(envPath, 'utf8');
const values = new Map();
for (const line of raw.split(/\r?\n/)) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) continue;
  const index = trimmed.indexOf('=');
  if (index < 1) continue;
  values.set(trimmed.slice(0, index).trim(), trimmed.slice(index + 1).trim());
}

const errors = [];
const warnings = [];
const required = ['JWT_SECRET'];
for (const key of required) if (!values.get(key)) errors.push(`${key} is required.`);
const jwtSecret = values.get('JWT_SECRET') || '';
if (jwtSecret.length < 32) errors.push('JWT_SECRET must contain at least 32 characters.');
if (/^(replace|change|your|example|placeholder)|placeholder|change[-_ ]?me|replace[-_ ]?me/i.test(jwtSecret)) {
  errors.push('JWT_SECRET still contains a placeholder value. Generate a unique random secret before deployment.');
}

const isHttps = (key) => {
  const value = values.get(key);
  if (!value) return false;
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
};
for (const key of ['CLIENT_URL', 'CLIENT_APP_URL', 'SITE_URL']) {
  const value = values.get(key);
  if (value && !/^https?:\/\//i.test(value)) errors.push(`${key} must be an absolute HTTP(S) URL.`);
}
if (values.get('NODE_ENV') === 'production') {
  for (const key of ['CLIENT_URL', 'CLIENT_APP_URL', 'SITE_URL']) {
    if (values.get(key) && !isHttps(key)) warnings.push(`${key} should use HTTPS in production.`);
  }
}

const providerPairs = [
  ['EMAIL_API_KEY', 'EMAIL_FROM', 'Email verification, password recovery and notification delivery'],
  ['AI_API_KEY', 'AI_MODEL', 'AI-powered generation'],
  ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET', 'Stripe billing and webhook verification'],
];
for (const [a, b, feature] of providerPairs) {
  if (Boolean(values.get(a)) !== Boolean(values.get(b))) warnings.push(`${feature} is only partially configured (${a}, ${b}).`);
  if (!values.get(a) && !values.get(b)) warnings.push(`${feature} is disabled until provider credentials are configured.`);
}

if (errors.length) {
  console.error('Deployment preflight failed:');
  for (const item of errors) console.error(`- ${item}`);
  process.exitCode = 1;
} else {
  console.log(`Deployment preflight passed for ${envPath}.`);
}
for (const item of warnings) console.warn(`Warning: ${item}`);
console.log('This check validates configuration only; it does not connect to MongoDB or external providers.');
