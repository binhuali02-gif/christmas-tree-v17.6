'use strict';
const el=id=>document.getElementById(id);
const cv=el('scene'),ctx=cv.getContext('2d',{alpha:false}),notice=el('status'),video=el('camera'),cam=el('cam'),spot=el('spot');
const rand=(()=>{let s=176;return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)})();
const TAU=Math.PI*2,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const themes=[
 // Keep a warm core as the branch lights, aurora and ornaments shift in colour.
 {title:'翡翠金',tones:['2a8568','85dfae','c6fbb9','ff5c5e','ffe196','71ffe1']},
 {title:'极光紫',tones:['6442ba','be96ff','f0d5fd','ff7dc5','ffd884','95a0ff']},
 {title:'星河蓝',tones:['2459a2','52beff','9af1ff','8b9aff','ffdf9f','6affed']},
 {title:'暖莓红',tones:['94415b','ec8191','ffb992','ff5071','ffd886','ff95c2']}
];
const palettes=themes.map(t=>t.tones.map(h=>[0,2,4].map(n=>parseInt(h.slice(n,n+2),16))));
let chosenHue=-1;
const live=[];
function themeColor(time){
 const v=chosenHue>=0?chosenHue:time/11%themes.length, i=Math.floor(v);
 const a=palettes[i], b=palettes[(i+1)%themes.length],u=Math.min(1,(v-i)*1.5),f=u*u*(3-2*u);
 for(let j=0;j<a.length;j++)live[j]='rgb('+a[j].map((x,k)=>Math.round(x+(b[j][k]-x)*f)).join(',')+')';
}
function surface(w,h) {
 const c=document.createElement('canvas'); c.width=Math.ceil(w);c.height=Math.ceil(h);
 return c.getContext('2d');
}
function seed(n){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)}
function wash(b,x,y,rx,ry,stops) {
 b.save(); b.translate(x,y); b.scale(rx,ry);
 const g=b.createRadialGradient(0,0,0,0,0,1);
 for(const [pos,color] of stops)g.addColorStop(pos,color);
 b.fillStyle=g;b.fillRect(-1,-1,2,2);b.restore();
}
function gradient(b,y1,y2,...colors){
 const g=b.createLinearGradient(0,y1,0,y2);
 colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g;
}
function polygon(b,c,points){
 b.fillStyle=c;b.beginPath();b.moveTo(...points[0]);
 for(let j=1;j<points.length;j++)b.lineTo(...points[j]);b.closePath();b.fill();
}
function disk(b,x,y,r,c){
 b.beginPath();b.arc(x,y,r,0,TAU);b.fillStyle=c;b.fill();
}
function crescent(b,x,y,r){
 wash(b,x,y,r*5,r*5,[[0,'#b6e3ff5a'],[.35,'#a7c8ff1e'],[1,'#d7daff00']]);
 b.fillStyle='#fff4cb';b.beginPath();b.arc(x,y,r,-.1,4.37);
 b.arc(x+r*.32,y-r*.435,r*.75,3.9,.465,true);b.fill();
}
// These layers are rasterised only when the scene size changes.
function ridge(b,w,h,r,y,amp,col,lit,ice) {
 let x=-.14*w,prev=y;
 while(x<w){
  const width=h*(.17+r()*.29),left=x+width*(.38+r()*.25);
  const mid=1-Math.abs(left/w-.5)*1.55;
  const top=y-amp*(.56+r()*.6-mid*.24),end=y-h*.03*r();
  const edge=(x1,y1,x2,y2,n)=>Array.from({length:n},(_,k)=>{
   const t=k/n;return [x1+(x2-x1)*t,y1+(y2-y1)*t-r()*amp*.056]
  });
  const l=edge(x,prev,left,top,22),right=edge(left,top,x+width,end,22);
  polygon(b,col,[...l,...right,[x+width,end],[x+width,h],[x,h]]);
  const seam=[[left,top],[left+.025*width,top+amp*.13],[left-.035*width,top+amp*.22],[left+.05*width,top+amp*.29],[left+.09*width,top+amp*.58],[left+.16*width,y]];
  polygon(b,lit,[...l,...seam,[x,prev]]);
  polygon(b,ice,[...l.slice(14),...right.slice(0,7),[left+.12*width,top+amp*.29],[left+.075*width,top+amp*.20],[left+.11*width,top+amp*.32],[left+.02*width,top+amp*.16],[left-.025*width,top+amp*.25],[left-.017*width,top+amp*.13],[left-.105*width,top+amp*.33],[left-.096*width,top+amp*.22]]);
  x+=width-.6;prev=end;
 }
}
function pine(b,r,x,y,s,body,snow){
 const w=s*(.14+.08*r());
 b.fillStyle=body;b.fillRect(x-w*.065,y-s,w*.13,s);
 for(let side of [-1,1]){
  const step=s>65?13:8;
  for(let j=0;j<step;j++){
   const t=(j+1)/step,k=side*w*t*(.64+.42*r()),a=y-s+s*.82*t;
   polygon(b,body,[[x-side*.4,a-s*.155],[x+k*.61,a-s*.02],[x+k,a+s*.04],[x+k*.73,a+s*.033],[x+k*.76,a+s*.055],[x+k*.37,a+s*.025],[x-side*.5,a+s*.056]]);
   if(snow&&r()>.14)polygon(b,snow,[[x,a-s*.108],[x+k*.67,a-s*.016],[x+k*.98,a+s*.031],[x+k*.70,a+s*.009],[x+k*.49,a+s*.02],[x+k*.27,a-s*.022],[x,a-s*.033]]);
  }
 }
}
function lodge(b,x,y,s){
 wash(b,x,y,s*2,s,[[0,'#ffb16177'],[1,'#ffa85300']]);
 b.save();b.translate(x,y);b.scale(s,s);
 b.fillStyle='#203147';b.fillRect(-.61,-.52,1.22,.55);b.fillRect(.38,-.85,.103,.45);
 polygon(b,'#415970',[[-.78,-.45],[-.36,-.94],[.32,-.94],[.78,-.45]]);
 polygon(b,'#233447',[[-.65,-.44],[-.21,-.87],[.19,-.44]]);
 polygon(b,'#c5e0ed',[[-.81,-.43],[-.39,-.97],[.35,-.97],[.82,-.43],[.69,-.49],[-.19,-.82],[-.64,-.40]]);
 b.fillStyle='#ffde93';for(const dx of [-.46,-.26,.19,.36])b.fillRect(dx,-.335,.112,.18);
 b.restore();
 wash(b,x,y-s*.19,s*.95,s*.65,[[0,'#ffc56951'],[1,'#ffb66e00']]);
}
function landscape(b,w,h,horizon,index=0) {
 const r=seed(319+index*671),a=Math.min(w,h),sunset=index%4===2;
 const sky=sunset?['#191634','#674679','#fb9079','#ffc692']:index%4===3?['#090928','#161955','#6a599d','#ffc389']:['#02091f','#061530','#0d2c4a','#538aa0'];
 b.fillStyle=gradient(b,0,horizon,...sky);b.fillRect(0,0,w,h);
 wash(b,w*.23,horizon*.78,w*.72,horizon*.57,[[0,'#3cc2b320'],[1,'#1edcb900']]);
 for(let i=0;i<Math.min(1600,w*h/990);i++){
  const x=r()*w,y=r()*horizon*.83,s=(.22+r()**4*.94)*Math.min(1.5,a/470);
  b.globalAlpha=.36+r()*.56;disk(b,x,y,s,i%5?'#d9eaff':'#ffedbf');
  if(i%39===0){b.fillStyle='#d2edff70';b.fillRect(x-.36,y-2.7,.72,5.4);b.fillRect(x-2.4,y-.36,4.8,.72)}
 }
 b.globalAlpha=1;
 const mx=w*(index%2?.26:.85),my=horizon*(index?.24:.255),mr=a*(index?.068:.016);
 if(sunset){disk(b,mx,my,mr,'#ffdfad')}else crescent(b,mx,my,mr);
 const line=horizon;
 ridge(b,w,h,r,line-h*.036,h*.19,'#142e4e','#274766','#6f91b5');
 ridge(b,w,h,r,line-h*.014,h*.135,'#102c46','#1c4058','#457089');
 b.fillStyle=gradient(b,line-h*.14,line,'#78c2dc00','#80cfe457'); b.fillRect(0,line-h*.14,w,h*.15);
 for(let j=0;j<3;j++){
  const step=Math.max(2.1,a*(.004+j*.0018));
  const col=['#264965','#13344d','#0d273e'][j];
  for(let x=0;x<w+step;x+=step*(r()+.32)){
   const y=line+h*(.014*j-.011)+Math.sin(x/w*10+j*2)*h*.012;
   const s=h*(.018+r()*.048)*(1+j*.32);
   pine(b,r,x,y,s,col,null);
  }
 }
 const snow=sunset?['#ecbad0','#a182aa','#544678','#181d45']:['#87b7cd','#4b7797','#264c71','#0a1936'];
 b.fillStyle=gradient(b,line,h,...snow);b.beginPath();b.moveTo(0,h);
 for(let x=0;x<=w+3;x+=3)b.lineTo(x,line+h*(.016+Math.sin(x/w*9.1)*.013));
 b.lineTo(w,h);b.fill();
 wash(b,w*.47,line+.08*h,w*.53,h*.132,[[0,'#b8e4f480'],[1,'#84c4ff00']]);
 const cx=w*(index?.53:.225),cy=line+h*.048;
 lodge(b,cx,cy,a*(index?.177:.037));
 for(let i=0;i<32;i++){
  const x=w*r(),y=line+h*(.018+r()*.033);if(Math.abs(x-cx)<a*(index?.14:.05))continue;
  pine(b,r,x,y,h*(.025+r()*.056),'#16324a','#82a4c4');
 }
 for(let side=0;side<2;side++){
  for(let j=0;j<14;j++){
   const q=r()*.164,x=w*(side?1-q:q),y=line+h*(.067+r()*.074-q*.31);
   const s=Math.min(w*.44,h)*(.06+(.16-q)*1.35)*(.63+r()*.56);
   wash(b,x,y,s*.65,s*.044,[[0,'#071a37a6'],[1,'#0a214600']]);
   pine(b,r,x,y,s,'#092338','#6388aa');
  }
 }
 for(let i=0;i<w*1.28;i++){
  const x=r()*w,y=line+(h-line)*r(),k=(y-line)/(h-line);
  b.fillStyle=i%2?'#e7f9ff26':'#193b6226';
  b.fillRect(x,y,.8+r()*(2+k*17),.44+r()*.83);
 }
 b.fillStyle=gradient(b,h*.82,h,'#030b1e00','#030b1eb8');b.fillRect(0,h*.82,w,h*.18);
}

function aurora(w,h,band) {
 // Translucent vertical rays share a folded lower edge and taper into the sky.
 const b=surface(w,h),r=seed(902+band);
 const base=surface(w,h),gl=base.createLinearGradient(0,0,w,0);
 const colors=band?['#3b79ff','#5becfc','#1de7b2','#72ffb7','#32eeda','#359dff','#867eff']:['#7c78ff','#418efe','#7feaff','#468fff','#8061fe','#3598ff','#66f8da'];
 colors.forEach((c,i)=>gl.addColorStop(i/(colors.length-1),c));
 base.fillStyle=gl;base.fillRect(0,0,w,h);
 const edge=t=>band?.48+.111*Math.sin(t*9.8-.9)+.083*Math.cos(t*17.6+.68)-.036*Math.cos(t*26.6):.28+.14*Math.sin(t*9.8+1)+.063*Math.sin(t*24.8+.54);
 function ray(t){return .5+.21*Math.cos(38*t)+.12*Math.sin(109*t+1.3)+.09*Math.cos(191*t)+.11*Math.cos(t*382)+.07*Math.sin(t*616)}
 for(let x=0;x<w+1;x++){
  const t=x/w,k=ray(t),y=edge(t)*h,len=(.19+k*.32+r()*.108)*h;
  const line=b.createLinearGradient(0,y-len,0,y+h*.085);
  const f=len/(len+.085*h);
  for(const [pos,alpha] of [[0,0],[.3,.03],[.7,.17],[.9,.36],[.97,.68],[.991,.92],[1,1]])line.addColorStop(f*pos,'rgba(255,255,255,'+alpha+')');
  line.addColorStop(f+(1-f)*.094,'#fff6');line.addColorStop(f+(1-f)*.38,'#fff1');line.addColorStop(1,'#fff0');
  b.globalAlpha=(.09+k*.68+r()*.185)*(band?.96:.63);
  b.fillStyle=line;b.fillRect(x,y-len,1,len+h*.085);
 }
 b.globalAlpha=.42;b.globalCompositeOperation='lighter';
 for(let j=0;j<42;j++){
  const t=(j+.5)/42;
  wash(b,w*t,h*edge(t),w*.052,h*.105,[[0,'rgba(255,255,255,'+Math.max(.02,ray(t)*.27)+')'],[1,'#ffffff00']]);
 }
 base.globalCompositeOperation='destination-in';base.drawImage(b.canvas,0,0);
 return base.canvas;
}
function glow(colors){
 const b=surface(64,64);wash(b,32,32,32,32,colors);return b.canvas;
}
const halo=glow([[0,'#fffbd7'],[.08,'#ffefacde'],[.24,'#ffbf5780'],[.5,'#ff963231'],[1,'#ff9f0000']]);
const glint=surface(96,96);
glint.drawImage(halo,0,0,96,96);
for(let j=0;j<4;j++){
 glint.translate(48,48);glint.rotate(Math.PI/2);glint.translate(-48,-48);
 polygon(glint,'#fffce2cb',[[46,48],[48,j%2?7:22],[50,48]]);
}
const jewel=['#e8323c','#ffb343','#37deb0','#ff7ea1','#79c4ff'].map(c=>{
 const b=surface(64,64);wash(b,32,32,32,32,[[0,c],[.31,c+'b5'],[1,c+'00']]);
 const g=b.createRadialGradient(26,23,1,32,32,16);
 g.addColorStop(0,'#fffde3');g.addColorStop(.25,c);g.addColorStop(.77,c);g.addColorStop(1,'#562233');
 disk(b,32,32,16,g);b.fillStyle='#ffe688';b.fillRect(28,13,8,5);
 b.strokeStyle='#fff9d8a0';b.lineWidth=1.8;b.beginPath();b.arc(32,32,13,.4,1.4);b.stroke();return b.canvas;
});
const stills=Array(8),previews=Array(8);
function still(index){
 const i=index%stills.length;
 if(stills[i])return stills[i];
 const b=surface(720,510);landscape(b,720,510,348,i+1);
 if(i%2===0){b.globalCompositeOperation='lighter';b.drawImage(aurora(720,300,i%3?1:0),0,0)}
 const thumb=surface(168,126);thumb.drawImage(b.canvas,0,0,168,126);previews[i]=thumb.canvas;
 return stills[i]=b.canvas;
}
const snow=Array.from({length:148},()=>({x:rand(),y:rand(),r:rand()**2*1.65+.33,s:.013+rand()*.043,p:rand()*TAU}));
let W=0,H=0,S=1,CX=0,CY=0,ground=0,mobile=false,rot=.25,wanted=.25,scatter=0,blend=0,last=0,elapsed=0,drag=null,photoIndex=-1,photoItems=[],hit=[],lite=false,autoLite=false,frameEma=16,slow=0,turbo=false,wishIndex=0;
let backdrop,curtains,curtainHeight,treeGlow,backKey='';
function resize(){
 W=cv.clientWidth||1;H=cv.clientHeight||1;mobile=W<620;
 const d=Math.min(devicePixelRatio||1,lite||autoLite?(mobile?1:.91):(mobile?1.5:1.55),Math.sqrt(3350000/(W*H)));
 cv.width=Math.round(W*d);cv.height=Math.round(H*d);ctx.setTransform(d,0,0,d,0,0);
 const top=H<490?33:Math.min(71,H*.085), bottom=Math.max(H*.117,H-document.querySelector('.controls').getBoundingClientRect().top+8);
 S=Math.min(W*.443,(H-top-bottom)/3.27);S=Math.max(18,S);
 CX=W*.5;CY=top+(H-bottom-top)*.504;ground=CY+S*1.35;
 const key=[W,H,ground].join('/');
 if(key===backKey)return;backKey=key;
 const q=Math.min(devicePixelRatio||1,1.12,1750/W,1260/H);
 const b=surface(W*q,H*q);landscape(b,b.canvas.width,b.canvas.height,Math.min(H*.747,ground-S*.32)*q);
 // Shade the ridge behind the centre so it does not compete with the lights.
 wash(b,CX*q,CY*q+S*.62*q,S*1.44*q,S*1.46*q,[[0,'#031b30fb'],[.5,'#04162ddb'],[1,'#06224500']]);
 backdrop=b.canvas;
 curtainHeight=Math.min(H*.665,CY*1.42);
 curtains=[0,1].map(i=>aurora(Math.ceil(W*1.19*q),Math.ceil(curtainHeight*q),i));
 const tree=surface(510,680);
 for(let i=1;i<12;i++){
  const t=i/12;
  wash(tree,255,38+586*t,33+209*t,67+40*t,[[0,'#ffec9850'],[.49,'#e6c55634'],[.78,'#e9c44b17'],[1,'#f6b52e00']]);
 }
 wash(tree,255,640,246,34,[[0,'#fff0bc'],[.27,'#ffca7fa9'],[.67,'#ffb55346'],[1,'#ffb55300']]);
 treeGlow=tree.canvas;
}
let pendingResize;
addEventListener('resize',()=>{cancelAnimationFrame(pendingResize);pendingResize=requestAnimationFrame(()=>{if(intro.hidden)resize()})});
// Retain the finest particles in two transparent textures. Neither texture needs
// per-frame path construction or per-point projection, even in light mode.
function boughs(){
 const b=surface(604,754),r=seed(5112);
 wash(b,302,715,302,35,[[0,'#fff1bb'],[.22,'#ffd584d7'],[.72,'#ffb03468'],[1,'#ffb55000']]);
 const tones=['#ffc352','#fff9c7','#f9c341','#ffdfa1','#ffe492','#f8fbbc','#e7fff2','#efcf6c'];
 for(let j=0;j<10;j++){
  const top=28+j*64.3,span=29+24*j;
  wash(b,302,top+71,span*1.38,74+j*3.4,[[0,'#f4c1536a'],[.48,'#ffa02e39'],[.85,'#ffaf3520'],[1,'#ffb03700']]);
  for(let i=0;i<850+j*164;i++){
   const x=2*r()-1;
   const arc=(1-Math.abs(x)**1.5);
   const d=(r()+r()+r()-1.5);
   const px=302+x*span*(.88+r()*.19);
   const py=top+62-arc*(16+12*Math.sin(x*6+j*1.2))+d*(15+Math.max(0,arc)*53)+5*Math.sin(21*x+j);
   const size=.32+2.19*r()**3;
   b.globalAlpha=.31+r()*.58;b.fillStyle=tones[i%8];
   b.fillRect(px,py,size,size);
   if(i%19===0){
    const glowSize=4+r()**2*17;
    b.drawImage(halo,px-glowSize,py-glowSize,glowSize*2,glowSize*2);
   }
  }
 }
 return b.canvas;
}
function nebula(w,h){
 const b=surface(w,h),r=seed(9541),scale=Math.min(1.32,Math.sqrt(w*h/930000));
 const tones=['#ffd876','#ffedb9','#fff3df','#e9ffef','#fff6ca','#a3e6ef','#ffc18e','#99cffa'];
 for(let j=0;j<25;j++){
  const a=r()*TAU,rx=w*(.36+r()*.24),ry=h*(.41+r()*.19),k=r()-.5;
  const c=tones[j%8];
  const n=Math.floor((720+650*r())*scale);
  for(let i=0;i<n;i++){
   const t=r(),angle=a+t*k*2.4+Math.sin(8*t+j)*.135;
   const width=.046+.018*Math.cos(t*15+j);
   const x=w*.5+Math.cos(angle)*t*rx+(r()+r()+r()-1.5)*w*width;
   const y=h*.57+Math.sin(angle)*t*ry+(r()+r()+r()-1.5)*h*width;
   const s=(.38+r()**4*2.2)*scale;
   b.globalAlpha=(.27+.59*r())*Math.min(1,t*3.3);b.fillStyle=i%2?'#fff6d4':c;
   b.fillRect(x,y,s,s);
   if(i%17===0){
    const g=scale*(6+r()**2*25);
    b.drawImage(i%119?halo:glint.canvas,x-g,y-g,g*2,g*2);
   }
  }
 }
 return b.canvas;
}
const boughTexture=boughs();
let galaxy,galaxyKey='';
function warmGalaxy(){
 const key=mobile?'portrait':'desktop';
 if(key===galaxyKey)return;
 galaxyKey=key;
 galaxy=mobile?nebula(615,1135):nebula(1344,884);
}
function warmStills(i=0){
 if(i>=8||photoItems.length)return;
 const next=()=>{still(i);warmStills(i+1)};
 if('requestIdleCallback'in window)requestIdleCallback(next,{timeout:420});else setTimeout(next,95)
}
function stardust(){
 if(blend<.98){
  const s=S*(1+blend*.59);
  ctx.globalAlpha=(1-blend)**1.45;
  ctx.drawImage(boughTexture,CX-s*1.11,CY-s*1.28,s*2.22,s*2.76);
 }
 if(blend>.09){
  warmGalaxy();
  const p=blend,w=W*(.26+.86*p),h=H*(.62+.50*p);
  const x=CX-w*.5+W*.033*Math.sin(elapsed*.125)*p,y=H*.48-h*.5+H*.029*Math.cos(elapsed*.109)*p;
  ctx.globalAlpha=Math.min(.97,1.08*(p-.09));ctx.drawImage(galaxy,x,y,w,h);
 }
 ctx.globalAlpha=1;
}

function sky(low) {
 ctx.globalAlpha=1;ctx.drawImage(backdrop,0,0,W,H);
 ctx.globalCompositeOperation='lighter';
 for(let j=0;j<2;j++){
  const drift=Math.sin(elapsed*(j?.108:.076)+j*1.75);
  ctx.globalAlpha=(j?.95:.73)+.049*Math.sin(elapsed*.38+j*1.2);
  ctx.drawImage(curtains[j],W*(-.091+drift*.08),curtainHeight*(.02*Math.cos(elapsed*.17+j)),W*1.18,curtainHeight);
 }
 ctx.globalAlpha=.78-blend*.29;ctx.drawImage(treeGlow,CX-S*1.11,CY-1.425*S,2.22*S,2.95*S);
 ctx.globalCompositeOperation='source-over';stardust();
 ctx.fillStyle='#e9f8ff';ctx.globalAlpha=.67;ctx.beginPath();
 for(let i=0;i<snow.length;i+=low?2:1){
  const f=snow[i],y=((f.y+elapsed*f.s)%1)*H,x=f.x*W+Math.sin(elapsed*.37+f.p)*14;
  ctx.moveTo(x+f.r,y);ctx.arc(x,y,f.r,0,TAU);
 }
 ctx.fill();ctx.globalAlpha=1;
}

// Each glint has a branch position and a destination in viewport coordinates.
// Preserve empty currents between the denser eddies instead of filling a sphere.
const phases=64,groups=Array.from({length:9},()=>[]),ornaments=[];
const sine=new Float32Array(phases),cosine=new Float32Array(phases);
const cloudSeeds=Array.from({length:32},()=>[rand()*2-1,rand()*2-1]);
function cloud(i){
 const arm=i%5;
 let x=rand()*2-1,y=rand()*2-1;
 if(arm===1||arm===2){
  const c=cloudSeeds[i%cloudSeeds.length],a=rand()*TAU,r=rand()**1.7*.35;
  x=c[0]+r*Math.cos(a);y=c[1]+r*Math.sin(a);
 }else if(arm===3){
  const a=rand()*TAU*2, r=rand()**1.7;
  x=r*Math.cos(a);y=r*Math.sin(a)+.18;
 }else if(arm===4){
  y=Math.sin(5*x)*.24+(rand()-.5)*.36+(i%2?-.49:.49);
 }
 const dx=x+.105*Math.sin(y*6+x*3)+.056*Math.cos(y*13-3*x);
 const dy=y+.11*Math.sin(6*x-2*y)+.065*Math.cos(9*y+3*x);
 return {u:dx*.59,v:dy*.60,phase:i%phases,depth:rand()**3,side:i%2?1:-1};
}
for(let i=0;i<6800;i++){
 const t=rand()**.71, a=rand()*TAU, layer=t*10.5, ripple=layer%1;
 const k=.77+.205*ripple+.071*Math.sin(13*a+Math.floor(layer)*4);
 const r=(.018+.932*t)*k*(.56+.52*rand()**.51);
 const y=t*2.44-1.25+.087*(ripple-.5)*t+.035*Math.cos(7*a+3*t)+.049*rand();
 const band=i%17<5?i%3:i%17===6?3:4+i%5;
 groups[band].push({...cloud(i),x:Math.cos(a)*r,y,z:Math.sin(a)*r,size:.51+rand()**2*1.91});
}
for(let i=0;i<68;i++){
 const t=.117+Math.pow(Math.max(0,(i-20.73)/47),.77)*.849,a=i*2.39996,r=.046+t*.898;
 ornaments.push({...cloud(i+751),x:Math.cos(a)*r,y:t*2.43-1.245,z:Math.sin(a)*r,size:3.2+rand()*3.9});
}
let cs=1,sn=0;
function proj(x,y,z){
 const xx=x*cs-z*sn,zz=x*sn+z*cs,k=7.8/(7.8-zz);
 return [CX+xx*S*k,CY+(y+zz*.055)*S*k,k,zz];
}
function particles(low){
 const spread=blend,tree=1-spread,curl=tree*spread;
 // A lookup table avoids thousands of trigonometric calls per frame.
 for(let i=0;i<phases;i++){
  const a=rot*.71+TAU*i/phases;
  sine[i]=Math.sin(a);cosine[i]=Math.cos(a);
 }
 const sx=W*spread,sy=H*spread,tx=S*tree;
 const ox=CX,oy=CY*tree+H*.50*spread;
 const scale=Math.min(1.36,Math.max(.68,S/206))*(low?1.11:1);
 const tones=[live[0],live[1],live[2],live[3],'#ec9832','#ffc64a','#ffe68a','#fff9d5','#fff8ba'];
 const stride=low?(mobile?3:2):1;
 const twinkle=(elapsed*3)|0;
 for(let band=0;band<groups.length;band++){
  const group=groups[band];
  ctx.fillStyle=tones[band];ctx.globalAlpha=band<3?.81:band===3?.84:.9;
  const n=Math.ceil(group.length*(mobile?.65:.82));
  for(let i=0;i<n;i+=stride){
   const p=group[i],xx=p.x*cs-p.z*sn,zz=p.x*sn+p.z*cs,k=7.8/(7.8-zz);
   let x=ox+xx*tx*k,y=oy+(p.y+zz*.055)*tx*k;
   const c=cosine[p.phase],s=sine[p.phase];
   if(spread>.0001) {
    x+=sx*(p.u+.049*c+p.v*tree*.46)+S*curl*s*.4;
    y+=sy*(p.v+.058*s-p.u*tree*.38)+S*curl*c*.4;
    if(x< -22||y< -22||x>W+22||y>H+22)continue;
   }
   const size=p.size*scale*(k+.14*s+spread*(.25+.91*p.depth));
   if(size<3.05)ctx.fillRect(x-size*.5,y-size*.5,size,size);
   else {const radius=size*1.58;ctx.drawImage(halo,x-radius,y-radius,radius*2,radius*2)}
   if(band>3&&(i/stride)%3===0&&(!low||size>1.4)){
    const r=size*(3.87+1.5*c+spread*2);
    ctx.drawImage(((p.phase+twinkle)&31)===0?glint.canvas:halo,x-r,y-r,r*2,r*2);
   }
  }
 }
 ctx.globalAlpha=1;
}
const ribbon=Array.from({length:291},(_,i)=>{
 const t=i/290,r=.036+t*.98,a=t*TAU*6.75;
 return {x:Math.cos(a)*r,y:t*2.484-1.252,z:Math.sin(a)*r};
});
function lights(low){
 ctx.lineJoin='round';ctx.lineCap='round';
 const alpha=1-blend*.65,step=low?2:1;
 ctx.globalCompositeOperation='lighter';
 ctx.beginPath();
 for(let i=0;i<ribbon.length;i+=step){
  const p=ribbon[i],[x,y,k,z]=proj(p.x,p.y,p.z);
  if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);
  if(i%4===0) {
   const r=(9+Math.sin(i*.76+elapsed*3.1)*5)*k;
   ctx.globalAlpha=alpha*(z<0?.27:.93);
   ctx.drawImage(halo,x-r,y-r,2*r,2*r);
   ctx.fillStyle=live[i%3?4:5];ctx.fillRect(x-1,y-1,2,2);
  }
 }
 ctx.globalAlpha=.27*alpha;ctx.strokeStyle=live[5];ctx.lineWidth=Math.max(2.9,S*.024);ctx.stroke();
 ctx.globalAlpha=.71*alpha;ctx.strokeStyle=live[4];ctx.lineWidth=Math.max(.75,S*.0051);ctx.stroke();
 ctx.globalCompositeOperation='source-over';
 const x=CX,y=CY-1.32*S,r=Math.max(9,S*.097),q=1+.08*Math.sin(3*elapsed);
 ctx.globalAlpha=1-blend*.21;
 ctx.drawImage(halo,x-r*4*q,y-r*4*q,r*8*q,r*8*q);
 ctx.drawImage(glint.canvas,x-r*2.6,y-r*3.7,r*5.2,r*7.4);
 ctx.save();ctx.translate(x,y);ctx.scale(q,q);ctx.beginPath();
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5-Math.PI/2,s=i%2?r*.44:r;
  ctx.lineTo(Math.cos(a)*s,Math.sin(a)*s);
 }
 ctx.closePath();ctx.fillStyle=gradient(ctx,-r,r,'#fffcea','#fff2a1','#ffb336');ctx.fill();
 ctx.strokeStyle='#fff6bc';ctx.lineWidth=.85;ctx.stroke();
 ctx.restore();ctx.globalAlpha=1;
}
function gift(x,y,s,body){
 ctx.fillStyle=body;ctx.fillRect(x-s*.48,y-s*.72,s*.96,s*.72);
 ctx.fillStyle='#421c423c';ctx.fillRect(x+s*.18,y-s*.72,s*.3,s*.72);
 ctx.fillStyle='#ffe09b';ctx.fillRect(x-s*.094,y-s*.74,s*.163,s*.74);
 ctx.fillRect(x-s*.53,y-s*.75,s*1.06,s*.105);
 ctx.strokeStyle='#ffdf8a';ctx.lineWidth=Math.max(.9,s*.057);
 ctx.beginPath();ctx.ellipse(x-s*.139,y-s*.82,s*.155,s*.076,.38,0,TAU);ctx.stroke();
 ctx.beginPath();ctx.ellipse(x+s*.139,y-s*.82,s*.155,s*.076,-.38,0,TAU);ctx.stroke();
}
function decorations(low){
 const wrap=['#c63842','#148f7a','#e28d33','#8a2440','#26715c'];
 const spread=blend,tree=1-blend;
 for(let i=0;i<ornaments.length;i++){
  const p=ornaments[i];let [x,y,k,z]=proj(p.x,p.y,p.z);
  const pack=i<21;
  if(pack) {
   const theta=i*2.4;
   x=CX+S*Math.cos(theta)*(.78+.245*(i%4)/3);
   y=ground+S*(.115*Math.sin(theta)+.025);k=1+Math.sin(theta)*.2;
  }else if(z<-.05&&spread<.05)continue;
  x=x*tree+W*(.5+p.u+cosine[p.phase]*.06)*spread;
  y=y*tree+H*(.5+p.v+sine[p.phase]*.06)*spread;
  const s=k*p.size*Math.min(1.36,Math.max(.63,S/220));
  ctx.globalAlpha=pack?.96:(z<0?.73*spread:.94);
  if(pack){
   ctx.save();ctx.translate(x,y);ctx.rotate(spread*(p.side*.32+.32*sine[p.phase]));
   gift(0,0,s*5.55*(1-spread*.36),wrap[i%5]);ctx.restore()
  }else {
   const m=s*(1.86+1.21*spread);
   ctx.drawImage(jewel[i%3?i%5:0],x-m,y-m,m*2,m*2);
  }
 }
 ctx.globalAlpha=1;
}
function card(x,y,p,item,i){
 const w=(mobile?Math.min(50,W*.124):Math.min(72,S*.37))*p,h=w*.75;
 ctx.save();ctx.globalAlpha=Math.min(1,blend*1.5);
 ctx.translate(x,y);ctx.rotate(.08*Math.sin(i+elapsed));
 ctx.fillStyle='#f8efca';ctx.fillRect(-w/2-3,-h/2-3,w+6,h+10);
 ctx.fillStyle='#243526';ctx.fillRect(-w/2,-h/2,w,h);
 // Both preview canvases are prepared at the target aspect ratio.
 const preview=item?.thumb||previews[i]||still(i);
 ctx.drawImage(preview,-w/2,-h/2,w,h);
 ctx.restore();hit.push({x,y,w,h,i});
}
function pictures(){
 hit.length=0;if(blend<.075)return;
 const n=photoItems.length||stills.length;
 const cards=[];
 const left=Math.min(W*.385,Math.max(S*1.67,W*.292)), up=Math.max(S*.9,Math.min(H*.273,S*1.25));
 for(let i=0;i<n;i++){
  const a=i*TAU/n+rot*.63,z=Math.sin(a),theta=a+.12*Math.sin(elapsed*.24+i);
  const px=CX+Math.cos(theta)*left;
  const py=CY+Math.sin(theta)*up*(.92+.09*Math.cos(i*3));
  cards.push({x:CX+(px-CX)*blend,y:CY+(py-CY)*blend,z,i});
 }
 cards.sort((a,b)=>a.z-b.z);
 for(const o of cards)card(o.x,o.y,1+o.z*.19,photoItems[o.i],o.i);
}
function frame(now){const raw=now-(last||now-16);const dt=Math.min(.08,raw/1000);last=now;
 if(!document.hidden&&raw<120){frameEma=frameEma*.94+raw*.06;if(!lite&&!autoLite){slow=frameEma>25?slow+1:Math.max(0,slow-2);if(slow>65){autoLite=true;resize();el('quality').lastElementChild.textContent='轻量 · 自动';el('quality').setAttribute('aria-pressed','true')}}}
 if(!reduced)elapsed+=dt;if(!drag&&!stream&&!reduced)wanted+=dt*.24*(turbo?2.8:1);rot+=(wanted-rot)*(1-Math.exp(-dt*8));blend+=(scatter-blend)*(1-Math.exp(-dt*4.1));

 if(Math.abs(blend-scatter)<.0005||reduced)blend=scatter;
 const low=lite||autoLite;cs=Math.cos(rot);sn=Math.sin(rot);
 themeColor(elapsed);sky(low);particles(low);lights(low);decorations(low);pictures();
 detect(now);if(intro.hidden)animationId=requestAnimationFrame(frame);
}
