// A synthetic floor and table, measured in centimetres.
window.mountCloudSlice = function (container) {
  const canvas = container.querySelector("canvas");
  const heightInput = container.querySelector("input");
  const heightValue = container.querySelector("[data-height]");
  const pointCount = container.querySelector("[data-points]");
  const context = canvas.getContext("2d");
  const points = [];
  for (let x = -84; x <= 84; x += 4) {
    for (let z = -60; z <= 60; z += 4) points.push([x, 0, z]);
  }
  for (let x = -58; x <= 58; x += 2) {
    for (let z = -34; z <= 34; z += 2) points.push([x, 75, z]);
  }
  for (const legX of [-50, 50]) {
    for (const legZ of [-26, 26]) {
      for (let y = 2; y < 75; y += 2) {
        for (const dx of [-2, 2]) {
          for (const dz of [-2, 2]) points.push([legX + dx, y, legZ + dz]);
        }
      }
    }
  }
  function project([x, y, z]) {
    return [300 + 1.75 * (x - .64 * z), 179 + 1.38 * (.23 * x + .35 * z - y)];
  }
  const projected = points.map((point) => ({ xy: project(point), height: point[1] }));
  function draw() {
    const height = Number(heightInput.value);
    const selected = projected.filter((point) => Math.abs(point.height - height) <= 5);
    heightValue.textContent = String(height);
    pointCount.textContent = String(selected.length);
    if (!context) return;
    context.setTransform(1.5, 0, 0, 1.5, 0, 0);
    context.clearRect(0, 0, 600, 260);
    context.fillStyle = "rgba(139,185,231,.45)";
    for (const { xy: [x, y] } of projected) context.fillRect(x, y, 1.7, 1.7);
    context.beginPath();
    for (const [i, corner] of [[-84,-60], [84,-60], [84,60], [-84,60]].entries()) {
      const [x, y] = project([corner[0], height, corner[1]]);
      if (i === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.closePath();
    context.fillStyle = "rgba(244,176,91,.075)";
    context.fill();
    context.strokeStyle = "rgba(254,198,129,.78)";
    context.stroke();
    context.fillStyle = "#ffcd8f";
    for (const { xy: [x, y] } of selected) context.fillRect(x, y, 2.1, 2.1);
  }
  heightInput.addEventListener("input", draw);
  draw();
};
