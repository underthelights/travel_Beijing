const photoPicker = document.querySelector(".cover-photo-picker");
const coverImage = document.querySelector(".trip-cover-image");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

photoPicker.hidden = false;
photoPicker.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-photo]");
  if (!button) return;

  const selected = photoPicker.querySelector('[aria-pressed="true"]');
  if (button === selected) return;

  selected.setAttribute("aria-pressed", "false");
  button.setAttribute("aria-pressed", "true");

  const photo = new Image();
  photo.src = button.dataset.photo;
  try {
    await photo.decode();
  } catch {
    if (button.getAttribute("aria-pressed") === "true") {
      button.setAttribute("aria-pressed", "false");
      for (const option of photoPicker.querySelectorAll("button")) {
        option.setAttribute("aria-pressed", String(new URL(option.dataset.photo, document.baseURI).href === coverImage.src));
      }
    }
    return;
  }

  if (button.getAttribute("aria-pressed") !== "true") return;
  coverImage.src = photo.src;
  coverImage.alt = button.dataset.alt;
  if (!reducedMotion.matches) coverImage.animate([{ opacity: .65 }, { opacity: 1 }], { duration: 440, easing: "ease-out" });
});

for (const card of document.querySelectorAll(".trip-weather-card")) {
  const link = card.querySelector(".trip-weather-select");
  const preview = card.querySelector(".trip-weather-preview");
  const showPreview = (x, y) => {
    const left = Math.max(12, Math.min(x + 12, document.documentElement.clientWidth - preview.offsetWidth - 12));
    const top = y + 16 + preview.offsetHeight <= innerHeight
      ? y + 16
      : Math.max(12, y - preview.offsetHeight - 12);
    preview.style.setProperty("--preview-x", `${left}px`);
    preview.style.setProperty("--preview-y", `${top}px`);
    card.classList.add("is-previewing");
  };
  const hidePreview = () => card.classList.remove("is-previewing");

  link.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "touch") showPreview(event.clientX, event.clientY);
  });
  link.addEventListener("pointerleave", hidePreview);
  link.addEventListener("focus", () => {
    if (!link.matches(":focus-visible")) return;
    const bounds = link.getBoundingClientRect();
    showPreview(bounds.left, bounds.bottom);
  });
  link.addEventListener("blur", hidePreview);
  link.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hidePreview();
  });
  link.addEventListener("click", () => link.classList.add("is-opening"));
}
