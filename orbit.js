// Orbiting nebulae and the camera that approaches the selected region.
window.makeUniverse = function (sectors, clouds) {
  const $ = (s) => document.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);

  let W = innerWidth, H = innerHeight, DPR = Math.min(devicePixelRatio || 1, 2);
  let cx = W / 2, cy = H / 2;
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
      const s = Math.random() < 0.97 ? rand(0.4, 1) : rand(.96, 1.4);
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
      const size = Math.max(0.35, depth * 1.95);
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
  const paths = system.querySelector(".paths");
  // Rebuild only when a channel appears or disappears. Keep the remaining
  // destinations equally spaced, irrespective of their original index.
  const lanes=[1.01,.89,1.055];
  let nodes=[];
  function reset(list) {
    for (const node of nodes) node.anchor.remove();
    nodes=list.map((sector,index)=>{
    const anchor = document.createElement("a");
    anchor.href = "#" + sector.id;
    anchor.className = "planet-wrap";
    anchor.style.setProperty("--c", sector.color);
    anchor.style.setProperty("--sprite",clouds[sector.id].sprite);
    anchor.innerHTML = '<span class="nebula-image" aria-hidden="true"></span><span class="planet-label" dir="auto"><span class="zh"></span></span>';
    system.append(anchor);
    return {sector, anchor, lane:lanes[index%3], phase:Math.PI*(1.25+2*index/list.length)};
    });
  }
  reset(sectors);
  let active = true, motion = true, inView = true, flight = false, frame = 0, last = 0, nextMeteor = 0;
  let rx, ry, tilt, angle = 0, coreSize;
  function drawGuides() {
    const rings = lanes.map((lane,i) => {
      const x = rx*lane, y = ry*lane;
      const pins = [i*2+.5,i*2+2.75].map(a =>
        `<circle cx="${x*Math.cos(a)}" cy="${y*Math.sin(a)}" r="2.1"/>`).join("");
      return `<ellipse rx="${x}" ry="${y}" class="lane-${i}"/>`+pins;
    });
    paths.innerHTML = `<g transform="translate(${cx} ${cy}) rotate(${tilt*180/Math.PI})">
      ${rings.join("")}<ellipse rx="${rx*.72}" ry="${ry*.72}" class="dots"/>
      <path d="M ${-rx*1.1} 0 h 14 M ${rx*1.1} 0 h -14 M0 ${-ry*1.1} v 11 M0 ${ry*1.1} v -11"/>
    </g>`;
  }
  function place(dt) {
    const stable = flight || system.querySelector("a:is(:hover,:focus-visible)");
    if (!stable) {
      angle += dt * 2*Math.PI / 210;
      const dx = motion ? mouse.sx * Math.min(20,W*.02) : 0;
      const dy = motion ? mouse.sy * 14 : 0;
      system.style.translate = dx+"px "+dy+"px";
    }
    const cos = Math.cos(tilt), sin = Math.sin(tilt);
    for (const node of nodes) {
      const a = angle+node.phase, z = Math.sin(a);
      const u = rx*node.lane*Math.cos(a), v = ry*node.lane*z;
      node.x = cx + u*cos - v*sin;
      node.y = cy + u*sin + v*cos;
      const d = node.size/2;
      node.anchor.style.transform = `translate3d(${node.x-d}px,${node.y-d}px,0)`;
      node.anchor.style.setProperty("--depth", (1 + .095*z).toFixed(3));
    }
  }
  function layout() {
    if (!active || !stage.clientWidth || !stage.clientHeight) return;
    W = stage.clientWidth; H = stage.clientHeight;
    DPR = Math.min(devicePixelRatio || 1, 2);
    cvs.width = Math.round(W * DPR); cvs.height = Math.round(H * DPR);
    const small = W <= 760;
    cx = W * (small ? .5 : .672);
    cy = H * (small ? .43 : .469);
    mouse.x = cx; mouse.y = cy;
    tilt = small ? -.085 : -.135;
    const maxLabel = Math.max(0,...nodes.map(n=>n.anchor.querySelector(".planet-label").offsetWidth));
    const unit = small ? clamp(Math.min(W*.144,H*.144),44,79)
                       : clamp(Math.min(W*.072,H*.166),60,152);
    rx = Math.min(W*(small ? .38 : .248), (W-cx-Math.max(maxLabel,unit)/2-12)/1.065, H*.76);
    ry = Math.min(H*(small ? .317 : .333), rx*(small ? 1.21 : .86));
    coreSize = Math.min(rx*1.31, ry*1.99);
    sun.style.width = coreSize+"px";
    sun.style.height = coreSize*.56+"px";
    sun.style.transform = `translate(${cx-coreSize*.5}px,${cy-coreSize*.28}px)`;
    for (const node of nodes) {
      node.size = unit*(.84+node.sector.size/295);
      node.anchor.style.width = node.anchor.style.height = node.size+"px";
    }
    drawGuides();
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
  });
  stage.addEventListener("pointerleave",() => {mouse.x = cx; mouse.y = cy;});
  new ResizeObserver(layout).observe(stage);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    schedule();
  }).observe(stage);
  document.addEventListener("visibilitychange", schedule);
  layout();
  return {
    labels(textFor,list,showProfile) {
      if(list.length!==nodes.length || nodes.some((n,i)=>list[i]!==n.sector)) reset(list);
      sun.hidden=!showProfile;
      sun.querySelector(".zh").textContent=showProfile?textFor("profile"):"";
      if(showProfile) sun.setAttribute("aria-label",textFor("profile"));
      else sun.removeAttribute("aria-label");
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
