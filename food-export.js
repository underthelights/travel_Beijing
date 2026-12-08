'use strict';

(() => {
  const controls = document.getElementById('food-export-controls');
  const dayFilter = document.getElementById('food-export-day');
  const count = document.getElementById('food-export-count');
  const status = document.getElementById('food-export-status');
  const entries = [...document.querySelectorAll('.food-card')].flatMap(card => {
    const stop = card.querySelector('.food-dining-pick');
    const checkbox = stop?.querySelector('[data-food-export-pick]');
    return stop && checkbox ? [{ card, stop, checkbox }] : [];
  });
  if (!controls || !dayFilter || !count || !status || !entries.length) return;

  const exportButtons = [...controls.querySelectorAll('[data-food-export]')];
  const selectionButtons = [...controls.querySelectorAll('[data-food-export-select]')];
  const columns = [
    ['date', '방문일'], ['meal', '식사'], ['food', '음식'], ['foodChinese', '음식 중국어'],
    ['restaurant', '식당'], ['restaurantChinese', '식당 중국어'], ['address', '주소·지역'],
    ['route', '여행 동선'], ['verification', '확인 내용'], ['amap', '고덕지도 링크'],
    ['itinerary', '여행 일정 링크'], ['sources', '정보 출처'],
  ];

  function visibleEntries() {
    return entries.filter(({ card }) => !card.hidden);
  }

  function selectedEntries() {
    return visibleEntries().filter(({ checkbox }) => checkbox.checked);
  }

  function updateCount() {
    const visible = visibleEntries();
    const selected = visible.filter(({ checkbox }) => checkbox.checked).length;
    count.textContent = `표시된 ${visible.length}개 음식 중 ${selected}개 선택`;
    for (const button of exportButtons) button.disabled = selected === 0;
    for (const button of selectionButtons) {
      button.disabled = button.dataset.foodExportSelect === 'all'
        ? visible.length === selected
        : selected === 0;
    }
  }

  function text(element, selector) {
    return element.querySelector(selector)?.textContent.replace(/\s+/gu, ' ').trim() ?? '';
  }

  function link(element, selector) {
    const value = element.querySelector(selector)?.getAttribute('href');
    if (!value) return '';
    try {
      const url = new URL(value, document.baseURI);
      return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : '';
    } catch {
      return '';
    }
  }

  function record({ card, stop }) {
    const sources = [...stop.querySelectorAll('.food-stop-source')]
      .map(anchor => {
        try {
          const url = new URL(anchor.getAttribute('href'), document.baseURI);
          return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
        } catch {
          return '';
        }
      }).filter(Boolean);
    return {
      date: stop.dataset.date ?? '',
      meal: stop.dataset.meal ?? '',
      food: text(card, 'h3'),
      foodChinese: text(card, '.food-card-chinese .phrase-text'),
      restaurant: text(stop, '.food-stop-name'),
      restaurantChinese: text(stop, '.food-stop-chinese'),
      address: text(stop, '.food-stop-address'),
      route: text(stop, '.food-stop-route'),
      verification: text(stop, '.food-stop-status'),
      amap: link(stop, '.food-stop-amap'),
      itinerary: link(stop, '.food-stop-schedule'),
      sources: [...new Set(sources)].join(' | '),
    };
  }

  function csvCell(value) {
    const safe = /^[\s\uFEFF]*[=+\-@]/u.test(value) ? `'${value}` : value;
    return `"${safe.replace(/"/g, '""')}"`;
  }

  function csv(records) {
    const rows = [columns.map(([, label]) => label), ...records.map(row => columns.map(([key]) => row[key]))];
    return '\uFEFF' + rows.map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
  }

  function plainText(records) {
    const heading = '베이징 먹거리와 고덕지도 링크\r\n';
    return heading + records.map((row, index) => [
      `${index + 1}. ${row.food}${row.foodChinese ? ` · ${row.foodChinese}` : ''}`,
      `${row.date} ${row.meal}`.trim(),
      `${row.restaurant}${row.restaurantChinese ? ` · ${row.restaurantChinese}` : ''}`,
      row.address && `주소·지역: ${row.address}`,
      row.route && `동선: ${row.route}`,
      row.verification && `확인 내용: ${row.verification}`,
      row.amap && `고덕지도: ${row.amap}`,
      row.itinerary && `일정: ${row.itinerary}`,
      row.sources && `출처: ${row.sources}`,
    ].filter(Boolean).join('\r\n')).join('\r\n\r\n') + '\r\n';
  }

  dayFilter.addEventListener('change', () => {
    const day = dayFilter.value;
    for (const { card, stop } of entries) card.hidden = day !== 'all' && stop.dataset.day !== day;
    status.textContent = '';
    updateCount();
  });

  for (const { checkbox } of entries) {
    checkbox.addEventListener('change', () => {
      status.textContent = '';
      updateCount();
    });
  }

  for (const button of selectionButtons) {
    button.addEventListener('click', () => {
      const checked = button.dataset.foodExportSelect === 'all';
      for (const { checkbox } of visibleEntries()) checkbox.checked = checked;
      status.textContent = '';
      updateCount();
    });
  }

  for (const button of exportButtons) {
    button.addEventListener('click', () => {
      const records = selectedEntries()
        .sort((a, b) => Number(a.stop.dataset.exportOrder ?? 0) - Number(b.stop.dataset.exportOrder ?? 0))
        .map(record);
      if (!records.length) {
        status.textContent = '내보낼 음식을 하나 이상 선택하세요.';
        return;
      }
      const format = button.dataset.foodExport;
      if (!['csv', 'txt'].includes(format)) return;
      const scope = dayFilter.value === 'all' ? 'all' : `date-2026-12-${dayFilter.value}`;
      const filename = `beijing-food-amap-${scope}.${format}`;
      const blob = new Blob([format === 'csv' ? csv(records) : plainText(records)], {
        type: format === 'csv' ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      anchor.hidden = true;
      document.body.append(anchor);
      try {
        anchor.click();
        status.textContent = `${records.length}개 음식과 고덕지도 링크를 ${filename} 파일로 내보냈어요.`;
      } finally {
        setTimeout(() => {
          URL.revokeObjectURL(url);
          anchor.remove();
        }, 10000);
      }
    });
  }

  controls.hidden = false;
  updateCount();
})();
