"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Briefcase, ShoppingBag, FileText, AlertTriangle, MapPin, Clock } from "lucide-react";
import { Container } from "@/components/Container";
import { useTranslation } from "@/context/LanguageContext";
import { apiRequest, ApiPage } from "@/lib/api";
import { localizeServiceCategory, localizeServiceTitle } from "@/lib/localize";
import { mapProduct, ProductApiItem } from "@/lib/marketplace";
import { MarketplaceProduct } from "@/data/aiMarketplaceData";
import { cn } from "@/lib/utils";

type ServiceItem = {
  _id: string;
  title?: string;
  category?: string;
  description?: string;
  price?: unknown;
  image?: string;
  images?: string[];
  location?: string;
};

type FeedItem = {
  _id: string;
  title?: string;
  description?: string;
  category?: string;
  location?: string;
  authorName?: string;
  isEmergency?: boolean;
  postType?: string;
  createdAt?: string;
};

const toPrice = (value: unknown) => {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value) || 0;
  if (value && typeof value === "object" && "$numberDecimal" in value) {
    return Number((value as { $numberDecimal: string }).$numberDecimal) || 0;
  }
  return 0;
};

export const HomeLatestSections = () => {
  const { language } = useTranslation();
  const isDe = language === "DE";

  const [posts, setPosts] = useState<FeedItem[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [products, setProducts] = useState<MarketplaceProduct[]>([]);
  const [showMoreJobs, setShowMoreJobs] = useState(false);
  const [showMoreServices, setShowMoreServices] = useState(false);
  const [showMoreProducts, setShowMoreProducts] = useState(false);

  useEffect(() => {
    Promise.all([
      apiRequest<ApiPage<FeedItem>>("/feed-posts?page=1&limit=12").catch(() => ({ items: [] })),
      apiRequest<ApiPage<ServiceItem>>("/services?page=1&limit=12").catch(() => ({ items: [] })),
      apiRequest<ApiPage<ProductApiItem>>("/products?page=1&limit=12").catch(() => ({ items: [] })),
    ]).then(([feedRes, srvRes, prodRes]) => {
      setPosts(feedRes.items ?? []);
      setServices(srvRes.items ?? []);
      const approved = (prodRes.items ?? []).filter(
        (item) => (item.status === "ACTIVE" || item.status === "SOLD") && item.approvalStatus === "APPROVED"
      );
      setProducts(approved.map(mapProduct));
    });
  }, []);

  const visiblePosts = posts.slice(0, showMoreJobs ? 6 : 3);
  const visibleServices = services.slice(0, showMoreServices ? 6 : 3);
  const visibleProducts = products.slice(0, showMoreProducts ? 6 : 3);

  return (
    <div className="bg-white divide-y divide-slate-100">
      {/* 1. Neuste Aufträge */}
      <section className="py-16">
        <Container>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-primary mb-2">
                <FileText className="w-3.5 h-3.5" />
                {isDe ? "Community & Notfälle" : "Community & Emergencies"}
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                {isDe ? "Neuste Aufträge" : "Latest Jobs & Requests"}
              </h2>
            </div>
            <div className="flex items-center gap-3">
              {posts.length > 3 && (
                <button
                  type="button"
                  onClick={() => setShowMoreJobs((v) => !v)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {showMoreJobs ? (isDe ? "Weniger anzeigen" : "Show less") : (isDe ? "Mehr anzeigen" : "Show more")}
                </button>
              )}
              <Link
                href="/feed"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
              >
                <span>{isDe ? "Zur Aufträge-Rubrik" : "Go to Jobs Feed"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {visiblePosts.length === 0 ? (
            <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-8 text-center text-sm text-slate-500">
              {isDe ? "Noch keine aktuellen Aufträge vorhanden." : "No recent job posts yet."}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {visiblePosts.map((post) => {
                const emergency = Boolean(post.isEmergency || post.postType === "EMERGENCY");
                return (
                  <Link
                    key={post._id}
                    href="/feed"
                    className={cn(
                      "rounded-2xl p-6 transition-all hover:shadow-md flex flex-col justify-between",
                      emergency
                        ? "border-2 border-red-500 bg-red-50/30"
                        : "border border-slate-200/80 bg-white"
                    )}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className={cn(
                          "px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider",
                          emergency ? "bg-red-100 text-red-700" : "bg-primary/10 text-primary"
                        )}>
                          {emergency ? (
                            <span className="inline-flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" />
                              {isDe ? "Notfall" : "Emergency"}
                            </span>
                          ) : (
                            post.category || (isDe ? "Auftrag" : "Job")
                          )}
                        </span>
                        {post.createdAt && (
                          <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(post.createdAt).toLocaleDateString(isDe ? "de-CH" : "en-GB")}
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-black text-slate-900 mb-2 line-clamp-2">
                        {post.title || post.description}
                      </h3>
                      {post.description && post.title && (
                        <p className="text-sm text-slate-500 line-clamp-2">{post.description}</p>
                      )}
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-500">
                      <span>{post.authorName || (isDe ? "Community" : "Community")}</span>
                      {post.location && (
                        <span className="inline-flex items-center gap-1 text-slate-400">
                          <MapPin className="w-3 h-3" />
                          {post.location}
                        </span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </Container>
      </section>

      {/* 2. Neuste Dienstleistungen */}
      <section className="py-16 bg-slate-50/40">
        <Container>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-primary mb-2">
                <Briefcase className="w-3.5 h-3.5" />
                {isDe ? "Geprüfte Fachkräfte" : "Vetted Specialists"}
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                {isDe ? "Neuste Dienstleistungen" : "Latest Services"}
              </h2>
            </div>
            <div className="flex items-center gap-3">
              {services.length > 3 && (
                <button
                  type="button"
                  onClick={() => setShowMoreServices((v) => !v)}
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {showMoreServices ? (isDe ? "Weniger anzeigen" : "Show less") : (isDe ? "Mehr anzeigen" : "Show more")}
                </button>
              )}
              <Link
                href="/services"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
              >
                <span>{isDe ? "Zur Dienstleistungs-Rubrik" : "Go to Services"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {visibleServices.map((service) => {
              const img = service.images?.[0] || service.image || "https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=800&auto=format&fit=crop";
              return (
                <Link
                  key={service._id}
                  href={`/services?q=${encodeURIComponent(service.title || "")}`}
                  className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden hover:shadow-md transition-all flex flex-col"
                >
                  <div className="h-44 bg-slate-100 overflow-hidden relative">
                    <img src={img} alt={localizeServiceTitle(service.title, language)} className="w-full h-full object-cover" />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[10px] font-bold text-slate-700">
                      {localizeServiceCategory(service.category, language)}
                    </span>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-base font-black text-slate-900 mb-1 line-clamp-1">
                        {localizeServiceTitle(service.title, language)}
                      </h3>
                      <p className="text-xs text-slate-500 line-clamp-2">
                        {service.description || (isDe ? "Professionelle Dienstleistung in Ihrer Region." : "Professional service in your area.")}
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-400">
                        {service.location || (isDe ? "Schweiz" : "Switzerland")}
                      </span>
                      <span className="text-sm font-black text-primary">
                        CHF {toPrice(service.price).toFixed(0)} / {isDe ? "Std." : "hr"}
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </Container>
      </section>

      {/* 3. Neuste Marktplatz Artikel */}
      <section className="py-16">
        <Container>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-purple-600 mb-2">
                <ShoppingBag className="w-3.5 h-3.5" />
                {isDe ? "Community Marktplatz" : "Community Marketplace"}
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                {isDe ? "Neuste Marktplatz Artikel" : "Latest Marketplace Items"}
              </h2>
            </div>
            <div className="flex items-center gap-3">
              {products.length > 3 && (
                <button
                  type="button"
                  onClick={() => setShowMoreProducts((v) => !v)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {showMoreProducts ? (isDe ? "Weniger anzeigen" : "Show less") : (isDe ? "Mehr anzeigen" : "Show more")}
                </button>
              )}
              <Link
                href="/marketplace"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
              >
                <span>{isDe ? "Zur Marktplatz-Rubrik" : "Go to Marketplace"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {visibleProducts.length === 0 ? (
            <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-8 text-center text-sm text-slate-500">
              {isDe ? "Noch keine Marktplatz-Artikel vorhanden." : "No marketplace items yet."}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {visibleProducts.map((item) => (
                <Link
                  key={item.id}
                  href="/marketplace"
                  className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden hover:shadow-md transition-all flex flex-col"
                >
                  <div className="h-44 bg-slate-100 overflow-hidden relative">
                    <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[10px] font-bold text-slate-700">
                      {item.condition}
                    </span>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="text-base font-black text-slate-900 mb-1 line-clamp-1">{item.name}</h3>
                      <p className="text-xs text-slate-500 line-clamp-2">{item.description}</p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-400">{item.category}</span>
                      <span className="text-sm font-black text-slate-900">CHF {item.price.toFixed(0)}</span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Container>
      </section>
    </div>
  );
};
