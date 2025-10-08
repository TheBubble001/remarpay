// src/pages/Receipt.jsx
import React, { useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import api from "../../api/axios";
import { toPng } from "html-to-image";
import logo from "../../assets/logo.jpg";

/**
 * Shared receipt page (works for cashiers, agents, managers, tech-admin).
 * Uses React Query for caching. Fetches from:
 *   GET /api/payments/receipt/:id/
 */

function fetchReceipt(id) {
  return api.get(`/payments/receipt/${id}/`).then((res) => res.data);
}

export default function Receipt() {
  const { id } = useParams();
  const navigate = useNavigate();
  const receiptRef = useRef(null);

  const {
    data: receipt,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery(["receipt", id], () => fetchReceipt(id), {
    enabled: !!id,
    staleTime: 1000 * 60 * 5, // 5 minutes
    cacheTime: 1000 * 60 * 30, // 30 minutes
    retry: 1,
  });

  const handleDownload = async () => {
    if (!receiptRef.current) return;
    try {
      const dataUrl = await toPng(receiptRef.current);
      const link = document.createElement("a");
      link.download = `remarpay-receipt-${id}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error("Download failed:", err);
      alert("Download failed. Try refresh and try again.");
    }
  };

  const handleShare = async () => {
    if (!receiptRef.current) return;
    try {
      const dataUrl = await toPng(receiptRef.current);
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], `remarpay-receipt-${id}.png`, { type: blob.type });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: "RemarPay Receipt",
          text: "Receipt from RemarPay",
          files: [file],
        });
      } else {
        alert("Sharing not supported on this device — please download instead.");
      }
    } catch (err) {
      console.error("Share failed:", err);
      alert("Share failed. Try downloading instead.");
    }
  };

  if (isLoading) {
    return <div className="text-center py-8">Loading receipt…</div>;
  }

  if (isError) {
    // Distinguish 403 from other errors
    const status = error?.response?.status;
    return (
      <div className="max-w-lg mx-auto p-6">
        <div className="mb-4 text-red-600 font-semibold">
          {status === 403 ? "You are not authorized to view this receipt." : "Failed to load receipt."}
        </div>
        <div className="flex gap-2">
          <button onClick={() => refetch()} className="px-4 py-2 rounded bg-indigo-600 text-white">Retry</button>
          <button onClick={() => navigate(-1)} className="px-4 py-2 rounded border">Go back</button>
        </div>
      </div>
    );
  }

  // Safe destructuring (guard if backend response shape is unexpected)
  const {
    country,
    depositor_name,
    depositor_phone,
    deposit_amount_dinar,
    net_amount_dinar,
    converted_amount,
    conversion_rate,
    fee_applied,
    receiver = {},
    bank_details = {},
    cashier_name,
    payment_agent_name,
    created_at,
  } = receipt || {};

  // Format date (Nice readable)
  const formattedDate = created_at
    ? new Date(created_at).toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      })
    : "—";

  return (
    <div className="max-w-md mx-auto mt-6 space-y-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-2">
          <button onClick={() => navigate(-1)} className="px-3 py-2 rounded border">
            ← Back
          </button>
          <button onClick={() => refetch()} className="px-3 py-2 rounded border">
            Refresh
          </button>
        </div>

        <div className="flex gap-2">
          <button onClick={handleDownload} className="bg-[#014421] text-white px-3 py-2 rounded">Download</button>
          <button onClick={handleShare} className="bg-[#D4AF37] text-black px-3 py-2 rounded">Share</button>
        </div>
      </div>

      <div
        ref={receiptRef}
        className="rounded-xl shadow-lg p-6 space-y-5 text-sm"
        style={{
          backgroundColor: "#014421", // forest green
          color: "#D4AF37", // gold text
          fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial",
        }}
        aria-live="polite"
      >
        <div className="flex flex-col items-center text-center">
          <img src={logo} alt="RemarPay logo" className="h-14 mb-2" />
          <h1 className="text-lg font-bold text-white">Transaction Receipt</h1>
          <p className="text-xs text-white/80">{formattedDate}</p>
        </div>

        <div className="border-t border-white/20 pt-3">
          <h2 className="text-sm font-semibold text-white">Depositor</h2>
          <p><span className="font-medium text-white/90">Name: </span><span className="text-white">{depositor_name || "—"}</span></p>
          <p><span className="font-medium text-white/90">Phone: </span><span className="text-white">{depositor_phone || "—"}</span></p>
        </div>

        <div className="border-t border-white/20 pt-3">
          <h2 className="text-sm font-semibold text-white">Receiver</h2>
          <p><span className="font-medium text-white/90">Name: </span><span className="text-white">{receiver?.name || bank_details?.account_name || "—"}</span></p>
          <p><span className="font-medium text-white/90">Phone: </span><span className="text-white">{receiver?.phone || depositor_phone || "—"}</span></p>

          {country === "nigeria" ? (
            <>
              <p><span className="font-medium text-white/90">Bank: </span><span className="text-white">{bank_details?.bank_name || "—"}</span></p>
              <p><span className="font-medium text-white/90">Acct No: </span><span className="text-white">{bank_details?.account_number || "—"}</span></p>
            </>
          ) : (
            <p><span className="font-medium text-white/90">NITA Office: </span><span className="text-white">{receiver?.nita_office || "—"}</span></p>
          )}
        </div>

        <div className="border-t border-white/20 pt-3">
          <h2 className="text-sm font-semibold text-white">Transaction</h2>
          <p><span className="font-medium text-white/90">Country: </span><span className="text-white">{country?.toUpperCase() || "—"}</span></p>
          <p><span className="font-medium text-white/90">Amount Sent: </span><span className="text-white">{Number(deposit_amount_dinar || 0).toLocaleString()} Dinar</span></p>
          {fee_applied && (<p className="text-red-300"><span className="font-medium text-white/90">Fee: </span>5 Dinar</p>)}
          <p><span className="font-medium text-white/90">Rate: </span><span className="text-white">{conversion_rate}</span></p>
          <p><span className="font-medium text-white/90">Amount Received: </span><span className="text-white">{Number(converted_amount || 0).toLocaleString()} {country === "nigeria" ? "NGN" : "XAF"}</span></p>
        </div>

        <div className="text-right text-xs mt-3 text-white/90">
          <p><span className="font-medium">Cashier: </span>{cashier_name || "—"}</p>
          {payment_agent_name && <p><span className="font-medium">Agent: </span>{payment_agent_name}</p>}
          <p><span className="font-medium">Ref ID: </span>#{id}</p>
        </div>
      </div>
    </div>
  );
}
