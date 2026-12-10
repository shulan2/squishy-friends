'use strict';
(() => {
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  class ScreenSpill {
    constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.width=1;this.height=1;this.radius=80;this.floorY=300;this.colors=['#fff4db','#f3d9af','#caa77a'];this.reset();}
    reset(){this.volume=0;this.spread=0;this.pulse=0;this.drain=0;this.fed=false;this.drops=[];this.source={x:.5,y:.5};this.phase=0;this.canvas.setAttribute('data-flow-amount','0');this.canvas.setAttribute('data-stream-count','0');this.canvas.setAttribute('data-reached-edge','false');this.ctx.clearRect(0,0,this.width,this.height);}
    resize(width,height,dpr){this.width=Math.max(1,width);this.height=Math.max(1,height);this.canvas.width=Math.round(this.width*dpr);this.canvas.height=Math.round(this.height*dpr);this.ctx.setTransform(dpr,0,0,dpr,0,0);}
    setBounds(radius,floorY){this.radius=radius;this.floorY=floorY;}
    setSource(x,y){this.source={x:clamp(x/this.width,.03,.97),y:clamp(y/this.height,.08,.88)};}
    surge(x,y,colors,strength=1,reduced=false){
      this.setSource(x,y);this.colors=colors;this.volume=clamp(this.volume+.24*strength,0,1);this.pulse=1;this.drain=Math.max(this.drain,.85);this.fed=true;
      if(reduced){this.spread=this.volume;return;}
      for(let i=0;i<4;i++){const side=i%2?1:-1;this.drops.push({x:x+side*this.radius*(.2+Math.random()*.2),y:y+this.radius*.15,vx:side*(.1+Math.random()*.35),vy:.15+Math.random()*.35,rx:this.radius*(.025+Math.random()*.025),age:0,rest:false,floor:this.floorY+this.radius*(Math.random()*.06-.02)});}this.drops=this.drops.slice(-16);
    }
    feed(amount,x,y){this.volume=clamp(this.volume+Math.max(0,amount),0,1);this.setSource(x,y);this.fed=true;this.drain=clamp(this.drain+.02+amount*5,0,1);}
    step(dt,reduced=false){
      const gap=this.volume-this.spread;this.spread=Math.abs(gap)<.0005?this.volume:this.spread+gap*(reduced?1:1-Math.pow(.91,dt));this.pulse=Math.max(0,this.pulse-.045*dt);this.phase+=dt*.025;
      if(!this.fed)this.drain=reduced?0:Math.max(0,this.drain-.012*dt);
      let moving=false;for(const p of this.drops){if(p.rest)continue;moving=true;p.age+=dt/60;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=.07*dt;if(p.y>=p.floor){p.y=p.floor;p.rest=true;}if(p.age>1.6)p.rest=true;}
      this.canvas.setAttribute('data-flow-amount',String(Math.round(this.spread*100)));this.canvas.setAttribute('data-stream-count',this.drain>.02?'2':'0');this.canvas.setAttribute('data-reached-edge','false');
      const draining=!this.fed&&this.drain>0;this.fed=false;return moving||draining||this.pulse>0||Math.abs(this.volume-this.spread)>.0005;
    }
    gradient(x,y,size){const g=this.ctx.createRadialGradient(x-size*.35,y-size*.55,0,x+size*.2,y+size*.35,size*1.5);g.addColorStop(0,this.colors[0]);g.addColorStop(.65,this.colors[1]);g.addColorStop(1,this.colors[2]);return g;}
    nodes(){
      const x=this.source.x*this.width,y=this.source.y*this.height,r=this.radius,s=this.spread,d=Math.pow(this.drain,.38),front=.55+s*.45;
      const nodes=[{x,y:y+r*.08,rx:r*(.20+s*.035)*d,ry:r*.135*d}];
      // Short, unequal folds remain attached to the opening; detached drops fall freely.
      for(const [dx,dy,rx,ry] of [[-.18,.12,.18,.12],[-.30,.23,.135,.16],[-.34,.39,.082,.14],[.19,.06,.16,.11],[.32,.13,.13,.105],[.40,.22,.08,.105]])nodes.push({x:x+dx*r*front,y:y+dy*r*front,rx:rx*r*d,ry:ry*r*d});
      if(s>.3)for(const [dx,dy,rx,ry] of [[-.49,0,.18,.055],[-.61,.018,.10,.043],[.48,.02,.13,.047]])nodes.push({x:x+dx*r,y:this.floorY+dy*r,rx:rx*r*d,ry:ry*r*d});
      return nodes;
    }
    contour(nodes){
      const c=this.ctx,r=this.radius,step=3.5;
      let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;for(const n of nodes){minX=Math.min(minX,n.x-n.rx*1.45);maxX=Math.max(maxX,n.x+n.rx*1.45);minY=Math.min(minY,n.y-n.ry*1.45);maxY=Math.max(maxY,n.y+n.ry*1.45);}
      minX=Math.floor(minX/step)*step;minY=Math.floor(minY/step)*step;const nx=Math.ceil((maxX-minX)/step)+1,ny=Math.ceil((maxY-minY)/step)+1,values=new Float32Array((nx+1)*(ny+1));
      for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const x=minX+i*step,y=minY+j*step;let v=-.60;for(const n of nodes){const dx=(x-n.x)/Math.max(.2,n.rx),dy=(y-n.y)/Math.max(.2,n.ry),q=dx*dx+dy*dy;if(q<7)v+=Math.exp(-2*q);}values[j*(nx+1)+i]=v;}
      const cases=[[],[3,0],[0,1],[3,1],[1,2],[3,2,0,1],[0,2],[3,2],[2,3],[2,0],[0,3,1,2],[2,1],[1,3],[1,0],[0,3],[]],segments=[],adj=new Map();
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
        const v=[values[j*(nx+1)+i],values[j*(nx+1)+i+1],values[(j+1)*(nx+1)+i+1],values[(j+1)*(nx+1)+i]],kind=(v[0]>0?1:0)|(v[1]>0?2:0)|(v[2]>0?4:0)|(v[3]>0?8:0),pairs=cases[kind];if(!pairs.length)continue;
        const corners=[{x:minX+i*step,y:minY+j*step},{x:minX+(i+1)*step,y:minY+j*step},{x:minX+(i+1)*step,y:minY+(j+1)*step},{x:minX+i*step,y:minY+(j+1)*step}],keys=['h'+i+':'+j,'v'+(i+1)+':'+j,'h'+i+':'+(j+1),'v'+i+':'+j];
        const edge=e=>{const next=(e+1)%4,t=clamp(v[e]/(v[e]-v[next]),0,1),a=corners[e],b=corners[next];return {key:keys[e],x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};};
        for(let k=0;k<pairs.length;k+=2){const seg={a:edge(pairs[k]),b:edge(pairs[k+1]),used:false};segments.push(seg);for(const p of [seg.a,seg.b]){if(!adj.has(p.key))adj.set(p.key,[]);adj.get(p.key).push(seg);}}
      }
      c.beginPath();for(const start of segments){if(start.used)continue;const points=[start.a];let segment=start,current=start.a;
        for(let guard=0;guard<segments.length+2;guard++){segment.used=true;current=segment.a.key===current.key?segment.b:segment.a;points.push(current);if(current.key===points[0].key)break;const next=(adj.get(current.key)||[]).find(s=>!s.used);if(!next)break;segment=next;}
        if(points.length<5)continue;const end=points[points.length-1];c.moveTo((end.x+points[0].x)/2,(end.y+points[0].y)/2);for(let i=0;i<points.length;i++){const p=points[i],q=points[(i+1)%points.length];c.quadraticCurveTo(p.x,p.y,(p.x+q.x)/2,(p.y+q.y)/2);}c.closePath();
      }
      return {x:(minX+maxX)/2,y:(minY+maxY)/2,size:Math.max(maxX-minX,maxY-minY,r*.6)};
    }
    draw(){
      const c=this.ctx;c.clearRect(0,0,this.width,this.height);if(this.spread<.001)return;
      if(this.drain>.035){const nodes=this.nodes(),bounds=this.contour(nodes);c.save();c.globalAlpha=clamp(this.drain*4,0,.96);c.shadowColor=this.colors[2]+'30';c.shadowBlur=4;c.shadowOffsetY=2;c.fillStyle=this.gradient(bounds.x,bounds.y,bounds.size*.62);c.fill('evenodd');c.shadowBlur=0;c.shadowOffsetY=0;c.clip('evenodd');const x=this.source.x*this.width,y=this.source.y*this.height,r=this.radius;
        const shine=c.createRadialGradient(x-r*.10,y+r*.08,0,x,y+r*.23,r*.68);shine.addColorStop(0,'#fffdf280');shine.addColorStop(.52,'#fffdf214');shine.addColorStop(1,'#fffdf200');c.fillStyle=shine;c.fillRect(x-r,y-r*.4,r*2,r*1.9);
        c.strokeStyle='#fffdf38c';c.lineWidth=1.6;c.lineCap='round';for(const side of [-1,1]){c.beginPath();c.moveTo(x+side*r*.24,y+r*.12);c.quadraticCurveTo(x+side*r*.36,y+r*.20,x+side*r*.34,y+r*.28);c.stroke();}c.restore();
      }
      for(const p of this.drops){c.save();c.globalAlpha=.95;c.translate(p.x,p.y);const rx=p.rx*(p.rest?1.4:.8),ry=p.rx*(p.rest?.5:1.3);c.beginPath();c.ellipse(0,0,rx,ry,.15,0,Math.PI*2);c.fillStyle=this.gradient(0,0,p.rx*2);c.fill();c.restore();}
    }
  }
  window.ScreenSpill=ScreenSpill;
})();
