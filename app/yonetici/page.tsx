
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function YoneticiPage() {
  const [kullanicilar, setKullanicilar] = useState<any[]>([]);
  const [odevler, setOdevler] = useState<any[]>([]);
  const [teslimler, setTeslimler] = useState<any[]>([]);
  const [dersler, setDersler] = useState<any[]>([]);
  const [kayitlar, setKayitlar] = useState<any[]>([]);
  const [yukleniyor, setYukleniyor] = useState(true);

  const [dersAdi, setDersAdi] = useState("");
  const [aciklama, setAciklama] = useState("");
  const [ogretmenId, setOgretmenId] = useState("");
  const [ogrenciId, setOgrenciId] = useState("");
  const [kayitDersId, setKayitDersId] = useState("");

  useEffect(() => {
    verileriGetir();
  }, []);

  async function verileriGetir() {
    const { data: oturum } = await supabase.auth.getUser();

    if (!oturum.user) {
      window.location.href = "/";
      return;
    }

    const { data: profil, error: profilHatasi } = await supabase
      .from("kullanicilar")
      .select("rol")
      .eq("id", oturum.user.id)
      .single();

    if (profilHatasi || profil?.rol !== "yonetici") {
      window.location.href = "/";
      return;
    }

    const [
      kullaniciSonuc,
      dersSonuc,
      kayitSonuc,
      odevSonuc,
      teslimSonuc,
    ] = await Promise.all([
      supabase.from("kullanicilar").select("*").order("ad"),
      supabase.from("dersler").select("*").order("ders_adi"),
      supabase.from("kayitlar").select("*"),
      supabase.from("odevler").select("*").order("son_teslim_tarihi"),
      supabase.from("teslimler").select("*").order("teslim_tarihi", {
        ascending: false,
      }),
    ]);

    if (kullaniciSonuc.error) {
      alert("Kullanıcılar yüklenemedi: " + kullaniciSonuc.error.message);
    } else {
      setKullanicilar(kullaniciSonuc.data || []);
    }

    if (dersSonuc.error) {
      alert("Dersler yüklenemedi: " + dersSonuc.error.message);
    } else {
      setDersler(dersSonuc.data || []);
    }

    if (kayitSonuc.error) {
      alert("Kayıtlar yüklenemedi: " + kayitSonuc.error.message);
    } else {
      setKayitlar(kayitSonuc.data || []);
    }

    if (odevSonuc.error) {
      alert("Ödevler yüklenemedi: " + odevSonuc.error.message);
    } else {
      setOdevler(odevSonuc.data || []);
    }

    if (teslimSonuc.error) {
      alert("Teslimler yüklenemedi: " + teslimSonuc.error.message);
    } else {
      setTeslimler(teslimSonuc.data || []);
    }

    setYukleniyor(false);
  }

  async function rolDegistir(kullaniciId: string, yeniRol: string) {
    if (!window.confirm("Kullanıcının rolünü değiştirmek istiyor musunuz?")) {
      return;
    }

    const { error } = await supabase
      .from("kullanicilar")
      .update({ rol: yeniRol })
      .eq("id", kullaniciId);

    if (error) {
      alert("Rol değiştirilemedi: " + error.message);
      return;
    }

    alert("Kullanıcı rolü güncellendi.");
    await verileriGetir();
  }

  async function dersOlustur(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!dersAdi.trim() || !ogretmenId) {
      alert("Ders adı ve öğretmen seçmelisiniz.");
      return;
    }

    const { error } = await supabase.from("dersler").insert({
      ders_adi: dersAdi.trim(),
      aciklama: aciklama.trim(),
      ogretmen_id: ogretmenId,
    });

    if (error) {
      alert("Ders oluşturulamadı: " + error.message);
      return;
    }

    alert("Ders başarıyla oluşturuldu!");
    setDersAdi("");
    setAciklama("");
    setOgretmenId("");
    await verileriGetir();
  }

  async function ogrenciKaydet(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!ogrenciId || !kayitDersId) {
      alert("Öğrenci ve ders seçmelisiniz.");
      return;
    }

    const { error } = await supabase.from("kayitlar").insert({
      ogrenci_id: ogrenciId,
      ders_id: kayitDersId,
    });

    if (error) {
      alert("Öğrenci derse kaydedilemedi: " + error.message);
      return;
    }

    alert("Öğrenci derse başarıyla kaydedildi!");
    setOgrenciId("");
    setKayitDersId("");
    await verileriGetir();
  }

  async function kayitSil(kayitId: string) {
    if (
      !window.confirm(
        "Öğrencinin bu dersteki kaydını silmek istiyor musunuz?"
      )
    ) {
      return;
    }

    const { error } = await supabase
      .from("kayitlar")
      .delete()
      .eq("id", kayitId);

    if (error) {
      alert("Kayıt silinemedi: " + error.message);
      return;
    }

    alert("Öğrenci ders kaydı silindi.");
    await verileriGetir();
  }

  async function cikisYap() {
    await supabase.auth.signOut();
    window.location.href = "/";
  }

  function kullaniciAdi(id: string) {
    const kisi = kullanicilar.find((k) => k.id === id);

    return kisi
      ? `${kisi.ad || ""} ${kisi.soyad || ""}`.trim()
      : "Bilinmiyor";
  }

  function dersAdiBul(id: string) {
    return dersler.find((d) => d.id === id)?.ders_adi || "Bilinmiyor";
  }

  function odevBasligiBul(id: string) {
    return odevler.find((o) => o.id === id)?.baslik || "Bilinmiyor";
  }

  const ogrenciler = kullanicilar.filter((k) => k.rol === "ogrenci");
  const ogretmenler = kullanicilar.filter((k) => k.rol === "ogretmen");

  const kart =
    "rounded-2xl border border-white/80 bg-white/90 p-6 shadow-lg shadow-blue-950/5 backdrop-blur";

  const alan =
    "w-full rounded-xl border border-blue-100 bg-blue-50/50 px-4 py-3 text-slate-800 outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100";

  const buton =
    "rounded-xl bg-gradient-to-r from-blue-700 to-blue-500 px-6 py-3 font-semibold text-white shadow-md transition hover:from-blue-800 hover:to-blue-600";

  const baslik =
    "mb-5 flex items-center gap-3 text-xl font-bold text-blue-950";

  if (yukleniyor) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-950 via-blue-700 to-sky-400">
        <div className="rounded-2xl bg-white p-8 font-semibold text-blue-900 shadow-xl">
          Yönetici paneli yükleniyor...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#dceeff] via-[#edf7ff] to-[#b7e5ff]">

      {/* SOL SABİT MENÜ */}
      <aside className="fixed left-0 top-0 z-30 hidden h-screen w-64 flex-col bg-gradient-to-b from-[#0751bd] via-[#0869d5] to-[#073b91] px-5 py-6 text-white shadow-2xl md:flex">

        <div className="mb-9 flex items-center gap-3 border-b border-white/20 pb-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/20 text-2xl">
            🎓
          </div>
          <div>
            <h2 className="text-sm font-bold">Üniversite Ders</h2>
            <p className="text-sm font-bold">Yönetim Sistemi</p>
          </div>
        </div>

        <p className="mb-4 text-xs font-bold tracking-widest text-blue-200">
          YÖNETİCİ MENÜSÜ
        </p>

        <nav className="flex flex-col gap-2 text-sm font-semibold">
          <a href="#genel" className="rounded-xl bg-white/20 px-4 py-3 hover:bg-white/30">
            🏠 Genel Bakış
          </a>
          <a href="#ders-olustur" className="rounded-xl px-4 py-3 hover:bg-white/20">
            📘 Ders Oluştur
          </a>
          <a href="#ogrenci-kayit" className="rounded-xl px-4 py-3 hover:bg-white/20">
            👥 Öğrenci Kayıtları
          </a>
          <a href="#dersler" className="rounded-xl px-4 py-3 hover:bg-white/20">
            📚 Ders Listesi
          </a>
          <a href="#kullanicilar" className="rounded-xl px-4 py-3 hover:bg-white/20">
            🛡️ Kullanıcı Yönetimi
          </a>
          <a href="#odevler" className="rounded-xl px-4 py-3 hover:bg-white/20">
            📄 Ödev Yönetimi
          </a>
          <a href="#teslimler" className="rounded-xl px-4 py-3 hover:bg-white/20">
            📝 Ödev Teslimleri
          </a>
        </nav>

        <div className="mt-auto border-t border-white/20 pt-5">
          <button
            onClick={cikisYap}
            className="w-full rounded-xl bg-white/15 px-4 py-3 text-left font-semibold hover:bg-white hover:text-blue-900"
          >
            ↪ Çıkış Yap
          </button>
        </div>
      </aside>

      {/* MOBİL ÜST MENÜ */}
      <div className="relative z-20 flex items-center justify-between bg-gradient-to-r from-blue-800 to-blue-600 p-4 text-white md:hidden">
        <div className="font-bold">🎓 Yönetici Paneli</div>
        <button onClick={cikisYap} className="rounded-lg bg-white/15 px-3 py-2">
          Çıkış
        </button>
      </div>

      {/* SAĞ İÇERİK ALANI */}
      <div className="relative min-h-screen px-4 py-6 md:ml-64 md:px-8 md:py-8">

        <div className="pointer-events-none fixed right-0 top-0 -z-0 h-96 w-96 rounded-full bg-blue-300/20 blur-3xl" />
        <div className="pointer-events-none fixed bottom-0 right-1/4 -z-0 h-96 w-96 rounded-full bg-cyan-300/20 blur-3xl" />

        <div className="relative z-10 mx-auto w-full max-w-[1500px]">

          {/* ÜST BAŞLIK */}
          <header id="genel" className={`${kart} mb-8 flex flex-wrap items-center justify-between gap-5`}>
            <div>
              <p className="mb-2 text-sm font-bold tracking-widest text-blue-700">
                AKADEMİK YÖNETİM
              </p>
              <h1 className="text-3xl font-extrabold text-blue-950 md:text-4xl">
                Yönetici Paneli
              </h1>
              <p className="mt-2 text-slate-500">
                Sistemin tüm işlemlerini buradan yönetin.
              </p>
            </div>
            <button
              onClick={cikisYap}
              className={buton}
            >
              ↪ Çıkış Yap
            </button>
          </header>

          {/* İSTATİSTİKLER */}
          <section className="mb-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">

            <div className={kart}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-slate-500">Toplam Kullanıcı</p>
                  <h2 className="mt-3 text-4xl font-extrabold text-blue-900">
                    {kullanicilar.length}
                  </h2>
                </div>
                <div className="rounded-2xl bg-blue-100 p-4 text-3xl">👥</div>
              </div>
              <p className="mt-3 text-sm text-blue-600">Tüm hesaplar</p>
            </div>

            <div className={kart}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-slate-500">Öğrenci Sayısı</p>
                  <h2 className="mt-3 text-4xl font-extrabold text-blue-900">
                    {ogrenciler.length}
                  </h2>
                </div>
                <div className="rounded-2xl bg-sky-100 p-4 text-3xl">🎓</div>
              </div>
              <p className="mt-3 text-sm text-blue-600">Kayıtlı öğrenciler</p>
            </div>

            <div className={kart}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-slate-500">Öğretmen Sayısı</p>
                  <h2 className="mt-3 text-4xl font-extrabold text-blue-900">
                    {ogretmenler.length}
                  </h2>
                </div>
                <div className="rounded-2xl bg-indigo-100 p-4 text-3xl">👨‍🏫</div>
              </div>
              <p className="mt-3 text-sm text-blue-600">Sistemdeki öğretmenler</p>
            </div>

            <div className={kart}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-semibold text-slate-500">Toplam Ders</p>
                  <h2 className="mt-3 text-4xl font-extrabold text-blue-900">
                    {dersler.length}
                  </h2>
                </div>
                <div className="rounded-2xl bg-cyan-100 p-4 text-3xl">📚</div>
              </div>
              <p className="mt-3 text-sm text-blue-600">Açılmış dersler</p>
            </div>

          </section>

          {/* DERS OLUŞTUR */}
          <section id="ders-olustur" className={`${kart} mb-8 scroll-mt-6`}>
            <h2 className={baslik}>
              <span className="rounded-xl bg-blue-100 p-3 text-2xl">📘</span>
              Yeni Ders Oluştur ve Öğretmen Ata
            </h2>

            <form onSubmit={dersOlustur} className="grid gap-4 md:grid-cols-2">
              <input
                value={dersAdi}
                onChange={(e) => setDersAdi(e.target.value)}
                placeholder="Ders adı"
                required
                className={alan}
              />

              <select
                value={ogretmenId}
                onChange={(e) => setOgretmenId(e.target.value)}
                required
                className={alan}
              >
                <option value="">Öğretmen seçin</option>
                {ogretmenler.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.ad} {o.soyad} - {o.email}
                  </option>
                ))}
              </select>

              <textarea
                value={aciklama}
                onChange={(e) => setAciklama(e.target.value)}
                placeholder="Ders açıklaması"
                rows={3}
                className={`${alan} md:col-span-2`}
              />

              <button type="submit" className={`${buton} md:col-span-2`}>
                + Dersi Oluştur
              </button>
            </form>
          </section>

          {/* ÖĞRENCİ KAYDET */}
          <section id="ogrenci-kayit" className={`${kart} mb-8 scroll-mt-6`}>
            <h2 className={baslik}>
              <span className="rounded-xl bg-green-100 p-3 text-2xl">👥</span>
              Öğrenciyi Derse Kaydet
            </h2>

            <form onSubmit={ogrenciKaydet} className="grid gap-4 md:grid-cols-2">
              <select
                value={ogrenciId}
                onChange={(e) => setOgrenciId(e.target.value)}
                required
                className={alan}
              >
                <option value="">Öğrenci seçin</option>
                {ogrenciler.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.ad} {o.soyad} - {o.email}
                  </option>
                ))}
              </select>

              <select
                value={kayitDersId}
                onChange={(e) => setKayitDersId(e.target.value)}
                required
                className={alan}
              >
                <option value="">Ders seçin</option>
                {dersler.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.ders_adi}
                  </option>
                ))}
              </select>

              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-emerald-600 to-green-500 px-6 py-3 font-semibold text-white shadow-md hover:from-emerald-700 hover:to-green-600 md:col-span-2"
              >
                ✓ Öğrenciyi Derse Kaydet
              </button>
            </form>
          </section>

          {/* DERS LİSTESİ */}
          <section id="dersler" className={`${kart} mb-8 scroll-mt-6`}>
            <h2 className={baslik}>
              <span className="rounded-xl bg-blue-100 p-3 text-2xl">📚</span>
              Ders Listesi
            </h2>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left">
                <thead>
                  <tr className="border-b-2 border-blue-100 bg-blue-50 text-blue-900">
                    <th className="rounded-l-xl p-4">Ders</th>
                    <th className="p-4">Açıklama</th>
                    <th className="rounded-r-xl p-4">Öğretmen</th>
                  </tr>
                </thead>
                <tbody>
                  {dersler.map((d) => (
                    <tr key={d.id} className="border-b border-slate-100">
                      <td className="p-4 font-semibold text-slate-800">{d.ders_adi}</td>
                      <td className="p-4 text-slate-600">{d.aciklama || "-"}</td>
                      <td className="p-4 text-slate-700">{kullaniciAdi(d.ogretmen_id)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {dersler.length === 0 && (
                <p className="py-6 text-center text-slate-500">
                  Henüz ders oluşturulmamış.
                </p>
              )}
            </div>
          </section>

          {/* ÖĞRENCİ KAYITLARI */}
          <section className={`${kart} mb-8`}>
            <h2 className={baslik}>
              <span className="rounded-xl bg-sky-100 p-3 text-2xl">📝</span>
              Öğrenci Ders Kayıtları
            </h2>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left">
                <thead>
                  <tr className="border-b-2 border-blue-100 bg-blue-50 text-blue-900">
                    <th className="rounded-l-xl p-4">Öğrenci</th>
                    <th className="p-4">Ders</th>
                    <th className="rounded-r-xl p-4">İşlem</th>
                  </tr>
                </thead>
                <tbody>
                  {kayitlar.map((k) => (
                    <tr key={k.id} className="border-b border-slate-100">
                      <td className="p-4 font-semibold text-slate-800">
                        {kullaniciAdi(k.ogrenci_id)}
                      </td>
                      <td className="p-4 text-slate-600">
                        {dersAdiBul(k.ders_id)}
                      </td>
                      <td className="p-4">
                        <button
                          onClick={() => kayitSil(k.id)}
                          className="rounded-lg bg-red-50 px-4 py-2 font-semibold text-red-600 transition hover:bg-red-600 hover:text-white"
                        >
                          🗑 Kaydı Sil
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {kayitlar.length === 0 && (
                <p className="py-6 text-center text-slate-500">
                  Henüz öğrenci kaydı yok.
                </p>
              )}
            </div>
          </section>

          {/* KULLANICI YÖNETİMİ */}
          <section id="kullanicilar" className={`${kart} mb-8 scroll-mt-6`}>
            <h2 className={baslik}>
              <span className="rounded-xl bg-indigo-100 p-3 text-2xl">🛡️</span>
              Kullanıcı Yönetimi
            </h2>

            <div className="space-y-3">
              {kullanicilar.map((k) => (
                <div
                  key={k.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-blue-100 bg-blue-50/60 p-4"
                >
                  <div>
                    <p className="font-bold text-slate-800">
                      {k.ad} {k.soyad}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">{k.email}</p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-slate-600">Rol:</span>
                    <select
                      value={k.rol}
                      onChange={(e) => rolDegistir(k.id, e.target.value)}
                      className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm font-semibold text-blue-900 outline-none focus:ring-2 focus:ring-blue-200"
                    >
                      <option value="ogrenci">Öğrenci</option>
                      <option value="ogretmen">Öğretmen</option>
                      <option value="yonetici">Yönetici</option>
                    </select>
                  </div>
                </div>
              ))}

              {kullanicilar.length === 0 && (
                <p className="py-6 text-center text-slate-500">
                  Kullanıcı bulunamadı.
                </p>
              )}
            </div>
          </section>

          {/* ÖDEV YÖNETİMİ */}
          <section id="odevler" className={`${kart} mb-8 scroll-mt-6`}>
            <h2 className={baslik}>
              <span className="rounded-xl bg-purple-100 p-3 text-2xl">📄</span>
              Ödev Yönetimi
            </h2>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left">
                <thead>
                  <tr className="border-b-2 border-blue-100 bg-blue-50 text-blue-900">
                    <th className="rounded-l-xl p-4">Ödev</th>
                    <th className="p-4">Ders</th>
                    <th className="p-4">Son Teslim</th>
                    <th className="rounded-r-xl p-4">Teslim Sayısı</th>
                  </tr>
                </thead>
                <tbody>
                  {odevler.map((o) => (
                    <tr key={o.id} className="border-b border-slate-100">
                      <td className="p-4 font-semibold text-slate-800">{o.baslik}</td>
                      <td className="p-4 text-slate-600">{dersAdiBul(o.ders_id)}</td>
                      <td className="p-4 text-slate-600">
                        {o.son_teslim_tarihi
                          ? new Date(o.son_teslim_tarihi).toLocaleString("tr-TR")
                          : "-"}
                      </td>
                      <td className="p-4 font-bold text-blue-700">
                        {teslimler.filter((t) => t.odev_id === o.id).length}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {odevler.length === 0 && (
                <p className="py-6 text-center text-slate-500">
                  Henüz ödev bulunmuyor.
                </p>
              )}
            </div>
          </section>

          {/* ÖDEV TESLİMLERİ */}
          <section id="teslimler" className={`${kart} mb-8 scroll-mt-6`}>
            <h2 className={baslik}>
              <span className="rounded-xl bg-cyan-100 p-3 text-2xl">📑</span>
              Öğrenci Ödev Teslimleri
            </h2>

            <div className="space-y-5">
              {teslimler.map((t) => (
                <div
                  key={t.id}
                  className="rounded-2xl border border-blue-100 bg-gradient-to-br from-white to-blue-50 p-5"
                >
                  <h3 className="text-lg font-bold text-blue-900">
                    {odevBasligiBul(t.odev_id)}
                  </h3>

                  <div className="mt-3 grid gap-2 text-sm text-slate-700 md:grid-cols-2">
                    <p><strong>Öğrenci:</strong> {kullaniciAdi(t.ogrenci_id)}</p>
                    <p>
                      <strong>Ders:</strong>{" "}
                      {dersAdiBul(
                        odevler.find((o) => o.id === t.odev_id)?.ders_id || ""
                      )}
                    </p>
                    <p>
                      <strong>Teslim tarihi:</strong>{" "}
                      {t.teslim_tarihi
                        ? new Date(t.teslim_tarihi).toLocaleString("tr-TR")
                        : "-"}
                    </p>
                  </div>

                  {t.icerik && (
                    <div className="mt-4 rounded-xl border border-blue-100 bg-white p-4 text-slate-700">
                      <strong className="text-blue-900">Öğrenci cevabı:</strong>
                      <p className="mt-2 whitespace-pre-wrap">{t.icerik}</p>
                    </div>
                  )}

                  {t.baglanti && (
                    <p className="mt-4 break-all text-blue-700">
                      <strong>Bağlantı: </strong>
                      <a
                        href={t.baglanti}
                        target="_blank"
                        rel="noreferrer"
                        className="underline"
                      >
                        {t.baglanti}
                      </a>
                    </p>
                  )}

                  {t.dosya_yolu && (
                    <p className="mt-3 break-all text-sm text-slate-600">
                      <strong>Dosya yolu:</strong> {t.dosya_yolu}
                    </p>
                  )}

                  <div className="mt-4 inline-flex rounded-xl bg-blue-100 px-4 py-3 font-bold text-blue-900">
                    Verilen Not: {t.puan === null ? "Henüz not verilmedi" : t.puan}
                  </div>
                </div>
              ))}

              {teslimler.length === 0 && (
                <p className="py-6 text-center text-slate-500">
                  Henüz öğrenci teslimi bulunmuyor.
                </p>
              )}
            </div>
          </section>

          <footer className="pb-6 pt-2 text-center text-sm text-blue-900/70">
            WEB 203 • Üniversite Ders Yönetim Sistemi
          </footer>

        </div>
      </div>
    </main>
  );
}
