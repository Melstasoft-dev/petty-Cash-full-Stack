const nodemailer = require("nodemailer");

function createTransporter() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE || "false").toLowerCase() === "true",
    auth: { user, pass },
  });
}

async function sendPlatformOtpEmail({ recipients, code, requestedBy }) {
  const cleanRecipients = Array.from(
    new Set(
      (recipients || [])
        .map((e) => String(e || "").trim().toLowerCase())
        .filter(Boolean)
    )
  );

  if (cleanRecipients.length === 0) {
    return { delivered: false, mode: "none" };
  }

  const transporter = createTransporter();
  const fromAddress =
    process.env.SMTP_FROM ||
    process.env.SMTP_USER ||
    "no-reply@pettycash-platform.local";

  const subject = "Petty Cash Platform Console — One-Time Access Code";
  const text = [
    "A one-time verification code was requested for the Platform Approval Console.",
    `Requested by: ${requestedBy}`,
    `Access Code: ${code}`,
    "This code expires in 10 minutes and can only be used once.",
    "If you did not request this code, ignore this email.",
  ].join("\n");

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #1f2933;">
      <h2 style="color: #004d56; margin-bottom: 8px;">Platform Approval Console Access Code</h2>
      <p>Requested by: <strong>${requestedBy}</strong></p>
      <p style="font-size: 24px; letter-spacing: 6px; font-weight: bold; background: #e6f2f2; padding: 12px 18px; display: inline-block; border-radius: 6px; color: #004d56;">
        ${code}
      </p>
      <p style="color: #52606d; font-size: 13px;">
        This code expires in <strong>10 minutes</strong> and is single-use.
      </p>
    </div>
  `;

  if (!transporter) {
    console.log(
      `[DEV OTP EMAIL] Recipients: ${cleanRecipients.join(", ")} | Requested by: ${requestedBy} | OTP Code: ${code}`
    );
    return { delivered: true, mode: "console_dev" };
  }

  await transporter.sendMail({
    from: fromAddress,
    to: cleanRecipients.join(", "),
    subject,
    text,
    html,
  });

  return { delivered: true, mode: "smtp" };
}

module.exports = { sendPlatformOtpEmail };