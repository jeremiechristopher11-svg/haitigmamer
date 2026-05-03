import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../contexts/AuthContext";
import { useLang } from "../contexts/LanguageContext";
import { formatApiError } from "../lib/api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Loader2, Gamepad2 } from "lucide-react";

export default function Login() {
  const { t } = useLang();
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const u = await login(email, password);
      toast.success(`Welcome ${u.name}`);
      nav(u.role === "admin" ? "/admin" : "/dashboard");
    } catch (err) {
      toast.error(formatApiError(err));
    } finally { setLoading(false); }
  };

  return (
    <div className="max-w-md mx-auto px-6 py-20">
      <div className="flex items-center gap-2 mb-8">
        <div className="w-10 h-10 rounded-xl bg-yellow-500 flex items-center justify-center text-black"><Gamepad2 size={20} strokeWidth={2.5} /></div>
        <span className="text-xl font-black tracking-tight">HaitiGamer</span>
      </div>
      <h1 className="text-3xl md:text-4xl font-black tracking-tighter">{t.auth.loginTitle}</h1>
      <p className="mt-2 text-zinc-400">{t.auth.loginSub}</p>

      <form onSubmit={submit} className="mt-8 space-y-5" data-testid="login-form">
        <div>
          <Label className="text-xs uppercase tracking-widest text-zinc-400 mb-2 block">{t.auth.email}</Label>
          <Input type="email" data-testid="login-email" value={email} onChange={(e) => setEmail(e.target.value)} required className="bg-zinc-950/70 border-white/10 text-white" />
        </div>
        <div>
          <Label className="text-xs uppercase tracking-widest text-zinc-400 mb-2 block">{t.auth.password}</Label>
          <Input type="password" data-testid="login-password" value={password} onChange={(e) => setPassword(e.target.value)} required className="bg-zinc-950/70 border-white/10 text-white" />
        </div>
        <Button type="submit" disabled={loading} data-testid="login-submit" className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold uppercase tracking-wide rounded-full py-6">
          {loading ? <Loader2 className="animate-spin" /> : t.auth.loginBtn}
        </Button>
      </form>
      <p className="mt-6 text-sm text-zinc-400">{t.auth.noAccount}{" "}
        <Link to="/register" className="text-yellow-400 hover:text-yellow-300 font-semibold" data-testid="go-register">{t.auth.signup}</Link>
      </p>
    </div>
  );
}
