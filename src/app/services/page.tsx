"use client";

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { Search, Sparkles, SlidersHorizontal, Tag, MapPin, Star, Clock, Plus, X, User } from 'lucide-react';
import { CTASection } from '@/sections/CTASection';
import { HowItWorks } from '@/sections/HowItWorks';
import { Container } from '@/components/Container';
import { MAIN_CATEGORIES } from '@/data/categoriesData';
import { cn } from '@/lib/utils';
import { useTranslation } from '@/context/LanguageContext';
import { BookServiceModal } from '@/components/BookServiceModal';
import { apiRequest, ApiPage } from '@/lib/api';
import { expandSearchTerms, matchesSearch, resolveCategoryKey } from '@/lib/service-search';
import { localizeServiceCategory, localizeServiceTitle } from '@/lib/localize';
import { PaginationControls } from '@/components/PaginationControls';

const SERVICES_PER_PAGE = 9;

const toNumber = (value: unknown, fallback = 0) => {
    if (typeof value === 'number') return Number.isFinite(value) ? value : fallback;
    if (typeof value === 'string') {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : fallback;
    }
    if (value && typeof value === 'object' && '$numberDecimal' in value) {
        const parsed = Number((value as { $numberDecimal: string }).$numberDecimal);
        return Number.isFinite(parsed) ? parsed : fallback;
    }
    return fallback;
};

type ServiceApiItem = {
    _id?: string;
    title?: string;
    category?: string;
    description?: string;
    providers?: number;
    price?: unknown;
    images?: string[];
    image?: string;
    providerId?: string;
    providerName?: string;
    location?: string;
    radiusKm?: number;
    availability?: string;
    rating?: number;
    reviewsCount?: number;
    createdAt?: string;
};

type ServiceView = {
    id: string;
    title: string;
    category: string;
    categoryKey?: string;
    description?: string;
    serviceType: string;
    providers: number;
    priceCHF: number;
    price: number;
    image: string;
    providerId?: string;
    providerName?: string;
    location?: string;
    radiusKm?: number;
    availability?: string;
    rating?: number;
    reviewsCount?: number;
};

type CategoryOption = { key: string; label: string };

const fadeInUp: Variants = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -20 }
};

const SearchSection = ({ term, onChange, onSubmit }: { term: string; onChange: (term: string) => void; onSubmit: () => void }) => {
    const { t, language } = useTranslation();
    const isDe = language === "DE";

    return (
        <section className="relative pt-28 pb-16 lg:pt-36 lg:pb-20 overflow-hidden bg-gradient-to-b from-slate-50/80 via-white to-slate-50/50 border-b border-slate-100/80">
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#00000008_1px,transparent_1px),linear-gradient(to_bottom,#00000008_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />

            <Container className="relative z-10 text-center">
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6 }}
                    className="max-w-4xl mx-auto mb-8"
                >
                    <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-bold mb-5 border border-primary/25 shadow-xs">
                        <Sparkles className="w-4 h-4 text-primary" />
                        <span>{isDe ? "Dienstleistungsverzeichnis" : "Service Directory"}</span>
                    </div>
                    <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 mb-5 tracking-tight leading-[1.1]">
                        {isDe ? "Dienstleistungsverzeichnis" : "Service Directory"}
                    </h1>
                    <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed font-normal mb-6">
                        {isDe
                            ? "Veröffentlichen Sie Ihre eigene Dienstleistung oder durchstöbern Sie die Dienstleistungsliste nach einer passenden Dienstleistung die Sie benötigen."
                            : "Publish your own service or browse the service directory to find the specialist you need."}
                    </p>
                    <Link
                        href="/manage_services"
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold shadow-md transition-all"
                    >
                        <Plus className="w-4 h-4" />
                        <span>{isDe ? "Dienstleistung veröffentlichen" : "Publish a Service"}</span>
                    </Link>
                </motion.div>

                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.15 }}
                    className="max-w-4xl mx-auto text-left"
                >
                    <div className="relative group p-2.5 bg-white shadow-xl shadow-slate-200/50 rounded-2xl sm:rounded-3xl border border-slate-200/90">
                        <div className="flex flex-col sm:flex-row gap-2">
                            <div className="relative flex-grow">
                                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors w-5 h-5" />
                                <input
                                    type="text"
                                    placeholder={t.servicesPage.searchPlaceholder}
                                    className="w-full pl-12 pr-4 py-4 outline-none text-slate-700 bg-transparent rounded-xl focus:bg-slate-50/50 transition-all text-sm md:text-base font-medium"
                                    value={term}
                                    onChange={(e) => onChange(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') onSubmit();
                                    }}
                                />
                            </div>
                            <button
                                onClick={onSubmit}
                                className="bg-primary hover:bg-primary/90 text-white px-8 py-4 rounded-xl font-bold transition-all shadow-md shadow-primary/20 active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer text-sm md:text-base shrink-0"
                            >
                                {t.servicesPage.findButton}
                            </button>
                        </div>
                    </div>
                </motion.div>
            </Container>
        </section>
    );
};

const ServiceCard = ({
    service,
    onInspect,
    onBook,
}: {
    service: ServiceView;
    onInspect: (service: ServiceView) => void;
    onBook: (service: ServiceView) => void;
}) => {
    const { language } = useTranslation();
    const isDe = language === "DE";

    return (
        <motion.div
            variants={fadeInUp}
            whileHover={{ y: -4 }}
            onClick={() => onInspect(service)}
            className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-2xs hover:shadow-lg transition-all duration-300 group flex flex-col cursor-pointer"
        >
            <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                <img
                    src={service.image || "https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=800&auto=format&fit=crop"}
                    alt={localizeServiceTitle(service.title, language)}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                    <span className="inline-block max-w-[75%] truncate px-3 py-1 rounded-full bg-white/95 backdrop-blur-md shadow-xs text-[10px] font-bold text-slate-900 uppercase tracking-wider border border-slate-100">
                        {localizeServiceCategory(service.category, language)}
                    </span>
                </div>
            </div>

            <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                    <h3 className="text-lg font-black text-slate-900 group-hover:text-primary transition-colors line-clamp-2">
                        {localizeServiceTitle(service.title, language)}
                    </h3>

                    {(service.location || service.availability) && (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-slate-500">
                            {service.location && (
                                <span className="inline-flex items-center gap-1">
                                    <MapPin className="w-3.5 h-3.5 text-primary" />
                                    {service.location}{service.radiusKm ? ` · ${service.radiusKm} km` : ""}
                                </span>
                            )}
                            {service.availability && (
                                <span className="inline-flex items-center gap-1">
                                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                                    {service.availability}
                                </span>
                            )}
                        </div>
                    )}

                    <p className="text-xs text-slate-500 leading-relaxed line-clamp-3">
                        {service.description || (isDe
                            ? "Zuverlässige Ausführung durch geprüfte Fachkräfte in Ihrer Region."
                            : "Reliable execution by vetted local professionals in your region.")}
                    </p>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                        {typeof service.rating === "number" && service.rating > 0 ? (
                            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                                <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                                <span>{service.rating.toFixed(1)}</span>
                                {typeof service.reviewsCount === "number" && service.reviewsCount > 0 && (
                                    <span className="text-slate-400 font-medium">({service.reviewsCount})</span>
                                )}
                            </div>
                        ) : (
                            <span className="text-xs font-semibold text-slate-400">
                                {isDe ? "Noch keine Bewertungen" : "No reviews yet"}
                            </span>
                        )}
                        <div className="text-sm font-black text-primary">
                            CHF {service.priceCHF || 45} / {isDe ? "Std." : "hr"}
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onBook(service);
                        }}
                        className="w-full rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-white shadow-xs shadow-primary/20 transition-all hover:bg-primary/90 cursor-pointer"
                    >
                        {isDe ? "Dienstleistung anfragen" : "Request Service"}
                    </button>
                </div>
            </div>
        </motion.div>
    );
};

const Sidebar = ({
    categories,
    selectedCategories,
    onToggleCategory,
    locationFilter,
    onLocationChange,
    minRate,
    maxRate,
    onMinRateChange,
    onMaxRateChange,
    onClear,
}: {
    categories: CategoryOption[];
    selectedCategories: string[];
    onToggleCategory: (category: string) => void;
    locationFilter: string;
    onLocationChange: (v: string) => void;
    minRate: string;
    maxRate: string;
    onMinRateChange: (v: string) => void;
    onMaxRateChange: (v: string) => void;
    onClear: () => void;
}) => {
    const { t, language } = useTranslation();
    const isDe = language === "DE";
    const hasFilters = selectedCategories.length > 0 || Boolean(locationFilter.trim()) || Boolean(minRate) || Boolean(maxRate);

    return (
        <div className="w-full lg:w-72 flex-shrink-0">
            <div className="sticky top-28 space-y-5">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-slate-900 font-bold text-lg">
                        <SlidersHorizontal className="w-4 h-4 text-primary" />
                        <span>{t.servicesPage.filters}</span>
                    </div>
                    {hasFilters && (
                        <button
                            onClick={onClear}
                            className="text-xs font-bold text-primary hover:text-primary/80 underline underline-offset-4 cursor-pointer"
                        >
                            {t.servicesPage.clearAll}
                        </button>
                    )}
                </div>

                {/* Location & Hourly Rate */}
                <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            {isDe ? "Ortschaft / PLZ" : "Location / ZIP"}
                        </label>
                        <input
                            type="text"
                            value={locationFilter}
                            onChange={(e) => onLocationChange(e.target.value)}
                            placeholder={isDe ? "z.B. 8001 Zürich" : "e.g. Zurich"}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-slate-50 focus:bg-white focus:outline-none focus:border-primary"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">
                            {isDe ? "Stundensatz (CHF / Std.)" : "Hourly Rate (CHF / hr)"}
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                            <input
                                type="number"
                                min={0}
                                value={minRate}
                                onChange={(e) => onMinRateChange(e.target.value)}
                                placeholder={isDe ? "Von" : "Min"}
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-slate-50 focus:bg-white focus:outline-none focus:border-primary"
                            />
                            <input
                                type="number"
                                min={0}
                                value={maxRate}
                                onChange={(e) => onMaxRateChange(e.target.value)}
                                placeholder={isDe ? "Bis" : "Max"}
                                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-slate-50 focus:bg-white focus:outline-none focus:border-primary"
                            />
                        </div>
                    </div>
                </div>

                {/* Categories / Specializations */}
                <div className="p-5 bg-white rounded-2xl border border-slate-200/80 shadow-2xs">
                    <h4 className="text-slate-900 font-bold mb-4 flex items-center justify-between text-sm">
                        <span>{isDe ? "Kategorien / Fachbereiche" : "Categories / Specialties"}</span>
                        <span className="text-xs text-primary font-semibold">{categories.length}</span>
                    </h4>
                    <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                        {categories.map((cat) => {
                            const isSelected = selectedCategories.includes(cat.key);
                            return (
                                <label key={cat.key} className="flex items-center gap-3 cursor-pointer group select-none">
                                    <input
                                        type="checkbox"
                                        className="w-4 h-4 rounded border-slate-300 text-primary accent-primary cursor-pointer"
                                        checked={isSelected}
                                        onChange={() => onToggleCategory(cat.key)}
                                    />
                                    <span className={cn(
                                        "text-xs font-medium transition-colors line-clamp-1",
                                        isSelected ? "text-primary font-bold" : "text-slate-600 group-hover:text-slate-900"
                                    )}>
                                        {cat.label}
                                    </span>
                                </label>
                            );
                        })}
                    </div>
                </div>

                <div className="p-5 bg-slate-900 rounded-2xl text-white shadow-xs border border-slate-800">
                    <div className="flex items-center gap-2 mb-2">
                        <Tag className="w-4 h-4 text-[#17b9c1]" />
                        <h5 className="font-bold text-xs">
                            {isDe ? "Transparente Vermittlungsgebühr" : "Transparent Platform Fee"}
                        </h5>
                    </div>
                    <p className="text-slate-400 text-xs leading-relaxed">
                        {isDe
                            ? "Bei Annahme einer Dienstleistung gelten 15% Vermittlungsgebühr auf den Stundensatz. Bei Ablehnung entstehen keine Kosten."
                            : "15% service commission applies only when a booking is accepted. Declined requests have no fee."}
                    </p>
                </div>
            </div>
        </div>
    );
};

const categoriesFromParams = (params: URLSearchParams) =>
    params.getAll('category')
        .flatMap((value) => value.split(','))
        .map((value) => resolveCategoryKey(value))
        .filter((key): key is string => Boolean(key));

const ServicesPage = () => {
    const { t, language } = useTranslation();
    const isDe = language === "DE";
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const paramsKey = searchParams.toString();

    const [selectedCategories, setSelectedCategories] = useState<string[]>(() => categoriesFromParams(searchParams));
    const [searchTerm, setSearchTerm] = useState(() => searchParams.get('q') ?? '');
    const [locationFilter, setLocationFilter] = useState(() => searchParams.get('location') ?? '');
    const [minRate, setMinRate] = useState('');
    const [maxRate, setMaxRate] = useState('');
    const [syncedParamsKey, setSyncedParamsKey] = useState(paramsKey);

    if (paramsKey !== syncedParamsKey) {
        setSyncedParamsKey(paramsKey);
        setSelectedCategories(categoriesFromParams(searchParams));
        setSearchTerm(searchParams.get('q') ?? '');
        setLocationFilter(searchParams.get('location') ?? '');
    }

    const updateUrl = (nextTerm: string, nextCategories: string[]) => {
        const params = new URLSearchParams();
        if (nextTerm.trim()) params.set('q', nextTerm.trim());
        if (nextCategories.length > 0) params.set('category', nextCategories.join(','));
        const query = params.toString();
        router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    };

    const [detailService, setDetailService] = useState<ServiceView | null>(null);
    const [bookingService, setBookingService] = useState<ServiceView | null>(null);
    const [isBookingOpen, setIsBookingOpen] = useState(false);
    const [services, setServices] = useState<ServiceView[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);

    useEffect(() => {
        let mounted = true;
        apiRequest<ApiPage<ServiceApiItem>>('/services?page=1&limit=100')
            .then((data) => {
                if (!mounted) return;
                setServices(data.items.map((item) => ({
                    id: item._id || "",
                    title: item.title || "Untitled service",
                    category: item.category || "General",
                    categoryKey: resolveCategoryKey(item.category),
                    description: item.description,
                    serviceType: item.category || "General",
                    providers: item.providers ?? 1,
                    priceCHF: toNumber(item.price, 45),
                    price: toNumber(item.price, 45),
                    image: item.images?.[0] || item.image || "https://images.unsplash.com/photo-1581578731548-c64695cc6952?q=80&w=800&auto=format&fit=crop",
                    providerId: item.providerId,
                    providerName: item.providerName,
                    location: item.location || undefined,
                    radiusKm: typeof item.radiusKm === "number" ? item.radiusKm : undefined,
                    availability: item.availability || undefined,
                    rating: typeof item.rating === "number" ? item.rating : undefined,
                    reviewsCount: typeof item.reviewsCount === "number" ? item.reviewsCount : undefined,
                })));
            })
            .catch(() => setServices([]))
            .finally(() => mounted && setIsLoading(false));

        return () => { mounted = false; };
    }, [isDe]);

    const categoriesList = useMemo<CategoryOption[]>(() => {
        return MAIN_CATEGORIES.map((c) => ({ key: c.key, label: isDe ? c.nameDe : c.nameEn }));
    }, [isDe]);

    const handleToggleCategory = (categoryKey: string) => {
        const next = selectedCategories.includes(categoryKey)
            ? selectedCategories.filter(c => c !== categoryKey)
            : [...selectedCategories, categoryKey];
        setSelectedCategories(next);
        updateUrl(searchTerm, next);
    };

    const handleClearFilters = () => {
        setSelectedCategories([]);
        setSearchTerm('');
        setLocationFilter('');
        setMinRate('');
        setMaxRate('');
        updateUrl('', []);
    };

    const filteredServices = useMemo(() => {
        const terms = expandSearchTerms(searchTerm);
        const loc = locationFilter.trim().toLowerCase();
        const min = minRate ? Number(minRate) : null;
        const max = maxRate ? Number(maxRate) : null;

        return services.filter(service => {
            if (selectedCategories.length > 0 && (!service.categoryKey || !selectedCategories.includes(service.categoryKey))) {
                return false;
            }
            if (!matchesSearch([service.title, service.category, service.serviceType, service.description], terms)) {
                return false;
            }
            if (loc && !(service.location || "").toLowerCase().includes(loc)) {
                return false;
            }
            if (min !== null && service.priceCHF < min) return false;
            if (max !== null && service.priceCHF > max) return false;
            return true;
        });
    }, [selectedCategories, searchTerm, locationFilter, minRate, maxRate, services]);

    const totalPages = Math.ceil(filteredServices.length / SERVICES_PER_PAGE);
    const paginatedServices = filteredServices.slice(
        (currentPage - 1) * SERVICES_PER_PAGE,
        currentPage * SERVICES_PER_PAGE,
    );

    useEffect(() => {
        setCurrentPage(1);
    }, [selectedCategories, searchTerm, locationFilter, minRate, maxRate]);

    return (
        <div className="min-h-screen bg-[#fafbfc]">
            <main>
                <SearchSection
                    term={searchTerm}
                    onChange={setSearchTerm}
                    onSubmit={() => updateUrl(searchTerm, selectedCategories)}
                />

                <div className="py-14">
                    <Container>
                        <div className="flex flex-col lg:flex-row gap-10">
                            <Sidebar
                                categories={categoriesList}
                                selectedCategories={selectedCategories}
                                onToggleCategory={handleToggleCategory}
                                locationFilter={locationFilter}
                                onLocationChange={setLocationFilter}
                                minRate={minRate}
                                maxRate={maxRate}
                                onMinRateChange={setMinRate}
                                onMaxRateChange={setMaxRate}
                                onClear={handleClearFilters}
                            />

                            <div className="flex-grow">
                                {isLoading ? (
                                    <div className="text-center py-20 bg-white rounded-3xl border border-slate-200/80 p-8 shadow-2xs">
                                        <p className="text-slate-500 text-sm font-semibold">
                                            {isDe ? "Dienstleistungen werden geladen..." : "Loading services..."}
                                        </p>
                                    </div>
                                ) : filteredServices.length > 0 ? (
                                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                                        {paginatedServices.map(service => (
                                            <ServiceCard
                                                key={service.id}
                                                service={service}
                                                onInspect={(srv) => setDetailService(srv)}
                                                onBook={(srv) => {
                                                    setBookingService(srv);
                                                    setIsBookingOpen(true);
                                                }}
                                            />
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-20 bg-white rounded-3xl border border-slate-200/80 p-8 shadow-2xs">
                                        <h3 className="text-xl font-bold text-slate-800 mb-2">{t.servicesPage.noServicesFound}</h3>
                                        <p className="text-slate-500 max-w-sm mx-auto text-sm">{t.servicesPage.noServicesDesc}</p>
                                    </div>
                                )}
                                <PaginationControls page={currentPage} pages={totalPages} onPageChange={setCurrentPage} isDe={isDe} />
                            </div>
                        </div>
                    </Container>
                </div>

                {/* Help section moved from homepage per Startseite.docx */}
                <HowItWorks />
                <CTASection />
            </main>

            {/* Full Detail Modal ("komplette Ansicht") */}
            <AnimatePresence>
                {detailService && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
                        onClick={() => setDetailService(null)}
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.96, y: 12 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: 12 }}
                            onClick={(e) => e.stopPropagation()}
                            className="bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto"
                        >
                            <div className="relative h-60 bg-slate-100">
                                <img
                                    src={detailService.image}
                                    alt={localizeServiceTitle(detailService.title, language)}
                                    className="w-full h-full object-cover"
                                />
                                <button
                                    type="button"
                                    onClick={() => setDetailService(null)}
                                    className="absolute top-4 right-4 p-2 rounded-full bg-white/95 text-slate-700 hover:bg-white shadow-md cursor-pointer"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                            <div className="p-6 sm:p-8 space-y-5">
                                <div className="flex flex-wrap items-start justify-between gap-4">
                                    <div>
                                        <span className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-bold uppercase tracking-wider mb-2">
                                            {localizeServiceCategory(detailService.category, language)}
                                        </span>
                                        <h2 className="text-2xl font-black text-slate-900">
                                            {localizeServiceTitle(detailService.title, language)}
                                        </h2>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs font-bold text-slate-400">{isDe ? "Stundensatz" : "Hourly Rate"}</p>
                                        <p className="text-2xl font-black text-primary">
                                            CHF {detailService.priceCHF} / {isDe ? "Std." : "hr"}
                                        </p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs">
                                    <div className="flex items-center gap-2">
                                        <User className="w-4 h-4 text-primary shrink-0" />
                                        <div>
                                            <p className="font-bold text-slate-900">
                                                {localizeServiceTitle(detailService.providerName || "Verified Service Partner", language)}
                                            </p>
                                            {typeof detailService.rating === "number" && detailService.rating > 0 ? (
                                                <p className="text-slate-500 flex items-center gap-1">
                                                    <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                                                    {detailService.rating.toFixed(1)}
                                                    {typeof detailService.reviewsCount === "number" && detailService.reviewsCount > 0
                                                        ? ` (${detailService.reviewsCount} ${isDe ? "Bewertungen" : "reviews"})`
                                                        : ""}
                                                </p>
                                            ) : (
                                                <p className="text-slate-400">{isDe ? "Noch keine Bewertungen" : "No reviews yet"}</p>
                                            )}
                                        </div>
                                    </div>
                                    {detailService.location && (
                                        <div className="flex items-center gap-2">
                                            <MapPin className="w-4 h-4 text-primary shrink-0" />
                                            <div>
                                                <p className="font-bold text-slate-900">{detailService.location}</p>
                                                {detailService.radiusKm ? (
                                                    <p className="text-slate-500">Radius: {detailService.radiusKm} km</p>
                                                ) : null}
                                            </div>
                                        </div>
                                    )}
                                    {detailService.availability && (
                                        <div className="flex items-center gap-2">
                                            <Clock className="w-4 h-4 text-primary shrink-0" />
                                            <div>
                                                <p className="font-bold text-slate-900">{isDe ? "Verfügbarkeit" : "Availability"}</p>
                                                <p className="text-slate-500">{detailService.availability}</p>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <h3 className="text-sm font-black text-slate-900 mb-2">
                                        {isDe ? "Beschreibung der Dienstleistung" : "Service Description"}
                                    </h3>
                                    <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                                        {detailService.description || (isDe
                                            ? "Professionelle und zuverlässige Ausführung direkt vor Ort. Alle Details können nach Annahme im Chat geklärt werden."
                                            : "Professional and reliable on-site execution. All details can be coordinated in chat upon acceptance.")}
                                    </p>
                                </div>

                                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setDetailService(null)}
                                        className="px-5 py-3 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                                    >
                                        {isDe ? "Schliessen" : "Close"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const chosen = detailService;
                                            setDetailService(null);
                                            setBookingService(chosen);
                                            setIsBookingOpen(true);
                                        }}
                                        className="px-6 py-3 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-bold shadow-md shadow-primary/20 cursor-pointer"
                                    >
                                        {isDe ? "Dienstleistung anfragen" : "Request Service"}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {bookingService && (
                <BookServiceModal
                    isOpen={isBookingOpen}
                    onClose={() => setIsBookingOpen(false)}
                    service={bookingService}
                />
            )}
        </div>
    );
};

export default function ServicesRoute() {
    return (
        <Suspense fallback={null}>
            <ServicesPage />
        </Suspense>
    );
}
