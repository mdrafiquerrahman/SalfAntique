import type { CouponRecord } from "./types";

export interface CouponEvaluation {
  valid: boolean;
  message?: string;
  discountAmount: number;
  couponCode?: string;
}

export function evaluateCoupon(
  coupon: CouponRecord | null,
  subtotal: number
): CouponEvaluation {
  if (!coupon) {
    return { valid: false, message: "Invalid coupon code.", discountAmount: 0 };
  }
  if (!coupon.is_active) {
    return { valid: false, message: "This coupon is currently inactive.", discountAmount: 0 };
  }
  if (coupon.expires_at && new Date(coupon.expires_at).getTime() < Date.now()) {
    return { valid: false, message: "This coupon has expired.", discountAmount: 0 };
  }
  if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
    return { valid: false, message: "This coupon usage limit has been reached.", discountAmount: 0 };
  }
  if (subtotal < coupon.min_order_amount) {
    return {
      valid: false,
      message: `Minimum order of ₹${coupon.min_order_amount.toLocaleString("en-IN")} required for this coupon.`,
      discountAmount: 0,
    };
  }

  let discount = 0;
  if (coupon.discount_type === "percent") {
    discount = Math.round((subtotal * coupon.discount_value) / 100);
    if (coupon.max_discount !== null && discount > coupon.max_discount) {
      discount = coupon.max_discount;
    }
  } else {
    discount = coupon.discount_value;
  }

  // Keep total >= ₹1 so Razorpay can process valid payable orders
  const maxAllowed = Math.max(0, subtotal - 1);
  discount = Math.min(Math.max(0, discount), maxAllowed);

  return {
    valid: true,
    discountAmount: discount,
    couponCode: coupon.code,
    message: `Coupon ${coupon.code} applied! You save ₹${discount.toLocaleString("en-IN")}.`,
  };
}
