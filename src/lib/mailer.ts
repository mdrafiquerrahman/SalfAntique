import nodemailer from "nodemailer";
import { Resend } from "resend";

export interface SendMailOptions {
  to: string | string[];
  subject: string;
  html: string;
  replyTo?: string;
}

export interface SendMailResult {
  sent: boolean;
  provider?: "gmail" | "resend";
  error?: string;
}

export function isMailConfigured(): boolean {
  const hasGmail = Boolean(
    process.env.GMAIL_USER?.trim() && process.env.GMAIL_APP_PASSWORD?.trim()
  );
  const hasResend = Boolean(process.env.RESEND_API_KEY?.trim());
  return hasGmail || hasResend;
}

export async function sendMail(options: SendMailOptions): Promise<SendMailResult> {
  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailPass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");

  // Primary: Free Gmail SMTP (no DNS verification required)
  if (gmailUser && gmailPass) {
    try {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: gmailUser,
          pass: gmailPass,
        },
      });

      const fromName = process.env.MAIL_FROM_NAME?.trim() || "Ethenic Glitz";
      await transporter.sendMail({
        from: `"${fromName}" <${gmailUser}>`,
        to: Array.isArray(options.to) ? options.to.join(", ") : options.to,
        subject: options.subject,
        html: options.html,
        ...(options.replyTo ? { replyTo: options.replyTo } : {}),
      });

      return { sent: true, provider: "gmail" };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Gmail SMTP send failed";
      console.error("Gmail SMTP Error:", message);
      return { sent: false, provider: "gmail", error: message };
    }
  }

  // Fallback: Resend (if configured instead of Gmail)
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    try {
      const resend = new Resend(resendKey);
      const fromAddress =
        process.env.RESEND_FROM_EMAIL?.trim() || "Ethenic Glitz <onboarding@resend.dev>";

      const { error } = await resend.emails.send({
        from: fromAddress,
        to: options.to,
        subject: options.subject,
        html: options.html,
        ...(options.replyTo ? { replyTo: options.replyTo } : {}),
      });

      if (error) {
        console.error("Resend API Error:", error.message);
        return { sent: false, provider: "resend", error: error.message };
      }

      return { sent: true, provider: "resend" };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Resend send failed";
      console.error("Resend Error:", message);
      return { sent: false, provider: "resend", error: message };
    }
  }

  return { sent: false, error: "Email service not configured." };
}
