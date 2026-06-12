const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST || 'smtp.gmail.com',
  port: process.env.EMAIL_PORT || 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendOTPEmail = async (to, name, otp) => {
  const mailOptions = {
    from: process.env.EMAIL_FROM || 'AYUSHI Clinic <no-reply@ayushi.in>',
    to,
    subject: 'AYUSHI - Email Verification OTP',
    html: `
      <div style="font-family: Georgia, serif; max-width: 500px; margin: 0 auto; background: #f9f5f0; padding: 30px; border-radius: 10px;">
        <h2 style="color: #4a7c59; text-align: center;">🌿 AYUSHI</h2>
        <h3 style="color: #333; text-align: center;">Ayurvedic Patient Management System</h3>
        <p>Dear <strong>${name}</strong>,</p>
        <p>Your email verification OTP is:</p>
        <div style="text-align: center; margin: 30px 0;">
          <span style="background: #4a7c59; color: white; font-size: 32px; font-weight: bold; letter-spacing: 8px; padding: 15px 30px; border-radius: 8px;">${otp}</span>
        </div>
        <p>This OTP is valid for <strong>10 minutes</strong>.</p>
        <p>If you did not register on AYUSHI, please ignore this email.</p>
        <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;" />
        <p style="color: #888; font-size: 12px; text-align: center;">AYUSHI - Ayurvedic Patient Data Management System</p>
      </div>
    `,
  };
  await transporter.sendMail(mailOptions);
};

module.exports = { sendOTPEmail };
