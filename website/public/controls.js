const film = document.querySelector("video"),
  motion = matchMedia("(prefers-reduced-motion: reduce)");
function syncPlayback() {
  if (motion.matches) film.pause();
  else film.play().catch(() => {}); // Keep the poster when autoplay is blocked.
}
motion.addEventListener("change", syncPlayback);
syncPlayback();
