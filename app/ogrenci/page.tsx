"use client";

import { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function OgrenciPage() { 
  const [dersler, setDersler] = useState<any[]>([]);
  const [kayitlar, setKayitlar] = useState<any[]>([]);
  const [odevler, setOdevler] = useState<any[]>([]);
  const [teslimler, setTeslimler] = useState<any[]>([]);
  const [ogrenciId, setOgrenciId] = useState("");

  const [yukleniyor, setYukleniyor] = useState(true);
  const [mesaj, setMesaj] = useState("");
  const [gonderiliyor, setGonderiliyor] = useState(false);

  const [icerikler, setIcerikler] = useState<Record<string, string>>({});
  const [baglantilar, setBaglantilar] = useState<Record<string, string>>({});
  const [dosyalar, setDosyalar] = useState<Record<string, File | null>>({});
  useEffect(() => {
    baslat();
  }, []);

  async function baslat() {
    const { data: oturum } = await supabase.auth.getUser();

    if (!oturum.user) {
      window.location.href = "/";
      return;
    }

    const aktifOgrenciId = oturum.user.id;

    const { data: profil, error } = await supabase
      .from("kullanicilar")
      .select("rol")
      .eq("id", aktifOgrenciId)
      .single();

    if (error || profil?.rol !== "ogrenci") {
      window.location.href = "/";
      return;
    }

    setOgrenciId(aktifOgrenciId);

    await Promise.all([
      dersleriGetir(),
      kayitlariGetir(aktifOgrenciId),
    ]);

    setYukleniyor(false);
  }

  async function dersleriGetir() {
    const { data, error } = await supabase
      .from("dersler")
      .select(`
        id,
        ders_adi,
        aciklama,
        ogretmen_id,
        kullanicilar (
          ad,
          soyad
        )
      `)
      .order("ders_adi");

    if (error) {
      setMesaj("Dersler yüklenemedi: " + error.message);
      return;
    }

    setDersler(data || []);
  }

  async function kayitlariGetir(id: string) {
    if (!id) {
      setMesaj("Öğrenci kimliği alınamadı. Lütfen tekrar giriş yapın.");
      return;
    }

    const { data, error } = await supabase
      .from("kayitlar")
      .select("id, ders_id")
      .eq("ogrenci_id", id);

    if (error) {
      setMesaj("Kayıtlar yüklenemedi: " + error.message);
      return;
    }

    const liste = data || [];
    setKayitlar(liste);

    await odevleriGetir(liste, id);
  }

  async function odevleriGetir(
    kayitListesi: any[],
    id: string
  ) {
    if (kayitListesi.length === 0) {
      setOdevler([]);
      setTeslimler([]);
      return;
    }

    const dersIdleri = kayitListesi.map((k) => k.ders_id);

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

    await teslimleriGetir(liste, id);
  }

  async function teslimleriGetir(
    odevListesi: any[],
    id: string
  ) {
    if (!id) {
      setMesaj("Öğrenci kimliği alınamadı. Lütfen tekrar giriş yapın.");
      return;
    }

    if (odevListesi.length === 0) {
      setTeslimler([]);
      return;
    }

    const odevIdleri = odevListesi.map((o) => o.id);

    const { data, error } = await supabase
      .from("teslimler")
      .select("*")
      .eq("ogrenci_id", id)
      .in("odev_id", odevIdleri);

    if (error) {
      setMesaj("Teslimler yüklenemedi: " + error.message);
      return;
    }

    setTeslimler(data || []);
  }

  async function derseKayitOl(dersId: string) {
    setMesaj("");

    if (!ogrenciId) {
      setMesaj("Öğrenci bilgisi alınamadı.");
      return;
    }

    const zatenKayitli = kayitlar.some(
      (kayit) => kayit.ders_id === dersId
    );

    if (zatenKayitli) {
      setMesaj("Bu derse zaten kayıtlısınız.");
      return;
    }

    const { error } = await supabase.from("kayitlar").insert({
      ogrenci_id: ogrenciId,
      ders_id: dersId,
    });

    if (error) {
      setMesaj("Kayıt yapılamadı: " + error.message);
      return;
    }

    setMesaj("Derse başarıyla kayıt oldunuz!");
    await kayitlariGetir(ogrenciId);
  }

  async function odevTeslimEt(odev: any) {
    setMesaj("");

    if (!ogrenciId) {
      setMesaj("Öğrenci bilgisi alınamadı. Lütfen tekrar giriş yapın.");
      return;
    }

    const icerik = icerikler[odev.id]?.trim() || "";
    const baglanti = baglantilar[odev.id]?.trim() || "";
    const dosya = dosyalar[odev.id];

    if (!icerik && !baglanti && !dosya) {
      setMesaj("Lütfen ödev metni, bağlantı veya dosya ekleyin.");
      return;
    }

    if (dosya && dosya.size > 10 * 1024 * 1024) {
      setMesaj("Dosya boyutu en fazla 10 MB olabilir.");
      return;
    }

    const dahaOnceGonderildi = teslimler.some(
      (t) => t.odev_id === odev.id
    );

    if (dahaOnceGonderildi) {
      setMesaj("Bu ödevi daha önce teslim ettiniz.");
      return;
    }

    setGonderiliyor(true);

    const dosyaYolu = dosya
      ? `${ogrenciId}/${odev.id}/${Date.now()}-${dosya.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`
      : null;

    const { error: teslimHatasi } = await supabase
      .from("teslimler")
      .insert({
        odev_id: odev.id,
        ogrenci_id: ogrenciId,
        icerik: icerik || null,
        baglanti: baglanti || null,
        dosya_yolu: dosyaYolu,
        teslim_tarihi: new Date().toISOString(),
      });

    if (teslimHatasi) {
      setGonderiliyor(false);
      setMesaj("Ödev gönderilemedi: " + teslimHatasi.message);
      return;
    }

    if (dosya && dosyaYolu) {
      const { error: dosyaHatasi } = await supabase.storage
        .from("odev-dosyalari")
        .upload(dosyaYolu, dosya);

      if (dosyaHatasi) {
        setGonderiliyor(false);
        setMesaj(
          "Teslim kaydı oluşturuldu ancak dosya yüklenemedi: " +
          dosyaHatasi.message
        );

        await teslimleriGetir(odevler, ogrenciId);
        return;
      }
    }

    setGonderiliyor(false);
    setMesaj("Ödeviniz başarıyla teslim edildi!");

    setIcerikler((onceki) => ({
      ...onceki,
      [odev.id]: "",
    }));

    setBaglantilar((onceki) => ({
      ...onceki,
      [odev.id]: "",
    }));

    setDosyalar((onceki) => ({
      ...onceki,
      [odev.id]: null,
    }));

    await teslimleriGetir(odevler, ogrenciId);
  }

  async function cikisYap() {
    await supabase.auth.signOut();
    window.location.href = "/";
  }

  function tarihFormatla(tarih: string) {
    return new Date(tarih).toLocaleDateString("tr-TR");
  }

  function dosyaIndir(yol: string) {
    return supabase.storage
      .from("odev-dosyalari")
      .createSignedUrl(yol, 60)
      .then(({ data, error }) => {
        if (error || !data?.signedUrl) {
          setMesaj("Dosya bağlantısı oluşturulamadı.");
          return;
        }

        window.open(data.signedUrl, "_blank");
      });
  }

 
if (yukleniyor) {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-100 via-blue-200 to-blue-500">
      <div className="rounded-2xl bg-white p-8 text-blue-900 shadow-xl font-bold">
        Öğrenci paneli hazırlanıyor...
      </div>
    </main>
  );
}

const kayitliDersler = dersler.filter((ders) =>
  kayitlar.some((kayit) => kayit.ders_id === ders.id)
);

const kayitliOlunmayanDersler = dersler.filter(
  (ders) => !kayitlar.some((kayit) => kayit.ders_id === ders.id)
);

return (
  <main className="relative min-h-screen overflow-hidden bg-gradient-to-br from-blue-100 via-sky-100 to-blue-300">

    {/* ARKA PLAN DALGALARI */}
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
            ÖĞRENCİ MENÜSÜ
          </p>

          <nav className="space-y-2">
            <a href="#ana-sayfa" className="flex items-center gap-3 rounded-xl bg-white/20 px-4 py-3 font-semibold shadow-inner">
              <span>⌂</span> Ana Sayfa
            </a>

            <a href="#acik-dersler" className="flex items-center gap-3 rounded-xl px-4 py-3 text-blue-100 transition hover:bg-white/15">
              <span>📚</span> Dersler
            </a>

            <a href="#odevlerim" className="flex items-center gap-3 rounded-xl px-4 py-3 text-blue-100 transition hover:bg-white/15">
              <span>📝</span> Ödevler
            </a>

            <a href="#notlarim" className="flex items-center gap-3 rounded-xl px-4 py-3 text-blue-100 transition hover:bg-white/15">
              <span>📊</span> Notlarım
            </a>
          </nav>
        </div>

        <div>
          <div className="mb-5 rounded-2xl border border-white/15 bg-white/10 p-4">
            <div className="mb-2 text-3xl">🏛️</div>
            <p className="text-sm font-semibold">Akademik Başarı</p>
            <p className="mt-1 text-xs text-blue-100">
              Eğitim yolculuğunuzu buradan takip edin.
            </p>
          </div>

          <div className="border-t border-white/20 pt-5">
            <p className="text-xs text-blue-200">
              WEB 203
            </p>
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
              ÖĞRENCİ PORTALI
            </p>
            <h1 className="text-3xl font-extrabold text-blue-950 md:text-4xl">
              Öğrenci Paneli
            </h1>
            <p className="mt-2 text-slate-500">
              Derslerini, ödevlerini ve akademik durumunu takip et.
            </p>
          </div>

          <button
            onClick={cikisYap}
            className="rounded-xl bg-gradient-to-r from-blue-800 to-blue-600 px-6 py-3 font-bold text-white shadow-lg shadow-blue-800/20 transition hover:-translate-y-0.5 hover:from-blue-900 hover:to-blue-700"
          >
            ↪ Çıkış Yap
          </button>
        </header>

        {/* İSTATİSTİK KARTLARI */}
        <section className="mb-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">

          <div className="relative overflow-hidden rounded-3xl border border-white bg-gradient-to-br from-white to-blue-100 p-6 shadow-lg">
            <div className="absolute -right-5 -top-8 text-8xl opacity-10">📚</div>
            <div className="relative">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-700 text-2xl text-white shadow-lg">
                📚
              </div>
              <p className="text-sm font-semibold text-slate-500">
                Kayıtlı Olduğum Ders Sayısı
              </p>
              <h2 className="mt-2 text-4xl font-extrabold text-blue-900">
                {kayitlar.length}
              </h2>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-3xl border border-white bg-gradient-to-br from-white to-sky-100 p-6 shadow-lg">
            <div className="absolute -right-5 -top-8 text-8xl opacity-10">📖</div>
            <div className="relative">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-600 text-2xl text-white shadow-lg">
                📖
              </div>
              <p className="text-sm font-semibold text-slate-500">
                Açık Ders Sayısı
              </p>
              <h2 className="mt-2 text-4xl font-extrabold text-blue-900">
                {dersler.length}
              </h2>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-3xl border border-white bg-gradient-to-br from-white to-indigo-100 p-6 shadow-lg sm:col-span-2 xl:col-span-1">
            <div className="absolute -right-5 -top-8 text-8xl opacity-10">📝</div>
            <div className="relative">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-700 text-2xl text-white shadow-lg">
                ✓
              </div>
              <p className="text-sm font-semibold text-slate-500">
                Teslim Ettiğim Ödev Sayısı
              </p>
              <h2 className="mt-2 text-4xl font-extrabold text-blue-900">
                {teslimler.length}
              </h2>
            </div>
          </div>
        </section>

        {/* BİLDİRİM */}
        {mesaj && (
          <div className="mb-7 rounded-2xl border border-blue-200 bg-blue-50/90 p-4 font-medium text-blue-900 shadow-sm">
            <span className="mr-2">ℹ️</span>
            {mesaj}
          </div>
        )}

        {/* AÇIK DERSLER */}
        <section id="acik-dersler" className="mb-8 rounded-3xl border border-white/80 bg-white/90 p-6 shadow-xl shadow-blue-900/5 backdrop-blur md:p-8">

          <div className="mb-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-100 text-2xl">
              📚
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-blue-950 md:text-2xl">
                Açık Dersler
              </h2>
              <p className="text-sm text-slate-500">
                Katılabileceğin dersleri keşfet.
              </p>
            </div>
          </div>

          {kayitliOlunmayanDersler.length === 0 ? (
            <div className="rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-sky-100 p-8 text-center">
              <div className="mb-3 text-4xl">🎓</div>
              <p className="font-semibold text-blue-900">
                Şu anda kayıt olabileceğiniz yeni ders bulunmuyor.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              {kayitliOlunmayanDersler.map((ders) => {
                const ogretmen = Array.isArray(ders.kullanicilar)
                  ? ders.kullanicilar[0]
                  : ders.kullanicilar;

                return (
                  <div key={ders.id} className="rounded-2xl border border-blue-100 bg-gradient-to-br from-white to-blue-50 p-6 transition hover:-translate-y-1 hover:shadow-lg">
                    <div className="mb-4 flex items-center justify-between">
                      <span className="rounded-xl bg-blue-100 px-3 py-2 text-xl">📘</span>
                      <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-bold text-blue-800">
                        AÇIK DERS
                      </span>
                    </div>

                    <h3 className="text-lg font-extrabold text-blue-950">
                      {ders.ders_adi}
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      {ders.aciklama || "Ders açıklaması bulunmuyor."}
                    </p>

                    <p className="mt-4 text-sm font-semibold text-blue-800">
                      Öğretmen: {ogretmen
                        ? `${ogretmen.ad} ${ogretmen.soyad}`
                        : "Belirtilmemiş"}
                    </p>

                    <button
                      onClick={() => derseKayitOl(ders.id)}
                      className="mt-5 w-full rounded-xl bg-gradient-to-r from-blue-800 to-blue-600 px-5 py-3 font-bold text-white shadow-md transition hover:from-blue-900 hover:to-blue-700"
                    >
                      Derse Kayıt Ol →
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* KAYITLI DERSLER */}
        <section className="mb-8 rounded-3xl border border-white/80 bg-white/90 p-6 shadow-xl shadow-blue-900/5 backdrop-blur md:p-8">

          <div className="mb-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-2xl">
              📖
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-blue-950 md:text-2xl">
                Kayıtlı Olduğum Dersler
              </h2>
              <p className="text-sm text-slate-500">
                Katıldığın dersler burada listelenir.
              </p>
            </div>
          </div>

          {kayitliDersler.length === 0 ? (
            <div className="rounded-2xl bg-blue-50 p-7 text-center text-slate-600">
              Henüz kayıt olduğunuz bir ders bulunmuyor.
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-2">
              {kayitliDersler.map((ders) => (
                <div key={ders.id} className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-6">
                  <div className="mb-4 flex items-center justify-between">
                    <span className="text-3xl">📚</span>
                    <span className="rounded-full border border-green-200 bg-green-50 px-3 py-1 text-xs font-bold text-green-700">
                      ✓ KAYITLI
                    </span>
                  </div>
                  <h3 className="text-lg font-extrabold text-blue-950">
                    {ders.ders_adi}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600">
                    {ders.aciklama || "Ders açıklaması bulunmuyor."}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ÖDEVLER */}
        <section id="odevlerim" className="mb-8 rounded-3xl border border-white/80 bg-white/90 p-6 shadow-xl shadow-blue-900/5 backdrop-blur md:p-8">

          <div className="mb-6 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-2xl">
              📝
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-blue-950 md:text-2xl">
                Ödevlerim
              </h2>
              <p className="text-sm text-slate-500">
                Ödevlerini teslim et ve notlarını takip et.
              </p>
            </div>
          </div>

          {odevler.length === 0 ? (
            <div className="rounded-2xl bg-blue-50 p-7 text-center text-slate-600">
              Kayıtlı olduğunuz derslerde henüz ödev bulunmuyor.
            </div>
          ) : (
            <div className="space-y-6">
              {odevler.map((odev) => {
                const ders = dersler.find((d) => d.id === odev.ders_id);
                const teslim = teslimler.find((t) => t.odev_id === odev.id);
                const gecmisMi = new Date(odev.son_teslim_tarihi) < new Date();

                return (
                  <div key={odev.id} className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm">

                    <div className="bg-gradient-to-r from-[#082d78] to-[#1174c9] p-5 text-white md:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h3 className="text-xl font-extrabold">
                          {odev.baslik}
                        </h3>
                        <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
                          ÖDEV
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-blue-100">
                        {odev.aciklama || "Ödev açıklaması bulunmuyor."}
                      </p>
                    </div>

                    <div className="p-5 md:p-6">
                      <p className="text-sm font-semibold text-blue-800">
                        📚 Ders: {ders?.ders_adi || "Ders"}
                      </p>

                      <p className="mt-3 text-sm font-semibold text-red-600">
                        📅 Son teslim tarihi: {tarihFormatla(odev.son_teslim_tarihi)}
                      </p>

                      {teslim ? (
                        <div id="notlarim" className="mt-6 rounded-2xl border border-green-200 bg-gradient-to-r from-green-50 to-emerald-50 p-5">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="font-extrabold text-green-800">
                              ✓ Ödev teslim edildi
                            </p>
                            <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-800">
                              TAMAMLANDI
                            </span>
                          </div>

                          <p className="mt-3 text-sm text-slate-600">
                            Teslim tarihi: {tarihFormatla(teslim.teslim_tarihi)}
                          </p>

                          <div className="mt-4 rounded-xl border border-white bg-white/80 p-4">
                            <p className="text-sm font-semibold text-slate-500">
                              Ödev Notu
                            </p>
                            <p className="mt-1 text-3xl font-extrabold text-blue-900">
                              {teslim.puan === null ? "—" : `${teslim.puan} / 100`}
                            </p>
                            {teslim.puan === null && (
                              <p className="mt-1 text-xs text-slate-500">
                                Öğretmeniniz henüz not vermedi.
                              </p>
                            )}
                          </div>

                          {teslim.dosya_yolu && (
                            <button
                              onClick={() => dosyaIndir(teslim.dosya_yolu)}
                              className="mt-4 rounded-xl bg-blue-800 px-5 py-3 font-bold text-white transition hover:bg-blue-900"
                            >
                              📎 Dosyamı Görüntüle
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="mt-6 rounded-2xl border border-blue-100 bg-blue-50/70 p-5">
                          <h4 className="mb-4 font-extrabold text-blue-950">
                            Ödevini Teslim Et
                          </h4>

                          {gecmisMi && (
                            <p className="mb-4 rounded-xl bg-orange-50 p-3 text-sm font-semibold text-orange-800">
                              ⚠ Son teslim tarihi geçmiş. Geç teslim yapabilirsiniz.
                            </p>
                          )}

                          <div className="space-y-4">
                            <div>
                              <label className="mb-2 block text-sm font-bold text-slate-700">
                                Ödev Metni
                              </label>
                              <textarea
                                value={icerikler[odev.id] || ""}
                                onChange={(e) =>
                                  setIcerikler((onceki) => ({
                                    ...onceki,
                                    [odev.id]: e.target.value,
                                  }))
                                }
                                rows={4}
                                placeholder="Ödevinizi buraya yazabilirsiniz."
                                className="w-full rounded-xl border border-blue-200 bg-white p-4 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                              />
                            </div>

                            <div>
                              <label className="mb-2 block text-sm font-bold text-slate-700">
                                Ödev Bağlantısı
                              </label>
                              <input
                                type="url"
                                value={baglantilar[odev.id] || ""}
                                onChange={(e) =>
                                  setBaglantilar((onceki) => ({
                                    ...onceki,
                                    [odev.id]: e.target.value,
                                  }))
                                }
                                placeholder="https://..."
                                className="w-full rounded-xl border border-blue-200 bg-white p-4 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                              />
                            </div>

                            <div>
                              <label className="mb-2 block text-sm font-bold text-slate-700">
                                Dosya Yükle (En fazla 10 MB)
                              </label>
                              <input
                                type="file"
                                accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                                onChange={(e) =>
                                  setDosyalar((onceki) => ({
                                    ...onceki,
                                    [odev.id]: e.target.files?.[0] || null,
                                  }))
                                }
                                className="w-full rounded-xl border border-blue-200 bg-white p-3 text-slate-800"
                              />
                            </div>

                            <button
                              onClick={() => odevTeslimEt(odev)}
                              disabled={gonderiliyor}
                              className="w-full rounded-xl bg-gradient-to-r from-blue-800 to-blue-600 px-6 py-4 font-bold text-white shadow-lg transition hover:from-blue-900 hover:to-blue-700 disabled:opacity-50 md:w-auto"
                            >
                              {gonderiliyor ? "Gönderiliyor..." : "Ödevi Teslim Et →"}
                            </button>
                          </div>
                        </div>
                      )}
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