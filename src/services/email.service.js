require('dotenv').config();
const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    type: 'OAuth2',
    user: process.env.EMAIL_USER,
    clientId: process.env.CLIENT_ID,
    clientSecret: process.env.CLIENT_SECRET,
    refreshToken: process.env.REFRESH_TOKEN,
  },
});

// Verify the connection configuration
transporter.verify((error, success) => {
  if (error) {
    return console.error('Error connecting to email server:', error);
  } 
});

// Function to send email
const sendEmail = async (to, subject, text, html) => {
  try {
    const info = await transporter.sendMail({
      from: `"Bank Trnsaction System" <${process.env.EMAIL_USER}>`, // sender address
      to, // list of receivers
      subject, // Subject line
      text, // plain text body
      html, // html body
    });

    
  } catch (error) {
    console.error('Error sending email:', error);
  }
};

async function sendRegistrationEmail(userEmail, name){
    const subject='Welcome to Bank Transaction System';

    const text = `
Hello ${name},

Welcome to the Bank Transaction System!

Your account has been created successfully.

You can now log in and securely manage your bank account, view transactions, transfer funds, and more.

If you did not create this account, please contact our support team immediately.

Thank you,
Bank Transaction System Team
`;
 const html = `
        <h2>Welcome to Bank Transaction System</h2>

        <p>Hello <strong>${name}</strong>,</p>

        <p>Your account has been <strong>created successfully.</strong></p>
        <br>
        <p>TThank you for registering at Bank Transaction System.We're excited to have you ob board</p>

       
        <br>

        <p>Best regards,</p>
        <h3>Bank Transaction System Team</h3>
    `;

    await sendEmail(userEmail, subject, text, html);
}
async function sendTransactionEmail(userEmail, name, amount, toAccount) {

    const subject = "Transaction Successful";

    const text = `
Hello ${name},

Your transaction has been completed successfully.

Transaction Details:
------------------------------------
Amount Transferred: Rs. ${amount}
Transferred To: ${toAccount}
Status: Successful
------------------------------------

`;

    const html = `
        <h2>Transaction Successful</h2>

        <p>Hello <strong>${name}</strong>,</p>

        <p>Your transaction has been completed successfully.</p>

        <table border="1" cellpadding="10" cellspacing="0" style="border-collapse: collapse;">
            <tr>
                <th align="left">Amount</th>
                <td>Rs. ${amount}</td>
            </tr>
            <tr>
                <th align="left">Transferred To</th>
                <td>${toAccount}</td>
            </tr>
            <tr>
                <th align="left">Status</th>
                <td style="color: green;"><strong>Successful</strong></td>
            </tr>
        </table>

        <br>       

        <h3>Bank Transaction System Team</h3>
    `;

    await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: userEmail,
        subject,
        text,
        html,
    });
}


module.exports = {sendRegistrationEmail,sendTransactionEmail};