// A fixed elevation field for each fictional planet. Coordinates are shared by its
// relief, graticule and places, so filtering an entry never moves its marker.
window.PlanetSurface = (() => {
  const worlds = {
    education:      {seed:13, mode:"craters", color:[242,181,114]},
    honors:         {seed:17, mode:"islands", color:[233,196,109]},
    "profile":      {seed:3,  mode:"craters", color:[132,174,215]},
    "research-log": {seed:7,  mode:"ice",     color:[84,185,228]},
    research:       {seed:11, mode:"bands",   color:[162,120,241]},
    projects:       {seed:19, mode:"bands",   color:[219,177,103]},
    work:           {seed:29, mode:"craters", color:[243,117,77]},
    social:         {seed:41, mode:"islands", color:[67,209,175]},
    journal:        {seed:67, mode:"islands", color:[78,189,247]},
    hobbies:        {seed:53, mode:"craters", color:[224,130,186]}
  };
  const cache = new Map();
  const stops = [[.22,.59],[.49,.30],[.77,.64],[.52,.79],[.20,.24],[.80,.24]];
  const sheetSize = stops.length;
  function coordinate(id, index) {
    const [x,y] = id === "profile" && index === 6 ? [.5,.53] : stops[index % sheetSize];
    const seed = worlds[id].seed;
    return [
      (seed % 3 === 1 ? 1-x : x) + .033 * Math.sin(seed+index),
      (seed % 4 === 1 ? 1-y : y) + .032 * Math.cos(seed+index)
    ];
  }
  function terrain(world) {
    const {seed,mode,color} = world;
    const width = 880, height = 404;
    const relief = document.createElement("canvas");
    relief.width = width; relief.height = height;
    const ctx = relief.getContext("2d");
    if (!ctx) return relief;
    const field = new Float32Array(width*height);
    const {sin,cos,hypot,exp} = Math;
    const pits = Array.from({length:11},(_,i) => [
      .5+.46*sin(seed*2.3+i*15.31), .5+.48*cos(seed+i*8.73), .045+.055*(1+sin(i*38.8+seed))/2
    ]);
    for (let j=0;j<height;j++) {
      const v = j / (height-1);
      for (let i=0;i<width;i++) {
        const u = i / (width-1), x=u*7, y=v*3.9;
        const a=x+.61*sin(y*1.8+seed)+.23*cos(x*2.3-y*1.65);
        const b=y+.49*cos(x+seed*.6)+.17*sin(x*2.7+y*1.7);
        let z = .48*sin(a*1.7+b*2.5+seed) + .26*cos(a*3.24-b*1.92) + .13*sin(b*6.4+a*4.3);
        z += .055*cos(11*a+8*b) + .032*sin(17*a-13*b) + .012*cos(31*a+44*b);
        if (mode === "bands") z = z*.47+.54*sin(b*5.8+.6*sin(a*1.9+seed))+.12*cos(12*b+a);
        if (mode === "ice") z += .21*cos(5*(a+b)+.7*sin(b*4.3));
        if (mode === "craters") {
          z *= .6;
          for (const [px,py,r] of pits) {
            const d=hypot((u-px)*1.68,v-py)/r;
            if (d < 1.45) z += .44*exp(-((d-1)**2)*32)-.42*exp(-(d*d)*2.5);
          }
        }
        field[j*width+i]=z;
      }
    }
    const raster = ctx.createImageData(width,height);
    for(let j=0;j<height;j++){
      for(let i=0;i<width;i++){
        const n=j*width+i, z=field[n];
        const dx=field[j*width+Math.max(0,i-1)]-z;
        const dy=field[Math.max(0,j-1)*width+i]-z;
        const contour=Math.abs(z - .14*Math.round(z/.14));
        const ink=Math.max(0,1-contour/Math.min(.041,.003+.85*hypot(dx,dy)));
        const land=mode==="islands" && z<-.09 ? .54 : 1;
        const light=Math.max(.04,Math.min(.76,.185+.12*z+1.6*dx+1.92*dy+.23*ink))*land;
        raster.data[4*n]=8+color[0]*light;
        raster.data[4*n+1]=18+color[1]*light;
        raster.data[4*n+2]=29+color[2]*light;
        raster.data[4*n+3]=255;
      }
    }
    ctx.putImageData(raster,0,0);
    return relief;
  }
  function draw(canvas,id,points) {
    const ctx=canvas.getContext("2d");
    if (!ctx) return;
    if (!cache.has(id)) cache.set(id, terrain(worlds[id]));
    const w=canvas.width, h=canvas.height;
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(cache.get(id),0,0,w,h);
    ctx.strokeStyle="rgba(213,233,255,.36)";
    ctx.lineWidth=1;
    ctx.beginPath();
    for (let x=0;x<w;x+=w/96) {
      ctx.moveTo(x,0);ctx.lineTo(x,7);ctx.moveTo(x,h);ctx.lineTo(x,h-7);
    }
    for (let y=0;y<h;y+=h/48) {
      ctx.moveTo(0,y);ctx.lineTo(7,y);ctx.moveTo(w,y);ctx.lineTo(w-7,y);
    }
    ctx.stroke();
    ctx.strokeStyle="rgba(200,225,245,.19)";
    ctx.lineWidth=1;
    ctx.beginPath();
    for(let i=1;i<12;i++){ const x=w*i/12; ctx.moveTo(x,0);ctx.lineTo(x,h); }
    for(let i=1;i<6;i++){ const y=h*i/6;ctx.moveTo(0,y);ctx.lineTo(w,y); }
    ctx.stroke();
    ctx.setLineDash([5,7]);
    ctx.strokeStyle="rgba(246,247,235,.60)";
    ctx.lineWidth=2;
    ctx.beginPath();
    points.forEach(([x,y],i) => i ? ctx.lineTo(x*w,y*h) : ctx.moveTo(x*w,y*h));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  return {coordinate,draw,sheetSize};
})();
