// Conceptual illustrations. No measured tracks or project data are embedded.
window.MapFigures = (() => {
  "use strict";
  function seeded(n) {
    return () => {
      n=(Math.imul(n,1664525)+1013904223)>>>0;
      return n/4294967296;
    };
  }
  // A map preview and several card illustrations can share one document.
  let serial=0;
  function draw(kind,c,lang) {
    const id="diagram-"+(++serial);
    const zh=lang.startsWith("zh"), trad=lang==="zh-Hant";
    const rnd=seeded(75),ink="#72c8fb";
    let svg=`<defs><pattern id="${id}-stipple" width="15" height="15" patternUnits="userSpaceOnUse"><circle cx="7" cy="7" r=".8" fill="#8abefa" opacity=".24"/></pattern>
    <filter id="${id}-glow" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="2.5" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><rect width="500" height="172" fill="url(#${id}-stipple)"/>`;
    function path(d,stroke=ink,width=1,attr=""){svg+=`<path d="${d}" fill="none" stroke="${stroke}" stroke-linejoin="round" stroke-linecap="round" stroke-width="${width}" ${attr}/>`}
    // Batch the dense point clouds so each switch creates only a few SVG paths.
    const clouds = new Map();
    function particle(x,y,r,color) {
        const width=Math.max(.6,Math.round(r*4)/2);
        const key=color+" "+width;
        clouds.set(key,(clouds.get(key)||"")+"M"+x.toFixed(1)+" "+y.toFixed(1)+"h.01");
    }
    function paintClouds() {
        for (const [key,d] of clouds) {
            const [color,width]=key.split(" ");
            path(d,color,width,'opacity=".73"');
        }
        clouds.clear();
    }
    function dot(x,y,r=2,fill=c,attr=""){svg+=`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${attr}/>`}
    function text(x,y,t,color=ink,n=10){svg+=`<text x="${x}" y="${y}" fill="${color}" font-size="${n}" font-family="Consolas,Microsoft YaHei,sans-serif" text-anchor="middle">${t}</text>`}
    function line(points,color=ink,w=1,a=""){path("M"+points.join("L"),color,w,a)}
    function halo(x,y){dot(x,y,7,c,'opacity=".16"');dot(x,y,4,"#07152a",`stroke="${c}" stroke-width="1.6"`);dot(x,y,1.7)}
    function box(P,x,y,w,d,h,col=ink) {
        const a=P(x,y,h),b=P(x+w,y,h),k=P(x+w,y+d,h),j=P(x,y+d,h),f=P(x+w,y),g=P(x+w,y+d),v=P(x,y+d);
        for(const [pts,fill] of [[[b,f,g,k],"#132f50"],[[k,g,v,j],"#0a2139"],[[a,b,k,j],"#294563"]]){
          svg+=`<polygon points="${pts.join(' ')}" fill="${fill}" stroke="${col}" stroke-opacity=".84" stroke-width=".83"/>`;
        }
    }
    const dim='opacity=".26"',shine=`filter="url(#${id}-glow)"`;
    if(kind==="library") {
      const P=(x,y,z=0)=>[234+19*x-18*y,18+6*x+5.65*y-z];
      for(let i=0;i<=12;i++){line([P(i,0),P(i,11)],ink,.72,dim);if(i<12)line([P(0,i),P(12,i)],ink,.72,dim)}
      line([P(0,0),P(12,0),P(12,11),P(0,11),P(0,0)],ink,.9,'opacity=".6"');
      for(let y=1;y<10;y+=2)for(const x of [2,7]){
          box(P,x,y,3,.65,12);
          for(let h=3;h<12;h+=4)line([P(x,y+.65,h),P(x+3,y+.65,h)],ink,.7,'opacity=".78"');
          for(let j=1;j<24;j++){let xx=x+3*rnd(),hh=3+4*Math.floor(3*rnd());line([P(xx,y+.65,hh),P(xx,y+.65,hh-2)],ink,.65)}
      }
      const steps=[[.55,9.8],[.55,8.25],[5.9,8.25],[5.9,4.3],[11.1,4.3],[11.1,1.1]].map(([x,y])=>P(x,y,3));
      line(steps,"#071328",5);line(steps,c,2.1,shine+' data-route');
      steps.forEach(([x,y],i)=>i===0||i===steps.length-1?halo(x,y):dot(x,y,2.2,"#ffeed3"));
      text(54,69,zh?(trad?"起點":"起点"):"Start",c,11);text(449,76,zh?(trad?"終點":"终点"):"End",c,11);
      const [x,y]=steps[0];dot(x,y,4,"white",shine+' data-tracker opacity="0"');
    }else if(kind==="vision"){
        const P=(x,y,z=0)=>[179+23*x-20*y,37+6.4*x+6*y-z];
        for(let i=0;i<=12;i++){line([P(i,0),P(i,6)],ink,.7,dim);if(i<7)line([P(0,i),P(12,i)],ink,.7,dim)}
        for(let i=0;i<3;i++){const a=2+3.5*i;box(P,a,1.6,2.3,2.4,24);
          for(let j=0;j<360;j++){const [x,y]=P(a+rnd()*2.3,1.6+rnd()*2.4,24);particle(x,y,rnd()*.85,i===1?c:ink)}
        }
        paintClouds();
        path('M208 39h-14v12m109 0V39h-14M208 101h-14v-12m109 0v12h-14',c,1.9,shine);
        line([[303,39],[329,21],[390,21]],c);dot(303,39);text(361,16,zh?(trad?"目標物體":"目标物体"):"Target",c,11);
        for(let j=0;j<16;j++)path('M195 '+(41+j*3.8)+'h108',c,.75,'opacity=".25"')
    }else if(kind==="agents"){
        const names=!zh ? ["Sense","Plan","Act","Check"] : trad ? ["感知","規劃","執行","檢查"] : ["感知","规划","执行","检查"];
        line([[59,68],[440,68]],ink,1.8,'opacity=".54"');
        for(let i=0;i<4;i++){
            const x=60+i*127;dot(x,68,23,"#0d1a30",`stroke="${i===2?c:ink}" stroke-opacity=".8"`);
            text(x,72,names[i],"#dfefff",12);
            if(i<3){line([[x+28,68],[x+94,68]],c,1.8,shine);path(`M${x+87} 63l8 5-8 5`,c,1.6)}
        }
        path("M441 92V113Q441 122 432 122H196Q187 122 187 113V95M181 102l6-8 6 8",c,1.5,'stroke-dasharray="4 4"');
        text(313,114,!zh?"Replan on failure":trad?"失敗時重新規劃":"失败时重新规划",c,11);
    }else if(kind==="world"){
        for(let k=0;k<3;k++) {
          const x0=102+k*149,P=(x,y,z=0)=>[x0+11*(x-y),54+5*(x+y)-z];
          for(let j=0;j<=6;j++){line([P(0,j),P(6,j)],ink,.8,dim);line([P(j,0),P(j,6)],ink,.8,dim)}
          line([P(0,0),P(6,0),P(6,6),P(0,6),P(0,0)],ink,.9);
          box(P,.8,1,1.2,1.4,15);box(P,4,3.3,1.5,1.6,14);
          const v=[P(1.3,4.6,3),P(2.9,3,3),P(4.6,1.4,3)];line(v,c,1.2,'stroke-dasharray="3 3"');
          const [x,y]=v[k];halo(x,y);text(x0,135,(!zh?["Current","Forecast A","Forecast B"]:trad?["當前狀態","預測狀態 A","預測狀態 B"]:["当前状态","预测状态 A","预测状态 B"])[k],k?c:ink,11);
          if(k<2)path(`M${x0+69} 80l5 4-5 4`,c,1.6);
        }
    }else {
      for(let i=0;i<4;i++){
        for(let j=0;j<8;j++)for(let k=0;k<8;k++){
            const u=66+26*i+7*j,v=49+k*9+(j-4)*4;dot(u,v,1.45,ink,'opacity="'+(.2+.8*rnd())+'"')
        }
      }
      for(let n=0;n<10;n++){let y=36+9*n;path(`M199 ${y} C251 ${115-y*.28} 258 ${58+y*.05} 307 ${y}`,c,.95,'opacity=".6"')}
      for(let k=0;k<2;k++)for(let n=0;n<1200;n++){
          const theta=6.28*rnd(),radius=.6+.4*rnd(),scale=radius*(1+.055*Math.sin(11*theta)+.043*Math.sin(7*theta));
          const x=342+72*k+scale*33*Math.cos(theta),y=79+scale*56*Math.sin(theta);
          particle(x,y,.28+1.05*rnd(),n%3?c:ink);
      }
    }
    paintClouds();
    return svg;
  }

  // Explicit playback only. Leaving the preview stops the animation.
  function play(figure) {
    const path=figure.querySelector("[data-route]");
    const tracker=figure.querySelector("[data-tracker]");
    const length=path.getTotalLength();
    const start=performance.now();
    path.style.strokeDasharray=length+" "+length;
    let frame;
    function tick(now) {
      if (!path.isConnected) return;
      const progress=Math.min(1,Math.max(0,(now-start)/3100));
      const point=path.getPointAtLength(progress*length);
      path.style.strokeDashoffset=(1-progress)*length;
      tracker.setAttribute("cx",point.x);
      tracker.setAttribute("cy",point.y);
      tracker.setAttribute("opacity",progress<1?"1":"0");
      if (progress<1) frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  }
  return {draw,play,seeded};
})();
