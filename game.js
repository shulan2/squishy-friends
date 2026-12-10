'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const canvas = $('toy'), ctx = canvas.getContext('2d');
  const screenSpill=new window.ScreenSpill($('screen-spill'));
  const waxCanvas=document.createElement('canvas'),waxCtx=waxCanvas.getContext('2d');
  const avatarImage=$('character-sprite'),avatarTexture=document.createElement('canvas');
  const avatar={ready:false,pixels:null,width:0,height:0,outline:[]};
  const avatarRect={left:-.95,top:-1.65,width:1.9,height:2.85};
  const clamp = (v,a,b) => Math.min(b,Math.max(a,v));
  const lerp = (a,b,t) => a+(b-a)*t;
  const recipes = {
    jiale: {name:'嘉乐啵啵',sprite:'assets/jiale-bobo.png',target:'苹果',detail:'齐刘海 · 小眼镜 · 苹果奶霜流心',shape:'character',shell:['#e6f0bc','#96c76d','#657a4f'],core:['#fff9e9','#f2e6d2','#d2bfa3'],fill:['#fff4db','#f3d9af','#caa77a'],viscosity:1.45},
    masiyu: {name:'钰钰糖',sprite:'assets/masiyu-v3.png',target:'身前',detail:'卷卷棕发 · 应援棒 · 焦糖奶霜',shape:'character',shell:['#c6a17e','#75513c','#372e29'],core:['#fff7e8','#f1dfcc','#cab39e'],fill:['#fff0d5','#e8c599','#bb9067'],viscosity:1.6},
    lvlinzhi: {name:'芝芝糯',sprite:'assets/lvlinzhi-v3.png',target:'围巾下方',detail:'双麻花辫 · 紫灰围巾 · 香芋奶霜',shape:'character',shell:['#d4b593','#8e705b','#63516f'],core:['#fff7ef','#eee3df','#cbbdbe'],fill:['#f6edff','#d6c4e5','#ad94c1'],viscosity:1.8},
    zhanglinru: {name:'茹茹团',sprite:'assets/rurutuan-v6.png',target:'身前',detail:'头顶墨镜 · 莓果白T · 蜜桃奶霜',shape:'character',shell:['#eee5dc','#30282a','#a45061'],core:['#fff7ed','#eeddd7','#c6afa7'],fill:['#fff0e9','#f0c0b0','#cf9185'],viscosity:1.55},
    zhujunnan: {name:'楠楠酥',sprite:'assets/zhujunnan-v3.png',target:'裙子中间',detail:'短发 · 毛绒披肩 · 香草奶霜',shape:'character',shell:['#eee7d9','#aa8b67','#534335'],core:['#fffbef','#eee4d4','#cdbba2'],fill:['#fff9e6','#eadaba','#c6b08b'],viscosity:1.65},
    limengyuan: {name:'媛媛冻',sprite:'assets/limengyuan-v3.png',target:'身前',detail:'中分长发 · 圆吊坠 · 椰椰奶冻',shape:'character',shell:['#b49a84','#655347','#34363b'],core:['#fffaf2','#eee6dd','#cfc2b7'],fill:['#fff9f2','#efe0d9','#cdb8af'],viscosity:1.9},
    yuyusu: {name:'雨雨酥',sprite:'assets/yuyusu.png',target:'身前',detail:'利落盘发 · 金色耳环 · 黑芝麻奶霜',shape:'character',shell:['#b6ada5','#413d41','#b99866'],core:['#fff8ef','#e9dfd9','#c5b6ad'],fill:['#f4eeea','#cdbfba','#9b8d8b'],viscosity:1.7},
    mengmengtang: {name:'蒙蒙糖',sprite:'assets/mengmengtang.png',target:'身前',detail:'棕色长发 · 粉色口袋衫 · 草莓奶霜',shape:'character',shell:['#f0c9d7','#c28da4','#896673'],core:['#fff7f4','#f0dfdf','#d1b7c1'],fill:['#fff2f5','#efc2d2','#c98ca6'],viscosity:1.65},
    egg: {name:'流心大鹅蛋',detail:'薄蜡脆壳 · 奶白软馅 · 咸蛋黄流心',shape:'egg',shell:['#fffdf1','#eee9d5','#c5bda3'],core:['#ffffff','#eeeade','#cfc9b7'],fill:['#ffcc56','#f4a522','#d8790a'],viscosity:1.1},
    peach: {name:'蜜桃啵啵',detail:'蜜桃蜡衣 · 绵密奶霜 · 桃桃果酱',shape:'peach',shell:['#ffe9d7','#f0b2a4','#c67d80'],core:['#fff8ed','#ffe5db','#dcbcaf'],fill:['#ffc2ad','#ed7f79','#c14559'],viscosity:1.55},
    butter: {name:'可可黄油块',detail:'黄油蜡衣 · 柔软奶糕 · 浓可可夹心',shape:'butter',shell:['#fff5bf','#ead58d','#b7a06b'],core:['#fff9df','#f7eac7','#ccbb91'],fill:['#ba8057','#77442f','#44291f'],viscosity:2.1}
  };
  let recipeKey='jiale', recipe=recipes.jiale;
  let width=0,height=0,r=1,cx=0,cy=0,dpr=1;
  let cells=[],chips=[],grain=[],holds=new Map(),pressure=0,pressureSpeed=0,dragX=0,dragY=0;
  let targetX=0,targetY=0,plastic=0,stretch=0,pinch=0,initialPinch=0;
  let filling=0,flowSpeed=0,burst=false,outlet={x:.15,y:.24};
  const meshCols=19,meshRows=21,meshLeft=-1.45,meshTop=-1.6,meshDX=2.9/(meshCols-1),meshDY=3.2/(meshRows-1);
  let materialMesh=[],tornPieces=[],splashes=[],tears=0,yolkBursts=0,burstPulse=0,pairGesture=null;
  let presses=0,batch=0,sound=true,volume=.5,hardness=2,viscosity=2,haptics=true;
  let renderId=null,lastTime=0,lastFracture=0,lastWet=0,toastTimer,seed=5719;
  let audio=null,master=null,compressor=null,noise=null,knead=null;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let reduce=motion.matches;
  motion.addEventListener('change',e=>{reduce=e.matches;wake();});
  const random=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646;};
  try {
    const saved=JSON.parse(localStorage.getItem('crispy-squish-v2')||'null');
    if(saved){presses=clamp(Number(saved.presses)||0,0,1e8);sound=saved.sound!==false;volume=clamp(Number(saved.volume)||0,0,1);hardness=clamp(Number(saved.hardness)||2,1,3);viscosity=clamp(Number(saved.viscosity)||2,1,3);haptics=saved.haptics!==false;if(recipes[saved.recipeKey]){recipeKey=saved.recipeKey;recipe=recipes[recipeKey];}}
  } catch {}
  function persist(){try{localStorage.setItem('crispy-squish-v2',JSON.stringify({presses,sound,volume,hardness,viscosity,haptics,recipeKey}));}catch{}}
  function soundUI(){$('sound').setAttribute('aria-pressed',String(sound));$('sound').setAttribute('aria-label',sound?'关闭音效':'开启音效');$('mute-line').style.display=sound?'none':'';}
  function toast(text){$('toast').textContent=text;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),1900);}
  function pulse(strength=0){if(haptics&&navigator.vibrate)navigator.vibrate(strength>0?[9,16,5]:6);}
  // All sounds are synthesised here; no creator recordings are embedded.
  function initAudio(){
    if(!sound)return;
    try{
      if(!audio){
        audio=new(window.AudioContext||window.webkitAudioContext)();
        compressor=audio.createDynamicsCompressor();compressor.threshold.value=-14;compressor.knee.value=18;compressor.ratio.value=5;compressor.attack.value=.002;compressor.release.value=.13;
        master=audio.createGain();master.gain.value=volume*.7;compressor.connect(master).connect(audio.destination);
        noise=audio.createBuffer(1,Math.ceil(audio.sampleRate*1.5),audio.sampleRate);const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
      }
      if(audio.state==='suspended')audio.resume().catch(()=>{});
    }catch{}
  }
  function audioReady(){return sound&&audio?.state==='running'&&volume>0;}
  function route(node,pan=0){if(audio.createStereoPanner){const p=audio.createStereoPanner();p.pan.value=clamp(pan,-.8,.8);node.connect(p).connect(compressor);}else node.connect(compressor);}
  function noiseBurst(at,length,gainValue,frequency,pan){
    const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();source.buffer=noise;filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=.6;
    gain.gain.setValueAtTime(.0001,at);gain.gain.linearRampToValueAtTime(gainValue,at+.0015);gain.gain.exponentialRampToValueAtTime(.0001,at+length);
    source.connect(filter).connect(gain);route(gain,pan);source.start(at,Math.random()*.7,length);source.stop(at+length+.005);
  }
  function crackle(strength=.5,pan=0){
    if(!audioReady())return;const t=audio.currentTime,count=Math.round(3+strength*8);
    const tone=recipe.shape==='butter'?-350:recipe.shape==='peach'?400:0;
    for(let i=0;i<count;i++){const delay=i===0?0:Math.random()*.12;noiseBurst(t+delay,.012+Math.random()*.038,(.13+Math.random()*.19)*strength,1500+Math.random()*4200-hardness*180+tone,pan);}
    const osc=audio.createOscillator(),gain=audio.createGain();osc.type='triangle';osc.frequency.setValueAtTime(350-hardness*50,t);osc.frequency.exponentialRampToValueAtTime(75,t+.032);gain.gain.setValueAtTime(.075*strength,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.044);osc.connect(gain);route(gain,pan);osc.start(t);osc.stop(t+.05);
  }
  function wetPop(strength=.5){
    if(!audioReady())return;const t=audio.currentTime,thick=recipe.shape==='butter',airy=recipe.shape==='peach';noiseBurst(t,thick?.17:.11,.12*strength,thick?240:airy?680:450,0);
    for(let i=0;i<(airy?4:3);i++){const o=audio.createOscillator(),g=audio.createGain(),at=t+i*(thick?.065:.045);o.frequency.setValueAtTime((thick?100:airy?255:155)+Math.random()*110,at);o.frequency.exponentialRampToValueAtTime((thick?35:airy?75:45)+Math.random()*30,at+.085);g.gain.setValueAtTime(.055*strength,at);g.gain.exponentialRampToValueAtTime(.0001,at+.1);o.connect(g);route(g);o.start(at);o.stop(at+.11);}
  }
  function updateKnead(){
    if(!audioReady()||!holds.size||integrity()>94){stopKnead();return;}
    if(!knead){const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();source.buffer=noise;source.loop=true;filter.type='lowpass';filter.frequency.value=600;gain.gain.value=.0001;source.connect(filter).connect(gain);route(gain);source.start();knead={source,filter,gain};}
    knead.filter.frequency.setTargetAtTime(250+pressure*850+Math.abs(targetX)*2,audio.currentTime,.05);
    knead.gain.gain.setTargetAtTime(.016+pressure*.042+stretch*.02,audio.currentTime,.045);
  }
  function stopKnead(){if(knead){const k=knead;knead=null;k.gain.gain.cancelScheduledValues(audio.currentTime);k.gain.gain.setTargetAtTime(.0001,audio.currentTime,.025);k.source.stop(audio.currentTime+.12);}}
  function avatarPixel(x,y){
    if(!avatar.ready)return null;const u=(x-avatarRect.left)/avatarRect.width,v=(y-avatarRect.top)/avatarRect.height;if(u<0||u>=1||v<0||v>=1)return null;
    const offset=(Math.floor(v*avatar.height)*avatar.width+Math.floor(u*avatar.width))*4;return avatar.pixels.subarray(offset,offset+4);
  }
  function loadAvatar(){
    if(!avatarImage.naturalWidth)return;
    try{
      const scan=document.createElement('canvas');scan.width=scan.height=384;const s=scan.getContext('2d',{willReadFrequently:true});s.drawImage(avatarImage,0,0,384,384);const pixels=s.getImageData(0,0,384,384).data;let left=384,top=384,right=0,bottom=0;
      for(let y=0;y<384;y++)for(let x=0;x<384;x++)if(pixels[(y*384+x)*4+3]>48){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
      if(right<=left||bottom<=top)throw new Error('Empty character image');
      avatarTexture.width=right-left+1;avatarTexture.height=bottom-top+1;const a=avatarTexture.getContext('2d',{willReadFrequently:true});a.drawImage(avatarImage,left/384*avatarImage.naturalWidth,top/384*avatarImage.naturalHeight,avatarTexture.width/384*avatarImage.naturalWidth,avatarTexture.height/384*avatarImage.naturalHeight,0,0,avatarTexture.width,avatarTexture.height);
      avatar.width=avatarTexture.width;avatar.height=avatarTexture.height;avatarRect.width=avatarRect.height*avatar.width/avatar.height;avatarRect.left=-avatarRect.width/2;avatar.pixels=a.getImageData(0,0,avatar.width,avatar.height).data;avatar.ready=true;avatar.outline=[];
      for(let i=0;i<112;i++){const angle=i/112*Math.PI*2;let edge={x:0,y:-.3};for(let radius=.015;radius<2.4;radius+=.016){const p={x:Math.cos(angle)*radius,y:-.3+Math.sin(angle)*radius};if((avatarPixel(p.x,p.y)?.[3]??0)>80)edge=p;}avatar.outline.push(edge);}
      if(recipe.shape==='character'){reset();resize();}else wake();canvas.setAttribute('data-character-ready','true');canvas.setAttribute('data-character-key',recipeKey);
    }catch{canvas.setAttribute('data-character-ready','false');if(recipe.shape==='character')toast('角色图片未加载，请重新刷新页面');}
  }
  function selectAvatar(){
    if(!recipe.sprite)return;
    avatar.ready=false;canvas.setAttribute('data-character-ready','false');canvas.setAttribute('data-character-key',recipeKey);
    if(avatarImage.getAttribute('src')!==recipe.sprite)avatarImage.src=recipe.sprite;
    else if(avatarImage.complete&&avatarImage.naturalWidth)loadAvatar();
  }
  function spriteTriangle(target,source,destination){
    const [s0,s1,s2]=source,[d0,d1,d2]=destination,det=s0.x*(s1.y-s2.y)+s1.x*(s2.y-s0.y)+s2.x*(s0.y-s1.y);if(Math.abs(det)<.00001)return;
    const solve=key=>[(d0[key]*(s1.y-s2.y)+d1[key]*(s2.y-s0.y)+d2[key]*(s0.y-s1.y))/det,(d0[key]*(s2.x-s1.x)+d1[key]*(s0.x-s2.x)+d2[key]*(s1.x-s0.x))/det,(d0[key]*(s1.x*s2.y-s2.x*s1.y)+d1[key]*(s2.x*s0.y-s0.x*s2.y)+d2[key]*(s0.x*s1.y-s1.x*s0.y))/det];
    const x=solve('x'),y=solve('y'),mx=(d0.x+d1.x+d2.x)/3,my=(d0.y+d1.y+d2.y)/3;target.save();target.beginPath();destination.forEach((p,i)=>{const length=Math.hypot(p.x-mx,p.y-my)||1,q={x:p.x+(p.x-mx)/length*.38,y:p.y+(p.y-my)/length*.38};i?target.lineTo(q.x,q.y):target.moveTo(q.x,q.y);});target.closePath();target.clip();target.transform(x[0],y[0],x[1],y[1],x[2],y[2]);target.drawImage(avatarTexture,0,0);target.restore();
  }
  function drawAvatar(target,transform){
    if(!avatar.ready)return;const cols=10,rows=14;
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const uv=[{x:i/cols,y:j/rows},{x:(i+1)/cols,y:j/rows},{x:(i+1)/cols,y:(j+1)/rows},{x:i/cols,y:(j+1)/rows}],source=uv.map(p=>({x:p.x*avatar.width,y:p.y*avatar.height})),destination=uv.map(p=>transform(avatarRect.left+p.x*avatarRect.width,avatarRect.top+p.y*avatarRect.height));
      spriteTriangle(target,[source[0],source[1],source[2]],[destination[0],destination[1],destination[2]]);spriteTriangle(target,[source[0],source[2],source[3]],[destination[0],destination[2],destination[3]]);
    }
  }
  function ripSound(){if(!audioReady())return;const t=audio.currentTime;for(let i=0;i<7;i++)noiseBurst(t+i*.025,.045,.11-i*.009,500+i*180,0);wetPop(.65);}
  function resetMaterial(){materialMesh=[];for(let j=0;j<meshRows;j++)for(let i=0;i<meshCols;i++)materialMesh.push({x:meshLeft+i*meshDX,y:meshTop+j*meshDY,dx:0,dy:0});tornPieces=[];splashes=[];tears=0;yolkBursts=0;burstPulse=0;pairGesture=null;screenSpill.reset();}
  function spillSurge(x,y,strength=1){const box=canvas.getBoundingClientRect();screenSpill.setBounds(r,box.top+cy+r*1.05);screenSpill.surge(box.left+x,box.top+y,recipe.fill,strength,reduce);}
  function sampleMaterial(x,y){
    const gx=clamp((x-meshLeft)/meshDX,0,meshCols-1.001),gy=clamp((y-meshTop)/meshDY,0,meshRows-1.001),i=Math.floor(gx),j=Math.floor(gy),u=gx-i,v=gy-j;
    const a=materialMesh[j*meshCols+i],b=materialMesh[j*meshCols+i+1],c=materialMesh[(j+1)*meshCols+i],d=materialMesh[(j+1)*meshCols+i+1];
    return {x:lerp(lerp(a.dx,b.dx,u),lerp(c.dx,d.dx,u),v),y:lerp(lerp(a.dy,b.dy,u),lerp(c.dy,d.dy,u),v)};
  }
  function materialPoint(x,y){const p=point(x,y),d=sampleMaterial(x,y);return {x:p.x+d.x*r,y:p.y+d.y*r};}
  function materialOutline(){ctx.beginPath();for(let i=0;i<=112;i++){const b=boundary(i/112*Math.PI*2),p=materialPoint(b.x,b.y);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);}ctx.closePath();}
  function polygonHit(x,y,points){let hit=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)hit=!hit;}return hit;}
  function nearestMaterial(x,y){let closest=null,distance=Infinity;for(const n of materialMesh){if(!inside(n.x,n.y))continue;const p=materialPoint(n.x,n.y),d=(p.x-x)**2+(p.y-y)**2;if(d<distance){distance=d;closest=n;}}return {x:closest?.x??0,y:closest?.y??0};}
  function liquidShape(){const size=recipe.shape==='character'?.23+filling*.16:.28+filling*.25;return {x:outlet.x,y:outlet.y+.10,rx:size*(.94+Math.min(.25,yolkBursts*.045)),ry:size*(.64-Math.min(.16,yolkBursts*.025))};}
  function hitMaterial(x,y){
    for(let i=tornPieces.length-1;i>=0;i--){const p=tornPieces[i];if(((x-cx)/r-p.x)**2/(p.rx*p.rx)+((y-cy)/r-p.y)**2/(p.ry*p.ry)<1.45)return {mode:'piece',piece:p,material:p.material};}
    if(burst){const b=liquidShape(),outline=[];for(let i=0;i<40;i++){const a=i/40*Math.PI*2;outline.push(materialPoint(b.x+Math.cos(a)*b.rx,b.y+Math.sin(a)*b.ry));}if(polygonHit(x,y,outline))return {mode:'filling',material:'fill'};
      const px=cx+r*(outlet.x*.3+.22),py=cy+r*1.02;if(((x-px)/(r*(.18+filling*.64)))**2+((y-py)/(r*(.065+filling*.20)))**2<1)return {mode:'filling',material:'fill'};}
    const n=inverse(x,y),inShell=inside(n.x,n.y),nearest=cells.reduce((a,b)=>!a||(b.x-n.x)**2+(b.y-n.y)**2<(a.x-n.x)**2+(a.y-n.y)**2?b:a,null);
    if(inShell&&!nearest?.broken)return {mode:'shell'};
    const outline=[];for(let i=0;i<64;i++){const b=boundary(i/64*Math.PI*2);outline.push(materialPoint(b.x,b.y));}
    return polygonHit(x,y,outline)?{mode:'core',material:'core'}:null;
  }
  function warpMaterial(anchor,dx,dy){for(const n of materialMesh){const influence=Math.exp(-((n.x-anchor.x)**2+(n.y-anchor.y)**2)/.74);n.dx=clamp(n.dx+dx*influence,-2.2,2.2);n.dy=clamp(n.dy+dy*influence,-2,2);}}
  function moldMaterial(p,delta){if(delta<=0)return;for(const n of materialMesh){const x=n.x-p.anchor.x,y=n.y-p.anchor.y,w=Math.exp(-(x*x+y*y)/.65);n.dx=clamp(n.dx+x*w*delta*.32,-2.2,2.2);n.dy=clamp(n.dy-y*w*delta*.25,-2,2);}}
  function pairState(){const p=[...holds.values()].filter(p=>p.mode!=='shell'&&p.mode!=='piece');if(p.length!==2)return null;return {x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2,d:Math.max(8,Math.hypot(p[1].x-p[0].x,p[1].y-p[0].y)),angle:Math.atan2(p[1].y-p[0].y,p[1].x-p[0].x)};}
  function warpPair(previous,next){const scale=clamp(next.d/previous.d,.8,1.25),angle=next.angle-previous.angle,cos=Math.cos(angle),sin=Math.sin(angle);for(const n of materialMesh){const b=point(n.x,n.y),x=b.x+n.dx*r,y=b.y+n.dy*r,dx=x-previous.x,dy=y-previous.y,w=Math.exp(-(dx*dx+dy*dy)/(r*r*1.8));const tx=next.x+(dx*cos-dy*sin)*scale,ty=next.y+(dx*sin+dy*cos)*scale;n.dx=clamp(n.dx+(tx-x)/r*w,-2.2,2.2);n.dy=clamp(n.dy+(ty-y)/r*w,-2,2);}}
  function splashAt(x,y,strength=1){
    burstPulse=1;yolkBursts++;filling=clamp(filling+.13*strength,.1,1);wetPop(.9);pulse(1);
    spillSurge(x,y,.9*strength);
    for(let i=0;i<7;i++){const a=Math.PI*(1.05+Math.random()*.9),speed=.025+Math.random()*.035;splashes.push({x:(x-cx)/r,y:(y-cy)/r,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,rx:.022+Math.random()*.032,rest:reduce,floor:1+Math.random()*.18});}splashes=splashes.slice(-42);$('announcement').textContent='流心被挤破了。抓住中间的软馅向外拖，可以任意拉扯、折叠和撕开。';updateUI();wake();
  }
  function tearMaterial(p){
    const dx=(p.x-p.startX)/r,dy=(p.y-p.startY)/r;
    const piece={x:(p.x-cx)/r,y:(p.y-cy)/r,rx:p.material==='fill'?.20:.24,ry:.16,angle:Math.atan2(dy,dx),material:p.material,phase:Math.random()*6};
    tornPieces.push(piece);if(tornPieces.length>24)tornPieces.shift();
    materialMesh.forEach((n,i)=>{n.dx=lerp(p.meshStart[i].dx,n.dx,.46);n.dy=lerp(p.meshStart[i].dy,n.dy,.46);});
    p.mode='piece';p.piece=piece;tears++;ripSound();pulse(1);$('announcement').textContent='内馅撕开了一块，可以继续拖动、压扁，或回到中间再拉一块。';updateUI();
  }
  function inside(x,y){
    if(recipe.shape==='character')return avatar.ready?(avatarPixel(x,y)?.[3]??0)>48:(x/.86)**2+((y+.25)/1.4)**2<1;
    if(recipe.shape==='egg')return (x/(.86*(1+.12*y)))**2+(y/1.14)**2<1;
    if(recipe.shape==='butter')return (Math.abs(x)/1.1)**4.5+(Math.abs(y)/.77)**4.5<1;
    return (x/1.02)**2+(y/.94)**2<1;
  }
  function boundary(a){
    const cos=Math.cos(a),sin=Math.sin(a);
    if(recipe.shape==='character'){if(avatar.ready&&avatar.outline.length){const index=((a/(Math.PI*2)*112)%112+112)%112,lo=Math.floor(index),mix=index-lo,p=avatar.outline[lo],q=avatar.outline[(lo+1)%112];return {x:lerp(p.x,q.x,mix),y:lerp(p.y,q.y,mix)};}return {x:cos*.86,y:-.25+sin*1.4};}
    if(recipe.shape==='egg')return {x:cos*.86*(1+.15*sin),y:sin*1.14};
    if(recipe.shape==='butter')return {x:Math.sign(cos)*Math.pow(Math.abs(cos),.45)*1.1,y:Math.sign(sin)*Math.pow(Math.abs(sin),.45)*.77};
    return {x:cos*(1+.055*sin),y:sin*.95+Math.exp(-((cos/.19)**2))*Math.max(0,-sin)*.15};
  }
  function clipPolygon(poly,nx,ny,c){
    const result=[];
    for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=a.x*nx+a.y*ny-c,db=b.x*nx+b.y*ny-c;
      if(da<=0)result.push(a);if((da<=0)!==(db<=0)){const t=da/(da-db);result.push({x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t)});}}
    return result;
  }
  function makeShell(){
    seed=5719;cells=[];chips=[];grain=[];
    const points=[];for(let j=0;j<16;j++)for(let i=0;i<15;i++)points.push({x:-1.4+(i+.22+random()*.56)*2.8/15,y:(recipe.shape==='character'?-1.8:-1.5)+(j+.22+random()*.56)*(recipe.shape==='character'?3.2:3)/16});
    for(const p of points){if(!inside(p.x,p.y))continue;const top=recipe.shape==='character'?-1.9:-1.6;let poly=[{x:-1.5,y:top},{x:1.5,y:top},{x:1.5,y:1.6},{x:-1.5,y:1.6}];
      for(const q of points){if(p===q)continue;poly=clipPolygon(poly,q.x-p.x,q.y-p.y,(q.x*q.x+q.y*q.y-p.x*p.x-p.y*p.y)/2);if(!poly.length)break;}
      const pixel=recipe.shape==='character'?avatarPixel(p.x,p.y):null,color=pixel?'#'+[...pixel.subarray(0,3)].map(v=>v.toString(16).padStart(2,'0')).join(''):null;
      cells.push({x:p.x,y:p.y,poly,damage:0,broken:false,tint:random(),colors:color?['#f5e6cc',color,'#7e7565']:null});
    }
    for(const c of cells){c.edges=c.poly.map((a,i)=>{const b=c.poly[(i+1)%c.poly.length],mx=(a.x+b.x)/2,my=(a.y+b.y)/2,own=(mx-c.x)**2+(my-c.y)**2;let neighbor=null,error=Infinity;for(const other of cells){if(other===c)continue;const difference=Math.abs((mx-other.x)**2+(my-other.y)**2-own);if(difference<error){error=difference;neighbor=other;}}return {a,b,neighbor:error<.001?neighbor:null};});}
    for(let i=0;i<380;i++){const x=random()*2.5-1.25,y=random()*2.7-1.35;if(inside(x,y))grain.push({x,y,size:.3+random()*.55,alpha:.025+random()*.055});}
  }
  function integrity(){return Math.max(0,Math.round(100-cells.reduce((s,c)=>s+(c.broken?1:c.damage*.35),0)/Math.max(1,cells.length)*100));}
  function updateUI(){
    const n=integrity(),active=holds.values().next().value;$('integrity').textContent=n+'%';$('shell-fill').style.transform=`scaleX(${n/100})`;document.querySelector('.shell-track').setAttribute('aria-valuenow',String(n));$('count').textContent=tears?`捏 ${presses} · 撕开 ${tears}`:`已捏 ${presses} 次`;
    $('state-text').textContent=active&&active.mode!=='shell'?'抓住内馅了，向外拉':burst?(holds.size?'流心正在慢慢溢出':'按中间爆浆 · 向外撕拉'):n<45?'露出的软馅也可以抓着拉':n<94?'蜡壳裂开了，再挤一点':'轻按起裂 · 长按爆浆';
    $('hint').textContent=burst?'点按中间爆浆 · 抓住内馅任意拉扯':'先按裂蜡壳 · 软馅露出后抓住往外拉';
    $('mood').textContent=burst?'流心 '+Math.round(filling*100)+'%':batch?'先脆，后软':'试试按住 2 秒';$('fill-detail').textContent=recipe.detail.split(' · ').at(-1);
    canvas.setAttribute('data-tears',String(tears));canvas.setAttribute('data-yolk-bursts',String(yolkBursts));canvas.setAttribute('data-deformation',String(Math.round(materialMesh.reduce((m,n)=>Math.max(m,Math.hypot(n.dx,n.dy)),0)*1000)));
    if(recipe.shape==='character'){
      if(!avatar.ready)$('state-text').textContent='正在准备'+recipe.name+'…';
      else if(!burst){$('state-text').textContent='按住'+recipe.target+'，捏开脆壳';$('hint').textContent='先捏裂脆壳 · 再拉头发、衣服和内馅';}
      else if(!active)$('hint').textContent='点按中间爆浆 · 头发和衣服也能撕拉';
    }
  }
  function resize(){
    const oldR=r,oldCx=cx,oldCy=cy,rect=canvas.parentElement.getBoundingClientRect();width=rect.width;height=rect.height;dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);waxCanvas.width=canvas.width;waxCanvas.height=canvas.height;waxCtx.setTransform(dpr,0,0,dpr,0,0);cx=width/2;cy=height*(recipe.shape==='character'?.46:.425);r=Math.min(width*(recipe.shape==='character'?.35:.305),height*(recipe.shape==='character'?.23:.255),151);
    if(oldR>1)for(const c of chips){c.x=cx+(c.x-oldCx)*r/oldR;c.y=cy+(c.y-oldCy)*r/oldR;c.floor=cy+(c.floor-oldCy)*r/oldR;for(const p of c.poly){p.x*=r/oldR;p.y*=r/oldR;}}
    screenSpill.resize(window.innerWidth||width,window.innerHeight||height,dpr);
    screenSpill.setBounds(r,(rect.top||0)+cy+r*1.05);
    wake();
  }
  function point(x,y){
    const active=holds.values().next().value,wholePressure=active&&active.mode!=='shell'?pressure*.08:pressure;
    let px=x*(1+wholePressure*.30+plastic*.18),py=y*(1-wholePressure*.25-plastic*.1);
    if(recipe.shape==='butter'){px*=1+stretch*.14;py*=1-stretch*.05;}else{px+=stretch*x*.13;py+=stretch*y*.1;}
    px*=1-pinch*.1;py*=1+pinch*.08;
    if(active&&active.mode==='shell'){const dx=x-active.nx,dy=y-active.ny,influence=Math.exp(-(dx*dx+dy*dy)*4.2)*pressure;px+=dx*influence*.14;py+=influence*.13;}
    return {x:cx+(px+plastic*.025*Math.sin(y*11+x*4))*r+dragX,y:cy+py*r+dragY};
  }
  function outline(begin=true){if(begin)ctx.beginPath();for(let i=0;i<=112;i++){const p=boundary(i/112*Math.PI*2),q=point(p.x,p.y);if(i)ctx.lineTo(q.x,q.y);else ctx.moveTo(q.x,q.y);}ctx.closePath();}
  function cellPath(c,shrink=0,begin=true){if(begin)ctx.beginPath();for(let i=0;i<c.poly.length;i++){const v=c.poly[i],p=point(lerp(v.x,c.x,shrink),lerp(v.y,c.y,shrink));i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);}ctx.closePath();}
  function shadow(x,y,rx,ry,alpha){ctx.save();ctx.translate(x,y);ctx.scale(1,ry/rx);const g=ctx.createRadialGradient(0,0,0,0,0,rx);g.addColorStop(0,`rgba(86,48,64,${alpha})`);g.addColorStop(1,'rgba(86,48,64,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,rx,0,Math.PI*2);ctx.fill();ctx.restore();}
  function addChip(c){
    if(chips.length>=135)return;const p=point(c.x,c.y),pol=c.poly.map(v=>({x:(v.x-c.x)*r*.76,y:(v.y-c.y)*r*.76}));
    chips.push({x:p.x,y:p.y,vx:(c.x+(Math.random()-.5))*(1.6+pressure),vy:-.5-Math.random()*2,poly:pol,angle:Math.random()*.8,spin:(Math.random()-.5)*.12,floor:cy+r*(.96+Math.random()*.27),rest:false,bounced:false,colors:c.colors||recipe.shell});
  }
  function damageAt(nx,ny,force=.6){
    const available=cells.filter(c=>!c.broken).sort((a,b)=>(a.x-nx)**2+(a.y-ny)**2-((b.x-nx)**2+(b.y-ny)**2));let broken=0;
    for(const c of available.slice(0,Math.round(10+force*12))){const distance=Math.hypot(c.x-nx,c.y-ny);c.damage=clamp(c.damage+force*(1.6-hardness*.23)*Math.max(.16,1-distance*.55),0,1);if(c.damage>=1){c.broken=true;broken++;if(!reduce)addChip(c);}}
    lastFracture=performance.now();
    if(available.length){crackle(clamp(.25+broken*.07+force*.2,.2,1),nx*.65);pulse(broken>3?1:0);}else if(lastFracture-lastWet>450){wetPop(.5);lastWet=lastFracture;}
    plastic=clamp(plastic+broken*.003,0,.7);updateUI();wake();
  }
  function openFlow(){
    burst=true;const p=holds.values().next().value;outlet=recipe.shape==='character'?{x:0,y:.32}:{x:clamp(p?.nx??.1,-.45,.45),y:clamp(p?.ny??.1,-.45,.35)};
    for(const c of cells){const opening=Math.hypot(c.x-outlet.x,c.y-outlet.y)<.34,channel=c.y>outlet.y&&c.y<1.02&&Math.abs(c.x-.22)<.16;if(!c.broken&&(opening||channel)){c.broken=true;c.damage=1;if(!reduce)addChip(c);}}
    filling=Math.max(filling,.10);const source=materialPoint(outlet.x,outlet.y);spillSurge(source.x,source.y,1.15);wetPop(.9);pulse(1);$('announcement').textContent='脆壳破开，奶霜从左右短短地溢出，滴落到托盘上。';updateUI();
  }
  function inverse(x,y){return {x:(x-cx-dragX)/(r*(1+pressure*.3+plastic*.18)),y:(y-cy-dragY)/(r*(1-pressure*.25-plastic*.1))};}
  function press(id,x,y){
    if(recipe.shape==='character'&&!avatar.ready){toast('角色正在准备，稍等一下');return false;}
    const hit=hitMaterial(x,y);if(!hit)return false;const n=hit.mode==='shell'?inverse(x,y):nearestMaterial(x,y);initAudio();const p={...hit,x,y,startX:x,startY:y,nx:n.x,ny:n.y,anchor:{x:n.x,y:n.y},started:performance.now(),lastX:x,lastY:y,maxPressure:0,meshStart:materialMesh.map(n=>({dx:n.dx,dy:n.dy}))};holds.set(id,p);
    if(holds.size===2){const a=[...holds.values()];initialPinch=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);}
    presses++;batch++;canvas.setAttribute('data-grab-material',hit.mode);if(hit.mode==='shell')damageAt(n.x,n.y,.55);else if(hit.mode==='piece'){wetPop(.4);}else{if(!burst)openFlow();if(hit.mode==='filling')splashAt(x,y);else wetPop(.6);}pairGesture=pairState();updateUI();persist();wake();return true;
  }
  function release(id){if(!holds.has(id))return;holds.delete(id);pairGesture=pairState();if(!holds.size){targetX=0;targetY=0;pinch=0;stretch=0;stopKnead();persist();}updateUI();wake();}
  canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;const rect=canvas.getBoundingClientRect();if(press(e.pointerId,e.clientX-rect.left,e.clientY-rect.top)){canvas.setPointerCapture(e.pointerId);e.preventDefault();}});
  canvas.addEventListener('pointermove',e=>{
    const p=holds.get(e.pointerId);if(!p)return;const box=canvas.getBoundingClientRect(),previousX=p.x,previousY=p.y;p.x=clamp(e.clientX-box.left,12,width-12);p.y=clamp(e.clientY-box.top,28,height-70);const moved=Math.hypot(p.x-p.lastX,p.y-p.lastY),dx=(p.x-previousX)/r,dy=(p.y-previousY)/r;
    stretch=clamp(Math.hypot(p.x-p.startX,p.y-p.startY)/(r*1.3),0,1);
    if(p.mode==='shell'){
      targetX=clamp((p.x-p.startX)*.28,-r*.32,r*.32);targetY=clamp((p.y-p.startY)*.25,-r*.22,r*.22);
      if(holds.size>1){const a=[...holds.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);pinch=clamp((initialPinch-d)/r,-.6,.7);}
      if(moved>r*.1&&performance.now()-lastFracture>100){const n=inverse(p.x,p.y);damageAt(clamp(n.x,-.9,.9),clamp(n.y,-.9,.9),.44);p.lastX=p.x;p.lastY=p.y;}
    }else if(p.mode==='piece'){
      p.piece.x=clamp(p.piece.x+dx,(12-cx)/r,(width-12-cx)/r);p.piece.y=clamp(p.piece.y+dy,(28-cy)/r,(height-70-cy)/r);p.piece.angle+=(dx-dy)*.3;p.piece.rx=clamp(p.piece.rx+Math.abs(dx)*.04,.1,.48);
    }else{
      const nextPair=pairState();if(pairGesture&&nextPair){warpPair(pairGesture,nextPair);}else warpMaterial(p.anchor,dx,dy);pairGesture=nextPair;
      if(Math.hypot(p.x-p.startX,p.y-p.startY)>r*(p.material==='fill'?1.25:1.1)&&holds.size===1)tearMaterial(p);
      else if(moved>r*.18&&performance.now()-lastWet>180){wetPop(.4);lastWet=performance.now();p.lastX=p.x;p.lastY=p.y;}
    }updateUI();wake();
  });
  ['pointerup','pointercancel','lostpointercapture'].forEach(type=>canvas.addEventListener(type,e=>release(e.pointerId)));
  canvas.addEventListener('keydown',e=>{if(['Space','Enter'].includes(e.code)){e.preventDefault();if(!e.repeat)press('key',cx,cy);}});
  canvas.addEventListener('keyup',e=>{if(['Space','Enter'].includes(e.code)){e.preventDefault();release('key');}});
  canvas.addEventListener('blur',()=>release('key'));
  function cancelHolds(){holds.clear();pairGesture=null;targetX=targetY=pinch=stretch=0;stopKnead();updateUI();wake();}
  window.addEventListener('blur',cancelHolds);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelHolds();if(renderId!==null)cancelAnimationFrame(renderId);renderId=null;lastTime=0;audio?.suspend().catch(()=>{});}else wake();});
  function smoothBlob(x,y,rx,ry,phase=0){
    const points=[];for(let i=0;i<30;i++){const a=i/30*Math.PI*2,s=1+.05*Math.sin(a*3+phase)+.035*Math.cos(a*5-phase);points.push({x:x+Math.cos(a)*rx*s,y:y+Math.sin(a)*ry*s});}
    ctx.beginPath();for(let i=0;i<points.length;i++){const p=points[i],q=points[(i+1)%points.length];if(i===0)ctx.moveTo((points[points.length-1].x+p.x)/2,(points[points.length-1].y+p.y)/2);ctx.quadraticCurveTo(p.x,p.y,(p.x+q.x)/2,(p.y+q.y)/2);}ctx.closePath();
  }
  function fillingGradient(x,y,size){const g=ctx.createRadialGradient(x-size*.33,y-size*.4,0,x+size*.2,y+size*.3,size*1.1);g.addColorStop(0,recipe.fill[0]);g.addColorStop(.55,recipe.fill[1]);g.addColorStop(1,recipe.fill[2]);return g;}
  function drawTray(){
    const y=cy+r*.75;shadow(cx,y+r*.25,r*1.68,r*.39,.15);
    const g=ctx.createLinearGradient(0,y-r*.5,0,y+r*.6);g.addColorStop(0,'#ead8db');g.addColorStop(.26,'#fff8f4');g.addColorStop(1,'#d8b7c1');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(cx,y,r*1.5,r*.59,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#fffdf6b3';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(cx,y-r*.03,r*1.42,r*.52,0,0,Math.PI*2);ctx.stroke();
    const dish=ctx.createRadialGradient(cx-r*.4,y-r*.15,0,cx,y,r*1.45);dish.addColorStop(0,'#fffaf6');dish.addColorStop(.7,'#f4e7e8');dish.addColorStop(1,'#e1ccd2');ctx.fillStyle=dish;ctx.beginPath();ctx.ellipse(cx,y-r*.03,r*1.28,r*.43,0,0,Math.PI*2);ctx.fill();
  }
  function drawPool(){
    if(!burst)return;const amount=Math.min(1,filling),px=cx+r*(outlet.x*.3+.22),py=cy+r*1.02;
    const rx=r*(.18+amount*.64),ry=r*(.065+amount*.20);shadow(px,py+3,rx*1.1,ry*1.12,.19);
    smoothBlob(px,py,rx,ry,2);ctx.fillStyle=fillingGradient(px,py,rx);ctx.fill();ctx.strokeStyle=recipe.fill[2]+'66';ctx.lineWidth=1;ctx.stroke();
    ctx.save();smoothBlob(px,py,rx,ry,2);ctx.clip();ctx.strokeStyle='#fff4d773';ctx.lineWidth=1.8;ctx.beginPath();ctx.ellipse(px-rx*.2,py-ry*.3,rx*.53,ry*.25,-.05,Math.PI,Math.PI*1.9);ctx.stroke();ctx.restore();
  }
  function drawLiquidInside(){
    if(!burst)return;const b=liquidShape(),p=materialPoint(b.x,b.y),size=r*(recipe.shape==='character'?.38:.57);
    const points=[];for(let i=0;i<48;i++){const a=i/48*Math.PI*2,wave=1+.035*Math.sin(a*5)+burstPulse*.08*Math.sin(a*7);points.push(materialPoint(b.x+Math.cos(a)*b.rx*wave,b.y+Math.sin(a)*b.ry*wave));}
    ctx.beginPath();points.forEach((p,i)=>{const q=points[(i+1)%points.length];if(!i)ctx.moveTo((points[points.length-1].x+p.x)/2,(points[points.length-1].y+p.y)/2);ctx.quadraticCurveTo(p.x,p.y,(p.x+q.x)/2,(p.y+q.y)/2);});ctx.closePath();ctx.fillStyle=fillingGradient(p.x,p.y,size);ctx.fill();
    const shine=materialPoint(b.x-b.rx*.29,b.y-b.ry*.32),gloss=ctx.createRadialGradient(shine.x,shine.y,0,shine.x,shine.y,r*.2);gloss.addColorStop(0,'#fffdf29c');gloss.addColorStop(1,'#fffdf200');ctx.fillStyle=gloss;ctx.beginPath();ctx.ellipse(shine.x,shine.y,r*.18,r*.075,-.3,0,Math.PI*2);ctx.fill();
  }
  function drawEgg(){
    const character=recipe.shape==='character'&&avatar.ready;
    shadow(cx+dragX,cy+r*.76,r*(1.1+pressure*.14),r*.28,.24);
    if(character){drawAvatar(ctx,materialPoint);}else{ctx.save();materialOutline();ctx.clip();
    const core=ctx.createRadialGradient(cx-r*.3,cy-r*.2,0,cx+r*.2,cy+r*.4,r*1.3);core.addColorStop(0,recipe.core[0]);core.addColorStop(.65,recipe.core[1]);core.addColorStop(1,recipe.core[2]);ctx.fillStyle=core;ctx.fillRect(0,0,width,height);
    ctx.strokeStyle='#aaa68a38';ctx.lineWidth=1.1;for(let j=0;j<9;j++){ctx.beginPath();for(let i=0;i<=38;i++){const x=-1.25+i/15.2,y=.15*j-.5+Math.sin(x*4+j)*.06,p=materialPoint(x,y);i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y);}ctx.stroke();}ctx.restore();}
    drawLiquidInside();
    waxCtx.clearRect(0,0,width,height);waxCtx.save();
    if(character){drawAvatar(waxCtx,point);waxCtx.globalCompositeOperation='source-atop';const coat=waxCtx.createLinearGradient(0,cy-r*1.5,0,cy+r);coat.addColorStop(0,'#ffffff16');coat.addColorStop(1,'#fff5cf08');waxCtx.fillStyle=coat;waxCtx.fillRect(0,0,width,height);waxCtx.globalCompositeOperation='source-over';}
    else{waxCtx.beginPath();for(let i=0;i<=112;i++){const b=boundary(i/112*Math.PI*2),p=point(b.x,b.y);i?waxCtx.lineTo(p.x,p.y):waxCtx.moveTo(p.x,p.y);}waxCtx.closePath();waxCtx.clip();
    const shell=waxCtx.createRadialGradient(cx-r*.38+dragX,cy-r*.56+dragY,r*.05,cx+r*.17+dragX,cy+r*.20+dragY,r*1.45);shell.addColorStop(0,recipe.shell[0]);shell.addColorStop(.53,recipe.shell[1]);shell.addColorStop(1,recipe.shell[2]);waxCtx.fillStyle=shell;waxCtx.fillRect(0,0,width,height);
    for(const dot of grain){const p=point(dot.x,dot.y);waxCtx.fillStyle=`rgba(122,108,75,${dot.alpha})`;waxCtx.fillRect(p.x,p.y,dot.size,dot.size);}
    if(recipe.shape==='peach'){waxCtx.strokeStyle='#d28d7b44';waxCtx.lineWidth=2.5;const a=point(0,-.79),b=point(.1,.7);waxCtx.beginPath();waxCtx.moveTo(a.x,a.y);waxCtx.bezierCurveTo(a.x-r*.13,a.y+r*.5,b.x-r*.3,b.y-r*.2,b.x,b.y);waxCtx.stroke();}}
    waxCtx.globalCompositeOperation='destination-out';waxCtx.fillStyle='#000';waxCtx.globalAlpha=1;for(const c of cells){if(!c.broken)continue;waxCtx.beginPath();c.poly.forEach((v,i)=>{const p=point(v.x,v.y);i?waxCtx.lineTo(p.x,p.y):waxCtx.moveTo(p.x,p.y);});waxCtx.closePath();waxCtx.fill();}waxCtx.restore();ctx.drawImage(waxCanvas,0,0,width,height);
    ctx.save();outline();ctx.clip();for(const c of cells){
      if(c.broken){ctx.beginPath();for(const edge of c.edges){if(edge.neighbor?.broken)continue;const a=point(edge.a.x,edge.a.y),b=point(edge.b.x,edge.b.y);ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);}ctx.strokeStyle='#867b5b70';ctx.lineWidth=1.5;ctx.stroke();}
      else if(c.damage>.05){cellPath(c);ctx.lineWidth=.5+c.damage*.6;ctx.strokeStyle=`rgba(115,100,74,${c.damage*.46})`;ctx.stroke();}
    }
    for(const c of cells){if(c.broken||c.damage<.66)continue;ctx.save();ctx.translate(0,-c.damage*1.4);cellPath(c,.035);ctx.fillStyle=c.colors?.[1]||recipe.shell[1];ctx.shadowColor='#766c4b42';ctx.shadowBlur=2;ctx.shadowOffsetY=2;ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle='#fffdf19e';ctx.lineWidth=.7;ctx.stroke();ctx.restore();}ctx.restore();
  }
  function drawFreePieces(){
    for(const p of tornPieces){const x=cx+p.x*r,y=cy+p.y*r;shadow(x,y+4,p.rx*r*1.1,p.ry*r*.9,.12);ctx.save();ctx.translate(x,y);ctx.rotate(p.angle);smoothBlob(0,0,p.rx*r,p.ry*r,p.phase);const g=ctx.createLinearGradient(-p.rx*r,-p.ry*r,p.rx*r,p.ry*r),colors=p.material==='fill'?recipe.fill:recipe.core;g.addColorStop(0,colors[0]);g.addColorStop(.6,colors[1]);g.addColorStop(1,colors[2]);ctx.fillStyle=g;ctx.fill();ctx.strokeStyle=p.material==='fill'?colors[0]+'99':'#fffdf4b3';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(-p.rx*r*.7,-p.ry*r*.4);ctx.bezierCurveTo(-p.rx*r*.3,-p.ry*r*.8,p.rx*r*.2,-p.ry*r*.6,p.rx*r*.6,-p.ry*r*.3);ctx.stroke();ctx.strokeStyle=colors[2]+'66';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-p.rx*r*.74,-p.ry*r*.45);for(let i=1;i<7;i++)ctx.lineTo(-p.rx*r*(.8+(i%2)*.13),p.ry*r*(-.45+i*.15));ctx.stroke();ctx.restore();}
    for(const p of splashes){const x=cx+p.x*r,y=cy+p.y*r;ctx.fillStyle=fillingGradient(x,y,p.rx*r*1.2);ctx.beginPath();ctx.ellipse(x,y,p.rx*r,p.rx*r*(p.rest?.43:1.12),0,0,Math.PI*2);ctx.fill();}
  }
  function drawChips(){
    for(const c of chips){const colors=c.colors||recipe.shell;ctx.save();ctx.translate(c.x,c.y);ctx.rotate(c.angle);ctx.scale(1,c.rest ? .48 : .72);ctx.beginPath();c.poly.forEach((p,i)=>i?ctx.lineTo(p.x,p.y+2):ctx.moveTo(p.x,p.y+2));ctx.closePath();ctx.fillStyle=colors[2];ctx.fill();ctx.beginPath();c.poly.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();const g=ctx.createLinearGradient(-10,-10,12,12);g.addColorStop(0,colors[0]);g.addColorStop(1,colors[1]);ctx.fillStyle=g;ctx.fill();ctx.strokeStyle=colors[0]+'c0';ctx.lineWidth=.6;ctx.stroke();ctx.restore();}
  }
  function draw(){ctx.clearRect(0,0,width,height);drawTray();drawPool();drawEgg();drawChips();drawFreePieces();screenSpill.draw();}
  function animate(time){
    renderId=null;const dt=lastTime?clamp((time-lastTime)/16.667,.15,2):1;lastTime=time;
    const active=holds.values().next().value,target=active?clamp(.19+(time-active.started)/1750+Math.max(0,pinch)*.4,.19,1):0;
    if(reduce){pressure=target;pressureSpeed=0;dragX=targetX;dragY=targetY;}else{pressureSpeed+=(target-pressure)*.06*dt;pressureSpeed*=Math.pow(.74,dt);pressure+=pressureSpeed*dt;dragX=lerp(dragX,targetX,1-Math.pow(.77,dt));dragY=lerp(dragY,targetY,1-Math.pow(.77,dt));}
    if(active&&active.mode==='shell'&&time-lastFracture>210+hardness*65)damageAt(clamp(active.nx+(Math.random()-.5)*.2,-1,1),clamp(active.ny+(Math.random()-.5)*.2,-1,1),.34+pressure*.32);
    const brokenRatio=cells.filter(c=>c.broken).length/cells.length;
    if(active&&active.mode==='shell'&&!burst&&pressure>.50&&brokenRatio>.055&&time-active.started>550)openFlow();
    const flowTarget=active&&active.mode!=='piece'&&burst?(pressure*.009+stretch*.008)/(recipe.viscosity*(.5+viscosity*.35)):0;flowSpeed=lerp(flowSpeed,flowTarget,.12*dt);
    if(burst){if(filling<1)filling=clamp(filling+flowSpeed*dt,0,1);if(active&&time-lastWet>600&&flowSpeed>.001){wetPop(.35+pressure*.35);lastWet=time;}if(Math.round(filling*100)!==Number($('mood').textContent.replace(/\D/g,'')))updateUI();
      if(active&&active.mode!=='piece'){const box=canvas.getBoundingClientRect(),source=materialPoint(outlet.x,outlet.y);screenSpill.setBounds(r,box.top+cy+r*1.05);screenSpill.feed(dt*(.0015+pressure*.004)/(recipe.viscosity*(.5+viscosity*.35)),box.left+source.x,box.top+source.y);}}
    if(active){plastic=clamp(plastic+.0006*dt*pressure,0,.7);if(active.mode!=='shell'){const delta=Math.max(0,pressure-active.maxPressure);if(active.mode==='piece'){active.piece.rx=clamp(active.piece.rx+delta*.12,.1,.48);active.piece.ry=clamp(active.piece.ry-delta*.065,.07,.3);}else moldMaterial(active,delta);active.maxPressure=Math.max(active.maxPressure,pressure);updateUI();}updateKnead();}
    let moving=false;for(const c of chips){if(c.rest)continue;moving=true;c.x+=c.vx*dt;c.y+=c.vy*dt;c.vy+=.19*dt;c.angle+=c.spin*dt;if(c.y>=c.floor){c.y=c.floor;if(!c.bounced&&Math.abs(c.vy)>1){c.vy*=-.19;c.vx*=.55;c.bounced=true;}else{c.rest=true;c.vx=c.vy=0;}}c.x=clamp(c.x,cx-r*1.28,cx+r*1.28);}
    for(const p of splashes){if(p.rest)continue;moving=true;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=.0035*dt;p.x=clamp(p.x,-1.28,1.28);if(p.y>=p.floor){p.y=p.floor;p.rest=true;}}
    const spillMoving=screenSpill.step(dt,reduce);burstPulse=Math.max(0,burstPulse-.06*dt);draw();
    if(active||moving||spillMoving||burstPulse>0||Math.abs(pressureSpeed)>.0003||pressure>.001||Math.abs(dragX-targetX)>.05||Math.abs(dragY-targetY)>.05||flowSpeed>.0001)wake();else{pressure=0;lastTime=0;}
  }
  function wake(){if(renderId===null&&!document.hidden)renderId=requestAnimationFrame(animate);}
  function reset(){cancelHolds();pressure=pressureSpeed=dragX=dragY=plastic=targetX=targetY=stretch=pinch=filling=flowSpeed=0;batch=0;burst=false;lastFracture=0;resetMaterial();makeShell();canvas.setAttribute('data-grab-material','none');updateUI();wake();}
  const collectionTabs=[{key:'friends',button:$('friends-tab'),panel:$('friends-panel')},{key:'flavors',button:$('flavors-tab'),panel:$('flavors-panel')}];
  function showCollection(key,focus=false){for(const tab of collectionTabs){const selected=tab.key===key;tab.button.setAttribute('aria-selected',String(selected));tab.button.tabIndex=selected?0:-1;tab.panel.hidden=!selected;if(selected&&focus)tab.button.focus();}}
  for(const [index,tab] of collectionTabs.entries()){
    tab.button.addEventListener('click',()=>showCollection(tab.key));
    tab.button.addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?collectionTabs.length-1:(index+(event.key==='ArrowRight'?1:-1)+collectionTabs.length)%collectionTabs.length;showCollection(collectionTabs[next].key,true);});
  }
  function syncRecipe(){document.querySelectorAll('.flavor').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.flavor===recipeKey)));$('flavor-name').textContent=recipe.name;showCollection(recipe.shape==='character'?'friends':'flavors');canvas.setAttribute('aria-label',recipe.name+'。先按裂蜡壳，点按中间流心爆浆。抓住内馅可任意变形、撕拉、折叠；撕下的小块也能继续揉。空格或回车也可按压。');}
  document.querySelectorAll('.flavor').forEach(b=>b.addEventListener('click',()=>{if(recipeKey===b.dataset.flavor)return;recipeKey=b.dataset.flavor;recipe=recipes[recipeKey];selectAvatar();syncRecipe();reset();resize();persist();if(window.innerWidth<=800)canvas.parentElement.scrollIntoView({behavior:reduce?'instant':'smooth',block:'start'});}));
  $('reset').addEventListener('click',()=>{reset();toast('完整蜡壳，重新开始');$('announcement').textContent='蜡壳、流心和托盘已重置。';});
  $('sound').addEventListener('click',()=>{sound=!sound;if(!sound)stopKnead();soundUI();if(sound){initAudio();setTimeout(()=>crackle(.35),80);}if(master)master.gain.setTargetAtTime(sound?volume*.7:0,audio.currentTime,.02);persist();toast(sound?'音效已开启':'安静地捏一会儿');});
  $('settings').addEventListener('click',()=>$('settings-dialog').showModal());$('close-settings').addEventListener('click',()=>$('settings-dialog').close());
  $('settings-dialog').addEventListener('click',e=>{if(e.target!==$('settings-dialog'))return;const b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close();});
  $('hardness').value=hardness;$('volume').value=Math.round(volume*100);$('viscosity').value=viscosity;$('haptics').checked=haptics;
  $('hardness').addEventListener('input',e=>{hardness=Number(e.target.value);persist();});$('viscosity').addEventListener('input',e=>{viscosity=Number(e.target.value);persist();});
  $('volume').addEventListener('input',e=>{volume=Number(e.target.value)/100;if(master)master.gain.setTargetAtTime(volume*.7,audio.currentTime,.04);persist();});$('haptics').addEventListener('change',e=>{haptics=e.target.checked;persist();pulse();});
  $('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else toast('可用浏览器菜单添加到主屏幕');}catch{toast('可用浏览器菜单添加到主屏幕');}});
  document.addEventListener('fullscreenchange',()=>{$('fullscreen').setAttribute('aria-label',document.fullscreenElement?'退出全屏':'进入全屏');resize();});
  $('immerse').addEventListener('click',()=>{const on=document.body.classList.toggle('immersive');$('immerse').setAttribute('aria-pressed',String(on));$('immerse').setAttribute('aria-label',on?'退出沉浸模式':'进入沉浸模式');resize();});
  if(!navigator.vibrate){$('haptics').disabled=true;$('haptics').checked=false;$('vibration-note').textContent='当前浏览器不支持振动；裂壳、流心和音效仍可正常使用。';}
  soundUI();syncRecipe();resetMaterial();makeShell();updateUI();new ResizeObserver(resize).observe(canvas.parentElement);resize();
  avatarImage.addEventListener('load',loadAvatar);avatarImage.addEventListener('error',()=>{canvas.setAttribute('data-character-ready','false');toast('角色图片加载失败，请刷新页面');});if(recipe.sprite)selectAvatar();else if(avatarImage.complete&&avatarImage.naturalWidth)loadAvatar();
})();

