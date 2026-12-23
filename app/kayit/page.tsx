
"use client";

import { useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function Kayit() {
  const [ad, setAd] = useState("");
  const [soyad, setSoyad] = useState("");
  const [email, setEmail] = useState("");
  const [sifre, setSifre] = useState("");
  const [sifreTekrar, setSifreTekrar] = useState("");
  const [mesaj, setMesaj] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMesaj("");

    if (sifre !== sifreTekrar) {
      setMesaj("Şifreler birbiriyle eşleşmiyor!");
      return;
    }

    if (sifre.length < 6) {
      setMesaj("Şifre en az 6 karakter olmalıdır.");
      return;
    }

    setLoading(true);

    const { data, error } = await supabase.auth.signUp({
      email,
      password: sifre,
      options: {
        data: {
          ad: ad,
          soyad: soyad,
        },
      },
    });

    setLoading(false);

    if (error) {
      setMesaj("Hata: " + error.message);
      return;
    }

    if (data.user) {
      setMesaj(
        data.session
          ? "Hesabınız başarıyla oluşturuldu!"
          : "Kayıt başarılı! Lütfen e-posta adresinizi doğrulayın."
      );
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
      <div className="w-full max-w-xl bg-white rounded-3xl shadow-xl p-8 md:p-12">

        <div className="text-center mb-8">
          <div className="text-4xl mb-4">🎓</div>
          <h1 className="text-3xl font-bold text-blue-950">
            Hesap Oluştur
          </h1>
          <p className="text-slate-500 mt-3">
            Ders yönetim sistemine katılmak için bilgilerini gir.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-2 text-slate-700">
                Ad
              </label>
              <input
                type="text"
                placeholder="Adınız"
                value={ad}
                onChange={(e) => setAd(e.target.value)}
                required
                className="w-full border rounded-xl p-3 outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2 text-slate-700">
                Soyad
              </label>
              <input
                type="text"
                placeholder="Soyadınız"
                value={soyad}
                onChange={(e) => setSoyad(e.target.value)}
                required
                className="w-full border rounded-xl p-3 outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-slate-700">
              E-posta Adresi
            </label>
            <input
              type="email"
              placeholder="ornek@mail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full border rounded-xl p-3 outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-slate-700">
              Şifre
            </label>
            <input
              type="password"
              placeholder="Şifrenizi oluşturun"
              value={sifre}
              onChange={(e) => setSifre(e.target.value)}
              required
              minLength={6}
              className="w-full border rounded-xl p-3 outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold mb-2 text-slate-700">
              Şifre Tekrar
            </label>
            <input
              type="password"
              placeholder="Şifrenizi tekrar girin"
              value={sifreTekrar}
              onChange={(e) => setSifreTekrar(e.target.value)}
              required
              className="w-full border rounded-xl p-3 outline-none focus:border-blue-600"
            />
          </div>

          {mesaj && (
            <p className="text-sm text-center text-blue-800">
              {mesaj}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-950 text-white py-4 rounded-xl font-semibold hover:bg-blue-800 transition disabled:opacity-50"
          >
            {loading ? "Kayıt Yapılıyor..." : "Hesap Oluştur"}
          </button>

        </form>

        <p className="text-center text-sm text-slate-500 mt-7">
          Zaten hesabınız var mı?
          <a href="/" className="text-blue-700 font-semibold ml-1">
            Giriş Yap
          </a>
        </p>

      </div>
    </main>
  );
}
