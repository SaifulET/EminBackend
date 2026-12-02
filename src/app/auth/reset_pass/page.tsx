"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Lock, ArrowLeft, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useTranslation } from "@/context/LanguageContext";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const [formData, setFormData] = useState({
    password: "",
    confirmPassword: "",
  });
  const [isSuccess, setIsSuccess] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSuccess(true);
    setTimeout(() => {
      router.push("/auth/login");
    }, 3000);
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center pt-20 pb-12 px-4 overflow-hidden">
      {/* Background Image with Overlay */}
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

      {/* Reset Password Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 bg-white rounded-2xl shadow-2xl max-w-[480px] w-full p-8 md:p-10 border border-slate-100"
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-slate-800">
              {t.auth.resetPasswordTitle}
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              {t.auth.resetPasswordSubtitle}
            </p>
          </div>
          <Image
            src="/Logo.png"
            alt="Odaboo Logo"
            width={100}
            height={30}
            className="h-7 w-auto object-contain"
          />
        </div>

        {!isSuccess ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  name="password"
                  type="password"
                  placeholder={t.auth.newPasswordPlaceholder}
                  value={formData.password}
                  onChange={handleChange}
                  className="w-full pl-10 pr-4 py-3.5 rounded-xl border border-slate-200 text-slate-900 bg-slate-50/50 placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-200"
                  required
                />
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  name="confirmPassword"
                  type="password"
                  placeholder={t.auth.confirmPasswordPlaceholder}
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  className="w-full pl-10 pr-4 py-3.5 rounded-xl border border-slate-200 text-slate-900 bg-slate-50/50 placeholder:text-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all duration-200"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 py-4 rounded-xl text-sm font-bold text-white transition-all duration-200 shadow-lg bg-purple-600 hover:bg-purple-700 shadow-purple-500/20 cursor-pointer"
            >
              {t.auth.updatePasswordButton}
            </button>
          </form>
        ) : (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-slate-800 mb-2">
              {t.auth.passwordUpdated}
            </h2>
            <p className="text-slate-500 mb-8">{t.auth.passwordUpdatedDesc}</p>
            <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: "100%" }}
                transition={{ duration: 3 }}
                className="bg-green-500 h-full"
              />
            </div>
          </div>
        )}

        {/* Footer Link */}
        <div className="text-center mt-8 pt-6 border-t border-slate-100">
          <Link
            href="/auth/login"
            className="inline-flex items-center gap-2 text-slate-500 hover:text-purple-600 transition-colors text-sm font-medium"
          >
            <ArrowLeft className="w-4 h-4" />
            {t.auth.backToLogin}
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
