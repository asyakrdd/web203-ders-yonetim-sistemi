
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
    return <div className="p-10">Yükleniyor...</div>;
  }

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Öğretmen Paneli
            </h1>
            <p className="mt-2 text-slate-600">
              Ders Yönetim Sistemi
            </p>
          </div>

          <button
            onClick={cikisYap}
            className="rounded-lg bg-red-600 px-5 py-3 text-white"
          >
            Çıkış Yap
          </button>
        </header>

        <section className="mb-8 grid gap-5 md:grid-cols-3">
          <div className="rounded-xl bg-white p-6 shadow">
            <p className="font-semibold text-slate-600">Ders Sayısı</p>
            <h2 className="mt-3 text-4xl font-bold text-blue-800">
              {dersler.length}
            </h2>
          </div>

          <div className="rounded-xl bg-white p-6 shadow">
            <p className="font-semibold text-slate-600">Ödev Sayısı</p>
            <h2 className="mt-3 text-4xl font-bold text-blue-800">
              {odevler.length}
            </h2>
          </div>

          <div className="rounded-xl bg-white p-6 shadow">
            <p className="font-semibold text-slate-600">Gelen Teslimler</p>
            <h2 className="mt-3 text-4xl font-bold text-blue-800">
              {teslimler.length}
            </h2>
          </div>
        </section>

        {mesaj && (
          <div className="mb-6 rounded-lg bg-blue-100 p-4 text-blue-900">
            {mesaj}
          </div>
        )}

        <section className="mb-8 rounded-xl bg-white p-6 shadow">
          <h2 className="mb-5 text-xl font-bold text-slate-900">
            Yeni Ders Oluştur
          </h2>

          <form onSubmit={dersOlustur} className="space-y-4">
            <input
              value={dersAdi}
              onChange={(e) => setDersAdi(e.target.value)}
              placeholder="Ders adı"
              className="w-full rounded-lg border p-3 text-slate-900"
              required
            />

            <textarea
              value={aciklama}
              onChange={(e) => setAciklama(e.target.value)}
              placeholder="Ders açıklaması"
              className="w-full rounded-lg border p-3 text-slate-900"
              rows={3}
            />

            <button
              disabled={kaydediliyor}
              className="rounded-lg bg-blue-800 px-6 py-3 text-white"
            >
              Dersi Oluştur
            </button>
          </form>
        </section>

        <section className="mb-8 rounded-xl bg-white p-6 shadow">
          <h2 className="mb-5 text-xl font-bold text-slate-900">
            Yeni Ödev Oluştur
          </h2>

          <form onSubmit={odevOlustur} className="space-y-4">
            <select
              value={secilenDers}
              onChange={(e) => setSecilenDers(e.target.value)}
              className="w-full rounded-lg border bg-white p-3 text-slate-900"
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
              className="w-full rounded-lg border p-3 text-slate-900"
              required
            />

            <textarea
              value={odevAciklama}
              onChange={(e) => setOdevAciklama(e.target.value)}
              placeholder="Ödev açıklaması"
              className="w-full rounded-lg border p-3 text-slate-900"
              rows={3}
            />

            <input
              type="date"
              value={sonTeslimTarihi}
              onChange={(e) => setSonTeslimTarihi(e.target.value)}
              className="w-full rounded-lg border p-3 text-slate-900"
              required
            />

            <button
              disabled={kaydediliyor}
              className="rounded-lg bg-blue-800 px-6 py-3 text-white"
            >
              Ödevi Oluştur
            </button>
          </form>
        </section>

        <section className="mb-8 rounded-xl bg-white p-6 shadow">
          <h2 className="mb-5 text-xl font-bold text-slate-900">
            Derslerim ve Kayıtlı Öğrenciler
          </h2>

          {dersler.length === 0 ? (
            <p className="text-slate-600">Henüz dersiniz bulunmuyor.</p>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {dersler.map((ders) => {
                const buDersinKayitlari = dersKayitlari.filter(
                  (k) => k.ders_id === ders.id
                );

                return (
                  <div
                    key={ders.id}
                    className="rounded-lg border bg-slate-50 p-5"
                  >
                    <h3 className="text-lg font-bold text-slate-900">
                      {ders.ders_adi}
                    </h3>

                    <p className="mt-2 text-slate-600">
                      {ders.aciklama || "Açıklama yok."}
                    </p>

                    <button
                      type="button"
                      onClick={() => dersDuzenlemeyiBaslat(ders)}
                      className="mt-4 rounded-lg bg-amber-500 px-4 py-2 font-semibold text-white hover:bg-amber-600"
                    >
                      Dersi Düzenle
                    </button>

                    {duzenlenenDersId === ders.id && (
                      <form
                        onSubmit={dersGuncelle}
                        className="mt-4 space-y-3 rounded-lg border bg-white p-4"
                      >
                        <h4 className="font-bold text-slate-800">
                          Ders Bilgilerini Düzenle
                        </h4>

                        <input
                          value={duzenlenenDersAdi}
                          onChange={(e) =>
                            setDuzenlenenDersAdi(e.target.value)
                          }
                          placeholder="Ders adı"
                          className="w-full rounded-lg border p-3 text-slate-900"
                          required
                        />

                        <textarea
                          value={duzenlenenAciklama}
                          onChange={(e) =>
                            setDuzenlenenAciklama(e.target.value)
                          }
                          placeholder="Ders açıklaması"
                          className="w-full rounded-lg border p-3 text-slate-900"
                          rows={3}
                        />

                        <div className="flex flex-wrap gap-2">
                          <button
                            type="submit"
                            disabled={kaydediliyor}
                            className="rounded-lg bg-green-700 px-4 py-2 text-white hover:bg-green-800 disabled:opacity-50"
                          >
                            {kaydediliyor ? "Kaydediliyor..." : "Değişiklikleri Kaydet"}
                          </button>

                          <button
                            type="button"
                            onClick={dersDuzenlemeyiIptalEt}
                            className="rounded-lg bg-slate-500 px-4 py-2 text-white hover:bg-slate-600"
                          >
                            İptal
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="mt-4 border-t pt-4">
                      <p className="mb-3 font-bold text-slate-800">
                        Kayıtlı Öğrenciler ({buDersinKayitlari.length})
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
                              <li
                                key={kayit.id}
                                className="rounded-lg bg-white p-3 text-slate-800"
                              >
                                <p className="font-semibold">
                                  {ogrenci
                                    ? `${ogrenci.ad} ${ogrenci.soyad}`
                                    : "Öğrenci"}
                                </p>
                                <p className="text-sm text-slate-500">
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

        <section className="mb-8 rounded-xl bg-white p-6 shadow">
          <h2 className="mb-5 text-xl font-bold text-slate-900">
            Oluşturduğum Ödevler
          </h2>

          {odevler.length === 0 && (
            <p className="text-slate-600">Henüz ödev oluşturulmamış.</p>
          )}

          {odevler.map((odev) => {
            const ders = dersler.find((d) => d.id === odev.ders_id);

            return (
              <div
                key={odev.id}
                className="mb-4 rounded-lg border bg-slate-50 p-5"
              >
                <h3 className="font-bold text-slate-900">
                  {odev.baslik}
                </h3>

                <p className="mt-2 text-slate-600">
                  {odev.aciklama}
                </p>

                <p className="mt-2 text-blue-800">
                  Ders: {ders?.ders_adi}
                </p>

                <p className="mt-1 text-red-700">
                  Son teslim: {tarihFormatla(odev.son_teslim_tarihi)}
                </p>
              </div>
            );
          })}
        </section>

        <section className="rounded-xl bg-white p-6 shadow">
          <h2 className="mb-5 text-xl font-bold text-slate-900">
            Öğrenci Ödev Teslimleri ve Notlandırma
          </h2>

          {teslimler.length === 0 ? (
            <p className="text-slate-600">
              Henüz teslim edilmiş ödev bulunmuyor.
            </p>
          ) : (
            <div className="space-y-5">
              {teslimler.map((teslim) => {
                const odev = odevler.find(
                  (o) => o.id === teslim.odev_id
                );

                const ogrenci = ogrenciler.find(
                  (o) => o.id === teslim.ogrenci_id
                );

                return (
                  <div
                    key={teslim.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-5"
                  >
                    <h3 className="text-lg font-bold text-slate-900">
                      {ogrenci
                        ? `${ogrenci.ad} ${ogrenci.soyad}`
                        : "Öğrenci"}
                    </h3>

                    <p className="mt-2 text-slate-700">
                      E-posta: {ogrenci?.email || "Belirtilmemiş"}
                    </p>

                    <p className="mt-2 font-semibold text-blue-800">
                      Ödev: {odev?.baslik || "Ödev"}
                    </p>

                    <p className="mt-2 text-sm text-slate-600">
                      Teslim tarihi: {tarihFormatla(teslim.teslim_tarihi)}
                    </p>

                    <div className="mt-4 rounded-lg bg-white p-4">
                      <p className="font-bold text-slate-800">
                        Öğrencinin cevabı:
                      </p>

                      <p className="mt-2 whitespace-pre-wrap text-slate-700">
                        {teslim.icerik || "Metin gönderilmedi."}
                      </p>

                      {teslim.baglanti && (
                        <a
                          href={teslim.baglanti}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-3 block break-all text-blue-700 underline"
                        >
                          Gönderilen bağlantıyı aç
                        </a>
                      )}

                      {teslim.dosya_yolu && (
                        <button
                          onClick={() => dosyaAc(teslim.dosya_yolu)}
                          className="mt-3 rounded-lg bg-blue-800 px-4 py-2 text-white"
                        >
                          Öğrenci Dosyasını Aç
                        </button>
                      )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-3">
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
                        className="w-32 rounded-lg border p-3 text-slate-900"
                      />

                      <button
                        onClick={() => notVer(teslim.id)}
                        className="rounded-lg bg-green-700 px-5 py-3 font-semibold text-white hover:bg-green-800"
                      >
                        Notu Kaydet
                      </button>

                      <p className="font-semibold text-slate-800">
                        Mevcut Not:{" "}
                        {teslim.puan === null
                          ? "Bekliyor"
                          : `${teslim.puan}/100`}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
