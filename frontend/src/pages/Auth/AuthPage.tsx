import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, Flower2, Gem, Sparkles, Gift } from "lucide-react";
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
      navigate(next.startsWith("/account") ? "/home" : next, { replace: true });
    } catch (e) {
      setError((e as Error).message);
    }
  });

  const input = (name: keyof Values, label: string, type = "text") => (
    <label className="block">
      <span className="text-sm">{label}</span>
      <input {...field(name)} type={type} className="mt-1 w-full border-b-2 border-gray-200 bg-transparent py-2 transition focus:border-current focus:outline-none" />
      {errors[name] && <span className="text-sm text-rose">{errors[name]?.message}</span>}
    </label>
  );

  const Big = isRegister ? Gift : Flower2;
  return (
    <main className={`grid min-h-dvh place-items-center p-4 ${isRegister ? "bg-[#f3e1d8]" : "bg-[#6f7d78]"}`}>
    <div className="page-in grid w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl md:grid-cols-2">
      <aside className={`hidden place-content-center justify-items-center gap-6 p-10 text-center text-white md:grid ${isRegister ? "order-last bg-[#b4533c]" : "bg-[#8fb5a5]"}`}
        style={{ backgroundImage: "radial-gradient(#ffffff55 1.5px, transparent 1.5px)", backgroundSize: isRegister ? "18px 18px" : "26px 26px" }}>
        <div className="flex gap-6"><Sparkles size={34} /><Big size={150} /><Gem size={34} /></div>
        <p className="font-script text-4xl">{isRegister ? "Join the ZAINA family" : "Draped in elegance"}</p>
      </aside>
      <form onSubmit={submit} noValidate className={`m-auto w-full max-w-md space-y-4 p-8 ${isRegister ? "text-[#8a3a28]" : "text-[#3f6b59]"}`}>
        <img src="/assets/zaina-emblem.png" alt="ZAINA by Sara" className="mx-auto size-40 object-contain" />
        <h1 className="text-center !font-sans text-xl">{isRegister ? "Create your account" : "Welcome back"}</h1>
        {isRegister && input("name", "Full name")}
        {input("email", "Email", "email")}
        {isRegister && input("mobile", "Mobile number", "tel")}
        {input("password", "Password", show ? "text" : "password")}
        {isRegister && input("confirm", "Confirm password", show ? "text" : "password")}
        <button type="button" onClick={() => setShow(!show)} className="flex items-center gap-2 text-sm">
          {show ? <EyeOff size={16} /> : <Eye size={16} />} {show ? "Hide password" : "Show password"}
        </button>
        {error && <p role="alert" className="text-rose">{error}</p>}
        <button disabled={isSubmitting} className={`w-full rounded-full py-3 font-semibold text-white disabled:opacity-60 ${isRegister ? "bg-[#b4533c]" : "bg-[#4f7d6a]"}`}>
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
