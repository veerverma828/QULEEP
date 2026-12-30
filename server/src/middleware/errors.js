import multer from 'multer';

export function notFound(_req, res) {
  res.status(404).json({ error: 'Not found' });
}

// Express recognises error handlers by their four arguments.
export function errorHandler(error, _req, res, _next) {
  let status = error.status || 500;
  if (error instanceof multer.MulterError) status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
  if (error.name === 'ValidationError' || error.name === 'CastError') status = 400;
  if (status === 500) console.error(error);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong on the server.' : error.message });
}
