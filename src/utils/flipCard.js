export function openCardBack(event) {
  if (window.matchMedia("(hover: none), (pointer: coarse)").matches) return;
  event.currentTarget.classList.add("is-flipped");
}

export function closeCardBack(event) {
  event.currentTarget.classList.remove("is-flipped");
}
