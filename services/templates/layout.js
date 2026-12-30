// Look shared by every e-mail of the contact forms, whoever receives it: orange band,
// logo, white card. Mail apps ignore most modern CSS, hence tables and inline styles.

const moment = require('moment-timezone');
require('moment/locale/fr');
const { escapeHtml } = require('../../modules/escapeHtml');

const COLORS = { brand: '#f39220', card: '#ffffff', border: '#cccccc', title: '#1a1a1a', text: '#4a4a4a', muted: '#6b6b6b' };
const LOGO_URL = 'https://raw.githubusercontent.com/andres-angulo-dev/sio2_renovations_backend/refs/heads/main/public/images/white_logo.png';
const CARD_WIDTH = 600;

// Outlook on Windows ignores max-width: these comments, read by it alone, fix the width
const OUTLOOK_OPEN = `<!--[if mso]><table role="presentation" width="${CARD_WIDTH}" align="center" cellpadding="0" cellspacing="0"><tr><td><![endif]-->`;
const OUTLOOK_CLOSE = '<!--[if mso]></td></tr></table><![endif]-->';

/** @returns {string} current date and time in Paris, in French, wherever the server runs */
function currentDate() {
  return moment.tz('Europe/Paris').locale('fr').format('D MMMM YYYY [à] HH:mm');
}

/**
 * One slice of the white card, centred on a coloured background. The card is cut in two
 * slices so that its top overlaps the orange band.
 * @param {{ background: string, style: string, content: string }} slice
 * @returns {string} HTML table row
 */
function cardSlice({ background, style, content }) {
  return `
    <tr>
      <td align="center" style="background-color:${background}; padding:0 16px;">
        ${OUTLOOK_OPEN}
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:${CARD_WIDTH}px; border-collapse:separate;">
          <tr>
            <td align="left" style="background-color:${COLORS.card}; border:1px solid ${COLORS.border}; font-family:Arial, sans-serif; ${style}">${content}</td>
          </tr>
        </table>
        ${OUTLOOK_CLOSE}
      </td>
    </tr>`;
}

/** @returns {string} thin line between two parts of the card */
function renderDivider() {
  return `<div style="height:1px; line-height:1px; font-size:1px; background-color:${COLORS.border}; margin:24px 0;">&nbsp;</div>`;
}

/**
 * Lists the details of a request, label above value so that it fits a phone.
 * @param {[string, string][]} rows - label (ours) and value (typed by the visitor, escaped here)
 * @returns {string} HTML
 */
function renderDetails(rows) {
  return rows.map(([label, value]) => `
    <p style="margin:0 0 14px 0; font-size:15px; line-height:1.5; color:${COLORS.title};">
      <span style="font-size:13px; color:${COLORS.muted};">${label}</span><br>${escapeHtml(value)}
    </p>`).join('');
}

/**
 * Shows the visitor's message with its line breaks.
 * @param {string} message - text typed by the visitor, escaped here
 * @returns {string} HTML
 */
function renderMessage(message) {
  return `
    <p style="margin:0 0 4px 0; font-size:13px; color:${COLORS.muted};">Message</p>
    <p style="margin:0; font-size:15px; line-height:1.6; color:${COLORS.title};">${escapeHtml(message).replace(/\r?\n/g, '<br>')}</p>`;
}

/**
 * Text link. Dark and underlined: the brand orange is too pale to be read on white.
 * @param {{ label: string, url: string }} link - from our own settings, never from a visitor
 * @returns {string} HTML
 */
function renderLink({ label, url }) {
  return `<a href="${url}" style="color:${COLORS.title}; text-decoration:underline; white-space:nowrap;">${label}</a>`;
}

/**
 * Wraps the content of an e-mail in the company look.
 * @param {{ title: string, content: string }} email - HTML parts, values already escaped
 * @returns {string} complete HTML document
 */
function renderLayout({ title, content }) {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
</head>
<body style="margin:0; padding:0; background-color:${COLORS.card};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
    <tr>
      <td align="center" style="background-color:${COLORS.brand}; padding:20px 16px;">
        ${OUTLOOK_OPEN}
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:${CARD_WIDTH}px;">
          <tr>
            <td align="left"><img src="${LOGO_URL}" alt="${escapeHtml(process.env.COMPANY)}" width="150" style="display:block; width:150px; border:0;"></td>
          </tr>
        </table>
        ${OUTLOOK_CLOSE}
      </td>
    </tr>
    ${cardSlice({
      background: COLORS.brand,
      style: 'border-bottom:0; padding:28px 24px 16px 24px;',
      content: `<h1 style="margin:0; font-size:22px; line-height:1.3; font-weight:normal; color:${COLORS.title};">${title}</h1>`,
    })}
    ${cardSlice({
      background: COLORS.card,
      style: `border-top:0; padding:0 24px 24px 24px; font-size:15px; line-height:1.6; color:${COLORS.text};`,
      content: `${content}
        ${renderDivider()}
        <p style="margin:0; font-size:13px; color:${COLORS.muted};">${escapeHtml(process.env.COMPANY)} © Tous droits réservés</p>`,
    })}
  </table>
</body>
</html>`;
}

module.exports = { currentDate, renderDetails, renderDivider, renderLayout, renderLink, renderMessage };
