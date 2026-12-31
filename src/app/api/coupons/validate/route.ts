import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getActiveProducts } from "@/lib/supabase/data";
import { evaluateCoupon } from "@/lib/coupons";
import type { CouponRecord } from "@/lib/types";

type ValidatePayload = {
  code?: unknown;
  items?: unknown;
};

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => null)) as ValidatePayload | null;
    if (!body || typeof body.code !== "string" || body.code.trim().length === 0) {
      return NextResponse.json({ valid: false, message: "Please enter a coupon code." }, { status: 400 });
    }

    const admin = createAdminClient();
    if (!admin) {
      return NextResponse.json(
        {
          valid: false,
          message: "Coupons require SUPABASE_SERVICE_ROLE_KEY to be configured.",
        },
        { status: 503 }
      );
    }

    const catalog = await getActiveProducts();
    let subtotal = 0;
    if (Array.isArray(body.items)) {
      for (const raw of body.items as { slug?: unknown; quantity?: unknown }[]) {
        if (!raw || typeof raw.slug !== "string") continue;
        const qty =
          typeof raw.quantity === "number" && Number.isInteger(raw.quantity) && raw.quantity > 0 && raw.quantity <= 100
            ? raw.quantity
            : 1;
        const product = catalog.find((p) => p.slug === raw.slug);
        if (product) subtotal += product.price * qty;
      }
    }

    if (subtotal <= 0) {
      return NextResponse.json({ valid: false, message: "Cart is empty." }, { status: 400 });
    }

    const code = body.code.trim().toUpperCase();
    const { data, error } = await admin
      .from("coupons")
      .select("*")
      .eq("code", code)
      .maybeSingle();

    if (error) {
      console.error("Coupon lookup error:", error.message);
      return NextResponse.json({ valid: false, message: "Could not validate coupon." }, { status: 500 });
    }

    const result = evaluateCoupon((data as CouponRecord | null) ?? null, subtotal);
    return NextResponse.json({
      ...result,
      subtotal,
      totalAfterDiscount: Math.max(0, subtotal - result.discountAmount),
    });
  } catch (error) {
    console.error("Coupon validation error:", error);
    return NextResponse.json({ valid: false, message: "Coupon validation failed." }, { status: 500 });
  }
}
