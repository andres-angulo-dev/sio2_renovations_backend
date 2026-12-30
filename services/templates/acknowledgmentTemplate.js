const {
  currentDate, renderDetails, renderDivider, renderLayout, renderLink, renderMessage,
} = require('./layout');
const company = require('../../config/companyInfo');
const { projectDetails } = require('./requestDetails');
const { escapeHtml } = require('../../modules/escapeHtml');

/**
 * Acknowledgment sent to the visitor, with a copy of the request. A partner request has
 * no project details: only its message is repeated.
 * @param {object} data - form fields
 * @returns {string} HTML document
 */
function buildAcknowledgmentTemplate(data) {
  const visitorName = escapeHtml(`${data.firstName ?? ''} ${data.lastName}`.trim());

  return renderLayout({
    title: `Bonjour ${visitorName},`,
    content: `
      <p style="margin:0 0 14px 0;">Nous avons bien reçu votre message en date du ${currentDate()}.</p>
      <p style="margin:0 0 14px 0;">Nous vous remercions de votre intérêt et de votre prise de contact.</p>
      <p style="margin:0 0 14px 0;">Nous reviendrons vers vous sous 48&nbsp;h.</p>
      <p style="margin:0;">Bien cordialement,<br>L’équipe ${escapeHtml(process.env.COMPANY)}</p>
      ${renderDivider()}
      <h2 style="margin:0 0 16px 0; font-size:17px; color:#1a1a1a;">Demande reçue</h2>
      ${renderDetails(projectDetails(data))}
      ${renderMessage(data.message)}
      ${renderDivider()}
      <h2 style="margin:0 0 16px 0; font-size:17px; color:#1a1a1a;">Nous contacter</h2>
      <p style="margin:0;">
        Une question urgente ? Appelez-nous au ${renderLink(company.phone)} ou répondez directement à cet e-mail.
      </p>
      <p style="margin:14px 0 0 0;">
        ${[company.website, company.instagram, company.linkedin].map(renderLink).join(' &nbsp;·&nbsp; ')}
      </p>`,
  });
}

module.exports = { buildAcknowledgmentTemplate };
