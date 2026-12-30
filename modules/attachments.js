// Turns the files uploaded with a form into e-mail attachments. A file name and the
// type announced with it are chosen by the sender, so neither is trusted: the first
// bytes of the file say what it really is.

const path = require('path');

const MAX_NAME_LENGTH = 80;

// Accepted kinds: detected type -> extensions it may carry, the first one by default.
// SVG is left out on purpose: it is a text file that can contain a script.
const EXTENSIONS_BY_TYPE = {
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/gif': ['gif'],
  'image/webp': ['webp'],
  'image/heic': ['heic', 'heif'],
  'image/avif': ['avif'],
  'video/mp4': ['mp4', 'm4v'],
  'video/quicktime': ['mov'],
};

// MP4, MOV, HEIC and AVIF share one container: four letters at byte 8 tell them apart
const TYPE_BY_CONTAINER_BRAND = [
  [/^(heic|heix|heim|heis|hevc|hevx|mif1|msf1)$/, 'image/heic'],
  [/^(avif|avis)$/, 'image/avif'],
  [/^qt {2}$/, 'video/quicktime'],
  [/^(isom|iso[2-9]|mp4[12]|avc1|M4V.|MSNV|3gp.)$/, 'video/mp4'],
];

/**
 * Finds what a file really is from its first bytes.
 * @param {Buffer} content - the file
 * @returns {string|undefined} its type, or undefined when it is not an accepted kind
 */
function detectType(content) {
  const text = (start, end) => content.toString('latin1', start, end);

  if (text(0, 3) === '\xff\xd8\xff') return 'image/jpeg';
  if (text(0, 8) === '\x89PNG\r\n\x1a\n') return 'image/png';
  if (/^GIF8[79]a$/.test(text(0, 6))) return 'image/gif';
  if (text(0, 4) === 'RIFF' && text(8, 12) === 'WEBP') return 'image/webp';
  if (text(4, 8) === 'ftyp') {
    return TYPE_BY_CONTAINER_BRAND.find(([brand]) => brand.test(text(8, 12)))?.[1];
  }
  return undefined;
}

/**
 * Builds a harmless file name whose extension matches the real type of the file.
 * @param {string} originalName - name received, as decoded by the upload library
 * @param {string} type - detected type
 * @returns {string} for example "facture.exe" holding a photo becomes "facture.jpg"
 */
function safeFileName(originalName, type) {
  // The upload library reads names as latin1 whereas browsers send them as UTF-8
  const name = path.basename(Buffer.from(originalName, 'latin1').toString('utf8'));
  const { name: base, ext } = path.parse(name);
  const allowed = EXTENSIONS_BY_TYPE[type];
  const received = ext.slice(1).toLowerCase();
  const extension = allowed.includes(received) ? received : allowed[0];
  const safeBase = base.normalize('NFC').replace(/[^\p{L}\p{N} _()-]+/gu, '_').slice(0, MAX_NAME_LENGTH);
  return `${safeBase || 'fichier'}.${extension}`;
}

/**
 * Checks the uploaded files and prepares them for the mail library.
 * @param {{ originalname: string, buffer: Buffer }[]} [files] - files read by multer
 * @returns {{ attachments: object[] } | { error: string }} the attachments, or the reason
 *   of the refusal (shown to the visitor by the site, hence in French). One bad file
 *   refuses the whole form: dropping it silently would mislead the visitor.
 */
function buildAttachments(files = []) {
  const typedFiles = files.map((file) => ({ ...file, type: detectType(file.buffer) }));
  if (typedFiles.some(({ type }) => !type)) {
    return { error: 'Un des fichiers n\'est pas accepté. Formats possibles : JPG, PNG, GIF, WebP, HEIC, AVIF, MP4 et MOV.' };
  }

  return {
    attachments: typedFiles.map(({ originalname, buffer, type }) => ({
      filename: safeFileName(originalname, type),
      content: buffer,
      contentType: type,
    })),
  };
}

module.exports = { buildAttachments };
