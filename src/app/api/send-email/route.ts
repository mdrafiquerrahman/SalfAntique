import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { escapeHtml, isNonEmptyString, isValidEmail } from "@/lib/security";
import { getSupabasePublicConfig } from "@/lib/supabase/server";
import { getSiteSettings } from "@/lib/supabase/data";
import { isMailConfigured, sendMail } from "@/lib/mailer";

type SupportRequestPayload = {
  purpose?: unknown;
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  jewelryType?: unknown;
  message?: unknown;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as SupportRequestPayload | null;
    if (
      !body ||
      !isNonEmptyString(body.name, 200) ||
      !isValidEmail(body.email) ||
      !isNonEmptyString(body.phone, 40) ||
      !isNonEmptyString(body.jewelryType, 120)
    ) {
      return NextResponse.json(
        { error: "Please provide valid name, email, phone, and jewelry type." },
        { status: 400 }
      );
    }

    const purpose = isNonEmptyString(body.purpose, 100) ? body.purpose.trim() : "Support";
    const name = body.name.trim();
    const email = body.email.trim().toLowerCase();
    const phone = body.phone.trim();
    const jewelryType = body.jewelryType.trim();
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 2000) : "";

    // Save inquiry to Supabase (anon insert allowed by RLS; reads remain admin-only)
    let savedToDb = false;
    const { url, key } = getSupabasePublicConfig();
    if (url && key) {
      const supabase = createSupabaseClient(url, key, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const { error: dbErr } = await supabase.from("inquiries").insert({
        purpose,
        name,
        email,
        phone,
        jewelry_type: jewelryType,
        message,
      });
      if (!dbErr) {
        savedToDb = true;
      } else {
        console.error("Inquiry DB insert error:", dbErr.message);
      }
    }

    if (!isMailConfigured()) {
      if (savedToDb) {
        return NextResponse.json({ success: true });
      }
      return NextResponse.json(
        { error: "Email service not configured." },
        { status: 500 }
      );
    }

    const settings = await getSiteSettings().catch(() => null);
    const adminEmail =
      process.env.ADMIN_NOTIFICATION_EMAIL?.trim() ||
      settings?.email?.trim() ||
      process.env.GMAIL_USER?.trim() ||
      "glitzethenic@gmail.com";

    const result = await sendMail({
      to: adminEmail,
      replyTo: email,
      subject: `New Customer Support Request - ${name}`,
      html: `
        <div style="font-family: serif; padding: 20px; color: #1a1a15;">
          <h1 style="border-bottom: 1px solid #0f2d1f; padding-bottom: 10px; text-transform: uppercase;">New Support Request</h1>
          <p><strong>Purpose:</strong> ${escapeHtml(purpose)}</p>
          <p><strong>Name:</strong> ${escapeHtml(name)}</p>
          <p><strong>Email:</strong> ${escapeHtml(email)}</p>
          <p><strong>Phone:</strong> ${escapeHtml(phone)}</p>
          <p><strong>Jewelry Type:</strong> ${escapeHtml(jewelryType)}</p>
          <p><strong>Message:</strong> ${escapeHtml(message || "No additional message")}</p>
        </div>
      `,
    });

    if (!result.sent && !savedToDb) {
      return NextResponse.json({ error: result.error || "Failed to send email." }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
