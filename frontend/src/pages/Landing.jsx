import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { api } from "../lib/api";
import { useLang } from "../contexts/LanguageContext";
import { Button } from "../components/ui/button";
import GamesMarquee from "../components/GamesMarquee";
import { ArrowRight, Zap, ShieldCheck, Headset, Smartphone, CheckCircle2 } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../components/ui/accordion";

const HERO_BG = "https://images.unsplash.com/photo-1762264644285-aedb3344804e?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NTYxODd8MHwxfHNlYXJjaHwyfHxhYnN0cmFjdCUyMG5lb24lMjBkYXJrJTIwZ2FtaW5nJTIwYmFja2dyb3VuZHxlbnwwfHx8fDE3Nzc4NDY2ODR8MA&ixlib=rb-4.1.0&q=85";

export default function Landing() {
  const { t, lang } = useLang();
  const [games, setGames] = useState([]);

  useEffect(() => {
    api.get("/games").then((r) => setGames(r.data.games || [])).catch(() => {});
  }, []);

  const fadeUp = { hidden: { opacity: 0, y: 24 }, show: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: 0.08 * i, duration: 0.6, ease: [0.21, 0.47, 0.32, 0.98] } }) };

  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10">
          <img src={HERO_BG} alt="" className="w-full h-full object-cover opacity-40" />
          <div className="absolute inset-0 bg-gradient-to-br from-zinc-950 via-zinc-950/90 to-zinc-950/60" />
        </div>
        <div className="max-w-7xl mx-auto px-6 md:px-10 pt-20 pb-28 md:pt-28 md:pb-36">
          <motion.div initial="hidden" animate="show" variants={fadeUp} className="max-w-3xl">
            <span className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.25em] text-yellow-400 border border-yellow-500/30 bg-yellow-500/5 rounded-full px-4 py-1.5">
              <Zap size={12} /> {t.hero.eyebrow}
            </span>
          </motion.div>
          <motion.h1 custom={1} initial="hidden" animate="show" variants={fadeUp} className="mt-6 text-4xl sm:text-5xl lg:text-7xl font-black tracking-tighter text-balance leading-[0.95]">
            {t.hero.title1}{" "}
            <span className="text-yellow-400">{t.hero.title2}</span>{" "}
            {t.hero.title3}
          </motion.h1>
          <motion.p custom={2} initial="hidden" animate="show" variants={fadeUp} className="mt-6 max-w-2xl text-lg text-zinc-300 leading-relaxed">
            {t.hero.subtitle}
          </motion.p>
          <motion.div custom={3} initial="hidden" animate="show" variants={fadeUp} className="mt-8 flex flex-wrap gap-3">
            <Link to="/games">
              <Button data-testid="hero-cta-primary" className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold uppercase tracking-wide rounded-full px-8 py-6 text-sm shadow-[0_0_30px_rgba(234,179,8,0.35)] hover:-translate-y-0.5 transition-all">
                {t.hero.ctaPrimary} <ArrowRight size={16} className="ml-2" />
              </Button>
            </Link>
            <a href="#how">
              <Button data-testid="hero-cta-secondary" variant="outline" className="rounded-full px-8 py-6 text-sm uppercase tracking-wide border-white/20 hover:border-white/40 hover:bg-white/5 text-white">
                {t.hero.ctaSecondary}
              </Button>
            </a>
          </motion.div>

          <motion.div custom={4} initial="hidden" animate="show" variants={fadeUp} className="mt-14 grid grid-cols-3 gap-6 max-w-xl">
            {[[t.hero.stat1v, t.hero.stat1], [t.hero.stat2v, t.hero.stat2], [t.hero.stat3v, t.hero.stat3]].map(([v, l]) => (
              <div key={l} className="border-l border-yellow-500/40 pl-4">
                <div className="text-3xl md:text-4xl font-black font-mono text-white">{v}</div>
                <div className="text-xs uppercase tracking-widest text-zinc-400 mt-1">{l}</div>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      <GamesMarquee />

      {/* HOW IT WORKS */}
      <section id="how" className="py-24 md:py-32">
        <div className="max-w-7xl mx-auto px-6 md:px-10">
          <div className="max-w-2xl">
            <span className="text-xs uppercase tracking-[0.3em] text-yellow-400 font-mono">01 · Process</span>
            <h2 className="mt-3 text-3xl md:text-5xl font-black tracking-tighter">{t.how.title}</h2>
            <p className="mt-4 text-zinc-400 text-lg">{t.how.subtitle}</p>
          </div>
          <div className="mt-16 grid md:grid-cols-3 gap-6">
            {[
              { n: "01", icon: <Smartphone size={22} />, t: t.how.s1t, d: t.how.s1d, c: "yellow" },
              { n: "02", icon: <Zap size={22} />, t: t.how.s2t, d: t.how.s2d, c: "red" },
              { n: "03", icon: <CheckCircle2 size={22} />, t: t.how.s3t, d: t.how.s3d, c: "yellow" },
            ].map((s, i) => (
              <motion.div key={s.n} custom={i} initial="hidden" whileInView="show" viewport={{ once: true }} variants={fadeUp}
                className="relative bg-zinc-900/60 border border-white/5 rounded-2xl p-8 hover:border-yellow-500/40 transition group overflow-hidden">
                <div className="absolute -top-10 -right-10 text-[180px] font-black text-white/[0.02] font-mono">{s.n}</div>
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-6 ${s.c === "yellow" ? "bg-yellow-500/10 text-yellow-400" : "bg-red-500/10 text-red-400"}`}>
                  {s.icon}
                </div>
                <div className="text-xs font-mono uppercase tracking-widest text-zinc-500">Étape {s.n}</div>
                <h3 className="mt-2 text-xl font-bold tracking-tight">{s.t}</h3>
                <p className="mt-3 text-zinc-400 leading-relaxed">{s.d}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* GAMES */}
      <section className="py-24 md:py-32 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-6 md:px-10">
          <div className="flex items-end justify-between flex-wrap gap-4 mb-12">
            <div>
              <span className="text-xs uppercase tracking-[0.3em] text-yellow-400 font-mono">02 · Catalog</span>
              <h2 className="mt-3 text-3xl md:text-5xl font-black tracking-tighter">{t.games.title}</h2>
              <p className="mt-3 text-zinc-400">{t.games.subtitle}</p>
            </div>
            <Link to="/games"><Button variant="outline" data-testid="games-see-all" className="rounded-full border-white/20 hover:border-yellow-500/50 hover:text-yellow-400">Voir tout <ArrowRight size={14} className="ml-1" /></Button></Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {games.slice(0, 6).map((g, i) => (
              <motion.div key={g.slug} custom={i} initial="hidden" whileInView="show" viewport={{ once: true }} variants={fadeUp}>
                <Link to={`/order/${g.slug}`} data-testid={`game-card-${g.slug}`} className="group block bg-zinc-900/60 border border-white/5 rounded-2xl overflow-hidden hover:border-yellow-500/50 transition-all hover:-translate-y-1 hover:shadow-[0_20px_60px_-10px_rgba(234,179,8,0.2)]">
                  <div className="aspect-[16/10] overflow-hidden relative">
                    <img src={g.image} alt={g.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
                    <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent" />
                    <span className={`absolute top-4 left-4 text-[10px] font-mono uppercase tracking-widest px-2 py-1 rounded-full ${g.accent === "yellow" ? "bg-yellow-500/20 text-yellow-300 border border-yellow-500/40" : "bg-red-500/20 text-red-300 border border-red-500/40"}`}>
                      {g.currency}
                    </span>
                  </div>
                  <div className="p-6">
                    <h3 className="text-xl font-bold tracking-tight">{g.name}</h3>
                    <p className="mt-1 text-sm text-zinc-400 line-clamp-2">{lang === "kr" ? g.tagline_kr : g.tagline_fr}</p>
                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-xs font-mono text-zinc-500">from {g.packages[0].price_htg} HTG</span>
                      <span className="text-yellow-400 text-sm font-semibold inline-flex items-center gap-1">{t.games.cta} <ArrowRight size={14} /></span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* TRUST */}
      <section className="py-24 md:py-32 border-t border-white/5 bg-zinc-950">
        <div className="max-w-7xl mx-auto px-6 md:px-10">
          <div className="max-w-2xl mb-14">
            <span className="text-xs uppercase tracking-[0.3em] text-yellow-400 font-mono">03 · Trust</span>
            <h2 className="mt-3 text-3xl md:text-5xl font-black tracking-tighter">{t.trust.title}</h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { i: <Smartphone size={22} />, t: t.trust.i1t, d: t.trust.i1d, c: "yellow" },
              { i: <Zap size={22} />, t: t.trust.i2t, d: t.trust.i2d, c: "red" },
              { i: <ShieldCheck size={22} />, t: t.trust.i3t, d: t.trust.i3d, c: "yellow" },
              { i: <Headset size={22} />, t: t.trust.i4t, d: t.trust.i4d, c: "red" },
            ].map((x) => (
              <div key={x.t} className="bg-zinc-900/60 border border-white/5 rounded-2xl p-6 hover:border-white/20 transition">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${x.c === "yellow" ? "bg-yellow-500/10 text-yellow-400" : "bg-red-500/10 text-red-400"}`}>
                  {x.i}
                </div>
                <h3 className="mt-5 text-lg font-bold">{x.t}</h3>
                <p className="mt-2 text-sm text-zinc-400 leading-relaxed">{x.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-24 md:py-32 border-t border-white/5">
        <div className="max-w-3xl mx-auto px-6 md:px-10">
          <h2 className="text-3xl md:text-5xl font-black tracking-tighter mb-10">{t.faq.title}</h2>
          <Accordion type="single" collapsible className="space-y-3">
            {[["q1", "a1"], ["q2", "a2"], ["q3", "a3"], ["q4", "a4"]].map(([q, a], i) => (
              <AccordionItem key={q} value={q} className="border border-white/10 rounded-xl px-5 bg-zinc-900/50 data-[state=open]:border-yellow-500/40">
                <AccordionTrigger data-testid={`faq-${i}`} className="text-left font-bold tracking-tight hover:no-underline">{t.faq[q]}</AccordionTrigger>
                <AccordionContent className="text-zinc-400">{t.faq[a]}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="max-w-5xl mx-auto px-6 md:px-10">
          <div className="relative overflow-hidden rounded-3xl border border-yellow-500/40 bg-gradient-to-br from-yellow-500/10 via-zinc-900 to-red-500/10 p-10 md:p-16 text-center">
            <h3 className="text-3xl md:text-5xl font-black tracking-tighter">Ready to play?</h3>
            <p className="mt-4 text-zinc-300 max-w-xl mx-auto">{t.hero.subtitle}</p>
            <div className="mt-8 flex gap-3 justify-center flex-wrap">
              <Link to="/games"><Button data-testid="cta-shop" className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold uppercase tracking-wide rounded-full px-8 py-6">{t.hero.ctaPrimary}</Button></Link>
              <Link to="/register"><Button data-testid="cta-signup" variant="outline" className="rounded-full px-8 py-6 uppercase tracking-wide border-white/20 hover:border-white/40 hover:bg-white/5 text-white">{t.nav.register}</Button></Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
