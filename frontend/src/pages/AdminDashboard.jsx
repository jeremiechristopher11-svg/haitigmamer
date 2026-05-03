import React, { useEffect, useState } from "react";
import { toast } from "sonner";
import { api, formatApiError } from "../lib/api";
import { useLang } from "../contexts/LanguageContext";
import { Button } from "../components/ui/button";
import { Loader2, CheckCircle2, Clock, XCircle, Wallet, Package } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../components/ui/dialog";
import { Textarea } from "../components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "../components/ui/tabs";

const STATUS_COLORS = {
  pending: "bg-zinc-700 text-zinc-200",
  verifying: "bg-yellow-500/20 text-yellow-300 border border-yellow-500/40",
  processing: "bg-blue-500/20 text-blue-300 border border-blue-500/40",
  delivered: "bg-green-500/20 text-green-300 border border-green-500/40",
  cancelled: "bg-red-500/20 text-red-300 border border-red-500/40",
};

export default function AdminDashboard() {
  const { t } = useLang();
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({ total: 0, revenue_htg: 0, by_status: {} });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [adminNote, setAdminNote] = useState("");

  const loadData = async (f = filter) => {
    setLoading(true);
    try {
      const [ord, st] = await Promise.all([
        api.get("/admin/orders", { params: { status_filter: f } }),
        api.get("/admin/stats"),
      ]);
      setOrders(ord.data);
      setStats(st.data);
    } catch (err) { toast.error(formatApiError(err)); }
    setLoading(false);
  };

  useEffect(() => { loadData(filter); /* eslint-disable-next-line */ }, [filter]);

  const updateStatus = async (orderId, status) => {
    try {
      await api.patch(`/admin/orders/${orderId}`, { status, admin_note: adminNote });
      toast.success(t.status[status]);
      setSelected(null); setAdminNote("");
      loadData(filter);
    } catch (err) { toast.error(formatApiError(err)); }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 md:px-10 py-12">
      <div className="mb-10">
        <span className="text-xs uppercase tracking-[0.3em] text-yellow-400 font-mono">Command Center</span>
        <h1 className="mt-2 text-3xl md:text-5xl font-black tracking-tighter">{t.admin.title}</h1>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard icon={<Package />} label={t.admin.total} value={stats.total} color="yellow" />
        <StatCard icon={<Wallet />} label={t.admin.revenue} value={`${stats.revenue_htg} HTG`} color="green" mono />
        <StatCard icon={<Clock />} label={t.status.verifying} value={stats.by_status?.verifying?.count || 0} color="yellow" />
        <StatCard icon={<CheckCircle2 />} label={t.status.delivered} value={stats.by_status?.delivered?.count || 0} color="green" />
      </div>

      <Tabs value={filter} onValueChange={setFilter} className="mb-6">
        <TabsList className="bg-zinc-900 border border-white/10" data-testid="admin-filters">
          <TabsTrigger value="all" data-testid="filter-all">{t.admin.filterAll}</TabsTrigger>
          <TabsTrigger value="verifying" data-testid="filter-verifying">{t.admin.filterVerifying}</TabsTrigger>
          <TabsTrigger value="processing" data-testid="filter-processing">{t.admin.filterProcessing}</TabsTrigger>
          <TabsTrigger value="delivered" data-testid="filter-delivered">{t.admin.filterDelivered}</TabsTrigger>
          <TabsTrigger value="cancelled" data-testid="filter-cancelled">{t.admin.filterCancelled}</TabsTrigger>
        </TabsList>
      </Tabs>

      {loading ? (
        <div className="flex items-center justify-center py-20"><Loader2 className="animate-spin text-yellow-500" /></div>
      ) : orders.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-white/10 rounded-2xl text-zinc-500">No orders</div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-white/10" data-testid="admin-orders-table">
          <table className="w-full text-sm">
            <thead className="bg-zinc-900/80">
              <tr className="text-left text-xs uppercase tracking-widest text-zinc-400">
                <th className="px-5 py-4">Ref</th>
                <th className="px-5 py-4">{t.admin.customer}</th>
                <th className="px-5 py-4">{t.dashboard.game}</th>
                <th className="px-5 py-4">{t.dashboard.pkg}</th>
                <th className="px-5 py-4">{t.dashboard.price}</th>
                <th className="px-5 py-4">{t.admin.txId}</th>
                <th className="px-5 py-4">{t.dashboard.status}</th>
                <th className="px-5 py-4"></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-t border-white/5 hover:bg-white/[0.02]">
                  <td className="px-5 py-4 font-mono text-yellow-400">{o.ref}</td>
                  <td className="px-5 py-4">
                    <div>{o.user_name}</div>
                    <div className="text-xs text-zinc-500">{o.user_email}</div>
                  </td>
                  <td className="px-5 py-4">{o.game_name}</td>
                  <td className="px-5 py-4 font-mono">{o.package_label}</td>
                  <td className="px-5 py-4 font-mono">{o.price_htg} HTG <span className="text-zinc-500 text-xs uppercase">· {o.payment_method}</span></td>
                  <td className="px-5 py-4 font-mono text-xs text-zinc-300">{o.transaction_id}</td>
                  <td className="px-5 py-4"><span className={`text-xs font-mono uppercase tracking-widest px-2.5 py-1 rounded-full ${STATUS_COLORS[o.status] || ""}`}>{t.status[o.status] || o.status}</span></td>
                  <td className="px-5 py-4">
                    <Button size="sm" variant="outline" onClick={() => { setSelected(o); setAdminNote(o.admin_note || ""); }} data-testid={`admin-manage-${o.ref}`} className="border-white/20 hover:border-yellow-500/50">
                      Manage
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Manage dialog */}
      <Dialog open={!!selected} onOpenChange={(v) => !v && setSelected(null)}>
        <DialogContent className="bg-zinc-900 border-white/10 text-white max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-black tracking-tight">Order <span className="text-yellow-400 font-mono">{selected?.ref}</span></DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <Info label={t.admin.customer} value={`${selected.user_name} · ${selected.user_email}`} />
                <Info label={t.dashboard.game} value={selected.game_name} />
                <Info label={t.dashboard.pkg} value={selected.package_label} mono />
                <Info label={t.dashboard.price} value={`${selected.price_htg} HTG`} mono />
                <Info label={t.admin.phone} value={selected.payer_phone} mono />
                <Info label={t.admin.txId} value={selected.transaction_id} mono />
              </div>
              <div>
                <div className="text-xs uppercase tracking-widest text-zinc-400 font-mono mb-2">{t.admin.gameAccount}</div>
                <div className="bg-zinc-950/70 rounded-lg p-3 text-xs font-mono border border-white/5">
                  {Object.entries(selected.game_account || {}).map(([k, v]) => (
                    <div key={k} className="flex justify-between py-0.5"><span className="text-zinc-400">{k}</span><span>{v}</span></div>
                  ))}
                </div>
              </div>
              {selected.notes && <Info label="Notes" value={selected.notes} />}
              <div>
                <div className="text-xs uppercase tracking-widest text-zinc-400 font-mono mb-2">{t.admin.adminNote}</div>
                <Textarea value={adminNote} onChange={(e) => setAdminNote(e.target.value)} data-testid="admin-note-input" className="bg-zinc-950/70 border-white/10" />
              </div>
            </div>
          )}
          <DialogFooter className="flex-wrap gap-2">
            <Button variant="outline" onClick={() => updateStatus(selected.id, "processing")} data-testid="btn-processing" className="border-blue-500/30 text-blue-300 hover:bg-blue-500/10">{t.admin.markProcessing}</Button>
            <Button onClick={() => updateStatus(selected.id, "delivered")} data-testid="btn-delivered" className="bg-green-500 hover:bg-green-400 text-black font-bold"><CheckCircle2 size={14} className="mr-1" /> {t.admin.markDelivered}</Button>
            <Button variant="outline" onClick={() => updateStatus(selected.id, "cancelled")} data-testid="btn-cancelled" className="border-red-500/30 text-red-300 hover:bg-red-500/10"><XCircle size={14} className="mr-1" /> {t.admin.markCancelled}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatCard({ icon, label, value, color, mono }) {
  const c = color === "green" ? "text-green-400 bg-green-500/10" : color === "yellow" ? "text-yellow-400 bg-yellow-500/10" : "text-zinc-300 bg-white/5";
  return (
    <div className="bg-zinc-900/60 border border-white/5 rounded-2xl p-5">
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${c}`}>{icon}</div>
      <div className="mt-4 text-xs uppercase tracking-widest text-zinc-400 font-mono">{label}</div>
      <div className={`mt-1 text-2xl font-black ${mono ? "font-mono" : ""}`}>{value}</div>
    </div>
  );
}

function Info({ label, value, mono }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-widest text-zinc-500 font-mono mb-1">{label}</div>
      <div className={`text-sm ${mono ? "font-mono" : ""} text-white break-all`}>{value}</div>
    </div>
  );
}
