// Waktu sholat, daftar sholat sunah, dan pencocokan dengan waktu luang.

export type Times = {
  fajr: number;
  sunrise: number;
  dhuhr: number;
  asr: number;
  maghrib: number;
  isha: number;
};

export type Sunnah = {
  key: string;
  nama: string;
  arab: string;
  icon: string;
  rakaat: string;
  dur: number; // menit yang dibutuhkan
  start: number; // awal waktu (menit sejak 00:00)
  end: number; // akhir waktu
  tipe: string;
  ket: string;
};

export type Slot = { id: number; start_min: number; end_min: number };

export type HasilJadwal = { s: Sunnah; mulai: number | null; slot?: Slot };

export const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

// Perkiraan jika internet mati (Jakarta)
export const FALLBACK: Times = {
  fajr: 4 * 60 + 36,
  sunrise: 5 * 60 + 52,
  dhuhr: 11 * 60 + 56,
  asr: 15 * 60 + 18,
  maghrib: 18 * 60 + 2,
  isha: 19 * 60 + 13,
};
export const JAKARTA = { lat: -6.2088, lon: 106.8456 };

const pad = (n: number) => String(n).padStart(2, '0');

/** menit -> "HH:MM" */
export const fm = (m: number) => {
  const x = ((Math.round(m) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(x / 60))}:${pad(x % 60)}`;
};

const parseHM = (s: string) => {
  const [h, m] = s.slice(0, 5).split(':').map(Number);
  return h * 60 + m;
};

/** Ambil waktu sholat dari Aladhan (metode 20 = Kemenag RI). null jika gagal. */
export async function fetchTimes(lat: number, lon: number): Promise<Times | null> {
  try {
    const d = new Date();
    const tgl = `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
    const res = await fetch(
      `https://api.aladhan.com/v1/timings/${tgl}?latitude=${lat}&longitude=${lon}&method=20`,
    );
    const t = (await res.json()).data.timings;
    return {
      fajr: parseHM(t.Fajr),
      sunrise: parseHM(t.Sunrise),
      dhuhr: parseHM(t.Dhuhr),
      asr: parseHM(t.Asr),
      maghrib: parseHM(t.Maghrib),
      isha: parseHM(t.Isha),
    };
  } catch {
    return null;
  }
}

export function fardhuList(t: Times) {
  return [
    { nama: 'Subuh', t: t.fajr },
    { nama: 'Dzuhur', t: t.dhuhr },
    { nama: 'Ashar', t: t.asr },
    { nama: 'Maghrib', t: t.maghrib },
    { nama: 'Isya', t: t.isha },
  ];
}

/** Sholat fardhu berikutnya + sisa waktu */
export function fardhuBerikut(t: Times, nowMin: number) {
  const list = fardhuList(t);
  const next = list.find((f) => f.t > nowMin) ?? { nama: 'Subuh', t: list[0].t + 1440 };
  const sisa = next.t - nowMin;
  return { ...next, sisaTeks: `${Math.floor(sisa / 60)} jam ${sisa % 60} menit` };
}

export function buildSunnah(t: Times): Sunnah[] {
  const malam = t.fajr + 1440 - t.maghrib;
  const sepertigaAkhir = (t.maghrib + (malam * 2) / 3) % 1440; // dini hari

  const list: Sunnah[] = [
    {
      key: 'tahajud',
      nama: 'Tahajud',
      arab: 'صلاة التهجد',
      icon: '🌙',
      rakaat: '2–12 rakaat',
      dur: 15,
      start: sepertigaAkhir,
      end: t.fajr,
      tipe: 'Sepertiga malam terakhir',
      ket: 'Waktu paling utama untuk berdoa',
    },
    {
      key: 'qabliyah_subuh',
      nama: 'Qabliyah Subuh',
      arab: 'سنة الفجر',
      icon: '🌅',
      rakaat: '2 rakaat',
      dur: 5,
      start: t.fajr,
      end: t.sunrise,
      tipe: 'Muakkad',
      ket: 'Lebih baik dari dunia dan seisinya',
    },
    {
      key: 'dhuha',
      nama: 'Dhuha',
      arab: 'صلاة الضحى',
      icon: '☀️',
      rakaat: '2–12 rakaat',
      dur: 10,
      start: t.sunrise + 15,
      end: t.dhuhr - 10,
      tipe: 'Mustahab',
      ket: 'Pembuka pintu rezeki',
    },
    {
      key: 'qabliyah_dzuhur',
      nama: 'Qabliyah Dzuhur',
      arab: 'سنة الظهر القبلية',
      icon: '🕛',
      rakaat: '2–4 rakaat',
      dur: 8,
      start: t.dhuhr - 30,
      end: t.dhuhr,
      tipe: 'Muakkad',
      ket: 'Sebelum adzan Dzuhur',
    },
    {
      key: 'badiyah_dzuhur',
      nama: "Ba'diyah Dzuhur",
      arab: 'سنة الظهر البعدية',
      icon: '🌤️',
      rakaat: '2–4 rakaat',
      dur: 8,
      start: t.dhuhr + 5,
      end: t.asr,
      tipe: 'Muakkad',
      ket: 'Setelah sholat fardhu Dzuhur',
    },
    {
      key: 'qabliyah_ashar',
      nama: 'Qabliyah Ashar',
      arab: 'سنة العصر',
      icon: '🌇',
      rakaat: '4 rakaat',
      dur: 8,
      start: t.asr - 25,
      end: t.asr,
      tipe: 'Ghairu muakkad',
      ket: 'Dirahmati Allah yang melakukannya',
    },
    {
      key: 'badiyah_maghrib',
      nama: "Ba'diyah Maghrib",
      arab: 'سنة المغرب',
      icon: '🌆',
      rakaat: '2 rakaat',
      dur: 5,
      start: t.maghrib + 5,
      end: t.isha,
      tipe: 'Muakkad',
      ket: 'Segera setelah Maghrib',
    },
    {
      key: 'badiyah_isya',
      nama: "Ba'diyah Isya",
      arab: 'سنة العشاء',
      icon: '🌃',
      rakaat: '2 rakaat',
      dur: 5,
      start: t.isha + 5,
      end: 1439,
      tipe: 'Muakkad',
      ket: 'Setelah sholat fardhu Isya',
    },
    {
      key: 'witir',
      nama: 'Witir',
      arab: 'صلاة الوتر',
      icon: '✨',
      rakaat: '1–11 rakaat',
      dur: 8,
      start: t.isha + 10,
      end: 1439,
      tipe: 'Muakkad',
      ket: 'Penutup sholat malam',
    },
  ];

  return list.map((s) => ({ ...s, end: s.end > s.start ? s.end : s.start + 10 }));
}

/** Cocokkan sunah ke waktu luang (greedy, tidak saling tabrakan) */
export function susunJadwal(sunnah: Sunnah[], slots: Slot[]): HasilJadwal[] {
  const cursor = new Map<number, number>();
  slots.forEach((s) => cursor.set(s.id, s.start_min));

  const hasil: HasilJadwal[] = [];
  const urut = [...sunnah].sort((a, b) => a.start - b.start);

  for (const s of urut) {
    let dapat: { mulai: number; slot: Slot } | null = null;
    for (const slot of slots) {
      const mulai = Math.max(s.start, cursor.get(slot.id)!);
      const batas = Math.min(s.end, slot.end_min);
      if (mulai + s.dur <= batas) {
        dapat = { mulai, slot };
        break;
      }
    }
    if (dapat) {
      cursor.set(dapat.slot.id, dapat.mulai + s.dur + 2);
      hasil.push({ s, mulai: dapat.mulai, slot: dapat.slot });
    } else {
      hasil.push({ s, mulai: null });
    }
  }
  return hasil;
}