'use strict';

const weatherSection = document.getElementById('weather');
const weatherStatus = document.getElementById('weather-status');
const cityWeather = weatherSection.querySelector('[data-weather="city"]');
const wallWeather = weatherSection.querySelector('[data-weather="wall"]');
const firstTripDate = '2026-12-13';
const lastTripDate = '2026-12-17';
const wallDate = '2026-12-14';

function weatherDescription(code) {
  if (code === 0) return '맑음';
  if (code === 1) return '대체로 맑음';
  if (code === 2) return '구름 조금';
  if (code === 3) return '흐림';
  if (code === 45 || code === 48) return '안개';
  if (code >= 51 && code <= 57) return '이슬비';
  if (code >= 61 && code <= 67) return '비';
  if (code >= 71 && code <= 77) return '눈';
  if (code >= 80 && code <= 82) return '소나기';
  if (code === 85 || code === 86) return '눈 소나기';
  if (code >= 95 && code <= 99) return '뇌우';
  return '기상 상태 미제공';
}

function weatherList(daily, first, last) {
  const list = document.createElement('dl');
  if (!Array.isArray(daily?.time)) return list;
  daily.time.forEach((date, index) => {
    if (date < first || date > last) return;
    const max = daily.temperature_2m_max?.[index];
    const min = daily.temperature_2m_min?.[index];
    const gust = daily.wind_gusts_10m_max?.[index];
    if (!Number.isFinite(max) || !Number.isFinite(min)) return;
    const group = document.createElement('div');
    const name = document.createElement('dt');
    const value = document.createElement('dd');
    const wind = document.createElement('small');
    name.textContent = Number(date.slice(5, 7)) + '월 ' + Number(date.slice(8)) + '일';
    value.textContent = Math.round(max) + '° / ' + Math.round(min) + '° · ' + weatherDescription(daily.weather_code?.[index]);
    wind.textContent = Number.isFinite(gust) ? '최대 돌풍 ' + Math.round(gust) + ' km/h' : '돌풍 정보 미제공';
    value.append(wind);
    group.append(name, value);
    list.append(group);
  });
  return list;
}

function displayWeather(node, list) {
  if (list.childElementCount) node.replaceChildren(list);
  else node.textContent = '해당 날짜의 예보를 확인할 수 없습니다.';
}

async function loadWeather() {
  const params = new URLSearchParams({
    latitude: '39.917,40.416',
    longitude: '116.407,116.538',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,wind_gusts_10m_max',
    timezone: 'Asia/Shanghai',
    forecast_days: '16',
  });
  weatherStatus.textContent = '지역별 예보를 불러오는 중입니다.';
  try {
    const response = await fetch('https://api.open-meteo.com/v1/forecast?' + params, {
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error('Weather service unavailable');
    const [city, wall] = await response.json();
    const cityList = weatherList(city?.daily, firstTripDate, lastTripDate);
    const wallList = weatherList(wall?.daily, wallDate, wallDate);
    const complete = cityList.childElementCount === 5 && wallList.childElementCount === 1;
    displayWeather(cityWeather, cityList);
    displayWeather(wallWeather, wallList);
    weatherStatus.textContent = complete
      ? 'Open-Meteo · 베이징 현지 일별 예보 · 최고/최저 °C · 현장 운행은 투어사에 확인'
      : '제공된 날짜만 표시합니다. 나머지 날짜는 출발 전에 다시 확인하세요.';
  } catch {
    weatherStatus.textContent = '예보를 불러올 수 없습니다. 아래 세계기상기구 예보를 확인하세요.';
  }
}
if ('IntersectionObserver' in window) {
  const weatherObserver = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    weatherObserver.disconnect();
    loadWeather();
  }, { rootMargin: '300px' });
  weatherObserver.observe(weatherSection);
} else {
  loadWeather();
}
