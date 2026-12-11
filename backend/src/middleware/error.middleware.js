export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}
export function errorHandler(err, _req, res, _next) {
  console.error(err);
  if (err?.code === 11000) return res.status(409).json({ message: 'This value is already in use.' });
  if (err?.name === 'ValidationError') return res.status(400).json({ message: err.message });
  res.status(err.status || 500).json({ code: err.code || 'server_error', message: err.message || 'Internal server error.' });
}
