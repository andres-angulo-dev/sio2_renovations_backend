// PREVIOUS VERSION, kept for comparison only: nothing uses this file any more.
// Replaced by acknowledgmentTemplate.js (content) and layout.js (look).
// Do not put it back as is: the visitor's text is inserted without escapeHtml.

// const moment = require('moment-timezone');
// require('moment/locale/fr');
//
// moment.locale('fr');
//
// // Acknowledgment of receipt to the customer
// function buildCustomerTemplate({lastName, firstName, email, company, phone, requestType, typeWork, startDate, address, message}) {
//   const formattedDate = moment.tz('Europe/Paris').format('D MMMM YYYY [à] HH:mm');
//
//   return `
//     <table width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse; table-layout:fixed;">
//       <tbody>
//         <!-- line 1 -->
//         <tr>
//           <td width="10%" style="background-color:#f39220; height:60px;"></td> <!-- box n°1 -->
//
//           <td width="20%" style="background-color:#f39220; height:60px;">
//             <img src="https://raw.githubusercontent.com/andres-angulo-dev/sio2_renovations_backend/refs/heads/main/public/images/white_logo.png" alt="Logo" style="width:150px; vertical-align:middle; padding-top: 10px" />
//           </td> <!-- box n°2 -->
//
//           <td width="10%" style="background-color:#f39220; height:60px;"></td> <!-- box n°3 -->
//         </tr>
//
//         <!-- line 2 -->
//         <tr>
//           <td width="10%" style="background-color:#f39220; height:60px;"></td> <!-- box n°4 -->
//
//           <td width="20%" style="background-color:#ffffff; height:60px; border-top:1px solid #cccccc; border-left:1px solid #cccccc; border-right:1px solid #cccccc; text-align:left; padding:20px; font-family:Arial, sans-serif; font-size:24px;">
//             <p style="margin:20px 0 15px 0;">Bonjour ${firstName} ${lastName},</p>
//           </td> <!-- box n°5 -->
//
//           <td width="10%" style="background-color:#f39220; height:60px;"></td> <!-- box n°6 -->
//         </tr>
//
//         <!-- line 3 -->
//         <tr>
//           <td width="10%" style="background-color:#ffffff; height:200px;"></td> <!-- box n°7 -->
//
//           <td width="20%" style="background-color:#ffffff; height:200px; border-bottom:1px solid #cccccc; border-left:1px solid #cccccc; border-right:1px solid #cccccc; padding: 0 20px 20px 20px; font-family:Arial, sans-serif; font-size:15px; color:#4a4a4a;">
//             <p style="margin:0 0 15px 0;">Nous avons bien reçu votre message en date du ${formattedDate}.</p>
//             <p style="margin:0 0 15px 0;">Nous vous remercions de votre intérêt et pour votre prise de contact.</p>
//             <p style="margin:0 0 15px 0;">Nous reviendrons vers vous dans les plus brefs délais.</p>
//             <p style="margin:0 0 20px 0;">Bien cordialement.<br>L’équipe ${process.env.COMPANY}</p>
//             <div style="width: 100%; height: 2px; background-color: rgba(0, 0, 0, 0.4)"></div>
//             <p style="margin: 15px 0 15px 0; font-size:13px; font-style: italic">Demande reçu : <br>
//               Votre demande concerne : ${requestType} <br>
//                 Nature du projet : ${typeWork} <br>
//                 Date envisagé : ${startDate} <br>
//                 Localisation du projet : ${address} <br> <br>
//                 "${message}"
//             </p>
//             <div style="width: 100%; height: 2px; background-color: rgba(0, 0, 0, 0.4)"></div>
//             <p style="margin-top:20px; font-size:13px; color:#888;"><i>${process.env.COMPANY} ⓒ Tous droits réservés</i></p>
//           </td> <!-- box n°8 -->
//
//           <td width="10%" style="background-color:#ffffff; height:200px;"></td> <!-- box n°9 -->
//         </tr>
//       </tbody>
//     </table>
//   `
// }
//
// module.exports = { buildCustomerTemplate };
