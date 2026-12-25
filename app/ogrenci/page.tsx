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
      <main className="min-h-screen bg-slate-100 p-10 text-slate-900">
        Yükleniyor...
      </main>
    );
  }

  const kayitliDersler = dersler.filter((ders) =>
    kayitlar.some((kayit) => kayit.ders_id === ders.id)
  );

  const kayitliOlunmayanDersler = dersler.filter(
    (ders) =>
      !kayitlar.some((kayit) => kayit.ders_id === ders.id)
  );

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-6xl">

        <header className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Öğrenci Paneli
            </h1>
            <p className="mt-2 text-slate-600">
              Ders Yönetim Sistemi
            </p>
          </div>

          <button
            onClick={cikisYap}
            className="rounded-lg bg-red-600 px-5 py-3 font-semibold text-white hover:bg-red-700"
          >
            Çıkış Yap
          </button>
        </header>

        <section className="mb-8 grid gap-5 md:grid-cols-3">
          <div className="rounded-xl bg-white p-6 shadow">
            <p className="font-semibold text-slate-600">
              Kayıtlı Olduğum Ders Sayısı
            </p>
            <h2 className="mt-3 text-4xl font-bold text-blue-800">
              {kayitlar.length}
            </h2>
          </div>

          <div className="rounded-xl bg-white p-6 shadow">
            <p className="font-semibold text-slate-600">
              Açık Ders Sayısı
            </p>
            <h2 className="mt-3 text-4xl font-bold text-blue-800">
              {dersler.length}
            </h2>
          </div>

          <div className="rounded-xl bg-white p-6 shadow">
            <p className="font-semibold text-slate-600">
              Teslim Ettiğim Ödev Sayısı
            </p>
            <h2 className="mt-3 text-4xl font-bold text-blue-800">
              {teslimler.length}
            </h2>
          </div>
        </section>

        {mesaj && (
          <div className="mb-6 rounded-lg bg-blue-100 p-4 font-medium text-blue-900">
            {mesaj}
          </div>
        )}

        <section className="mb-8 rounded-xl bg-white p-6 shadow">
          <h2 className="mb-5 text-xl font-bold text-slate-900">
            Açık Dersler
          </h2>

          {kayitliOlunmayanDersler.length === 0 ? (
            <p className="text-slate-600">
              Şu anda kayıt olabileceğiniz yeni ders bulunmuyor.
            </p>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {kayitliOlunmayanDersler.map((ders) => {
                const ogretmen = Array.isArray(ders.kullanicilar)
                  ? ders.kullanicilar[0]
                  : ders.kullanicilar;

                return (
                  <div
                    key={ders.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-5"
                  >
                    <h3 className="text-lg font-bold text-slate-900">
                      {ders.ders_adi}
                    </h3>

                    <p className="mt-2 text-slate-600">
                      {ders.aciklama || "Ders açıklaması bulunmuyor."}
                    </p>

                    <p className="mt-3 text-sm font-medium text-slate-700">
                      Öğretmen: {ogretmen
                        ? `${ogretmen.ad} ${ogretmen.soyad}`
                        : "Belirtilmemiş"}
                    </p>

                    <button
                      onClick={() => derseKayitOl(ders.id)}
                      className="mt-4 rounded-lg bg-blue-800 px-5 py-2 font-semibold text-white hover:bg-blue-900"
                    >
                      Derse Kayıt Ol
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="mb-8 rounded-xl bg-white p-6 shadow">
          <h2 className="mb-5 text-xl font-bold text-slate-900">
            Kayıtlı Olduğum Dersler
          </h2>

          {kayitliDersler.length === 0 ? (
            <p className="text-slate-600">
              Henüz kayıt olduğunuz bir ders bulunmuyor.
            </p>
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {kayitliDersler.map((ders) => (
                <div
                  key={ders.id}
                  className="rounded-xl border border-green-200 bg-green-50 p-5"
                >
                  <h3 className="text-lg font-bold text-slate-900">
                    {ders.ders_adi}
                  </h3>

                  <p className="mt-2 text-slate-700">
                    {ders.aciklama || "Ders açıklaması bulunmuyor."}
                  </p>

                  <p className="mt-3 font-semibold text-green-800">
                    Kayıtlı
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="mb-8 rounded-xl bg-white p-6 shadow">
          <h2 className="mb-5 text-xl font-bold text-slate-900">
            Ödevlerim
          </h2>

          {odevler.length === 0 ? (
            <p className="text-slate-600">
              Kayıtlı olduğunuz derslerde henüz ödev bulunmuyor.
            </p>
          ) : (
            <div className="space-y-6">
              {odevler.map((odev) => {
                const ders = dersler.find(
                  (d) => d.id === odev.ders_id
                );

                const teslim = teslimler.find(
                  (t) => t.odev_id === odev.id
                );

                const gecmisMi =
                  new Date(odev.son_teslim_tarihi) < new Date();

                return (
                  <div
                    key={odev.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-5"
                  >
                    <h3 className="text-xl font-bold text-slate-900">
                      {odev.baslik}
                    </h3>

                    <p className="mt-2 text-slate-600">
                      {odev.aciklama || "Ödev açıklaması bulunmuyor."}
                    </p>

                    <p className="mt-3 text-sm font-semibold text-blue-800">
                      Ders: {ders?.ders_adi || "Ders"}
                    </p>

                    <p className="mt-2 text-sm font-semibold text-red-700">
                      Son teslim tarihi: {tarihFormatla(odev.son_teslim_tarihi)}
                    </p>

                    {teslim ? (
                      <div className="mt-5 rounded-lg border border-green-200 bg-green-50 p-4">
                        <p className="font-bold text-green-800">
                          Ödev teslim edildi.
                        </p>

                        <p className="mt-2 text-slate-700">
                          Teslim tarihi: {tarihFormatla(teslim.teslim_tarihi)}
                        </p>

                        <p className="mt-2 font-semibold text-slate-800">
                          Not: {teslim.puan === null
                            ? "Henüz not verilmedi."
                            : `${teslim.puan} / 100`}
                        </p>

                        {teslim.dosya_yolu && (
                          <button
                            onClick={() => dosyaIndir(teslim.dosya_yolu)}
                            className="mt-3 rounded-lg bg-blue-800 px-4 py-2 text-white"
                          >
                            Dosyamı Görüntüle
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="mt-5 space-y-4 rounded-lg border border-slate-200 bg-white p-4">
                        <h4 className="font-bold text-slate-900">
                          Ödevini Teslim Et
                        </h4>

                        {gecmisMi && (
                          <p className="text-sm font-semibold text-orange-700">
                            Son teslim tarihi geçmiş. Geç teslim yapabilirsiniz.
                          </p>
                        )}

                        <div>
                          <label className="mb-2 block font-semibold text-slate-700">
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
                            className="w-full rounded-lg border border-slate-300 p-3 text-slate-900"
                          />
                        </div>

                        <div>
                          <label className="mb-2 block font-semibold text-slate-700">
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
                            className="w-full rounded-lg border border-slate-300 p-3 text-slate-900"
                          />
                        </div>

                        <div>
                          <label className="mb-2 block font-semibold text-slate-700">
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
                            className="w-full rounded-lg border border-slate-300 p-3 text-slate-800"
                          />
                        </div>

                        <button
                          onClick={() => odevTeslimEt(odev)}
                          disabled={gonderiliyor}
                          className="rounded-lg bg-blue-800 px-6 py-3 font-semibold text-white hover:bg-blue-900 disabled:opacity-50"
                        >
                          {gonderiliyor ? "Gönderiliyor..." : "Ödevi Teslim Et"}
                        </button>
                      </div>
                    )}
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