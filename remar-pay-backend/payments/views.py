from datetime import datetime, timedelta
from django.utils.timezone import make_aware, now
from rest_framework import generics, status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404
from decimal import Decimal
from django.db.models.functions import TruncDate, TruncWeek, TruncMonth, Coalesce
from django.db.models import Sum, F, Q, Value, ExpressionWrapper, DecimalField, Count
from payments.models import PaymentRequest
from payments.serializers import (
    PaymentRequestSerializer,
    AgentPaymentConfirmationSerializer
)
from rest_framework.pagination import PageNumberPagination
from accounts.permissions import IsCashier, IsAgent, IsManager
from accounts.models import User
from rates.models import ExchangeRate

# Cashier: Create new payment request
class CreatePaymentRequestView(generics.CreateAPIView):
    queryset = PaymentRequest.objects.all()
    serializer_class = PaymentRequestSerializer
    permission_classes = [IsAuthenticated, IsCashier | IsManager]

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
            paid_at=now(),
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

    permission_classes = [IsAuthenticated]

    def get(self, request):
        country = (request.user.assigned_country or "").lower()
        if not country:
            return Response({"error": "No country assigned to this agent."}, status=400)

        # ---- Get latest rate ----
        rate = ExchangeRate.objects.filter(country=country).order_by('-updated_at').first()
        if not rate:
            return Response({"error": "No exchange rate configured for this country."}, status=404)

        market_rate = Decimal(str(rate.market_rate))
        remar_rate = Decimal(str(rate.remar_rate))

        # ---- Handle date filters ----
        range_param = request.query_params.get("range", "all").lower()
        start_date_str = request.query_params.get("start_date")
        end_date_str = request.query_params.get("end_date")

        now_aware = now()

        # Default: no filter
        start_date = end_date = None

        if range_param == "day":
            start_date = now_aware - timedelta(days=1)
        elif range_param == "week":
            start_date = now_aware - timedelta(days=7)
        elif range_param == "month":
            start_date = now_aware - timedelta(days=30)
        elif range_param == "year":
            start_date = now_aware - timedelta(days=365)
        elif start_date_str and end_date_str:
            try:
                start_date = make_aware(datetime.strptime(start_date_str, "%Y-%m-%d"))
                end_date = make_aware(datetime.strptime(end_date_str, "%Y-%m-%d")) + timedelta(days=1)
            except ValueError:
                return Response({"error": "Invalid date format. Use YYYY-MM-DD."}, status=400)

        # ---- Base queryset ----
        base_filter = Q(country=country)
        confirmed_filter = Q(country=country, is_paid=True, is_cancelled=False, payment_agent=request.user)

        if start_date and end_date:
            base_filter &= Q(created_at__range=(start_date, end_date))
            confirmed_filter &= Q(paid_at__range=(start_date, end_date))

        confirmed_qs = PaymentRequest.objects.filter(confirmed_filter)

        # ---- Totals and counts ----
        total_requests = PaymentRequest.objects.filter(base_filter).count()
        pending = PaymentRequest.objects.filter(base_filter, is_paid=False, is_cancelled=False).count()
        confirmed = confirmed_qs.count()
        cancelled = PaymentRequest.objects.filter(base_filter, is_cancelled=True).count()

        # ---- Financial aggregates ----
        aggregates = confirmed_qs.aggregate(
            total_sent=Sum('deposit_amount_dinar'),
            total_converted=Sum('converted_amount'),
        )
        total_sent_dinar = aggregates['total_sent'] or Decimal('0')
        total_converted = aggregates['total_converted'] or Decimal('0')


        # Profit from spread
        profit_expr = ExpressionWrapper(
            F('net_amount_dinar') * (Value(market_rate) - F('conversion_rate')) / Value(market_rate),
            output_field=DecimalField(max_digits=20, decimal_places=2)
        )
        profit_from_spread = confirmed_qs.aggregate(total=Sum(profit_expr))['total'] or Decimal('0')

        # Fee profit (5 Dinar each)
        fee_count = confirmed_qs.filter(fee_applied=True).count()
        fee_total = Decimal('5') * Decimal(fee_count)

        total_profit_dinar = (profit_from_spread + fee_total).quantize(Decimal('0.01'))

        profit_margin_percent = (
            float((total_profit_dinar / Decimal(total_sent_dinar)) * 100)
            if total_sent_dinar > 0
            else 0.0
        )

        # ---- Response ----
        data = {
            "country": country.title(),
            "market_rate": float(market_rate),
            "remar_rate": float(remar_rate),
            "summary": {
                "total_requests": total_requests,
                "pending": pending,
                "confirmed": confirmed,
                "cancelled": cancelled,
            },
            "financials": {
                "total_sent_dinar": float(total_sent_dinar),
                "total_converted": float(total_converted),
                "total_profit_dinar": float(total_profit_dinar),
                "profit_margin_percent": round(profit_margin_percent, 2),
            },
            "filters": {
                "range": range_param,
                "start_date": start_date_str,
                "end_date": end_date_str,
            },
           # "trend": trend_data,
        }

        return Response(data)

class AgentConfirmedListView(generics.ListAPIView):
    """
    Returns a simple list of all confirmed (paid) payment requests for the authenticated agent.
    Used in Agent History table display only — not for charts.
    """
    serializer_class = PaymentRequestSerializer
    permission_classes = [permissions.IsAuthenticated, IsAgent]

    def get_queryset(self):
        return (
            PaymentRequest.objects.filter(
                payment_agent=self.request.user,
                is_paid=True,
                is_cancelled=False
            )
            .select_related("payment_agent", "cashier")
            .order_by("-paid_at", "-id")
        )

class AgentOverviewAPIView(APIView):
    """
    AgentOverviewAPIView provides a dashboard summary and profit analytics for agents.
    This API view returns key metrics and financial analytics for the authenticated agent, including:
    - The agent's assigned country and current exchange rates (market and Remar rates).
    - Summary counts of payment requests (total, pending, confirmed, cancelled) for the agent's country.
    - Financial totals for confirmed payment requests, including:
        - Total amount sent in Dinar.
        - Total converted amount.
        - Total profit in Dinar (from both exchange rate spread and applied fees).
        - Profit margin as a percentage of total sent.
    - Daily trend data showing converted amounts and profit over time.
    - Handles cases where the agent has no assigned country or no exchange rate is configured.
    
    Permissions:
        - Requires the user to be authenticated.
    
    Returns:
        - JSON response with summary and financial analytics for the agent's dashboard.

    Extended: Adds query parameters for date-range filtering.
    
    Supported query params:
      - range: 'day' | 'week' | 'month' | 'year' | 'all' (default='all')
      - start_date, end_date: YYYY-MM-DD (used if range=custom or when provided)
    
    Example:
      /api/payments/agent/overview/?range=month
      /api/payments/agent/overview/?start_date=2025-10-01&end_date=2025-10-12
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        country = (request.user.assigned_country or "").lower()
        if not country:
            return Response({"error": "No country assigned to this agent."}, status=400)

        # ---- Get latest rate ----
        rate = ExchangeRate.objects.filter(country=country).order_by('-updated_at').first()
        if not rate:
            return Response({"error": "No exchange rate configured for this country."}, status=404)

        market_rate = Decimal(str(rate.market_rate))
        remar_rate = Decimal(str(rate.remar_rate))

        # ---- Handle date filters ----
        range_param = request.query_params.get("range", "all").lower()
        start_date_str = request.query_params.get("start_date")
        end_date_str = request.query_params.get("end_date")

        now_aware = now()

        # Default: no filter
        start_date = end_date = None

        if range_param == "day":
            start_date = now_aware - timedelta(days=1)
        elif range_param == "week":
            start_date = now_aware - timedelta(days=7)
        elif range_param == "month":
            start_date = now_aware - timedelta(days=30)
        elif range_param == "year":
            start_date = now_aware - timedelta(days=365)
        elif start_date_str and end_date_str:
            try:
                start_date = make_aware(datetime.strptime(start_date_str, "%Y-%m-%d"))
                end_date = make_aware(datetime.strptime(end_date_str, "%Y-%m-%d")) + timedelta(days=1)
            except ValueError:
                return Response({"error": "Invalid date format. Use YYYY-MM-DD."}, status=400)

        # ---- Base queryset ----
        base_filter = Q(country=country)
        confirmed_filter = Q(country=country, is_paid=True, is_cancelled=False, payment_agent=request.user)

        if start_date and end_date:
            base_filter &= Q(created_at__range=(start_date, end_date))
            confirmed_filter &= Q(paid_at__range=(start_date, end_date))

        confirmed_qs = PaymentRequest.objects.filter(confirmed_filter)

        # ---- Totals and counts ----
        total_requests = PaymentRequest.objects.filter(base_filter).count()
        pending = PaymentRequest.objects.filter(base_filter, is_paid=False, is_cancelled=False).count()
        confirmed = confirmed_qs.count()
        cancelled = PaymentRequest.objects.filter(base_filter, is_cancelled=True).count()

        # ---- Financial aggregates ----
        total_sent_dinar = confirmed_qs.aggregate(total=Sum('deposit_amount_dinar'))['total'] or Decimal('0')
        total_converted = confirmed_qs.aggregate(total=Sum('converted_amount'))['total'] or Decimal('0')

        # Profit from spread
        profit_expr = ExpressionWrapper(
            F('net_amount_dinar') * (Value(market_rate) - F('conversion_rate')) / Value(market_rate),
            output_field=DecimalField(max_digits=20, decimal_places=2)
        )
        profit_from_spread = confirmed_qs.aggregate(total=Sum(profit_expr))['total'] or Decimal('0')

        # Fee profit (5 Dinar each)
        fee_count = confirmed_qs.filter(fee_applied=True).count()
        fee_total = Decimal('5') * Decimal(fee_count)

        total_profit_dinar = (profit_from_spread + fee_total).quantize(Decimal('0.01'))

        profit_margin_percent = (
            float((total_profit_dinar / Decimal(total_sent_dinar)) * 100)
            if total_sent_dinar > 0
            else 0.0
        )

        # ---- Daily trend data (for charting) ----
        # Calculate profit dynamically for each date
        trend_date_field = 'paid_at' if start_date and end_date else 'created_at'
        
        trend_qs = (
            PaymentRequest.objects.filter(confirmed_filter)
            .annotate(
                date=TruncDate(trend_date_field),
                # Calculate profit from spread for each transaction
                spread_profit=ExpressionWrapper(
                    F('net_amount_dinar') * (Value(market_rate) - F('conversion_rate')) / Value(market_rate),
                    output_field=DecimalField(max_digits=20, decimal_places=2)
                ),
                # Calculate fee profit (5 Dinar if fee_applied, else 0)
                fee_profit=ExpressionWrapper(
                    F('fee_applied') * Value(Decimal('5')),
                    output_field=DecimalField(max_digits=10, decimal_places=2)
                )
            )
            .values('date')
            .annotate(
                total_converted=Sum('converted_amount'),
                total_spread_profit=Sum('spread_profit'),
                total_fee_profit=Sum('fee_profit'),
            )
            .order_by('date')
        )

        trend_data = [
            {
                "date": item["date"].strftime("%Y-%m-%d"),
                "total_converted": float(item["total_converted"] or 0),
                "profit_dinar": float(
                    (item["total_spread_profit"] or Decimal('0')) + 
                    (item["total_fee_profit"] or Decimal('0'))
                ),
            }
            for item in trend_qs
        ]

        # ---- Response ----
        data = {
            "country": country.title(),
            "market_rate": float(market_rate),
            "remar_rate": float(remar_rate),
            "summary": {
                "total_requests": total_requests,
                "pending": pending,
                "confirmed": confirmed,
                "cancelled": cancelled,
            },
            "financials": {
                "total_sent_dinar": float(total_sent_dinar),
                "total_converted": float(total_converted),
                "total_profit_dinar": float(total_profit_dinar),
                "profit_margin_percent": round(profit_margin_percent, 2),
            },
            "filters": {
                "range": range_param,
                "start_date": start_date_str,
                "end_date": end_date_str,
            },
            "trend": trend_data,
        }

        return Response(data)

class CashierOverviewAPIView(APIView):
    """
    Provides a dashboard summary for cashiers.
    Includes:
      - Total, pending, cancelled, successful counts (overall and per-country)
      - Market & Remar rates for each country
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user

        # Filter all payment requests created by this cashier
        qs = PaymentRequest.objects.filter(cashier=user)

        # --- Overall summary counts ---
        total_requests = qs.count()
        pending = qs.filter(is_paid=False, is_cancelled=False).count()
        cancelled = qs.filter(is_cancelled=True).count()
        successful = qs.filter(is_paid=True, is_cancelled=False).count()

        # --- Per-country breakdown using conditional aggregation ---
        per_country = (
            qs.values("country")
            .annotate(
                total=Count("id"),
                pending=Count("id", filter=Q(is_paid=False, is_cancelled=False)),
                cancelled=Count("id", filter=Q(is_cancelled=True)),
                successful=Count("id", filter=Q(is_paid=True, is_cancelled=False)),
            )
            .order_by("country")
        )

        # --- Merge rate info for each country ---
        per_country_data = {}
        for item in per_country:
            country = item["country"]

            # Get latest rate for that country
            rate = ExchangeRate.objects.filter(country=country).order_by("-updated_at").first()
            if rate:
                market_rate = Decimal(rate.market_rate)
                remar_rate = Decimal(rate.remar_rate)
                spread = float(market_rate - remar_rate)
            else:
                market_rate = remar_rate = spread = None

            # Combine transaction + rate info
            per_country_data[country] = {
                "summary": {
                    "total_requests": item["total"],
                    "pending": item["pending"],
                    "cancelled": item["cancelled"],
                    "successful": item["successful"],
                },
                "rates": {
                    "market_rate": float(market_rate) if market_rate else None,
                    "remar_rate": float(remar_rate) if remar_rate else None,
                    "spread": round(spread, 2) if spread is not None else None,
                },
            }

        # --- Final response structure ---
        data = {
            "summary": {
                "total_requests": total_requests,
                "pending": pending,
                "cancelled": cancelled,
                "successful": successful,
            },
            "per_country": per_country_data,
        }

        return Response(data)

# Note: Managers and tech-admins can use the Search/Filter endpoint to view all requests.
# class ManagerOverviewAPIView(APIView):
#     """
#     Provides high-level statistics for managers:
#     - Overall summary (pending, paid, cancelled, total)
#     - Per-country summary
#     - Total transaction volume (sum of deposit_amount_dinar)
#     """
#     permission_classes = [IsAuthenticated]

#     def get(self, request):
#         # Base queryset
#         payments = PaymentRequest.objects.all()

#         # Overall summary
#         overall = payments.aggregate(
#             total=Count("id"),
#             pending=Count("id", filter=Q(is_paid=False, is_cancelled=False)),
#             paid=Count("id", filter=Q(is_paid=True, is_cancelled=False)),
#             cancelled=Count("id", filter=Q(is_cancelled=True)),
#             total_amount=Coalesce(Sum("deposit_amount_dinar"), 0, output_field=DecimalField()),
#         )

#         # Per-country breakdown
#         per_country = (
#             payments.values("country")
#             .annotate(
#                 total=Count("id"),
#                 pending=Count("id", filter=Q(is_paid=False, is_cancelled=False)),
#                 paid=Count("id", filter=Q(is_paid=True, is_cancelled=False)),
#                 cancelled=Count("id", filter=Q(is_cancelled=True)),
#                 total_amount=Coalesce(Sum("deposit_amount_dinar"), 0, output_field=DecimalField()),
#             )
#             .order_by("country")
#         )

#         return Response({
#             "overall": overall,
#             "per_country": per_country,
#         })

class StandardResultsSetPagination(PageNumberPagination):
    """
    Default pagination for manager activity view.
    Allows ?page=1&page_size=20
    """
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 100

class ManagerActivityListAPIView(APIView):
    """
    Returns paginated payment activities for all users with powerful filters:
    - country, cashier, agent, status
    - start_date, end_date, search
    - group_by (daily, weekly, monthly)
    """
    permission_classes = [IsAuthenticated]
    pagination_class = StandardResultsSetPagination

    def get(self, request):
        qs = PaymentRequest.objects.select_related("cashier", "payment_agent")

        # Filters
        country = request.query_params.get("country")
        cashier = request.query_params.get("cashier")
        agent = request.query_params.get("agent")
        status = request.query_params.get("status")
        start_date = request.query_params.get("start_date")
        end_date = request.query_params.get("end_date")
        search = request.query_params.get("search")
        group_by = request.query_params.get("group_by")  # daily, weekly, monthly

        # Apply filters
        if country:
            qs = qs.filter(country__iexact=country)
        if cashier:
            qs = qs.filter(cashier__id=cashier)
        if agent:
            qs = qs.filter(payment_agent__id=agent)
        if status:
            if status == "pending":
                qs = qs.filter(status="pending", is_paid=False, is_cancelled=False)
            elif status == "paid":
                qs = qs.filter(is_paid=True, is_cancelled=False)
            elif status == "cancelled":
                qs = qs.filter(is_cancelled=True)
        if start_date:
            qs = qs.filter(created_at__date__gte=start_date)
        if end_date:
            qs = qs.filter(created_at__date__lte=end_date)
        if search:
            qs = qs.filter(
                Q(receiver_name__icontains=search)
                | Q(receiver_phone__icontains=search)
                | Q(depositor_name__icontains=search)
                | Q(depositor_phone__icontains=search)
                | Q(country__icontains=search)
            )

        qs = qs.order_by("-created_at")

        # PAGINATION
        paginator = self.pagination_class()
        page = paginator.paginate_queryset(qs, request)

        # Serialize page
        results = [
            {
                "id": p.id,
                "cashier": p.cashier.name if p.cashier else None,
                "agent": p.payment_agent.name if p.payment_agent else None,
                "country": p.country,
                "amount": float(p.deposit_amount_dinar),
                "status": (
                    "Cancelled" if p.is_cancelled else
                    "Paid" if p.is_paid else
                    "Pending"
                ),
                "created_at": p.created_at,
                "paid_at": p.paid_at,
            }
            for p in page
        ]

        # DATE GROUPING (for analytics/trends)
        grouped_data = []
        if group_by:
            if group_by == "daily":
                trunc_field = TruncDate("created_at")
            elif group_by == "weekly":
                trunc_field = TruncWeek("created_at")
            elif group_by == "monthly":
                trunc_field = TruncMonth("created_at")
            else:
                return Response({"error": "Invalid group_by value. Use 'daily', 'weekly', or 'monthly'."}, status=400)

            grouped_data = (
                qs.annotate(period=trunc_field)
                .values("period")
                .annotate(
                    total=Count("id"),
                    paid=Count("id", filter=Q(is_paid=True, is_cancelled=False)),
                    cancelled=Count("id", filter=Q(is_cancelled=True)),
                    pending=Count("id", filter=Q(status="pending")),
                    total_amount=Coalesce(Sum("deposit_amount_dinar"), 0, output_field=DecimalField()),
                )
                .order_by("period")
            )

        return paginator.get_paginated_response({
            "results": results,
            "total_count": qs.count(),
            "grouped": grouped_data,
        })

class ManagerOverviewAPIView(APIView):
    """
    Manager's global overview.
    Provides:
      - Overall totals (requests, paid, pending, cancelled)
      - Per-country summary (with counts, total amounts, success rate)
      - Trend grouping (daily, weekly, or monthly)
    """
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = PaymentRequest.objects.all()

        # Optional filters
        start_date = request.query_params.get("start_date")
        end_date = request.query_params.get("end_date")
        group_by = request.query_params.get("group_by")  # daily, weekly, monthly

        # Date filter
        if start_date:
            qs = qs.filter(created_at__date__gte=start_date)
        if end_date:
            qs = qs.filter(created_at__date__lte=end_date)

        # ---- Overall summary ----
        total = qs.count()
        paid = qs.filter(is_paid=True, is_cancelled=False).count()
        pending = qs.filter(is_paid=False, is_cancelled=False).count()
        cancelled = qs.filter(is_cancelled=True).count()

        overall_summary = {
            "total_requests": total,
            "paid": paid,
            "pending": pending,
            "cancelled": cancelled,
        }

        # ---- Per-country summary ----
        per_country = (
            qs.values("country")
            .annotate(
                total=Count("id"),
                paid=Count("id", filter=Q(is_paid=True, is_cancelled=False)),
                pending=Count("id", filter=Q(status="pending", is_cancelled=False, is_paid=False)),
                cancelled=Count("id", filter=Q(is_cancelled=True)),
                total_amount=Coalesce(Sum("deposit_amount_dinar"), 0, output_field=DecimalField()),
            )
            .order_by("country")
        )

        per_country_data = {}
        for entry in per_country:
            total_country = entry["total"] or 1  # prevent division by zero
            success_rate = (entry["paid"] / total_country) * 100
            per_country_data[entry["country"]] = {
                "summary": {
                    "total_requests": entry["total"],
                    "paid": entry["paid"],
                    "pending": entry["pending"],
                    "cancelled": entry["cancelled"],
                    "success_rate": round(success_rate, 1),
                },
                "total_amount": float(entry["total_amount"]),
            }

        # ---- Trend grouping ----
        grouped_data = []
        if group_by:
            if group_by == "daily":
                trunc_field = TruncDate("created_at")
            elif group_by == "weekly":
                trunc_field = TruncWeek("created_at")
            elif group_by == "monthly":
                trunc_field = TruncMonth("created_at")
            else:
                return Response({"error": "Invalid group_by value. Use 'daily', 'weekly', or 'monthly'."}, status=400)

            grouped_data = (
                qs.annotate(period=trunc_field)
                .values("period")
                .annotate(
                    total=Count("id"),
                    paid=Count("id", filter=Q(is_paid=True, is_cancelled=False)),
                    pending=Count("id", filter=Q(status="pending", is_cancelled=False, is_paid=False)),
                    cancelled=Count("id", filter=Q(is_cancelled=True)),
                    total_amount=Coalesce(Sum("deposit_amount_dinar"), 0, output_field=DecimalField()),
                )
                .order_by("period")
            )

        data = {
            "summary": overall_summary,
            "per_country": per_country_data,
            "trend": grouped_data,
        }

        return Response(data)
