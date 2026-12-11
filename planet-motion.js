// The guides and their planets share the same orthographic projection.
window.PlanetMotion = (() => {
  const skins = new Set(["ringed", "earth", "mars", "gas", "dunes", "binary", "volcanic"]);
  let system = null, visible = false, motion = false;

  function layout() {
    if (!system?.isConnected || !system.clientWidth) return;
    const width = system.clientWidth, height = system.clientHeight;
    const rings = [...system.querySelectorAll(".world-orbit")];
    const core = system.querySelector(".arrival-planet").offsetWidth * .36;
    const occupied = [{x:0, y:0, halfWidth:core, halfHeight:core}];
    for (const [index, orbit] of rings.entries()) {
      const band = Number(orbit.dataset.band);
      const oldRadius = width * (.25 + .10*band);
      const oldMinor = height * (.24 + .12*band);
      const inclination = 2 * Math.acos(Math.min(1, oldMinor/oldRadius));
      const research = system.dataset.sector === "research";
      const radius = width * (research ? .17 + .22*band : .30 + (band-.5)*.10*1.25);
      // Keep the four research paths nested and legible even on narrow screens.
      const projected = research ? -radius*(.64-.08*band) : radius*Math.cos(inclination);
      orbit.style.setProperty("--rx", radius + "px");
      orbit.style.setProperty("--ry", Math.abs(projected) + "px");
      orbit.style.setProperty("--orbit-sign", projected < 0 ? -1 : 1);
      // Ellipses can appear nearly edge-on. Choose an entry position with room
      // for its label, including when reduced motion freezes this arrangement.
      const link = orbit.querySelector("a"), label = link.querySelector(".world-label");
      const halfWidth = Math.max(link.offsetWidth, label.offsetWidth)/2;
      const halfHeight = (link.offsetWidth + label.offsetHeight)/2;
      const roll = parseFloat(orbit.style.getPropertyValue("--roll")) * Math.PI/180;
      let best = null;
      for (let step = 0; step < 48; step++) {
        const angle = 2*Math.PI*(index/rings.length + step/48);
        const u = radius*Math.cos(angle), v = projected*Math.sin(angle);
        const x = u*Math.cos(roll) - v*Math.sin(roll);
        const y = u*Math.sin(roll) + v*Math.cos(roll) + label.offsetHeight/2;
        const score = Math.min(...occupied.map(box => Math.max(
          Math.abs(x-box.x)/(halfWidth+box.halfWidth),
          Math.abs(y-box.y)/(halfHeight+box.halfHeight)
        )));
        if (!best || score > best.score) best = {score, angle, x, y, halfWidth, halfHeight};
      }
      link.style.setProperty("--start", best.angle + "rad");
      occupied.push(best);
    }
  }

  function playback() {
    if (!system) return;
    for (const video of system.querySelectorAll(".planet-spin")) {
      if (motion && visible && !document.hidden) {
        video.playbackRate = video.closest(".arrival-planet") ? .65 : .85;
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
      return skins.has(type)
        ? `<video class="planet-spin" src="./art/spin-${type}.mp4" preload="none" muted loop playsinline disablepictureinpicture tabindex="-1"></video>`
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
