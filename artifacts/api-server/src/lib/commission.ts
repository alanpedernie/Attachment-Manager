/**
 * commission.ts — Pure commission calculation engine.
 *
 * Takes a commission plan and order facts; returns amount + calculation note.
 * No database access — all IO is done by callers.
 *
 * Supported models:
 *   fixed_per_order   $1.00 flat per completed order
 *   percent_product   2%  of product value
 *   percent_total     1%  of (product + shipping + delivery fees)
 *   fixed_per_item    $0.10 × quantity
 *   tiered            bracket table on order value
 *   hybrid            fixed_per_item + percent_product combined
 *   category_based    per-category rate lookup
 *   volume_bonus      (calculated monthly, not per order — returns 0 here)
 */

export interface CommissionInput {
  model: string;
  fixedAmount?: string | null;
  percentRate?: string | null;
  percentBase?: string | null;
  tiers?: TierRow[] | null;
  volumeTiers?: VolumeTier[] | null;
  categoryRates?: Record<string, { type: string; value: number }> | null;
  // Order facts
  quantity: number;
  productValue: number;   // USD value of the product
  totalOrderValue: number; // product + shipping + delivery
  productCategory?: string | null;
}

export interface CommissionResult {
  amount: number;
  model: string;
  baseValue: number;
  rateApplied: number;
  itemCount: number;
  calculationNote: string;
}

interface TierRow {
  min_usd: number;
  max_usd: number | null;
  type: 'fixed' | 'percent';
  value: number;
}

interface VolumeTier {
  min_orders: number;
  bonus_usd: number;
}

function n(v: string | null | undefined): number {
  if (v == null) return 0;
  const x = parseFloat(String(v));
  return isNaN(x) ? 0 : x;
}

export function calculateCommission(plan: CommissionInput): CommissionResult {
  const qty = Math.max(1, Math.round(plan.quantity));
  const productVal = Math.max(0, plan.productValue);
  const totalVal = Math.max(0, plan.totalOrderValue);
  const fixed = n(plan.fixedAmount);
  const rate = n(plan.percentRate) / 100; // percentRate is stored as a whole number (e.g. 5 = 5%), divide by 100 for calculations

  switch (plan.model) {
    case 'fixed_per_order': {
      return {
        amount: fixed,
        model: plan.model,
        baseValue: 1,
        rateApplied: fixed,
        itemCount: 1,
        calculationNote: `$${fixed.toFixed(4)} fixed per order`,
      };
    }

    case 'percent_product': {
      const amount = productVal * rate;
      return {
        amount,
        model: plan.model,
        baseValue: productVal,
        rateApplied: rate,
        itemCount: qty,
        calculationNote: `${(rate * 100).toFixed(2)}% × $${productVal.toFixed(2)} product value = $${amount.toFixed(4)}`,
      };
    }

    case 'percent_total': {
      const base = plan.percentBase === 'product_value' ? productVal : totalVal;
      const amount = base * rate;
      return {
        amount,
        model: plan.model,
        baseValue: base,
        rateApplied: rate,
        itemCount: qty,
        calculationNote: `${(rate * 100).toFixed(2)}% × $${base.toFixed(2)} (${plan.percentBase ?? 'total'}) = $${amount.toFixed(4)}`,
      };
    }

    case 'fixed_per_item': {
      const amount = fixed * qty;
      return {
        amount,
        model: plan.model,
        baseValue: fixed,
        rateApplied: fixed,
        itemCount: qty,
        calculationNote: `$${fixed.toFixed(4)} × ${qty} items = $${amount.toFixed(4)}`,
      };
    }

    case 'tiered': {
      const tiers: TierRow[] = (plan.tiers as TierRow[]) ?? [];
      const base = totalVal;
      let amount = 0;
      let note = `Tiered on $${base.toFixed(2)}`;
      for (const tier of tiers) {
        const inRange =
          base >= tier.min_usd && (tier.max_usd == null || base <= tier.max_usd);
        if (inRange) {
          if (tier.type === 'fixed') {
            amount = tier.value;
            note += ` → tier [$${tier.min_usd}–${tier.max_usd ?? '∞'}] fixed $${tier.value}`;
          } else {
            amount = base * (tier.value / 100);
            note += ` → tier [$${tier.min_usd}–${tier.max_usd ?? '∞'}] ${tier.value}% = $${amount.toFixed(4)}`;
          }
          break;
        }
      }
      return {
        amount,
        model: plan.model,
        baseValue: base,
        rateApplied: 0,
        itemCount: qty,
        calculationNote: note,
      };
    }

    case 'hybrid': {
      const perItemAmt = fixed * qty;
      const percentAmt = productVal * rate;
      const amount = perItemAmt + percentAmt;
      return {
        amount,
        model: plan.model,
        baseValue: productVal,
        rateApplied: rate,
        itemCount: qty,
        calculationNote:
          `($${fixed.toFixed(4)} × ${qty} items) + ` +
          `(${(rate * 100).toFixed(2)}% × $${productVal.toFixed(2)}) = $${amount.toFixed(4)}`,
      };
    }

    case 'category_based': {
      const cat = (plan.productCategory ?? '').toLowerCase();
      const rates = (plan.categoryRates ?? {}) as Record<
        string,
        { type: string; value: number }
      >;
      const rule = rates[cat] ?? rates['*'];
      if (!rule) {
        return {
          amount: 0,
          model: plan.model,
          baseValue: 0,
          rateApplied: 0,
          itemCount: qty,
          calculationNote: `No category rate for "${cat}"`,
        };
      }
      let amount = 0;
      let note = `Category "${cat}": `;
      if (rule.type === 'fixed_per_item') {
        amount = rule.value * qty;
        note += `$${rule.value} × ${qty} = $${amount.toFixed(4)}`;
      } else if (rule.type === 'percent') {
        amount = productVal * (rule.value / 100);
        note += `${rule.value}% × $${productVal.toFixed(2)} = $${amount.toFixed(4)}`;
      } else {
        amount = rule.value;
        note += `fixed $${rule.value}`;
      }
      return {
        amount,
        model: plan.model,
        baseValue: productVal,
        rateApplied: rule.value,
        itemCount: qty,
        calculationNote: note,
      };
    }

    case 'volume_bonus':
      // Volume bonuses are credited at month-end, not per-order.
      return {
        amount: 0,
        model: plan.model,
        baseValue: 0,
        rateApplied: 0,
        itemCount: qty,
        calculationNote: 'Volume bonus — credited at month-end, not per order',
      };

    default:
      return {
        amount: 0,
        model: plan.model,
        baseValue: 0,
        rateApplied: 0,
        itemCount: qty,
        calculationNote: `Unknown commission model: ${plan.model}`,
      };
  }
}

/**
 * Calculate monthly volume bonus for an agent.
 * completedOrdersThisMonth: number of orders that hit the trigger this month.
 */
export function calculateVolumeBonus(
  volumeTiers: VolumeTier[],
  completedOrdersThisMonth: number,
): number {
  if (!Array.isArray(volumeTiers) || volumeTiers.length === 0) return 0;
  const sorted = [...volumeTiers].sort((a, b) => b.min_orders - a.min_orders);
  for (const tier of sorted) {
    if (completedOrdersThisMonth >= tier.min_orders) {
      return tier.bonus_usd;
    }
  }
  return 0;
}
