import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff } from "lucide-react";
import { api } from "../../services/api";

const login = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "Use at least 8 characters").max(72, "Use 72 characters or fewer"),
});
const register = login.extend({
  name: z.string().trim().min(2, "Enter your full name"),
  mobile: z.string().regex(/^[6-9]\d{9}$/, "Enter a 10-digit mobile number"),
  confirm: z.string(),
}).refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords do not match" });

type Values = { name: string; mobile: string; email: string; password: string; confirm: string };

export default function AuthPage({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register";
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const requested = params.get("next") ?? "";
  const next = requested.startsWith("/") && !requested.startsWith("//") ? requested : "/home";
  const query = requested ? `?next=${encodeURIComponent(next)}` : "";
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const { register: field, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(isRegister ? register : login),
  });

  const submit = handleSubmit(async ({ confirm: _confirm, ...values }) => {
    setError("");
    try {
      await api(`/auth/${mode}`, values);
      const me = await api<{ role: string } | null>("/auth/me");
      navigate(me && me.role !== "CUSTOMER" ? "/admin/monitor" : next);
    } catch (e) {
      setError((e as Error).message);
    }
  });

  const input = (name: keyof Values, label: string, type = "text") => (
    <label className="block">
      <span className="text-sm">{label}</span>
      <input {...field(name)} type={type} className="mt-1 w-full border border-champagne bg-white px-4 py-3 focus:border-gold" />
      {errors[name] && <span className="text-sm text-rose">{errors[name]?.message}</span>}
    </label>
  );

  return (
    <main className="grid min-h-dvh place-items-center bg-linear-to-br from-[#4a1745] via-[#7c1f3d] to-navy p-4">
    <div className="page-in grid w-full max-w-4xl overflow-hidden rounded-[2.5rem] bg-ivory shadow-2xl md:grid-cols-2">
      <aside className="hidden rounded-r-[12rem] bg-champagne bg-cover bg-[position:70%_center] md:block" style={{ backgroundImage: "url(/assets/img/hero.jpg)" }} />
      <form onSubmit={submit} noValidate className="m-auto w-full max-w-md space-y-4 p-6">
        <h1 className="font-head text-4xl text-navy">{isRegister ? "Create your account" : "Welcome back"}</h1>
        {isRegister && input("name", "Full name")}
        {input("email", "Email", "email")}
        {isRegister && input("mobile", "Mobile number", "tel")}
        {input("password", "Password", show ? "text" : "password")}
        {isRegister && input("confirm", "Confirm password", show ? "text" : "password")}
        <button type="button" onClick={() => setShow(!show)} className="flex items-center gap-2 text-sm">
          {show ? <EyeOff size={16} /> : <Eye size={16} />} {show ? "Hide password" : "Show password"}
        </button>
        {error && <p role="alert" className="text-rose">{error}</p>}
        <button disabled={isSubmitting} className="btn w-full justify-center disabled:opacity-60">
          {isSubmitting ? "Please wait…" : isRegister ? "Register" : "Login"}
        </button>
        <p className="text-center text-sm">
          <Link to={(isRegister ? "/login" : "/register") + query} className="underline">
            {isRegister ? "Already registered? Login" : "New here? Register"}
          </Link>
          {" or "}
          <Link to="/home" className="underline">continue as guest</Link>
        </p>
      </form>
    </div>
    </main>
  );
}
