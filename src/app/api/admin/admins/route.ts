import { NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/supabase/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { isValidEmail } from "@/lib/security";

export async function GET() {
  const session = await verifyAdminSession();
  if (!session.isAuthenticated || !session.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!session.isOwner) {
    return NextResponse.json({ error: "Only the store owner can manage admins." }, { status: 403 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is required to manage admins." },
      { status: 503 }
    );
  }

  const { data, error } = await admin
    .from("admin_users")
    .select("user_id, email, role, created_at")
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ admins: data ?? [] });
}

export async function POST(request: Request) {
  const session = await verifyAdminSession();
  if (!session.isAuthenticated || !session.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!session.isOwner) {
    return NextResponse.json({ error: "Only the store owner can add admins." }, { status: 403 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is required to add admins." },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => null)) as {
    email?: unknown;
    password?: unknown;
  } | null;

  if (!body || !isValidEmail(body.email)) {
    return NextResponse.json({ error: "Please provide a valid email address." }, { status: 400 });
  }

  const email = body.email.trim().toLowerCase();
  const password = typeof body.password === "string" ? body.password : "";

  if (password.length < 8 || password.length > 128) {
    return NextResponse.json(
      { error: "Password must be at least 8 characters long." },
      { status: 400 }
    );
  }

  // Create user in Supabase Auth (auto-confirmed)
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  let userId = created?.user?.id ?? null;

  if (createError) {
    // If user already exists in auth.users, grant admin role to that existing user
    const msg = createError.message.toLowerCase();
    if (msg.includes("already") || msg.includes("exists")) {
      const { data: listData, error: listErr } = await admin.auth.admin.listUsers({
        page: 1,
        perPage: 1000,
      });
      if (listErr) {
        return NextResponse.json({ error: listErr.message }, { status: 500 });
      }
      const existing = listData.users.find((u) => u.email?.toLowerCase() === email);
      if (!existing) {
        return NextResponse.json({ error: createError.message }, { status: 400 });
      }
      userId = existing.id;
    } else {
      return NextResponse.json({ error: createError.message }, { status: 400 });
    }
  }

  if (!userId) {
    return NextResponse.json({ error: "Could not create admin user." }, { status: 500 });
  }

  const { data: inserted, error: insertErr } = await admin
    .from("admin_users")
    .upsert({ user_id: userId, email, role: "admin" }, { onConflict: "user_id" })
    .select("user_id, email, role, created_at")
    .single();

  if (insertErr) {
    return NextResponse.json({ error: insertErr.message }, { status: 500 });
  }

  return NextResponse.json({ admin: inserted }, { status: 201 });
}
