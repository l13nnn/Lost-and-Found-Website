const multer = require('multer');
const { errorResponse } = require('../utils/response');

const notFoundHandler = (req, res, next) => {
  return errorResponse(res, `Route ${req.method} ${req.originalUrl} not found`, null, 404);
};

const errorHandler = (err, req, res, next) => {
  console.error('Unhandled Error:', err);

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return errorResponse(res, 'File too large. Maximum allowed size is 5MB.', null, 400);
    }
    return errorResponse(res, `File upload error: ${err.message}`, null, 400);
  }

  if (err.message && err.message.includes('Invalid file type')) {
    return errorResponse(res, err.message, null, 400);
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return errorResponse(res, 'Invalid JSON payload structure.', null, 400);
  }

  if (err.code === 'ER_ROW_IS_REFERENCED_2') {
    return errorResponse(
      res,
      'Cannot delete record because it is referenced by other data.',
      null,
      409
    );
  }

  const statusCode = err.statusCode || 500;
  const message =
    process.env.NODE_ENV === 'production' && statusCode === 500
      ? 'Internal server error'
      : err.message || 'Internal server error';

  return errorResponse(res, message, null, statusCode);
};

module.exports = {
  notFoundHandler,
  errorHandler
};