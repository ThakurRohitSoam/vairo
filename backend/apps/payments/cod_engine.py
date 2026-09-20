class PaymentDecisionEngine:
    """
    Evaluates COD eligibility and calculates required micro-advance deposit
    for custom printed garments to eliminate RTO (Return to Origin) financial losses.
    """

    @classmethod
    def evaluate_payment_rules(
        cls,
        cart_has_custom_items: bool,
        total_order_value: float,
        user_rto_score: float = 0.1
    ) -> dict:
        total_val = float(total_order_value)

        # Standard non-customized inventory items
        if not cart_has_custom_items:
            allow_cod = user_rto_score < 0.6
            return {
                'allow_full_cod': allow_cod,
                'requires_advance_deposit': False,
                'advance_amount_required': 0.0,
                'cod_balance_due': total_val if allow_cod else 0.0,
                'reason': 'Standard catalog order: standard COD rules apply.' if allow_cod else 'High RTO risk profile: prepayment required.'
            }

        # Customized print-on-demand items cannot be restocked or resold
        deposit_ratio = 0.20 # 20% upfront deposit covering blank garment & print base cost
        advance_required = round(total_val * deposit_ratio, 2)
        cod_balance = round(total_val - advance_required, 2)

        return {
            'allow_full_cod': False,
            'requires_advance_deposit': True,
            'advance_amount_required': advance_required,
            'cod_balance_due': cod_balance,
            'deposit_percent': 20,
            'reason': 'Customized order contains personalized prints. 20% advance deposit required to cover fabrication baseline.'
        }
