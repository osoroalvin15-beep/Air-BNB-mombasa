import { NextResponse } from "next/server";
import getCurrentUser from "@/app/actions/getCurrentUser";
import prisma from "@/app/libs/prismadb";
import { hasOverlap, nightsBetween } from "@/app/libs/payments";

export const dynamic = "force-dynamic";

// Step 1 of paying by Paybill: work out the price and give the guest a reference.
export async function POST(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Please log in first" }, { status: 401 });
  }

  const { listingId, startDate, endDate } = await request.json().catch(() => ({}));
  const start = new Date(startDate);
  const end = new Date(endDate);
  if (!listingId || isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) {
    return NextResponse.json({ error: "Choose valid dates" }, { status: 400 });
  }

  const listing = await prisma.listing.findUnique({ where: { id: listingId } });
  if (!listing) {
    return NextResponse.json({ error: "Listing not found" }, { status: 404 });
  }
  if (await hasOverlap(listing.id, start, end)) {
    return NextResponse.json({ error: "Those dates are already booked" }, { status: 409 });
  }

  const amount = nightsBetween(start, end) * listing.price;
  const payment = await prisma.mpesaPayment.create({
    data: {
      userId: currentUser.id,
      listingId: listing.id,
      startDate: start,
      endDate: end,
      amount,
      phone: "",
      status: "MANUAL",
    },
  });

  return NextResponse.json({
    paymentId: payment.id,
    amount,
    reference: `STAY${payment.id.slice(-6).toUpperCase()}`,
  });
}
