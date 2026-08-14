import 'server-only';

/**
 * Outbound email.
 *
 * NO TRANSPORT IS CONFIGURED YET. The default implementation writes the message
 * to the server log and reports success, so the password-reset flow is complete
 * and testable end-to-end without a mail provider.
 *
 * That is a deliberate, temporary compromise and it has a sharp edge: in
 * production a reset link would land in the application log rather than the
 * user's inbox, and anyone who can read logs could use it. `assertMailerReady()`
 * therefore refuses to run the console transport when NODE_ENV=production
 * unless AUTH_ALLOW_CONSOLE_MAIL=1 is set explicitly.
 *
 * TO CONFIGURE IN hPanel (Emails → Email Accounts, then Node.js app → env vars):
 *   MAIL_TRANSPORT=smtp
 *   MAIL_HOST=smtp.hostinger.com
 *   MAIL_PORT=465
 *   MAIL_SECURE=true
 *   MAIL_USER=no-reply@taxiq.africa      (a real mailbox you create in hPanel)
 *   MAIL_PASSWORD=…                      (that mailbox's password)
 *   MAIL_FROM="TaxIQ Africa <no-reply@taxiq.africa>"
 * Then add a nodemailer-backed SmtpTransport below. Nothing else changes —
 * call sites only ever see this interface.
 */

export interface MailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface MailTransport {
  readonly name: string;
  send(message: MailMessage): Promise<void>;
}

class ConsoleTransport implements MailTransport {
  readonly name = 'console';
  async send(message: MailMessage): Promise<void> {
    console.warn(
      [
        '─── EMAIL NOT SENT (no transport configured) ───',
        `to:      ${message.to}`,
        `subject: ${message.subject}`,
        message.text,
        '────────────────────────────────────────────────',
      ].join('\n')
    );
  }
}

let transport: MailTransport = new ConsoleTransport();

/** Swap in a real transport at startup, or from a test. */
export function setMailTransport(next: MailTransport): void {
  transport = next;
}

export function getMailTransport(): MailTransport {
  return transport;
}

/**
 * Refuse to silently drop mail in production.
 * Throwing here surfaces the misconfiguration at the first reset attempt
 * instead of letting users wait for an email that will never arrive.
 */
export function assertMailerReady(): void {
  if (
    process.env.NODE_ENV === 'production' &&
    transport.name === 'console' &&
    process.env.AUTH_ALLOW_CONSOLE_MAIL !== '1'
  ) {
    throw new Error(
      'No mail transport configured. Set MAIL_* environment variables in hPanel, ' +
        'or set AUTH_ALLOW_CONSOLE_MAIL=1 to accept that reset links will be written to the log.'
    );
  }
}

export async function sendMail(message: MailMessage): Promise<void> {
  assertMailerReady();
  await transport.send(message);
}

export function passwordResetEmail(
  resetUrl: string,
  expiresMinutes: number
): Omit<MailMessage, 'to'> {
  return {
    subject: 'Reset your TaxIQ password',
    text: [
      'You asked to reset your TaxIQ Africa password.',
      '',
      `Open this link within ${expiresMinutes} minutes:`,
      resetUrl,
      '',
      'If you did not ask for this, ignore this message. Your password has not changed.',
    ].join('\n'),
  };
}

export function firmInviteEmail(args: {
  firmName: string;
  inviterName: string;
  role: string;
  acceptUrl: string;
  expiresDays: number;
}): Omit<MailMessage, 'to'> {
  return {
    subject: `${args.inviterName} invited you to join ${args.firmName} on TaxIQ`,
    text: [
      `${args.inviterName} has invited you to join ${args.firmName} on TaxIQ Africa as a ${args.role}.`,
      '',
      `Accept within ${args.expiresDays} days:`,
      args.acceptUrl,
      '',
      'If you were not expecting this, ignore this message — nothing happens until the link is used.',
    ].join('\n'),
  };
}
