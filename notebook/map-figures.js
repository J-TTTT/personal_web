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
    } else if (kind==="topology") {
      // Two connected subgraphs and the same components after separating the bridge.
      function component(x,y,flip) {
        const points=[[-37,1],[-12,-32],[25,-23],[37,1],[2,31],[-4,-2]]
          .map(([u,v])=>[x+u*flip,y+v]);
        for (const [i,j] of [[0,1],[1,2],[2,3],[3,4],[4,0],[1,5],[2,5],[4,5],[0,5]]) {
          line([points[i],points[j]],ink,1.25,'opacity=".8"');
        }
        points.forEach(([u,v],i)=>i===3 || i===5 ? halo(u,v) : dot(u,v,3.6,"#122d4b",'stroke="'+ink+'" stroke-width="1.6"'));
      }
      component(72,82,1);
      component(180,82,-1);
      path("M109 83H143",c,2.4);
      path("M126 50v65",c,1.2,'stroke-dasharray="3 4"');
      path("M247 76h40l-6-5m6 5-6 5M288 92h-40l6 5m-6-5 6-5",c,1.65);
      component(347,52,1);
      component(420,111,-1);
      text(126,137,"G",c);
      text(405,55,"G₁",c);
      text(362,115,"G₂",c);
    } else if (kind==="hardware") {
      // Board traces and an IC package with a shield inset.
      for (const side of [-1,1]) {
        for (let i=0;i<9;i++) {
          const k=i-4,y=83+10*k,x=250+side*57;
          const turn=x+side*(22+4*(4-Math.abs(k))),end=250+side*(188-14*(i%3));
          const color=i%3===1?c:ink;
          line([[x,y],[turn,y],[turn+side*22,y+k*5],[end,y+k*5]],color,1.15,'opacity=".73"');
          dot(end,y+k*5,3,"#0a1b33",'stroke="'+color+'" stroke-width="1.5"');
          path("M"+(250+side*51)+" "+y+"h"+(10*side),color,3.3);
          path("M"+(210+i*10)+" "+(83+side*51)+"v"+(10*side),ink,3.3);
        }
      }
      svg+='<rect x="199" y="32" width="102" height="102" rx="8" fill="#0c223c" stroke="'+ink+'" stroke-width="1.7"/>';
      path("M210 60V43h17m46 0h17v17m0 46v17h-17m-46 0h-17v-17",ink,1.1);
      path("M250 51Q265 60 276 60V78Q276 98 250 113Q224 98 224 78V60Q238 59 250 51Z",c,2,shine);
      path("M238 81l8 8 17-18",c,3,shine);
    } else if (kind==="robot") {
      const P=(x,y,z=0)=>[224+22*(x-y),23+7*(x+y)-z];
      for (let x=0;x<=10;x++) line([P(x,0),P(x,8)],ink,.9,dim);
      for (let y=0;y<=8;y++) line([P(0,y),P(10,y)],ink,.9,dim);
      line([P(0,0),P(10,0),P(10,8),P(0,8),P(0,0)],ink,1);
      for (const [x,y,w,d] of [[2.2,1,2,1],[5.3,5,2,1.2],[8.2,3.4,1,1]]) box(P,x,y,w,d,15);
      const waypoints=[[1.3,5.9],[4.1,5.9],[4.1,3.6],[6.5,3.6],[6.5,1.4],[9.2,1.4]].map(([x,y])=>P(x,y,2));
      line(waypoints,c,2,shine+' stroke-dasharray="4 4"');
      for (const [x,y] of waypoints.slice(1,-1)) dot(x,y,2.3,c);
      for (const x of [.57,1.58]) for (const y of [5.03,6.49]) box(P,x,y,.5,.32,6);
      box(P,.42,5.29,1.8,1.22,9,c);
      box((x,y,h=0)=>P(x,y,9+h),.81,5.48,1,.85,11);
      const [u,v]=P(1.25,5.9,22);
      path("M"+u+" "+v+"v-10",ink,1.6);
      dot(u,v-10,2.6,c,shine);
      for (const y of [5.65,6.11]) dot(...P(1.81,y,15),2,c,shine);
      const [gx,gy]=waypoints.at(-1);
      halo(gx,gy);
      path("M"+gx+" "+gy+"v-33l19 6-19 6",c,2,shine);
    } else if (kind==="pipeline") {
      // A staggered instruction schedule for an ideal five-stage pipeline.
      const stages=["IF","ID","EX","MEM","WB"];
      for (let i=0;i<7;i++) {
        const x=77+i*57;
        text(x,29,"T"+(i+1),ink);
        path("M"+x+" 37V140",ink,.8,'opacity=".34" stroke-dasharray="2 4"');
      }
      for (let row=0;row<3;row++) {
        const y=53+34*row;
        text(27,y+5,"I"+(row+1),ink);
        stages.forEach((stage,col)=>{
          const x=77+(col+row)*57,edge=col===2?c:ink;
          svg+='<rect x="'+(x-25)+'" y="'+(y-13)+'" width="50" height="26" rx="4" fill="'+edge+'" fill-opacity="'+(col===2 ? .22 : .085)+'" stroke="'+edge+'" stroke-width="1.2"/>';
          text(x,y+5,stage,col===2?c:"#d6edff");
          if(col<4) line([[x+25,y],[x+32,y]],ink);
        });
      }
    } else if (kind==="electronics") {
      // An illustrative circuit board connected to a scope, without measured values.
      const P=(x,y,z=0)=>[156+16*x-14*y,33+6*x+5*y-z];
      box(P,0,0,10,8,4);
      const board=(x,y,h=0)=>P(x,y,h+4);
      for (let i=0;i<6;i++) {
        const x=1+i*.41, y=4.87-i*.39;
        line([board(x,.7),board(x,y-.42),board(x+.42,y),board(3.7,y)],c,1.05);
        dot(...board(x,.7),1.9,c);
        const end=7+i*.34;
        line([board(6.28,y),board(end-.38,y),board(end,y+.38),board(end,6.9)],ink,1.1);
        dot(...board(end,6.9),1.9,ink);
      }
      for (const [x,y] of [[.55,.55],[9.45,.55],[.55,7.45],[9.45,7.45]]) dot(...board(x,y),3,"#061227",'stroke="'+ink+'"');
      box(board,3.7,2.55,2.58,2.58,8,c);
      for (let i=0;i<4;i++) {
        box(board,1+i*.86,6,.48,.82,4);
        box(board,6.3+i*.75,.94,.38,.35,8);
      }
      const cable=board(9.45,.55);
      line([cable,[316,cable[1]],[332,82]],c,1.6);
      halo(...cable);
      svg+='<rect x="332" y="41" width="131" height="82" rx="6" fill="#091c31" stroke="'+ink+'" stroke-width="1.5"/>';
      for(let i=0;i<7;i++) path("M"+(344+i*18)+" 49v66",ink,.8,dim);
      for(let i=0;i<5;i++) path("M340 "+(54+i*14)+"h115",ink,.8,dim);
      line(Array.from({length:111},(_,i)=>[343+i,82-21*Math.sin(i*Math.PI/27.5)]),c,1.8,shine);
    } else if (kind==="ideation") {
      // A concept sketch, deliberately independent of the competition submission.
      const sketch='stroke-dasharray="4 5" opacity=".5"';
      path("M250 9V155M173 67H327",ink,.9,sketch);
      for (let i=0;i<12;i++) {
        const a=Math.PI*i/6;
        if (Math.sin(a)>.65) continue;
        const point=r=>[250+r*Math.cos(a),67+r*Math.sin(a)];
        line([point(47),point(55)],c,1.7);
      }
      path("M235 110C235 94 213 90 213 65A37 37 0 0 1 287 65C287 90 265 94 265 110Z",c,2.1,shine);
      path("M244 109V85L232 71L242 62L250 71L258 62L268 71L256 85V109",ink,1.7);
      path("M236 117h28m-26 7h24m-21 7h18m-13 6h8",c,2.5);
      for(const [x,y] of [[57,67],[99,33],[110,110],[144,72]]) {
        line([[x,y],[181,70]],ink,1.25,sketch);
        halo(x,y);
      }
      path("M319 70h35m-7-6 7 6-7 6",c,1.7);
      const P=(x,y,z=0)=>[408+13*(x-y),79+6*(x+y)-z];
      for(const h of [0,18,36]) {
        const corners=[P(0,0,h),P(3,0,h),P(3,3,h),P(0,3,h)];
        line([...corners,corners[0]],h===36?c:ink,1.5);
        if(h===36) for(const [x,y] of corners) path("M"+x+" "+y+"v36",ink,1,sketch);
      }
    } else if (kind==="alignment") {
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
