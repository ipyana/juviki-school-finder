/**
 * Sends the portal's emails (invitations, later password resets) through the school's mail
 * server, set in .env: SMTP_HOST, SMTP_PORT (465 = TLS, 587 = STARTTLS), SMTP_USER,
 * SMTP_PASSWORD and MAIL_FROM. Without SMTP_HOST nothing is sent and the portal shows the link
 * so an admin can pass it on by hand.
 */
import nodemailer, { type Transporter } from "nodemailer";

let transport: Transporter | null | undefined;

function getTransport(): Transporter | null {
  if (transport !== undefined) return transport;
  const host = process.env["SMTP_HOST"];
  if (!host) return (transport = null);
  const port = Number(process.env["SMTP_PORT"] ?? 465);
  transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: process.env["SMTP_USER"]
      ? { user: process.env["SMTP_USER"], pass: process.env["SMTP_PASSWORD"] ?? "" }
      : undefined,
  });
  return transport;
}

export function mailConfigured(): boolean {
  return getTransport() !== null;
}

/** Sends one email. Returns false when mail isn't set up or the server refused it. */
export async function sendMail(message: {
  to: string;
  subject: string;
  text: string;
  html: string;
}) {
  const t = getTransport();
  if (!t) return false;
  try {
    await t.sendMail({
      from: process.env["MAIL_FROM"] ?? process.env["SMTP_USER"],
      ...message,
    });
    return true;
  } catch (error) {
    console.error("Email could not be sent", error);
    return false;
  }
}
