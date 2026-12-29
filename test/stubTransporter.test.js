// Checks the safety net of the test helper itself. A stub installed after the e-mail
// service is loaded would leave the service on the transporter it found first: the
// real one, which connects to the mail server, if nothing was stubbed before.

const test = require('node:test');
const assert = require('node:assert/strict');
const { stubTransporter } = require('./helpers/stubTransporter');

test('the stub refuses to be installed once the e-mail service is loaded', () => {
  // First installation, in the right order: the service loads on the offline stub.
  // It stands for whatever transporter the service found first, the real one included:
  // the helper cannot tell them apart, it only sees that the module is already loaded.
  stubTransporter({ jsonTransport: true });
  require('../services/emailService');

  // The helper's own refusal is expected, not any error raised on the way
  assert.throws(() => stubTransporter({ jsonTransport: true }), {
    name: 'Error',
    message: /must run once/,
  });
});
