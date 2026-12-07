const nodemailer = require('nodemailer'); //library that sends emails

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST, //email host from .env
  port: Number(process.env.EMIAL_PORT), //email port from .env
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

async function sendEmail(to, subject, text) { //a reusable send function
  await transporter.sendMail({ //now send the email
    from: `"CRBS" <${process.env.EMAIL_USER}>`, //sender name and address
    to, 
    subject,
    text,
  });
}

module.exports = sendEmail; // allows other files to use this function
