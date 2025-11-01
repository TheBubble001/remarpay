from django.urls import path
from .views import (
    CreatePaymentRequestView,
    GenerateReceiptView,
    AssignedRequestsListView,
    ConfirmPaymentView,
    CancelPaymentRequestView,
    PaymentRequestSearchView, 
    CashierTransactionHistoryView,
    SharedReceiptView,
    AgentHistoryView,
    AgentOverviewAPIView,
    AgentConfirmedListView,
    CashierOverviewAPIView,
    ManagerOverviewAPIView,
    ManagerActivityListAPIView,
)

urlpatterns = [
    # Cashier endpoints
    path('cashier/create-request/', CreatePaymentRequestView.as_view(), name='create-payment-request'),
    path('cashier/receipt/<int:pk>/', GenerateReceiptView.as_view(), name='generate-receipt'),
    path('cashier/cancel/<int:pk>/', CancelPaymentRequestView.as_view(), name='cancel-payment'),
    path('cashier/history/', CashierTransactionHistoryView.as_view(), name='cashier-history'),
    path('cashier/overview/', CashierOverviewAPIView.as_view(), name='cashier-overview'),

    # Agent endpoints
    path('agent/requests/', AssignedRequestsListView.as_view(), name='agent-requests'),
    path('agent/confirm/<int:pk>/', ConfirmPaymentView.as_view(), name='confirm-payment'),
    path("agent/history/", AgentHistoryView.as_view(), name="agent-history"),
    path("agent/overview/", AgentOverviewAPIView.as_view(), name="agent-overview"),
    path("agent/confirmed-requests/", AgentConfirmedListView.as_view(), name="agent-confirmed-list"),

    # Shared receipt for all roles
    path('receipt/shared/<int:pk>/', SharedReceiptView.as_view(), name='shared-receipt'),

    # Shared utilities
    path('search/', PaymentRequestSearchView.as_view(), name='payment_search'),
    
    # Manager endpoints
    path('manager/overview/', ManagerOverviewAPIView.as_view(), name='manager-overview'),
    path('manager/activities/', ManagerActivityListAPIView.as_view(), name='manager-activities'),
]
