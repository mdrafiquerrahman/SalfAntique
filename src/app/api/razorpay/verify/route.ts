import { NextResponse } from "next/server";
import crypto from "crypto";
import { getActiveProducts, getSiteSettings } from "@/lib/supabase/data";
import { createAdminClient } from "@/lib/supabase/admin";
import { escapeHtml, isNonEmptyString, isValidEmail } from "@/lib/security";
import { isMailConfigured, sendMail } from "@/lib/mailer";

type VerifyItemInput = {
  slug?: unknown;
  quantity?: unknown;
};

type CustomerDetailsInput = {
  name?: unknown;
  email?: unknown;
  phone?: unknown;
  address?: unknown;
  pincode?: unknown;
};

type VerifyPayload = {
  razorpay_order_id?: unknown;
  razorpay_payment_id?: unknown;
  razorpay_signature?: unknown;
  customerDetails?: CustomerDetailsInput;
  items?: unknown;
};

export async function POST(request: Request) {
  try {
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      console.error("Razorpay secret missing in environment variables");
      return NextResponse.json(
        { error: "Payment gateway not configured. Please add Razorpay keys to your environment variables." },
        { status: 500 }
      );
    }

    const payload = (await request.json().catch(() => null)) as VerifyPayload | null;
    if (
      !payload ||
      !isNonEmptyString(payload.razorpay_order_id, 200) ||
      !isNonEmptyString(payload.razorpay_payment_id, 200) ||
      !isNonEmptyString(payload.razorpay_signature, 256)
    ) {
      return NextResponse.json(
        { status: "error", message: "Invalid payment verification payload" },
        { status: 400 }
      );
    }

    const orderId = payload.razorpay_order_id.trim();
    const paymentId = payload.razorpay_payment_id.trim();
    const signature = payload.razorpay_signature.trim();

    const body = `${orderId}|${paymentId}`;
    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(body)
      .digest("hex");

    const expectedBuf = Buffer.from(expectedSignature, "utf8");
    const actualBuf = Buffer.from(signature, "utf8");
    const isAuthentic =
      expectedBuf.length === actualBuf.length &&
      crypto.timingSafeEqual(expectedBuf, actualBuf);

    if (!isAuthentic) {
      return NextResponse.json(
        { status: "error", message: "Invalid signature" },
        { status: 400 }
      );
    }

    const catalog = await getActiveProducts();
    const rawItems = Array.isArray(payload.items) ? (payload.items as VerifyItemInput[]) : [];
    const verifiedItems: { slug: string; name: string; quantity: number; price: number }[] = [];
    let verifiedTotal = 0;

    for (const item of rawItems) {
      if (!item || typeof item.slug !== "string") continue;
      const qty =
        typeof item.quantity === "number" && Number.isInteger(item.quantity) && item.quantity > 0
          ? item.quantity
          : 1;
      const product = catalog.find((p) => p.slug === item.slug);
      if (product) {
        verifiedItems.push({ slug: product.slug, name: product.name, quantity: qty, price: product.price });
        verifiedTotal += product.price * qty;
      }
    }

    const customerName = isNonEmptyString(payload.customerDetails?.name, 200)
      ? payload.customerDetails!.name.trim()
      : "Valued Client";
    const customerEmail = isValidEmail(payload.customerDetails?.email)
      ? payload.customerDetails!.email.trim()
      : undefined;
    const customerPhone = isNonEmptyString(payload.customerDetails?.phone, 40)
      ? payload.customerDetails!.phone.trim()
      : "";
    const shippingAddress = isNonEmptyString(payload.customerDetails?.address, 500)
      ? payload.customerDetails!.address.trim()
      : "";
    const shippingPincode = isNonEmptyString(payload.customerDetails?.pincode, 12)
      ? payload.customerDetails!.pincode.trim()
      : "";

    let orderNumber = "";
    let finalEmailTotal = verifiedTotal;
    let couponCode: string | null = null;
    let discountAmount = 0;

    // Update order in Supabase if service role client is available
    const admin = createAdminClient();
    if (admin) {
      const { data: existingOrder } = await admin
        .from("orders")
        .select("id, order_number, total_amount, coupon_code, discount_amount, payment_status")
        .eq("razorpay_order_id", orderId)
        .maybeSingle();

      if (existingOrder) {
        orderNumber = existingOrder.order_number;
        finalEmailTotal = existingOrder.total_amount;
        couponCode = existingOrder.coupon_code;
        discountAmount = existingOrder.discount_amount;

        await admin
          .from("orders")
          .update({
            razorpay_payment_id: paymentId,
            payment_status: "paid",
            order_status: "confirmed",
            customer_name: customerName,
            customer_email: customerEmail || "",
            customer_phone: customerPhone,
            shipping_address: shippingAddress,
            shipping_pincode: shippingPincode,
          })
          .eq("id", existingOrder.id);

        if (existingOrder.payment_status !== "paid" && existingOrder.coupon_code) {
          const { data: couponRow } = await admin
            .from("coupons")
            .select("id, used_count")
            .eq("code", existingOrder.coupon_code)
            .maybeSingle();
          if (couponRow) {
            await admin
              .from("coupons")
              .update({ used_count: (couponRow.used_count || 0) + 1 })
              .eq("id", couponRow.id);
          }
        }
      } else {
        orderNumber = `EG-${Date.now().toString().slice(-6)}`;
        await admin.from("orders").insert({
          order_number: orderNumber,
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
          customer_name: customerName,
          customer_email: customerEmail || "",
          customer_phone: customerPhone,
          shipping_address: shippingAddress,
          shipping_pincode: shippingPincode,
          items: verifiedItems,
          subtotal: verifiedTotal,
          discount_amount: 0,
          total_amount: verifiedTotal,
          payment_status: "paid",
          order_status: "confirmed",
        });
      }
    }

    const itemsHtml = verifiedItems
      .map(
        (item) => `
        <tr style="border-bottom: 1px solid rgba(197, 160, 89, 0.05);">
          <td style="padding: 10px 0; font-size: 14px;">${escapeHtml(item.name)}</td>
          <td style="text-align: right; padding: 10px 0; font-size: 14px;">${item.quantity}</td>
          <td style="text-align: right; padding: 10px 0; font-size: 14px;">₹${item.price.toLocaleString("en-IN")}</td>
        </tr>
      `
      )
      .join("");

    if (isMailConfigured()) {
      try {
        const settings = await getSiteSettings().catch(() => null);
        const adminEmail =
          process.env.ADMIN_NOTIFICATION_EMAIL?.trim() ||
          settings?.email?.trim() ||
          process.env.GMAIL_USER?.trim() ||
          "glitzethenic@gmail.com";

        const subject = `Acquisition Confirmed${orderNumber ? ` - ${orderNumber}` : ""} - ETHENIC GLITZ`;
        const emailHtml = `
            <div style="font-family: serif; background-color: #0a0a0a; color: #f5f5f5; padding: 40px; border: 1px solid #c5a059;">
              <h1 style="color: #c5a059; font-style: italic; border-bottom: 1px solid #c5a059; padding-bottom: 20px;">Acquisition Confirmed</h1>
              <p>Dear ${escapeHtml(customerName)},</p>
              <p>Your selection has been secured. Our curators are preparing your treasures for private delivery.</p>
              ${orderNumber ? `<p style="font-size: 12px; color: #ccc;">Order No: ${escapeHtml(orderNumber)}</p>` : ""}
              ${customerEmail ? `<p style="font-size: 12px; color: #ccc;">Email: ${escapeHtml(customerEmail)}</p>` : ""}
              ${customerPhone ? `<p style="font-size: 12px; color: #ccc;">Phone: ${escapeHtml(customerPhone)}</p>` : ""}
              ${shippingAddress ? `<p style="font-size: 12px; color: #ccc;">Address: ${escapeHtml(shippingAddress)}${shippingPincode ? ` - ${escapeHtml(shippingPincode)}` : ""}</p>` : ""}
              <div style="margin: 30px 0; padding: 20px; background-color: rgba(197, 160, 89, 0.05); border: 1px solid rgba(197, 160, 89, 0.2);">
                <h3 style="color: #c5a059; margin-top: 0;">Order Summary</h3>
                <table style="width: 100%; border-collapse: collapse;">
                  <thead>
                    <tr style="border-bottom: 1px solid rgba(197, 160, 89, 0.1);">
                      <th style="text-align: left; padding: 10px 0; font-size: 12px; text-transform: uppercase;">Item</th>
                      <th style="text-align: right; padding: 10px 0; font-size: 12px; text-transform: uppercase;">Qty</th>
                      <th style="text-align: right; padding: 10px 0; font-size: 12px; text-transform: uppercase;">Price</th>
                    </tr>
                  </thead>
                  <tbody>${itemsHtml}</tbody>
                  <tfoot>
                    ${couponCode && discountAmount > 0 ? `<tr><td colspan="2" style="padding-top: 10px; font-size: 12px; color: #aaa;">Discount (${escapeHtml(couponCode)})</td><td style="padding-top: 10px; text-align: right; font-size: 13px; color: #7ee787;">-₹${discountAmount.toLocaleString("en-IN")}</td></tr>` : ""}
                    <tr>
                      <td colspan="2" style="padding-top: 20px; font-weight: bold; text-transform: uppercase; font-size: 12px; color: #c5a059;">Total Acquisition Value</td>
                      <td style="padding-top: 20px; text-align: right; font-weight: bold; font-size: 18px; color: #c5a059;">₹${finalEmailTotal.toLocaleString("en-IN")}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <p style="font-size: 12px; color: #888; margin-top: 40px; border-top: 1px solid rgba(197, 160, 89, 0.1); padding-top: 20px;">
                Order ID: ${escapeHtml(orderId)}<br>
                Payment ID: ${escapeHtml(paymentId)}
              </p>
              <p style="font-style: italic; color: #c5a059;">Thank you for preserving history with ETHENIC GLITZ.</p>
            </div>
          `;

        // Using Gmail SMTP sends directly to both customer AND store admin!
        if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD && customerEmail) {
          await Promise.all([
            sendMail({
              to: customerEmail,
              subject,
              html: emailHtml,
              replyTo: adminEmail,
            }),
            ...(customerEmail.toLowerCase() !== adminEmail.toLowerCase()
              ? [
                  sendMail({
                    to: adminEmail,
                    subject: `[New Order] ${subject}`,
                    html: emailHtml,
                    replyTo: customerEmail,
                  }),
                ]
              : []),
          ]);
        } else {
          await sendMail({
            to: adminEmail,
            subject,
            html: emailHtml,
            ...(customerEmail ? { replyTo: customerEmail } : {}),
          });
        }
      } catch (emailError) {
        console.error("Failed to send confirmation email:", emailError);
      }
    }

    return NextResponse.json({ status: "ok", orderNumber });
  } catch (error) {
    console.error("Razorpay verification failed:", error);
    return NextResponse.json({ error: "Verification failed" }, { status: 500 });
  }
}
