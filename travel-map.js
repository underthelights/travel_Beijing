'use strict';

const points = {
  airport: ['서우두공항 T2', 40.07892, 116.58890],
  sunworld: ['선월드 호텔 왕푸징', 39.91698, 116.40705],
  wangfujing: ['왕푸징 보행거리', 39.91501, 116.40561],
  wangjing: ['왕징역 · SUNNY 집결권 (대략)', 39.99657, 116.46243],
  wall: ['무톈위 매표소', 40.41643, 116.53790],
  summer: ['이화원 북문권', 40.00119, 116.27137],
  square: ['천안문 광장', 39.90309, 116.39158],
  palace: ['자금성 오문', 39.91272, 116.39071],
  jingshan: ['경산공원', 39.92441, 116.39038],
  temple: ['천단공원 기년전', 39.88225, 116.40662],
  siji: ['쓰지민푸 왕푸징 덩스커우점', 39.91701, 116.402622],
  donglaishun: ['동라이순 · 베이징 APM 5층', 39.913742, 116.405983],
  huangting: ['황팅 · 베이징 페닌슐라 지하 2층', 39.913706, 116.410293],
  taotaoju: ['타오타오쥐 · 싼리툰 타이쿠리 서구 5층', 39.933313, 116.446715],
  nanluo: ['난뤄구샹 북쪽 · 선택', 39.93966, 116.40385],
  qianmen: ['첸먼역 · 전문대가', 39.89868, 116.39250],
  qianshan: ['첸산야오 가든 · 경산화원호텔', 39.925827, 116.393819],
  jingshanEast: ['경산공원 동문', 39.92441, 116.392903],
  fangzhuan: ['팡좐창 69호 · 첸먼 다스란 1796점', 39.894679, 116.390561],
};
const routes = {
  13: ['#356c65', ['airport', 'sunworld', 'wangfujing']],
  14: ['#985b43', ['sunworld', 'wangjing', 'wall', 'summer']],
  15: ['#846a37', ['square', 'palace', 'jingshan']],
  16: ['#435d83', ['temple', 'qianmen']],
  17: ['#705978', ['sunworld', 'airport']],
};
const dailyRoutes = {
  13: ['airport', 'sunworld', 'wangfujing'],
  14: ['sunworld', 'wangjing', 'wall', 'summer', 'sunworld'],
  15: ['sunworld', 'square', 'palace', 'shenwu', 'qianshan', 'jingshanEast', 'sunworld'],
  16: ['sunworld', 'dengshikou', 'tiantan', 'temple', 'tiantan', 'chongwen', 'qianmen', 'dashilan', 'sunworld'],
  17: ['sunworld', 'dongsi', 'sunworld', 'airport'],
};
const dailyPoints = {
  ...points,
  houhai: ['스차하이 인딩차오 · 선택', 39.93889, 116.39361],
  shenwu: ['자금성 신무문', 39.92103, 116.39041],
  jingshan: ['경산공원 남문', 39.922076, 116.390518],
  dengshikou: ['덩스커우역 · 5호선', 39.91541, 116.41184],
  tiantan: ['톈탄둥먼역 · 5호선', 39.88226, 116.41448],
  chongwen: ['충원먼역 · 5호선에서 2호선 환승', 39.89949, 116.41244],
  dashilan: ['다스란 상점거리 서쪽', 39.89438, 116.38856],
  dongsi: ['둥쓰쓰탸오 후퉁 입구 · 선택', 39.92588, 116.41112],
};
const additionalStops = {
  13: ['siji', 'houhai', 'nanluo'],
  14: ['donglaishun'],
  15: ['huangting'],
  16: ['fangzhuan', 'taotaoju'],
};

const mainDay = document.querySelector('[data-route-day]');
const day = mainDay ? Number(mainDay.dataset.routeDay) : 0;
const mapElement = document.getElementById(day ? 'dayMap' : 'homeMap');
const atlas = mapElement?.hasAttribute('data-atlas-map');
const itineraryAtlas = mapElement?.hasAttribute('data-itinerary-atlas');
const mapPoints = day || atlas ? dailyPoints : points;

function stopsForMap(routeDay) {
  const isDetailed = day || itineraryAtlas || (atlas && routeDay === 17);
  const ids = isDetailed ? dailyRoutes[routeDay] : routes[routeDay][1];
  return atlas ? ids.filter(id => id !== 'airport') : ids;
}

function newNode(type, label) {
  const node = document.createElement(type);
  node.textContent = label;
  return node;
}

function pointLink(name, lat, lng) {
  const link = newNode('a', name);
  link.href = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  return link;
}

function satelliteTiles(className) {
  return L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 19,
    className,
    attribution: '<a href="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer">Esri, Vantor, Earthstar Geographics, GIS User Community</a>',
  });
}

function initializeMap() {
  if (!mapElement || !window.L) return {};
  const satellite = atlas || mapElement.hasAttribute('data-daily-basemap');
  const map = L.map(mapElement, { scrollWheelZoom: false, zoomControl: !satellite });
  const street = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    className: atlas ? 'guide-street-tiles' : '',
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  });
  const imagery = satellite ? satelliteTiles('guide-imagery-tiles') : null;
  const layers = { imagery, street };
  let activeLayer = imagery ?? street;
  const routeLayer = L.featureGroup().addTo(map);
  const markers = new Map();
  const allDays = Object.keys(routes).map(Number);
  const mapPanel = document.querySelector('[data-atlas-panel]');
  const dock = itineraryAtlas ? document.querySelector('[data-atlas-dock]') : null;
  const basemap = document.querySelector('[data-atlas-basemap]');
  const basemapButtons = [...(basemap?.querySelectorAll('button') ?? [])];
  const dining = itineraryAtlas ? window.BeijingDiningMap?.create(map, {
    panel: document.querySelector('[data-dining-panel]'),
    onChange: () => fitRoutes(),
  }) : null;
  function useLayer(layer) {
    if (map.hasLayer(layer)) return;
    map.removeLayer(activeLayer);
    activeLayer = layer;
    mapElement.classList.remove('tile-unavailable');
    layer.addTo(map);
    for (const button of basemapButtons) {
      button.setAttribute('aria-pressed', String(layers[button.dataset.basemap] === layer));
    }
  }

  useLayer(activeLayer);
  street.on('tileerror', () => mapElement.classList.add('tile-unavailable'));
  street.on('tileload', () => mapElement.classList.remove('tile-unavailable'));
  if (satellite) {
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.scale({ position: 'bottomleft', imperial: false }).addTo(map);
    if (basemap) basemap.hidden = false;
    for (const button of basemapButtons) {
      button.addEventListener('click', () => useLayer(layers[button.dataset.basemap]));
    }
  }

  function fitRoutes() {
    const bounds = routeLayer.getBounds();
    const diningBounds = dining?.getBounds();
    if (diningBounds?.isValid()) bounds.extend(diningBounds);
    if (!bounds.isValid()) return;
    if (!atlas) {
      map.fitBounds(bounds.pad(.12), { maxZoom: 14, animate: false });
      return;
    }
    const wide = matchMedia('(min-width: 820px)').matches;
    const safeLeft = wide ? mapPanel.offsetLeft + mapPanel.offsetWidth + 28 : 26;
    const safeTop = dock ? mapPanel.offsetTop + (wide ? 24 : mapPanel.offsetHeight + 25) : 40;
    const safeBottom = dock ? dock.offsetHeight + 55 : 38;
    map.fitBounds(bounds.pad(.08), {
      maxZoom: 16,
      paddingTopLeft: [safeLeft, safeTop],
      paddingBottomRight: [wide && dock ? 82 : 40, safeBottom],
      animate: false,
    });
  }

  let renderedDay;
  function showRoutes(selectedDay) {
    if (selectedDay === renderedDay) return;
    renderedDay = selectedDay;
    if (itineraryAtlas) {
      const tourControls = document.querySelector("[data-palace-flyover]");
      if (tourControls) tourControls.hidden = selectedDay !== 15;
    }
    routeLayer.clearLayers();
    markers.clear();
    const visibleDays = selectedDay ? [selectedDay] : allDays;
    const stops = new Map();

    for (const routeDay of visibleDays) {
      const [defaultColor] = routes[routeDay];
      const color = satellite ? ['#a8e6ca', '#f3cd88', '#ff987e', '#a8caff', '#dbc4ff'][routeDay - 13] : defaultColor;
      const ids = stopsForMap(routeDay);
      if (selectedDay) {
        L.polyline(ids.map(id => mapPoints[id].slice(1)), {
          color, weight: satellite ? 4 : 3, opacity: satellite ? .95 : .75, dashArray: '6 7',
        }).addTo(routeLayer);
      }

      const pins = itineraryAtlas && selectedDay ? [...ids, ...(additionalStops[routeDay] ?? [])] : ids;
      for (const id of pins) {
        if (!stops.has(id)) {
          const number = selectedDay ? stops.size + 1 : routeDay - 12;
          stops.set(id, { color, number, days: [] });
        }
        stops.get(id).days.push(routeDay);
      }
    }

    for (const [id, stop] of stops) {
      const [name, lat, lng] = mapPoints[id];
      const pin = newNode('div', String(stop.number));
      pin.className = 'beijing-pin';
      pin.style.backgroundColor = stop.color;
      const marker = L.marker([lat, lng], {
        title: name,
        icon: L.divIcon({ className: 'route-pin-icon', html: pin, iconSize: [28, 28], popupAnchor: [0, -12] }),
      }).addTo(routeLayer);
      const popup = newNode('div', '');
      popup.append(newNode('strong', name));

      if (day) {
        popup.append(newNode('br', ''), pointLink('지도에서 열기', lat, lng));
      } else {
        for (const routeDay of stop.days) {
          const link = newNode('a', `12월 ${routeDay}일 일정`);
          link.href = itineraryAtlas ? `#day-${routeDay}-detailed-slots` : `itinerary.html?day=${routeDay}`;
          popup.append(newNode('br', ''), link);
        }
      }

      marker.bindPopup(popup);
      markers.set(id, marker);
    }
    dining?.showDay(selectedDay);
    if (dock) requestAnimationFrame(fitRoutes);
    else fitRoutes();
  }

  const itineraryDay = document.querySelector('.itinerary-atlas [data-map-day][aria-pressed="true"]');
  showRoutes(atlas ? Number(itineraryDay?.dataset.mapDay ?? 15) : day);
  if (dock) {
    const observer = new ResizeObserver(() => {
      dock.parentElement.style.setProperty('--dock-clearance', `${dock.offsetHeight}px`);
      fitRoutes();
    });
    observer.observe(dock);
    observer.observe(mapPanel);
  }
  imagery?.on('load', () => {
    const loaded = mapElement.querySelector('.guide-imagery-tiles .leaflet-tile-loaded');
    if (activeLayer === imagery && !loaded) useLayer(street);
  });
  return { map, markers, showRoutes };
}

let map;
let markers;
function setupRouteMap() {
  if (map) return;
  const initialized = initializeMap();
  map = initialized.map;
  markers = initialized.markers;
  const mapFilters = document.querySelector('.map-filters');
  if (!mapFilters || !initialized.showRoutes) return;
  const dates = [...mapFilters.querySelectorAll('[data-map-day]')];
  mapFilters.hidden = false;
  const panel = document.querySelector('[data-atlas-panel]');
  const stopList = panel?.querySelector('[data-atlas-stops]');
  let currentDate;
  function updateDate(date, notifyPlanner = false) {
    if (!date || date === currentDate) return;
    for (const button of dates) button.setAttribute('aria-pressed', String(button === date));

    const selected = Number(date.dataset.mapDay);
    initialized.showRoutes(selected);
    currentDate = date;
    if (panel) {
      panel.querySelector('[data-atlas-date]').textContent = date.querySelector('span').textContent;
      panel.querySelector('[data-atlas-title]').textContent = date.dataset.title;
      panel.querySelector('[data-atlas-summary]').textContent = date.dataset.summary;
      const dayLink = panel.querySelector('[data-atlas-day-link]');
      dayLink.href = selected
        ? `${itineraryAtlas ? '' : `itinerary.html?day=${selected}`}#day-${selected}-detailed-slots`
        : itineraryAtlas ? '#trip-overview' : 'itinerary.html?day=0#trip-overview';
      if (itineraryAtlas) dayLink.firstChild.textContent = selected ? '상세 시간표 ' : '5일 동선 요약 ';
      const palaceLink = panel.querySelector('[data-atlas-palace-link]');
      if (palaceLink) palaceLink.hidden = selected !== 15;

      if (stopList) {
        stopList.replaceChildren();
        stopList.hidden = !selected;
        if (selected) {
          let index = 0;
          for (const [id, marker] of markers) {
            const item = newNode('li', '');
            const button = newNode('button', '');
            button.type = 'button';
            button.append(newNode('span', String(++index)), newNode('span', mapPoints[id][0]));
            button.addEventListener('click', () => marker.openPopup());
            item.append(button);
            stopList.append(item);
          }
        }
      }
    }
    if (itineraryAtlas && notifyPlanner) {
      document.dispatchEvent(new CustomEvent('itinerary:map-date', { detail: selected }));
    }
  }

  const initialDate = itineraryAtlas
    ? dates.find(button => `#plan-${button.dataset.mapDay}` === location.hash)
    : null;
  updateDate(initialDate ?? dates.find(button => button.getAttribute('aria-pressed') === 'true'));
  for (const date of dates) {
    date.addEventListener('click', () => updateDate(date, true));
  }
  if (itineraryAtlas) {
    document.addEventListener('itinerary:planner-date', event => {
      updateDate(dates.find(date => Number(date.dataset.mapDay) === event.detail));
    });
  }
}

if (mapElement && window.L) {
  const sizeObserver = new ResizeObserver(([entry]) => {
    if (!entry.contentRect.width) return;
    if (map) map.invalidateSize({ pan: false });
    else setupRouteMap();
  });
  sizeObserver.observe(mapElement);
} else if (mapElement) {
  const locations = day ? stopsForMap(day) : Object.keys(routes).map(Number).flatMap(stopsForMap);
  const list = newNode('ul', '');
  for (const id of new Set(locations)) {
    const item = newNode('li', '');
    item.append(pointLink(...mapPoints[id]));
    list.append(item);
  }
  mapElement.append(list);
}

const lunchAlley = [
  [39.92651, 116.39333], [39.926527, 116.393933], [39.926168, 116.393948],
  mapPoints.qianshan.slice(1),
];

const parkWalks = {
  jingshanLunch: {
    title: '신무문 → 점심 → 경산공원 동문',
    legend: '1–3번 순서 · 도보 약 1.4 km',
    legs: [
      ['1 → 2 신무문 → 첸산야오', '약 1.0 km · 18~25분'],
      ['2 → 3 첸산야오 → 경산공원 동문', '약 400 m · 7~10분'],
    ],
    stops: [
      ['자금성 신무문', '神武门', [39.92103, 116.39056]],
      ['첸산야오 · 경산화원호텔', '景山花园酒店(三眼井胡同)', mapPoints.qianshan.slice(1), 'https://www.amap.com/place/B0FFFW31AF'],
      ['경산공원 동문', '景山公园东门', mapPoints.jingshanEast.slice(1)],
    ],
    paths: [
      [[39.92103, 116.39056], [39.921777, 116.390535], [39.921881, 116.393264],
        [39.922128, 116.393264], [39.922164, 116.393558], [39.92334, 116.39342],
        [39.9244, 116.39337], [39.92629, 116.39336], ...lunchAlley],
      [...lunchAlley.slice().reverse(), [39.92629, 116.39336], [39.924505, 116.39339],
        [39.924505, 116.3932], mapPoints.jingshanEast.slice(1)],
    ],
  },
  kunming: {
    title: '쿤밍호 도보 지도',
    legend: '동궁문에서 호숫가까지 · 주요 지점',
    stops: [
      ['동궁문', '东宫门', [39.996676, 116.275597]],
      ['인수전 앞', '仁寿殿', [39.996564, 116.274507]],
      ['낙수당 앞', '乐寿堂', [39.997119, 116.272604]],
      ['쿤밍호 · 요월문 앞', '昆明湖 邀月门', [39.99720, 116.27197]],
    ],
    paths: [
      [[39.996676, 116.275597], [39.996564, 116.274507], [39.996746, 116.274481],
        [39.996711, 116.274134], [39.996976, 116.274094], [39.996914, 116.27352],
        [39.997307, 116.273447], [39.997239, 116.272585], [39.997119, 116.272604],
        [39.997099, 116.271979], [39.99720, 116.27197]],
    ],
  },
  jingshan: {
    title: '경산공원 도보 지도',
    legend: '실선 남문 · 점선 정상/동문',
    stops: [
      ['경산공원 남문', '景山公园南门', [39.92208, 116.39051]],
      ['기망루 앞마당', '绮望楼', [39.92234, 116.39050]],
      ['만춘정 · 계단', '万春亭', [39.92351, 116.39051]],
      ['경산공원 동문', '景山公园东门', [39.92441, 116.39283]],
    ],
    paths: [
      [[39.92208, 116.39051], [39.92234, 116.39050]],
      [[39.92234, 116.39050], [39.922331, 116.390103], [39.922559, 116.388403],
        [39.922999, 116.388446], [39.923189, 116.388609], [39.923203, 116.388809],
        [39.923288, 116.389045], [39.923401, 116.389537], [39.92342, 116.390033],
        [39.92353, 116.390388], [39.92351, 116.39051]],
      [[39.92234, 116.39050], [39.922384, 116.390969], [39.922468, 116.391404],
        [39.92267, 116.392274], [39.92279, 116.392572], [39.923098, 116.392877],
        [39.923606, 116.392893], [39.923829, 116.392726], [39.92441, 116.39283]],
    ],
  },
  temple: {
    title: '천단공원 도보 지도',
    legend: '실선 기년전 · 점선 단폐교',
    stops: [
      ['천단공원 동문', '天坛公园东门', [39.882488, 116.413605]],
      ['장랑', '长廊', [39.882416, 116.409178]],
      ['기년전', '祈年殿', [39.882254, 116.406623]],
      ['단폐교 · 선택', '丹陛桥', [39.87999, 116.406751]],
    ],
    paths: [
      [[39.882488, 116.413605], [39.882455, 116.413239], [39.882394, 116.411287],
        [39.882361, 116.410235], [39.88245, 116.410224], [39.882459, 116.409175],
        [39.882432, 116.408265], [39.881986, 116.408288], [39.881966, 116.407607],
        [39.881957, 116.407087], [39.88218, 116.406888], [39.882254, 116.406623]],
      [[39.882254, 116.406623], [39.88218, 116.406888], [39.881957, 116.407087],
        [39.881721, 116.406645], [39.881058, 116.406686], [39.87999, 116.406751]],
    ],
  },
};

function createScheduleMap() {
  const element = document.getElementById('scheduleRouteMap');
  if (!element) return;
  const calendar = document.getElementById('trip-calendar');
  const activity = calendar.querySelector('.timetable-activity');
  const activityContent = activity.querySelector('.timetable-activity-content');
  const sidebar = calendar.querySelector('.timetable-sidebar');
  const activitySlots = new Map([...calendar.querySelectorAll('.slot-block')].map(slot => [slot.hash.slice(1), slot]));
  const sources = calendar.querySelector('[data-timetable-source]');
  const copyButton = sources.querySelector('.phrase-copy');
  const walkControls = calendar.querySelector('[data-walk-controls]');
  const walkLegs = calendar.querySelector('[data-walk-legs]');
  const mapTitle = calendar.querySelector('#schedule-map-title');
  const diningPanel = calendar.querySelector('[data-dining-preview-panel]');
  let activeActivity;
  if (!window.L) {
    const link = newNode('a', '방문지 목록은 상단 동선 지도에서 보기');
    link.href = '#route-map';
    element.append(link);
  }

  let preview;
  let previewRoute;
  let previewDining;
  let walkLayer;
  let activeWalk;
  const previewPins = new Map();
  let selectedDay = Number(calendar.dataset.timetableView);

  function render() {
    if (!preview || !element.offsetWidth) return;
    preview.invalidateSize({ pan: false });
    previewRoute.clearLayers();
    previewPins.clear();
    const ids = selectedDay ? stopsForMap(selectedDay) : Object.keys(routes).map(Number).flatMap(stopsForMap);
    if (selectedDay) {
      L.polyline(ids.map(id => mapPoints[id].slice(1)), {
        color: '#b8ead3', weight: 3, dashArray: '5 6',
      }).addTo(previewRoute);
    }

    const panel = selectedDay ? document.getElementById(`plan-${selectedDay}`) : sources;
    const pinSize = selectedDay ? 25 : 13;
    const optionalIds = selectedDay ? additionalStops[selectedDay] ?? [] : Object.values(additionalStops).flat();
    for (const id of new Set([...ids, ...optionalIds])) {
      const coords = mapPoints[id];
      const name = coords[0];
      const pin = newNode('span', selectedDay ? String(previewPins.size + 1) : '');
      pin.className = 'beijing-pin';
      const marker = L.marker(coords.slice(1), {
        title: name,
        icon: L.divIcon({ className: 'schedule-map-pin', html: pin, iconSize: [pinSize, pinSize], popupAnchor: [0, -pinSize / 2] }),
      }).addTo(previewRoute);
      const popup = newNode('div', '');
      popup.append(newNode('strong', name));
      const rows = [...panel.querySelectorAll('.daily-table tr[data-location]')].filter(row => row.dataset.location === id);
      const row = rows.find(item => ['sight', 'stay', 'food'].includes(item.dataset.routeKind)) ?? rows[0];
      if (row) {
        const button = newNode('button', '일정 안내 보기');
        button.type = 'button';
        button.addEventListener('click', () => selectActivity(row));
        popup.append(document.createElement('br'), button);
      }
      marker.bindPopup(popup);
      previewPins.set(id, marker);
    }
    previewDining?.showDay(selectedDay);
    fitPreview();
  }

  function fitPreview() {
    if (!preview || !element.offsetWidth) return;
    if (activeWalk) {
      preview.fitBounds(walkLayer.getBounds(), { padding: [24, 25], maxZoom: 18, animate: false });
      return;
    }
    const bounds = previewRoute.getBounds();
    const diningBounds = previewDining?.getBounds();
    if (diningBounds?.isValid()) bounds.extend(diningBounds);
    if (bounds.isValid()) preview.fitBounds(bounds, { padding: [30, 30], maxZoom: 16, animate: false });
  }

  function showWalk(walk) {
    const wasWalking = Boolean(activeWalk);
    activeWalk = walk;
    if (!preview) return;
    preview.closePopup();
    walkLayer.clearLayers();
    previewDining?.setMapVisibility(!walk);
    diningPanel.hidden = Boolean(walk);
    walkControls.hidden = !walk;
    walkLegs.hidden = !walk?.legs;
    walkLegs.replaceChildren();
    mapTitle.textContent = walk?.title ?? '동선 지도';
    element.setAttribute('aria-label', mapTitle.textContent);
    if (Boolean(walk) !== wasWalking) {
      preview.attributionControl[walk ? 'addAttribution' : 'removeAttribution'](parkAttribution);
    }
    if (!walk) {
      previewRoute.addTo(preview);
      fitPreview();
      return;
    }

    previewRoute.remove();
    walkControls.querySelector('span').textContent = walk.legend;
    for (const [endpoints, duration] of walk.legs ?? []) {
      const item = newNode('li', '');
      item.append(newNode('span', endpoints), newNode('strong', duration));
      walkLegs.append(item);
    }
    for (const [index, path] of walk.paths.entries()) {
      L.polyline(path, { color: '#182520', weight: 7, opacity: .8, interactive: false }).addTo(walkLayer);
      L.polyline(path, {
        color: index ? '#ffd09a' : '#b8ead3',
        weight: 4,
        dashArray: index && !walk.legs ? '5 8' : null,
        interactive: false,
      }).addTo(walkLayer);
    }
    for (const [index, [name, chinese, coordinates, mapLink]] of walk.stops.entries()) {
      const pin = newNode('span', String(index + 1));
      pin.className = 'beijing-pin';
      const link = newNode('a', name);
      link.href = mapLink ?? `https://uri.amap.com/search?keyword=${encodeURIComponent(chinese)}&city=北京`;
      L.marker(coordinates, {
        title: name,
        icon: L.divIcon({ className: 'schedule-map-pin', html: pin, iconSize: [23, 23], popupAnchor: [0, -11] }),
      }).bindTooltip(name).bindPopup(link).addTo(walkLayer);
    }
    fitPreview();
  }

  const parkAttribution = '도보 지점 © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
  walkControls.querySelector('button').addEventListener('click', () => showWalk(undefined));

  function initialize() {
    if (preview || !window.L || !element.offsetWidth) return;
    preview = L.map(element, { scrollWheelZoom: false, dragging: !matchMedia('(pointer: coarse)').matches });
    satelliteTiles('schedule-map-tiles').addTo(preview);
    previewRoute = L.featureGroup().addTo(preview);
    walkLayer = L.featureGroup().addTo(preview);
    previewDining = window.BeijingDiningMap?.create(preview, { panel: diningPanel, onChange: fitPreview });
    const walk = activeWalk;
    activeWalk = undefined;
    render();
    if (walk) showWalk(walk);
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      initialize();
      if (preview) observer.disconnect();
    }, { rootMargin: '160px' });
    observer.observe(element);
  } else {
    initialize();
  }

  const update = (event) => {
    if (selectedDay === event.detail) return;
    selectedDay = event.detail;
    if (activeWalk) showWalk(undefined);
    render();
    showDayActivity(selectedDay);
  };
  document.addEventListener('itinerary:planner-date', update);
  new ResizeObserver(() => {
    if (preview && element.offsetWidth) preview.invalidateSize({ pan: false });
  }).observe(element);

  function clearActivity() {
    activitySlots.get(activeActivity)?.removeAttribute('aria-current');
    activeActivity = undefined;
  }

  function renderActivity(row) {
    const id = row.dataset.location || row.dataset.scheduleArea;
    const place = mapPoints[id]?.[0];
    const action = row.querySelector('.daily-action');
    const title = action.querySelector(':scope > strong').textContent;
    const [start, end] = row.querySelectorAll('.daily-clock time');
    const startZone = start.dateTime.endsWith('+09:00') ? '한국' : '베이징';
    const endZone = end.dateTime.endsWith('+09:00') ? '한국' : '베이징';
    const clock = startZone === endZone
      ? `${start.textContent}–${end.textContent} ${endZone} 시각`
      : `${start.textContent} ${startZone} → ${end.textContent} ${endZone}`;
    const meta = newNode('p', `${Number(start.dateTime.slice(5, 7))}월 ${Number(start.dateTime.slice(8, 10))}일 · ${clock} · `);
    meta.className = 'timetable-activity-meta';
    meta.append(newNode('strong', row.querySelector('.daily-duration').textContent.trim()));
    activityContent.replaceChildren(meta, newNode('h4', title));
    const locationLabel = row.dataset.schedulePlace ?? (row.dataset.scheduleArea && place ? `${place} 인근` : place);
    if (locationLabel && locationLabel !== title) activityContent.append(newNode('p', locationLabel));
    const mode = action.querySelector('.daily-mode');
    if (mode) activityContent.append(mode.cloneNode(true));
    activityContent.append(...[...action.querySelectorAll(':scope > :is(p, .activity-route, .meal-preview)')].map(note => note.cloneNode(true)));
    for (const translation of activityContent.querySelectorAll('.activity-stop-translation:has(.phrase-text)')) {
      const button = copyButton.cloneNode(true);
      const name = translation.previousElementSibling.textContent;
      button.setAttribute('aria-label', `${name} 중국어 복사`);
      translation.append(button);
    }
    activityContent.scrollTop = 0;
  }

  function showDayActivity(day) {
    clearActivity();
    const firstRow = day ? document.querySelector(`#plan-${day} tr[data-route-kind]`) : null;
    activity.hidden = !firstRow;
    if (firstRow) selectActivity(firstRow, false);
    else activityContent.replaceChildren();
  }

  function selectActivity(row, interactive = true) {
    clearActivity();
    activeActivity = row.id;
    activitySlots.get(row.id)?.setAttribute('aria-current', 'true');
    activity.hidden = false;
    renderActivity(row);
    if (!interactive) return;

    sidebar.scrollTop = 0;
    initialize();
    const walk = parkWalks[row.dataset.walkRoute];
    if (walk !== activeWalk) showWalk(walk);
    if (walk) return;
    const marker = previewPins.get(row.dataset.location || row.dataset.scheduleArea);
    if (!marker) {
      preview?.closePopup();
      return;
    }
    if (!selectedDay) preview.setView(marker.getLatLng(), row.closest('#plan-13') ? 16 : 14, { animate: false });
    marker.openPopup();
  }

  calendar.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const slot = event.target.closest('.timetable-grid .slot-block, [data-meal-activity]');
    if (!slot) return;
    const row = document.getElementById(slot.hash.slice(1));
    if (!row) return;
    event.preventDefault();
    selectActivity(row);
  });

  function showLinkedActivity() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target || !sources.contains(target)) return;
    if (target.matches('tr[data-route-kind]')) selectActivity(target);
    requestAnimationFrame(() => calendar.scrollIntoView({ block: 'start' }));
  }
  window.addEventListener('hashchange', showLinkedActivity);
  showDayActivity(selectedDay);
  showLinkedActivity();
}

createScheduleMap();
