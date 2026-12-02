"use client";

import React, { useState, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send,
  Heart,
  MessageCircle,
  Share2,
  Rss,
  AlertTriangle,
  Clock,
  MapPin,
  X,
  Check,
  ShieldAlert,
} from "lucide-react";
import { Container } from "@/components/Container";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/context/LanguageContext";
import { apiRequest, ApiPage } from "@/lib/api";
import { useAuthStore } from "@/store/auth-store";
import { localizeRole, localizeServiceTitle } from "@/lib/localize";
import { MAIN_CATEGORIES } from "@/data/categoriesData";
import type { Language } from "@/data/translations";

const subscribeToHydration = () => () => {};
const getClientHydrationSnapshot = () => true;
const getServerHydrationSnapshot = () => false;

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const URL_RE = /(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:ch|de|com|net|org|io|at|eu)\b/i;
const PHONE_RE = /(?:\+?\d[\d\s\-()/.]{6,}\d)/;

const hasBlockedContact = (text: string) =>
  EMAIL_RE.test(text) || URL_RE.test(text) || PHONE_RE.test(text);

// Use code points (not UTF-16 units) so emoji in display names never produce broken glyphs.
const initials = (name: string) => {
  const letters = name
    .split(/\s+/)
    .map((part) => Array.from(part).find((char) => /\p{L}|\p{N}/u.test(char)) || "")
    .filter(Boolean)
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return letters || "U";
};

const roleLabel = (role: string | undefined, language: Language) =>
  localizeRole(role, language) || localizeServiceTitle(role || "Community Member", language);

type PostKind = "EXPERIENCE" | "QUESTION" | "NOTE" | "EMERGENCY";

type FeedComment = {
  id: string;
  authorName: string;
  authorRole: string;
  authorAvatar?: string;
  text: string;
  createdAt: string;
};

type EmergencyOffer = {
  id: string;
  providerId?: string;
  providerName: string;
  responseValue: number;
  responseUnit: "hours" | "days";
  hourlyRate?: number;
  commissionRate?: number;
  note?: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  createdAt?: string;
};

type FeedPostView = {
  id: string;
  authorId: string;
  author: { name: string; role: string; avatarUrl?: string };
  time: string;
  title: string;
  content: string;
  postType: PostKind;
  isEmergency: boolean;
  category?: string;
  location?: string;
  status: string;
  likes: number;
  comments: number;
  commentItems: FeedComment[];
  emergencyOffers: EmergencyOffer[];
  isLiked: boolean;
};

type FeedPostApiItem = {
  _id: string;
  userId?: string | { _id: string; firstName?: string; lastName?: string; avatar?: string; profession?: string } | null;
  authorName?: string;
  authorRole?: string;
  createdAt?: string;
  title?: string;
  description?: string;
  postType?: PostKind;
  isEmergency?: boolean;
  category?: string;
  location?: string;
  status?: string;
  likes?: number;
  comments?: number;
  likedBy?: string[];
  commentItems?: FeedComment[];
  emergencyOffers?: EmergencyOffer[];
};

const currentActor = () => (typeof window !== "undefined" ? localStorage.getItem("user_id") || "" : "");

const mapFeedPost = (post: FeedPostApiItem, language: Language = "EN"): FeedPostView => {
  const actor = currentActor();
  const likedBy = Array.isArray(post.likedBy) ? post.likedBy : [];
  const commentItems = Array.isArray(post.commentItems) ? post.commentItems : [];
  const emergencyOffers = Array.isArray(post.emergencyOffers) ? post.emergencyOffers : [];
  const user = post.userId && typeof post.userId === "object" ? post.userId : null;
  const authorId = user?._id ? String(user._id) : typeof post.userId === "string" ? post.userId : "";
  const userName = [user?.firstName, user?.lastName].filter(Boolean).join(" ").trim();
  const isEmergency = Boolean(post.isEmergency || post.postType === "EMERGENCY");
  return {
    id: post._id,
    authorId,
    author: {
      name: userName || post.authorName || (language === "DE" ? "Nutzer" : "User"),
      role: user?.profession || roleLabel(post.authorRole, language),
      avatarUrl: user?.avatar || undefined,
    },
    time: post.createdAt
      ? new Date(post.createdAt).toLocaleString(language === "DE" ? "de-CH" : "en-GB")
      : language === "DE"
        ? "Gerade eben"
        : "Just now",
    title: post.title || "",
    content: post.description || post.title || "",
    postType: isEmergency ? "EMERGENCY" : post.postType || "EXPERIENCE",
    isEmergency,
    category: post.category,
    location: post.location,
    status: post.status || "OPEN",
    likes: likedBy.length,
    comments: commentItems.length,
    commentItems,
    emergencyOffers,
    isLiked: likedBy.includes(actor),
  };
};

function AuthorAvatar({ name, avatarUrl, size }: { name: string; avatarUrl?: string; size: "sm" | "md" | "lg" }) {
  const dimensions = size === "lg" ? "w-12 h-12 text-lg" : size === "md" ? "w-10 h-10 text-sm" : "w-7 h-7 text-[10px]";
  if (avatarUrl) {
    return <img src={avatarUrl} alt={name} className={cn(dimensions, "rounded-full object-cover shrink-0 border border-slate-100")} />;
  }
  return (
    <div className={cn(dimensions, "rounded-full bg-gradient-to-br from-cyan-100 to-purple-100 text-slate-700 flex items-center justify-center font-bold shrink-0")}>
      {initials(name)}
    </div>
  );
}

export default function FeedPage() {
  const { language } = useTranslation();
  const isDe = language === "DE";
  const [title, setTitle] = useState("");
  const [newPost, setNewPost] = useState("");
  const [postType, setPostType] = useState<Exclude<PostKind, "EMERGENCY">>("EXPERIENCE");
  const [isEmergency, setIsEmergency] = useState(false);
  const [category, setCategory] = useState("");
  const [location, setLocation] = useState("");
  const [filterType, setFilterType] = useState<"ALL" | PostKind>("ALL");

  const [posts, setPosts] = useState<FeedPostView[]>([]);
  const [isPosting, setIsPosting] = useState(false);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [copiedPostId, setCopiedPostId] = useState<string | null>(null);
  const [feedError, setFeedError] = useState("");

  // Emergency takeover modal
  const [emergencyModalPost, setEmergencyModalPost] = useState<FeedPostView | null>(null);
  const [responseValue, setResponseValue] = useState("2");
  const [responseUnit, setResponseUnit] = useState<"hours" | "days">("hours");
  const [hourlyRate, setHourlyRate] = useState("75");
  const [offerNote, setOfferNote] = useState("");
  const [offerSubmitting, setOfferSubmitting] = useState(false);
  const [offerError, setOfferError] = useState("");

  const { token, userId, userName, userAvatar, role } = useAuthStore();
  const isHydrated = useSyncExternalStore(subscribeToHydration, getClientHydrationSnapshot, getServerHydrationSnapshot);
  const isSignedIn = isHydrated && Boolean(token);
  const myName = (isHydrated && userName) || (isDe ? "Ich" : "Me");
  const myAvatar = (isHydrated && userAvatar) || undefined;

  useEffect(() => {
    apiRequest<ApiPage<FeedPostApiItem>>("/feed-posts?page=1&limit=50")
      .then((data) => setPosts(data.items.map((item) => mapFeedPost(item, language))))
      .catch(() => setPosts([]));
  }, [language]);

  const contactErrorMessage = isDe
    ? "E-Mail-Adressen, Telefonnummern und Links sind im Feed gesperrt."
    : "Emails, phone numbers, and links are blocked in the feed.";

  const handleCreatePost = async () => {
    if (!title.trim() && !newPost.trim()) return;
    setFeedError("");
    if (!isSignedIn) {
      setFeedError(isDe ? "Bitte melden Sie sich an, um zu posten." : "Please sign in to publish a post.");
      return;
    }
    if (hasBlockedContact(`${title} ${newPost}`)) {
      setFeedError(contactErrorMessage);
      return;
    }
    setIsPosting(true);
    try {
      const saved = await apiRequest<FeedPostApiItem>("/feed-posts", {
        method: "POST",
        body: JSON.stringify({
          payload: {
            title: title.trim() || newPost.trim().slice(0, 80),
            description: newPost.trim(),
            postType: isEmergency ? "EMERGENCY" : postType,
            isEmergency,
            category: category || undefined,
            location: location.trim() || undefined,
            authorRole: role,
          },
        }),
      });
      setPosts((prev) => [mapFeedPost(saved, language), ...prev]);
      setTitle("");
      setNewPost("");
      setIsEmergency(false);
      setLocation("");
    } catch (error) {
      setFeedError(error instanceof Error ? error.message : isDe ? "Beitrag fehlgeschlagen." : "Could not publish post.");
    } finally {
      setIsPosting(false);
    }
  };

  const handleToggleLike = async (postId: string) => {
    if (!isSignedIn) {
      setFeedError(isDe ? "Bitte melden Sie sich an, um zu liken." : "Please sign in to like posts.");
      return;
    }
    try {
      const updated = await apiRequest<FeedPostApiItem>(`/feed-posts/${postId}/reactions`, { method: "POST" });
      setPosts((prev) => prev.map((p) => (p.id === postId ? mapFeedPost(updated, language) : p)));
    } catch {}
  };

  const handleAddComment = async (postId: string) => {
    const text = (commentDrafts[postId] || "").trim();
    if (!text) return;
    if (!isSignedIn) {
      setFeedError(isDe ? "Bitte melden Sie sich an, um zu kommentieren." : "Please sign in to comment.");
      return;
    }
    if (hasBlockedContact(text)) {
      setFeedError(contactErrorMessage);
      return;
    }
    try {
      const updated = await apiRequest<FeedPostApiItem>(`/feed-posts/${postId}/comments`, {
        method: "POST",
        body: JSON.stringify({ payload: { text, authorRole: role } }),
      });
      setPosts((prev) => prev.map((p) => (p.id === postId ? mapFeedPost(updated, language) : p)));
      setCommentDrafts((prev) => ({ ...prev, [postId]: "" }));
    } catch (error) {
      setFeedError(error instanceof Error ? error.message : contactErrorMessage);
    }
  };

  const handleSubmitEmergencyOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emergencyModalPost) return;
    setOfferError("");
    if (!isSignedIn) {
      setOfferError(isDe ? "Bitte melden Sie sich an." : "Please sign in first.");
      return;
    }
    if (offerNote && hasBlockedContact(offerNote)) {
      setOfferError(contactErrorMessage);
      return;
    }
    setOfferSubmitting(true);
    try {
      const updated = await apiRequest<FeedPostApiItem>(`/feed-posts/${emergencyModalPost.id}/emergency-offers`, {
        method: "POST",
        body: JSON.stringify({
          payload: {
            responseValue: Number(responseValue) || 1,
            responseUnit,
            hourlyRate: Number(hourlyRate) || 0,
            note: offerNote.trim(),
          },
        }),
      });
      setPosts((prev) => prev.map((p) => (p.id === emergencyModalPost.id ? mapFeedPost(updated, language) : p)));
      setEmergencyModalPost(null);
      setOfferNote("");
    } catch (error) {
      setOfferError(error instanceof Error ? error.message : isDe ? "Fehler beim Senden." : "Failed to submit offer.");
    } finally {
      setOfferSubmitting(false);
    }
  };

  const handleDecideOffer = async (postId: string, offerId: string, decision: "ACCEPTED" | "REJECTED") => {
    try {
      const updated = await apiRequest<FeedPostApiItem>(`/feed-posts/${postId}/emergency-offers/${offerId}`, {
        method: "PATCH",
        body: JSON.stringify({ payload: { decision } }),
      });
      setPosts((prev) => prev.map((p) => (p.id === postId ? mapFeedPost(updated, language) : p)));
    } catch {}
  };

  const postKindLabel = (kind: PostKind) => {
    if (kind === "EMERGENCY") return isDe ? "Notfall" : "Emergency";
    if (kind === "QUESTION") return isDe ? "Frage" : "Question";
    if (kind === "NOTE") return isDe ? "Anmerkung" : "Note";
    return isDe ? "Erfahrung" : "Experience";
  };

  const visiblePosts = posts.filter((p) => (filterType === "ALL" ? true : p.postType === filterType));

  return (
    <div className="min-h-screen bg-slate-50 pt-28 pb-20">
      <Container className="max-w-3xl">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/25 text-primary text-xs font-bold mb-4">
            <Rss className="w-4 h-4" />
            <span>{isDe ? "Live Community Feed" : "Live Community Feed"}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight mb-3">
            {isDe ? "Nachbarschafts-Feed" : "Neighborhood Feed"}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto">
            {isDe
              ? "Teilen Sie Ihre Erfahrungen, fragen Sie die Community oder melden Sie einen Notfall."
              : "Share your experiences, ask the community, or report an emergency."}
          </p>
        </div>

        {/* Composer */}
        <div
          className={cn(
            "bg-white rounded-3xl p-6 shadow-sm mb-8 transition-all",
            isEmergency ? "border-2 border-red-500 ring-4 ring-red-100" : "border border-slate-200/80"
          )}
        >
          <div className="flex items-start gap-3 mb-4">
            <div className="shrink-0">
              <AuthorAvatar name={myName} avatarUrl={myAvatar} size="md" />
            </div>
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
              {(["EXPERIENCE", "QUESTION", "NOTE"] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => {
                    setPostType(kind);
                    setIsEmergency(false);
                  }}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border",
                    !isEmergency && postType === kind
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  )}
                >
                  {postKindLabel(kind)}
                </button>
              ))}

              {/* Emergency toggle: same pill row, left-aligned with the tabs */}
              <button
                type="button"
                onClick={() => setIsEmergency((v) => !v)}
                className={cn(
                  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer border",
                  isEmergency
                    ? "bg-red-600 text-white border-red-600 shadow-md shadow-red-200"
                    : "bg-red-50 text-red-600 border-red-200 hover:bg-red-100"
                )}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{isDe ? "Notfall melden" : "Report Emergency"}</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={isDe ? "Titel eingeben..." : "Enter title..."}
              className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-bold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            <textarea
              rows={3}
              value={newPost}
              onChange={(e) => setNewPost(e.target.value)}
              placeholder={
                isEmergency
                  ? isDe
                    ? "Beschreiben Sie den Notfall (z.B. Rohrbruch, Stromausfall)..."
                    : "Describe the emergency (e.g., burst pipe, power outage)..."
                  : isDe
                    ? "Erfahrung, Frage oder Anmerkung teilen (keine E-Mail, Telefonnummern oder Links)..."
                    : "Share experience, question, or note (no emails, phone numbers, or links)..."
              }
              className="w-full px-4 py-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
            />

            {isEmergency && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-red-50/70 border border-red-200">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-white border border-red-200 text-xs font-bold text-slate-700"
                >
                  <option value="">{isDe ? "Fachgebiet wählen..." : "Select specialty..."}</option>
                  {MAIN_CATEGORIES.flatMap((cat) =>
                    cat.specializations.map((spec) => (
                      <option key={spec.id} value={isDe ? spec.nameDe : spec.nameEn}>
                        {isDe ? `${cat.nameDe} – ${spec.nameDe}` : `${cat.nameEn} – ${spec.nameEn}`}
                      </option>
                    ))
                  )}
                </select>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder={isDe ? "PLZ & Ort (z.B. 8001 Zürich)" : "ZIP & City (e.g., 8001 Zurich)"}
                  className="px-3 py-2.5 rounded-xl bg-white border border-red-200 text-xs font-bold text-slate-700"
                />
                <p className="sm:col-span-2 text-[11px] font-semibold text-red-700 flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  {isDe
                    ? "Fachkräfte in Ihrer Nähe werden benachrichtigt. Bei Annahme gilt 20% Notfall-Provision vom Stundensatz."
                    : "Matching nearby specialists will be notified. 20% emergency commission applies upon acceptance."}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-slate-400 font-medium">
                {isDe
                  ? "Hinweis: E-Mail-Adressen, Telefonnummern & Links werden automatisch gesperrt."
                  : "Note: Emails, phone numbers & links are automatically blocked."}
                {" "}
                <a href="/feedback" className="text-primary font-bold underline">
                  {isDe ? "Webseiten-Feedback hier senden" : "Send website feedback here"}
                </a>
              </p>
              <button
                type="button"
                disabled={isPosting}
                onClick={handleCreatePost}
                className={cn(
                  "inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold text-white transition-all cursor-pointer disabled:opacity-60",
                  isEmergency ? "bg-red-600 hover:bg-red-700" : "bg-primary hover:bg-primary/90"
                )}
              >
                <Send className="w-4 h-4" />
                <span>
                  {isPosting
                    ? isDe
                      ? "Wird gesendet..."
                      : "Posting..."
                    : isEmergency
                      ? isDe
                        ? "Notfall veröffentlichen"
                        : "Publish Emergency"
                      : isDe
                        ? "Veröffentlichen"
                        : "Publish"}
                </span>
              </button>
            </div>
            {feedError && <p className="text-xs font-bold text-red-600">{feedError}</p>}
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          {(["ALL", "EMERGENCY", "EXPERIENCE", "QUESTION", "NOTE"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilterType(tab)}
              className={cn(
                "px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border",
                filterType === tab
                  ? tab === "EMERGENCY"
                    ? "bg-red-600 text-white border-red-600"
                    : "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
              )}
            >
              {tab === "ALL" ? (isDe ? "Alle Beiträge" : "All Posts") : postKindLabel(tab)}
            </button>
          ))}
        </div>

        {/* Feed List */}
        <div className="space-y-6">
          {visiblePosts.map((post) => {
            const isAuthor = Boolean(userId && post.authorId && userId === post.authorId);
            return (
              <div
                key={post.id}
                className={cn(
                  "rounded-3xl p-6 shadow-xs transition-all",
                  post.isEmergency
                    ? "bg-white border-2 border-red-500 shadow-red-100/60"
                    : "bg-white border border-slate-200/80"
                )}
              >
                {/* Card Header */}
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <AuthorAvatar name={post.author.name} avatarUrl={post.author.avatarUrl} size="md" />
                    <div>
                      <p className="text-sm font-black text-slate-900">{post.author.name}</p>
                      <p className="text-xs text-slate-400 font-medium">
                        {post.author.role} · {post.time}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider shrink-0",
                      post.isEmergency
                        ? "bg-red-100 text-red-700 border border-red-200"
                        : "bg-slate-100 text-slate-600"
                    )}
                  >
                    {postKindLabel(post.postType)}
                  </span>
                </div>

                {/* Title & Content */}
                {post.title && (
                  <h3 className="text-lg font-black text-slate-900 mb-2">{post.title}</h3>
                )}
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line mb-4">
                  {post.content}
                </p>

                {/* Metadata badges */}
                {(post.category || post.location) && (
                  <div className="flex flex-wrap items-center gap-2 mb-4">
                    {post.category && (
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold">
                        {post.category}
                      </span>
                    )}
                    {post.location && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-xs font-semibold">
                        <MapPin className="w-3.5 h-3.5" />
                        {post.location}
                      </span>
                    )}
                  </div>
                )}

                {/* Emergency Takeover CTA + Offers */}
                {post.isEmergency && (
                  <div className="mb-4 p-4 rounded-2xl bg-red-50/70 border border-red-200 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs font-bold text-red-800 flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-red-600" />
                        <span>
                          {post.status === "IN_PROGRESS"
                            ? isDe
                              ? "Notfall wurde einer Fachkraft anvertraut"
                              : "Emergency assigned to a specialist"
                            : isDe
                              ? "Dringender Notfall — Fachkräfte können direkt reagieren"
                              : "Urgent emergency — specialists can respond directly"}
                        </span>
                      </div>
                      {post.status !== "IN_PROGRESS" && (
                        <button
                          type="button"
                          onClick={() => setEmergencyModalPost(post)}
                          className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black transition-colors cursor-pointer"
                        >
                          {isDe ? "Notfall übernehmen" : "Take Emergency"}
                        </button>
                      )}
                    </div>

                    {post.emergencyOffers.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-red-200/70">
                        <p className="text-[11px] font-black uppercase tracking-wider text-red-700">
                          {isDe ? "Eingegangene Notfall-Angebote" : "Incoming Emergency Offers"}
                        </p>
                        {post.emergencyOffers.map((offer) => (
                          <div
                            key={offer.id}
                            className="bg-white rounded-xl p-3 border border-red-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                          >
                            <div className="text-xs">
                              <p className="font-black text-slate-900">{offer.providerName}</p>
                              <p className="text-slate-600 font-medium inline-flex items-center gap-2 mt-0.5">
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3.5 h-3.5 text-red-500" />
                                  {isDe ? "Vor Ort in" : "On-site in"} {offer.responseValue}{" "}
                                  {offer.responseUnit === "days"
                                    ? isDe
                                      ? "Tagen"
                                      : "days"
                                    : isDe
                                      ? "Stunden"
                                      : "hours"}
                                </span>
                                {offer.hourlyRate ? (
                                  <span className="font-bold text-slate-900">
                                    · CHF {offer.hourlyRate}/{isDe ? "Std." : "hr"}
                                  </span>
                                ) : null}
                              </p>
                              {offer.note && <p className="text-slate-500 mt-1">{offer.note}</p>}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {offer.status === "PENDING" && isAuthor ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleDecideOffer(post.id, offer.id, "ACCEPTED")}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    {isDe ? "Anvertrauen" : "Accept"}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDecideOffer(post.id, offer.id, "REJECTED")}
                                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                                  >
                                    {isDe ? "Ablehnen" : "Decline"}
                                  </button>
                                </>
                              ) : (
                                <span
                                  className={cn(
                                    "px-2.5 py-1 rounded-full text-[10px] font-black uppercase",
                                    offer.status === "ACCEPTED"
                                      ? "bg-emerald-100 text-emerald-700"
                                      : offer.status === "REJECTED"
                                        ? "bg-slate-100 text-slate-500"
                                        : "bg-amber-100 text-amber-700"
                                  )}
                                >
                                  {offer.status === "ACCEPTED"
                                    ? isDe
                                      ? "Angenommen (20% Prov.)"
                                      : "Accepted (20% fee)"
                                    : offer.status === "REJECTED"
                                      ? isDe
                                        ? "Abgelehnt"
                                        : "Declined"
                                      : isDe
                                        ? "Ausstehend"
                                        : "Pending"}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center gap-6 pt-3 border-t border-slate-100 text-xs font-bold text-slate-500">
                  <button
                    type="button"
                    onClick={() => handleToggleLike(post.id)}
                    className={cn("inline-flex items-center gap-1.5 cursor-pointer hover:text-red-500", post.isLiked && "text-red-500")}
                  >
                    <Heart className={cn("w-4 h-4", post.isLiked && "fill-current")} />
                    <span>{post.likes}</span>
                  </button>
                  <span className="inline-flex items-center gap-1.5">
                    <MessageCircle className="w-4 h-4" />
                    <span>{post.comments}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(window.location.href).catch(() => {});
                      setCopiedPostId(post.id);
                      setTimeout(() => setCopiedPostId(null), 1800);
                    }}
                    className="inline-flex items-center gap-1.5 cursor-pointer hover:text-primary ml-auto"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>{copiedPostId === post.id ? (isDe ? "Kopiert" : "Copied") : (isDe ? "Teilen" : "Share")}</span>
                  </button>
                </div>

                {/* Comments */}
                <div className="mt-4 pt-3 border-t border-slate-100 space-y-2.5">
                  {post.commentItems.map((c) => (
                    <div key={c.id} className="bg-slate-50 rounded-xl px-3.5 py-2.5 text-xs">
                      <span className="font-bold text-slate-900">{c.authorName}: </span>
                      <span className="text-slate-700">{c.text}</span>
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={commentDrafts[post.id] || ""}
                      onChange={(e) => setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleAddComment(post.id);
                      }}
                      placeholder={isDe ? "Kommentar schreiben..." : "Write a comment..."}
                      className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs focus:bg-white focus:outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddComment(post.id)}
                      className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                    >
                      {isDe ? "Senden" : "Send"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Container>

      {/* Emergency Takeover Modal ("Notfall übernehmen") */}
      <AnimatePresence>
        {emergencyModalPost && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setEmergencyModalPost(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border-2 border-red-500"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-black text-red-700 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5" />
                  <span>{isDe ? "Notfall übernehmen" : "Take Emergency"}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setEmergencyModalPost(null)}
                  className="p-2 rounded-xl hover:bg-slate-100 text-slate-400 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-xs text-slate-600 mb-4 font-medium">
                {isDe
                  ? "Geben Sie an, in wie vielen Stunden oder Tagen Sie vor Ort sein können. Der Auftraggeber entscheidet anschliessend über die Vergabe."
                  : "Specify in how many hours or days you can be on-site. The requester will then decide whether to assign the emergency to you."}
              </p>
              <form onSubmit={handleSubmitEmergencyOffer} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {isDe ? "Reaktionszeit (vor Ort in)" : "Response time (on-site in)"}
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={1}
                      max={30}
                      required
                      value={responseValue}
                      onChange={(e) => setResponseValue(e.target.value)}
                      className="w-24 px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-bold"
                    />
                    <select
                      value={responseUnit}
                      onChange={(e) => setResponseUnit(e.target.value as "hours" | "days")}
                      className="flex-1 px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-bold"
                    >
                      <option value="hours">{isDe ? "Stunden" : "Hours"}</option>
                      <option value="days">{isDe ? "Tagen" : "Days"}</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {isDe ? "Stundensatz (CHF / Std.)" : "Hourly rate (CHF / hr)"}
                  </label>
                  <input
                    type="number"
                    min={10}
                    required
                    value={hourlyRate}
                    onChange={(e) => setHourlyRate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    {isDe
                      ? "Bei Annahme wird 20% Notfall-Provision auf Basis des Stundensatzes fällig."
                      : "Upon acceptance, a 20% emergency commission applies based on your hourly rate."}
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    {isDe ? "Kurze Nachricht (optional)" : "Short note (optional)"}
                  </label>
                  <textarea
                    rows={2}
                    value={offerNote}
                    onChange={(e) => setOfferNote(e.target.value)}
                    placeholder={isDe ? "z.B. Werkzeug & Ersatzteile dabei..." : "e.g., Tools & spare parts ready..."}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm resize-none"
                  />
                </div>
                {offerError && <p className="text-xs font-bold text-red-600">{offerError}</p>}
                <button
                  type="submit"
                  disabled={offerSubmitting}
                  className="w-full py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold cursor-pointer disabled:opacity-60"
                >
                  {offerSubmitting
                    ? isDe
                      ? "Wird gesendet..."
                      : "Submitting..."
                    : isDe
                      ? "Angebot senden"
                      : "Send Offer"}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
