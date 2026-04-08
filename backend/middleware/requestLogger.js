const SENSITIVE_KEYS = new Set([
  'password',
  'temporary_password',
  'pan',
  'cvv',
  'token',
  'jwt',
  'authorization',
  'secret',
  'key_value',
]);

function redact(value) {
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((item) => redact(item));
  const out = {};
  for (const [k, v] of Object.entries(value)) {
    if (SENSITIVE_KEYS.has(k.toLowerCase())) {
      out[k] = '[REDACTED]';
    } else if (v && typeof v === 'object') {
      out[k] = redact(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

export function requestBodyLogger(req, res, next) {
  if (process.env.NODE_ENV !== 'production') {
    const snapshot = {
      method: req.method,
      path: req.path,
      body: redact(req.body),
      query: redact(req.query),
    };
    console.log('[ShieldPay request]', JSON.stringify(snapshot));
  }
  next();
}
