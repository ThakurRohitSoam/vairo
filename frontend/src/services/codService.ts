import { PaymentOptionsRule } from '../types';

export function evaluatePaymentRules(
  cartHasCustomItems: boolean,
  totalOrderValue: number,
  userRtoScore: number = 0.1
): PaymentOptionsRule {
  if (!cartHasCustomItems) {
    const allowCod = userRtoScore < 0.6;
    return {
      allowFullCod: allowCod,
      requiresAdvanceDeposit: false,
      advanceAmountRequired: 0,
      codBalanceDue: allowCod ? totalOrderValue : 0,
      reason: allowCod
        ? 'Standard catalog order: standard COD rules apply.'
        : 'High RTO risk profile: full prepayment required.',
    };
  }

  const depositRatio = 0.20;
  const deposit = Math.round(totalOrderValue * depositRatio);
  const balance = totalOrderValue - deposit;

  return {
    allowFullCod: false,
    requiresAdvanceDeposit: true,
    advanceAmountRequired: deposit,
    codBalanceDue: balance,
    depositPercent: 20,
    reason: 'Customized order contains personalized prints. 20% advance payment required to cover fabrication baseline.',
  };
}
