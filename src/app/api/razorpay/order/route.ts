import { NextResponse } from "next/server";
import Razorpay from "razorpay";
import { getActiveProducts } from "@/lib/supabase/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { evaluateCoupon } from "@/lib/coupons";
import type { CouponRecord, OrderItem } from "@/lib/types";

type OrderItemInput = {
  slug?: unknown;
  quantity?: unknown;
};

type CustomerInput = {
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  address?: unknown;
  pincode?: unknown;
};

type OrderRequestBody = {
  items?: unknown;
  couponCode?: unknown;
  customerDetails?: CustomerInput;
};

type RazorpayErrorShape = {
  message?: string;
  description?: string;
  code?: string | number;
  metadata?: Record<string, unknown>;
  error?: {
    description?: string;
    code?: string | number;
  };
};

function generateOrderNumber() {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(
    d.getDate()
  ).padStart(2, "0")}`;
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `EG-${stamp}-${rand}`;
}

export async function POST(request: Request) {
  try {
    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      console.error("Razorpay credentials missing in environment variables");
      return NextResponse.json(
        { error: "Payment gateway not configured. Please add Razorpay keys to your environment variables." },
        { status: 500 }
      );
    }

    const body = (await request.json().catch(() => null)) as OrderRequestBody | null;
    if (!body || !Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { error: "Invalid order request. Cart items are required." },
        { status: 400 }
      );
    }

    const catalog = await getActiveProducts();
    let subtotalInInr = 0;
    const verifiedItems: OrderItem[] = [];

    for (const rawItem of body.items as OrderItemInput[]) {
      if (!rawItem || typeof rawItem.slug !== "string") {
        return NextResponse.json({ error: "Invalid item identifier." }, { status: 400 });
      }

      const quantity = rawItem.quantity;
      if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
        return NextResponse.json({ error: `Invalid quantity for item: ${rawItem.slug}` }, { status: 400 });
      }

      const product = catalog.find((p) => p.slug === rawItem.slug);
      if (!product) {
        return NextResponse.json({ error: `Product not found: ${rawItem.slug}` }, { status: 400 });
      }

      subtotalInInr += product.price * quantity;
      verifiedItems.push({
        slug: product.slug,
        name: product.name,
        quantity,
        price: product.price,
        image: product.image || null,
      });
    }

    if (subtotalInInr <= 0) {
      return NextResponse.json({ error: "Order total must be greater than zero." }, { status: 400 });
    }

    // Optional server-side coupon evaluation
    let discountAmount = 0;
    let appliedCouponCode: string | null = null;
    const admin = createAdminClient();

    if (typeof body.couponCode === "string" && body.couponCode.trim().length > 0 && admin) {
      const normalizedCode = body.couponCode.trim().toUpperCase();
      const { data: couponData } = await admin
        .from("coupons")
        .select("*")
        .eq("code", normalizedCode)
        .maybeSingle();

      const evaluation = evaluateCoupon((couponData as CouponRecord | null) ?? null, subtotalInInr);
      if (!evaluation.valid) {
        return NextResponse.json({ error: evaluation.message || "Invalid coupon code." }, { status: 400 });
      }
      discountAmount = evaluation.discountAmount;
      appliedCouponCode = evaluation.couponCode || normalizedCode;
    }

    const totalAmountInInr = Math.max(1, subtotalInInr - discountAmount);

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const orderNumber = generateOrderNumber();
    const order = await razorpay.orders.create({
      amount: Math.round(totalAmountInInr * 100), // Razorpay expects paise
      currency: "INR",
      receipt: orderNumber,
    });

    // Save pending order in Supabase when service role key is configured
    if (admin) {
      const customer = body.customerDetails;
      const { error: dbErr } = await admin.from("orders").insert({
        order_number: orderNumber,
        razorpay_order_id: order.id,
        customer_name: typeof customer?.name === "string" ? customer.name.trim() : "Guest",
        customer_email: typeof customer?.email === "string" ? customer.email.trim() : "",
        customer_phone: typeof customer?.phone === "string" ? customer.phone.trim() : "",
        shipping_address: typeof customer?.address === "string" ? customer.address.trim() : "",
        shipping_pincode: typeof customer?.pincode === "string" ? customer.pincode.trim() : "",
        items: verifiedItems,
        subtotal: subtotalInInr,
        coupon_code: appliedCouponCode,
        discount_amount: discountAmount,
        total_amount: totalAmountInInr,
        currency: "INR",
        payment_status: "pending",
        order_status: "pending",
      });
      if (dbErr) {
        console.error("Failed to save pending order in Supabase:", dbErr.message);
      }
    }

    return NextResponse.json({
      ...order,
      order_number: orderNumber,
      subtotal: subtotalInInr,
      discount_amount: discountAmount,
      coupon_code: appliedCouponCode,
      total_amount: totalAmountInInr,
    });
  } catch (error: unknown) {
    const err = (typeof error === "object" && error !== null ? error : {}) as RazorpayErrorShape;
    const message = err.error?.description || err.description || err.message || "Failed to create order";
    console.error("Razorpay order creation failed detailed:", {
      message,
      description: err.description,
      code: err.code ?? err.error?.code,
      metadata: err.metadata,
    });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
