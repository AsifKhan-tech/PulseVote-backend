import nodemailer from "nodemailer";

// IMPORT FILE SYSTEM TO READ HTML FILES
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Utility to get current directory path in ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const smtpHost = (process.env.SMTP_HOST || "").trim();
const isGmail = smtpHost === "smtp.gmail.com";
const smtpPort = Number(process.env.SMTP_PORT) || (isGmail ? 465 : 587);
const smtpUser = (process.env.SMTP_USER || "").trim();
const smtpPass = (process.env.SMTP_PASS || "").replace(/\s+/g, "");
const fromName = (process.env.SMTP_FROM_NAME || "Daily Memo").trim();
const fromEmail = (process.env.SMTP_FROM_EMAIL || smtpUser).trim();

const transporter = nodemailer.createTransport({
  host: smtpHost,
  port: smtpPort,
  // 465 = TLS from the first byte. 587 / 2525 = STARTTLS after connect.
  secure: smtpPort === 465,
  requireTLS: smtpPort === 587,
  auth: {
    user: smtpUser,
    pass: smtpPass,
  },
});

/**
 * Before sending emails, you can verify that Nodemailer can connect to your SMTP server.
 * This is useful for catching configuration errors early.
 *
 */

const mailConfigured = Boolean(smtpHost && smtpUser && smtpPass && fromEmail);

if (!mailConfigured) {
  console.error(
    "Mail is not configured. Set SMTP_HOST, SMTP_USER, SMTP_PASS, and SMTP_FROM_EMAIL in server/.env. For Gmail, SMTP_USER and SMTP_FROM_EMAIL must be the account that owns the app password.",
  );
} else {
  try {
    await transporter.verify();
    console.log(`Mail server is ready (${smtpHost}:${smtpPort})`);
  } catch (err) {
    console.error("Mail server verification failed:", err.message);
  }
}

//send email

const sendEmail = async (to, subject, html) => {
  if (!mailConfigured) {
    throw new Error(
      "Mail is not configured. Set SMTP_USER and SMTP_FROM_EMAIL to your Gmail address in server/.env.",
    );
  }

  try {
    const info = await transporter.sendMail({
      from: `"${fromName}" <${fromEmail}>`, // sender address
      to, // list of recipients
      subject, // subject line
      html, // HTML body
    });
  } catch (error) {
    console.error("Error while sending mail:", error);
    throw error;
  }
};

//send verification email

const sendVerificationEmail = async (email, token) => {
  try {
    const clientUrl = (process.env.APP_URL || process.env.CLIENT_URL).replace(
      /\/+$/,
      "",
    );
    const url = `${clientUrl}/verify-email/${encodeURIComponent(token)}`;

    // 1. Determine the path to the HTML template
    const templatePath = path.join(__dirname, "templates", "verify-email.html");

    // 2. Read the raw HTML file from disk
    let htmlTemplate = await fs.readFile(templatePath, "utf-8");

    // 3. Inject dynamic data: Replace ALL instances of {{URL}} with the actual token URL
    htmlTemplate = htmlTemplate.replaceAll("{{URL}}", url);

    // 4. Send the email with the injected HTML
    await sendEmail(email, "Verify your email", htmlTemplate);
  } catch (error) {
    console.error("Error while sending mail:", error);
    throw error;
  }
};

//send reset password email
const sendResetPasswordEmail = async (email, token) => {
  try {
    const clientUrl = (process.env.APP_URL || process.env.CLIENT_URL).replace(
      /\/+$/,
      "",
    );
    const url = `${clientUrl}/reset-password/${encodeURIComponent(token)}`;
    // const url = `${process.env.APP_URL}/api/auth/reset-password/${token}`;

    // Read the reset password template
    const templatePath = path.join(
      __dirname,
      "templates",
      "reset-password.html",
    );
    let htmlTemplate = await fs.readFile(templatePath, "utf-8");

    // Inject dynamic data
    htmlTemplate = htmlTemplate.replaceAll("{{URL}}", url);

    await sendEmail(email, "Reset your password", htmlTemplate);
  } catch (error) {
    console.error("Error while sending mail:", error);
    throw error;
  }
};

export { sendVerificationEmail, sendResetPasswordEmail };

/* Comment from here
import nodemailer from "nodemailer";

// SMTP transporter — works with Mailtrap, Gmail, SendGrid, or any SMTP provider
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const sendEmail = async (to, subject, html) => {
  await transporter.sendMail({
    from: `"${process.env.SMTP_FROM_NAME}" <${process.env.SMTP_FROM_EMAIL}>`,
    to,
    subject,
    html,
  });
};

const sendVerificationEmail = async (email, token) => {
  // const url = `${process.env.CLIENT_URL}/api/auth/verify-email/${token}`;
  const url = `${process.env.APP_URL}/api/auth/verify-email/${token}`;
  await sendEmail(
    email,
    "Verify your email",
    `<h2>Welcome!</h2><p>Click <a href="${url}">here</a> to verify your email.</p>`,
  );
};

const sendResetPasswordEmail = async (email, token) => {
  // const url = `${process.env.CLIENT_URL}/api/auth/reset-password/${token}`;
  const url = `${process.env.APP_URL}/api/auth/reset-password/${token}`;
  await sendEmail(
    email,
    "Reset your password",
    `<h2>Password Reset</h2><p>Click <a href="${url}">here</a> to reset your password. This link expires in 15 minutes.</p>`,
  );
};

const sendOrderConfirmationEmail = async (email, order) => {
  const items = order.items
    .map((i) => `<li>${i.title} x${i.quantity} — ₹${i.price}</li>`)
    .join("");

  await sendEmail(
    email,
    `Order Confirmed — ${order.orderNumber}`,
    `<h2>Order Confirmed!</h2>
     <p>Order: ${order.orderNumber}</p>
     <ul>${items}</ul>
     <p><strong>Total: ₹${order.totalAmount}</strong></p>`,
  );
};

export {
  sendVerificationEmail,
  sendResetPasswordEmail,
  sendOrderConfirmationEmail,
};
*/
