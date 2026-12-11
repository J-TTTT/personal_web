// Orbiting nebulae and the camera that approaches the selected region.
window.makeUniverse = function (sectors, clouds) {
  const $ = (s) => document.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);

  let W = innerWidth, H = innerHeight, DPR = Math.min(devicePixelRatio || 1, 2);
  let cx = W / 2, cy = H / 2, K = 1;
  const mouse = { x: W / 2, y: H / 2, sx: 0, sy: 0 };

  /* =======================================================
   *  1. 星空背景（3D 星点 + 银河背景 + 流星）
   * ======================================================= */
  const cvs = $("#stars");
  const ctx = cvs.getContext("2d");
  const backdrop = document.createElement("canvas");
  const STAR_COLORS = ["255,255,255", "200,225,255", "170,205,255", "255,236,200", "220,210,255"];
  const warp = { speed: 0.35, target: 0.35 };
  let stars = [];
  let meteors = [];

  function newStar(randomZ) {
    return {
      x: rand(-1, 1) * W,
      y: rand(-1, 1) * H,
      z: randomZ ? rand(1, W) : W,
      c: STAR_COLORS[(Math.random() * STAR_COLORS.length) | 0],
      tw: Math.random() * Math.PI * 2,
    };
  }

  function buildBackdrop() {
    const m = 60;
    backdrop.width = (W + m * 2) * DPR;
    backdrop.height = (H + m * 2) * DPR;
    const b = backdrop.getContext("2d");
    b.scale(DPR, DPR);
    const bw = W + m * 2, bh = H + m * 2;
    // 银河带
    b.save();
    b.translate(bw / 2, bh / 2);
    b.rotate(-0.42);
    const band = b.createLinearGradient(0, -bh * 0.3, 0, bh * 0.3);
    band.addColorStop(0, "rgba(80,120,255,0)");
    band.addColorStop(0.5, "rgba(120,150,255,0.07)");
    band.addColorStop(1, "rgba(80,120,255,0)");
    b.fillStyle = band;
    b.fillRect(-bw, -bh * 0.3, bw * 2, bh * 0.6);
    const n = Math.round((bw * bh) / 900);
    for (let i = 0; i < n; i++) {
      const g = (Math.random() + Math.random() + Math.random() - 1.5) * bh * 0.22;
      b.fillStyle = `rgba(${STAR_COLORS[i % 5]},${rand(0.08, 0.5)})`;
      b.fillRect(rand(-bw, bw), g, rand(0.4, 1.1), rand(0.4, 1.1));
    }
    b.restore();
    // 全天散布暗星
    const n2 = Math.round((bw * bh) / 1400);
    for (let i = 0; i < n2; i++) {
      b.fillStyle = `rgba(${STAR_COLORS[i % 5]},${rand(0.1, 0.6)})`;
      const s = Math.random() < 0.97 ? rand(0.4, 1) : rand(1.2, 1.8);
      b.beginPath();
      b.arc(rand(0, bw), rand(0, bh), s, 0, Math.PI * 2);
      b.fill();
    }
  }

  function initStars() {
    const n = Math.round(clamp((W * H) / 2600, 220, 700));
    stars = Array.from({ length: n }, () => newStar(true));
  }

  function spawnMeteor() {
    const fromLeft = Math.random() < 0.5;
    meteors.push({
      x: fromLeft ? rand(-100, W * 0.5) : rand(W * 0.5, W + 100),
      y: rand(-50, H * 0.4),
      vx: (fromLeft ? 1 : -1) * rand(7, 12),
      vy: rand(3, 6),
      life: 1,
    });
  }

  function drawStars(t, frames) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    mouse.sx += ((mouse.x - cx) / W - mouse.sx) * 0.05;
    mouse.sy += ((mouse.y - cy) / H - mouse.sy) * 0.05;

    ctx.drawImage(backdrop, 0, 0, backdrop.width, backdrop.height, -60 - mouse.sx * 20, -60 - mouse.sy * 20, W + 120, H + 120);

    warp.speed += (warp.target - warp.speed) * 0.035;
    const fl = W * 0.5;
    const streak = warp.speed > 3;
    for (const s of stars) {
      s.z -= warp.speed * frames;
      if (s.z <= 1) { Object.assign(s, newStar(false)); continue; }
      const k = fl / s.z;
      const depth = 1 - s.z / W;
      const px = mouse.sx * depth * 60, py = mouse.sy * depth * 60;
      const x = cx + s.x * k - px, y = cy + s.y * k - py;
      if (x < -20 || x > W + 20 || y < -20 || y > H + 20) { Object.assign(s, newStar(false)); continue; }
      const size = Math.max(0.35, depth * 2.3);
      const alpha = clamp(depth * 1.2, 0.1, 1) * (0.65 + 0.35 * Math.sin(t * 0.002 + s.tw));
      if (streak) {
        const k2 = fl / (s.z + warp.speed * 2.2);
        ctx.strokeStyle = `rgba(${s.c},${alpha})`;
        ctx.lineWidth = size;
        ctx.beginPath();
        ctx.moveTo(cx + s.x * k2 - px, cy + s.y * k2 - py);
        ctx.lineTo(x, y);
        ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(${s.c},${alpha})`;
        if (size < 1.2) ctx.fillRect(x, y, size, size);
        else {
          ctx.beginPath(); ctx.arc(x, y, size * 0.7, 0, Math.PI * 2); ctx.fill();
          if (size > 1.8) { // 星芒
            ctx.fillStyle = `rgba(${s.c},${alpha * 0.25})`;
            ctx.fillRect(x - size * 3, y - 0.3, size * 6, 0.6);
            ctx.fillRect(x - 0.3, y - size * 3, 0.6, size * 6);
          }
        }
      }
    }

    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      m.x += m.vx * frames; m.y += m.vy * frames; m.life -= 0.012 * frames;
      if (m.life <= 0) { meteors.splice(i, 1); continue; }
      const g = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 14, m.y - m.vy * 14);
      g.addColorStop(0, `rgba(255,255,255,${m.life})`);
      g.addColorStop(1, "rgba(150,200,255,0)");
      ctx.strokeStyle = g; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x - m.vx * 14, m.y - m.vy * 14); ctx.stroke();
    }
  }


  const stage = $(".map-stage");
  const system = $("#system");
  const sun = $("#sun");
  sun.querySelector(".origin-nebula").style.backgroundImage = `url("./art/nebula-${clouds.profile.image}.webp")`;
  const nodes = sectors.map((sector, index) => {
    const guide = document.createElement("div");
    guide.className = "home-orbit";
    guide.setAttribute("aria-hidden","true");
    guide.style.setProperty("--orbit-color",sector.color);
    guide.innerHTML = '<i class="far-arc"></i><i class="near-arc"></i>';
    system.append(guide);
    const anchor = document.createElement("a");
    anchor.href = "#" + sector.id;
    anchor.className = "planet-wrap";
    anchor.style.setProperty("--c", sector.color);
    const cloud = document.createElement("span");
    cloud.className = "nebula-image";
    cloud.setAttribute("aria-hidden","true");
    cloud.style.backgroundImage = `url("./art/nebula-${clouds[sector.id].image}.webp")`;
    anchor.title = clouds[sector.id].object;
    anchor.append(cloud);
    anchor.insertAdjacentHTML("beforeend", '<span class="planet-label"><span class="zh"></span></span>');
    system.append(anchor);
    const fraction = sectors.length > 1 ? index / (sectors.length-1) : .5;
    // Stagger neighboring rings so their entries start on different sides of the core.
    return {sector, guide, anchor, fraction, period:88 + 48*fraction, phase:(30 + 140*index)*Math.PI/180};
  });
  let active = true, motion = true, inView = true, flight = false, frame = 0, last = 0, nextMeteor = 0;
  let outerRadius, focalLength, framing = 1, viewPitch = 0, viewRoll = 0, targetPitch = 0, targetRoll = 0;
  const pitchTravel = .12, rollTravel = .10;
  function project(radius, phase, pitch, roll) {
    const x = radius * Math.cos(phase), along = radius * Math.sin(phase);
    const y = along * Math.cos(pitch), z = along * Math.sin(pitch);
    const scale = focalLength / (focalLength - z);
    return {x:scale*(x*Math.cos(roll) - y*Math.sin(roll)), y:scale*(x*Math.sin(roll) + y*Math.cos(roll)), z, scale};
  }
  function fitOrbits() {
    // Frame a full revolution once per layout, including the camera's pointer travel.
    let fit = 1;
    for (const node of nodes) {
      const label = node.anchor.querySelector(".planet-label");
      const halfWidth = Math.max(node.size, label.offsetWidth) / 2;
      const below = Math.max(node.size/2, label.offsetTop + label.offsetHeight - node.size/2);
      for (const pitch of [-pitchTravel, 0, pitchTravel]) {
        for (const roll of [-rollTravel, 0, rollTravel]) {
          for (let step = 0; step < 48; step++) {
            const p = project(node.radius, step*Math.PI/24, node.pitch+pitch, node.roll+roll);
            const roomX = (p.x < 0 ? cx : W-cx) - halfWidth*p.scale - 4;
            const roomY = (p.y < 0 ? cy-node.size/2*p.scale : H-cy-below*p.scale) - 4;
            if (p.x) fit = Math.min(fit, roomX/Math.abs(p.x));
            if (p.y) fit = Math.min(fit, roomY/Math.abs(p.y));
          }
        }
      }
    }
    framing = Math.max(.01, fit);
    system.style.setProperty("--orbit-framing",framing);
  }
  function place(dt) {
    const stable = flight || system.querySelector(".planet-wrap:is(:hover,:focus-visible)");
    if (dt && !stable && (Math.abs(targetPitch-viewPitch) + Math.abs(targetRoll-viewRoll) > .0002)) {
      const weight = 1 - Math.exp(-5*dt);
      viewPitch += (targetPitch-viewPitch)*weight;
      viewRoll += (targetRoll-viewRoll)*weight;
      system.style.setProperty("--view-pitch",viewPitch+"rad");
      system.style.setProperty("--view-roll",viewRoll+"rad");
    }
    for (const node of nodes) {
      if (!stable) node.phase += dt * 2*Math.PI/node.period;
      // The guide uses the same perspective, roll and pitch in CSS. The nebula faces the viewer.
      const {x,y,z,scale} = project(node.radius, node.phase, node.pitch+viewPitch, node.roll+viewRoll);
      node.x = cx + framing*x;
      node.y = cy + framing*y;
      node.anchor.style.transform = `translate(${node.x-node.size/2}px,${node.y-node.size/2}px) scale(${scale})`;
      node.anchor.style.zIndex = String((z >= 0 ? 17 : 14) + Math.trunc(10*z/outerRadius));
      node.anchor.style.setProperty("--cloud-light",(.98 + .34*z/outerRadius).toFixed(3));
    }
  }
  function layout() {
    if (!active || !stage.clientWidth || !stage.clientHeight) return;
    W = stage.clientWidth; H = stage.clientHeight;
    DPR = Math.min(devicePixelRatio || 1, 2);
    cvs.width = Math.round(W * DPR); cvs.height = Math.round(H * DPR);
    const small = W <= 760;
    cx = W * (small ? .5 : .65);
    cy = H * .445;
    const referenceRadius = Math.min(W * (small ? .395 : .26), (W*(small ? .5 : .317)-(small ? 46 : 72))*.955, H*.63, 500);
    const radiusSpan = referenceRadius * (small ? .35 : .50) * 1.5;
    const innerRadius = referenceRadius * (small ? .48 : .30);
    outerRadius = innerRadius + radiusSpan;
    focalLength = outerRadius * 3.35;
    const pitch = Math.acos(Math.min(small ? .78 : .62, H*.26/referenceRadius));
    system.style.setProperty("--orbit-x",cx+"px");
    system.style.setProperty("--orbit-y",cy+"px");
    system.style.setProperty("--focal-length",focalLength+"px");
    K = clamp(referenceRadius / 410, .58, 1.3);
    const diameter = small ? Math.min(W*.215,H*.26) : 172*K;
    sun.style.width = sun.style.height = diameter + "px";
    sun.style.transform = `translate(${cx - diameter / 2}px,${cy - diameter / 2}px)`;
    for (const node of nodes) {
      node.radius = innerRadius + radiusSpan*node.fraction;
      node.pitch = pitch + (node.fraction-.5)*.24*3;
      node.roll = -.135 + (node.fraction-.5)*.37*3;
      node.guide.style.setProperty("--diameter",2*node.radius+"px");
      node.guide.style.setProperty("--pitch",node.pitch+"rad");
      node.guide.style.setProperty("--roll",node.roll+"rad");
      node.size = small ? clamp(node.sector.size+4,46,Math.min(64,H*.19)) : (node.sector.size+42)*K;
      node.anchor.style.width = node.anchor.style.height = node.size + "px";
    }
    fitOrbits();
    if (ctx) { buildBackdrop(); initStars(); drawStars(performance.now(), 0); }
    place(0);
  }
  function tick(time) {
    frame = 0;
    const dt = Math.min(.05, (time - last) / 1000);
    last = time;
    if (!nextMeteor) nextMeteor = time + 5000;
    if (time > nextMeteor && ctx) { spawnMeteor(); nextMeteor = time + rand(4500, 9500); }
    if (ctx) drawStars(time, dt * 60);
    place(dt);
    schedule();
  }
  function schedule() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (!active || !inView || !motion || document.hidden) return;
    frame = requestAnimationFrame(tick);
  }
  stage.addEventListener("pointermove", (event) => {
    if (!motion || event.pointerType === "touch") return;
    const rect = stage.getBoundingClientRect();
    mouse.x = event.clientX - rect.left; mouse.y = event.clientY - rect.top;
    targetPitch = clamp(2*(mouse.y-cy)/H,-1,1)*pitchTravel;
    targetRoll = clamp(2*(mouse.x-cx)/W,-1,1)*rollTravel;
  });
  stage.addEventListener("pointerleave",() => {targetPitch = 0; targetRoll = 0;});
  new ResizeObserver(layout).observe(stage);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    schedule();
  }).observe(stage);
  document.addEventListener("visibilitychange", schedule);
  layout();
  return {
    labels(textFor) {
      sun.querySelector(".zh").textContent = textFor("profile");
      sun.setAttribute("aria-label", textFor("profile"));
      for (const node of nodes) {
        const label = textFor(node.sector.id);
        node.anchor.querySelector(".zh").textContent = label;
        node.anchor.setAttribute("aria-label", label);
      }
    },
    setMotion(value) {
      motion = value;
      if (!motion) warp.speed = warp.target;
      schedule();
    },
    show(value) {
      active = value;
      flight = false;
      system.style.transform = "";
      warp.speed = warp.target;
      if (value) layout();
      schedule();
    },
    depart(id) {
      if (!active || !motion) return;
      flight = true;
      const node = nodes.find(n => n.sector.id === id);
      const [x,y] = node ? [node.x,node.y] : [cx,cy];
      system.style.transform = `translate(${W / 2 - x * 1.65}px,${H / 2 - y * 1.65}px) scale(1.65)`;
      warp.speed = 14;
    }
  };
};
