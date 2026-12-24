/* Shared visual metaphor. No MIDI, audio, storage, imports or network requests. */
(() => {
  'use strict';
  const root = document.querySelector('[data-instrument]');
  if (!root) return;
  const canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d');
  const buttons = [...root.querySelectorAll('[data-layer]')];
  const title = root.querySelector('[data-layer-title]');
  const description = root.querySelector('[data-layer-description]');
  const params = new URLSearchParams(location.search), token = params.get('prlToken');
  const embedded = window.parent !== window;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const layers = [
    {
      name: 'Operators', form: 'Edges', colour: '#d5ff5f',
      title: 'Operators change one MIDI event',
      example: 'Each edge represents one operation. The bright edge raises middle C (C4) by an octave to C5.'
    },
    {
      name: 'Bridges', form: 'In / Out', colour: '#63d8ff',
      title: 'Bridges translate to and from MIDI',
      example: 'One bridge maps movement from an IMU sensor to MIDI. Another sends MIDI notes as OSC messages.'
    },
    {
      name: 'Morphisms', form: 'Rotations', colour: '#bb9bff',
      title: 'Morphisms reshape a pattern',
      example: 'The tesseract turns through itself. In music, a morphism can turn a rising phrase into a cascade of echoes.'
    },
    {
      name: 'Agents', form: 'Pulses', colour: '#ff9e6b',
      title: 'Agents coordinate events in time',
      example: 'One pulse cues several paths at once. An agent could start all the echoes on the next beat.'
    }
  ];
  const [lime, cyan, violet, orange] = layers.map(layer => layer.colour);
  const vertices = Array.from({length:16}, (_,i) => [0,1,2,3].map(d => (i >> d & 1) ? 1 : -1));
  const edges = [];
  vertices.forEach((_,i) => {
    for(let d=0;d<4;d++){
      const j=i^(1<<d);
      if(j>i)edges.push([i,j]);
    }
  });
  let selected=0, phase=0, width=320, height=300, raf=0, previous=0;
  let origin=8, wave=0, turn=0;
  let paused=!embedded && params.get('motion')==='off';
  let parentActive=!embedded || params.get('motion')!=='off', inView=true;
  let pointerX=0, pointerY=0;

  function rotate(v,a,b,t){
    const x=v[a], y=v[b];
    v[a]=x*Math.cos(t)-y*Math.sin(t);
    v[b]=x*Math.sin(t)+y*Math.cos(t);
  }
  function project(v,angle){
    const p=[...v];
    // Turning in XW exchanges the inner and outer cubes in the projection.
    rotate(p,0,3,angle);
    rotate(p,1,2,.30+(selected===3 ? phase*.19 : .07*Math.sin(phase)));
    rotate(p,0,2,.44+pointerX*.35);
    rotate(p,1,3,pointerY*.25);
    const w=3.1/(3.1-p[3]), z=8/(8-p[2]*w);
    return [p[0]*w*z,p[1]*w*z];
  }
  function projection(angle){
    const points=vertices.map(v=>project(v,angle));
    const xs=points.map(p=>p[0]), ys=points.map(p=>p[1]);
    const cx=(Math.min(...xs)+Math.max(...xs))/2, cy=(Math.min(...ys)+Math.max(...ys))/2;
    const span=selected===1 ? width-116 : width*.66;
    const scale=Math.min(Math.max(1,span)/(Math.max(...xs)-Math.min(...xs)),height*.82/(Math.max(...ys)-Math.min(...ys)));
    return points.map(([x,y])=>[(x-cx)*scale,(y-cy)*scale]);
  }
  function line(a,b,colour,alpha,weight=1){
    ctx.globalAlpha=alpha;ctx.strokeStyle=colour;ctx.lineWidth=weight;
    ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();
  }
  function dot(p,r,colour,alpha=1,ring=0){
    ctx.globalAlpha=alpha;
    ctx.beginPath();ctx.arc(p[0],p[1],r,0,Math.PI*2);
    if(ring){ctx.strokeStyle=colour;ctx.lineWidth=ring;ctx.stroke();}
    else{ctx.fillStyle=colour;ctx.fill();}
  }
  function mix(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}
  function arrow(a,b,t,colour){
    const p=mix(a,b,t), angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
    for(const delta of [-.54,.54]){
      line(p,[p[0]-8*Math.cos(angle+delta),p[1]-8*Math.sin(angle+delta)],colour,1,2);
    }
  }
  function label(text,x,y,colour){
    ctx.globalAlpha=1;ctx.font='bold 12px monospace';ctx.fillStyle=colour;
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,x,y);
  }
  function wireframe(points,colour,alpha,weight){
    for(const [a,b] of edges)line(points[a],points[b],colour,alpha,weight);
  }
  function operator(points){
    const a=points[12], b=points[13];
    line(a,b,lime,.14,10);
    line(a,b,lime,1,2.5);
    arrow(a,b,.55,lime);
    for(const p of [a,b]){
      dot(p,7,lime,.45,1.3);
      dot(p,4,lime);
    }
    label('C4',a[0]-20,a[1],lime);
    label('C5',b[0]+20,b[1],lime);
  }
  function bridge(node,direction,name){
    const terminal=[direction*(width/2-25),0];
    const [a,b]=direction<0 ? [terminal,node] : [node,terminal];
    line(a,b,cyan,.16,7);
    line(a,b,cyan,.95,1.6);
    arrow(a,b,.54+.16*Math.sin(phase*3),cyan);
    for(const p of [node,terminal]){
      dot(p,7,cyan,.55,1.2);
      dot(p,3.8,cyan);
    }
    label(name,terminal[0],-direction*20,cyan);
  }
  function morphism(angle){
    // Two earlier positions keep the rotation legible even with motion off.
    for(const step of [2,1]){
      const prior=projection(angle-step*.18);
      wireframe(prior,violet,.22/step,1);
    }
  }
  function pulses(points,distances){
    for(let [i,j] of edges){
      if(distances[i]>distances[j])[i,j]=[j,i];
      const t=wave-distances[i];
      if(t<0 || t>1.45)continue;
      const a=points[i], b=points[j], head=mix(a,b,Math.min(1,t));
      const tail=mix(a,b,Math.max(0,t-.45));
      line(tail,head,orange,.22,6);
      line(tail,head,orange,.92,2);
      if(t<=1){
        dot(head,6,orange,.22);dot(head,3.2,orange);dot(head,1.4,'#fff6dc');
      }
    }
  }
  function draw(){
    if(!ctx)return;
    ctx.clearRect(0,0,width,height);
    const angle=selected===2 ? turn : selected===3 ? phase*.31 : 0;
    const points=projection(angle);
    // Each differing coordinate is a step from the cue. A single wave branches
    // along all 32 edges, meeting at the opposite point after four beats.
    const distances = selected===3 ? vertices.map(v =>
      v.reduce((n,x,d) => n + (x !== vertices[origin][d]), 0)
    ) : null;
    if(distances){
      points.forEach((p,i)=>{
        const age=wave-distances[i];
        const kick=age>0 && age<.5 ? .08*Math.sin(2*Math.PI*age) : 0;
        p[0]*=1+kick;p[1]*=1+kick;
      });
    }
    ctx.save();ctx.translate(width/2,height/2);ctx.lineCap='round';
    ctx.setLineDash([2,6]);
    line([0,8-height/2],[0,height/2-8],'#485364',.4);
    line([8-width/2,0],[width/2-8,0],'#485364',.4);
    ctx.setLineDash([]);
    if(selected===2)morphism(angle);
    if(selected===0)wireframe(points,lime,.62,1.45);
    else if(selected===2)wireframe(points,violet,.94,1.7);
    else wireframe(points,'#a8b4d2',.52,1.15);
    if(distances)pulses(points,distances);
    points.forEach((p,i)=>{
      const age=distances ? wave-distances[i] : -1;
      const hit=age>=0 ? Math.max(0,1-age*1.7) : 0;
      const r=2.1+hit*2;
      if(hit)dot(p,6+(1-hit)*10,orange,hit,1.7);
      dot(p,r+1,'#10131b');
      dot(p,r,hit ? orange : '#eff3ff',.9);
    });
    if(selected===0)operator(points);
    if(selected===1){
      bridge(points[12],-1,'IMU');
      bridge(points[11],1,'OSC');
    }
    ctx.restore();
  }
  function running(){return !!ctx && !paused && !reduced.matches && parentActive && inView && !document.hidden;}
  function frame(t){
    raf=0;if(!running())return;
    if(!previous)previous=t;
    const delta=t-previous;
    if(delta>=1000/30){
      const dt=Math.min(delta,70)/1000;
      phase+=dt*.44;
      if(selected===2)turn+=dt*.82;
      if(selected===3){
        wave+=dt*1.25;
        if(wave>4.6)wave=0;
      }
      previous=t;draw();
    }
    raf=requestAnimationFrame(frame);
  }
  function sync(){
    cancelAnimationFrame(raf);raf=0;previous=0;
    draw();if(running())raf=requestAnimationFrame(frame);
  }
  function reportSize(){if(embedded)parent.postMessage({type:'prl:resize',token,height:Math.ceil(document.body.getBoundingClientRect().height)},'*');}
  function resize(){
    width=Math.max(1,canvas.clientWidth);height=Math.max(1,canvas.clientHeight);
    const ratio=Math.min(window.devicePixelRatio||1,1.75);
    canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
    if(ctx)ctx.setTransform(ratio,0,0,ratio,0,0);draw();reportSize();
  }
  function selectLayer(index){
    if(index===3){
      if(selected===3)origin=(origin+5)%vertices.length;
      wave=running()?0:1.55;
    }
    if(index===2)turn=selected===2 ? turn+Math.PI/4 : .38;
    selected=index;
    const layer=layers[index];
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    title.textContent=layer.title;
    title.style.color=layer.colour;
    description.textContent=layer.example;
    draw();reportSize();
  }
  buttons.forEach((button,index)=>{
    const layer=layers[index];
    const glyph=document.createElement('span'), text=document.createElement('span');
    const form=document.createElement('small');
    glyph.className='symbol';glyph.setAttribute('aria-hidden','true');
    form.textContent=layer.form;
    text.append(layer.name,form);
    button.replaceChildren(glyph,text);
    button.addEventListener('click',()=>selectLayer(index));
  });
  canvas.addEventListener('pointermove',event=>{
    if(!running())return;
    const rect=canvas.getBoundingClientRect();pointerX=(event.clientX-rect.left)/rect.width-.5;pointerY=(event.clientY-rect.top)/rect.height-.5;
  });
  canvas.addEventListener('pointerleave',()=>{pointerX=0;pointerY=0;});
  window.addEventListener('message',event=>{
    if(!embedded||!token||event.source!==parent||event.data?.token!==token||event.data.type!=='prl:visibility'||typeof event.data.active!=='boolean')return;
    parentActive=event.data.active;sync();
  });
  reduced.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',()=>{cancelAnimationFrame(raf);raf=0;});
  window.addEventListener('pageshow',sync);
  if('ResizeObserver' in window)new ResizeObserver(resize).observe(root);else window.addEventListener('resize',resize);
  if('IntersectionObserver' in window)new IntersectionObserver(entries=>{inView=entries[0].isIntersecting;sync();},{threshold:0}).observe(root);
  if(!ctx)canvas.hidden=true;
  // PORTAL owns motion for its embeds. On the full site the figure itself
  // can be paused with a click, tap or keyboard, without a separate toolbar.
  if(!embedded && ctx){
    const summary=canvas.getAttribute('aria-label');
    canvas.tabIndex=0;
    canvas.setAttribute('role','button');
    function describeMotion(){
      canvas.title=reduced.matches ? '' : (paused?'Resume motion':'Pause motion');
      canvas.setAttribute('aria-label',summary+' '+canvas.title);
      canvas.setAttribute('aria-disabled',String(reduced.matches));
    }
    function toggleMotion(){
      if(reduced.matches)return;
      paused=!paused;describeMotion();sync();
    }
    canvas.addEventListener('click',toggleMotion);
    canvas.addEventListener('keydown',e=>{
      if(e.key==='Enter'||e.key===' '){e.preventDefault();toggleMotion();}
    });
    reduced.addEventListener('change',describeMotion);
    describeMotion();
  }
  selectLayer(0);resize();sync();
  if(embedded)parent.postMessage({type:'prl:ready',token},'*');
})();
