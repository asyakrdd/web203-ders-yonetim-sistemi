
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
  teslimSonuc
] = await Promise.all([
  supabase.from("kullanicilar").select("*").order("ad"),
  supabase.from("dersler").select("*").order("ders_adi"),
  supabase.from("kayitlar").select("*"),
  supabase.from("odevler").select("*").order("son_teslim_tarihi"),
  supabase.from("teslimler").select("*").order("teslim_tarihi", { ascending: false })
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
    }

    setYukleniyor(false);
  }

  async function rolDegistir(kullaniciId: string, yeniRol: string) {
    const onay = window.confirm(
      "Kullanıcının rolünü değiştirmek istiyor musunuz?"
    );

    if (!onay) return;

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
      ogretmen_id: ogretmenId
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
      ders_id: kayitDersId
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
    const onay = window.confirm(
      "Öğrencinin bu dersteki kaydını silmek istiyor musunuz?"
    );

    if (!onay) return;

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
    return kisi ? `${kisi.ad || ""} ${kisi.soyad || ""}`.trim() : "Bilinmiyor";
  }

  function dersAdiBul(id: string) {
  return dersler.find((d) => d.id === id)?.ders_adi || "Bilinmiyor";
}

function odevBasligiBul(id: string) {
  return odevler.find((o) => o.id === id)?.baslik || "Bilinmiyor";
}

  if (yukleniyor) {
    return (
      <div className="min-h-screen bg-slate-700 p-10 text-white">
        Yükleniyor...
      </div>
    );
  }

  const ogrenciler = kullanicilar.filter((k) => k.rol === "ogrenci");
  const ogretmenler = kullanicilar.filter((k) => k.rol === "ogretmen");

  return (
    <main className="min-h-screen bg-slate-700 p-8">
      <div className="mx-auto max-w-6xl">

        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">
              Yönetici Paneli
            </h1>
            <p className="mt-2 text-slate-200">
              Ders Yönetim Sistemi
            </p>
          </div>

          <button
            onClick={cikisYap}
            className="rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800"
          >
            Çıkış Yap
          </button>
        </div>

        <div className="mb-6 grid gap-5 md:grid-cols-4">
          <div className="rounded-xl bg-white p-6 shadow">
            <p className="font-bold text-[#142B52]">Toplam Kullanıcı</p>
            <h2 className="mt-2 text-3xl font-bold text-[#142B52]">
              {kullanicilar.length}
            </h2>
          </div>

          <div className="rounded-xl bg-white p-6 shadow">
            <p className="font-bold text-[#142B52]">Öğrenci Sayısı</p>
            <h2 className="mt-2 text-3xl font-bold text-[#142B52]">
              {ogrenciler.length}
            </h2>
          </div>

          <div className="rounded-xl bg-white p-6 shadow">
            <p className="font-bold text-[#142B52]">Öğretmen Sayısı</p>
            <h2 className="mt-2 text-3xl font-bold text-[#142B52]">
              {ogretmenler.length}
            </h2>
          </div>

          <div className="rounded-xl bg-white p-6 shadow">
            <p className="font-bold text-[#142B52]">Toplam Ders</p>
            <h2 className="mt-2 text-3xl font-bold text-[#142B52]">
              {dersler.length}
            </h2>
          </div>
        </div>

        <section className="mb-8 rounded-xl bg-white p-6 shadow">
          <h2 className="mb-5 text-xl font-bold text-[#142B52]">
            Yeni Ders Oluştur ve Öğretmen Ata
          </h2>

          <form onSubmit={dersOlustur} className="space-y-4">
            <input
              value={dersAdi}
              onChange={(e) => setDersAdi(e.target.value)}
              placeholder="Ders adı"
              required
              className="w-full rounded-lg border p-3 text-slate-900"
            />

            <textarea
              value={aciklama}
              onChange={(e) => setAciklama(e.target.value)}
              placeholder="Ders açıklaması"
              className="w-full rounded-lg border p-3 text-slate-900"
            />

            <select
              value={ogretmenId}
              onChange={(e) => setOgretmenId(e.target.value)}
              required
              className="w-full rounded-lg border bg-white p-3 text-slate-900"
            >
              <option value="">Öğretmen seçin</option>
              {ogretmenler.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.ad} {o.soyad} - {o.email}
                </option>
              ))}
            </select>

            <button
              type="submit"
              className="rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white hover:bg-blue-800"
            >
              Dersi Oluştur
            </button>
          </form>
        </section>

        <section className="mb-8 rounded-xl bg-white p-6 shadow">
          <h2 className="mb-5 text-xl font-bold text-[#142B52]">
            Öğrenciyi Derse Kaydet
          </h2>

          <form onSubmit={ogrenciKaydet} className="space-y-4">
            <select
              value={ogrenciId}
              onChange={(e) => setOgrenciId(e.target.value)}
              required
              className="w-full rounded-lg border bg-white p-3 text-slate-900"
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
              className="w-full rounded-lg border bg-white p-3 text-slate-900"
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
              className="rounded-lg bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800"
            >
              Öğrenciyi Derse Kaydet
            </button>
          </form>
        </section>

        <section className="mb-8 rounded-xl bg-white p-6 shadow">
          <h2 className="mb-5 text-xl font-bold text-[#142B52]">
            Ders Listesi
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b text-slate-700">
                  <th className="p-3">Ders</th>
                  <th className="p-3">Açıklama</th>
                  <th className="p-3">Öğretmen</th>
                </tr>
              </thead>
              <tbody>
                {dersler.map((d) => (
                  <tr key={d.id} className="border-b">
                    <td className="p-3 font-semibold text-slate-900">
                      {d.ders_adi}
                    </td>
                    <td className="p-3 text-slate-800">
                      {d.aciklama || "-"}
                    </td>
                    <td className="p-3 text-slate-800">
                      {kullaniciAdi(d.ogretmen_id)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {dersler.length === 0 && (
              <p className="py-4 text-slate-600">Henüz ders oluşturulmamış.</p>
            )}
          </div>
        </section>

        <section className="mb-8 rounded-xl bg-white p-6 shadow">
          <h2 className="mb-5 text-xl font-bold text-[#142B52]">
            Öğrenci Ders Kayıtları
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b text-slate-700">
                  <th className="p-3">Öğrenci</th>
                  <th className="p-3">Ders</th>
                  <th className="p-3">İşlem</th>
                </tr>
              </thead>
              <tbody>
                {kayitlar.map((k) => (
                  <tr key={k.id} className="border-b">
                    <td className="p-3 font-semibold text-slate-900">
                      {kullaniciAdi(k.ogrenci_id)}
                    </td>
                    <td className="p-3 text-slate-800">
                      {dersAdiBul(k.ders_id)}
                    </td>
                    <td className="p-3">
                      <button
                        onClick={() => kayitSil(k.id)}
                        className="rounded-lg bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700"
                      >
                        Kaydı Sil
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {kayitlar.length === 0 && (
              <p className="py-4 text-slate-600">Henüz öğrenci kaydı yok.</p>
            )}
          </div>
        </section>

        <section className="rounded-xl bg-white p-6 shadow">
          <h2 className="mb-5 text-xl font-bold text-[#142B52]">
            Kullanıcı Yönetimi
          </h2>
          </section>

         
<section className="mb-8 rounded-xl bg-white p-6 shadow">
  <h2 className="mb-5 text-xl font-bold text-[#142B52]">
    Ödev Yönetimi
  </h2>

  <div className="overflow-x-auto">
    <table className="w-full text-left">
      <thead>
        <tr className="border-b text-slate-700">
          <th className="p-3">Ödev</th>
          <th className="p-3">Ders</th>
          <th className="p-3">Son Teslim</th>
          <th className="p-3">Teslim Sayısı</th>
        </tr>
      </thead>
      <tbody>
        {odevler.map((o) => (
          <tr key={o.id} className="border-b">
            <td className="p-3 font-semibold text-slate-900">
              {o.baslik}
            </td>
            <td className="p-3 text-slate-800">
              {dersAdiBul(o.ders_id)}
            </td>
            <td className="p-3 text-slate-800">
              {o.son_teslim_tarihi
                ? new Date(o.son_teslim_tarihi).toLocaleString("tr-TR")
                : "-"}
            </td>
            <td className="p-3 font-semibold text-slate-900">
              {teslimler.filter((t) => t.odev_id === o.id).length}
            </td>
          </tr>
        ))}
      </tbody>
    </table>

    {odevler.length === 0 && (
      <p className="py-4 text-slate-600">Henüz ödev bulunmuyor.</p>
    )}
  </div>
</section>

<section className="mb-8 rounded-xl bg-white p-6 shadow">
  <h2 className="mb-5 text-xl font-bold text-[#142B52]">
    Öğrenci Ödev Teslimleri
  </h2>

  <div className="space-y-4">
    {teslimler.map((t) => (
      <div key={t.id} className="rounded-lg border border-slate-200 p-5">
        <h3 className="font-bold text-lg text-[#142B52]">
          { odevBasligiBul(t.odev_id)}
        </h3>

        <p className="mt-2 text-slate-700">
          <strong>Öğrenci:</strong> {kullaniciAdi(t.ogrenci_id)}
        </p>

        <p className="mt-1 text-slate-700">
          <strong>Ders:</strong>{" "}
          {dersAdiBul(
            odevler.find((o) => o.id === t.odev_id)?.ders_id || ""
          )}
        </p>

        <p className="mt-1 text-slate-700">
          <strong>Teslim tarihi:</strong>{" "}
          {t.teslim_tarihi
            ? new Date(t.teslim_tarihi).toLocaleString("tr-TR")
            : "-"}
        </p>

        {t.icerik && (
          <div className="mt-3 rounded-lg bg-slate-50 p-3 text-slate-800">
            <strong>Öğrenci cevabı:</strong>
            <p className="mt-2 whitespace-pre-wrap">{t.icerik}</p>
          </div>
        )}

        {t.baglanti && (
          <p className="mt-3 break-all text-blue-700">
            <strong>Bağlantı:</strong>{" "}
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
          <p className="mt-3 break-all text-slate-700">
            <strong>Dosya yolu:</strong> {t.dosya_yolu}
          </p>
        )}

        <p className="mt-3 font-bold text-[#142B52]">
          Verilen Not: {t.puan === null ? "Henüz not verilmedi" : t.puan}
        </p>
      </div>
    ))}

    {teslimler.length === 0 && (
      <p className="py-4 text-slate-600">
        Henüz öğrenci teslimi bulunmuyor.
      </p>
    )}
  </div>
</section>


      </div>
    </main>
  );
}
