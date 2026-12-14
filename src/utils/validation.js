import { HttpError } from './errors.js';

const fail = (message) => {
  throw new HttpError(400, message);
};

export function requireFields(body, fields) {
  const missing = fields.filter(
    (f) => body[f] === undefined || body[f] === null || body[f] === ''
  );
  if (missing.length > 0) fail(`Champs obligatoires : ${missing.join(', ')}`);
}

export function positiveInt(value, field) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) fail(`${field} doit Ãªtre un entier positif`);
  return n;
}

export function parseDay(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) fail('date doit Ãªtre au format AAAA-MM-JJ');
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) fail('date invalide');
  return date;
}
