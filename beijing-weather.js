const weatherPanel = document.querySelector(".trip-weather");

if (weatherPanel) {
  const cards = [...weatherPanel.querySelectorAll(".trip-weather-card")];
  const dates = cards.map((card) => card.querySelector("time").dateTime);
  const forecastUrl = new URL("https://api.open-meteo.com/v1/forecast");
  forecastUrl.search = new URLSearchParams({
    latitude: "39.917",
    longitude: "116.407",
    daily: "weather_code,temperature_2m_max,temperature_2m_min",
    timezone: "Asia/Shanghai",
    start_date: dates[0],
    end_date: dates.at(-1),
  });

  const sun = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>';
  const cloud = '<path d="M7 18a4.5 4.5 0 1 1 .7-8.9 5.5 5.5 0 0 1 10.1 2.4 3.3 3.3 0 0 1 .4 6.5Z"/>';
  const partial = '<path d="M2 9h2m1-5 1.5 1.5M10 2v2m5-1-1.5 1.5M5.5 11a4 4 0 0 1 7-3"/>' + cloud;
  const rain = cloud + '<path d="m9 20-1 2m5-2-1 2m5-2-1 2"/>';
  const snow = cloud + '<path d="M8 21h.01M12 22h.01M16 21h.01"/>';
  const weatherConditions = [
    [0, sun, "맑음"],
    [1, partial, "대체로 맑음"],
    [2, partial, "구름 조금"],
    [3, cloud, "흐림"],
    [48, '<path d="M4 8h16M2 12h20M5 16h14"/>', "안개"],
    [57, rain, "이슬비"],
    [67, rain, "비"],
    [77, snow, "눈"],
    [82, rain, "소나기"],
    [86, snow, "눈 소나기"],
    [99, cloud + '<path d="m12 17-2 3h4l-2 3"/>', "뇌우"],
  ];
  const temperatureFormat = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 0 });
  const note = weatherPanel.querySelector(".trip-weather-note");

  const showUnavailable = (card) => {
    card.querySelector("[data-weather-condition]").textContent = "예보 없음";
  };

  fetch(forecastUrl, { signal: AbortSignal.timeout(8000) })
    .then((response) => {
      if (!response.ok) throw new Error("Forecast request failed");
      return response.json();
    })
    .then(({ daily }) => {
      let availableCount = 0;
      cards.forEach((card, cardIndex) => {
        const index = daily.time.indexOf(dates[cardIndex]);
        const code = daily.weather_code[index];
        const high = daily.temperature_2m_max[index];
        const low = daily.temperature_2m_min[index];
        if (![code, high, low].every(Number.isFinite)) {
          showUnavailable(card);
          return;
        }

        const [, icon, condition] = weatherConditions.find(([maximum]) => code <= maximum) ?? [null, "", "기상 상태 미확인"];
        card.querySelector("[data-weather-icon]").innerHTML = icon
          ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${icon}</svg>`
          : "";
        card.querySelector("[data-weather-condition]").textContent = condition;
        card.querySelector("[data-weather-temperature]").textContent =
          `${temperatureFormat.format(Math.round(high) || 0)}° / ${temperatureFormat.format(Math.round(low) || 0)}°`;
        availableCount += 1;
      });

      if (availableCount === 0) note.textContent = "여행 날짜에 제공되는 예보가 없습니다. · Open-Meteo";
    })
    .catch(() => {
      cards.forEach(showUnavailable);
      note.textContent = "예보를 불러오지 못했습니다. 새로고침해 다시 확인해 주세요. · Open-Meteo";
    });
}
