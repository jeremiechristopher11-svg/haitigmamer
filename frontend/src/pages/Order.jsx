import React, { useEffect, useState, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { api, formatApiError } from "../lib/api";
import { useLang } from "../contexts/LanguageContext";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Textarea } from "../components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { RadioGroup, RadioGroupItem } from "../components/ui/radio-group";
import { Loader2, Check, Copy, Smartphone } from "lucide-react";

export default function Order() {
  const { slug, pkgId } = useParams();
  const { t, lang } = useLang();
  const nav = useNavigate();
  const [data, setData] = useState(null);
  const [merchant, setMerchant] = useState({ moncash: "", natcash: "" });
  const [selectedPkg, setSelectedPkg] = useState(pkgId || null);
  const [account, setAccount] = useState({});
  const [payment, setPayment] = useState("moncash");
  const [payerPhone, setPayerPhone] = useState("");
  const [txId, setTxId] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get(`/games/${slug}`).then((r) => setData(r.data));
    api.get("/games").then((r) => setMerchant(r.data.merchant));
  }, [slug]);

  const pkg = useMemo(() => data?.packages?.find((p) => p.id === selectedPkg) || null, [data, selectedPkg]);
  const merchantNumber = payment === "moncash" ? merchant.moncash : merchant.natcash;

  if (!data) {
    return <div className="min-h-[50vh] flex items-center justify-center"><Loader2 className="animate-spin text-yellow-500" /></div>;
  }

  const submit = async (e) => {
    e.preventDefault();
    if (!pkg) { toast.error(t.order.selectPackage); return; }
    // Validate required account fields
    for (const f of data.account_fields) {
      if (f.required && !account[f.key]) { toast.error(`${lang === "kr" ? f.label_kr : f.label_fr} required`); return; }
    }
    if (!payerPhone || !txId) { toast.error("Transaction info required"); return; }
    try {
      setSubmitting(true);
      await api.post("/orders", {
        game_slug: slug, package_id: pkg.id, game_account: account,
        payment_method: payment, payer_phone: payerPhone, transaction_id: txId, notes,
      });
      toast.success(t.order.success);
      nav("/dashboard");
    } catch (err) {
      toast.error(formatApiError(err));
    } finally { setSubmitting(false); }
  };

  return (
    <div className="max-w-6xl mx-auto px-6 md:px-10 py-12">
      <div className="mb-8">
        <span className="text-xs uppercase tracking-[0.3em] text-yellow-400 font-mono">Order</span>
        <h1 className="mt-2 text-3xl md:text-5xl font-black tracking-tighter">{t.order.title}</h1>
        <p className="mt-2 text-zinc-400">{data.name} · {lang === "kr" ? data.tagline_kr : data.tagline_fr}</p>
      </div>

      <form onSubmit={submit} className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Package */}
          <section className="bg-zinc-900/60 border border-white/5 rounded-2xl p-6 md:p-8">
            <h2 className="text-lg font-bold tracking-tight mb-1">{t.order.selectPackage}</h2>
            <p className="text-xs text-zinc-500 mb-5 font-mono uppercase tracking-widest">{data.currency}</p>
            <div className="grid sm:grid-cols-2 gap-3" data-testid="pkg-list">
              {data.packages.map((p) => {
                const active = selectedPkg === p.id;
                return (
                  <button type="button" key={p.id} onClick={() => setSelectedPkg(p.id)} data-testid={`pkg-opt-${p.id}`}
                    className={`relative text-left rounded-xl p-4 border transition-all ${active ? "border-yellow-500 bg-yellow-500/10 shadow-[0_0_30px_rgba(234,179,8,0.15)]" : "border-white/10 bg-zinc-950/50 hover:border-white/30"}`}>
                    {p.popular && <span className="absolute -top-2 right-3 text-[9px] font-mono uppercase tracking-widest px-2 py-0.5 rounded-full bg-yellow-500 text-black font-bold">{t.games.popular}</span>}
                    <div className="flex items-center justify-between">
                      <div className="font-bold">{p.label}</div>
                      {active && <Check size={16} className="text-yellow-400" />}
                    </div>
                    <div className="text-xs font-mono text-zinc-400 mt-1">{p.price_htg} HTG · ${p.price_usd}</div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Account info */}
          <section className="bg-zinc-900/60 border border-white/5 rounded-2xl p-6 md:p-8">
            <h2 className="text-lg font-bold tracking-tight mb-5">{t.order.accountInfo}</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {data.account_fields.map((f) => (
                <div key={f.key}>
                  <Label className="text-xs uppercase tracking-widest text-zinc-400 mb-2 block">{lang === "kr" ? f.label_kr : f.label_fr}{f.required && <span className="text-red-500"> *</span>}</Label>
                  {f.type === "select" ? (
                    <Select value={account[f.key] || ""} onValueChange={(v) => setAccount({ ...account, [f.key]: v })}>
                      <SelectTrigger data-testid={`account-${f.key}`} className="bg-zinc-950/70 border-white/10 text-white"><SelectValue placeholder="—" /></SelectTrigger>
                      <SelectContent className="bg-zinc-900 border-white/10 text-white">
                        {f.options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input data-testid={`account-${f.key}`} value={account[f.key] || ""} onChange={(e) => setAccount({ ...account, [f.key]: e.target.value })} className="bg-zinc-950/70 border-white/10 text-white" />
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Payment */}
          <section className="bg-zinc-900/60 border border-white/5 rounded-2xl p-6 md:p-8">
            <h2 className="text-lg font-bold tracking-tight mb-1">{t.order.payment}</h2>
            <p className="text-xs text-zinc-500 mb-5 font-mono uppercase tracking-widest">{t.order.instructions}</p>

            <RadioGroup value={payment} onValueChange={setPayment} className="grid grid-cols-2 gap-3 mb-6">
              {["moncash", "natcash"].map((m) => (
                <label key={m} htmlFor={m} data-testid={`pay-${m}`} className={`cursor-pointer rounded-xl p-4 border flex items-center gap-3 transition ${payment === m ? (m === "moncash" ? "border-yellow-500 bg-yellow-500/10" : "border-red-500 bg-red-500/10") : "border-white/10 bg-zinc-950/50 hover:border-white/30"}`}>
                  <RadioGroupItem value={m} id={m} className="border-white/30" />
                  <div>
                    <div className="font-bold uppercase tracking-wide">{t.order[m]}</div>
                    <div className="text-xs text-zinc-400 font-mono">HTG</div>
                  </div>
                </label>
              ))}
            </RadioGroup>

            <div className="rounded-xl border border-white/10 bg-zinc-950/70 p-5 mb-5">
              <div className="text-xs uppercase tracking-widest text-zinc-400 font-mono mb-2 flex items-center gap-2"><Smartphone size={12} /> {t.order.merchantNumber}</div>
              <div className="flex items-center justify-between">
                <div className="text-2xl font-bold font-mono">{merchantNumber || "—"}</div>
                <button type="button" onClick={() => { navigator.clipboard.writeText(merchantNumber || ""); toast.success("Copié"); }} data-testid="copy-merchant" className="text-xs uppercase tracking-widest text-yellow-400 hover:text-yellow-300 inline-flex items-center gap-1"><Copy size={12} /> Copy</button>
              </div>
              {pkg && <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between">
                <span className="text-xs uppercase tracking-widest text-zinc-400 font-mono">{t.order.amountToPay}</span>
                <span className="text-xl font-bold font-mono text-yellow-400">{pkg.price_htg} HTG</span>
              </div>}
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs uppercase tracking-widest text-zinc-400 mb-2 block">{t.order.payerPhone} *</Label>
                <Input data-testid="payer-phone" value={payerPhone} onChange={(e) => setPayerPhone(e.target.value)} placeholder={t.order.payerPhonePh} className="bg-zinc-950/70 border-white/10 text-white font-mono" />
              </div>
              <div>
                <Label className="text-xs uppercase tracking-widest text-zinc-400 mb-2 block">{t.order.txId} *</Label>
                <Input data-testid="tx-id" value={txId} onChange={(e) => setTxId(e.target.value)} placeholder={t.order.txIdPh} className="bg-zinc-950/70 border-white/10 text-white font-mono" />
              </div>
            </div>
            <div className="mt-4">
              <Label className="text-xs uppercase tracking-widest text-zinc-400 mb-2 block">{t.order.notes}</Label>
              <Textarea data-testid="notes" value={notes} onChange={(e) => setNotes(e.target.value)} className="bg-zinc-950/70 border-white/10 text-white" />
            </div>
          </section>
        </div>

        {/* Summary */}
        <aside className="lg:sticky lg:top-24 h-fit">
          <div className="bg-zinc-900/60 border border-white/5 rounded-2xl p-6 md:p-8">
            <h3 className="text-xs uppercase tracking-widest text-zinc-400 font-mono mb-4">{t.order.summary}</h3>
            <div className="flex items-center gap-3 mb-5">
              <img src={data.image} alt="" className="w-14 h-14 rounded-lg object-cover" />
              <div>
                <div className="font-bold">{data.name}</div>
                <div className="text-xs text-zinc-400">{data.currency}</div>
              </div>
            </div>
            <div className="space-y-2 text-sm border-t border-white/10 pt-4">
              <div className="flex justify-between"><span className="text-zinc-400">{t.order.selectPackage}</span><span className="font-mono">{pkg?.label || "—"}</span></div>
              <div className="flex justify-between"><span className="text-zinc-400">{t.order.payMethod}</span><span className="font-mono uppercase">{t.order[payment]}</span></div>
              <div className="flex justify-between pt-3 border-t border-white/10 mt-3"><span className="text-zinc-300 font-semibold">Total</span><span className="font-mono font-black text-yellow-400 text-lg">{pkg ? `${pkg.price_htg} HTG` : "—"}</span></div>
            </div>
            <Button type="submit" disabled={submitting} data-testid="submit-order" className="w-full mt-6 bg-yellow-500 hover:bg-yellow-400 text-black font-bold uppercase tracking-wide rounded-full py-6 disabled:opacity-50">
              {submitting ? <Loader2 className="animate-spin" /> : t.order.submit}
            </Button>
          </div>
        </aside>
      </form>
    </div>
  );
}
