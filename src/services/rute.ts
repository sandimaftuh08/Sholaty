
// Rute dan waktu tempuh menggunakan OpenStreetMap OSRM.

export type Mode = 'mobil' | 'jalan';
export type Waktu = { detik: number; meter: number };
export type Titik = { lat: number; lon: number };

const BASE: Record<Mode, string> = {
  mobil: 'https://routing.openstreetmap.de/routed-car',
  jalan: 'https://routing.openstreetmap.de/routed-foot',
};

const PROFILE: Record<Mode, string> = {
  mobil: 'driving',
  jalan: 'driving',
};

export function fmDurasi(detik: number) {
  const menit = Math.max(1, Math.round(detik / 60));

  if (menit < 60) return `${menit} menit`;

  const jam = Math.floor(menit / 60);
  const sisa = menit % 60;

  return sisa ? `${jam} jam ${sisa} menit` : `${jam} jam`;
}

async function ambilJson(url: string, ms = 20000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);

  try {
    const res = await fetch(url, { signal: ctrl.signal });

    if (!res.ok) {
      throw new Error(`Server rute gagal: HTTP ${res.status}`);
    }

    const json = await res.json();

    if (json.code && json.code !== 'Ok') {
      throw new Error(json.message || 'Rute tidak ditemukan');
    }

    return json;
  } finally {
    clearTimeout(timer);
  }
}

export async function tabelWaktu(
  dari: Titik,
  tujuan: Titik[],
  mode: Mode,
): Promise<(Waktu | null)[]> {
  if (!tujuan.length) return [];

  const koordinat = [dari, ...tujuan]
    .map((c) => `${c.lon},${c.lat}`)
    .join(';');

  const j = await ambilJson(
    `${BASE[mode]}/table/v1/${PROFILE[mode]}/${koordinat}?sources=0&annotations=duration,distance`,
  );

  const durasi = j.durations?.[0];
  const jarak = j.distances?.[0];

  return tujuan.map((_, i) =>
    durasi?.[i + 1] != null
      ? {
          detik: durasi[i + 1],
          meter: jarak?.[i + 1] ?? 0,
        }
      : null,
  );
}

export async function ambilRute(
  dari: Titik,
  ke: Titik,
  mode: Mode,
) {
  const koordinat =
    `${dari.lon},${dari.lat};${ke.lon},${ke.lat}`;

  const j = await ambilJson(
    `${BASE[mode]}/route/v1/${PROFILE[mode]}/${koordinat}?overview=full&geometries=geojson`,
  );

  const r = j.routes?.[0];

  if (!r) {
    throw new Error('Rute tidak ditemukan');
  }

  return {
    garis: r.geometry.coordinates.map(
      ([lon, lat]: [number, number]) => [lat, lon],
    ) as [number, number][],
    detik: r.duration as number,
    meter: r.distance as number,
  };
}
