import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { escapeHtml, isValidEmail } from "@/lib/security";
import { getSupabasePublicConfig } from "@/lib/supabase/server";
import { getSiteSettings } from "@/lib/supabase/data";
import { isMailConfigured, sendMail } from "@/lib/mailer";

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as { email?: unknown } | null;
    if (!body || !isValidEmail(body.email)) {
      return NextResponse.json({ error: "Please provide a valid email address." }, { status: 400 });
    }

    const email = body.email.trim().toLowerCase();

    // Save subscriber in Supabase (anon insert allowed by RLS; reads remain admin-only)
    let savedToDb = false;
    const { url, key } = getSupabasePublicConfig();
    if (url && key) {
      const supabase = createSupabaseClient(url, key, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const { error: dbErr } = await supabase
        .from("newsletter_subscribers")
        .insert({ email });
      if (!dbErr || dbErr.code === "23505") {
        savedToDb = true;
      } else {
        console.error("Newsletter DB insert error:", dbErr.message);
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

    const html = `
      <div style="font-family: serif; padding: 40px; color: #1a1a15; background-color: #fdfdfc; border: 1px solid #c5a059;">
        <h1 style="text-align: center; text-transform: uppercase; letter-spacing: 3px;">Welcome to the Archive</h1>
        <p style="font-style: italic; font-size: 16px;">Subscriber: ${escapeHtml(email)}</p>
        <p style="font-style: italic; font-size: 16px;">Thank you for joining the Ethenic Glitz inner circle.</p>
        <p>You now have early access to our newest antique acquisitions and private collections.</p>
        <div style="text-align: center; margin: 30px 0;">
          <a href="https://ethenicglitz.com/" style="padding: 12px 24px; background: #0f2d1f; color: #fff; text-decoration: none; text-transform: uppercase; font-size: 12px;">Explore the Collection</a>
        </div>
      </div>
    `;

    const recipient =
      process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD ? email : adminEmail;

    const result = await sendMail({
      to: recipient,
      replyTo: process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD ? adminEmail : email,
      subject: "Welcome to the Ethenic Glitz Archive",
      html,
    });

    if (!result.sent && !savedToDb) {
      return NextResponse.json({ error: result.error || "Failed to send email." }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Newsletter API Error:", error);
    return NextResponse.json({ error: (error as Error).message }, { status: 500 });
  }
}
