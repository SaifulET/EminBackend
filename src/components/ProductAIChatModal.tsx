"use client";

import React, { useState } from "react";
import {
  X,
  Send,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Info,
  ShoppingBag,
} from "lucide-react";
import { MarketplaceProduct } from "@/data/aiMarketplaceData";
import { useTranslation } from "@/context/LanguageContext";

const MAX_OFFERS_PER_ITEM = 2;

interface ProductAIChatModalProps {
  product: MarketplaceProduct;
  onClose: () => void;
  onProceedToCheckout?: (negotiatedPrice?: number) => void;
}

const getStoredOfferCount = (productId: string) => {
  if (typeof window === "undefined") return 0;
  try {
    return Number(localStorage.getItem(`odaboo_offer_count_${productId}`) || "0") || 0;
  } catch {
    return 0;
  }
};

export function ProductAIChatModal({
  product,
  onClose,
  onProceedToCheckout,
}: ProductAIChatModalProps) {
  const { language } = useTranslation();
  const isDe = language === "DE";

  const [offerCount, setOfferCount] = useState<number>(() => getStoredOfferCount(product.id));
  const [offerAmount, setOfferAmount] = useState<number>(Math.round(product.price * 0.9));
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const remainingOffers = Math.max(0, MAX_OFFERS_PER_ITEM - offerCount);
  const limitReached = remainingOffers <= 0;

  const handleSubmitOffer = (e: React.FormEvent) => {
    e.preventDefault();
    if (limitReached) return;

    const nextCount = offerCount + 1;
    setOfferCount(nextCount);
    setSubmitted(true);
    try {
      localStorage.setItem(`odaboo_offer_count_${product.id}`, String(nextCount));
      const storedLogs = localStorage.getItem("odaboo_chatgpt_logs");
      const logs = storedLogs ? JSON.parse(storedLogs) : [];
      logs.unshift({
        id: `OFFER-${Date.now().toString().slice(-4)}`,
        productId: product.id,
        productName: product.name,
        buyerName: isDe ? "Verifizierter Käufer" : "Verified Buyer",
        sellerName: product.sellerName,
        initialPrice: product.price,
        buyerOffer: offerAmount,
        finalPrice: offerAmount,
        status: "Pending Seller Approval",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        date: new Date().toLocaleDateString(isDe ? "de-CH" : "en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        conversationSnippet:
          message.trim() ||
          (isDe
            ? "Gegenangebot gesendet — wartet auf manuelle Zusage des Verkäufers."
            : "Counter-offer submitted — awaiting manual seller approval."),
      });
      localStorage.setItem("odaboo_chatgpt_logs", JSON.stringify(logs));
      window.dispatchEvent(new Event("storage"));
    } catch {}
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-100"
      >
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div>
            <h3 className="text-lg font-black text-slate-900">
              {isDe ? "Gegenangebot senden" : "Send Counter-Offer"}
            </h3>
            <p className="text-xs text-slate-500 font-medium line-clamp-1">{product.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl hover:bg-slate-200/60 text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Price & Rules Box */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-500">
                {isDe ? "Gewünschter Verkaufspreis" : "Listed Price"}
              </span>
              <span className="text-lg font-black text-slate-900">CHF {product.price}</span>
            </div>
            <div className="flex items-start gap-2 text-[11px] text-slate-500 pt-2 border-t border-slate-200/70">
              <Info className="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
              <span>
                {isDe
                  ? `Keine automatische Annahme: Der Verkäufer entscheidet manuell. Bis zur Zusage kann der Artikel zum Sofortpreis gekauft werden. (${remainingOffers} von ${MAX_OFFERS_PER_ITEM} Gegenangeboten übrig)`
                  : `No automatic acceptance: seller reviews manually. Item stays available for instant purchase until accepted. (${remainingOffers} of ${MAX_OFFERS_PER_ITEM} counter-offers remaining)`}
              </span>
            </div>
          </div>

          {submitted ? (
            <div className="text-center py-4 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="text-base font-black text-slate-900">
                {isDe ? "Gegenangebot übermittelt" : "Counter-Offer Sent"}
              </h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                {isDe
                  ? `Ihr Gegenangebot über CHF ${offerAmount} wurde an ${product.sellerName} gesendet und wartet auf manuelle Zusage.`
                  : `Your counter-offer of CHF ${offerAmount} was sent to ${product.sellerName} and awaits manual seller approval.`}
              </p>
              <div className="flex items-center justify-center gap-2 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {isDe
                    ? `Verbleibende Gegenangebote für diesen Artikel: ${remainingOffers}`
                    : `Remaining counter-offers for this item: ${remainingOffers}`}
                </span>
              </div>
              <div className="pt-2 flex flex-col gap-2">
                {onProceedToCheckout && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onProceedToCheckout(product.price);
                    }}
                    className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>
                      {isDe
                        ? `Direkt zum Sofortpreis kaufen (CHF ${product.price})`
                        : `Buy now at listed price (CHF ${product.price})`}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  {isDe ? "Schliessen" : "Close"}
                </button>
              </div>
            </div>
          ) : limitReached ? (
            <div className="text-center py-4 space-y-4">
              <p className="text-sm font-bold text-red-600">
                {isDe
                  ? "Maximal 2 Gegenangebote pro Artikel erreicht."
                  : "Maximum of 2 counter-offers per item reached."}
              </p>
              {onProceedToCheckout && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onProceedToCheckout(product.price);
                  }}
                  className="w-full py-3 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-bold cursor-pointer"
                >
                  {isDe
                    ? `Zum Sofortpreis kaufen (CHF ${product.price})`
                    : `Buy at listed price (CHF ${product.price})`}
                </button>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmitOffer} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {isDe ? "Ihr Preisvorschlag (CHF)" : "Your Offer (CHF)"}
                </label>
                <input
                  type="number"
                  min={1}
                  max={product.price}
                  required
                  value={offerAmount}
                  onChange={(e) => setOfferAmount(Number(e.target.value))}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 text-base font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  {isDe ? "Nachricht an Verkäufer (optional)" : "Message to seller (optional)"}
                </label>
                <textarea
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={isDe ? "z.B. Kann heute abholen..." : "e.g. Can pick up today..."}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs resize-none focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-primary/20"
              >
                <Send className="w-4 h-4" />
                <span>{isDe ? "Gegenangebot senden" : "Send Counter-Offer"}</span>
              </button>

              <p className="text-[11px] text-slate-400 text-center flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                {isDe ? "3% Marktplatz-Gebühr bei erfolgreichem Kauf" : "3% marketplace fee on completed purchase"}
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
