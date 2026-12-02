"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { Container } from "@/components/Container";
import { motion, AnimatePresence } from "framer-motion";
import { Phone, Mail, ArrowRight, Send, Sparkles, MessageSquarePlus, X } from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";
import { apiRequest } from "@/lib/api";

// Social icons as SVG components to avoid missing exports in old lucide-react versions
const Facebook = ({ className }: { className?: string }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
  >
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
  </svg>
);

const Instagram = ({ className }: { className?: string }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
  >
    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
  </svg>
);

const Linkedin = ({ className }: { className?: string }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
  >
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);

const Twitter = ({ className }: { className?: string }) => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
  >
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.253 5.622 5.91-5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const COPYRIGHT_YEAR = 2026;

export const Footer = () => {
  const { t, language } = useTranslation();
  const isDe = language === "DE";
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [calling, setCalling] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");
  const [feedbackEmail, setFeedbackEmail] = useState("");
  const [feedbackSent, setFeedbackSent] = useState(false);
  const [feedbackSending, setFeedbackSending] = useState(false);
  const [feedbackError, setFeedbackError] = useState("");
  const phoneHref = `tel:${t.footer.phone.replace(/[^\d+]/g, "")}`;

  const handleFeedbackSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!feedbackText.trim()) return;
    setFeedbackError("");
    setFeedbackSending(true);
    try {
      await apiRequest("/support-tickets/help", {
        method: "POST",
        body: JSON.stringify({
          subject: isDe ? "Feedback / Verbesserungsvorschlag" : "Feedback / Improvement Suggestion",
          category: "FEEDBACK",
          email: feedbackEmail.trim() || undefined,
          message: feedbackText.trim(),
        }),
      });
      setFeedbackSent(true);
      setFeedbackText("");
      setFeedbackEmail("");
      window.setTimeout(() => {
        setFeedbackSent(false);
        setFeedbackOpen(false);
      }, 2200);
    } catch (error) {
      setFeedbackSent(false);
      setFeedbackError(
        error instanceof Error
          ? error.message
          : isDe
            ? "Feedback konnte nicht gesendet werden. Bitte geben Sie eine E-Mail-Adresse an oder melden Sie sich an."
            : "Could not send feedback. Please enter an email address or sign in.",
      );
    } finally {
      setFeedbackSending(false);
    }
  };

  const handleSubscribe = async (event: FormEvent) => {
    event.preventDefault();
    const address = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setMessage(t.footer.newsletterError);
      setSubscribed(false);
      return;
    }
    setSaving(true);
    setMessage("");
    try {
      const result = await apiRequest<{ already?: boolean }>("/newsletter", {
        method: "POST",
        body: JSON.stringify({ email: address }),
      });
      setSubscribed(true);
      setMessage(result.already ? t.footer.subscribedAlready : t.footer.subscribedSuccess);
      setEmail("");
    } catch (error) {
      setSubscribed(false);
      const detail = error instanceof Error ? error.message : "";
      setMessage(/valid email|email must be an email/i.test(detail) ? t.footer.newsletterError : detail || t.footer.newsletterSendError);
    } finally {
      setSaving(false);
    }
  };

  const footerLinks = {
    [t.footer.company]: [
      { name: t.footer.aboutUs, href: "/about" },
      { name: t.footer.subscription, href: "/subscription" },
      { name: t.footer.feed, href: "/feed" },
      { name: t.footer.marketplace, href: "/marketplace" },
    ],
    [t.footer.support]: [
      { name: t.footer.helpCenter, href: "/help" },
      { name: t.footer.faqs, href: "/faq" },
      { name: isDe ? "Webseite verbessern & bewerten" : "Improve & rate website", href: "/feedback" },
      { name: t.footer.termsOfService, href: "/terms" },
      { name: t.footer.privacyPolicy, href: "/privacy" },
    ],
    [t.footer.services]: [
      { name: t.footer.homeCleaning, href: "/services?q=Cleaning" },
      { name: t.footer.plumbing, href: "/services?q=Plumbing" },
      { name: t.footer.painting, href: "/services?q=Painting" },
      { name: t.footer.gardening, href: "/services?q=Gardening" },
    ],
  };

  return (
    <footer className="bg-slate-950 text-slate-400 pt-24 pb-12 overflow-hidden relative">
      {/* Decorative Blur */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-[100px] pointer-events-none" />

      <Container>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 mb-20">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-8">
            <Link href="/" className="inline-block">
              <Image
                src="/Logo.png"
                alt="Odaboo Logo"
                width={160}
                height={55}
                className="h-11 w-auto object-contain"
              />
            </Link>
            <p className="text-lg leading-relaxed max-w-sm text-slate-500">
              {t.footer.description}
            </p>
            <div className="flex items-center gap-4">
              {[
                { Icon: Facebook, href: "#" },
                { Icon: Instagram, href: "#" },
                { Icon: Twitter, href: "#" },
                { Icon: Linkedin, href: "#" },
              ].map((social, i) => (
                <motion.a
                  key={i}
                  href={social.href}
                  whileHover={{ scale: 1.1, y: -5 }}
                  className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white hover:text-primary hover:border-primary/50 transition-colors"
                >
                  <social.Icon className="w-5 h-5" />
                </motion.a>
              ))}
            </div>
          </div>

          {/* Links Columns */}
          {Object.entries(footerLinks).map(([title, links]) => (
            <div key={title}>
              <h4 className="text-white font-bold text-lg mb-8">{title}</h4>
              <ul className="space-y-4">
                {links.map((link) => (
                  <li key={link.name}>
                    <Link
                      href={link.href}
                      className="hover:text-primary transition-colors flex items-center group"
                    >
                      <ArrowRight className="w-0 h-4 group-hover:w-4 opacity-0 group-hover:opacity-100 transition-all mr-0 group-hover:mr-2" />
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Newsletter & Contact Section */}
        <div className="relative p-10 md:p-14 bg-white/[0.02] border border-white/5 rounded-[3.5rem] backdrop-blur-sm mb-20 overflow-hidden">
          {/* Decorative background glow */}
          <div className="absolute -top-24 -right-24 w-64 h-64 bg-primary/10 rounded-full blur-[80px] pointer-events-none" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center relative z-10">
            {/* Left: Headline */}
            <div className="lg:col-span-4 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-[0.2em] mb-4">
                <Sparkles className="w-3 h-3" />
                <span>{t.footer.joinCommunity}</span>
              </div>
              <h4 className="text-3xl md:text-4xl font-extrabold text-white mb-4 tracking-tight leading-tight">
                {t.footer.newsletterTitle}
              </h4>
            </div>

            {/* Middle: Subscription Form */}
            <div className="lg:col-span-5">
              <form onSubmit={handleSubscribe} className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 to-purple-600/20 rounded-2xl blur opacity-25 group-focus-within:opacity-100 transition duration-1000 group-focus-within:duration-200" />
                <div className="relative flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-grow">
                    <Mail className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-primary transition-colors" />
                    <input
                      type="email"
                      placeholder={t.footer.newsletterPlaceholder}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full bg-slate-900/80 border border-white/10 rounded-2xl pl-14 pr-6 py-5 outline-none focus:border-primary/50 transition-all text-white placeholder:text-slate-600 shadow-2xl"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="sm:w-auto w-full bg-primary hover:bg-primary/90 text-white rounded-2xl px-8 py-5 flex items-center justify-center gap-2 font-bold transition-all active:scale-95 shadow-xl shadow-primary/20 group/btn cursor-pointer disabled:opacity-70"
                  >
                    <AnimatePresence mode="wait">
                      {subscribed ? (
                        <motion.span
                          key="success"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                        >
                          {message || t.footer.subscribedSuccess}
                        </motion.span>
                      ) : (
                        <motion.div
                          key="idle"
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                          className="flex items-center gap-2"
                        >
                          <span>{t.footer.newsletterButton}</span>
                          <Send className="w-4 h-4 group-hover/btn:translate-x-1 group-hover/btn:-translate-y-1 transition-transform" />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </button>
                </div>
              </form>
              {message && !subscribed && (
                <p className="mt-3 text-xs font-medium text-red-400 text-center lg:text-left">{message}</p>
              )}
              <p className="mt-4 text-[11px] text-slate-600 text-center lg:text-left">
                {t.footer.dataCare}
                <Link
                  href="/privacy"
                  className="text-slate-400 hover:text-primary transition-colors"
                >
                  {t.footer.privacyPolicy}
                </Link>
                .
              </p>
            </div>

            {/* Right: Contact Info */}
            <div className="lg:col-span-3 flex flex-col gap-6 lg:pl-10 lg:border-l border-white/5">
              <a
                href={phoneHref}
                onClick={() => {
                  setCalling(true);
                  window.setTimeout(() => setCalling(false), 4000);
                }}
                className="flex items-center gap-4 group/item"
              >
                <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center text-primary group-hover/item:bg-primary group-hover/item:text-white transition-all duration-500">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">
                    {t.footer.callUs}
                  </p>
                  <p className="text-sm font-bold text-slate-300 group-hover/item:text-white transition-colors">
                    {calling ? t.footer.calling : t.footer.phone}
                  </p>
                </div>
              </a>
              <a
                href="mailto:hello@odaboo.com"
                className="flex items-center gap-4 group/item"
              >
                <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center text-primary group-hover/item:bg-primary group-hover/item:text-white transition-all duration-500">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">
                    {t.footer.emailUs}
                  </p>
                  <p className="text-sm font-bold text-slate-300 group-hover/item:text-white transition-colors">
                    {t.footer.email}
                  </p>
                </div>
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-10 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6 text-[13px] font-medium text-slate-500">
          <div className="flex flex-col md:flex-row items-center gap-2 md:gap-6">
            <p>
              &copy; {COPYRIGHT_YEAR} Odaboo Service Marketplace.{" "}
              {t.footer.copyright}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6">
            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary/15 hover:bg-primary/25 text-primary border border-primary/30 text-xs font-bold transition-colors cursor-pointer"
            >
              <MessageSquarePlus className="w-4 h-4" />
              <span>{isDe ? "Feedback / Verbesserungsvorschläge" : "Feedback & Suggestions"}</span>
            </button>
            {[
              { name: t.footer.terms, href: "/terms" },
              { name: t.footer.privacy, href: "/privacy" },
              { name: t.footer.cookies, href: "/cookies" },
            ].map((link) => (
              <Link
                key={link.name}
                href={link.href}
                className="relative group py-1"
              >
                <span className="hover:text-slate-300 transition-colors">
                  {link.name}
                </span>
                <span className="absolute bottom-0 left-0 w-0 h-px bg-primary transition-all duration-300 group-hover:w-full" />
              </Link>
            ))}
          </div>
        </div>
      </Container>

      <AnimatePresence>
        {feedbackOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setFeedbackOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white text-slate-900 rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-slate-100"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-black text-slate-900">
                  {isDe ? "Feedback & Verbesserungsvorschläge" : "Feedback & Suggestions"}
                </h3>
                <button
                  type="button"
                  onClick={() => setFeedbackOpen(false)}
                  className="p-2 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {feedbackSent ? (
                <div className="py-8 text-center">
                  <p className="text-base font-bold text-emerald-600 mb-1">
                    {isDe ? "Vielen Dank für Ihr Feedback!" : "Thank you for your feedback!"}
                  </p>
                  <p className="text-xs text-slate-500">
                    {isDe ? "Wir prüfen Ihren Vorschlag so schnell wie möglich." : "We will review your suggestion shortly."}
                  </p>
                </div>
              ) : (
                <form onSubmit={handleFeedbackSubmit} className="space-y-4">
                  <p className="text-xs text-slate-500 leading-relaxed">
                    {isDe
                      ? "Haben Sie eine Idee oder einen Verbesserungsvorschlag für Odaboo? Schreiben Sie uns direkt."
                      : "Have an idea or suggestion to improve Odaboo? Let us know directly."}
                  </p>
                  <input
                    type="email"
                    value={feedbackEmail}
                    onChange={(e) => setFeedbackEmail(e.target.value)}
                    placeholder={isDe ? "Ihre E-Mail (erforderlich falls nicht angemeldet)" : "Your email (required if signed out)"}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                  <textarea
                    rows={4}
                    required
                    value={feedbackText}
                    onChange={(e) => setFeedbackText(e.target.value)}
                    placeholder={isDe ? "Ihr Feedback oder Verbesserungsvorschlag..." : "Your feedback or suggestion..."}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
                  />
                  {feedbackError && (
                    <p className="text-xs font-bold text-red-600">{feedbackError}</p>
                  )}
                  <button
                    type="submit"
                    disabled={feedbackSending}
                    className="w-full py-3 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {feedbackSending
                      ? (isDe ? "Wird gesendet..." : "Sending...")
                      : (isDe ? "Feedback absenden" : "Submit Feedback")}
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </footer>
  );
};
