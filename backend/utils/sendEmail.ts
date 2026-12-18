import nodemailer from 'nodemailer';

export class EmailDeliveryError extends Error {
  status: number;
  code: 'EMAIL_NOT_CONFIGURED' | 'EMAIL_DELIVERY_FAILED';

  constructor(
    message: string,
    status: number,
    code: 'EMAIL_NOT_CONFIGURED' | 'EMAIL_DELIVERY_FAILED'
  ) {
    super(message);
    this.name = 'EmailDeliveryError';
    this.status = status;
    this.code = code;
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildOtpHtml(name: string, otp: string): string {
  const safeName = escapeHtml(name);
  return `
    <div style="font-family: Georgia, serif; max-width: 520px; margin: 0 auto; padding: 32px; background: #FAF9F6; color: #18181B; border: 1px solid #E5E0D8;">
      <h1 style="margin: 0 0 8px; font-size: 24px; color: #0F5132;">BookHaven Myanmar</h1>
      <p style="margin: 0 0 24px; font-family: sans-serif; font-size: 14px; color: #52525B;">Email verification required</p>
      <p style="font-family: sans-serif; font-size: 15px; line-height: 1.6;">Mingalaba ${safeName},</p>
      <p style="font-family: sans-serif; font-size: 15px; line-height: 1.6;">
        Use the 6-digit verification code below to verify your email address and activate your BookHaven account.
        This code expires in <strong>5 minutes</strong>.
      </p>
      <div style="margin: 28px 0; padding: 18px; background: #FFFFFF; border: 1px solid #D4D4D8; text-align: center;">
        <span style="font-family: monospace; font-size: 32px; font-weight: 700; letter-spacing: 8px; color: #0F5132;">${otp}</span>
      </div>
      <p style="font-family: sans-serif; font-size: 12px; color: #71717A;">
        Never share this verification code with anyone. BookHaven staff will never ask for your code.
      </p>
    </div>
  `;
}

export function isEmailServiceConfigured(): boolean {
  return Boolean(process.env.MAIL_HOST?.trim() || process.env.SMTP_HOST?.trim());
}

/**
 * Shared SMTP transport builder — used by both OTP and Contact emails.
 */
function buildSmtpTransport() {
  const smtpHost = process.env.MAIL_HOST?.trim() || process.env.SMTP_HOST?.trim();

  if (!smtpHost) {
    const devMessage =
      'Development configuration error: MAIL_HOST is not configured in backend environment variables.';
    const prodMessage =
      'Email service is temporarily unavailable. Please try again later.';

    throw new EmailDeliveryError(
      process.env.NODE_ENV !== 'production' ? devMessage : prodMessage,
      503,
      'EMAIL_NOT_CONFIGURED'
    );
  }

  const smtpPort = Number.parseInt(
    process.env.MAIL_PORT?.trim() || process.env.SMTP_PORT?.trim() || '587',
    10
  );
  if (!Number.isInteger(smtpPort) || smtpPort < 1 || smtpPort > 65535) {
    throw new EmailDeliveryError(
      'MAIL_PORT must be a valid TCP port.',
      500,
      'EMAIL_NOT_CONFIGURED'
    );
  }

  const secureSetting = process.env.MAIL_SECURE?.trim() || process.env.SMTP_SECURE?.trim();
  const smtpSecure = secureSetting
    ? secureSetting.toLowerCase() === 'true'
    : smtpPort === 465;

  const smtpUser = process.env.MAIL_USERNAME?.trim() || process.env.SMTP_USER?.trim();
  const smtpPass = process.env.MAIL_PASSWORD?.trim() || process.env.SMTP_PASS?.trim();
  const replyTo = process.env.MAIL_REPLY_TO?.trim();

  const from =
    process.env.EMAIL_FROM?.trim() ||
    (smtpUser ? { name: 'BookHaven', address: smtpUser } : 'BookHaven');

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpSecure,
    ...(smtpUser && smtpPass
      ? {
          auth: {
            user: smtpUser,
            pass: smtpPass,
          },
        }
      : {}),
  });

  return { transporter, from, replyTo };
}

export async function sendOtpEmail(
  toEmail: string,
  name: string,
  otp: string
): Promise<void> {
  const { transporter, from, replyTo } = buildSmtpTransport();
  const html = buildOtpHtml(name, otp);
  const subject = `${otp} is your BookHaven verification code`;

  try {
    await transporter.verify();
    console.log('[BookHaven Mailer] SMTP connection successful');

    const info = await transporter.sendMail({
      from,
      to: toEmail,
      ...(replyTo ? { replyTo } : {}),
      subject,
      html,
    });

    console.log('[BookHaven Mailer] Email sent:', info.messageId);
  } catch (err) {
    console.error('[BookHaven Mailer] SMTP delivery failed:', err);
    throw new EmailDeliveryError(
      'Unable to send the verification email. Please try again shortly.',
      502,
      'EMAIL_DELIVERY_FAILED'
    );
  } finally {
    transporter.close();
  }
}

export async function sendContactEmail({
  to,
  from,
  name,
  subject,
  message,
}: {
  to: string;
  from: string;
  name: string;
  subject: string;
  message: string;
}): Promise<void> {
  const { transporter, from: senderFrom, replyTo: baseReplyTo } = buildSmtpTransport();

  const html = `
    <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; padding: 32px; background: #FAF9F6; color: #18181B; border: 1px solid #E5E0D8;">
      <h1 style="margin: 0 0 8px; font-size: 22px; color: #0F4C75;">📬 New message from BookHaven</h1>
      <p style="margin: 0 0 24px; font-family: sans-serif; font-size: 13px; color: #52525B;">Sent from the contact page</p>
      <div style="background: #FFFFFF; padding: 20px; border: 1px solid #D4D4D8;">
        <p style="margin: 0 0 8px; font-family: sans-serif; font-size: 14px;"><strong>From:</strong> ${escapeHtml(name)}</p>
        <p style="margin: 0 0 8px; font-family: sans-serif; font-size: 14px;"><strong>Email:</strong> ${escapeHtml(from)}</p>
        <p style="margin: 0 0 16px; font-family: sans-serif; font-size: 14px;"><strong>Subject:</strong> ${escapeHtml(subject)}</p>
        <hr style="border: 0; border-top: 1px solid #E5E0D8; margin: 16px 0;" />
        <p style="white-space: pre-wrap; margin: 0; font-family: sans-serif; font-size: 14px; line-height: 1.6; color: #242321;">${escapeHtml(message)}</p>
      </div>
      <p style="color: #746f66; font-family: sans-serif; font-size: 12px; margin-top: 16px;">
        Reply directly to this email to respond to ${escapeHtml(name)}.
      </p>
    </div>
  `;

  try {
    await transporter.verify();
    console.log('[BookHaven Mailer] SMTP connection successful (contact)');

    const info = await transporter.sendMail({
      from: senderFrom,
      to,
      replyTo: baseReplyTo || from,
      subject: `[Contact] ${subject}`,
      text: `From: ${name} <${from}>\n\nSubject: ${subject}\n\n${message}`,
      html,
    });

    console.log('[BookHaven Mailer] Contact email sent:', info.messageId);
  } catch (err) {
    console.error('[BookHaven Mailer] Contact delivery failed:', err);
    throw new EmailDeliveryError(
      'Unable to send your message. Please try again shortly.',
      502,
      'EMAIL_DELIVERY_FAILED'
    );
  } finally {
    transporter.close();
  }
}