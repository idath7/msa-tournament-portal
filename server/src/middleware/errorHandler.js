'use strict';

function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err && err.name === 'ZodError') {
    return res.status(400).json({
      error: err.issues.map((i) => `${i.path.join('.') || 'input'}: ${i.message}`).join('; ')
    });
  }

  if (err && err.code === '23505') {
    return res.status(409).json({
      error: 'Data duplikat — nama atau kode tersebut sudah digunakan.'
    });
  }

  if (err && err.code === '22P02') {
    return res.status(400).json({
      error: 'Format ID atau parameter tidak valid.'
    });
  }

  if (err && err.name === 'MulterError') {
    return res.status(400).json({
      error: err.code === 'LIMIT_FILE_SIZE' ? 'Ukuran file melebihi batas maksimal.' : err.message
    });
  }

  const status = err.status || err.statusCode || 500;
  if (status >= 500) {
    console.error('[API Error]', err);
  }
  return res.status(status).json({
    error: err.message || 'Terjadi kesalahan pada server.'
  });
}

module.exports = { errorHandler };
