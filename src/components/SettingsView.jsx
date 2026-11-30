import React, { useState } from 'react';
import { 
  Key, 
  GitBranch, 
  RotateCw, 
  CheckCircle, 
  AlertTriangle, 
  Download, 
  Upload, 
  HelpCircle, 
  ExternalLink,
  ShieldCheck,
  Smartphone,
  Laptop
} from 'lucide-react';
import { 
  getSettings, 
  saveSettings, 
  getAllProjectsWithDeleted, 
  getAllEntriesWithDeleted, 
  saveProjects, 
  saveEntries 
} from '../utils/storage';
import { formatJalaliFull } from '../utils/jalali';

export default function SettingsView({ onSync, isSyncing, syncStatus }) {
  const [settings, setLocalSettings] = useState(getSettings());
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    saveSettings(settings);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  // Force update app and clear service worker caches
  const handleForceUpdate = async () => {
    try {
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        for (const reg of regs) {
          await reg.unregister();
        }
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        for (const k of keys) {
          await caches.delete(k);
        }
      }
    } catch (e) {
      console.warn('Cache clear error:', e);
    }
    // Force hard reload bypassing browser disk cache
    const baseUrl = window.location.origin + window.location.pathname;
    window.location.href = baseUrl + '?update=' + Date.now();
  };

  // Export JSON backup
  const handleExportBackup = () => {
    const data = {
      exportDate: new Date().toISOString(),
      projects: getAllProjectsWithDeleted(),
      entries: getAllEntriesWithDeleted()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zamangir-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Import JSON backup
  const handleImportBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (parsed.projects && parsed.entries) {
          saveProjects(parsed.projects);
          saveEntries(parsed.entries);
          alert('اطلاعات با موفقیت بازیابی شد. صفحه بازخوانی خواهد شد.');
          window.location.reload();
        } else {
          alert('فرمت فایل پشتیبان صحیح نیست.');
        }
      } catch (err) {
        alert('خطا در خواندن فایل: ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      
      {/* Intro card: How it works without servers */}
      <div className="bg-gradient-to-r from-emerald-950/40 via-slate-900 to-slate-900 border border-emerald-500/30 rounded-2xl p-5 shadow-xl">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-100 text-sm sm:text-base">
              همگام‌سازی ابری رایگان و امن با گیت‌هاب شخصی شما
            </h3>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              این برنامه نیاز به هیچ سرور یا اشتراک پولی ندارد. زمان‌های شما همیشه به صورت آفلاین در حافظه دستگاه (لپ‌تاپ یا گوشی) ثبت می‌شود و هر زمان آنلاین شوید، با مخزن شخصی گیت‌هاب شما همگام (Sync) خواهد شد.
            </p>
          </div>
        </div>
      </div>

      {/* Settings Form */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <h3 className="text-base font-bold text-slate-100 mb-4 flex items-center justify-between">
          <span>تنظیمات مخزن گیت‌هاب</span>
          <button
            type="button"
            onClick={() => setShowGuide(!showGuide)}
            className="flex items-center gap-1.5 text-xs text-emerald-400 hover:text-emerald-300 font-medium"
          >
            <HelpCircle className="w-4 h-4" />
            <span>راهنمای گام‌به‌گام راه‌اندازی</span>
          </button>
        </h3>

        {/* Step by step guide */}
        {showGuide && (
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 mb-5 text-xs text-slate-300 space-y-2.5 leading-relaxed">
            <p className="font-bold text-emerald-400">۳ مرحله ساده برای فعال‌سازی سینک بین لپ‌تاپ و گوشی:</p>
            <ol className="list-decimal list-inside space-y-1.5 pr-2">
              <li>
                در سایت <a href="https://github.com/new" target="_blank" rel="noreferrer" className="text-emerald-400 underline inline-flex items-center gap-0.5">GitHub.com/new <ExternalLink className="w-3 h-3" /></a> یک ریپازیتوری جدید و ترجیحاً <strong>Private</strong> بسازید (مثلاً به نام <code className="bg-slate-800 px-1 py-0.5 rounded text-emerald-300">zamangir-data</code>).
              </li>
              <li>
                به مسیر <a href="https://github.com/settings/tokens" target="_blank" rel="noreferrer" className="text-emerald-400 underline inline-flex items-center gap-0.5">GitHub Settings &gt; Developer settings &gt; Personal access tokens <ExternalLink className="w-3 h-3" /></a> بروید. روی <strong>Generate new token (classic)</strong> بزنید و تیک گزینه <strong>repo</strong> را فعال کنید و توکن را بسازید.
              </li>
              <li>
                توکن ساخته‌شده و نام مخزن (مثلاً <code className="bg-slate-800 px-1 py-0.5 rounded text-emerald-300">username/zamangir-data</code>) را در فیلدهای زیر وارد کنید و دکمه ذخیره و همگام‌سازی را بزنید!
              </li>
            </ol>
            <p className="text-slate-400 text-[11px] pt-1">
              همین اطلاعات را روی گوشی‌تان هم یک‌بار در صفحه تنظیمات وارد کنید تا هر دو دستگاه به این مخزن متصل شوند.
            </p>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-emerald-400" />
              <span>توکن دسترسی شخصی گیت‌هاب (Personal Access Token)</span>
            </label>
            <input
              type="password"
              placeholder="ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
              value={settings.githubToken}
              onChange={(e) => setLocalSettings({ ...settings, githubToken: e.target.value })}
              className="w-full bg-slate-800 text-slate-100 text-sm font-mono rounded-xl px-3.5 py-2.5 border border-slate-700 focus:outline-none focus:border-emerald-500"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              توکن با امنیت کامل فقط روی مرورگر دستگاه شما ذخیره می‌شود و مستقیماً با سرور رسمی گیت‌هاب صحبت می‌کند.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5 text-emerald-400" />
                <span>نام کاربری و نام مخزن (Repository)</span>
              </label>
              <input
                type="text"
                placeholder="your-username/zamangir-data"
                value={settings.githubRepo}
                onChange={(e) => setLocalSettings({ ...settings, githubRepo: e.target.value })}
                className="w-full bg-slate-800 text-slate-100 text-sm font-mono rounded-xl px-3.5 py-2.5 border border-slate-700 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                شاخه (Branch)
              </label>
              <input
                type="text"
                placeholder="main"
                value={settings.githubBranch || 'main'}
                onChange={(e) => setLocalSettings({ ...settings, githubBranch: e.target.value })}
                className="w-full bg-slate-800 text-slate-100 text-sm font-mono rounded-xl px-3.5 py-2.5 border border-slate-700 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Sync status info */}
          {syncStatus && (
            <div className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              syncStatus.success 
                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                : 'bg-rose-500/10 border-rose-500/20 text-rose-400'
            }`}>
              {syncStatus.success ? <CheckCircle className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
              <span>{syncStatus.message}</span>
            </div>
          )}

          {settings.lastSync && (
            <p className="text-xs text-slate-400">
              آخرین زمان همگام‌سازی موفق: {formatJalaliFull(new Date(settings.lastSync))}
            </p>
          )}

          <div className="flex items-center justify-between pt-3 border-t border-slate-800 gap-3">
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-medium text-xs sm:text-sm rounded-xl border border-slate-700 active:scale-95 transition-all"
              >
                ذخیره تنظیمات
              </button>
              {saveSuccess && (
                <span className="text-xs text-emerald-400 flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5" />
                  ذخیره شد
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={isSyncing || !settings.githubToken || !settings.githubRepo}
              onClick={() => {
                saveSettings(settings);
                onSync();
              }}
              className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-xs sm:text-sm rounded-xl shadow-lg shadow-emerald-600/20 active:scale-95 transition-all"
            >
              <RotateCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'در حال همگام‌سازی...' : 'همگام‌سازی الان'}</span>
            </button>
          </div>

        </form>
      </div>

      {/* Backup and Restore Section */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <h3 className="text-base font-bold text-slate-100 mb-2">
          پشتیبان‌گیری محلی و فایل خروجی
        </h3>
        <p className="text-xs text-slate-400 mb-4">
          برای اطمینان و در صورت نیاز می‌توانید یک کپی از تمام پروژه‌ها و زمان‌های ثبت‌شده را به عنوان فایل JSON روی سیستم خود ذخیره یا بازیابی کنید.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={handleExportBackup}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-medium rounded-xl border border-slate-700 transition-all active:scale-95"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            <span>دانلود فایل پشتیبان (JSON)</span>
          </button>

          <label className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-medium rounded-xl border border-slate-700 cursor-pointer transition-all active:scale-95">
            <Upload className="w-4 h-4 text-blue-400" />
            <span>بازیابی فایل پشتیبان</span>
            <input
              type="file"
              accept=".json"
              onChange={handleImportBackup}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={handleForceUpdate}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-medium rounded-xl border border-slate-700 transition-all active:scale-95"
            title="حذف حافظه موقت و دریافت نسخه جدید برنامه"
          >
            <RotateCw className="w-4 h-4 text-amber-400" />
            <span>بروزرسانی نسخه برنامه و پاکسازی کش</span>
          </button>
        </div>
      </div>

      {/* Mobile & Laptop PWA Install Instructions */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <h3 className="text-base font-bold text-slate-100 mb-3">
          نحوه افزودن به صفحه اصلی گوشی یا لپ‌تاپ (PWA)
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-400 leading-relaxed">
          <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800">
            <div className="flex items-center gap-2 font-bold text-slate-200 mb-2">
              <Smartphone className="w-4 h-4 text-emerald-400" />
              <span>روی موبایل (اندروید و آیفون):</span>
            </div>
            <p>
              در مرورگر گوشی (کروم یا سافاری)، دکمه منو یا اشتراک‌گذاری (Share) را بزنید و گزینه <strong>«افزودن به صفحه اصلی» (Add to Home Screen)</strong> را انتخاب کنید تا برنامه دقیقاً مانند یک اپلیکیشن مستقل در گوشی شما نصب شود.
            </p>
          </div>

          <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800">
            <div className="flex items-center gap-2 font-bold text-slate-200 mb-2">
              <Laptop className="w-4 h-4 text-emerald-400" />
              <span>روی لپ‌تاپ (ویندوز / مک):</span>
            </div>
            <p>
              در بالای مرورگر کروم یا اج، روی آیکون نصب در نوار آدرس کلیک کنید تا برنامه به صورت پنجره اختصاصی و بدون منوهای مرورگر اجرا شود.
            </p>
          </div>
        </div>
      </div>

    </div>
  );
}
