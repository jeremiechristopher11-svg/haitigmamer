import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { api } from "../lib/api";
import { useLang } from "../contexts/LanguageContext";
import { ArrowRight } from "lucide-react";

export default function Games() {
  const { t, lang } = useLang();
  const [games, setGames] = useState([]);
  useEffect(() => {
    api.get("/games").then((r) => setGames(r.data.games || []));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-10 py-16">
      <span className="text-xs uppercase tracking-[0.3em] text-yellow-400 font-mono">Catalog</span>
      <h1 className="mt-3 text-4xl md:text-6xl font-black tracking-tighter">{t.games.title}</h1>
      <p className="mt-3 text-zinc-400 max-w-xl">{t.games.subtitle}</p>

      <div className="mt-12 grid md:grid-cols-2 gap-6" data-testid="games-grid">
        {games.map((g, i) => (
          <motion.div key={g.slug} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.05 * i }}
            className="bg-zinc-900/60 border border-white/5 rounded-2xl overflow-hidden hover:border-yellow-500/40 transition group">
            <div className="grid md:grid-cols-2">
              <div className="aspect-[16/10] md:aspect-auto relative overflow-hidden">
                <img src={g.image} alt={g.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                <div className="absolute inset-0 bg-gradient-to-tr from-zinc-950 via-zinc-950/50 to-transparent" />
                <span className={`absolute top-4 left-4 text-[10px] font-mono uppercase tracking-widest px-2 py-1 rounded-full ${g.accent === "yellow" ? "bg-yellow-500/20 text-yellow-300 border border-yellow-500/40" : "bg-red-500/20 text-red-300 border border-red-500/40"}`}>{g.currency}</span>
              </div>
              <div className="p-6 md:p-8">
                <h2 className="text-2xl font-bold tracking-tight">{g.name}</h2>
                <p className="mt-2 text-sm text-zinc-400">{lang === "kr" ? g.tagline_kr : g.tagline_fr}</p>
                <div className="mt-5 grid grid-cols-2 gap-2">
                  {g.packages.map((p) => (
                    <Link key={p.id} to={`/order/${g.slug}/${p.id}`} data-testid={`pkg-${p.id}`}
                      className="relative bg-zinc-950/70 border border-white/5 rounded-lg p-3 hover:border-yellow-500/50 hover:bg-yellow-500/5 transition block">
                      {p.popular && <span className="absolute -top-2 right-2 text-[9px] font-mono uppercase tracking-widest px-2 py-0.5 rounded-full bg-yellow-500 text-black font-bold">{t.games.popular}</span>}
                      <div className="text-sm font-bold">{p.label}</div>
                      <div className="text-xs font-mono text-zinc-400 mt-1">{p.price_htg} HTG · ${p.price_usd}</div>
                    </Link>
                  ))}
                </div>
                <Link to={`/order/${g.slug}`} className="mt-5 inline-flex items-center gap-1 text-yellow-400 text-sm font-semibold hover:gap-2 transition-all" data-testid={`game-buy-${g.slug}`}>
                  {t.games.cta} <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
