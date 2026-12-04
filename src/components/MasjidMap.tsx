import { createElement, useMemo } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { C, RADIUS, SHADOW, SPACE } from '@/constants/palette';
import { fmJarak, type Masjid } from '@/services/masjid';

type Props = {
  lat: number;
  lon: number;
  masjid: Masjid[];
  terpilih?: string | null;
  rute?: [number, number][] | null;
};

// WebView hanya dipakai di HP (Android/iOS), di browser dipakai iframe
const WebView: any = Platform.OS === 'web' ? null : require('react-native-webview').WebView;

function buatHtml({ lat, lon, masjid, terpilih, rute }: Props) {
  const data = {
    lat,
    lon,
    pilih: terpilih ?? null,
    rute: rute ?? null,
    m: masjid.map((x) => ({
      id: x.id,
      lat: x.lat,
      lon: x.lon,
      nama: x.nama,
      jenis: x.jenis,
      jarak: fmJarak(x.jarak),
    })),
  };
  const json = JSON.stringify(data).replace(/</g, '\\u003c');

  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css" />
<style>
  html, body, #map { height: 100%; margin: 0; padding: 0; }
  .pin {
    width: 28px; height: 28px; border-radius: 50%;
    background: #1B5E45; color: #fff; border: 2px solid #C9A24B;
    text-align: center; line-height: 24px; font: 700 13px sans-serif;
    box-shadow: 0 2px 6px rgba(0,0,0,.35);
  }
  .pin.satu { background: #C9A24B; border-color: #1B5E45; }
  .pin.pilih { background: #2563eb; border-color: #fff; transform: scale(1.25); }
  .leaflet-tooltip.lbl {
    background: #fff; border: 1px solid #C9A24B; border-radius: 8px;
    padding: 2px 7px; font: 700 11px sans-serif; color: #0B3D2E;
    box-shadow: 0 1px 4px rgba(0,0,0,.25);
  }
  .leaflet-tooltip.lbl::before { display: none; }
</style>
</head>
<body>
<div id="map"></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"></script>
<script>
  var D = ${json};
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  if (typeof L === 'undefined') {
    document.getElementById('map').innerHTML =
      '<p style="font:14px sans-serif;padding:16px;color:#555">Peta gagal dimuat. Periksa koneksi internet.</p>';
    throw new Error('Leaflet tidak termuat');
  }

  var map = L.map('map').setView([D.lat, D.lon], 15);
  var layerPeta = L.tileLayer(
  'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors',
  }
);

layerPeta.addTo(map);

  // Garis rute (di bawah penanda)
  var garis = null;
  if (D.rute && D.rute.length > 1) {
    garis = L.polyline(D.rute, { color: '#2563eb', weight: 6, opacity: 0.85 }).addTo(map);
  }

  // Posisi pengguna
  L.circleMarker([D.lat, D.lon], {
    radius: 9, color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1
  }).addTo(map).bindPopup('Lokasi Anda');

  var titik = [[D.lat, D.lon]];
  D.m.forEach(function (x, i) {
    var pilih = x.id === D.pilih;
    var kelas = 'pin' + (i === 0 ? ' satu' : '') + (pilih ? ' pilih' : '');
    var icon = L.divIcon({
      className: '',
      html: '<div class="' + kelas + '">' + (i + 1) + '</div>',
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });
    var pendek = x.nama.length > 24 ? x.nama.slice(0, 23) + '…' : x.nama;
    var mk = L.marker([x.lat, x.lon], { icon: icon, zIndexOffset: pilih ? 1000 : 0 })
      .addTo(map)
      .bindPopup('<b>' + esc(x.nama) + '</b><br>' + esc(x.jenis) + ' · ' + esc(x.jarak));
    if (i < 8 || pilih) {
      mk.bindTooltip(esc(pendek), {
        permanent: true,
        direction: 'right',
        offset: [14, 0],
        className: 'lbl'
      });
    }
    titik.push([x.lat, x.lon]);
  });

  if (garis) {
    map.fitBounds(garis.getBounds(), { padding: [30, 30] });
  } else if (titik.length > 1) {
    map.fitBounds(titik, { padding: [30, 30] });
  }
</script>
</body>
</html>`;
}

export default function MasjidMap(props: Props) {
  const html = useMemo(
    () => buatHtml(props),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [props.lat, props.lon, props.masjid, props.terpilih, props.rute],
  );

  return (
    <View style={s.box}>
      {Platform.OS === 'web' ? (
        createElement('iframe', {
          srcDoc: html,
          style: { border: 0, width: '100%', height: '100%' },
        })
      ) : (
        <WebView
          originWhitelist={['*']}
          source={{ html }}
          style={{ flex: 1 }}
          javaScriptEnabled
          domStorageEnabled
          nestedScrollEnabled
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  box: {
    height: 320,
    marginHorizontal: SPACE.lg + SPACE.xs,
    marginBottom: SPACE.md + 2,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: C.gold,
    backgroundColor: C.creamDeep,
    ...SHADOW.card,
  },
});