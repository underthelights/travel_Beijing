'use strict';

const palaceFlightLaunchers = document.querySelectorAll('[data-flyover-toggle]');
const palaceFlightDialog = document.querySelector('.palace-flight');

if (palaceFlightLaunchers.length && palaceFlightDialog) {
  const stage = palaceFlightDialog.querySelector('[data-flight-stage]');
  const caption = palaceFlightDialog.querySelector('[data-flight-caption]');
  const replay = palaceFlightDialog.querySelector('[data-flight-replay]');
  let flightModule;
  let stopFlight;
  let session = 0;
  let launcher;

  async function runFlight() {
    const current = ++session;
    stopFlight?.();
    stopFlight = undefined;
    replay.hidden = true;
    caption.textContent = '3D 장면 불러오는 중';
    try {
      flightModule ??= import('./palace-flight.js?v=1');
      const { playPalaceFlight } = await flightModule;
      if (current !== session || !palaceFlightDialog.open) return;
      stopFlight = playPalaceFlight(stage, (text) => {
        caption.textContent = text;
      }, () => {
        replay.hidden = false;
      });
    } catch {
      flightModule = undefined;
      if (current === session && palaceFlightDialog.open) {
        caption.textContent = '이 환경에서 3D 장면을 재생할 수 없습니다.';
      }
    }
  }

  for (const button of palaceFlightLaunchers) {
    button.addEventListener('click', () => {
      launcher = button;
      palaceFlightDialog.showModal();
      runFlight();
    });
  }
  replay.addEventListener('click', runFlight);
  palaceFlightDialog.querySelector('[data-flight-close]').addEventListener('click', () => palaceFlightDialog.close());
  palaceFlightDialog.addEventListener('close', () => {
    session += 1;
    stopFlight?.();
    stopFlight = undefined;
    launcher?.focus({ preventScroll: true });
  });
}
