const HTML_ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/**
 * Makes a visitor's text safe to place inside an HTML e-mail: it is displayed exactly
 * as typed and can no longer create a link, an image or a layout.
 * @param {*} value - text to display; a missing value gives an empty text
 * @returns {string} the same text with the HTML special characters neutralised
 */
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => HTML_ENTITIES[character]);
}

module.exports = { escapeHtml };
