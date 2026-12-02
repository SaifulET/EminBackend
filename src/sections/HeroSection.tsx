"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Container } from "@/components/Container";
import { PrimaryButton } from "@/components/PrimaryButton";
import {
  Search,
  MapPin,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  Users,
  Briefcase,
  ShoppingBag,
  FileText,
  AlertTriangle,
} from "lucide-react";
import { useTranslation } from "@/context/LanguageContext";
import { apiRequest, ApiPage } from "@/lib/api";
import { localizeServiceTitle } from "@/lib/localize";
import { cn } from "@/lib/utils";

type SearchScope = "all" | "jobs" | "services" | "marketplace";

type LiveService = { _id: string; title?: string; category?: string; price?: unknown; location?: string };
type LiveProduct = { _id: string; title?: string; name?: string; category?: string; price?: unknown; status?: string; approvalStatus?: string };
type LivePost = { _id: string; title?: string; description?: string; category?: string; isEmergency?: boolean; postType?: string };

const toPrice = (value: unknown) => {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value) || 0;
  if (value && typeof value === "object" && "$numberDecimal" in value) {
    return Number((value as { $numberDecimal: string }).$numberDecimal) || 0;
  }
  return 0;
};

export const HeroSection = () => {
  const router = useRouter();
  const { t, language } = useTranslation();
  const isDe = language === "DE";

  const [query, setQuery] = useState("");
  const [locationQuery, setLocationQuery] = useState("");
  const [scope, setScope] = useState<SearchScope>("all");
  const [services, setServices] = useState<LiveService[]>([]);
  const [products, setProducts] = useState<LiveProduct[]>([]);
  const [posts, setPosts] = useState<LivePost[]>([]);
  const [verifiedUsersCount, setVerifiedUsersCount] = useState<number | null>(null);

  useEffect(() => {
    Promise.all([
      apiRequest<ApiPage<LiveService>>("/services?page=1&limit=40").catch(() => ({ items: [], meta: { page: 1, limit: 40, total: 0, pages: 0 } })),
      apiRequest<ApiPage<LiveProduct>>("/products?page=1&limit=40").catch(() => ({ items: [], meta: { page: 1, limit: 40, total: 0, pages: 0 } })),
      apiRequest<ApiPage<LivePost>>("/feed-posts?page=1&limit=40").catch(() => ({ items: [], meta: { page: 1, limit: 40, total: 0, pages: 0 } })),
      apiRequest<{ verifiedUsers?: number }>("/auth/public-stats").catch(() => ({ verifiedUsers: undefined })),
    ]).then(([srv, prod, feed, stats]) => {
      setServices(srv.items ?? []);
      setProducts((prod.items ?? []).filter((p) => p.approvalStatus === "APPROVED" && p.status !== "SOLD"));
      setPosts(feed.items ?? []);
      if (typeof stats?.verifiedUsers === "number") {
        setVerifiedUsersCount(stats.verifiedUsers);
      }
    });
  }, []);

  const liveResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    const loc = locationQuery.trim().toLowerCase();
    if (!q && !loc) return { jobs: [], services: [], products: [] };

    const matchText = (...parts: Array<string | undefined>) => {
      const joined = parts.filter(Boolean).join(" ").toLowerCase();
      return (!q || joined.includes(q)) && (!loc || joined.includes(loc));
    };

    const matchedJobs =
      scope === "all" || scope === "jobs"
        ? posts.filter((p) => matchText(p.title, p.description, p.category)).slice(0, 4)
        : [];
    const matchedServices =
      scope === "all" || scope === "services"
        ? services
            .filter((s) => matchText(s.title, localizeServiceTitle(s.title, language), s.category, s.location))
            .slice(0, 4)
        : [];
    const matchedProducts =
      scope === "all" || scope === "marketplace"
        ? products.filter((p) => matchText(p.title, p.name, p.category)).slice(0, 4)
        : [];

    return { jobs: matchedJobs, services: matchedServices, products: matchedProducts };
  }, [query, locationQuery, scope, posts, services, products, language]);

  const hasLiveQuery = query.trim().length > 0 || locationQuery.trim().length > 0;
  const totalLiveMatches =
    liveResults.jobs.length + liveResults.services.length + liveResults.products.length;

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (locationQuery.trim()) params.set("location", locationQuery.trim());
    if (scope === "marketplace") {
      router.push(`/marketplace?${params.toString()}`);
    } else if (scope === "jobs") {
      router.push(`/feed?${params.toString()}`);
    } else {
      router.push(`/services?${params.toString()}`);
    }
  };

  const quickTags = [
    { label: isDe ? "Reinigung" : "Cleaning", query: "Reinigung" },
    { label: isDe ? "Gartenbau" : "Gardening", query: "Gartenbau" },
    { label: isDe ? "Sanitär" : "Plumbing", query: "Sanitär" },
    { label: isDe ? "Maler" : "Painter", query: "Maler" },
    { label: isDe ? "Schreiner" : "Carpenter", query: "Schreiner" },
    { label: isDe ? "Umzug" : "Moving", query: "Umzug" },
  ];

  const scopeOptions: { id: SearchScope; label: string }[] = [
    { id: "all", label: isDe ? "Alle" : "All" },
    { id: "jobs", label: isDe ? "Aufträge" : "Jobs" },
    { id: "services", label: isDe ? "Dienstleistungen" : "Services" },
    { id: "marketplace", label: isDe ? "Marktplatz" : "Marketplace" },
  ];

  return (
    <section className="relative pt-28 pb-16 lg:pt-32 lg:pb-24 overflow-hidden bg-gradient-to-b from-slate-50/80 via-white to-slate-50/50">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#00000008_1px,transparent_1px),linear-gradient(to_bottom,#00000008_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />

      <Container className="relative z-10">
        {/* Top-left Verified Users Counter (real DB count) */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          {verifiedUsersCount !== null ? (
            <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
              <div className="text-left leading-tight">
                <p className="text-sm font-black text-slate-900">
                  {verifiedUsersCount.toLocaleString(isDe ? "de-CH" : "en-US")}
                </p>
                <p className="text-[11px] font-semibold text-slate-500">
                  {isDe ? "Verifizierte Nutzer" : "Verified Users"}
                </p>
              </div>
            </div>
          ) : (
            <div />
          )}

          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/25 text-primary text-xs font-bold tracking-wide shadow-xs">
            <ShieldCheck className="w-4 h-4 text-primary" />
            <span>
              {isDe
                ? "Dienstleistungsplattform · Private Dienstleistungen aus der Region"
                : "Service Platform · Private Regional Services"}
            </span>
          </div>
        </div>

        <div className="text-center max-w-4xl mx-auto">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="text-3xl sm:text-5xl lg:text-6xl font-black text-slate-900 mb-5 tracking-tight leading-[1.12]"
          >
            {isDe ? (
              <>
                Entdecken Sie Dienstleistungen und{" "}
                <span className="text-primary relative inline-block">
                  Aufträge für Ihre Bedürfnisse
                </span>
              </>
            ) : (
              <>
                Discover Services and{" "}
                <span className="text-primary relative inline-block">
                  Jobs for Your Needs
                </span>
              </>
            )}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="text-base sm:text-lg text-slate-600 mb-8 max-w-2xl mx-auto leading-relaxed font-normal"
          >
            {isDe
              ? "Finden Sie geprüfte und zertifizierte Fachkräfte direkt in Ihrer Nachbarschaft. Buchen Sie mit Vertrauen, zahlen Sie sicher und lassen Sie Ihre Aufträge problemlos von Fachkräften zu einem fairen Preis erledigen."
              : "Find vetted and certified professionals right in your neighborhood. Book with confidence, pay securely, and get your jobs done at a fair price."}
          </motion.p>

          {/* Scope Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
            {scopeOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setScope(opt.id)}
                className={cn(
                  "px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer border",
                  scope === opt.id
                    ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                    : "bg-white text-slate-600 border-slate-200 hover:border-primary/40 hover:text-primary"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Unified Real-Time Search Bar */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="relative max-w-3xl mx-auto"
          >
            <form
              onSubmit={handleSearch}
              className="bg-white p-2 sm:p-2.5 rounded-2xl sm:rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-200/90 flex flex-col md:flex-row items-stretch md:items-center gap-2"
            >
              <div className="flex-1 px-4 py-3 flex items-center gap-3 bg-slate-50/70 hover:bg-slate-50 rounded-xl sm:rounded-2xl border border-slate-100 transition-all focus-within:bg-white focus-within:border-primary/40 focus-within:ring-2 focus-within:ring-primary/10">
                <Search className="w-5 h-5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    isDe
                      ? "Aufträge, Dienstleistungen oder Marktplatz suchen..."
                      : "Search jobs, services, or marketplace..."
                  }
                  className="w-full bg-transparent border-none outline-none text-slate-900 placeholder:text-slate-400 text-sm sm:text-base font-medium"
                />
              </div>

              <div className="w-full md:w-52 px-4 py-3 flex items-center gap-3 bg-slate-50/70 hover:bg-slate-50 rounded-xl sm:rounded-2xl border border-slate-100 transition-all focus-within:bg-white focus-within:border-primary/40 focus-within:ring-2 focus-within:ring-primary/10">
                <MapPin className="w-5 h-5 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={locationQuery}
                  onChange={(e) => setLocationQuery(e.target.value)}
                  placeholder={isDe ? "PLZ oder Ort" : "City or ZIP"}
                  className="w-full bg-transparent border-none outline-none text-slate-900 placeholder:text-slate-400 text-sm sm:text-base font-medium"
                />
              </div>

              <PrimaryButton
                type="submit"
                className="w-full md:w-auto bg-primary hover:bg-primary-hover text-white rounded-xl sm:rounded-2xl px-7 py-3.5 h-auto text-base font-bold shadow-md shadow-primary/25 transition-all cursor-pointer flex items-center justify-center gap-2 shrink-0"
              >
                <span>{t.hero.searchButton}</span>
                <ArrowRight className="w-4 h-4" />
              </PrimaryButton>
            </form>

            {/* Real-Time Search Results Panel */}
            <AnimatePresence>
              {hasLiveQuery && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="mt-3 bg-white rounded-2xl border border-slate-200 shadow-2xl p-4 text-left space-y-4 z-30 relative"
                >
                  {totalLiveMatches === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-4 font-medium">
                      {isDe
                        ? "Keine direkten Treffer gefunden. Drücken Sie auf Suchen für alle Ergebnisse."
                        : "No instant matches found. Press Search to browse all listings."}
                    </p>
                  ) : (
                    <>
                      {liveResults.services.length > 0 && (
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-black uppercase tracking-wider text-primary flex items-center gap-1.5">
                              <Briefcase className="w-3.5 h-3.5" />
                              {isDe ? "Dienstleistungen" : "Services"}
                            </span>
                            <Link href={`/services?q=${encodeURIComponent(query)}`} className="text-xs font-bold text-slate-500 hover:text-primary">
                              {isDe ? "Alle anzeigen →" : "View all →"}
                            </Link>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {liveResults.services.map((srv) => (
                              <Link
                                key={srv._id}
                                href={`/services?q=${encodeURIComponent(srv.title || "")}`}
                                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-primary/5 border border-slate-100 transition-colors"
                              >
                                <span className="text-sm font-bold text-slate-800 truncate">
                                  {localizeServiceTitle(srv.title, language)}
                                </span>
                                <span className="text-xs font-black text-primary shrink-0 ml-2">
                                  CHF {toPrice(srv.price).toFixed(0)}/h
                                </span>
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}

                      {liveResults.jobs.length > 0 && (
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                              <FileText className="w-3.5 h-3.5" />
                              {isDe ? "Aufträge / Feed" : "Jobs / Feed"}
                            </span>
                            <Link href="/feed" className="text-xs font-bold text-slate-500 hover:text-primary">
                              {isDe ? "Alle anzeigen →" : "View all →"}
                            </Link>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {liveResults.jobs.map((post) => (
                              <Link
                                key={post._id}
                                href="/feed"
                                className={cn(
                                  "flex items-center justify-between p-2.5 rounded-xl border transition-colors",
                                  post.isEmergency || post.postType === "EMERGENCY"
                                    ? "bg-red-50/60 border-red-200 hover:bg-red-50"
                                    : "bg-slate-50 border-slate-100 hover:bg-primary/5"
                                )}
                              >
                                <span className="text-sm font-bold text-slate-800 truncate">
                                  {post.title || post.description}
                                </span>
                                {(post.isEmergency || post.postType === "EMERGENCY") && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-black ml-2 shrink-0">
                                    <AlertTriangle className="w-3 h-3" />
                                    {isDe ? "Notfall" : "Emergency"}
                                  </span>
                                )}
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}

                      {liveResults.products.length > 0 && (
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-black uppercase tracking-wider text-purple-600 flex items-center gap-1.5">
                              <ShoppingBag className="w-3.5 h-3.5" />
                              {isDe ? "Marktplatz" : "Marketplace"}
                            </span>
                            <Link href={`/marketplace?q=${encodeURIComponent(query)}`} className="text-xs font-bold text-slate-500 hover:text-primary">
                              {isDe ? "Alle anzeigen →" : "View all →"}
                            </Link>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {liveResults.products.map((prod) => (
                              <Link
                                key={prod._id}
                                href="/marketplace"
                                className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 hover:bg-purple-50/50 border border-slate-100 transition-colors"
                              >
                                <span className="text-sm font-bold text-slate-800 truncate">
                                  {prod.title || prod.name}
                                </span>
                                <span className="text-xs font-black text-slate-900 shrink-0 ml-2">
                                  CHF {toPrice(prod.price).toFixed(0)}
                                </span>
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Quick Filter Tags */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="text-slate-400 font-medium">
                {isDe ? "Beliebt:" : "Popular:"}
              </span>
              {quickTags.map((tag) => (
                <button
                  key={tag.label}
                  type="button"
                  onClick={() => setQuery(tag.query)}
                  className="px-3 py-1 rounded-full bg-slate-100 hover:bg-primary/10 hover:text-primary text-slate-600 font-medium transition-colors cursor-pointer border border-slate-200/60"
                >
                  {tag.label}
                </button>
              ))}
            </div>

            {/* Trust bar */}
            <div className="mt-8 pt-6 border-t border-slate-200/70 flex flex-wrap justify-center items-center gap-6 sm:gap-10 text-slate-600 text-xs sm:text-sm font-medium">
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                {isDe ? "ID-verifizierte Fachkräfte" : "ID-verified professionals"}
              </span>
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-primary" />
                {isDe ? "Faire Gebühren: 3% Marktplatz · 15% Dienstleistung · 20% Notfall" : "Fair fees: 3% Marketplace · 15% Services · 20% Emergency"}
              </span>
            </div>
          </motion.div>
        </div>
      </Container>
    </section>
  );
};
