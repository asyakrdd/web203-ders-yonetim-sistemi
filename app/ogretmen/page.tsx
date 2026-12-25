
"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function OgretmenPage() {
  const [dersler, setDersler] = useState<any[]>([]);
  const [odevler, setOdevler] = useState<any[]>([]);
  const [teslimler, setTeslimler] = useState<any[]>([]);
  const [ogrenciler, setOgrenciler] = useState<any[]>([]);
  const [dersKayitlari, setDersKayitlari] = useState<any[]>([]);

  const [dersAdi, setDersAdi] = useState("");
  const [aciklama, setAciklama] = useState("");
  const [secilenDers, setSecilenDers] = useState("");
  const [odevBaslik, setOdevBaslik] = useState("");
  const [odevAciklama, setOdevAciklama] = useState("");
  const [sonTeslimTarihi, setSonTeslimTarihi] = useState("");

  const [duzenlenenDersId, setDuzenlenenDersId] = useState("");
  const [duzenlenenDersAdi, setDuzenlenenDersAdi] = useState("");
  const [duzenlenenAciklama, setDuzenlenenAciklama] = useState("");

  const [notlar, setNotlar] = useState<Record<string, string>>({});
  const [mesaj, setMesaj] = useState("");
  const [yukleniyor, setYukleniyor] = useState(true);
  const [kaydediliyor, setKaydediliyor] = useState(false);

  useEffect(() => {
    kontrolEtVeDersleriGetir();
  }, []);

  async function kontrolEtVeDersleriGetir() {
    const { data: oturum } = await supabase.auth.getUser();

    if (!oturum.user) {
      window.location.href = "/";
      return;
    }

    const { data: profil, error } = await supabase
      .from("kullanicilar")
      .select("rol")
      .eq("id", oturum.user.id)
      .single();

    if (error || profil?.rol !== "ogretmen") {
      window.location.href = "/";
      return;
    }

    await dersleriGetir(oturum.user.id);
    setYukleniyor(false);
  }

  async function dersleriGetir(ogretmenId: string) {
    const { data, error } = await supabase
      .from("dersler")
      .select("*")
      .eq("ogretmen_id", ogretmenId)
      .order("ders_adi");

    if (error) {
      setMesaj("Dersler yüklenemedi: " + error.message);
      return;
    }

    const liste = data || [];
    setDersler(liste);

    if (liste.length === 0) {
      setOdevler([]);
      setTeslimler([]);
      setOgrenciler([]);
      setDersKayitlari([]);
      return;
    }

    const dersIdleri = liste.map((d) => d.id);

    const { data: kayitlar, error: kayitHatasi } = await supabase
      .from("kayitlar")
      .select("*")
      .in("ders_id", dersIdleri);

    if (kayitHatasi) {
      setMesaj("Öğrenci kayıtları yüklenemedi: " + kayitHatasi.message);
    } else {
      setDersKayitlari(kayitlar || []);
    }

    await odevleriGetir(liste);
    await ogrenciBilgileriniGetir(
      kayitlar || [],
      teslimler
    );
  }

  async function odevleriGetir(dersListesi: any[]) {
    if (dersListesi.length === 0) {
      setOdevler([]);
      setTeslimler([]);
      return;
    }

    const dersIdleri = dersListesi.map((d) => d.id);

    const { data, error } = await supabase
      .from("odevler")
      .select("*")
      .in("ders_id", dersIdleri)
      .order("son_teslim_tarihi");

    if (error) {
      setMesaj("Ödevler yüklenemedi: " + error.message);
      return;
    }

    const liste = data || [];
    setOdevler(liste);

    await teslimleriGetir(liste);
  }

  async function teslimleriGetir(odevListesi: any[]) {
    if (odevListesi.length === 0) {
      setTeslimler([]);
      await ogrenciBilgileriniGetir(dersKayitlari, []);
      return;
    }

    const odevIdleri = odevListesi.map((o) => o.id);

    const { data, error } = await supabase
      .from("teslimler")
      .select("*")
      .in("odev_id", odevIdleri)
      .order("teslim_tarihi", { ascending: false });

    if (error) {
      setMesaj("Teslimler yüklenemedi: " + error.message);
      return;
    }

    const liste = data || [];
    setTeslimler(liste);

    await ogrenciBilgileriniGetir(dersKayitlari, liste);
  }

  async function ogrenciBilgileriniGetir(
    kayitListesi: any[],
    teslimListesi: any[]
  ) {
    const kayitliOgrenciler = kayitListesi.map(
      (k) => k.ogrenci_id
    );

    const teslimEdenler = teslimListesi.map(
      (t) => t.ogrenci_id
    );

    const ogrenciIdleri = [
      ...new Set([...kayitliOgrenciler, ...teslimEdenler]),
    ];

    if (ogrenciIdleri.length === 0) {
      setOgrenciler([]);
      return;
    }

    const { data, error } = await supabase
      .from("kullanicilar")
      .select("id, ad, soyad, email")
      .in("id", ogrenciIdleri);

    if (error) {
      setMesaj("Öğrenci bilgileri alınamadı: " + error.message);
      return;
    }

    setOgrenciler(data || []);
  }

  async function dersOlustur(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMesaj("");
    setKaydediliyor(true);

    const { data: oturum } = await supabase.auth.getUser();

    if (!oturum.user) {
      window.location.href = "/";
      return;
    }

    const { error } = await supabase.from("dersler").insert({
      ders_adi: dersAdi.trim(),
      aciklama: aciklama.trim(),
      ogretmen_id: oturum.user.id,
    });

    setKaydediliyor(false);

    if (error) {
      setMesaj("Ders oluşturulamadı: " + error.message);
      return;
    }

    setMesaj("Ders başarıyla oluşturuldu!");
    setDersAdi("");
    setAciklama("");

    await dersleriGetir(oturum.user.id);
  }

  function dersDuzenlemeyiBaslat(ders: any) {
    setDuzenlenenDersId(ders.id);
    setDuzenlenenDersAdi(ders.ders_adi);
    setDuzenlenenAciklama(ders.aciklama || "");
    setMesaj("");
  }

  function dersDuzenlemeyiIptalEt() {
    setDuzenlenenDersId("");
    setDuzenlenenDersAdi("");
    setDuzenlenenAciklama("");
  }

  async function dersGuncelle(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMesaj("");

    if (!duzenlenenDersAdi.trim()) {
      setMesaj("Ders adı boş bırakılamaz.");
      return;
    }

    setKaydediliyor(true);

    const { data: oturum } = await supabase.auth.getUser();

    if (!oturum.user) {
      setKaydediliyor(false);
      window.location.href = "/";
      return;
    }

    const { error } = await supabase
      .from("dersler")
      .update({
        ders_adi: duzenlenenDersAdi.trim(),
        aciklama: duzenlenenAciklama.trim(),
      })
      .eq("id", duzenlenenDersId)
      .eq("ogretmen_id", oturum.user.id);

    setKaydediliyor(false);

    if (error) {
      setMesaj("Ders güncellenemedi: " + error.message);
      return;
    }

    setMesaj("Ders başarıyla güncellendi!");
    dersDuzenlemeyiIptalEt();

    await dersleriGetir(oturum.user.id);
  }

  async function odevOlustur(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMesaj("");

    if (!secilenDers || !odevBaslik.trim() || !sonTeslimTarihi) {
      setMesaj("Lütfen gerekli alanları doldurun.");
      return;
    }

    setKaydediliyor(true);

    const { error } = await supabase.from("odevler").insert({
      ders_id: secilenDers,
      baslik: odevBaslik.trim(),
      aciklama: odevAciklama.trim(),
      son_teslim_tarihi: sonTeslimTarihi,
    });

    setKaydediliyor(false);

    if (error) {
      setMesaj("Ödev oluşturulamadı: " + error.message);
      return;
    }

    setMesaj("Ödev başarıyla oluşturuldu!");
    setOdevBaslik("");
    setOdevAciklama("");
    setSonTeslimTarihi("");

    await odevleriGetir(dersler);
  }

  async function notVer(teslimId: string) {
    const girilenNot = notlar[teslimId];

    if (
      girilenNot === undefined ||
      girilenNot.trim() === "" ||
      !Number.isInteger(Number(girilenNot)) ||
      Number(girilenNot) < 0 ||
      Number(girilenNot) > 100
    ) {
      setMesaj("Lütfen 0 ile 100 arasında tam sayı bir not girin.");
      return;
    }

    const { error } = await supabase
      .from("teslimler")
      .update({ puan: Number(girilenNot) })
      .eq("id", teslimId);

    if (error) {
      setMesaj("Not kaydedilemedi: " + error.message);
      return;
    }

    setMesaj("Öğrencinin notu başarıyla kaydedildi!");

    await teslimleriGetir(odevler);
  }

  async function dosyaAc(yol: string) {
    const { data, error } = await supabase.storage
      .from("odev-dosyalari")
      .createSignedUrl(yol, 60);

    if (error || !data?.signedUrl) {
      setMesaj("Dosya açılamadı: " + (error?.message || ""));
      return;
    }

    window.open(data.signedUrl, "_blank");
  }

  async function cikisYap() {
    await supabase.auth.signOut();
    window.location.href = "/";
  }

  function tarihFormatla(tarih: string) {
    return new Date(tarih).toLocaleDateString("tr-TR");
  }

  
if (yukleniyor) {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 via-blue-300 to-blue-700">
      <div className="rounded-2xl bg-white p-8 font-bold text-blue-900 shadow-xl">
        Öğretmen paneli hazırlanıyor...
      </div>
    </main>
  );
}

return (
  <main className="relative min-h-screen overflow-hidden bg-gradient-to-br from-blue-100 via-sky-100 to-blue-300">

    {/* MAVİ DALGALI ARKA PLAN */}
    <div className="pointer-events-none fixed inset-0 overflow-hidden">
      <div className="absolute -top-48 left-1/4 h-[550px] w-[900px] rounded-full border-b-4 border-cyan-300/50 rotate-[-15deg]" />
      <div className="absolute -bottom-64 -left-40 h-[650px] w-[1000px] rounded-full border-t-4 border-blue-400/40 rotate-[-12deg]" />
      <div className="absolute -bottom-72 right-[-150px] h-[600px] w-[1000px] rounded-full border-t-4 border-cyan-300/50 rotate-[10deg]" />
      <div className="absolute right-0 top-0 h-96 w-96 rounded-full bg-blue-400/20 blur-3xl" />
    </div>

    <div className="relative z-10 flex min-h-screen">

      {/* SOL MENÜ */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col justify-between bg-gradient-to-b from-[#06245f] via-[#0750a8] to-[#0879d0] p-6 text-white shadow-2xl">

        <div>
          <div className="mb-8 flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15 text-2xl">
              🎓
            </div>
            <div>
              <h2 className="font-bold leading-tight">
                Üniversite Ders
                <br />
                Yönetim Sistemi
              </h2>
            </div>
          </div>

          <div className="mb-7 border-t border-white/20" />

          <p className="mb-4 text-xs font-bold tracking-widest text-blue-200">
            ÖĞRETMEN MENÜSÜ
          </p>

          <nav className="space-y-2">
            <a href="#ana-sayfa" className="flex items-center gap-3 rounded-xl bg-white/20 px-4 py-3 font-semibold">
              🏠 Ana Sayfa
            </a>
            <a href="#derslerim" className="flex items-center gap-3 rounded-xl px-4 py-3 text-blue-100 transition hover:bg-white/15">
              📚 Derslerim
            </a>
            <a href="#yeni-odev" className="flex items-center gap-3 rounded-xl px-4 py-3 text-blue-100 transition hover:bg-white/15">
              📝 Ödevler
            </a>
            <a href="#ogrenciler" className="flex items-center gap-3 rounded-xl px-4 py-3 text-blue-100 transition hover:bg-white/15">
              👥 Öğrenciler
            </a>
            <a href="#notlandirma" className="flex items-center gap-3 rounded-xl px-4 py-3 text-blue-100 transition hover:bg-white/15">
              📊 Notlandırma
            </a>
          </nav>
        </div>

        <div>
          <div className="mb-5 rounded-2xl border border-white/15 bg-white/10 p-4">
            <div className="mb-2 text-3xl">🏛️</div>
            <p className="text-sm font-semibold">Akademik Yönetim</p>
            <p className="mt-1 text-xs text-blue-100">
              Derslerinizi ve öğrencilerinizi yönetin.
            </p>
          </div>
          <div className="border-t border-white/20 pt-5">
            <p className="text-xs text-blue-200">WEB 203</p>
            <p className="mt-1 text-sm font-semibold">
              Ders Yönetim Sistemi
            </p>
          </div>
        </div>
      </aside>

      {/* ANA İÇERİK */}
      <div className="min-w-0 flex-1 p-4 md:p-8 lg:p-10">

        {/* ÜST BAŞLIK */}
        <header id="ana-sayfa" className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/70 bg-white/75 p-5 shadow-xl shadow-blue-900/5 backdrop-blur-xl md:p-7">
          <div>
            <p className="mb-2 text-sm font-bold tracking-widest text-blue-700">
              AKADEMİK YÖNETİM
            </p>
            <h1 className="text-3xl font-extrabold text-blue-950 md:text-4xl">
              Öğretmen Paneli
            </h1>
            <p className="mt-2 text-slate-500">
              Derslerini, öğrencilerini ve ödevlerini buradan yönet.
            </p>
          </div>

          <button
            onClick={cikisYap}
            className="rounded-xl bg-gradient-to-r from-blue-800 to-blue-600 px-6 py-3 font-bold text-white shadow-lg transition hover:-translate-y-0.5 hover:from-blue-900 hover:to-blue-700"
          >
            ↪ Çıkış Yap
          </button>
        </header>

        {/* İSTATİSTİKLER */}
        <section className="mb-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          <div className="rounded-3xl border border-white bg-gradient-to-br from-white to-blue-100 p-6 shadow-lg">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-700 text-2xl text-white">
              📚
            </div>
            <p className="text-sm font-semibold text-slate-500">Ders Sayısı</p>
            <h2 className="mt-2 text-4xl font-extrabold text-blue-900">
              {dersler.length}
            </h2>
          </div>

          <div className="rounded-3xl border border-white bg-gradient-to-br from-white to-sky-100 p-6 shadow-lg">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-600 text-2xl text-white">
              📝
            </div>
            <p className="text-sm font-semibold text-slate-500">Ödev Sayısı</p>
            <h2 className="mt-2 text-4xl font-extrabold text-blue-900">
              {odevler.length}
            </h2>
          </div>

          <div className="rounded-3xl border border-white bg-gradient-to-br from-white to-indigo-100 p-6 shadow-lg sm:col-span-2 xl:col-span-1">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-700 text-2xl text-white">
              📥
            </div>
            <p className="text-sm font-semibold text-slate-500">Gelen Teslimler</p>
            <h2 className="mt-2 text-4xl font-extrabold text-blue-900">
              {teslimler.length}
            </h2>
          </div>
        </section>

        {/* BİLDİRİM */}
        {mesaj && (
          <div className="mb-7 rounded-2xl border border-blue-200 bg-blue-50 p-4 font-medium text-blue-900 shadow-sm">
            ℹ️ {mesaj}
          </div>
        )}

        {/* YENİ DERS OLUŞTUR */}
        <section className="mb-8 rounded-3xl border border-white/80 bg-white/90 p-6 shadow-xl backdrop-blur md:p-8">
          <div className="mb-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-2xl">
              📚
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-blue-950 md:text-2xl">
                Yeni Ders Oluştur
              </h2>
              <p className="text-sm text-slate-500">
                Öğrencileriniz için yeni bir ders tanımlayın.
              </p>
            </div>
          </div>

          <form onSubmit={dersOlustur} className="space-y-4">
            <input
              value={dersAdi}
              onChange={(e) => setDersAdi(e.target.value)}
              placeholder="Ders adı"
              className="w-full rounded-xl border border-blue-200 bg-blue-50/60 p-4 text-slate-900 outline-none focus:border-blue-500 focus:bg-white"
              required
            />
            <textarea
              value={aciklama}
              onChange={(e) => setAciklama(e.target.value)}
              placeholder="Ders açıklaması"
              rows={3}
              className="w-full rounded-xl border border-blue-200 bg-blue-50/60 p-4 text-slate-900 outline-none focus:border-blue-500 focus:bg-white"
            />
            <button
              disabled={kaydediliyor}
              className="rounded-xl bg-gradient-to-r from-blue-800 to-blue-600 px-7 py-3 font-bold text-white shadow-lg transition hover:from-blue-900 hover:to-blue-700 disabled:opacity-50"
            >
              {kaydediliyor ? "Kaydediliyor..." : "+ Dersi Oluştur"}
            </button>
          </form>
        </section>

        {/* YENİ ÖDEV OLUŞTUR */}
        <section id="yeni-odev" className="mb-8 rounded-3xl border border-white/80 bg-white/90 p-6 shadow-xl backdrop-blur md:p-8">
          <div className="mb-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-2xl">
              📝
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-blue-950 md:text-2xl">
                Yeni Ödev Oluştur
              </h2>
              <p className="text-sm text-slate-500">
                Dersleriniz için ödev ve teslim tarihi belirleyin.
              </p>
            </div>
          </div>

          <form onSubmit={odevOlustur} className="space-y-4">
            <select
              value={secilenDers}
              onChange={(e) => setSecilenDers(e.target.value)}
              className="w-full rounded-xl border border-blue-200 bg-blue-50/60 p-4 text-slate-900 outline-none focus:border-blue-500"
              required
            >
              <option value="">Ders seçiniz</option>
              {dersler.map((ders) => (
                <option key={ders.id} value={ders.id}>
                  {ders.ders_adi}
                </option>
              ))}
            </select>

            <input
              value={odevBaslik}
              onChange={(e) => setOdevBaslik(e.target.value)}
              placeholder="Ödev başlığı"
              className="w-full rounded-xl border border-blue-200 bg-blue-50/60 p-4 text-slate-900 outline-none focus:border-blue-500"
              required
            />

            <textarea
              value={odevAciklama}
              onChange={(e) => setOdevAciklama(e.target.value)}
              placeholder="Ödev açıklaması"
              rows={3}
              className="w-full rounded-xl border border-blue-200 bg-blue-50/60 p-4 text-slate-900 outline-none focus:border-blue-500"
            />

            <input
              type="date"
              value={sonTeslimTarihi}
              onChange={(e) => setSonTeslimTarihi(e.target.value)}
              className="w-full rounded-xl border border-blue-200 bg-blue-50/60 p-4 text-slate-900 outline-none focus:border-blue-500"
              required
            />

            <button
              disabled={kaydediliyor}
              className="rounded-xl bg-gradient-to-r from-blue-800 to-blue-600 px-7 py-3 font-bold text-white shadow-lg transition hover:from-blue-900 hover:to-blue-700 disabled:opacity-50"
            >
              {kaydediliyor ? "Kaydediliyor..." : "+ Ödevi Oluştur"}
            </button>
          </form>
        </section>

        {/* DERSLER VE ÖĞRENCİLER */}
        <section id="derslerim" className="mb-8 rounded-3xl border border-white/80 bg-white/90 p-6 shadow-xl backdrop-blur md:p-8">
          <div className="mb-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-2xl">
              👥
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-blue-950 md:text-2xl">
                Derslerim ve Kayıtlı Öğrenciler
              </h2>
              <p className="text-sm text-slate-500">
                Derslerinizi ve derse katılan öğrencileri görüntüleyin.
              </p>
            </div>
          </div>

          {dersler.length === 0 ? (
            <p className="rounded-xl bg-blue-50 p-5 text-slate-600">
              Henüz dersiniz bulunmuyor.
            </p>
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              {dersler.map((ders) => {
                const buDersinKayitlari = dersKayitlari.filter(
                  (k) => k.ders_id === ders.id
                );

                return (
                  <div key={ders.id} className="rounded-2xl border border-blue-100 bg-gradient-to-br from-white to-blue-50 p-6">
                    <div className="mb-4 flex items-center justify-between">
                      <span className="text-3xl">📘</span>
                      <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800">
                        DERSİM
                      </span>
                    </div>

                    <h3 className="text-xl font-extrabold text-blue-950">
                      {ders.ders_adi}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600">
                      {ders.aciklama || "Ders açıklaması bulunmuyor."}
                    </p>

                    <button
                      type="button"
                      onClick={() => dersDuzenlemeyiBaslat(ders)}
                      className="mt-4 rounded-xl bg-blue-700 px-5 py-3 font-bold text-white transition hover:bg-blue-800"
                    >
                      ✎ Dersi Düzenle
                    </button>

                    {duzenlenenDersId === ders.id && (
                      <form onSubmit={dersGuncelle} className="mt-4 space-y-3 rounded-xl border border-blue-200 bg-white p-4">
                        <h4 className="font-bold text-blue-950">
                          Ders Bilgilerini Düzenle
                        </h4>
                        <input
                          value={duzenlenenDersAdi}
                          onChange={(e) => setDuzenlenenDersAdi(e.target.value)}
                          placeholder="Ders adı"
                          className="w-full rounded-xl border border-blue-200 p-3 text-slate-900"
                          required
                        />
                        <textarea
                          value={duzenlenenAciklama}
                          onChange={(e) => setDuzenlenenAciklama(e.target.value)}
                          placeholder="Ders açıklaması"
                          rows={3}
                          className="w-full rounded-xl border border-blue-200 p-3 text-slate-900"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="submit"
                            disabled={kaydediliyor}
                            className="rounded-xl bg-green-700 px-4 py-2 font-semibold text-white disabled:opacity-50"
                          >
                            {kaydediliyor ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}
                          </button>
                          <button
                            type="button"
                            onClick={dersDuzenlemeyiIptalEt}
                            className="rounded-xl bg-slate-500 px-4 py-2 font-semibold text-white"
                          >
                            İptal
                          </button>
                        </div>
                      </form>
                    )}

                    <div id="ogrenciler" className="mt-6 border-t border-blue-200 pt-5">
                      <p className="mb-3 font-bold text-blue-950">
                        👥 Kayıtlı Öğrenciler ({buDersinKayitlari.length})
                      </p>

                      {buDersinKayitlari.length === 0 ? (
                        <p className="text-sm text-slate-500">
                          Bu derse henüz öğrenci kayıt olmamış.
                        </p>
                      ) : (
                        <ul className="space-y-2">
                          {buDersinKayitlari.map((kayit) => {
                            const ogrenci = ogrenciler.find(
                              (o) => o.id === kayit.ogrenci_id
                            );

                            return (
                              <li key={kayit.id} className="rounded-xl border border-blue-100 bg-white p-3">
                                <p className="font-bold text-blue-950">
                                  👤 {ogrenci
                                    ? `${ogrenci.ad} ${ogrenci.soyad}`
                                    : "Öğrenci"}
                                </p>
                                <p className="mt-1 text-sm text-slate-500">
                                  {ogrenci?.email || "E-posta bilgisi yok"}
                                </p>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* OLUŞTURULAN ÖDEVLER */}
        <section className="mb-8 rounded-3xl border border-white/80 bg-white/90 p-6 shadow-xl backdrop-blur md:p-8">
          <div className="mb-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-2xl">
              📋
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-blue-950 md:text-2xl">
                Oluşturduğum Ödevler
              </h2>
              <p className="text-sm text-slate-500">
                Hazırladığınız ödevleri ve son teslim tarihlerini görüntüleyin.
              </p>
            </div>
          </div>

          {odevler.length === 0 ? (
            <p className="rounded-xl bg-blue-50 p-5 text-slate-600">
              Henüz ödev oluşturulmamış.
            </p>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              {odevler.map((odev) => {
                const ders = dersler.find((d) => d.id === odev.ders_id);

                return (
                  <div key={odev.id} className="rounded-2xl border border-blue-100 bg-gradient-to-br from-white to-blue-50 p-5">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-2xl">📝</span>
                      <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-800">
                        ÖDEV
                      </span>
                    </div>
                    <h3 className="text-lg font-extrabold text-blue-950">
                      {odev.baslik}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600">
                      {odev.aciklama || "Açıklama bulunmuyor."}
                    </p>
                    <p className="mt-4 text-sm font-semibold text-blue-800">
                      📚 Ders: {ders?.ders_adi || "Ders"}
                    </p>
                    <p className="mt-2 text-sm font-semibold text-red-600">
                      📅 Son teslim: {tarihFormatla(odev.son_teslim_tarihi)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* TESLİMLER VE NOTLANDIRMA */}
        <section id="notlandirma" className="mb-8 rounded-3xl border border-white/80 bg-white/90 p-6 shadow-xl backdrop-blur md:p-8">
          <div className="mb-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-2xl">
              📊
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-blue-950 md:text-2xl">
                Öğrenci Ödev Teslimleri ve Notlandırma
              </h2>
              <p className="text-sm text-slate-500">
                Öğrenci cevaplarını inceleyin ve 100 üzerinden not verin.
              </p>
            </div>
          </div>

          {teslimler.length === 0 ? (
            <p className="rounded-xl bg-blue-50 p-5 text-slate-600">
              Henüz teslim edilmiş ödev bulunmuyor.
            </p>
          ) : (
            <div className="space-y-5">
              {teslimler.map((teslim) => {
                const odev = odevler.find((o) => o.id === teslim.odev_id);
                const ogrenci = ogrenciler.find((o) => o.id === teslim.ogrenci_id);

                return (
                  <div key={teslim.id} className="rounded-2xl border border-blue-100 bg-gradient-to-br from-white to-blue-50 p-5 md:p-6">
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-extrabold text-blue-950">
                          👤 {ogrenci
                            ? `${ogrenci.ad} ${ogrenci.soyad}`
                            : "Öğrenci"}
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                          {ogrenci?.email || "E-posta belirtilmemiş"}
                        </p>
                      </div>
                      <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-800">
                        TESLİM EDİLDİ
                      </span>
                    </div>

                    <div className="mb-4 rounded-xl border border-blue-100 bg-white p-4">
                      <p className="font-bold text-blue-900">
                        📝 Ödev: {odev?.baslik || "Ödev"}
                      </p>
                      <p className="mt-2 text-sm text-slate-600">
                        📅 Teslim tarihi: {tarihFormatla(teslim.teslim_tarihi)}
                      </p>
                    </div>

                    <div className="rounded-xl border border-blue-100 bg-white p-4">
                      <p className="font-bold text-blue-950">
                        Öğrencinin cevabı
                      </p>
                      <p className="mt-3 whitespace-pre-wrap text-slate-700">
                        {teslim.icerik || "Metin gönderilmedi."}
                      </p>

                      {teslim.baglanti && (
                        <a
                          href={teslim.baglanti}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-3 block break-all font-semibold text-blue-700 underline"
                        >
                          Gönderilen bağlantıyı aç
                        </a>
                      )}

                      {teslim.dosya_yolu && (
                        <button
                          onClick={() => dosyaAc(teslim.dosya_yolu)}
                          className="mt-4 rounded-xl bg-blue-800 px-5 py-3 font-bold text-white transition hover:bg-blue-900"
                        >
                          📎 Öğrenci Dosyasını Aç
                        </button>
                      )}
                    </div>

                    <div className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50/70 p-4">
                      <p className="mb-3 font-bold text-blue-950">
                        📊 Öğrenci Notu
                      </p>
                      <div className="flex flex-wrap items-center gap-3">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          step="1"
                          value={
                            notlar[teslim.id] ??
                            (teslim.puan === null ? "" : String(teslim.puan))
                          }
                          onChange={(e) =>
                            setNotlar((onceki) => ({
                              ...onceki,
                              [teslim.id]: e.target.value,
                            }))
                          }
                          placeholder="0-100"
                          className="w-32 rounded-xl border border-blue-200 bg-white p-3 text-slate-900 outline-none focus:border-blue-500"
                        />

                        <button
                          onClick={() => notVer(teslim.id)}
                          className="rounded-xl bg-gradient-to-r from-blue-800 to-blue-600 px-5 py-3 font-bold text-white shadow-md transition hover:from-blue-900 hover:to-blue-700"
                        >
                          Notu Kaydet
                        </button>

                        <p className="font-bold text-blue-950">
                          Mevcut Not: {teslim.puan === null
                            ? "Bekliyor"
                            : `${teslim.puan}/100`}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <footer className="rounded-2xl border border-white/70 bg-white/60 p-5 text-center text-sm text-blue-900 backdrop-blur">
          WEB 203 • Üniversite Ders Yönetim Sistemi
        </footer>

      </div>
    </div>
  </main>
);
}
