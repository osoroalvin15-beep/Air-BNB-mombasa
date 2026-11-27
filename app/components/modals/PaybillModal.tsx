"use client";

import axios from "axios";
import { useRouter } from "next/navigation";
import React, { FC, useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import Modal from "./Modal";

interface PaybillModalProps {
  isOpen: boolean;
  close: () => void;
  listingId: string;
  startDate?: Date;
  endDate?: Date;
  totalPrice: number;
}

type Step = "start" | "pay";

const PAYBILL = process.env.NEXT_PUBLIC_PAYBILL || "";
const PAYBILL_NAME = process.env.NEXT_PUBLIC_PAYBILL_NAME || "";
// Pochi la Biashara: guests send money to a phone number (no account number).
const POCHI = process.env.NEXT_PUBLIC_POCHI_NUMBER || "";
const POCHI_NAME = process.env.NEXT_PUBLIC_POCHI_NAME || "";
const IS_POCHI = Boolean(POCHI);

const PaybillModal: FC<PaybillModalProps> = ({
  isOpen,
  close,
  listingId,
  startDate,
  endDate,
  totalPrice,
}) => {
  const router = useRouter();
  const [step, setStep] = useState<Step>("start");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [paymentId, setPaymentId] = useState("");
  const [reference, setReference] = useState("");
  const [amount, setAmount] = useState(totalPrice);
  const [code, setCode] = useState("");

  useEffect(() => {
    if (!isOpen) {
      setStep("start");
      setLoading(false);
      setError("");
      setCode("");
    }
  }, [isOpen]);

  const fail = (e: any, fallback: string) => {
    setLoading(false);
    setError(e?.response?.data?.error || fallback);
  };

  const getDetails = async () => {
    setError("");
    setLoading(true);
    try {
      const { data } = await axios.post("/api/pay/manual", {
        listingId,
        startDate,
        endDate,
      });
      setPaymentId(data.paymentId);
      setReference(data.reference);
      setAmount(data.amount);
      setStep("pay");
      setLoading(false);
    } catch (e) {
      fail(e, "Could not get the payment details.");
    }
  };

  const submitCode = async () => {
    setError("");
    setLoading(true);
    try {
      const { data } = await axios.post("/api/pay/manual/code", {
        paymentId,
        code,
      });
      toast.success("Booking received. The host will confirm your payment.");
      router.push(`/reservation-success?receipt=${encodeURIComponent(data.receipt)}`);
    } catch (e) {
      fail(e, "Could not save your booking.");
    }
  };

  const row = (label: string, value: string) => (
    <div className="flex items-center justify-between gap-3 py-2 border-b border-border-gray last:border-0">
      <span className="text-dark-gray">{label}</span>
      <span className="font-bold text-lg text-right break-all">{value}</span>
    </div>
  );

  const body =
    step === "start" ? (
      <div className="p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between font-medium">
          <span>Total to pay</span>
          <span className="text-xl">KSh {totalPrice.toLocaleString("en-KE")}</span>
        </div>
        <p className="text-sm text-dark-gray">
          {IS_POCHI
            ? "Tap continue to get the Pochi la Biashara number and your booking reference."
            : "Tap continue to get the Paybill number and your booking reference."}
        </p>
        {error && <p className="text-sm text-red-500">{error}</p>}
      </div>
    ) : (
      <div className="p-5 flex flex-col gap-3">
        {IS_POCHI ? (
          <>
            <p className="text-sm text-dark-gray">
              On your phone open <b>M-Pesa → Pochi la Biashara</b> (or{" "}
              <b>Send Money</b>) and send to:
            </p>
            <div className="rounded-md border border-border-gray px-4">
              {row("Pochi number", POCHI)}
              {row("Amount", `KSh ${amount.toLocaleString("en-KE")}`)}
              {row("Booking ref.", reference)}
            </div>
            {POCHI_NAME && (
              <p className="text-xs text-dark-gray">
                The name shown before you send should be {POCHI_NAME}.
              </p>
            )}
            <p className="text-xs text-dark-gray">
              Pochi has no account number, so keep your booking ref. in case the host
              asks for it.
            </p>
          </>
        ) : (
          <>
            <p className="text-sm text-dark-gray">
              On your phone open <b>M-Pesa → Lipa na M-Pesa → Paybill</b> and enter:
            </p>
            <div className="rounded-md border border-border-gray px-4">
              {row("Business no.", PAYBILL)}
              {row("Account no.", reference)}
              {row("Amount", `KSh ${amount.toLocaleString("en-KE")}`)}
            </div>
            {PAYBILL_NAME && (
              <p className="text-xs text-dark-gray">
                The name shown before you pay should be {PAYBILL_NAME}.
              </p>
            )}
          </>
        )}
        <label className="flex flex-col gap-2 text-sm font-medium mt-2">
          After paying, type the code from the M-Pesa SMS
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            maxLength={10}
            autoCapitalize="characters"
            placeholder="e.g. SKL1A2B3C4"
            className="border border-border-gray rounded-md p-3 text-base tracking-wider"
          />
        </label>
        {error && <p className="text-sm text-red-500">{error}</p>}
      </div>
    );

  return (
    <Modal
      isOpen={isOpen}
      close={close}
      label={IS_POCHI ? "Pay with M-Pesa Pochi" : "Pay with M-Pesa Paybill"}
      body={body}
      buttonLabel={step === "start" ? "Continue" : "I have paid, book my stay"}
      buttonLoading={loading}
      onSubmit={step === "start" ? getDetails : submitCode}
    />
  );
};

export default PaybillModal;
