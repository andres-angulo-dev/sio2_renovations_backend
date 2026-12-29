const nodemailer = require('nodemailer');

/**
 * Replaces the module holding the real SMTP transporter with an offline nodemailer
 * transport, so that a test never opens a connection and needs no credentials.
 * Call it before the e-mail service is required for the first time: the service
 * keeps the transporter it found when it was loaded.
 * @param {object} transportOptions - nodemailer transport options:
 *   { jsonTransport: true } returns the message fields as JSON,
 *   { streamTransport: true, buffer: true } builds the real message, headers included
 * @returns {object} the stub transporter now seen by the service
 */
function stubTransporter(transportOptions) {
  // require.resolve gives the exact cache key Node uses, without running the module
  const configPath = require.resolve('../../config/emailConfig');
  const transporter = nodemailer.createTransport(transportOptions);
  require.cache[configPath] = {
    id: configPath,
    filename: configPath,
    loaded: true,
    exports: transporter,
  };
  return transporter;
}

module.exports = { stubTransporter };
