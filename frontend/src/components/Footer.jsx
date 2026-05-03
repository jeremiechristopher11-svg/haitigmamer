import React from "react";
import { useLang } from "../contexts/LanguageContext";
import { Heart } from "lucide-react";

export default function Footer() {
  const { t } = useLang();
  return (
    <footer className="border-t border-white/10 mt-24">
      <div className="max-w-7xl mx-auto px-6 md:px-10 py-12 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-sm text-zinc-400">
          <Heart size={14} className="text-red-500" /> {t.footer.made}
        </div>
        <div className="text-xs uppercase tracking-widest text-zinc-500 font-mono">
          © {new Date().getFullYear()} HaitiGamer · {t.footer.rights}
        </div>
      </div>
    </footer>
  );
}
