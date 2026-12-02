"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  Menu,
  X,
  User,
  MessageSquare,
  FileSearch,
  Settings,
  LogOut,
  ChevronDown,
  CalendarRange,
  ClipboardList,
  Globe,
  PlusCircle,
  ShoppingBag,
  UploadCloud,
  Layers,
  Sparkles,
  Briefcase,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Container } from "@/components/Container";
import { PrimaryButton } from "@/components/PrimaryButton";
import { cn, isStoredUpload } from "@/lib/utils";
import { useTranslation } from "@/context/LanguageContext";
import { useAuthStore } from "@/store/auth-store";

const subscribeToHydration = () => () => {};
const getClientHydrationSnapshot = () => true;
const getServerHydrationSnapshot = () => false;

export const Navbar = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { language, setLanguage, t } = useTranslation();
  const isDe = language === "DE";
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isLanguageOpen, setIsLanguageOpen] = useState(false);
  const isHydrated = useSyncExternalStore(
    subscribeToHydration,
    getClientHydrationSnapshot,
    getServerHydrationSnapshot,
  );
  const { token, userName, userAvatar, logout } = useAuthStore();
  const avatarSrc = isHydrated ? userAvatar : "";
  const userInitials = userName
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => Array.from(part).find((char) => /\p{L}|\p{N}/u.test(char)) || "")
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase() || "U";
  const isLoggedIn = isHydrated && Boolean(token);

  // Universal clean public navigation links
  const navLinks = [
    { name: t.nav.home, href: "/" },
    { name: t.nav.feed, href: "/feed", isFeed: true },
    { name: t.nav.services, href: "/services" },
    { name: t.nav.marketplace, href: "/marketplace" },
    { name: t.nav.subscription, href: "/subscription" },
    { name: t.nav.about, href: "/about" },
  ];

  /** One account → customer + provider + seller surfaces. */
  const menuSections = [
    {
      label: isDe ? "Kunde" : "Customer",
      items: [
        { name: t.nav.myProfile, icon: User, href: "/myprofile_customer" },
        { name: t.nav.myBookings, icon: FileSearch, href: "/my_bookings_customer" },
      ],
    },
    {
      label: isDe ? "Dienstleister" : "Provider",
      items: [
        { name: isDe ? "Anbieterprofil" : "Provider profile", icon: Briefcase, href: "/myprofile_provider" },
        { name: t.nav.bookingRequests, icon: CalendarRange, href: "/booking-requests" },
        { name: t.nav.manageServices, icon: ClipboardList, href: "/manage_services" },
      ],
    },
    {
      label: isDe ? "Verkäufer" : "Seller",
      items: [
        { name: t.nav.sellerDashboard, icon: Layers, href: "/seller/products" },
        { name: t.nav.uploadProduct, icon: UploadCloud, href: "/seller/upload" },
        { name: t.nav.marketplace, icon: ShoppingBag, href: "/marketplace" },
      ],
    },
    {
      label: isDe ? "Allgemein" : "Account",
      items: [
        { name: t.nav.messages, icon: MessageSquare, href: "/messages" },
        { name: t.nav.subscription, icon: Sparkles, href: "/subscription" },
        { name: t.nav.settings, icon: Settings, href: "/settings_customer", hasChevron: true },
        { name: t.nav.postRequirements, icon: PlusCircle, href: "/post", isHighlight: true },
      ],
    },
  ];

  const accountBadge = isDe ? "3 Rollen" : "3 roles";

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };

    window.addEventListener("scroll", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isMobileMenuOpen]);

  const handleLogout = () => {
    logout();
    setIsProfileOpen(false);
    setIsMobileMenuOpen(false);
    router.push("/auth/login");
  };

  // Close desktop dropdowns on outside click (skip while the mobile drawer owns the profile accordion)
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (isMobileMenuOpen) return;
      if (isProfileOpen && !target.closest(".profile-dropdown-container")) {
        setIsProfileOpen(false);
      }
      if (isLanguageOpen && !target.closest(".language-dropdown-container")) {
        setIsLanguageOpen(false);
      }
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [isProfileOpen, isLanguageOpen, isMobileMenuOpen]);

  if (pathname?.startsWith("/auth")) return null;

  return (
    <>
    <nav
      suppressHydrationWarning
      className={cn(
        "fixed left-0 right-0 z-50 transition-all duration-500 ease-in-out",
        isScrolled
          ? "top-0 w-full h-[85px] py-4 shadow-xs bg-white/95 backdrop-blur-md border-b border-slate-100"
          : "top-0 w-full h-[85px] py-4 bg-transparent",
      )}
    >
      <Container>
        {/* Layout: Left (Logo) | Center (Nav Links) | Right (Auth + Language) */}
        <div className="flex items-center justify-between gap-4 h-full" suppressHydrationWarning>
          {/* ── Left side: Logo ── */}
          <div className="flex items-center shrink-0" suppressHydrationWarning>
            <Link href="/" className="flex items-center" suppressHydrationWarning>
              <Image
                src="/Logo.png"
                alt="Odaboo Logo"
                width={200}
                height={64}
                className="h-14 w-auto object-contain transition-all duration-300"
                priority
                loading="eager"
              />
            </Link>
          </div>

          {/* ── Center: Centered Navigation Links ── */}
          <div className="hidden lg:flex items-center justify-center flex-1 mx-2 xl:mx-6" suppressHydrationWarning>
            <div className="flex items-center gap-1 xl:gap-2">
              {navLinks.map((link) => {
                const isActive =
                  pathname === link.href ||
                  (link.href !== "/" && pathname?.startsWith(link.href));
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    suppressHydrationWarning
                    className={cn(
                      "px-3.5 py-1.5 xl:px-4 xl:py-2 rounded-full text-[13.5px] xl:text-[14.5px] font-bold transition-all whitespace-nowrap tracking-tight",
                      isActive
                        ? "text-primary font-black bg-primary/10"
                        : "text-slate-700 hover:text-slate-900 hover:bg-slate-100/60",
                    )}
                  >
                    {link.name}
                  </Link>
                );
              })}
            </div>
          </div>

          {/* ── Right: Auth + Language ── */}
          <div className="hidden lg:flex items-center gap-3 xl:gap-4 shrink-0">
            {/* Language Selector */}
            <div className="relative language-dropdown-container">
              <button
                onClick={() => setIsLanguageOpen(!isLanguageOpen)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-full hover:bg-slate-50 transition-colors text-slate-700 font-medium text-sm border border-transparent hover:border-slate-100 cursor-pointer"
              >
                <Globe className="w-4 h-4 text-slate-500" />
                <span>{language}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <AnimatePresence>
                {isLanguageOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.2 }}
                    className="absolute right-0 mt-2 w-32 bg-white rounded-xl shadow-[0_10px_40px_rgba(0,0,0,0.1)] border border-slate-100 py-2 z-50 overflow-hidden"
                  >
                    {(["EN", "DE"] as const).map((lang) => (
                      <button
                        key={lang}
                        onClick={() => {
                          setLanguage(lang);
                          setIsLanguageOpen(false);
                        }}
                        className={cn(
                          "w-full text-left px-4 py-2 text-sm transition-colors hover:bg-slate-50 cursor-pointer",
                          language === lang
                            ? "text-primary font-bold bg-slate-50/50"
                            : "text-slate-600",
                        )}
                      >
                        {lang === "EN" ? "English" : "Deutsch"}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {isLoggedIn ? (
              <div className="flex items-center gap-4">
                <div className="relative profile-dropdown-container">
                  <div
                    onClick={() => setIsProfileOpen(!isProfileOpen)}
                    className="w-11 h-11 rounded-full border-[1.5px] p-0.5 cursor-pointer overflow-hidden transition-all border-[#17b9c1] hover:scale-105 active:scale-95"
                  >
                    {avatarSrc ? (
                      <Image
                        src={avatarSrc}
                        unoptimized={isStoredUpload(avatarSrc)}
                        alt="Profile"
                        width={44}
                        height={44}
                        className="w-full h-full object-cover rounded-full"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center rounded-full bg-primary/10 text-xs font-black text-primary">
                        {userInitials}
                      </span>
                    )}
                  </div>

                  {/* Dropdown Menu */}
                  <AnimatePresence>
                    {isProfileOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                        className="absolute right-0 mt-4 w-72 max-h-[min(80vh,32rem)] overflow-y-auto bg-white rounded-2xl shadow-[0_10px_40px_rgba(0,0,0,0.1)] border border-slate-100 py-3 z-50"
                      >
                        <div className="mx-2 mb-2 p-2.5 bg-slate-50/90 rounded-xl border border-slate-100">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              {isDe ? "Konto" : "Account"}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-700 border border-emerald-200">
                              {accountBadge}
                            </span>
                          </div>
                          <p className="mt-1.5 text-[11px] font-medium text-slate-500 leading-snug">
                            {isDe
                              ? "Kunde, Dienstleister und Verkäufer in einem Konto."
                              : "Customer, provider, and seller in one account."}
                          </p>
                        </div>

                        <div className="space-y-2 px-2">
                          {menuSections.map((section) => (
                            <div key={section.label}>
                              <p className="px-3 pt-1 pb-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
                                {section.label}
                              </p>
                              <div className="space-y-0.5">
                                {section.items.map((item) => (
                                  <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setIsProfileOpen(false)}
                                    className={cn(
                                      "flex items-center justify-between px-3 py-2 rounded-xl transition-colors group",
                                      item.isHighlight
                                        ? "bg-[#17b9c1]/10 text-[#0e8a90] hover:bg-[#17b9c1]/20 font-bold"
                                        : "hover:bg-slate-50 text-slate-700"
                                    )}
                                  >
                                    <div className="flex items-center gap-3">
                                      <item.icon
                                        className={cn(
                                          "w-[17px] h-[17px] transition-colors",
                                          item.isHighlight
                                            ? "text-[#17b9c1]"
                                            : "text-slate-600 group-hover:text-primary"
                                        )}
                                      />
                                      <span
                                        className={cn(
                                          "text-[14px] transition-colors",
                                          item.isHighlight
                                            ? "font-bold text-[#0e8a90]"
                                            : "font-medium text-slate-700 group-hover:text-slate-900"
                                        )}
                                      >
                                        {item.name}
                                      </span>
                                    </div>
                                    {item.hasChevron && (
                                      <ChevronDown className="w-4 h-4 text-slate-400 group-hover:text-slate-600 transition-colors" />
                                    )}
                                  </Link>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="mt-2 pt-2 border-t border-slate-50 px-2">
                          <button
                            onClick={handleLogout}
                            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl hover:bg-red-50 transition-colors group"
                          >
                            <LogOut className="w-[18px] h-[18px] text-red-500 transition-colors" />
                            <span className="text-[15px] font-medium text-red-500 transition-colors">
                              {t.nav.logout}
                            </span>
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <button
                  className="text-[15px] font-extrabold transition-colors text-slate-800 hover:text-primary cursor-pointer"
                  onClick={() => router.push("/auth/login")}
                >
                  {t.nav.login}
                </button>
                <PrimaryButton
                  className="rounded-full px-8 py-2.5 text-sm font-bold transition-all bg-primary hover:bg-primary-hover text-white shadow-lg shadow-primary/20"
                  onClick={() => router.push("/auth/sign_up")}
                >
                  {t.nav.signUp}
                </PrimaryButton>
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            className="lg:hidden p-2 transition-colors text-slate-900"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </Container>

    </nav>

      {/* Portal outside <nav> — backdrop-blur on the bar otherwise clips fixed drawers to 85px */}
      {isHydrated &&
        createPortal(
          <AnimatePresence>
            {isMobileMenuOpen && (
              <>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] lg:hidden"
                />

                <motion.div
                  initial={{ x: "100%" }}
                  animate={{ x: 0 }}
                  exit={{ x: "100%" }}
                  transition={{ type: "spring", damping: 25, stiffness: 200 }}
                  className="fixed inset-y-0 right-0 w-full max-w-md z-[210] lg:hidden bg-white p-6 flex flex-col shadow-2xl overflow-y-auto overscroll-contain"
                >
                  <div className="flex justify-between items-center mb-8 shrink-0">
                    <Link href="/" onClick={() => setIsMobileMenuOpen(false)}>
                      <Image
                        src="/Logo.png"
                        alt="Odaboo Logo"
                        width={120}
                        height={35}
                        className="h-9 w-auto object-contain"
                      />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setIsMobileMenuOpen(false)}
                      aria-label="Close menu"
                      className="p-2 rounded-xl hover:bg-slate-100"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>

                  <div className="flex flex-col gap-6 mb-8">
                    {navLinks.map((link) => {
                      return (
                        <Link
                          key={link.href}
                          href={link.href}
                          className="text-2xl font-[800] text-slate-900 hover:text-primary transition-colors border-b border-slate-50 pb-4"
                          onClick={() => setIsMobileMenuOpen(false)}
                        >
                          {link.name}
                        </Link>
                      );
                    })}

                    <div className="pt-2 pb-2">
                      <p className="text-sm font-semibold text-slate-500 mb-3 px-1">
                        {t.nav.language}
                      </p>
                      <div className="flex gap-2">
                        {(["EN", "DE"] as const).map((lang) => (
                          <button
                            key={lang}
                            type="button"
                            onClick={() => setLanguage(lang)}
                            className={cn(
                              "px-4 py-2 rounded-xl text-sm font-medium transition-colors border cursor-pointer",
                              language === lang
                                ? "border-primary text-primary bg-primary/5"
                                : "border-slate-100 text-slate-600 bg-slate-50",
                            )}
                          >
                            {lang === "EN" ? "English" : "Deutsch"}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-auto space-y-4 shrink-0 bg-white">
                    {isLoggedIn ? (
                      <div className="profile-dropdown-container border-t border-slate-100 pt-6 bg-white">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setIsProfileOpen((open) => !open);
                          }}
                          className="flex items-center justify-between w-full p-4 bg-slate-50 rounded-2xl border border-slate-100 transition-all hover:bg-slate-100 cursor-pointer"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full border border-[#17b9c1] p-0.5 overflow-hidden">
                              {avatarSrc ? (
                                <Image
                                  src={avatarSrc}
                                  unoptimized={isStoredUpload(avatarSrc)}
                                  alt="Profile"
                                  width={40}
                                  height={40}
                                  className="w-full h-full object-cover rounded-full"
                                />
                              ) : (
                                <span className="flex h-full w-full items-center justify-center rounded-full bg-primary/10 text-xs font-black text-primary">
                                  {userInitials}
                                </span>
                              )}
                            </div>
                            <div className="text-left">
                              <p className="text-sm font-bold text-slate-900">
                                {userName || (isDe ? "Ihr Konto" : "Your account")}
                              </p>
                              <p className="text-[10px] text-slate-500 uppercase tracking-wider">
                                {accountBadge}
                              </p>
                            </div>
                          </div>
                          <ChevronDown
                            className={cn(
                              "w-5 h-5 text-slate-400 transition-transform duration-300",
                              isProfileOpen && "rotate-180",
                            )}
                          />
                        </button>

                        <AnimatePresence>
                          {isProfileOpen && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="overflow-hidden bg-white"
                            >
                              <div className="grid grid-cols-1 gap-1 py-2 px-1 bg-white">
                                <div className="p-3 mb-2 bg-slate-50 rounded-xl border border-slate-100">
                                  <p className="text-[11px] font-medium text-slate-500 leading-snug">
                                    {isDe
                                      ? "Kunde, Dienstleister und Verkäufer in einem Konto."
                                      : "Customer, provider, and seller in one account."}
                                  </p>
                                </div>

                                {menuSections.map((section) => (
                                  <div key={section.label} className="mb-1">
                                    <p className="px-4 pt-2 pb-1 text-[10px] font-black uppercase tracking-wider text-slate-400">
                                      {section.label}
                                    </p>
                                    {section.items.map((item) => (
                                      <Link
                                        key={item.href}
                                        href={item.href}
                                        onClick={() => setIsMobileMenuOpen(false)}
                                        className="flex items-center gap-3 py-3 px-4 rounded-xl bg-white hover:bg-slate-50 transition-colors group"
                                      >
                                        <item.icon className="w-5 h-5 text-slate-500 group-hover:text-primary" />
                                        <span className="text-sm font-semibold text-slate-700 group-hover:text-slate-900">
                                          {item.name}
                                        </span>
                                      </Link>
                                    ))}
                                  </div>
                                ))}
                                <button
                                  type="button"
                                  onClick={handleLogout}
                                  className="flex items-center gap-3 py-3 px-4 rounded-xl bg-white hover:bg-red-50 transition-colors group text-red-500"
                                >
                                  <LogOut className="w-5 h-5" />
                                  <span className="text-sm font-bold">{t.nav.logout}</span>
                                </button>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        <PrimaryButton
                          className="w-full bg-[#17b9c1] hover:bg-[#15a7ad] text-white rounded-xl h-14 font-bold mt-4 shadow-lg shadow-cyan-500/10"
                          onClick={() => {
                            setIsMobileMenuOpen(false);
                            router.push("/post");
                          }}
                        >
                          {t.nav.postRequirements}
                        </PrimaryButton>
                      </div>
                    ) : (
                      <div className="border-t border-slate-100 pt-6 flex flex-col gap-3 bg-white">
                        <PrimaryButton
                          className="w-full h-14 rounded-xl font-bold"
                          onClick={() => {
                            setIsMobileMenuOpen(false);
                            router.push("/auth/login");
                          }}
                        >
                          {t.nav.login}
                        </PrimaryButton>
                        <PrimaryButton
                          variant="outline"
                          className="w-full h-14 rounded-xl font-bold"
                          onClick={() => {
                            setIsMobileMenuOpen(false);
                            router.push("/auth/sign_up");
                          }}
                        >
                          {t.nav.signUp}
                        </PrimaryButton>
                      </div>
                    )}
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
};
