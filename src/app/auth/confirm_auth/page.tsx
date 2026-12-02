"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTranslation } from "@/context/LanguageContext";

export default function ConfirmAuthPage() {
  const router = useRouter();
  const { t, language } = useTranslation();
  const isDe = language === "DE";

  const continueOn = () => {
    const token = localStorage.getItem("auth_token");
    router.push(token ? "/myprofile_customer" : "/auth/sign_up");
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center pt-20 pb-12 px-4">
      <div className="absolute inset-0 z-0">
        <Image
          src="/bg.jpg"
          alt="Professionals"
          fill
          sizes="100vw"
          className="object-cover blur-xs"
          priority
        />
        <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"></div>
      </div>

      <div className="relative z-10 bg-white rounded-xl shadow-2xl max-w-[480px] w-full p-8 md:p-10 border border-slate-100">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-xl md:text-2xl font-semibold text-slate-800">
            {t.auth.createAccount}
          </h1>
          <Image
            src="/Logo.png"
            alt="Odaboo Logo"
            width={100}
            height={30}
            className="h-7 w-auto object-contain"
          />
        </div>

        <p className="text-sm text-slate-500 font-medium leading-relaxed mb-6">
          {isDe
            ? "Ein Odaboo-Konto deckt Kunde, Dienstleister und Marktplatz-Verkäufer ab — ohne separate Rollenwahl."
            : "One Odaboo account covers customer, provider, and marketplace seller — no separate role pick."}
        </p>

        <div className="mb-8 space-y-2 rounded-xl border border-slate-100 bg-slate-50/80 p-4 text-sm font-medium text-slate-600">
          <p>{isDe ? "• Buchungen & Käufe" : "• Bookings & purchases"}</p>
          <p>{isDe ? "• Dienstleistungen anbieten" : "• Offer services"}</p>
          <p>{isDe ? "• Produkte verkaufen" : "• Sell products"}</p>
        </div>

        <button
          type="button"
          onClick={continueOn}
          className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-bold text-white transition-colors duration-200 shadow-md bg-primary hover:bg-primary/90 shadow-primary/20 cursor-pointer"
        >
          <span>{isDe ? "Weiter" : "Continue"}</span>
          <ArrowRight className="w-4 h-4" />
        </button>

        <div className="mt-5 flex items-center justify-center gap-2 text-[11px] font-semibold text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            {isDe
              ? "Verifizierung bleibt für Verkauf & Angebote nötig"
              : "Verification is still required to sell or publish"}
          </span>
        </div>

        <div className="text-center mt-6 text-sm pt-4 border-t border-slate-100">
          <span className="text-slate-500">{t.auth.haveAccount} </span>
          <Link href="/auth/login" className="text-primary font-bold hover:underline">
            {t.auth.loginButton}
          </Link>
        </div>
      </div>
    </div>
  );
}
