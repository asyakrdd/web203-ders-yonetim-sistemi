
"use client";

import { useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function Home() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setLoading(false);
      setMessage("Giriş başarısız: " + error.message);
      return;
    }

    const { data: profil, error: profilHata } = await supabase
      .from("kullanicilar")
      .select("rol")
      .eq("id", data.user.id)
      .single();

    setLoading(false);

    if (profilHata || !profil) {
      setMessage("Rol hatası: " + (profilHata?.message || "Profil bulunamadı."));
      return;
    }

    if (profil.rol === "yonetici") {
      window.location.href = "/yonetici";
    } else if (profil.rol === "ogretmen") {
      window.location.href = "/ogretmen";
    } else {
      window.location.href = "/ogrenci";
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden flex items-center justify-center p-4 md:p-8 bg-gradient-to-br from-blue-300 via-blue-600 to-blue-950">

      {/* MAVİ DALGALI ARKA PLAN */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_15%_15%,#dbeafe_0%,transparent_32%),radial-gradient(ellipse_at_85%_80%,#93c5fd_0%,transparent_35%)]" />

        <div className="absolute -top-40 left-1/4 w-[900px] h-[400px] rounded-full border-b-[3px] border-cyan-300/50 rotate-[-12deg]" />
        <div className="absolute top-[-250px] right-[-100px] w-[900px] h-[600px] rounded-full border-b-[4px] border-sky-300/50 rotate-[-25deg]" />
        <div className="absolute bottom-[-300px] left-[-100px] w-[1000px] h-[550px] rounded-full border-t-[4px] border-cyan-300/60 rotate-[-10deg]" />
        <div className="absolute bottom-[-350px] right-[-100px] w-[1100px] h-[550px] rounded-full border-t-[3px] border-blue-200/50 rotate-[8deg]" />

        <svg className="absolute top-0 left-0 w-64 h-56 text-blue-950/80" viewBox="0 0 300 240" fill="currentColor">
          <path d="M0 0H300C230 35 210 70 150 90C90 110 65 165 0 180Z" opacity=".15"/>
          {Array.from({ length: 18 }).map((_, i) => (
            <g key={i} transform={`translate(${(i % 6) * 48 + 5},${Math.floor(i / 6) * 55 + 15})`}>
              <ellipse cx="0" cy="0" rx="13" ry="26" transform={`rotate(${i * 17})`} />
              <ellipse cx="18" cy="15" rx="10" ry="20" transform={`rotate(${i * 23})`} />
            </g>
          ))}
          <path d="M0 0 Q90 65 180 130 M45 0 Q90 50 130 90 M110 0 Q140 55 200 75" stroke="currentColor" strokeWidth="5" fill="none"/>
        </svg>

        {/* ÜNİVERSİTE BİNASI */}
        <svg className="absolute bottom-0 right-0 w-64 md:w-[440px] text-blue-950/50" viewBox="0 0 440 330" fill="currentColor">
          <path d="M35 130 L220 35 L405 130 Z"/>
          <path d="M55 135 H390 V310 H55Z"/>
          <path d="M25 125 H415 V145 H25Z" opacity=".8"/>
          {Array.from({ length: 5 }).map((_, i) => (
            <g key={i}>
              <rect x={75 + i * 65} y="155" width="32" height="155" fill="#bfdbfe" opacity=".65"/>
              <rect x={80 + i * 65} y="160" width="22" height="55" fill="#1e40af" opacity=".7"/>
              <rect x={80 + i * 65} y="230" width="22" height="55" fill="#1e40af" opacity=".7"/>
              <path d={`M${70 + i * 65} 150 L${91 + i * 65} 130 L${112 + i * 65} 150Z`} fill="#bfdbfe"/>
            </g>
          ))}
          <rect x="195" y="245" width="48" height="65" fill="#172554"/>
          <path d="M0 310 H440 V330 H0Z"/>
          <path d="M0 300 Q40 250 75 300 Q110 250 145 300 Q180 250 215 300 Q250 250 285 300 Q320 250 355 300 Q390 250 440 300 V330 H0Z" opacity=".7"/>
        </svg>
      </div>

      {/* GİRİŞ KARTI */}
      <div className="relative z-10 w-full max-w-5xl grid md:grid-cols-2 overflow-hidden rounded-[30px] shadow-2xl shadow-blue-950/40 border border-white/50">

        {/* SOL MAVİ PANEL */}
        <section className="relative overflow-hidden bg-gradient-to-br from-[#06266e] via-[#0755bd] to-[#087de0] text-white p-8 md:p-12 flex flex-col justify-between min-h-[540px]">

          <div className="absolute -bottom-32 -left-16 w-[550px] h-52 border-t-2 border-cyan-300/70 rounded-[50%] rotate-[-12deg]" />
          <div className="absolute -bottom-40 -left-10 w-[600px] h-60 border-t-2 border-blue-200/40 rounded-[50%] rotate-[-12deg]" />

          <div className="relative z-10">
            <div className="w-16 h-16 rounded-2xl bg-blue-500 border border-blue-300/50 shadow-lg flex items-center justify-center text-3xl mb-7">
              🎓
            </div>

            <h1 className="text-3xl md:text-[38px] font-extrabold leading-tight mb-6">
              Üniversite Ders
              <br />
              Yönetim Sistemi
            </h1>

            <p className="text-blue-50 text-base leading-7 max-w-md">
              Eğitim hayatınızı tek bir platformdan yönetin.
              Derslerinizi takip edin, ödevlerinizi teslim edin ve
              akademik başarınızı kolayca görüntüleyin.
            </p>
          </div>

          <div className="relative z-10 mt-12">
            <div className="border-t border-white/50 pt-6">
              <p className="text-sm font-medium">
                Öğrenci <span className="mx-3">•</span>
                Öğretmen <span className="mx-3">•</span>
                Yönetici
              </p>
              <p className="text-sm text-blue-100 mt-5">
                WEB 203 - Ders Yönetim Sistemi
              </p>
            </div>
          </div>
        </section>

        {/* SAĞ BEYAZ PANEL */}
        <section className="bg-white/95 backdrop-blur-xl p-8 md:p-12 flex items-center">
          <div className="w-full max-w-md mx-auto">

            <p className="text-blue-700 font-bold text-sm mb-3">
              HOŞ GELDİNİZ
            </p>

            <h2 className="text-4xl font-extrabold text-blue-950 mb-4">
              Giriş Yap
            </h2>

            <p className="text-slate-500 mb-9">
              Hesabınıza erişmek için bilgilerinizi girin.
            </p>

            <form onSubmit={handleLogin} className="space-y-5">

              <div className="relative">
                <span className="absolute left-5 top-1/2 -translate-y-1/2 text-blue-800 text-xl">
                  ✉
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="E-posta Adresi"
                  className="w-full bg-blue-50/70 border-2 border-blue-100 rounded-2xl pl-14 pr-4 py-4 text-slate-800 outline-none focus:border-blue-500 focus:bg-white transition"
                />
              </div>

              <div className="relative">
                <span className="absolute left-5 top-1/2 -translate-y-1/2 text-blue-800 text-xl">
                  ♙
                </span>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Şifre"
                  className="w-full bg-blue-50/70 border-2 border-blue-100 rounded-2xl pl-14 pr-14 py-4 text-slate-800 outline-none focus:border-blue-500 focus:bg-white transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-blue-800"
                  aria-label="Şifreyi göster veya gizle"
                >
                  {showPassword ? "◉" : "◎"}
                </button>
              </div>

              {message && (
                <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-3">
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 text-white font-bold text-lg shadow-lg shadow-blue-700/25 transition disabled:opacity-50"
              >
                {loading ? "Giriş Yapılıyor..." : "Giriş Yap  →"}
              </button>
            </form>

            <div className="mt-8 text-center text-slate-500">
              Henüz hesabınız yok mu?
              <a href="/kayit" className="ml-2 text-blue-700 font-bold hover:text-blue-900">
                Hesap Oluştur
              </a>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
