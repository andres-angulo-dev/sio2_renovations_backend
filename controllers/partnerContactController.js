const { sendPartnerContactEmail, sendAcknowledgmentEmail } = require('../services/emailService');
const { validateContactForm } = require('../modules/contactForm');

const PARTNER_FORM = {
  fields: ['lastName', 'firstName', 'email', 'company', 'phone', 'message'],
  required: ['lastName', 'email', 'message'],
};

/**
 * Receives the partner form: sends the request to the company, then an acknowledgment
 * to the visitor. A failed acknowledgment does not fail the request.
 */
exports.handlePartnerContactForm = async (req, res) => {
    // Refusals answer 200 with result: false, the only form the site displays in full
    const { data, error: refusal } = validateContactForm(req.body, PARTNER_FORM);
    if (refusal) return res.json({ result: false, error: refusal });

    try {
        await sendPartnerContactEmail(data);

        try {
            await sendAcknowledgmentEmail(data);
        } catch (error) {
            console.warn('Acknowledgment email was not sent: ', error.message);
        }

        return res.status(200).json({ result: true, success: 'Email sent successfully' });
    } catch (error) {
        // The details stay in the server log: they can name the mailbox or the mail server
        console.error('❌ Error details: ', error);
        return res.status(500).json({ result: false, error: 'Failed to send email' });
    }
};
