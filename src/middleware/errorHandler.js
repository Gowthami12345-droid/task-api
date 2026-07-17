const logger = require('../config/logger');
const ApiError = require('../utils/ApiError');

// 404 handler for unmatched routes
function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// Converts known error types (Mongoose validation/cast/duplicate key) into ApiError
function normalizeError(err) {
  if (err instanceof ApiError) return err;

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => e.message);
    return new ApiError(400, 'Validation failed', details);
  }

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    return new ApiError(400, `Invalid value for field "${err.path}": ${err.value}`);
  }

  // Mongo duplicate key error
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {}).join(', ');
    return new ApiError(409, `Duplicate value for field: ${field}`);
  }

  return new ApiError(500, err.message || 'Internal Server Error');
}

// Final error-handling middleware (must have 4 args for Express to recognize it)
function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  const apiError = normalizeError(err);

  if (apiError.statusCode >= 500) {
    logger.error(`${req.method} ${req.originalUrl} -> ${apiError.message}\n${err.stack}`);
  } else {
    logger.warn(`${req.method} ${req.originalUrl} -> ${apiError.statusCode} ${apiError.message}`);
  }

  res.status(apiError.statusCode).json({
    success: false,
    message: apiError.message,
    details: apiError.details || undefined
  });
}

module.exports = { notFound, errorHandler };
