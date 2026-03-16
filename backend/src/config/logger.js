import winston from 'winston';

/**
 * Create Winston logger instance
 */
function createLogger() {
  const logLevel = process.env.LOG_LEVEL || 'info';

  const logger = winston.createLogger({
    level: logLevel,
    format: winston.format.combine(
      winston.format.timestamp(),
      winston.format.errors({ stack: true }),
      winston.format.json()
    ),
    defaultMeta: { service: 'tamperguard-backend' },
    transports: [
      // Console transport
      new winston.transports.Console({
        format: winston.format.combine(
          winston.format.colorize(),
          winston.format.printf(({ timestamp, level, message, ...meta }) => {
            let metaStr = '';
            if (Object.keys(meta).length > 0 && meta.service !== 'tamperguard-backend') {
              metaStr = ' ' + JSON.stringify(meta);
            }
            return `${timestamp} [${level}]: ${message}${metaStr}`;
          })
        )
      }),
      // File transport for errors
      new winston.transports.File({
        filename: 'logs/error.log',
        level: 'error',
        maxsize: 5242880, // 5MB
        maxFiles: 5
      }),
      // File transport for all logs
      new winston.transports.File({
        filename: 'logs/combined.log',
        maxsize: 5242880, // 5MB
        maxFiles: 5
      })
    ]
  });

  return logger;
}

export default createLogger;
