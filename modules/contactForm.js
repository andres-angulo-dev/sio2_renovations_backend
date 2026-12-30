// Rules applied to the text fields of both contact forms, before anything is sent.

// Longest text accepted per field, in characters. Generous on purpose: the limits stop
// abuse, they must never get in the way of a real request.
const MAX_LENGTHS = {
  lastName: 100,
  firstName: 100,
  company: 150,
  email: 254, // longest address the mail standards allow
  phone: 40,
  requestType: 150,
  typeWork: 1000, // several choices joined by commas
  startDate: 100,
  address: 300,
  message: 10000,
};

// The only field where line breaks are kept
const MULTILINE_FIELDS = ['message'];

// One plain address. Quotes, commas and spaces are not allowed before the @: a quoted
// part can hide a list of recipients ("a",victim@x.com,"b"@y.com), each of whom would
// then receive the acknowledgment.
const EMAIL_PATTERN = /^[^\s<>()[\]\\.,;:@"]+(\.[^\s<>()[\]\\.,;:@"]+)*@([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/;

// Shown to the visitor by the site, hence in French
const ERRORS = {
  missing: 'Un champ obligatoire est vide ou incorrect.',
  tooLong: 'Un des champs contient trop de texte.',
  email: "L'adresse e-mail n'est pas valide.",
};

/**
 * Cleans one text: no spaces around it and, outside the message, everything on one line.
 * @param {string} field - field name
 * @param {string} value - text received
 * @returns {string} cleaned text
 */
function cleanText(field, value) {
  const singleLine = MULTILINE_FIELDS.includes(field) ? value : value.replace(/[\r\n\t]+/g, ' ');
  return singleLine.trim();
}

/**
 * Checks and cleans the text fields of a contact form.
 * @param {object} body - request body, never trusted
 * @param {{ fields: string[], required: string[] }} form - fields the form may contain,
 *   and those it cannot do without; any other field received is ignored
 * @returns {{ data: object } | { error: string }} the cleaned fields (always texts, empty
 *   when absent), or the reason of the refusal
 */
function validateContactForm(body, { fields, required }) {
  const received = fields.map((field) => [field, body?.[field] ?? '']);

  // A list or an object instead of a text never comes from the site
  if (received.some(([, value]) => typeof value !== 'string')) return { error: ERRORS.missing };
  if (received.some(([field, value]) => value.length > MAX_LENGTHS[field])) return { error: ERRORS.tooLong };

  const data = Object.fromEntries(received.map(([field, value]) => [field, cleanText(field, value)]));
  if (required.some((field) => data[field] === '')) return { error: ERRORS.missing };
  if (!EMAIL_PATTERN.test(data.email)) return { error: ERRORS.email };

  return { data };
}

module.exports = { validateContactForm };
