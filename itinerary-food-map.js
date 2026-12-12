'use strict';

(() => {
  const viewers = new Set();
  const toggles = [...document.querySelectorAll('[data-dining-toggle]')];
  let enabled = toggles[0]?.checked ?? true;
  let records;
  let failed = false;

  function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function safeLink(label, value) {
    const url = new URL(value, document.baseURI);
    if (!['http:', 'https:'].includes(url.protocol)) return node('span', label);
    const anchor = node('a', label);
    anchor.href = url.href;
    return anchor;
  }

  function validate(data) {
    if (!Array.isArray(data) || !data.length) throw new Error('Missing dining records');
    const ids = new Set();
    for (const row of data) {
      const position = row?.map;
      if (!row || !['id', 'food', 'name', 'chinese', 'amap', 'schedule', 'status'].every(key => typeof row[key] === 'string' && row[key])
        || ![13, 14, 15, 16, 17].includes(Number(row.day)) || ids.has(row.id)
        || !position || typeof position.venueId !== 'string' || !position.venueId || typeof position.label !== 'string'
        || !['poi', 'building', 'area'].includes(position.precision) || position.coordinateSystem !== 'WGS84'
        || !Number.isFinite(position.lat) || !Number.isFinite(position.lng)
        || Math.abs(position.lat) > 90 || Math.abs(position.lng) > 180) throw new Error('Invalid dining record');
      ids.add(row.id);
    }
    return data;
  }

  const ready = fetch('assets/food/dining-sources.json').then(response => {
    if (!response.ok) throw new Error(`Dining data ${response.status}`);
    return response.json();
  }).then(validate).then(data => { records = data; }, () => { failed = true; });

  for (const toggle of toggles) toggle.addEventListener('change', () => {
    enabled = toggle.checked;
    for (const control of toggles) control.checked = enabled;
    for (const viewer of viewers) viewer.refresh();
  });

  function create(map, { panel, onChange } = {}) {
    const layer = L.featureGroup().addTo(map);
    let selectedDay = 0;
    let groups = [];
    const pins = new Map();

    function selectedRecords() {
      return (records ?? []).filter(row => !selectedDay || Number(row.day) === selectedDay);
    }

    function popup(group) {
      const content = node('div', '', 'itinerary-food-popup');
      content.append(node('strong', group.position.label));
      content.append(node('p', group.position.note || (group.position.precision === 'poi' ? '식당 위치 기준' : '건물 위치 기준'), 'itinerary-food-position'));
      const branches = new Map();
      for (const row of group.rows) {
        if (!branches.has(row.chinese)) branches.set(row.chinese, []);
        branches.get(row.chinese).push(row);
      }
      for (const branchRows of branches.values()) {
        const first = branchRows[0];
        const section = node('section', '', 'itinerary-food-branch');
        section.append(node('strong', first.name), node('p', first.chinese, 'itinerary-food-chinese'));
        for (const row of branchRows) {
          section.append(safeLink(`12.${row.day} · ${row.food} · ${row.meal}`, `food.html#dish-${row.id}`));
          section.append(node('p', row.status, 'itinerary-food-warning'));
        }
        const links = node('div', '', 'itinerary-food-popup-links');
        links.append(safeLink('고덕지도', first.amap));
        for (const row of branchRows.filter((row, index, all) => all.findIndex(item => item.day === row.day) === index)) {
          links.append(safeLink(`12.${row.day} 일정`, `itinerary.html?day=${row.day}#${row.schedule}`));
        }
        section.append(links);
        content.append(section);
      }
      return content;
    }

    function focus(group) {
      const marker = pins.get(group.position.venueId);
      if (!marker) return;
      const mapElement = map.getContainer();
      const atlasPanel = panel?.closest('[data-atlas-panel]');
      const dock = mapElement.closest('.itinerary-atlas')?.querySelector('[data-atlas-dock]');
      const wide = matchMedia('(min-width: 820px)').matches;
      map.panInside(marker.getLatLng(), {
        paddingTopLeft: [wide && atlasPanel ? atlasPanel.offsetLeft + atlasPanel.offsetWidth + 28 : 26, !wide && atlasPanel ? atlasPanel.offsetTop + atlasPanel.offsetHeight + 24 : 35],
        paddingBottomRight: [30, dock ? dock.offsetHeight + 50 : 35],
        animate: false,
      });
      marker.openPopup();
    }

    function renderPanel() {
      if (!panel) return;
      const count = panel.querySelector('[data-dining-count]');
      const list = panel.querySelector('[data-dining-stops]');
      const empty = panel.querySelector('[data-dining-empty]');
      if (!count || !list || !empty) return;
      list.replaceChildren();
      if (failed) {
        count.textContent = '식당 위치를 불러오지 못했어요.';
        empty.textContent = '아래 음식 목록에서 식당과 고덕지도 링크를 확인하세요.';
      } else if (!records) {
        count.textContent = '식당 위치를 불러오는 중이에요.';
        empty.textContent = '';
      } else if (!enabled) {
        count.textContent = '식당 후보 숨김';
        empty.textContent = '식당 후보 함께 보기를 켜면 여행 동선과 함께 표시돼요.';
      } else if (!groups.length) {
        count.textContent = `12.${selectedDay} · 지도에 등록된 식당 핀 없음`;
        empty.textContent = '';
        empty.append(safeLink('일정에서 이날 식당 보기', '#itinerary-meals'));
      } else {
        count.textContent = `${selectedDay ? `12.${selectedDay} · ` : '전체 · '}${selectedRecords().length}개 음식 · ${groups.length}곳 표시`;
        empty.textContent = '주황색은 식당 후보예요. 같은 끼니의 후보는 한 곳만 고르세요.';
        for (const group of groups) {
          const item = node('li');
          const button = node('button');
          button.type = 'button';
          button.append(node('strong', group.position.label));
          button.append(node('span', group.rows.map(row => `${selectedDay ? '' : `12.${row.day} `}${row.food}`).join(' · ')));
          if (group.position.precision !== 'poi') button.append(node('small', group.position.precision === 'area' ? '구역 기준 · 매장 위치 미확정' : '건물 기준'));
          button.addEventListener('click', () => focus(group));
          item.append(button);
          list.append(item);
        }
      }
      empty.hidden = !empty.textContent;
    }

    function paint(notify) {
      layer.clearLayers();
      pins.clear();
      const venues = new Map();
      if (enabled) {
        for (const row of selectedRecords()) {
          const id = row.map.venueId;
          if (!venues.has(id)) venues.set(id, { position: row.map, rows: [] });
          venues.get(id).rows.push(row);
        }
      }
      groups = [...venues.values()];
      for (const group of groups) {
        const approximate = group.position.precision !== 'poi';
        const icon = node('span', '식', `itinerary-food-pin${approximate ? ' is-reference' : ''}`);
        const marker = L.marker([group.position.lat, group.position.lng], {
          title: `식당 후보 · ${group.position.label}`,
          zIndexOffset: 250,
          icon: L.divIcon({ className: 'itinerary-food-marker', html: icon, iconSize: [30, 30], popupAnchor: [0, -13] }),
        }).addTo(layer);
        marker.bindPopup(popup(group), { maxWidth: 310, maxHeight: 300, className: 'itinerary-food-popup-frame' });
        pins.set(group.position.venueId, marker);
      }
      renderPanel();
      if (notify) onChange?.();
    }

    const viewer = {
      showDay(value) {
        const next = Number(value);
        if (![0, 13, 14, 15, 16, 17].includes(next)) return;
        selectedDay = next;
        paint(false);
      },
      setMapVisibility(visible) {
        if (visible) layer.addTo(map);
        else layer.remove();
      },
      getBounds() { return layer.getBounds(); },
      refresh() { paint(true); },
    };
    viewers.add(viewer);
    renderPanel();
    ready.then(() => viewer.refresh());
    map.once('unload', () => viewers.delete(viewer));
    return viewer;
  }

  window.BeijingDiningMap = { create };
})();
