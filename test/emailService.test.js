// Checks who the e-mails of the contact forms claim to come from.
// The mail provider refuses any message whose From address is not the
// authenticated mailbox. Every message therefore leaves from that mailbox, and
// Reply-To says where an answer goes: to the visitor for a form, to the company
// inbox for an acknowledgment.

const test = require('node:test');
const assert = require('node:assert/strict');
const { stubTransporter } = require('./helpers/stubTransporter');

// Two different addresses on purpose: the mail provider compares From with the
// mailbox the server logs in with, not with the inbox that receives the forms.
const LOGIN_MAILBOX = 'login@company.test';
const INBOX_ADDRESS = 'inbox@company.test';
const VISITOR_ADDRESS = 'visitor@example.org';

process.env.MAIL_USERNAME = LOGIN_MAILBOX;
process.env.MAIL = INBOX_ADDRESS;
process.env.COMPANY = 'Company';

// This stub returns the message fields as JSON and sends nothing: enough to check
// the addresses. The real header lines are checked in emailHeaders.test.js.
stubTransporter({ jsonTransport: true });

const {
  sendCustomerContactEmail,
  sendPartnerContactEmail,
  sendAcknowledgmentEmail,
} = require('../services/emailService');

/**
 * Sends a form through the stub transporter and returns the built message.
 * @param {Function} send - one of the service's sending functions
 * @param {object} data - form fields
 * @returns {Promise<object>} the message as nodemailer would have sent it
 */
async function buildMessage(send, data) {
  const info = await send(data);
  return JSON.parse(info.message);
}

const visitor = {
  lastName: 'Martin',
  firstName: 'Anne',
  email: VISITOR_ADDRESS,
  message: 'Hello',
  requestType: 'Quote',
};

for (const [formName, send] of [
  ['customer', sendCustomerContactEmail],
  ['partner', sendPartnerContactEmail],
]) {
  test(`${formName} form: From is the mailbox the server logs in with, To stays the company inbox`, async () => {
    const message = await buildMessage(send, visitor);
    assert.equal(message.from.address, LOGIN_MAILBOX);
    assert.equal(message.to[0].address, INBOX_ADDRESS);
  });

  test(`${formName} form: Reply-To is the visitor's address`, async () => {
    const message = await buildMessage(send, visitor);
    assert.equal(message.replyTo[0].address, VISITOR_ADDRESS);
  });

  test(`${formName} form: the visitor's name stays visible as the sender name`, async () => {
    const message = await buildMessage(send, visitor);
    assert.match(message.from.name, /Martin/);
  });

  test(`${formName} form: a name with quotes cannot change the From address`, async () => {
    const message = await buildMessage(send, { ...visitor, lastName: 'Eve" <eve@evil.test>' });
    assert.equal(message.from.address, LOGIN_MAILBOX);
  });

  test(`${formName} form: a name with quotes cannot change the Reply-To address`, async () => {
    const message = await buildMessage(send, { ...visitor, lastName: 'Eve" <eve@evil.test>' });
    assert.deepEqual(message.replyTo.map((entry) => entry.address), [VISITOR_ADDRESS]);
  });
}

// The acknowledgment goes the other way, from the company to the visitor. The mail
// provider's rule is about who sends, so it covers this message too.
// The request decides which template is used: a customer request carries a request
// type, a partner request does not.
const acknowledgedRequests = {
  customer: visitor,
  partner: { ...visitor, requestType: undefined },
};

for (const [formName, request] of Object.entries(acknowledgedRequests)) {
  test(`acknowledgment of a ${formName} request: sent under the company name from the mailbox the server logs in with`, async () => {
    const message = await buildMessage(sendAcknowledgmentEmail, request);
    assert.equal(message.from.address, LOGIN_MAILBOX);
    assert.equal(message.from.name, 'Company');
  });

  test(`acknowledgment of a ${formName} request: a reply reaches the inbox that receives the forms`, async () => {
    const message = await buildMessage(sendAcknowledgmentEmail, request);
    // A message without Reply-To must fail the comparison, not crash the test
    const replyAddresses = (message.replyTo || []).map((entry) => entry.address);
    assert.deepEqual(replyAddresses, [INBOX_ADDRESS]);
  });
}
