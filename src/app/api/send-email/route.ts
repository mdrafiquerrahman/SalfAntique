import { Resend } from "resend";
import { NextResponse } from "next/server";
import { escapeHtml, isNonEmptyString, isValidEmail } from "@/lib/security";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "@/lib/supabase/server";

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

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      if (savedToDb) {
        return NextResponse.json({ success: true });
      }
      console.error("Missing RESEND_API_KEY in environment variables");
      return NextResponse.json(
        { error: "Email service not configured. Please add RESEND_API_KEY to your environment variables." },
        { status: 500 }
      );
    }

    const resend = new Resend(apiKey);
    const fromAddress = process.env.RESEND_FROM_EMAIL || "Ethenic Glitz <onboarding@resend.dev>";
    const toAddress = process.env.ADMIN_NOTIFICATION_EMAIL || "rafiquerrahman66@gmail.com";

    const { data, error } = await resend.emails.send({
      from: fromAddress,
      to: [toAddress], // Set ADMIN_NOTIFICATION_EMAIL / verified domain in production
      replyTo: email,
      subject: `New Customer Support Request - ${name}`,
      html: `
        <div style="font-family: serif; padding: 20px; color: #1a1a15;">
          <h1 style="border-bottom: 1px solid #0f2d1f; padding-bottom: 10px; text-transform: uppercase;">New Support Request</h1>
          <p><strong>Name:</strong> ${escapeHtml(name)}</p>
          <p><strong>Email:</strong> ${escapeHtml(email)}</p>
          <p><strong>Phone:</strong> ${escapeHtml(phone)}</p>
          <p><strong>Jewelry Type:</strong> ${escapeHtml(jewelryType)}</p>
          <p><strong>Message:</strong> ${escapeHtml(message || "No additional message")}</p>
        </div>
      `,
    });

    if (error) {
      return NextResponse.json({ error }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
