import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { useLang } from "../contexts/LanguageContext";
import { useAuth } from "../contexts/AuthContext";
import { Button } from "../components/ui/button";
import { Loader2, Plus, Package } from "lucide-react";

const STATUS_COLORS = {
  pending: "bg-zinc-700 text-zinc-200",
  verifying: "bg-yellow-500/20 text-yellow-300 border border-yellow-500/40",
  processing: "bg-blue-500/20 text-blue-300 border border-blue-500/40",
  delivered: "bg-green-500/20 text-green-300 border border-green-500/40",
  cancelled: "bg-red-500/20 text-red-300 border border-red-500/40",
};

export default function Dashboard() {
  const { t } = useLang();
  const { user } = useAuth();
  const [orders, setOrders] = useState(null);

  useEffect(() => {
    api.get("/orders/mine").then((r) => setOrders(r.data));
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-6 md:px-10 py-12">
      <div className="flex items-center justify-between flex-wrap gap-4 mb-10">
        <div>
          <span className="text-xs uppercase tracking-[0.3em] text-yellow-400 font-mono">Hello · {user?.name}</span>
          <h1 className="mt-2 text-3xl md:text-5xl font-black tracking-tighter">{t.dashboard.title}</h1>
        </div>
        <Link to="/games"><Button data-testid="dashboard-new-order" className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold uppercase tracking-wide rounded-full"><Plus size={16} className="mr-1" /> {t.dashboard.newOrder}</Button></Link>
      </div>

      {orders === null ? (
        <div className="flex items-center justify-center py-20"><Loader2 className="animate-spin text-yellow-500" /></div>
      ) : orders.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-white/10 rounded-2xl">
          <Package size={40} className="mx-auto text-zinc-600" />
          <p className="mt-4 text-zinc-400">{t.dashboard.empty}</p>
          <Link to="/games"><Button className="mt-5 bg-yellow-500 hover:bg-yellow-400 text-black font-bold rounded-full">{t.dashboard.newOrder}</Button></Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-white/10" data-testid="orders-table">
          <table className="w-full text-sm">
            <thead className="bg-zinc-900/80">
              <tr className="text-left text-xs uppercase tracking-widest text-zinc-400">
                <th className="px-5 py-4">{t.dashboard.ref}</th>
                <th className="px-5 py-4">{t.dashboard.game}</th>
                <th className="px-5 py-4">{t.dashboard.pkg}</th>
                <th className="px-5 py-4">{t.dashboard.price}</th>
                <th className="px-5 py-4">{t.dashboard.method}</th>
                <th className="px-5 py-4">{t.dashboard.status}</th>
                <th className="px-5 py-4">{t.dashboard.date}</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-t border-white/5 hover:bg-white/[0.02]">
                  <td className="px-5 py-4 font-mono text-yellow-400">{o.ref}</td>
                  <td className="px-5 py-4">{o.game_name}</td>
                  <td className="px-5 py-4 font-mono">{o.package_label}</td>
                  <td className="px-5 py-4 font-mono">{o.price_htg} HTG</td>
                  <td className="px-5 py-4 uppercase text-xs tracking-widest font-mono">{o.payment_method}</td>
                  <td className="px-5 py-4"><span className={`text-xs font-mono uppercase tracking-widest px-2.5 py-1 rounded-full ${STATUS_COLORS[o.status] || ""}`} data-testid={`order-status-${o.id}`}>{t.status[o.status] || o.status}</span></td>
                  <td className="px-5 py-4 text-zinc-400 font-mono text-xs">{new Date(o.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
