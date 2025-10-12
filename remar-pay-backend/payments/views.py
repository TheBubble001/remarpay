from datetime import datetime
from django.db.models import Q
from django.utils import timezone
from rest_framework import generics, status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404
from decimal import Decimal

from payments.models import PaymentRequest
from payments.serializers import (
    PaymentRequestSerializer,
    AgentPaymentConfirmationSerializer
)
from accounts.permissions import IsCashier, IsAgent
from accounts.models import User
from rates.models import ExchangeRate

# Cashier: Create new payment request
class CreatePaymentRequestView(generics.CreateAPIView):
    queryset = PaymentRequest.objects.all()
    serializer_class = PaymentRequestSerializer
    permission_classes = [IsAuthenticated, IsCashier]

    def get_serializer_context(self):
        return {'request': self.request}

# Cashier: Generate structured receipt data (used on frontend)
class GenerateReceiptView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        try:
            payment = PaymentRequest.objects.get(pk=pk, cashier=request.user)
        except PaymentRequest.DoesNotExist:
            return Response({"error": "Payment not found."}, status=404)

        data = {
            "id": payment.id,
            "country": payment.country,
            "depositor_name": payment.depositor_name,
            "depositor_phone": payment.depositor_phone,
            "deposit_amount_dinar": float(payment.deposit_amount_dinar),
            "converted_amount": float(payment.converted_amount),
            "conversion_rate": float(payment.conversion_rate),
            "fee_applied": payment.fee_applied,
            "receiver": {
                "name": payment.receiver_name,
                "phone": payment.receiver_phone,
                "nita_office": payment.nita_office,
            },
            "bank_details": {
                "bank_name": payment.receiver_bank_name,
                "account_number": payment.receiver_account_number,
                "account_name": payment.receiver_account_name,
            },
            "cashier_name": payment.cashier.name,
            "created_at": payment.created_at.strftime('%Y-%m-%d %H:%M'),
        }

        return Response(data)

# Agent: View all unpaid, uncancelled requests for assigned country
class AssignedRequestsListView(generics.ListAPIView):
    serializer_class = PaymentRequestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return PaymentRequest.objects.filter(
            country=self.request.user.assigned_country,
            is_paid=False,
            is_cancelled=False
        ).order_by('-created_at')

# Agent: Confirm payment and upload receipt
class ConfirmPaymentView(generics.UpdateAPIView):
    serializer_class = AgentPaymentConfirmationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return PaymentRequest.objects.filter(
            country=self.request.user.assigned_country,
            is_paid=False
        )

    def perform_update(self, serializer):
        serializer.save(
            is_paid=True,
            paid_at=timezone.now(),
            payment_agent=self.request.user
        )

# Cashier: Cancel a request
class CancelPaymentRequestView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        try:
            payment = PaymentRequest.objects.get(pk=pk, cashier=request.user)
        except PaymentRequest.DoesNotExist:
            return Response({"error": "Payment not found."}, status=404)

        if payment.is_paid:
            return Response({"error": "Cannot cancel a paid request."}, status=400)
        if payment.is_cancelled:
            return Response({"error": "Request already cancelled."}, status=400)

        payment.is_cancelled = True
        payment.cancel_reason = request.data.get('reason', '')
        payment.save()

        return Response({"message": "Request cancelled successfully."}, status=200)

# Search/Filter: Cashiers see their own, agents see theirs
class PaymentRequestSearchView(generics.ListAPIView):
    serializer_class = PaymentRequestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = PaymentRequest.objects.all()

        # Role-specific visibility
        if user.role == 'cashier':
            qs = qs.filter(cashier=user)
        elif user.role == 'agent':
            qs = qs.filter(payment_agent=user)

        # Filters
        params = self.request.GET
        if params.get('country'):
            qs = qs.filter(country__iexact=params['country'])
        if params.get('is_paid') in ['true', 'false']:
            qs = qs.filter(is_paid=params['is_paid'] == 'true')
        if params.get('is_cancelled') in ['true', 'false']:
            qs = qs.filter(is_cancelled=params['is_cancelled'] == 'true')
        if params.get('cashier_id'):
            qs = qs.filter(cashier__id=params['cashier_id'])
        if params.get('agent_id'):
            qs = qs.filter(payment_agent__id=params['agent_id'])
        if params.get('depositor_phone'):
            qs = qs.filter(depositor_phone__icontains=params['depositor_phone'])
        if params.get('receiver'):
            qs = qs.filter(
                Q(receiver_name__icontains=params['receiver']) |
                Q(receiver_phone__icontains=params['receiver'])
            )
        if params.get('min_amount'):
            qs = qs.filter(deposit_amount_dinar__gte=float(params['min_amount']))
        if params.get('max_amount'):
            qs = qs.filter(deposit_amount_dinar__lte=float(params['max_amount']))

        # Date range filter
        start_date = params.get('start_date')
        end_date = params.get('end_date')
        if start_date and end_date:
            try:
                start = datetime.strptime(start_date, '%Y-%m-%d')
                end = datetime.strptime(end_date, '%Y-%m-%d')
                qs = qs.filter(created_at__range=(start, end))
            except ValueError:
                pass  # Invalid date format

        return qs.order_by('-created_at')

# Cashier: View own transaction history
class CashierTransactionHistoryView(generics.ListAPIView):
    serializer_class = PaymentRequestSerializer
    permission_classes = [IsAuthenticated, IsCashier]

    def get_queryset(self):
        user = self.request.user
        params = self.request.GET
        qs = PaymentRequest.objects.filter(cashier=user)

        # Optional filters
        if params.get('is_paid') in ['true', 'false']:
            qs = qs.filter(is_paid=params['is_paid'] == 'true')
        if params.get('is_cancelled') in ['true', 'false']:
            qs = qs.filter(is_cancelled=params['is_cancelled'] == 'true')
        if params.get('country'):
            qs = qs.filter(country__iexact=params['country'])
        if params.get('depositor_phone'):
            qs = qs.filter(depositor_phone__icontains=params['depositor_phone'])
        if params.get('receiver'):
            qs = qs.filter(
                Q(receiver_name__icontains=params['receiver']) |
                Q(receiver_phone__icontains=params['receiver'])
            )
        if params.get('min_amount'):
            try:
                qs = qs.filter(deposit_amount_dinar__gte=float(params['min_amount']))
            except ValueError:
                pass
        if params.get('max_amount'):
            try:
                qs = qs.filter(deposit_amount_dinar__lte=float(params['max_amount']))
            except ValueError:
                pass
        if params.get('start_date') and params.get('end_date'):
            try:
                start = datetime.strptime(params['start_date'], '%Y-%m-%d')
                end = datetime.strptime(params['end_date'], '%Y-%m-%d')
                qs = qs.filter(created_at__range=(start, end))
            except ValueError:
                pass

        return qs.order_by('-created_at')

class SharedReceiptView(APIView):
    """
    Shared receipt endpoint for cashiers, agents, managers and tech-admin.
    URL: /api/payments/receipt/<pk>/
    Permission rules:
      - tech-admin & manager: can view any receipt
      - cashier: can view receipts they created
      - agent: can view receipts for their assigned_country OR receipts they themselves handled
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        payment = get_object_or_404(PaymentRequest, pk=pk)
        user = request.user

        # Authorization logic
        allowed = False

        # Super roles: full access
        if getattr(user, "role", None) in ("tech-admin", "manager"):
            allowed = True

        # Cashier: owner of the request
        elif getattr(user, "role", None) == "cashier":
            if payment.cashier_id == user.id:
                allowed = True

        # Agent: either assigned to the country OR is the payment_agent
        elif getattr(user, "role", None) == "agent":
            # user.assigned_country should be set for agents
            if getattr(user, "assigned_country", None) == payment.country:
                allowed = True
            if payment.payment_agent_id == user.id:
                allowed = True

        # Deny otherwise
        if not allowed:
            return Response({"detail": "You are not authorized to view this receipt."},
                            status=status.HTTP_403_FORBIDDEN)

        # Build response (same structure your frontend expects)
        data = {
            "id": payment.id,
            "country": payment.country,
            "depositor_name": payment.depositor_name,
            "depositor_phone": payment.depositor_phone,
            "deposit_amount_dinar": float(payment.deposit_amount_dinar),
            "net_amount_dinar": float(payment.net_amount_dinar),
            "converted_amount": float(payment.converted_amount),
            "conversion_rate": float(payment.conversion_rate),
            "fee_applied": payment.fee_applied,
            "receiver": {
                "name": payment.receiver_name,
                "phone": payment.receiver_phone,
                "nita_office": payment.nita_office,
            },
            "bank_details": {
                "bank_name": payment.receiver_bank_name,
                "account_number": payment.receiver_account_number,
                "account_name": payment.receiver_account_name,
            },
            "cashier_name": payment.cashier.name if payment.cashier else None,
            "payment_agent_name": payment.payment_agent.name if payment.payment_agent else None,
            # Send ISO string; frontend will format for display.
            "created_at": payment.created_at.isoformat(),
        }

        return Response(data, status=status.HTTP_200_OK)

class AgentHistoryView(generics.ListAPIView):
    """
    Returns all confirmed (paid) requests for the authenticated agent.
    Used in the Agent Dashboard 'History' tab.
    """
    serializer_class = PaymentRequestSerializer
    permission_classes = [permissions.IsAuthenticated, IsAgent]

    def get_queryset(self):
        user = self.request.user
        return (
            PaymentRequest.objects.filter(
                payment_agent=user,
                is_paid=True,
                is_cancelled=False
            )
            .select_related("payment_agent", "cashier")
            .order_by("-paid_at", "-id")
        )

class AgentOverviewAPIView(APIView):
    """
    Provides dashboard summary and profit analytics for the agent.
    Shows counts, financial totals, and profit based on Remar vs Market rates.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user

        # Safety check: ensures user has assigned country
        if not hasattr(user, "assigned_country") or not user.assigned_country:
            return Response({"error": "Agent has no assigned country."}, status=400)

        country = user.assigned_country.lower()

        # Get the latest rate for this country
        rate = ExchangeRate.objects.filter(country=country).order_by("-updated_at").first()
        if not rate:
            return Response({"error": f"No exchange rate found for {country}."}, status=404)

        # Query agent's payment requests (excluding cancelled, if needed)
        requests_qs = PaymentRequest.objects.filter(payment_agent=user)

        total_requests = requests_qs.count()
        pending_count = requests_qs.filter(status="pending").count()
        confirmed_qs = requests_qs.filter(status="confirmed")
        cancelled_count = requests_qs.filter(status="cancelled").count()

        total_sent_dinar = confirmed_qs.aggregate(total=models.Sum("deposit_amount_dinar"))["total"] or Decimal("0.00")
        total_converted = confirmed_qs.aggregate(total=models.Sum("converted_amount"))["total"] or Decimal("0.00")

        # Compute total profit (in Dinar)
        total_profit_dinar = Decimal("0.00")
        for req in confirmed_qs:
            net_amount = req.net_amount_dinar or Decimal("0.00")
            deposit_amount = req.deposit_amount_dinar or Decimal("0.00")

            # Profit = (market - remar) * net_amount
            profit = (rate.market_rate - rate.remar_rate) * net_amount

            # Add 5 Dinar fee if applicable (<500)
            if deposit_amount < 500:
                profit += Decimal("5.00")

            total_profit_dinar += profit

        # Compute profit margin percentage (based on rate difference)
        try:
            profit_margin_percent = ((rate.market_rate - rate.remar_rate) / rate.market_rate) * 100
        except ZeroDivisionError:
            profit_margin_percent = 0

        data = {
            "country": country.title(),
            "market_rate": rate.market_rate,
            "remar_rate": rate.remar_rate,
            "summary": {
                "total_requests": total_requests,
                "pending": pending_count,
                "confirmed": confirmed_qs.count(),
                "cancelled": cancelled_count,
            },
            "financials": {
                "total_sent_dinar": round(total_sent_dinar, 2),
                "total_converted": round(total_converted, 2),
                "total_profit_dinar": round(total_profit_dinar, 2),
                "profit_margin_percent": round(profit_margin_percent, 2),
            },
        }

        return Response(data, status=200)

# Note: Managers and tech-admins can use the Search/Filter endpoint to view all requests.