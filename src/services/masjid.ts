// Cari masjid terdekat (OpenStreetMap) + foto + waktu tempuh.

import { tabelWaktu, type Waktu } from '@/services/rute';

export type Masjid = {
  id: string;
  nama: string;
  jenis: string;
  lat: number;
  lon: number;
  jarak: number; // garis lurus (meter)
  foto?: string | null;
  // undefined = sedang dihitung, null = gagal (pakai perkiraan)
  mobil?: Waktu | null;
  jalan?: Waktu | null;
};

const ENDPOINTS = [
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass-api.de/api/interpreter',
];

export function jarakMeter(aLat: number, aLon: number, bLat: number, bLon: number) {
  const R = 6371000;
  const rad = (x: number) => (x * Math.PI) / 180;
  const dLat = rad(bLat - aLat);
  const dLon = rad(bLon - aLon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const fmJarak = (m: number) =>
  m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`;

const tentukanJenis = (nama: string, tags?: any) => {
  if (
    /mushol|musholla|musala|mushala|musalla|langgar|surau/i.test(nama) ||
    tags?.amenity === 'prayer_room'
  ) {
    return 'Musholla';
  }

  if (
    /masjid|mosque/i.test(nama) ||
    tags?.building === 'mosque' ||
    (tags?.amenity === 'place_of_worship' &&
      /muslim|islam/i.test(tags?.religion ?? ''))
  ) {
    return 'Masjid';
  }

  return 'Tempat ibadah';
};

const TANPA_NAMA = 'Tempat ibadah (tanpa nama)';

function fotoDariTag(tags: any): string | null {
  const img = tags?.image;
  if (typeof img === 'string' && /^https?:\/\//i.test(img)) return img;
  const wc = tags?.wikimedia_commons;
  if (typeof wc === 'string' && /^File:/i.test(wc)) {
    return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(
      wc.replace(/^File:/i, ''),
    )}?width=600`;
  }
  return null;
}

/* ---------- Sumber 1: Overpass ---------- */
async function tanyaOverpass(query: string): Promise<any> {
  let terakhir: unknown;
  for (const url of ENDPOINTS) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 40000);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'data=' + encodeURIComponent(query),
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error('Overpass HTTP ' + res.status);
      return await res.json();
    } catch (e) {
      terakhir = e;
    } finally {
      clearTimeout(timer);
    }
  }
  throw terakhir;
}


async function dariOverpass(
  lat: number,
  lon: number,
  radius: number,
): Promise<Masjid[]> {
  const q = `
    [out:json][timeout:25];
    (
      nwr["amenity"="place_of_worship"]["religion"~"muslim|islam",i]
        (around:${radius},${lat},${lon});
      nwr["building"="mosque"]
        (around:${radius},${lat},${lon});
      nwr["name"~"masjid|musholla|musala|langgar|surau|mosque",i]
        (around:${radius},${lat},${lon});
    );
    out center 500;
  `;

  const json = await tanyaOverpass(q);

  return (json.elements ?? [])
    .map((el: any): Masjid | null => {
      const la = el.lat ?? el.center?.lat;
      const lo = el.lon ?? el.center?.lon;

      if (la == null || lo == null) return null;

      const nama: string =
        el.tags?.name ||
        el.tags?.['name:id'] ||
        TANPA_NAMA;

      return {
        id: `${el.type}-${el.id}`,
        nama,
       jenis: tentukanJenis(nama, el.tags),
        lat: Number(la),
        lon: Number(lo),
        jarak: jarakMeter(lat, lon, Number(la), Number(lo)),
        foto: fotoDariTag(el.tags),
      };
    })
    .filter(Boolean) as Masjid[];
}


/* ---------- Sumber 2 (cadangan): Nominatim ---------- */
async function dariNominatim(lat: number, lon: number, radius: number): Promise<Masjid[]> {
  const dLat = radius / 111000;
  const dLon = radius / (111000 * Math.cos((lat * Math.PI) / 180));
  const viewbox = `${lon - dLon},${lat + dLat},${lon + dLon},${lat - dLat}`;

  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?q=masjid&format=jsonv2&limit=40&bounded=1&accept-language=id&viewbox=${viewbox}`,
  );
  if (!res.ok) throw new Error('Nominatim HTTP ' + res.status);
  const arr = await res.json();

  return arr.map((el: any): Masjid => {
    const la = parseFloat(el.lat);
    const lo = parseFloat(el.lon);
    const nama: string = el.name || String(el.display_name ?? '').split(',')[0] || 'Masjid';
    return {
      id: `nom-${el.place_id}`,
      nama,
      jenis: tentukanJenis(nama),
      lat: la,
      lon: lo,
      jarak: jarakMeter(lat, lon, la, lo),
      foto: null,
    };
  });
}

export async function ambilMasjid(
  lat: number,
  lon: number,
  radius: number,
): Promise<Masjid[]> {
  let hasil: Masjid[] = [];

  try {
    // Sumber utama: Overpass
    hasil = await dariOverpass(lat, lon, radius);
    console.log('Data masjid dari Overpass:', hasil.length);
  } catch (error) {
    console.warn('Overpass gagal, mencoba Nominatim:', error);

    try {
      // Sumber cadangan: Nominatim
      hasil = await dariNominatim(lat, lon, radius);
      console.log('Data masjid dari Nominatim:', hasil.length);
    } catch (errorCadangan) {
      console.error('Nominatim juga gagal:', errorCadangan);

      throw new Error(
        'Gagal mengambil data masjid. Periksa koneksi internet dan coba lagi.',
      );
    }
  }

  hasil.sort((a, b) => a.jarak - b.jarak);

  const bernama = hasil.filter(
    (m) => m.nama !== TANPA_NAMA,
  );

  const dipakai = bernama.length >= 5 ? bernama : hasil;

    return dipakai.slice(0, 40);
}

/* ---------- Foto dari Wikipedia (untuk masjid terkenal) ---------- */
async function fotoWiki(m: Masjid): Promise<string | null> {
  const url =
    `https://id.wikipedia.org/w/api.php?action=query&generator=geosearch` +
    `&ggscoord=${m.lat}%7C${m.lon}&ggsradius=250&ggslimit=5` +
    `&prop=pageimages&piprop=thumbnail&pithumbsize=600&format=json&origin=*`;
  const res = await fetch(url);
  const j = await res.json();
  const halaman: any[] = Object.values(j.query?.pages ?? {});
  const cocok = halaman.find((p) => p.thumbnail?.source && /masjid|mosque|mushol/i.test(p.title));
  return cocok?.thumbnail?.source ?? null;
}

/* ---------- Langkah 2: tambah waktu tempuh, foto, urut ulang ---------- */
export async function perkayaMasjid(lat: number, lon: number, list: Masjid[]): Promise<Masjid[]> {
  const tujuan = list.map((m) => ({ lat: m.lat, lon: m.lon }));
  const dari = { lat, lon };

  const [mobil, jalan, foto] = await Promise.all([
    tabelWaktu(dari, tujuan, 'mobil').catch(() => null),
    tabelWaktu(dari, tujuan, 'jalan').catch(() => null),
    Promise.all(list.map((m) => (m.foto ? m.foto : fotoWiki(m).catch(() => null)))),
  ]);

  const hasil = list.map((m, i) => ({
    ...m,
    mobil: mobil?.[i] ?? null,
    jalan: jalan?.[i] ?? null,
    foto: foto[i] ?? null,
  }));

  // urut dari terdekat (jarak lewat jalan) sampai terjauh
  return hasil.sort(
    (a, b) => (a.mobil?.meter || a.jarak * 1.35) - (b.mobil?.meter || b.jarak * 1.35),
  );
}