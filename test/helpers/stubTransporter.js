const nodemailer = require('nodemailer');

/**
 * Replaces the module holding the real SMTP transporter with an offline nodemailer
 * transport, so that a test never opens a connection and needs no credentials.
 * Call it once, before the e-mail service is required for the first time: the service
 * keeps the transporter it found when it was loaded.
 * @param {object} transportOptions - nodemailer transport options:
 *   { jsonTransport: true } returns the message fields as JSON,
 *   { streamTransport: true, buffer: true } builds the real message, headers included
 * @returns {object} the stub transporter now seen by the service
 * @throws {Error} when the transporter module is already loaded: it is then too late
 */
function stubTransporter(transportOptions) {
  // require.resolve gives the exact cache key Node uses, without running the module
  const configPath = require.resolve('../../config/emailConfig');
  // Already in the cache means too late: either the real transporter was created (it
  // connects to the mail server), or a first stub is in place and the service keeps a
  // reference to it. Stop the test run here rather than leave it on the wrong one.
  if (require.cache[configPath]) {
    throw new Error(
      'stubTransporter() must run once, before anything requires config/emailConfig or the e-mail service'
    );
  }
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
