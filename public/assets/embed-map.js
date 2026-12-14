// Client for the embedded wiki maps (site/map.ts): one Leaflet map per <figure class="embed-map" data-map>.
// CRS.Simple with latlng = game metres (lat = z, lng = x), tiles from /tiles/<world>/ (tools/make-tiles.py).
(() => {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const P = ([x, z]) => L.latLng(z, x);
  const fmt = ([x, z]) => `${Math.round(x)}, ${Math.round(z)}`;

  for (const el of document.querySelectorAll('figure.embed-map[data-map]')) {
    const d = JSON.parse(el.dataset.map);
    const B = L.latLngBounds([0, 0], [d.size, d.size]);
    const map = L.map(el, { crs: L.CRS.Simple, minZoom: -6, maxZoom: 2, zoomSnap: 0.25, maxBounds: B.pad(0.05), scrollWheelZoom: false, attributionControl: false });
    L.tileLayer(`/tiles/${d.world}/{z}/{x}/{y}.jpg`, { tileSize: 256, zoomOffset: 6, minNativeZoom: -6, maxNativeZoom: 0, minZoom: -6, maxZoom: 2, bounds: B, noWrap: true }).addTo(map);
    const structures = L.tileLayer(`/tiles/${d.world}-structures/{z}/{x}/{y}.png`, { tileSize: 256, zoomOffset: 6, minNativeZoom: -3, maxNativeZoom: 0, minZoom: -6, maxZoom: 2, bounds: B, noWrap: true }).addTo(map);
    L.control.layers(null, { '6.1 structures': structures }, { position: 'topright', collapsed: false }).addTo(map);
    map.on('focus click', () => map.scrollWheelZoom.enable());
    map.on('blur mouseout', () => map.scrollWheelZoom.disable());

    const pts = [];
    for (const m of d.marks) {
      const tip = `<b>${esc(m.label)}</b><br><span class="embed-map__xz">${m.pts.map(fmt).join(' → ')}</span>`;
      if (m.kind === 'pin') {
        const icon = L.divIcon({ className: 'embed-map__pin', html: `<span>${esc(m.badge ?? '')}</span>`, iconSize: [22, 22], iconAnchor: [11, 11] });
        L.marker(P(m.pts[0]), { icon, title: m.label }).bindTooltip(tip, { direction: 'top', offset: [0, -10] }).addTo(map);
      } else if (m.kind === 'area') {
        L.rectangle(L.latLngBounds(P(m.pts[0]), P(m.pts[1])), { color: '#fff', weight: 1.5, dashArray: '4 4', fillOpacity: 0.08 }).bindTooltip(tip, { sticky: true }).addTo(map);
      } else {
        L.polyline(m.pts.map(P), { color: '#fff', weight: 2, dashArray: '6 6' }).bindTooltip(tip, { sticky: true }).addTo(map);
      }
      pts.push(...m.pts);
    }

    if (d.view) {
      const [x, z, r] = d.view;
      map.fitBounds(L.latLngBounds(P([x - r, z - r]), P([x + r, z + r])), { animate: false });
    } else if (pts.length) {
      map.fitBounds(L.latLngBounds(pts.map(P)).pad(0.3), { animate: false, maxZoom: -1 });
    } else map.fitBounds(B, { animate: false });

    const coord = L.control({ position: 'bottomleft' });
    coord.onAdd = () => { const c = L.DomUtil.create('div', 'embed-map__coord'); map.on('mousemove', (e) => { c.textContent = fmt([e.latlng.lng, e.latlng.lat]); }); return c; };
    coord.addTo(map);
  }
})();
