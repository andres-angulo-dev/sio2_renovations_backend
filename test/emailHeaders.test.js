// Checks the contact e-mails as they are really built for the mail server.
// The JSON stub used in emailService.test.js stops before the header lines are
// encoded, so a value that breaks the real message goes unnoticed there.

const test = require('node:test');
const assert = require('node:assert/strict');
const { stubTransporter } = require('./helpers/stubTransporter');

const LOGIN_MAILBOX = 'login@company.test';

process.env.MAIL_USERNAME = LOGIN_MAILBOX;
process.env.MAIL = 'inbox@company.test';
process.env.COMPANY = 'Company';

// This stub builds the complete message in memory and sends nothing.
stubTransporter({ streamTransport: true, buffer: true });

const { sendCustomerContactEmail, sendPartnerContactEmail } = require('../services/emailService');

/**
 * Sends a form through the stub transporter and returns the header lines of the
 * message that would go to the mail server.
 * @param {Function} send - one of the service's sending functions
 * @param {object} data - form fields
 * @returns {Promise<string[]>} one entry per header, folded lines kept together
 */
async function buildHeaderLines(send, data) {
  const info = await send(data);
  const [headerBlock] = info.message.toString().split(/\r?\n\r?\n/);
  // A header continues on the next line when that line starts with a space
  return headerBlock.split(/\r?\n(?=\S)/);
}

const visitor = {
  lastName: 'Martin',
  firstName: 'Anne',
  email: 'visitor@example.org',
  message: 'Hello',
  requestType: 'Quote',
};

for (const [formName, send] of [
  ['customer', sendCustomerContactEmail],
  ['partner', sendPartnerContactEmail],
]) {
  test(`${formName} form: a name sent as a list does not stop the message`, async () => {
    const headerLines = await buildHeaderLines(send, { ...visitor, lastName: ['Martin', 'Durand'] });
    const fromLine = headerLines.find((line) => /^from:/i.test(line));
    assert.ok(fromLine.endsWith(`<${LOGIN_MAILBOX}>`), `unexpected From header: ${fromLine}`);
  });

  test(`${formName} form: a name with a line break cannot add a header`, async () => {
    const headerLines = await buildHeaderLines(send, { ...visitor, lastName: 'Eve\r\nBcc: evil@evil.test' });
    const injectedLines = headerLines.filter((line) => /^bcc:/i.test(line));
    assert.deepEqual(injectedLines, []);
  });
}
