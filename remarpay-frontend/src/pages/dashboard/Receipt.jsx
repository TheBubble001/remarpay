import { useParams } from "react-router-dom";
import { useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import logo from "../../assets/logo.jpg";
import { toPng } from "html-to-image";
import api from "../../api/axios";
import { toast } from "react-toastify";

export default function Receipt() {
  const { id } = useParams();
  const receiptRef = useRef(null);

  // Fetch receipt data using React Query (with caching)
  const {
    data: receipt,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["receipt", id],
    queryFn: async () => {
      const { data } = await api.get(`/payments/receipt/shared/${id}/`);
      return data;
    },
    staleTime: 1000 * 60 * 5, // 5 minutes fresh
    cacheTime: 1000 * 60 * 30, // 30 minutes before garbage collection
    refetchOnWindowFocus: true, // silent background refresh
  });

  // Download as PNG
  const handleDownload = async () => {
    if (!receiptRef.current) return;
    const dataUrl = await toPng(receiptRef.current);
    const link = document.createElement("a");
    link.download = `remarpay-receipt-${id}.png`;
    link.href = dataUrl;
    link.click();
  };

  // Share via WhatsApp (using native API)
  const handleShareWhatsApp = async () => {
    try {
      const dataUrl = await toPng(receiptRef.current);
      const response = await fetch(dataUrl);
      const blob = await response.blob();
      const file = new File([blob], `remarpay-receipt-${id}.png`, { type: blob.type });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: "RemarPay Receipt",
          text: "Here’s the receipt from RemarPay",
          files: [file],
        });
      } else {
        toast.warn("Sharing not supported on this device. Please download instead.");
      }
    } catch (error) {
      toast.error("Failed to share receipt.");
    }
  };

  // Loading + Error states
  if (isLoading) return <div className="text-center py-10">Loading receipt...</div>;
  if (isError || !receipt)
    return <div className="text-center py-10 text-red-500">Receipt not found.</div>;

  const {
    country,
    depositor_name,
    depositor_phone,
    deposit_amount_dinar,
    converted_amount,
    conversion_rate,
    fee_applied,
    receiver_name,
    receiver_phone,
    receiver_account_name,
    receiver_account_number,
    receiver_bank_name,
    nita_office,
    cashier,
    created_at,
  } = receipt;

  return (
    <div className="max-w-md mx-auto mt-6 space-y-4">
      {/* Action Buttons */}
      <div className="flex justify-center gap-4">
        <button
          onClick={handleDownload}
          className="bg-[#033a44] hover:bg-green-950 text-[#e6be8a] border border-[#D4AF37] px-4 py-2 rounded text-sm"
        >
          Download
        </button>
        <button
          onClick={handleShareWhatsApp}
          className="bg-[#033a44] hover:bg-green-950 text-[#e6be8a] px-4 py-2 rounded text-sm"
        >
          Share
        </button>
      </div>

      {/* Receipt Card */}
      <div
        ref={receiptRef}
        className="rounded-xl shadow-lg p-6 space-y-6 text-sm"
        style={{
          backgroundColor: "#041c05ff",
          color: "#e6be8a",
          fontFamily: "sans-serif",
        }}
      >
        <div className="flex flex-col items-center text-center">
          <img src={logo} alt="RemarPay Logo" className="h-14 mb-2" />
          <h1 className="text-xl font-bold text-white">Transaction Receipt</h1>
          <p className="text-xs text-white opacity-80">{new Date(created_at).toLocaleString()}</p>
        </div>

        {/* Depositor */}
        <div className="border-t border-white pt-4">
          <h2 className="text-base font-semibold mb-1">Depositor</h2>
          <p><strong>Name:</strong> {depositor_name}</p>
          <p><strong>Phone:</strong> {depositor_phone}</p>
        </div>

        {/* Receiver */}
        <div className="border-t border-white pt-4">
          <h2 className="text-base font-semibold mb-1">Receiver</h2>
          <p><strong>Name:</strong> {receiver_name || receiver_account_name}</p>
          <p><strong>Phone:</strong> {receiver_phone}</p>
          {country === "nigeria" ? (
            <>
              <p><strong>Bank:</strong> {receiver_bank_name}</p>
              <p><strong>Acct No:</strong> {receiver_account_number}</p>
            </>
          ) : (
            <p><strong>NITA Office:</strong> {nita_office}</p>
          )}
        </div>

        {/* Transaction */}
        <div className="border-t border-white pt-4">
          <h2 className="text-base font-semibold mb-1">Transaction</h2>
          <p><strong>Country:</strong> {country.toUpperCase()}</p>
          <p><strong>Amount Sent:</strong> {deposit_amount_dinar} Dinar</p>
          {fee_applied && <p className="text-red-300"><strong>Fee:</strong> 5 Dinar</p>}
          <p><strong>Rate:</strong> {conversion_rate}</p>
          <p><strong>Amount Received:</strong> {converted_amount.toLocaleString()} {country === "nigeria" ? "NGN" : "XAF"}</p>
        </div>

        {/* Footer */}
        <div className="text-right text-xs opacity-90 pt-6 text-white">
          <p><strong>Cashier:</strong> {cashier}</p>
          <p><strong>Ref ID:</strong> #{id}</p>
        </div>
      </div>
    </div>
  );
}
