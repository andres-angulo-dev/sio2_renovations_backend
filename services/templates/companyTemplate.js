const { currentDate, renderDetails, renderDivider, renderLayout, renderMessage } = require('./layout');
const { projectDetails } = require('./requestDetails');
const { escapeHtml } = require('../../modules/escapeHtml');

/**
 * Who to call back. Unlike the project details, a missing value is shown: knowing that
 * no phone number was left is useful.
 * @param {object} data - form fields
 * @returns {[string, string][]} label and value pairs
 */
function contactDetails(data) {
  return [
    ['Nom', data.lastName],
    ['Prénom', data.firstName || 'Non renseigné'],
    ['Société', data.company || 'Non renseignée'],
    ['Téléphone', data.phone || 'Non renseigné'],
    ['E-mail', data.email],
  ];
}

/**
 * E-mail that hands a request to the company, in the same look as the acknowledgment.
 * @param {object} data - form fields, plus the attached files if any
 * @param {string} formLabel - which form it comes from, e.g. "client"
 * @returns {{ html: string, text: string }} the message, and its plain text version for
 *   the mail apps that do not display HTML
 */
function buildCompanyTemplate(data, formLabel) {
  const visitorName = `${data.firstName ?? ''} ${data.lastName}`.trim();
  const received = `Reçue le ${currentDate()} depuis le formulaire ${formLabel} du site.`;
  const contact = contactDetails(data);
  const project = projectDetails(data, { requestType: 'La demande concerne' });
  const fileCount = data.files?.length ?? 0;
  if (fileCount > 0) project.push(['Pièces jointes', `${fileCount} fichier${fileCount > 1 ? 's' : ''}`]);

  const html = renderLayout({
    title: `Nouvelle demande de ${escapeHtml(visitorName)}`,
    content: `
      <p style="margin:0;">${received}<br>Pour répondre au visiteur, utilisez simplement « Répondre ».</p>
      ${renderDivider()}
      <h2 style="margin:0 0 16px 0; font-size:17px; color:#1a1a1a;">Coordonnées</h2>
      ${renderDetails(contact)}
      ${renderDivider()}
      <h2 style="margin:0 0 16px 0; font-size:17px; color:#1a1a1a;">Demande</h2>
      ${renderDetails(project)}
      ${renderMessage(data.message)}`,
  });

  const lines = (rows) => rows.map(([label, value]) => `${label} : ${value}`);
  const text = [received, '', ...lines(contact), '', ...lines(project), '', data.message].join('\n');

  return { html, text };
}

module.exports = { buildCompanyTemplate };
