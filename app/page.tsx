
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
    <main className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl overflow-hidden grid md:grid-cols-2">

        <div className="bg-gradient-to-br from-blue-950 to-blue-800 text-white p-10 md:p-14 flex flex-col justify-between min-h-[550px]">
          <div>
            <div className="w-14 h-14 bg-white/15 rounded-2xl flex items-center justify-center text-3xl mb-10">
              🎓
            </div>

            <h1 className="text-4xl font-bold leading-tight mb-5">
              Üniversite Ders Yönetim Sistemi
            </h1>

            <p className="text-blue-100 leading-7">
              Eğitim hayatınızı tek bir platformdan yönetin.
              Derslerinizi takip edin, ödevlerinizi teslim edin
              ve akademik başarınızı kolayca görüntüleyin.
            </p>
          </div>

          <div className="border-t border-white/20 pt-6">
            <p className="text-sm text-blue-200">
              Öğrenci • Öğretmen • Yönetici
            </p>
            <p className="text-xs text-blue-300 mt-2">
              WEB 203 - Ders Yönetim Sistemi
            </p>
          </div>
        </div>

        <div className="p-10 md:p-14 flex flex-col justify-center">
          <div className="mb-9">
            <p className="text-blue-700 font-semibold text-sm mb-3">
              HOŞ GELDİNİZ
            </p>

            <h2 className="text-3xl font-bold text-slate-900 mb-3">
              Giriş Yap
            </h2>

            <p className="text-slate-500">
              Hesabınıza erişmek için bilgilerinizi girin.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                E-posta Adresi
              </label>

              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ornek@universite.edu.tr"
                className="w-full border border-slate-200 rounded-xl px-4 py-4 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Şifre
              </label>

              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Şifrenizi girin"
                className="w-full border border-slate-200 rounded-xl px-4 py-4 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            {message && (
              <p className="text-sm text-blue-700">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-900 hover:bg-blue-800 disabled:opacity-50 text-white font-semibold py-4 rounded-xl transition"
            >
              {loading ? "Giriş Yapılıyor..." : "Giriş Yap"}
            </button>
          </form>

          <div className="mt-8 text-center text-sm text-slate-500">
            Henüz hesabınız yok mu?
            <a href="/kayit" className="text-blue-700 font-semibold ml-1">
              Hesap Oluştur
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}

