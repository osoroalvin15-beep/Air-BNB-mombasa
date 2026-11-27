import { NextResponse } from "next/server";
import getCurrentUser from "@/app/actions/getCurrentUser";
import prisma from "@/app/libs/prismadb";
import { hasOverlap } from "@/app/libs/payments";

export const dynamic = "force-dynamic";

// Step 2: the guest has paid and sends the M-Pesa confirmation code.
// The dates are held for them; the host checks the code against the M-Pesa statement.
export async function POST(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Please log in first" }, { status: 401 });
  }

  const { paymentId, code } = await request.json().catch(() => ({}));
  const mpesaCode = String(code || "").trim().toUpperCase();
  if (!/^[A-Z0-9]{10}$/.test(mpesaCode)) {
    return NextResponse.json(
      { error: "Enter the 10-character code from your M-Pesa message, e.g. SKL1A2B3C4" },
      { status: 400 }
    );
  }
  if (!paymentId || !/^[0-9a-f]{24}$/i.test(paymentId)) {
    return NextResponse.json({ error: "Missing payment" }, { status: 400 });
  }

  const payment = await prisma.mpesaPayment.findUnique({ where: { id: paymentId } });
  if (!payment || payment.userId !== currentUser.id) {
    return NextResponse.json({ error: "Payment not found" }, { status: 404 });
  }
  if (payment.status !== "MANUAL") {
    return NextResponse.json({ error: "This booking was already submitted" }, { status: 409 });
  }

  const used = await prisma.mpesaPayment.findFirst({ where: { receipt: mpesaCode } });
  if (used) {
    return NextResponse.json({ error: "That M-Pesa code was already used" }, { status: 409 });
  }

  // Claim the row so a double tap cannot book twice.
  const claimed = await prisma.mpesaPayment.updateMany({
    where: { id: payment.id, status: "MANUAL" },
    data: { status: "CLAIMED", receipt: mpesaCode, resultDesc: "Waiting for host to confirm payment" },
  });
  if (claimed.count === 0) {
    return NextResponse.json({ error: "This booking was already submitted" }, { status: 409 });
  }

  if (await hasOverlap(payment.listingId, payment.startDate, payment.endDate)) {
    await prisma.mpesaPayment.update({
      where: { id: payment.id },
      data: { status: "REVIEW", resultDesc: "Paid, but these dates were booked by someone else" },
    });
    return NextResponse.json({ error: "Sorry, those dates were just booked by someone else" }, { status: 409 });
  }

  await prisma.reservation.create({
    data: {
      userId: payment.userId,
      listingId: payment.listingId,
      startDate: payment.startDate,
      endDate: payment.endDate,
      totalPrice: payment.amount,
    },
  });

  return NextResponse.json({ ok: true, receipt: mpesaCode });
}
