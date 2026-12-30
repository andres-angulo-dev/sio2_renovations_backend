var express = require('express');
var router = express.Router();
var multer = require('multer');
const storage = multer.memoryStorage();
var upload = multer({
    storage, 
    limits: {
        fileSize: 4.5 * (1024*1024), // File size limit 4.5MB
        files: 20 // Far above a normal request; the host already caps the total size
    }
});
const { handlePartnerContactForm } = require('../controllers/partnerContactController');
const { handleCustomerContactForm } = require('../controllers/customerContactController');

router.post('/send_partner_email', handlePartnerContactForm);

router.post('/send_customer_email', (req, res, next) => {
    upload.array('files')(req, res, function(err) {
        // Answers 200 with a reason in French: the site only displays the reason of a 200
        if (err instanceof multer.MulterError) {
            const error = err.code === 'LIMIT_FILE_SIZE'
                ? 'Un des fichiers dépasse la taille maximale de 4,5 Mo.'
                : 'Les fichiers joints ne peuvent pas être acceptés (20 au maximum).';
            return res.json({ result: false, error });
        }
        next(err)
    });
}, handleCustomerContactForm);

module.exports = router;