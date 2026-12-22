import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../services/api";

export default function AdminLogin() {
  const navigate = useNavigate();
  const [error, setError] = useState("");

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      await api("/auth/login", Object.fromEntries(new FormData(e.currentTarget)));
      const me = await api<{ role: string }>("/auth/me");
      if (me.role === "CUSTOMER") setError("This account is not an admin");
      else navigate("/admin");
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <main className="grid min-h-dvh place-items-center bg-navy p-6">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 bg-ivory p-8">
        <h1 className="font-head text-3xl text-navy">Admin login</h1>
        <input name="email" type="email" required placeholder="Email" aria-label="Email" className="w-full border border-champagne bg-white p-3" />
        <input name="password" type="password" required placeholder="Password" aria-label="Password" className="w-full border border-champagne bg-white p-3" />
        {error && <p role="alert" className="text-rose">{error}</p>}
        <button className="w-full bg-navy py-3 text-ivory">Login</button>
      </form>
    </main>
  );
}
