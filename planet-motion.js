// The guides and their planets share the same orthographic projection.
window.PlanetMotion = (() => {
  const skins = new Set(["ringed", "earth", "mars", "gas", "frost", "aurora", "binary", "volcanic"]);
  let system = null, visible = false, motion = false;

  function layout() {
    if (!system?.isConnected || !system.clientWidth) return;
    const width = system.clientWidth, height = system.clientHeight;
    const rings = [...system.querySelectorAll(".world-orbit")];
    const compact = width < 420;
    const mid = rings.length === 1 ? .65 : .5;
    // The moons share an orbital period. Stagger their starting angles and
    // keep enough clearance for the central planet throughout a revolution.
    const start = [0, 0, -.34, -.32, -.7, -.42, -.14, -.28][rings.length] || 0;
    for (const [i, orbit] of rings.entries()) {
      const band = Number(orbit.dataset.band)-mid;
      const rx = Math.min(width*(.35+.075*band), width*.5-(compact?38:58));
      const ry = Math.min(height*.5-(compact?51:63),height*(.305+.065*band));
      orbit.style.setProperty("--rx",rx+"px");
      orbit.style.setProperty("--ry",ry+"px");
      const link = orbit.querySelector("a");
      link.style.setProperty("--start", (start+2*Math.PI*i/rings.length)+"rad");
    }
  }

  function playback() {
    if (!system) return;
    for (const video of system.querySelectorAll(".planet-spin")) {
      if (motion && visible && !document.hidden) {
        video.playbackRate = video.closest(".arrival-planet") ? .72 : .88;
        video.play().catch(() => {}); // The painted still is the autoplay fallback.
      } else {
        video.pause();
      }
    }
  }

  const size = new ResizeObserver(layout);
  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.target === system) visible = entry.isIntersecting;
    }
    playback();
  });
  document.addEventListener("visibilitychange", playback);
  document.addEventListener("playing", event => {
    if (event.target.matches(".planet-spin")) event.target.classList.add("ready");
  }, true);

  return {
    texture(type) {
      type=type==="dunes"?"volcanic":type==="medal"?"aurora":type;
      return skins.has(type)
        ? `<video class="planet-spin" src="./art/world-${type}.mp4?v=light1" preload="none" muted loop playsinline disablepictureinpicture tabindex="-1"></video>`
        : "";
    },
    mount(next) {
      visible = false;
      playback();
      size.disconnect();
      visibility.disconnect();
      system = next;
      if (system) {
        layout();
        size.observe(system);
        visibility.observe(system);
      }
    },
    refresh() { layout(); playback(); },
    setMotion(value) { motion = value; playback(); }
  };
})();
