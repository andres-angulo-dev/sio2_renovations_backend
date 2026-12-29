const transporter = require('../config/emailConfig');
const { buildPartnerTemplate } = require('../services/templates/partnerTemplate');
const { buildCustomerTemplate } = require('../services/templates/customerTemplate');

/**
 * Sender fields for a message that relays a visitor's form to the company mailbox.
 * The mail provider refuses any message whose From address is not the mailbox the
 * server is logged in with, so From is always that mailbox (MAIL_USERNAME), whatever
 * address receives the forms (MAIL). The visitor's address goes in Reply-To, so that
 * "Reply" in the mail client writes to them.
 * Address objects (not a hand-built string) let nodemailer quote the name safely.
 * @param {{ lastName: string, email: string }} data - form fields
 * @returns {{ from: object, replyTo: object }} fields to spread into the mail options
 */
function visitorSenderFields(data) {
  // Form fields are not type-checked before they get here: a list or an object as
  // name makes nodemailer throw while it encodes the header. Turn it into text once.
  const visitorName = String(data.lastName);
  return {
    from: { name: `${visitorName} (site)`, address: process.env.MAIL_USERNAME },
    replyTo: { name: visitorName, address: data.email },
  };
}

// Sending the partner form to your own mailbox
async function sendPartnerContactEmail(data) {
  const mailOptions = {
    ...visitorSenderFields(data),
    to: process.env.MAIL,
    subject: `PARTNER FORM - New contact message by ${data.lastName}`,
    text: `
    LastName: ${data.lastName}
    FirstName: ${data.firstName}
    Company: ${data.company || "N/A"}
    Phone: ${data.phone || "N/A"}

    ${data.message}
    `
  };
  
  return transporter.sendMail(mailOptions);
};

// Sending the customer form to your own mailbox
async function sendCustomerContactEmail(data) {
 
  const mailOptions = {
    ...visitorSenderFields(data),
    to: process.env.MAIL,
    subject: `CUSTOMER FORM - New contact message by ${data.lastName} : ${data.requestType}`,
    attachments: data.files || [],
    text: `
      LastName: ${data.lastName}
      FirstName: ${data.firstName}
      Company: ${data.company || "N/A"}
      Phone: ${data.phone || "N/A"}

      Requet type: ${data.requestType}
      Type of work: ${data.typeWork}
      Start date: ${data.startDate}
      localisation: ${data.address}

      ${data.message}
    `,
  };
  
  return transporter.sendMail(mailOptions);
}

// Acknowledgment of receipt to the customer
async function sendAcknowledgmentEmail(data) {
  const html = data.requestType == null ? buildPartnerTemplate(data) : buildCustomerTemplate(data);

  const mailOptions = {
    // Same provider rule as for the forms: From must be the mailbox the server logs in
    // with (MAIL_USERNAME), even if another address (MAIL) receives the forms.
    from: { name: process.env.COMPANY, address: process.env.MAIL_USERNAME },
    // A visitor who answers the acknowledgment must reach the inbox that handles the forms
    replyTo: process.env.MAIL,
    to: data.email,
    subject: `Accusé de réception automatique`,
    attachments: data.files || [],
    html: html
  }

   return transporter.sendMail(mailOptions);
}

module.exports = { sendPartnerContactEmail, sendCustomerContactEmail, sendAcknowledgmentEmail };