/**
 * Catches anything that falls through the routes (including JSON parse errors)
 * and returns a consistent error shape instead of an HTML stack trace.
 */
function notFoundHandler(req, res, _next) {
  res.status(404).json({ success: false, error: `Route ${req.method} ${req.originalUrl} not found` });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  console.error('[Unhandled error]', err);

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, error: 'Malformed JSON in request body' });
  }

  const status = err.status || 500;
  return res.status(status).json({
    success: false,
    error: err.message || 'Internal server error',
  });
}

module.exports = { notFoundHandler, errorHandler };
