// Checks the two form routes from the outside, the way the site (or a program that
// skips the site) calls them: a real HTTP request goes in, and the messages that would
// leave are inspected. Nothing is sent.

const test = require('node:test');
const assert = require('node:assert/strict');
const { stubTransporter } = require('./helpers/stubTransporter');

const INBOX_ADDRESS = 'inbox@company.test';
const VISITOR_ADDRESS = 'visitor@example.org';
// A request left without an answer must fail its test, not block the whole run
const ANSWER_DELAY_MS = 3000;

process.env.MAIL_USERNAME = 'login@company.test';
process.env.MAIL = INBOX_ADDRESS;
process.env.COMPANY = 'Company';

const transporter = stubTransporter({ jsonTransport: true });

// Keep every message handed to the mail library, as it would have been sent
let sentMessages = [];
const originalSendMail = transporter.sendMail.bind(transporter);
transporter.sendMail = async (options) => {
  const info = await originalSendMail(options);
  sentMessages = [...sentMessages, JSON.parse(info.message)];
  return info;
};

const app = require('../app');

let server;
let baseUrl;

test.before(async () => {
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});
test.after(() => {
  server.close();
  server.closeAllConnections();
});
test.beforeEach(() => {
  sentMessages = [];
});

const validFields = {
  lastName: 'Martin',
  firstName: 'Anne',
  email: VISITOR_ADDRESS,
  message: 'Hello',
  requestType: 'Quote',
};

/**
 * Sends the customer form (multipart, like the site).
 * @param {object} fields - values that replace or complete the valid ones
 * @param {{ name: string, content: Buffer, type?: string }[]} files - uploaded files
 * @returns {Promise<{ status: number, body: object }>} the server's answer
 */
async function postCustomerForm(fields = {}, files = []) {
  const form = new FormData();
  for (const [key, value] of Object.entries({ ...validFields, ...fields })) form.append(key, value);
  for (const file of files) form.append('files', new Blob([file.content], { type: file.type }), file.name);
  const response = await fetch(`${baseUrl}/contact/send_customer_email`, {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(ANSWER_DELAY_MS),
  });
  return { status: response.status, body: await response.json() };
}

/**
 * Sends the partner form (JSON, like the site).
 * @param {object} fields - values that replace or complete the valid ones
 * @returns {Promise<{ status: number, body: object }>} the server's answer
 */
async function postPartnerForm(fields = {}) {
  const { requestType, ...partnerFields } = validFields;
  const response = await fetch(`${baseUrl}/contact/send_partner_email`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...partnerFields, ...fields }),
    signal: AbortSignal.timeout(ANSWER_DELAY_MS),
  });
  return { status: response.status, body: await response.json() };
}

/** @returns {object|undefined} the message addressed to the visitor, if any */
const acknowledgment = () => sentMessages.find((message) => message.to[0].address !== INBOX_ADDRESS);

const forms = [
  ['customer', postCustomerForm],
  ['partner', postPartnerForm],
];

// --- Text typed by the visitor -------------------------------------------------

const HTML_PAYLOAD = '<a href="http://e.test">x</a><img src=y>';

for (const [formName, post] of forms) {
  const typedFields = ['lastName', 'firstName', 'message'];
  if (formName === 'customer') typedFields.push('requestType', 'typeWork', 'startDate', 'address');

  for (const field of typedFields) {
    test(`${formName} form: HTML typed in "${field}" is shown as text in the acknowledgment`, async () => {
      await post({ [field]: HTML_PAYLOAD });
      const { html } = acknowledgment();
      assert.ok(!html.includes('<a href="http://e.test"'), 'a link typed by the visitor is live');
      assert.ok(!html.includes('<img src=y'), 'an image typed by the visitor is live');
      assert.ok(html.includes('&lt;a href=&quot;http://e.test&quot;&gt;x&lt;/a&gt;'), 'the text typed is missing');
    });
  }
}

// --- Form fields ------------------------------------------------------------------

/**
 * Checks that a form was turned down with a reason the site can display, and that
 * nothing left. The site shows the reason only when the HTTP status is 200.
 * @param {{ status: number, body: object }} answer - the server's answer
 */
function assertRefused(answer) {
  assert.equal(answer.status, 200);
  assert.equal(answer.body.result, false);
  assert.equal(typeof answer.body.error, 'string');
  assert.deepEqual(sentMessages, []);
}

for (const [formName, post] of forms) {
  test(`${formName} form: a valid request reaches the company and is acknowledged`, async () => {
    const answer = await post();
    assert.equal(answer.body.result, true);
    assert.deepEqual(sentMessages.map((message) => message.to[0].address), [INBOX_ADDRESS, VISITOR_ADDRESS]);
  });

  test(`${formName} form: a long but honest message is accepted whole`, async () => {
    const message = 'é'.repeat(9000);
    const answer = await post({ message });
    assert.equal(answer.body.result, true);
    assert.ok(sentMessages[0].text.includes(message));
  });

  test(`${formName} form: an oversized message is refused`, async () => {
    assertRefused(await post({ message: 'a'.repeat(10001) }));
  });

  test(`${formName} form: an oversized name is refused`, async () => {
    assertRefused(await post({ lastName: 'a'.repeat(101) }));
  });

  test(`${formName} form: a blank required field is refused`, async () => {
    assertRefused(await post({ message: '   ' }));
  });

  test(`${formName} form: an address hiding several recipients is refused`, async () => {
    assertRefused(await post({ email: '"a",victim@example.net,"b"@example.org' }));
  });

  test(`${formName} form: a refusal by the mail server does not reveal its details`, async (t) => {
    const workingSendMail = transporter.sendMail;
    t.after(() => { transporter.sendMail = workingSendMail; });
    t.mock.method(console, 'error', () => {});
    transporter.sendMail = async () => { throw new Error('535 login@company.test rejected'); };
    const answer = await post();
    assert.equal(answer.status, 500);
    assert.ok(!JSON.stringify(answer.body).includes('535'));
  });
}

for (const [label, value] of [['list', ['Martin']], ['object', { toString: 1 }], ['number', 12]]) {
  test(`partner form: a name sent as a ${label} is refused`, async () => {
    assertRefused(await postPartnerForm({ lastName: value }));
  });
}

test('partner form: an e-mail address sent as a list is refused', async () => {
  assertRefused(await postPartnerForm({ email: [VISITOR_ADDRESS] }));
});

test('customer form: details left empty by the visitor do not show "undefined"', async () => {
  await postCustomerForm();
  assert.ok(!acknowledgment().html.includes('undefined'));
  assert.ok(!sentMessages[0].text.includes('undefined'));
});

// --- Uploaded files -----------------------------------------------------------------

/** @returns {Buffer} the start of a video or iPhone photo file of the given kind */
const isoMedia = (brand) => Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from(`ftyp${brand}`), Buffer.alloc(12)]);

// First bytes of each kind of file: they say what a file is, whatever its name claims
const acceptedFiles = [
  ['photo.jpg', 'image/jpeg', Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 74, 70, 73, 70, 0, 1])],
  ['plan.png', 'image/png', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13])],
  ['photo.webp', 'image/webp', Buffer.from('RIFF\0\0\0\0WEBPVP8 ')],
  ['anim.gif', 'image/gif', Buffer.from('GIF89a\0\0\0\0\0\0')],
  ['iphone.heic', 'image/heic', isoMedia('heic')],
  ['photo.avif', 'image/avif', isoMedia('avif')],
  ['visite.mp4', 'video/mp4', isoMedia('isom')],
  ['visite.mov', 'video/quicktime', isoMedia('qt  ')],
];

for (const [name, type, content] of acceptedFiles) {
  test(`customer form: ${name} reaches the company and comes back in the acknowledgment`, async () => {
    // The site gives no type for its files: the server must find it by itself
    const answer = await postCustomerForm({}, [{ name, content }]);
    assert.equal(answer.body.result, true);
    assert.equal(sentMessages.length, 2);
    for (const message of sentMessages) {
      const [attachment] = message.attachments;
      assert.equal(attachment.filename, name);
      assert.equal(attachment.contentType, type);
      assert.deepEqual(Buffer.from(attachment.content, 'base64'), content);
    }
  });
}

const jpeg = acceptedFiles[0][2];

for (const [label, content] of [
  ['a program', Buffer.from('MZ\x90\0\x03\0\0\0\x04\0\0\0\xff\xff', 'latin1')],
  ['a web page', Buffer.from('<html><script>alert(1)</script></html>')],
  ['an SVG drawing (it can carry a script)', Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>')],
  ['an empty file', Buffer.alloc(0)],
]) {
  test(`customer form: ${label} renamed to .jpg is refused, even next to a real photo`, async () => {
    assertRefused(await postCustomerForm({}, [
      { name: 'real.jpg', content: jpeg },
      { name: 'photo.jpg', content, type: 'image/jpeg' },
    ]));
  });
}

test('customer form: a real photo named like a program loses that name', async () => {
  await postCustomerForm({}, [{ name: 'facture.exe', content: jpeg, type: 'application/x-msdownload' }]);
  const [attachment] = sentMessages[0].attachments;
  assert.equal(attachment.filename, 'facture.jpg');
  assert.equal(attachment.contentType, 'image/jpeg');
});

test('customer form: too many files are refused with a reason', async () => {
  const files = Array.from({ length: 21 }, (_, index) => ({ name: `${index}.jpg`, content: jpeg }));
  assertRefused(await postCustomerForm({}, files));
});

test('customer form: a file over the size limit is refused with a reason', async () => {
  const content = Buffer.concat([jpeg, Buffer.alloc(4.5 * 1024 * 1024)]);
  assertRefused(await postCustomerForm({}, [{ name: 'big.jpg', content }]));
});

test('customer form: a file name keeps its accents and loses its path', async () => {
  await postCustomerForm({}, [{ name: '../été à Paris.JPEG', content: jpeg }]);
  assert.equal(sentMessages[0].attachments[0].filename, 'été à Paris.jpeg');
});

// --- E-mail received by the company ---------------------------------------------------

/** @returns {object|undefined} the message addressed to the company, if any */
const companyMessage = () => sentMessages.find((message) => message.to[0].address === INBOX_ADDRESS);

for (const [formName, post] of forms) {
  const typedFields = ['lastName', 'firstName', 'company', 'phone', 'message'];
  if (formName === 'customer') typedFields.push('requestType', 'typeWork', 'startDate', 'address');

  for (const field of typedFields) {
    test(`${formName} form: HTML typed in "${field}" is shown as text to the company`, async () => {
      await post({ [field]: HTML_PAYLOAD });
      const { html } = companyMessage();
      assert.ok(!html.includes('<a href="http://e.test"'), 'a link typed by the visitor is live');
      assert.ok(!html.includes('<img src=y'), 'an image typed by the visitor is live');
      assert.ok(html.includes('&lt;a href=&quot;http://e.test&quot;&gt;x&lt;/a&gt;'), 'the text typed is missing');
    });
  }

  test(`${formName} form: every detail reaches the company, in the HTML and in the plain text`, async () => {
    const details = { company: 'Acme', phone: '0600000000', message: 'First line\nSecond line' };
    if (formName === 'customer') Object.assign(details, { typeWork: 'Walls,Floor', startDate: 'March', address: 'Paris' });
    await post(details);
    const { html, text } = companyMessage();
    const expected = ['Martin', 'Anne', VISITOR_ADDRESS, 'Acme', '0600000000', 'First line', 'Second line'];
    if (formName === 'customer') expected.push('Quote', 'Walls, Floor', 'March', 'Paris');
    for (const value of expected) {
      assert.ok(html.includes(value), `missing in the HTML: ${value}`);
      assert.ok(text.includes(value), `missing in the plain text: ${value}`);
    }
  });
}

test('the subject says which form was used and who wrote', async () => {
  await postCustomerForm();
  assert.equal(companyMessage().subject, 'Nouvelle demande client - Anne Martin : Quote');
  sentMessages = [];
  await postPartnerForm({ firstName: '' });
  assert.equal(companyMessage().subject, 'Nouvelle demande partenaire - Martin');
});
