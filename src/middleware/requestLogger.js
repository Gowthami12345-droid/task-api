const morgan = require('morgan');
const logger = require('../config/logger');

// Pipe morgan's HTTP access logs into winston at 'http' level
const stream = {
  write: (message) => logger.http ? logger.http(message.trim()) : logger.info(message.trim())
};

const requestLogger = morgan(
  ':method :url :status :res[content-length] - :response-time ms',
  { stream }
);

module.exports = requestLogger;
