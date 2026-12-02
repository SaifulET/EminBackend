"use client";

import React, { FormEvent, useState } from "react";
import { CheckCircle2, HelpCircle, Lightbulb, Loader2, Send, Star } from "lucide-react";
import { Container } from "@/components/Container";
import { useTranslation } from "@/context/LanguageContext";
import { apiRequest } from "@/lib/api";
import { cn } from "@/lib/utils";

type Kind = "IMPROVEMENT" | "RATING" | "FAQ";

export default function FeedbackPage() {
  const { language } = useTranslation();
  const isDe = language === "DE";
  const [kind, setKind] = useState<Kind>("IMPROVEMENT");
  const [rating, setRating] = useState(0);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const kinds: Array<{ id: Kind; label: string; icon: typeof Lightbulb; subject: string; category: string }> = [
    {
      id: "IMPROVEMENT",
      label: isDe ? "Verbesserungsvorschlag" : "Improvement idea",
      icon: Lightbulb,
      subject: isDe ? "Webseite verbessern" : "Website improvement",
      category: "WEBSITE_IMPROVEMENT",
    },
    {
      id: "RATING",
      label: isDe ? "Webseite bewerten" : "Rate the website",
      icon: Star,
      subject: isDe ? "Bewertung der Webseite" : "Website rating",
      category: "WEBSITE_RATING",
    },
    {
      id: "FAQ",
      label: isDe ? "FAQ-Frage" : "FAQ question",
      icon: HelpCircle,
      subject: isDe ? "Frage für die FAQ" : "FAQ question",
      category: "FAQ",
    },
  ];
  const active = kinds.find((item) => item.id === kind) ?? kinds[0];

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (kind === "RATING" && rating < 1) {
      setError(isDe ? "Bitte wählen Sie eine Sternebewertung." : "Please choose a star rating.");
      return;
    }
    setSending(true);
    try {
      await apiRequest("/support-tickets/help", {
        method: "POST",
        body: JSON.stringify({
          subject: kind === "RATING" ? `${active.subject}: ${rating}/5` : active.subject,
          category: active.category,
          email: email.trim() || undefined,
          message: (kind === "RATING" ? `[${rating}/5] ` : "") + (message.trim() || (isDe ? "(ohne Kommentar)" : "(no comment)")),
        }),
      });
      setSent(true);
      setMessage("");
      setRating(0);
    } catch (err) {
      setSent(false);
      setError(
        err instanceof Error && err.message
          ? err.message
          : isDe
            ? "Senden fehlgeschlagen. Bitte E-Mail angeben oder anmelden."
            : "Could not send. Please enter an email or sign in.",
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pt-28 pb-20">
      <Container className="max-w-2xl">
        <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight mb-3">
            {isDe ? "Webseite verbessern & bewerten" : "Improve & rate the website"}
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            {isDe
              ? "Ihr Feedback gehört nicht in den Feed – senden Sie es hier direkt an unser Team."
              : "Feedback does not belong in the feed – send it straight to our team here."}
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 sm:p-8">
          <div className="flex flex-wrap gap-2 mb-6">
            {kinds.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setKind(item.id);
                    setSent(false);
                    setError("");
                  }}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer",
                    kind === item.id
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100",
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {sent ? (
            <div className="flex flex-col items-center text-center py-8 gap-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-500" />
              <p className="font-black text-slate-900">{isDe ? "Vielen Dank für Ihr Feedback!" : "Thank you for your feedback!"}</p>
              <button type="button" onClick={() => setSent(false)} className="text-sm font-bold text-primary cursor-pointer">
                {isDe ? "Weiteres Feedback senden" : "Send more feedback"}
              </button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              {kind === "RATING" && (
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      aria-label={`${value}/5`}
                      className="cursor-pointer"
                    >
                      <Star className={cn("w-8 h-8", value <= rating ? "text-amber-400 fill-amber-400" : "text-slate-300")} />
                    </button>
                  ))}
                </div>
              )}
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={isDe ? "Ihre E-Mail (erforderlich falls nicht angemeldet)" : "Your email (required if signed out)"}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
              <textarea
                rows={5}
                required={kind !== "RATING"}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  kind === "FAQ"
                    ? isDe ? "Welche Frage sollen wir in die FAQ aufnehmen?" : "Which question should we add to the FAQ?"
                    : kind === "RATING"
                      ? isDe ? "Kommentar (optional)" : "Comment (optional)"
                      : isDe ? "Was können wir an der Webseite verbessern?" : "What can we improve on the website?"
                }
                className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
              />
              {error && <p className="text-xs font-bold text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                {isDe ? "Senden" : "Send"}
              </button>
            </form>
          )}
        </div>
      </Container>
    </div>
  );
}
