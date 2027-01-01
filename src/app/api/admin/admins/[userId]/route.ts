import { NextResponse } from "next/server";
import { verifyAdminSession } from "@/lib/supabase/data";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const session = await verifyAdminSession();
  if (!session.isAuthenticated || !session.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!session.isOwner) {
    return NextResponse.json({ error: "Only the store owner can reset passwords." }, { status: 403 });
  }

  const { userId } = await params;
  if (!UUID_REGEX.test(userId)) {
    return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is required." },
      { status: 503 }
    );
  }

  const body = (await request.json().catch(() => null)) as { password?: unknown } | null;
  const password = typeof body?.password === "string" ? body.password : "";
  if (password.length < 8 || password.length > 128) {
    return NextResponse.json(
      { error: "Password must be at least 8 characters long." },
      { status: 400 }
    );
  }

  const { data: target } = await admin
    .from("admin_users")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (!target) {
    return NextResponse.json({ error: "Admin not found." }, { status: 404 });
  }

  const { error } = await admin.auth.admin.updateUserById(userId, { password });
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ userId: string }> }
) {
  const session = await verifyAdminSession();
  if (!session.isAuthenticated || !session.isAdmin || !session.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!session.isOwner) {
    return NextResponse.json({ error: "Only the store owner can remove admins." }, { status: 403 });
  }

  const { userId } = await params;
  if (!UUID_REGEX.test(userId)) {
    return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
  }

  if (userId === session.user.id) {
    return NextResponse.json({ error: "You cannot remove your own owner account." }, { status: 400 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "SUPABASE_SERVICE_ROLE_KEY is required." },
      { status: 503 }
    );
  }

  const { data: target } = await admin
    .from("admin_users")
    .select("user_id, role")
    .eq("user_id", userId)
    .maybeSingle();

  if (!target) {
    return NextResponse.json({ error: "Admin not found." }, { status: 404 });
  }
  if (target.role === "owner") {
    return NextResponse.json({ error: "Owner accounts cannot be removed here." }, { status: 400 });
  }

  const { error: deleteErr } = await admin.from("admin_users").delete().eq("user_id", userId);
  if (deleteErr) {
    return NextResponse.json({ error: deleteErr.message }, { status: 500 });
  }

  // Also sign them out / revoke sessions by banning login immediately if desired? No,
  // admin_users check already blocks all RLS + /admin access immediately on the next request.
  return NextResponse.json({ success: true });
}
