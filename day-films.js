'use strict';

const filmPanel = document.querySelector('[data-day-films]');
if (filmPanel) {
  const atlas = filmPanel.closest('.guide-atlas-scene');
  const scene = filmPanel.querySelector('.day-film-scene');
  const video = scene.querySelector('video');
  const title = filmPanel.querySelector('[data-film-title-ko]');
  const chineseTitle = filmPanel.querySelector('[data-film-title-zh]');
  const caption = filmPanel.querySelector('[data-film-caption]');
  const dateLabel = filmPanel.querySelector('[data-film-date]');
  const weekdayLabel = filmPanel.querySelector('[data-film-weekday]');
  const timeLabel = filmPanel.querySelector('[data-film-time]');
  const stopLink = filmPanel.querySelector('[data-film-stop]');
  const credit = filmPanel.querySelector('[data-film-credit]');
  const storySource = filmPanel.querySelector('[data-film-story-source]');
  const playerHost = filmPanel.querySelector('[data-film-player]');
  const watchLink = filmPanel.querySelector('[data-film-watch]');
  const clipStatus = filmPanel.querySelector('[data-film-status]');
  const palaceTour = filmPanel.querySelector('[data-film-palace-tour]');
  const toggle = filmPanel.querySelector('[data-film-toggle]');
  const selectButtons = [...filmPanel.querySelectorAll('[data-film-index]')];
  const returnButton = atlas.querySelector('[data-film-return]');
  const routeLine = filmPanel.querySelector('[data-film-route]');
  const routePins = filmPanel.querySelector('[data-film-route-pins]');
  const routeLabels = filmPanel.querySelector('[data-film-route-labels]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const programs = {
    13: {
      weekday: ['일', '周日'],
      route: [['wangfujing', '왕푸징'], ['houhai', '허우하이 · 선택']],
      stops: [
        {
          title: '왕푸징', chinese: '王府井', point: 'wangfujing', time: '19:00–20:15 · 저녁',
          caption: '1903년 둥안시장에서 한 상인이 양고기 국수와 메밀떡을 팔기 시작했어요. 그 노점이 베이징의 오래된 양고기 식당 둥라이순의 시작이었습니다.',
          storySource: 'https://www.beijing.gov.cn/tsbj/sxym/202204/t20220421_2684312.html',
          poster: 'assets/wangfujing-cover-desktop.webp', anchor: '#day-13-stop-4',
          clip: { id: '255d7YLKsJQ', startSeconds: 2931 },
        },
        {
          title: '허우하이 야경', chinese: '什刹海 · 后海', point: 'houhai', time: '저녁 식사 후 · 선택 산책',
          caption: '첸하이와 허우하이 사이에 놓인 인딩차오는 명나라 때 처음 세운 돌다리예요. 돌로 만든 아치 하나가 두 호수를 잇는 좁은 물길을 가로지릅니다.',
          storySource: 'https://english.beijing.gov.cn/foreignersinbeijing/beijingthroughforeignerslens/202201/t20220113_2590521.html',
          poster: 'assets/houhai-night.jpg', anchor: '#day-13-stop-5',
          clip: { id: 'JhZz9hZhjLw', startSeconds: 1162 },
        },
      ],
    },
    14: {
      weekday: ['월', '周一'],
      route: [['wangjing', '왕징'], ['wall', '무톈위'], ['summer', '이화원']],
      stops: [
        {
          title: '무톈위 만리장성', chinese: '慕田峪长城', point: 'wall',
          time: '10:00–13:00 · 투어 예시',
          caption: '명나라가 쌓은 무톈위 성벽의 정관대에는 망루 세 개가 나란히 서 있어요. 성벽 양쪽에 몸을 숨길 수 있는 낮은 벽이 있다는 점도 이 구간의 특징입니다.',
          storySource: 'https://english.beijing.gov.cn/specials/cyclingroutes/route18/along/202306/t20230608_3126405.html',
          poster: 'assets/wall.jpg', video: 'assets/mutianyu-film.mp4', anchor: '#day-14-stop-4',
        },
        {
          title: '이화원', chinese: '颐和园', point: 'summer',
          time: '15:10–17:10 · 투어 예시',
          caption: '건륭제는 어머니의 생일을 기리려고 1750년 이곳에 청의원을 짓기 시작했어요. 전쟁으로 불탄 정원은 훗날 서태후가 다시 지으면서 이화원이라는 이름을 얻었습니다.',
          storySource: 'https://english.beijing.gov.cn/beijinginfo/culture/culturaltreasures/sevenculture/202401/t20240111_3532659.html',
          poster: 'assets/summer-palace-film.jpg', video: 'assets/summer-palace-film.mp4', anchor: '#day-14-stop-6',
        },
      ],
    },
    15: {
      weekday: ['화', '周二'],
      route: [['square', '천안문'], ['palace', '오문'], ['jingshan', '경산공원']],
      stops: [
        {
          title: '자금성', chinese: '故宫', point: 'palace', time: '10:15–13:45 · 관람 예정',
          caption: '태화전에서 큰 의식이 열리면 황제가 음악에 맞춰 어좌에 올랐어요. 지붕 모서리마다 줄지어 앉은 작은 짐승 열 마리도 이 전각의 위계를 보여줍니다.',
          storySource: 'https://intl.dpm.org.cn/hallsinfo/374.html',
          poster: 'assets/palace-cover.webp', anchor: '#day-15-stop-3',
        },
        {
          title: '경산공원', chinese: '景山公园', point: 'jingshan', time: '15:00–16:00 · 관람 예정',
          caption: '영락제가 자금성을 짓던 때, 해자를 파낸 흙을 원나라 옛 궁터에 쌓아 언덕을 만들었어요. 그 언덕이 지금 자금성 지붕을 내려다보는 경산입니다.',
          storySource: 'https://english.beijing.gov.cn/specials/strollthroughbeijing/ajourneyalongthecentralaxis/202611/t20261109_4938375.html',
          poster: 'assets/forbidden-city.jpg', anchor: '#day-15-stop-5',
        },
      ],
    },
    16: {
      weekday: ['수', '周三'],
      route: [['sunworld', '왕푸징'], ['temple', '천단'], ['dashilan', '다스란']],
      stops: [
        {
          title: '천단공원 기년전', chinese: '天坛祈年殿', point: 'temple', time: '10:00–11:50 · 관람 예정',
          caption: '한 해의 곡식이 잘 여물기를 빌 때, 청 황제가 의례를 치르던 곳이에요. 지금 보이는 세 겹의 푸른 지붕은 1889년 벼락으로 전각이 불탄 뒤 다시 지은 모습입니다.',
          storySource: 'https://english.visitbeijing.com.cn/article/47ONy6AX0b3',
          poster: 'assets/temple-cover.webp', anchor: '#day-16-stop-3',
        },
        {
          title: '첸먼 · 다스란', chinese: '前门 · 大栅栏', point: 'dashilan', time: '13:30–15:10 · 산책 예정',
          caption: '1905년 사진사 런칭타이는 경극 배우 탄신페이가 연기한 《정군산》을 영화로 찍었어요. 다스란의 다관러우에서 상영된 이 작품은 중국 영화의 출발점으로 꼽힙니다.',
          storySource: 'https://english.beijing.gov.cn/latest/news/202503/t20250330_4049026.html',
          poster: 'assets/qianmen-film.jpg', anchor: '#day-16-stop-5',
        },
      ],
    },
    17: {
      weekday: ['목', '周四'],
      route: [['sunworld', '왕푸징'], ['dongsi', '둥쓰 후퉁']],
      stops: [
        {
          title: '둥쓰 후퉁', chinese: '东四胡同', point: 'dongsi', time: '09:00–10:20 · 선택 산책',
          caption: '둥쓰 후퉁 박물관은 방들이 마당을 네 면에서 둘러싼 사합원에 들어서 있어요. 바깥 골목에서는 담장과 대문이 이어지지만, 그 안쪽의 생활은 마당을 중심으로 펼쳐졌습니다.',
          storySource: 'https://english.beijing.gov.cn/latest/news/202403/t20240308_3583608.html',
          poster: 'assets/dongsi-film.jpg', anchor: '#day-17-stop-2',
        },
        {
          title: '왕푸징', chinese: '王府井', point: 'sunworld', time: '11:15 · 호텔 출발 목표',
          caption: '왕푸징의 ‘징(井)’은 우물이에요. 왕족의 저택이 모여 있던 거리에 물맛 좋기로 유명한 우물이 있었고, 왕부와 우물을 합쳐 지금의 이름이 됐어요. 사라졌던 우물 자리는 1998년 거리 정비 때 다시 발견됐습니다.',
          storySource: 'https://www.beijing.gov.cn/ywdt/gqrd/202410/t20241018_3922906.html',
          poster: 'assets/wangfujing-cover-desktop.webp', anchor: '#day-17-stop-4',
        },
      ],
    },
  };
  const dwell = 10_000;
  let selectedDay;
  let index = 0;
  let timer;
  let deadline;
  let remaining = dwell;
  let inView = false;
  let showing = false;
  let paused = reducedMotion.matches;
  let clip;
  let clipInView = false;
  let playerRequested = false;
  let embeddedPlayer;
  let loadedClip;
  let clipReady = false;
  let clipWaitTimer;

  function showClipStatus(message) {
    clipStatus.textContent = message;
    clipStatus.hidden = !message;
  }

  function syncEmbeddedPlayback(shouldPlay) {
    if (!embeddedPlayer) {
      if (!showing || !clipInView || document.hidden || playerRequested || !clip) return;
      playerRequested = true;
      const initPlayer = () => {
        const initialClip = clip;
        const frame = document.createElement('iframe');
        const params = new URLSearchParams({
          enablejsapi: '1', origin: location.origin, playsinline: '1', rel: '0', mute: '1',
          autoplay: paused || !clipInView || document.hidden ? '0' : '1',
          start: String(initialClip.startSeconds),
        });
        frame.src = `https://www.youtube-nocookie.com/embed/${initialClip.id}?${params}`;
        frame.title = `${title.textContent} 현장 영상`;
        frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        frame.allowFullscreen = true;
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        playerHost.replaceChildren(frame);
        new window.YT.Player(frame, { events: {
          onReady: ({ target }) => {
            embeddedPlayer = target;
            loadedClip = initialClip;
            embeddedPlayer.mute();
            syncPlayback();
          },
          onStateChange: ({ data, target }) => {
            if (clip && data === window.YT.PlayerState.PLAYING && target.getVideoData().video_id === clip.id) {
              showClipStatus('');
              if (!clipReady) {
                clipReady = true;
                syncPlayback();
              }
            }
          },
          onError: ({ data }) => {
            if (clip) {
              showClipStatus(`내장 영상 재생 오류 (${data}). 아래 YouTube 링크에서 원본을 열 수 있어요.`);
              if (!clipReady) {
                clipReady = true;
                syncPlayback();
              }
            }
          },
          onAutoplayBlocked: () => {
            if (clip) showClipStatus('자동 재생이 차단됐어요. 플레이어의 재생 버튼을 눌러주세요.');
          },
        } });
      };
      if (window.YT?.Player) initPlayer();
      else {
        window.onYouTubeIframeAPIReady = () => {
          if (clip && showing) initPlayer();
          else playerRequested = false;
        };
        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        script.addEventListener('error', () => {
          if (clip) showClipStatus('플레이어를 불러오지 못했어요. 아래 YouTube 링크에서 원본을 열 수 있어요.');
        }, { once: true });
        document.head.append(script);
      }
      return;
    }

    if (clip && loadedClip !== clip) {
      embeddedPlayer.getIframe().title = `${title.textContent} 현장 영상`;
      const video = { videoId: clip.id, startSeconds: clip.startSeconds };
      if (shouldPlay) embeddedPlayer.loadVideoById(video);
      else embeddedPlayer.cueVideoById(video);
      loadedClip = clip;
    } else if (shouldPlay && clip) embeddedPlayer.playVideo();
    else embeddedPlayer.pauseVideo();
  }

  function renderRoute(program) {
    const { route } = program;
    const locations = route.map(([point]) => dailyPoints[point]);
    const latitudes = locations.map(([, lat]) => lat);
    const longitudes = locations.map(([, , lng]) => lng);
    const centerLat = (Math.max(...latitudes) + Math.min(...latitudes)) / 2;
    const centerLng = (Math.max(...longitudes) + Math.min(...longitudes)) / 2;
    const longitudeScale = Math.cos(centerLat * Math.PI / 180);
    const latSpan = Math.max(...latitudes) - Math.min(...latitudes);
    const lngSpan = (Math.max(...longitudes) - Math.min(...longitudes)) * longitudeScale;
    const scale = Math.min(148 / (lngSpan || Infinity), 50 / (latSpan || Infinity));
    const coordinates = locations.map(([, lat, lng]) => [
      100 + (lng - centerLng) * longitudeScale * scale,
      38 - (lat - centerLat) * scale,
    ]);
    routeLine.setAttribute('points', coordinates.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '));

    const svgNamespace = 'http://www.w3.org/2000/svg';
    routePins.replaceChildren(...coordinates.map(([x, y], i) => {
      const [point, label] = route[i];
      const marker = document.createElementNS(svgNamespace, 'g');
      const pin = document.createElementNS(svgNamespace, 'circle');
      marker.dataset.routePoint = point;
      pin.setAttribute('r', '3');
      marker.setAttribute('transform', `translate(${x}, ${y})`);
      const sceneIndex = program.stops.findIndex((stop) => stop.point === point);
      if (sceneIndex >= 0) {
        marker.setAttribute('role', 'button');
        marker.setAttribute('tabindex', '0');
        marker.setAttribute('aria-label', `${label} 장면 보기`);
        marker.setAttribute('data-film-pin', String(sceneIndex));
        const hitArea = document.createElementNS(svgNamespace, 'circle');
        hitArea.setAttribute('r', '12');
        hitArea.setAttribute('class', 'day-film-map-hit');
        marker.append(hitArea);
      }
      pin.classList.add('day-film-map-dot');
      marker.append(pin);
      return marker;
    }));
    routeLabels.replaceChildren(...route.map(([point, label]) => {
      const item = document.createElement('li');
      item.dataset.routePoint = point;
      const sceneIndex = program.stops.findIndex((stop) => stop.point === point);
      if (sceneIndex < 0) {
        item.textContent = label;
      } else {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.filmPin = String(sceneIndex);
        button.textContent = label;
        item.append(button);
      }
      return item;
    }));
  }

  function updateRouteSelection(activePoint) {
    for (const marker of routePins.children) {
      const active = marker.dataset.routePoint === activePoint;
      const dot = marker.querySelector('.day-film-map-dot');
      dot.setAttribute('r', active ? '5' : '3');
      dot.classList.toggle('is-current', active);
      if (marker.hasAttribute('data-film-pin')) marker.setAttribute('aria-pressed', String(active));
    }
    for (const item of routeLabels.children) {
      const active = item.dataset.routePoint === activePoint;
      if (active) item.setAttribute('aria-current', 'location');
      else item.removeAttribute('aria-current');
      item.querySelector('button')?.setAttribute('aria-pressed', String(active));
    }
  }

  function syncPlayback() {
    clearTimeout(timer);
    if (deadline !== undefined) {
      remaining = Math.max(0, deadline - performance.now());
      deadline = undefined;
    }
    const shouldPlay = showing && inView && (!clip || clipInView) && !paused && !document.hidden;
    const shouldAdvance = shouldPlay && (!clip || clipReady);
    const playbackLabel = paused ? '재생' : '일시정지';
    toggle.textContent = paused ? '▶' : 'Ⅱ';
    toggle.setAttribute('aria-label', playbackLabel);
    toggle.title = playbackLabel;
    scene.classList.toggle('is-advancing', shouldAdvance);
    filmPanel.classList.toggle('is-advancing', shouldAdvance);
    syncEmbeddedPlayback(shouldPlay);
    if (!shouldPlay || shouldAdvance) {
      clearTimeout(clipWaitTimer);
      clipWaitTimer = undefined;
    } else if (clipWaitTimer === undefined) {
      clipWaitTimer = setTimeout(() => {
        if (clipStatus.hidden) showClipStatus('영상 로딩이 길어지고 있어요. 아래 YouTube 링크에서 원본을 열 수 있어요.');
        clipReady = true;
        syncPlayback();
      }, 15000);
    }
    if (!shouldPlay) {
      video.pause();
      return;
    }

    if (video.hasAttribute('src')) video.play().catch(() => {});
    if (!shouldAdvance) return;
    deadline = performance.now() + remaining;
    timer = setTimeout(() => selectFilm((index + 1) % programs[selectedDay].stops.length), remaining);
  }

  function selectFilm(next) {
    index = next;
    const program = programs[selectedDay];
    const film = program.stops[index];
    deadline = undefined;
    remaining = dwell;
    scene.classList.remove('is-playing', 'is-advancing', 'is-photo');
    filmPanel.classList.remove('is-advancing');
    scene.style.setProperty('--film-poster', `url("${film.poster}")`);
    void scene.offsetWidth;
    clip = film.clip;
    clipReady = false;
    clearTimeout(clipWaitTimer);
    clipWaitTimer = undefined;
    showClipStatus('');
    scene.classList.toggle('is-photo', !film.video && !clip);
    filmPanel.classList.toggle('has-player', Boolean(clip));
    playerHost.hidden = !clip;
    watchLink.hidden = !clip;
    if (clip) watchLink.href = `https://www.youtube.com/watch?v=${clip.id}&t=${clip.startSeconds}s`;
    title.textContent = film.title;
    chineseTitle.textContent = film.chinese;
    caption.textContent = film.caption;
    storySource.hidden = !film.storySource;
    if (film.storySource) storySource.href = film.storySource;
    timeLabel.textContent = film.time;
    stopLink.href = film.anchor;
    credit.href = 'references.html#day-film-credits';
    palaceTour.hidden = film.point !== 'palace';
    video.poster = film.poster;
    if (film.video) video.src = film.video;
    else if (video.hasAttribute('src')) {
      video.removeAttribute('src');
      video.load();
    }
    selectButtons.forEach((button, i) => {
      button.querySelector('[lang]').textContent = program.stops[i].chinese;
      button.querySelector('small').textContent = program.stops[i].title;
      button.setAttribute('aria-pressed', String(i === index));
    });
    updateRouteSelection(film.point);
    syncPlayback();
  }

  function setView(show) {
    showing = show;
    filmPanel.hidden = !show;
    atlas.classList.toggle('is-film-visible', show);
    returnButton.hidden = show || !programs[selectedDay];
    syncPlayback();
  }

  function setDay(day) {
    if (selectedDay === day) return;
    selectedDay = day;
    const program = programs[day];
    if (program) {
      dateLabel.dateTime = `2026-12-${day}`;
      dateLabel.textContent = `12.${day} ${program.weekday[0]}`;
      weekdayLabel.textContent = program.weekday[1];
      filmPanel.querySelector('.day-film-stops').setAttribute('aria-label', `${day}일 장면 선택`);
      renderRoute(program);
      selectFilm(0);
      setView(true);
    } else {
      setView(false);
    }
  }

  video.addEventListener('playing', () => scene.classList.add('is-playing'));
  toggle.addEventListener('click', () => {
    paused = !paused;
    syncPlayback();
  });
  selectButtons.forEach((button, i) => button.addEventListener('click', () => selectFilm(i)));
  const mapWidget = filmPanel.querySelector('.day-film-map');
  mapWidget.addEventListener('click', (event) => {
    const target = event.target.closest('[data-film-pin]');
    if (target) selectFilm(Number(target.dataset.filmPin));
  });
  routePins.addEventListener('keydown', (event) => {
    const target = event.target.closest('[data-film-pin]');
    if (!target || !['Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    selectFilm(Number(target.dataset.filmPin));
  });
  filmPanel.querySelector('[data-film-map]').addEventListener('click', () => {
    setView(false);
    returnButton.focus();
  });
  returnButton.addEventListener('click', () => {
    setView(true);
    toggle.focus();
  });
  document.addEventListener('visibilitychange', syncPlayback);
  reducedMotion.addEventListener('change', ({ matches }) => {
    paused = matches;
    syncPlayback();
  });
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncPlayback();
  }, { threshold: .2 }).observe(atlas);
  new IntersectionObserver(([entry]) => {
    clipInView = entry.intersectionRatio >= .5;
    if (clip) syncPlayback();
  }, { threshold: .5 }).observe(playerHost);

  document.addEventListener('itinerary:planner-date', (event) => setDay(event.detail));
  document.addEventListener('itinerary:map-date', (event) => setDay(event.detail));
  setDay(Number(atlas.querySelector('[data-map-day][aria-pressed="true"]')?.dataset.mapDay));
}
