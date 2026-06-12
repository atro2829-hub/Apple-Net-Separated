"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LogOut, Eye, EyeOff, Shield, AlertTriangle, Loader2,
  Settings, BarChart3, Users, Wifi, CreditCard, Smartphone,
  Building2, Megaphone, Gift, Bell, Satellite, Globe,
  Crown, Package, Banknote, Receipt, Store, FileText,
  FileCheck, Star, Image as ImageIcon
} from "lucide-react";
import { auth, db } from "@/lib/firebase";
import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut,
  type User as FirebaseUser,
} from "firebase/auth";
import { ref, get } from "firebase/database";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppleNetLogo } from "@/components/AppleNetLogo";
import { AdminPanel } from "@/components/AdminPanel";
import { NetworkManagerPanel } from "@/components/NetworkManagerPanel";
import { ThemeToggle } from "@/components/ThemeToggle";
import { LanguageToggle } from "@/components/LanguageToggle";
import { useLanguage } from "@/context/LanguageContext";
import { initNotifications, initFCMToken } from "@/lib/notifications";

const ADMIN_VERSION = "2.1.0";

// Admin sidebar tabs
const ADMIN_TAB_IDS = [
  { id: "overview", icon: BarChart3, labelAr: "الإحصائيات", labelEn: "Statistics" },
  { id: "balances", icon: Banknote, labelAr: "الأرصدة", labelEn: "Balances" },
  { id: "users", icon: Users, labelAr: "المستخدمين", labelEn: "Users" },
  { id: "networks", icon: Wifi, labelAr: "الشبكات", labelEn: "Networks" },
  { id: "networkRequests", icon: FileCheck, labelAr: "طلبات الشبكات", labelEn: "Network Requests" },
  { id: "cards", icon: CreditCard, labelAr: "الكروت", labelEn: "Cards" },
  { id: "orders", icon: Receipt, labelAr: "الطلبات", labelEn: "Orders" },
  { id: "tiers", icon: Star, labelAr: "الفئات", labelEn: "Tiers" },
  { id: "starlink", icon: Satellite, labelAr: "Starlink", labelEn: "Starlink" },
  { id: "banks", icon: Building2, labelAr: "البنوك", labelEn: "Banks" },
  { id: "telecomProviders", icon: Globe, labelAr: "مزودي API", labelEn: "API Providers" },
  { id: "telecomNetworks", icon: Smartphone, labelAr: "شبكات الاتصالات", labelEn: "Telecom Networks" },
  { id: "telecomPackages", icon: Package, labelAr: "باقات الاتصالات", labelEn: "Telecom Packages" },
  { id: "sims", icon: Smartphone, labelAr: "شرائح", labelEn: "SIMs" },
  { id: "ads", icon: Megaphone, labelAr: "الإعلانات", labelEn: "Ads" },
  { id: "homeBanners", icon: ImageIcon, labelAr: "بانرات", labelEn: "Banners" },
  { id: "gifts", icon: Gift, labelAr: "أكواد الهدايا", labelEn: "Gift Codes" },
  { id: "commissions", icon: Banknote, labelAr: "العمولات", labelEn: "Commissions" },
  { id: "subscriptions", icon: Crown, labelAr: "الاشتراكات", labelEn: "Subscriptions" },
  { id: "notifications", icon: Bell, labelAr: "الإشعارات", labelEn: "Notifications" },
  { id: "content", icon: FileText, labelAr: "المحتوى", labelEn: "Content" },
  { id: "saleLocations", icon: Store, labelAr: "أماكن البيع", labelEn: "Sale Locations" },
  { id: "settings", icon: Settings, labelAr: "الإعدادات", labelEn: "Settings" },
];

export default function AdminApp() {
  const { t, isRTL, lang } = useLanguage();
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userRole, setUserRole] = useState<string>("");
  const [managedNetwork, setManagedNetwork] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [authChecked, setAuthChecked] = useState(false);

  // Login form
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [accessDenied, setAccessDenied] = useState(false);

  // Splash
  const [splashDone, setSplashDone] = useState(false);
  const [splashExiting, setSplashExiting] = useState(false);
  const [splashProgress, setSplashProgress] = useState(0);

  // Sidebar
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [activeSection, setActiveSection] = useState("overview");
  const [showAdminPanel, setShowAdminPanel] = useState(true);

  // Listen for auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          const roleSnap = await get(ref(db, `users/${u.uid}/role`));
          const role = roleSnap.val() || "user";

          if (role !== "admin" && role !== "network_manager") {
            setAccessDenied(true);
            setUserRole(role);
            setLoading(false);
            return;
          }

          setAccessDenied(false);
          setUserRole(role);

          if (role === "network_manager") {
            const netSnap = await get(ref(db, `users/${u.uid}/managedNetwork`));
            setManagedNetwork(netSnap.val() || "");
          }

          // Initialize FCM
          initFCMToken(u.uid).catch(() => {});
        } catch {
          setAccessDenied(true);
        }
      } else {
        setAccessDenied(false);
        setUserRole("");
        setManagedNetwork("");
      }
      setLoading(false);
      setAuthChecked(true);
    });
    return () => unsub();
  }, []);

  // Splash animation
  useEffect(() => {
    const progressInterval = setInterval(() => {
      setSplashProgress((prev) => {
        if (prev >= 100) { clearInterval(progressInterval); return 100; }
        const increment = prev < 30 ? 8 : prev < 60 ? 5 : prev < 85 ? 3 : 1;
        return Math.min(prev + increment, 100);
      });
    }, 100);

    initNotifications();

    const exitTimer = setTimeout(() => setSplashExiting(true), 1800);
    const doneTimer = setTimeout(() => setSplashDone(true), 2300);

    return () => {
      clearInterval(progressInterval);
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, []);

  const handleLogin = async () => {
    if (!email || !password) {
      setLoginError(lang === "ar" ? "يرجى إدخال البريد الإلكتروني وكلمة المرور" : "Please enter email and password");
      return;
    }
    setLoginLoading(true);
    setLoginError("");
    setAccessDenied(false);

    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const roleSnap = await get(ref(db, `users/${cred.user.uid}/role`));
      const role = roleSnap.val() || "user";

      if (role !== "admin" && role !== "network_manager") {
        await signOut(auth);
        setAccessDenied(true);
        setLoginError(lang === "ar" ? "ليس لديك صلاحية الوصول إلى لوحة الإدارة" : "You don't have admin access");
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "";
      if (message.includes("auth/invalid-credential") || message.includes("auth/wrong-password")) {
        setLoginError(lang === "ar" ? "البريد الإلكتروني أو كلمة المرور غير صحيحة" : "Invalid email or password");
      } else if (message.includes("auth/user-not-found")) {
        setLoginError(lang === "ar" ? "المستخدم غير موجود" : "User not found");
      } else {
        setLoginError(lang === "ar" ? "حدث خطأ في تسجيل الدخول" : "Login error occurred");
      }
    }
    setLoginLoading(false);
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setUserRole("");
      setManagedNetwork("");
      setAccessDenied(false);
      toast.success(lang === "ar" ? "تم تسجيل الخروج" : "Logged out");
    } catch {
      toast.error(lang === "ar" ? "خطأ في تسجيل الخروج" : "Logout error");
    }
  };

  // ===== SPLASH SCREEN =====
  if (!splashDone) {
    return (
      <motion.div
        initial={{ opacity: 1 }}
        animate={{ opacity: splashExiting ? 0 : 1 }}
        transition={{ duration: 0.5, ease: "easeInOut" }}
        className="fixed inset-0 bg-[#0f172a] flex flex-col items-center justify-center"
        dir={isRTL ? "rtl" : "ltr"}
      >
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 15 }}
          className="flex flex-col items-center"
        >
          <div className="relative w-24 h-24 rounded-3xl overflow-hidden shadow-xl mb-6 border-2 border-[#1B7A3D]/30">
            <img src="/images/IMG_20260527_220851.jpg" alt="Apple.NET Admin" className="w-full h-full object-cover" />
          </div>
          <AppleNetLogo size="lg" />
          <div className="mt-3 px-4 py-1.5 rounded-full bg-[#1B7A3D]/20 border border-[#1B7A3D]/30">
            <span className="text-xs font-bold text-[#22A24D]">
              {lang === "ar" ? "لوحة الإدارة" : "Admin Panel"}
            </span>
          </div>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-6 flex items-center gap-2"
          >
            <div className="w-5 h-5 border-2 border-[#1B7A3D]/30 border-t-[#1B7A3D] rounded-full animate-spin" />
            <span className="text-sm text-slate-400 font-bold">
              {lang === "ar" ? "جاري التحميل..." : "Loading..."}
            </span>
          </motion.div>
        </motion.div>
        <div className="absolute bottom-16 left-8 right-8 max-w-xs mx-auto">
          <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
            <motion.div
              initial={{ width: "0%" }}
              animate={{ width: `${splashProgress}%` }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              className="h-full bg-gradient-to-l from-[#1B7A3D] to-[#22A24D] rounded-full"
            />
          </div>
        </div>
        <div className="absolute bottom-8 text-center">
          <span className="text-[10px] text-slate-500 font-mono">v{ADMIN_VERSION}</span>
        </div>
      </motion.div>
    );
  }

  // ===== LOADING =====
  if (loading && !authChecked) {
    return (
      <div className="fixed inset-0 bg-white dark:bg-slate-900 flex items-center justify-center" dir={isRTL ? "rtl" : "ltr"}>
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-3 border-[#1B7A3D]/30 border-t-[#1B7A3D] rounded-full animate-spin" />
          <span className="text-sm text-gray-500 dark:text-slate-400 font-bold">
            {lang === "ar" ? "جاري التحقق..." : "Verifying..."}
          </span>
        </div>
      </div>
    );
  }

  // ===== LOGIN SCREEN =====
  if (!user || accessDenied) {
    return (
      <div className="fixed inset-0 bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#0f172a] flex items-center justify-center p-4" dir={isRTL ? "rtl" : "ltr"}>
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 25 }}
          className="w-full max-w-md"
        >
          {/* Header */}
          <div className="text-center mb-8">
            <div className="relative w-20 h-20 rounded-2xl overflow-hidden shadow-2xl mx-auto mb-4 border-2 border-[#1B7A3D]/40">
              <img src="/images/IMG_20260527_220851.jpg" alt="Apple.NET Admin" className="w-full h-full object-cover" />
            </div>
            <h1 className="text-2xl font-black text-white mb-2">Apple.NET</h1>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#1B7A3D]/20 border border-[#1B7A3D]/30">
              <Shield className="w-4 h-4 text-[#22A24D]" />
              <span className="text-sm font-bold text-[#22A24D]">
                {lang === "ar" ? "لوحة الإدارة" : "Admin Panel"}
              </span>
            </div>
          </div>

          {/* Login Card */}
          <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-white mb-1">
              {lang === "ar" ? "تسجيل الدخول" : "Sign In"}
            </h2>
            <p className="text-sm text-slate-400 mb-6">
              {lang === "ar" ? "أدخل بيانات حساب المدير" : "Enter admin credentials"}
            </p>

            {loginError && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center gap-2"
              >
                <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />
                <span className="text-sm text-red-300">{loginError}</span>
              </motion.div>
            )}

            {accessDenied && !loginError && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center gap-2"
              >
                <Shield className="w-4 h-4 text-amber-400 flex-shrink-0" />
                <span className="text-sm text-amber-300">
                  {lang === "ar" ? "ليس لديك صلاحية الوصول إلى لوحة الإدارة" : "You don't have admin access"}
                </span>
              </motion.div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-bold">
                  {lang === "ar" ? "البريد الإلكتروني" : "Email"}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                  placeholder={lang === "ar" ? "admin@applenet.app" : "admin@applenet.app"}
                  className="w-full bg-white/5 border border-white/10 text-white rounded-xl h-12 px-4 text-sm focus:border-[#1B7A3D] focus:ring-[#1B7A3D]/30 placeholder-slate-500"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5 font-bold">
                  {lang === "ar" ? "كلمة المرور" : "Password"}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                    placeholder="••••••••"
                    className="w-full bg-white/5 border border-white/10 text-white rounded-xl h-12 px-4 text-sm focus:border-[#1B7A3D] focus:ring-[#1B7A3D]/30 placeholder-slate-500"
                    dir="ltr"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button
                onClick={handleLogin}
                disabled={loginLoading}
                className="w-full bg-gradient-to-l from-[#1B7A3D] to-[#22A24D] hover:from-[#165E30] hover:to-[#134D28] text-white font-bold rounded-xl h-12 text-sm btn-green-shadow disabled:opacity-70"
              >
                {loginLoading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {lang === "ar" ? "جاري تسجيل الدخول..." : "Signing in..."}
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <Shield className="w-4 h-4" />
                    {lang === "ar" ? "دخول لوحة الإدارة" : "Access Admin Panel"}
                  </span>
                )}
              </Button>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-6 text-center">
            <p className="text-xs text-slate-500">
              {lang === "ar" ? "هذا التطبيق مخصص للمديرين فقط" : "This app is for administrators only"}
            </p>
            <p className="text-[10px] text-slate-600 mt-1">v{ADMIN_VERSION}</p>
          </div>
        </motion.div>
      </div>
    );
  }

  // ===== ADMIN DASHBOARD =====
  const isAdmin = userRole === "admin";
  const isNetworkManager = userRole === "network_manager";
  const tabLabel = (tab: typeof ADMIN_TAB_IDS[0]) =>
    lang === "ar" ? tab.labelAr : tab.labelEn;

  // Filter tabs based on role
  const visibleTabs = ADMIN_TAB_IDS.filter(tab => {
    if (isAdmin) return true;
    // Network managers can only see certain tabs
    if (isNetworkManager) {
      return ["overview", "balances", "networks", "cards", "orders", "tiers", "telecomNetworks", "telecomPackages", "saleLocations"].includes(tab.id);
    }
    return false;
  });

  return (
    <div className="fixed inset-0 bg-gray-50 dark:bg-slate-900 flex" dir={isRTL ? "rtl" : "ltr"}>
      {/* ===== SIDEBAR ===== */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            {/* Mobile overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 z-40 lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: isRTL ? -280 : 280, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: isRTL ? -280 : 280, opacity: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className="fixed lg:relative z-50 lg:z-auto w-[280px] h-full bg-white dark:bg-slate-800 border-l border-gray-100 dark:border-slate-700 flex flex-col shadow-xl lg:shadow-none"
            >
              {/* Sidebar Header */}
              <div className="p-4 border-b border-gray-100 dark:border-slate-700">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-xl overflow-hidden border-2 border-[#E8F5E9] dark:border-green-900/30">
                    <img src="/images/IMG_20260527_220851.jpg" alt="Apple.NET" className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-black text-gray-900 dark:text-white">Apple.NET</h3>
                    <div className="flex items-center gap-1">
                      <Shield className="w-3 h-3 text-[#1B7A3D]" />
                      <span className="text-[10px] font-bold text-[#1B7A3D]">
                        {lang === "ar" ? "لوحة الإدارة" : "Admin Panel"}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => setSidebarOpen(false)}
                    className="lg:hidden w-8 h-8 rounded-lg bg-gray-100 dark:bg-slate-700 flex items-center justify-center"
                  >
                    <span className="text-gray-400 text-lg">✕</span>
                  </button>
                </div>

                {/* Admin Info */}
                <div className="bg-gradient-to-bl from-[#E8F5E9] dark:from-green-900/20 to-[#F0FFF4] dark:to-green-900/10 rounded-xl p-3 border border-[#1B7A3D]/10 dark:border-green-900/20">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#1B7A3D] to-[#22A24D] flex items-center justify-center">
                      <span className="text-white font-black text-xs">
                        {(user.displayName || user.email || "A")[0].toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-gray-900 dark:text-white truncate">
                        {user.displayName || user.email?.split("@")[0]}
                      </p>
                      <p className="text-[9px] text-gray-400 truncate" dir="ltr">{user.email}</p>
                    </div>
                  </div>
                  {isAdmin && (
                    <span className="inline-block mt-1.5 bg-[#1B7A3D] text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full">
                      {lang === "ar" ? "مدير" : "Admin"}
                    </span>
                  )}
                  {isNetworkManager && (
                    <span className="inline-block mt-1.5 bg-orange-500 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full">
                      {lang === "ar" ? "مدير شبكة" : "Network Manager"}
                    </span>
                  )}
                </div>
              </div>

              {/* Navigation */}
              <nav className="flex-1 overflow-y-auto p-2 space-y-0.5 visible-scroll">
                {visibleTabs.map((tab) => {
                  const isActive = activeSection === tab.id;
                  return (
                    <motion.button
                      key={tab.id}
                      whileTap={{ scale: 0.97 }}
                      onClick={() => {
                        setActiveSection(tab.id);
                        setSidebarOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl transition-colors text-right ${
                        isActive
                          ? "bg-[#1B7A3D] text-white shadow-md"
                          : "text-gray-600 dark:text-slate-400 hover:bg-gray-50 dark:hover:bg-slate-700/50"
                      }`}
                    >
                      <tab.icon className="w-4 h-4 flex-shrink-0" />
                      <span className="text-xs font-semibold">{tabLabel(tab)}</span>
                    </motion.button>
                  );
                })}
              </nav>

              {/* Sidebar Footer */}
              <div className="p-3 border-t border-gray-100 dark:border-slate-700 space-y-2">
                <div className="flex items-center gap-2">
                  <ThemeToggle />
                  <LanguageToggle />
                </div>
                <Button
                  onClick={handleLogout}
                  variant="ghost"
                  className="w-full flex items-center gap-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 text-xs font-bold h-9"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {lang === "ar" ? "تسجيل الخروج" : "Logout"}
                </Button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* ===== MAIN CONTENT ===== */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Bar */}
        <header className="flex-shrink-0 h-14 bg-white dark:bg-slate-800 border-b border-gray-100 dark:border-slate-700 flex items-center px-4 gap-3">
          <button
            onClick={() => setSidebarOpen(true)}
            className="w-9 h-9 rounded-xl bg-gray-50 dark:bg-slate-700 flex items-center justify-center hover:bg-gray-100 dark:hover:bg-slate-600 transition-colors"
          >
            <svg className="w-5 h-5 text-gray-600 dark:text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <div className="flex-1 min-w-0">
            <h2 className="text-sm font-bold text-gray-900 dark:text-white truncate">
              {tabLabel(visibleTabs.find(t => t.id === activeSection) || visibleTabs[0])}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LanguageToggle />
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden">
          {showAdminPanel && (
            isAdmin ? (
              <AdminPanelWithActiveTab activeTab={activeSection} />
            ) : isNetworkManager && managedNetwork ? (
              <NetworkManagerPanel
                onClose={() => {}}
                managedNetwork={managedNetwork}
              />
            ) : null
          )}
        </main>
      </div>
    </div>
  );
}

// Wrapper component that passes the active tab to AdminPanel
function AdminPanelWithActiveTab({ activeTab }: { activeTab: string }) {
  // The AdminPanel manages its own tab state, but we can sync it
  // For now, just render the AdminPanel - it has its own sidebar
  return <AdminPanel onClose={() => {}} initialTab={activeTab} />;
}
