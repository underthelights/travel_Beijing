'use strict';

const more = document.querySelector('.site-more');
const topicHeader = document.querySelector('.site-header--compact, .site-header--topics');
if (topicHeader) {
  const headerRow = topicHeader.querySelector('.compact-primary') || topicHeader;
  const updateHeaderSize = () => {
    document.documentElement.style.setProperty('--field-header-size', `${headerRow.offsetHeight}px`);
  };
  updateHeaderSize();
  new ResizeObserver(updateHeaderSize).observe(headerRow);

  const currentLink = headerRow.querySelector('.compact-primary a[aria-current], a[aria-current]');
  if (headerRow.matches('.compact-primary') && currentLink && currentLink.offsetLeft + currentLink.offsetWidth > headerRow.clientWidth) {
    headerRow.scrollLeft = currentLink.offsetLeft + currentLink.offsetWidth - headerRow.clientWidth + 4;
  }

  const cover = document.querySelector('main > .trip-cover, main > .briefing, main > .attractions-atlas, main > .guide-atlas .guide-atlas-scene');
  if (cover && topicHeader.matches('.site-header--compact') && 'IntersectionObserver' in window) {
    const coverObserver = new IntersectionObserver(([entry]) => {
      topicHeader.toggleAttribute('data-past-cover', !entry.isIntersecting);
    }, { rootMargin: '-56px 0px 0px' });
    coverObserver.observe(cover);
  }
}
document.addEventListener('click', (event) => {
  if (more?.open && !more.contains(event.target)) more.open = false;
});
more?.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !more.open) return;
  more.open = false;
  more.querySelector('summary').focus();
});
more?.querySelector('.compact-more-panel')?.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (event.target.closest('a')) more.open = false;
});

function revealFragment(hash, scroll = false) {
  if (!hash) return;
  let id;
  try {
    id = decodeURIComponent(hash.slice(1));
  } catch {
    return;
  }

  const target = document.getElementById(id);
  if (!target || target.closest('[data-timetable-source]')) return;
  let disclosure = target.closest('details');
  let opened = false;
  while (disclosure) {
    if (!disclosure.open) {
      disclosure.open = true;
      opened = true;
    }
    disclosure = disclosure.parentElement.closest('details');
  }
  if (scroll || opened) requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
}

document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest('a[href*="#"]');
  if (!link || link.origin !== location.origin || link.pathname !== location.pathname || link.search !== location.search) return;
  revealFragment(link.hash);
});
window.addEventListener('hashchange', () => revealFragment(location.hash, true));
revealFragment(location.hash, true);

const copyNotice = document.createElement('div');
copyNotice.className = 'copy-announcement';
copyNotice.setAttribute('role', 'status');
document.body.append(copyNotice);
const copyTimers = new WeakMap();
let noticeTimer;

function selectPhrase(phrase) {
  const selection = window.getSelection();
  if (!selection) return;
  const range = document.createRange();
  range.selectNodeContents(phrase);
  selection.removeAllRanges();
  selection.addRange(range);
}

document.addEventListener('click', async (event) => {
  const button = event.target.closest('.phrase-copy');
  if (!button) return;
  const phrase = button.closest('.trip-phrase').querySelector('.phrase-text');
  let copied = false;

  try {
    await navigator.clipboard.writeText(phrase.textContent.trim());
    copied = true;
  } catch {
    selectPhrase(phrase);
    try {
      copied = document.execCommand('copy');
      if (copied) window.getSelection()?.removeAllRanges();
    } catch {
      copied = false;
    }
  }

  button.dataset.copyState = copied ? 'copied' : 'selected';
  copyNotice.textContent = copied ? '중국어가 복사되었습니다.' : '중국어를 선택했습니다. 기기의 복사 기능을 사용하세요.';
  copyNotice.dataset.visible = '';
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    delete copyNotice.dataset.visible;
    copyNotice.textContent = '';
  }, copied ? 1500 : 3500);
  clearTimeout(copyTimers.get(button));
  copyTimers.set(button, setTimeout(() => delete button.dataset.copyState, 1800));
});
