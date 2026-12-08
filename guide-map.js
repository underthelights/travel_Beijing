'use strict';

(() => {
  const desk = document.querySelector('.guide-desk');
  const canvas = desk.querySelector('#guideMap');
  const views = [...desk.querySelectorAll('[data-guide-day]')];
  const controls = desk.querySelector('[data-guide-stops]');
  const variants = desk.querySelector('[data-guide-variants]');
  const variantLinks = [...variants.querySelectorAll('[data-guide-variant]')];
  const options = desk.querySelector('[data-guide-options]');
  const optionButtons = options.querySelector('[data-guide-option-buttons]');
  const panel = desk.querySelector('.guide-pin-details');
  const itineraryLink = desk.querySelector('[data-guide-itinerary]');
  const placeName = panel.querySelector('#guide-pin-name');
  const position = panel.querySelector('[data-guide-pin-position]');
  const chinese = panel.querySelector('[data-guide-pin-chinese]');
  const mapLink = panel.querySelector('[data-guide-pin-map]');
  const facts = panel.querySelector('.guide-pin-facts');
  const nearby = panel.querySelector('.guide-nearby');
  const foodList = nearby.querySelector('[data-guide-food]');
  const actions = panel.querySelector('.guide-pin-actions');
  const palaceButton = actions.querySelector('[data-guide-palace-open]');
  const sourceLink = actions.querySelector('[data-guide-pin-source]');
  const story = panel.querySelector('[data-guide-story]');
  const description = story.querySelector('[data-guide-description]');
  const note = story.querySelector('[data-guide-note]');
  const references = story.querySelector('[data-guide-references]');
  const comparison = panel.querySelector('[data-guide-comparison]');
  const selected = panel.querySelector('[data-guide-selected]');
  const returnToComparison = panel.querySelector('[data-guide-return-comparison]');
  const roundTrip = facts.querySelector('[data-guide-hotel-roundtrip]');
  const fields = {
    access: facts.querySelector('[data-guide-access]'),
    admission: facts.querySelector('[data-guide-admission]'),
    walk: facts.querySelector('[data-guide-walk]'),
  };

  const leadStops = { 13: 'airport', 14: 'wangjing', 15: 'palace', 16: 'tiantan', 17: 'airport' };
  const dialog = document.querySelector('.guide-palace-dialog');
  const palaceContent = dialog.querySelector('[data-guide-palace-content]');
  const stops = new Map();
  const coords = value => value.split(',').map(Number);
  const videoStops = [...document.querySelectorAll('[data-video-coordinates]')].map(row => {
    const [mapLink, ...referenceLinks] = row.querySelectorAll('.field-links a:not([data-focus-video])');
    return {
      id: row.id,
      kind: 'video',
      name: row.querySelector('dt strong').textContent,
      chinese: row.querySelector('.phrase-text').textContent,
      coordinates: coords(row.dataset.videoCoordinates),
      description: row.querySelector('dd').firstChild.textContent.trim(),
      note: row.dataset.pinNote,
      mapUrl: mapLink.href,
      references: referenceLinks.map(link => [link.href, link.textContent]),
    };
  });
  let activeView;
  let activeStop;
  let palaceRequest;
  let foodRequest;

  function searchMap(query) {
    return 'https://uri.amap.com/search?' + new URLSearchParams({
      keyword: query, city: '北京', view: 'map', callnative: '1',
    });
  }

  function makeLink(href, label) {
    const link = newNode('a', label);
    link.href = href;
    return link;
  }

  const leaflet = window.L;
  const map = leaflet ? leaflet.map(canvas, { scrollWheelZoom: false, zoomControl: false }) : null;
  const routeLayer = map ? leaflet.layerGroup().addTo(map) : null;
  const pinLayer = map ? leaflet.layerGroup().addTo(map) : null;
  if (map) {
    const street = leaflet.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    leaflet.control.layers({ 도로: street, 위성: satelliteTiles('guide-desk-imagery') }).addTo(map);
    leaflet.control.zoom({ position: 'bottomright' }).addTo(map);
    new ResizeObserver(() => map.invalidateSize({ pan: false })).observe(canvas);
  } else {
    canvas.classList.add('guide-map-unavailable');
    canvas.textContent = '지도를 불러올 수 없습니다. 아래 장소 버튼으로 현장 안내를 볼 수 있습니다.';
  }

  async function loadPage(path) {
    const response = await fetch(path);
    if (!response.ok) throw new Error(path + ' HTTP ' + response.status);
    return new DOMParser().parseFromString(await response.text(), 'text/html');
  }

  function foodStops() {
    foodRequest ??= loadPage('food.html').then(page => {
      const options = [...page.querySelectorAll('[data-food-option]')];
      if (!options.length) throw new Error('No food routes found');
      return options.map(option => ({
        id: option.id,
        kind: 'food',
        name: option.querySelector('.food-restaurant').textContent,
        coordinates: coords(option.dataset.destination),
        origin: coords(option.dataset.source),
        from: option.dataset.origin,
        description: option.querySelector('.food-restaurant + p')?.textContent ?? '',
        mapUrl: option.querySelector('.food-option-links a').href,
        references: [['food.html#' + option.id, '식당 상세 ↗']],
      }));
    }).catch(error => {
      foodRequest = null;
      throw error;
    });
    return foodRequest;
  }

  function foodItem(foodKey) {
    const [name, description, query, reference] = guideFood[foodKey];
    const item = document.createElement('li');
    const info = document.createElement('div');
    info.append(makeLink(reference, name), newNode('p', description));
    const directions = makeLink(searchMap(query), '지도 ↗');
    directions.className = 'guide-food-directions';
    directions.setAttribute('aria-label', name + ' 고덕지도에서 열기');
    item.append(info, directions);
    return item;
  }

  function routeStops(day) {
    if (day === 'all') {
      const scheduled = new Map();
      for (const date of Object.keys(dailyRoutes)) {
        for (const stop of routeStops(date)) {
          if (!scheduled.has(stop.id)) scheduled.set(stop.id, stop);
        }
      }
      // The video pins for these two stops represent the same mapped location.
      scheduled.delete('wall');
      scheduled.delete('jingshan');
      return [...scheduled.values(), ...videoStops];
    }

    return [...new Set(dailyRoutes[day])].map(id => {
      const [label, ...coordinates] = dailyPoints[id];
      const guide = guidePlaces[id];
      const content = { ...guide, ...guide.byDay?.[day] };
      return {
        ...content, id, kind: 'route', coordinates, day, name: guide.title ?? label,
        mapUrl: searchMap(content.chinese),
      };
    });
  }

  function optionalStops(view) {
    const variant = guideDay16Alternatives[view];
    const ids = variant
      ? [...variant, ...(view === 'art16' ? ['bambu-guomao'] : [])]
      : Object.keys(guideOptionalPlaces).filter(id => {
        if (view === 'all') return id !== 'art-798';
        return guideOptionalPlaces[id].days.includes(view);
      });
    return ids.map(id => {
      const place = guideOptionalPlaces[id];
      return { ...place, id, kind: 'optional', mapUrl: searchMap(place.chinese) };
    });
  }

  function tripLabel(trip) {
    return trip.mode + ' ' + trip.time;
  }

  function compareItem(id, rank) {
    const trip = guideHotelTrips[id];
    const item = document.createElement('li');
    const button = newNode('button', '');
    button.type = 'button';
    button.dataset.guideCompareStop = id;
    const name = newNode('strong', (rank ? rank + '. ' : '') + guideOptionalPlaces[id].name);
    const time = newNode('span', tripLabel(trip));
    button.append(name, time);
    button.addEventListener('click', async () => {
      await selectView(rank ? '17' : '16', id, !rank);
      returnToComparison.focus({ preventScroll: true });
    });
    item.append(button, newNode('p', trip.reason));
    return item;
  }

  function showComparison() {
    comparison.hidden = false;
    selected.hidden = true;
    panel.scrollTop = 0;
  }

  function showInfo(stop) {
    comparison.hidden = true;
    selected.hidden = false;
    const trip = guideHotelTrips[stop.id];
    returnToComparison.hidden = activeView !== '17' && trip?.mode !== '택시';
    roundTrip.hidden = !trip;
    if (trip) {
      roundTrip.querySelector('dd').textContent = tripLabel(trip) + ' · 약 ' + trip.km + ' km (관람 제외)';
    }
    const isRoute = stop.kind === 'route';
    const hasVisitDetails = isRoute || stop.kind === 'optional';
    const label = { video: '영상 속 장소', food: '식사 동선', optional: '선택 방문지' };
    placeName.textContent = stop.name;
    position.textContent = stop.kind === 'optional' ? '선택 방문지 · ' + stop.days.map(day => '12.' + day).join(' / ') : (isRoute ? '12.' + stop.day : label[stop.kind]) + ' · ' + stop.number + ' / ' + stops.size;
    chinese.textContent = stop.chinese ?? '';
    chinese.hidden = !stop.chinese;
    mapLink.href = stop.mapUrl;
    mapLink.textContent = stop.kind === 'food' ? '고덕 길찾기 ↗' : '고덕지도 ↗';
    mapLink.hidden = false;
    facts.hidden = actions.hidden = !hasVisitDetails;
    nearby.hidden = !hasVisitDetails || !stop.food.length;
    story.hidden = hasVisitDetails;
    if (hasVisitDetails) {
      for (const [key, field] of Object.entries(fields)) field.textContent = stop[key];
      foodList.replaceChildren(...stop.food.map(foodItem));
      sourceLink.href = stop.source[0];
      sourceLink.textContent = stop.source[1] + ' ↗';
      palaceButton.hidden = !stop.palace;
    } else {
      description.textContent = stop.description;
      note.textContent = stop.origin ? '출발 · ' + stop.from : stop.note ?? '';
      note.hidden = !note.textContent;
      references.replaceChildren(...stop.references.map(args => makeLink(...args)));
    }
    panel.scrollTop = 0;
  }

  function selectStop(id, focusMap = false) {
    const stop = stops.get(id);
    if (!stop) return;
    activeStop?.button.removeAttribute('aria-current');
    activeStop?.marker?.getElement()?.classList.remove('is-current');
    activeStop?.marker?.setZIndexOffset(0);
    activeStop = stop;
    stop.button.setAttribute('aria-current', 'location');
    stop.marker?.getElement()?.classList.add('is-current');
    stop.marker?.setZIndexOffset(500);

    if (map && stop.origin) {
      routeLayer.clearLayers();
      leaflet.polyline([stop.origin, stop.coordinates], {
        color: '#b75132', weight: 3, dashArray: '7 6', interactive: false,
      }).addTo(routeLayer);
      leaflet.circleMarker(stop.origin, { radius: 6, color: '#b75132', fillOpacity: 1 }).addTo(routeLayer);
      if (focusMap) map.fitBounds([stop.origin, stop.coordinates], { padding: [38, 38], maxZoom: 16, animate: false });
    } else if (map && focusMap) {
      if (stop.kind === 'video' || stop.kind === 'optional') map.setView(stop.coordinates, Math.max(map.getZoom(), 15), { animate: false });
      else map.panInside(stop.coordinates, { padding: [32, 32], animate: false });
    }

    showInfo(stop);
  }

  function addStop(info, index) {
    const { id, name, kind, coordinates } = info;
    const number = kind === 'optional' ? '+' : index + 1;
    const button = newNode('button', '');
    button.type = 'button';
    button.dataset.guideStop = id;
    button.append(newNode('span', number), name);
    (kind === 'optional' ? optionButtons : controls).append(button);
    button.addEventListener('click', () => selectStop(id, true));
    const stop = { ...info, button, number };

    if (map) {
      stop.marker = leaflet.marker(coordinates, {
        alt: name,
        title: name,
        icon: leaflet.divIcon({
          className: 'guide-stop-pin guide-stop-pin--' + kind,
          html: newNode('span', number),
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        }),
      }).addTo(pinLayer);
      const element = stop.marker.getElement();
      element.setAttribute('aria-label', name);
      element.dataset.guidePin = id;
      stop.marker.on('click', () => selectStop(id));
    }
    stops.set(id, stop);
  }

  async function selectView(view, id, updateUrl = false) {
    if (view === activeView && stops.size) {
      if (id) selectStop(id, true);
      else if (view === '17') showComparison();
      return;
    }
    const viewChanged = activeView !== view;
    activeView = view;
    comparison.hidden = true;
    selected.hidden = false;
    activeStop = undefined;
    controls.replaceChildren();
    optionButtons.replaceChildren();
    options.hidden = true;
    routeLayer?.clearLayers();
    pinLayer?.clearLayers();
    stops.clear();
    for (const button of views) button.setAttribute('aria-pressed', String(button.dataset.guideDay === view));

    const dateView = Object.hasOwn(leadStops, view);
    const variant = guideDay16Alternatives[view];
    const itineraryDay = variant ? '16' : dateView ? view : '0';
    itineraryLink.href = 'itinerary.html?day=' + itineraryDay + (variant ? '#day-16-alternatives' : '');
    itineraryLink.textContent = itineraryDay === '0' ? '5일 전체 일정 ↗' : itineraryDay + '일 전체 일정 ↗';
    variants.hidden = itineraryDay !== '16';
    if (variant) views.find(button => button.dataset.guideDay === '16').setAttribute('aria-pressed', 'true');
    for (const link of variantLinks) {
      if (link.dataset.guideVariant === view) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    if (updateUrl && viewChanged) {
      const url = new URL(location.href);
      url.searchParams.delete('day');
      url.searchParams.delete('view');
      url.searchParams.delete('stop');
      url.searchParams.set(dateView ? 'day' : 'view', view);
      url.hash = 'route-map';
      history.pushState(null, '', url);
    }

    let entries;
    if (view === 'food') {
      placeName.textContent = '식사 동선을 불러오는 중입니다.';
      position.textContent = '';
      chinese.hidden = mapLink.hidden = facts.hidden = nearby.hidden = actions.hidden = story.hidden = true;
      try {
        entries = await foodStops();
      } catch {
        if (view === activeView) {
          placeName.textContent = '식사 동선을 불러오지 못했습니다.';
          story.hidden = false;
          description.textContent = '맛집 페이지에서 추천 식당과 이동 방법을 확인하세요.';
          note.hidden = true;
          references.replaceChildren(makeLink('food.html#food-plan', '맛집 페이지 ↗'));
        }
        return;
      }
      if (view !== activeView || stops.size) return;
    } else {
      entries = variant ? [] : view === 'video' ? videoStops : routeStops(view);
    }

    const candidates = optionalStops(view);
    if (map) {
      const days = dateView ? [view] : view === 'all' ? Object.keys(dailyRoutes) : [];
      for (const day of days) {
        leaflet.polyline(dailyRoutes[day].map(id => dailyPoints[id].slice(1)), {
          color: routes[day][0], weight: 3, dashArray: '7 6', interactive: false,
        }).addTo(routeLayer);
      }
      const visible = [...entries, ...candidates];
      if (variant) {
        leaflet.polyline(variant.map(id => guideOptionalPlaces[id].coordinates), {
          color: '#a35536', weight: 3, dashArray: '7 6', interactive: false,
        }).addTo(routeLayer);
      }
      map.fitBounds(visible.map(stop => stop.coordinates), { padding: [33, 36], maxZoom: 15, animate: false });
    }
    entries.forEach(addStop);
    candidates.forEach(addStop);
    controls.hidden = !entries.length;
    options.hidden = !candidates.length;
    const fallback = variant?.[0] ?? leadStops[view] ?? (view === 'all' ? 'palace' : entries[0].id);
    const focus = id && stops.has(id);
    selectStop(focus ? id : fallback, Boolean(focus));
    if (view === '17' && !id) showComparison();
  }

  function readView() {
    const params = new URLSearchParams(location.search);
    const view = params.get('view') ?? params.get('day');
    if (view === '0') return 'all';
    return Object.hasOwn(guideDay16Alternatives, view) || views.some(button => button.dataset.guideDay === view)
      ? view : '15';
  }

  function openPalace() {
    if (!dialog.open) dialog.showModal();
    if (palaceRequest) return;
    palaceContent.textContent = '공식 배치도를 불러오는 중입니다.';
    palaceRequest = loadPage('itinerary.html').then(page => {
      const figure = page.getElementById('palace-interior');
      if (!figure) throw new Error('Palace floor plan is missing');
      initializePalaceMap(figure);
      palaceContent.replaceChildren(figure);
    }).catch(() => {
      palaceContent.replaceChildren(
        newNode('p', '배치도를 불러오지 못했습니다.'),
        makeLink('itinerary.html?day=15#palace-interior', '일정 페이지에서 내부 지도 열기 ↗'),
      );
      palaceRequest = null;
    });
  }

  palaceButton.addEventListener('click', openPalace);
  for (const link of document.querySelectorAll('a[href="#palace-interior-map"]')) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openPalace();
    });
  }
  for (const link of document.querySelectorAll('[data-focus-video]')) {
    link.hidden = false;
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      selectView('video', link.dataset.focusVideo, true);
    });
  }
  for (const button of views) button.addEventListener('click', () => selectView(button.dataset.guideDay, undefined, true));
  for (const link of variantLinks) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      selectView(link.dataset.guideVariant, undefined, true);
    });
  }
  function showLinkedView() {
    selectView(readView(), new URLSearchParams(location.search).get('stop'));
  }
  window.addEventListener('popstate', showLinkedView);
  comparison.querySelector('[data-guide-departure-choices]').append(
    ...guideDepartureChoices.map((id, index) => compareItem(id, index + 1)),
  );
  comparison.querySelector('[data-guide-campus-choices]').append(...guideCampusChoices.map(id => compareItem(id)));
  returnToComparison.addEventListener('click', async () => {
    if (activeView === '17') showComparison();
    else await selectView('17', undefined, true);
    comparison.querySelector('button').focus({ preventScroll: true });
  });
  controls.hidden = false;
  showLinkedView();
  if (location.hash === '#palace-interior-map') openPalace();
})();
