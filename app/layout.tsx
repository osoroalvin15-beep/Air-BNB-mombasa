import "./globals.css";
import { Nunito } from "next/font/google";
import Navbar from "./components/navbar/Navbar";
import RegisterModal from "./components/modals/RegisterModal";
import ToastProvider from "./providers/ToastProvider";
import LoginModal from "./components/modals/LoginModal";
import getCurrentUser from "./actions/getCurrentUser";
import RentModal from "./components/modals/RentModal";
import ClientOnly from "./components/ClientOnly";
import SearchModal from "./components/modals/SearchModal";

// const nunito = Nunito({ subsets: ["latin"] })

const siteUrl = (
  process.env.NEXTAUTH_URL || "https://airbnb-mombasa-api.onrender.com"
).replace(/\/$/, "");

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: "Mombasa Stays | Holiday Homes & Apartment Rentals in Mombasa",
  description:
    "Find and book holiday homes, apartments and beach stays in Mombasa, Kenya. Pay easily with M-Pesa.",
  verification: {
    // Google Search Console ownership check
    google: "LUm1KoU8Mtkn8R-2zBkgiBfICGYEHN16e1pdEaFz5Dc",
  },
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <ClientOnly>
          <ToastProvider />
          <RegisterModal />
          <LoginModal />
          <RentModal />
          <SearchModal />
        </ClientOnly>
        {children}
      </body>
    </html>
  );
}
