'use strict';
function setTree(v){scatter=v;el('mode').lastElementChild.textContent=scatter>.20?'聚树':'展开';el('spread').value=String(Math.round(v*100));el('spreadValue').textContent=Math.round(v*100)+'%'}
el('spread').oninput=e=>setTree(Number(e.target.value)/100);
el('turbo').onclick=()=>{turbo=!turbo;el('turbo').setAttribute('aria-pressed',String(turbo));el('turbo').textContent=turbo?'加速 · 开':'加速'};
setTree(0);
const hueButton=el('hueMode');
hueButton.onclick=()=>{chosenHue=chosenHue===themes.length-1?-1:chosenHue+1;const name=chosenHue<0?'流光':themes[chosenHue].title;hueButton.lastElementChild.textContent=name;hueButton.setAttribute('aria-label','配色：'+name+'，点击切换')};
el('quality').onclick=()=>{const active=lite||autoLite;lite=!active;autoLite=false;slow=0;frameEma=16;resize();el('quality').setAttribute('aria-pressed',String(lite));el('quality').lastElementChild.textContent=lite?'轻量 · 开':'轻量'};
el('mode').onclick=()=>{setTree(scatter>.20?0:1);closePhoto(false);notice.textContent=scatter?'点照片放大 · 拖动旋转':'拖动旋转 · 张掌或点「展开」看星海'};
function expandedSize(w,h,viewportW,viewportH){
 const base=Math.min(1,viewportW*.84/w,viewportH*.68/h);
 const zoom=Math.min(base*1.5,Math.max(1,Math.min(viewportW*.94,viewportW-24))/w,Math.max(1,Math.min(viewportH*.86-42,viewportH-(viewportH<=530?102:126)))/h);
 return [Math.max(1,Math.round(w*zoom)),Math.max(1,Math.round(h*zoom))];
}
function fitExpandedPhoto(){const img=el('big');if(img.hidden||!img.naturalWidth||!img.naturalHeight)return;
 const [w,h]=expandedSize(img.naturalWidth,img.naturalHeight,innerWidth,innerHeight);
 img.style.width=w+'px';img.style.height=h+'px';
}
el('big').addEventListener('load',fitExpandedPhoto);
addEventListener('resize',fitExpandedPhoto);
let photoCloseTimer=null,gesturePhotoOpen=false;
function cancelGesturePhotoClose(){
 if(photoCloseTimer!==null){clearTimeout(photoCloseTimer);photoCloseTimer=null;}
 gesturePhotoOpen=false;
}
function scheduleGesturePhotoClose(){
 if(!gesturePhotoOpen||spot.hidden)return;
 photoCloseTimer=setTimeout(()=>{
  photoCloseTimer=null;
  if(gesturePhotoOpen&&!spot.hidden){
   closePhoto();
   notice.textContent='照片已收起，捏合看下一张';
  }
 },2000);
 notice.textContent='松开 2 秒后收起，再捏合可换下一张';
}
function openPhoto(i,byGesture=false){cancelGesturePhotoClose();gesturePhotoOpen=byGesture;const n=photoItems.length||stills.length;photoIndex=((i%n)+n)%n;const x=photoItems[photoIndex];el('photoPosition').textContent=(photoIndex+1)+' / '+n;el('nextPhoto').hidden=false;el('big').hidden=false;el('sample').hidden=true;el('big').alt=x?'你选择的回忆照片':'冬夜插画示例';el('big').src=x?.url??still(photoIndex).toDataURL('image/jpeg',.92);spot.hidden=false;fitExpandedPhoto();if(!reduced)el('big').animate([{opacity:.1,transform:'scale(.68) rotate(-4deg)'},{opacity:1,transform:'scale(1)'}],{duration:430,easing:'cubic-bezier(.15,.85,.25,1)'});el('close').focus()}
const wishes=['愿你在忙碌里，也有时间看一场雪。','愿今年的努力，都在明年开花。','愿你想见的人，刚好也想见你。','愿你出门有风景，回家有暖灯。'];
function openWish(){cancelGesturePhotoClose();el('big').hidden=true;el('nextPhoto').hidden=true;el('photoPosition').textContent='';const msg=el('sample');msg.hidden=false;msg.classList.add('wish');msg.textContent=wishes[wishIndex++%wishes.length];spot.hidden=false;el('close').focus()}
function closePhoto(restore=true){cancelGesturePhotoClose();if(!spot.hidden){spot.hidden=true;if(restore)el('focus').focus()}}
el('close').onclick=()=>closePhoto();spot.onclick=e=>{if(e.target===spot)closePhoto()};el('focus').onclick=el('nextPhoto').onclick=()=>openPhoto(photoIndex+1);
document.addEventListener('keydown',e=>{if(e.key==='Escape')closePhoto()});
el('photos').onchange=e=>{const files=[...e.target.files].filter(f=>f.type.startsWith('image/')).slice(0,10);if(!files.length)return;for(const p of photoItems)URL.revokeObjectURL(p.url);photoItems=files.map(f=>{const url=URL.createObjectURL(f),img=new Image();const item={url,img};img.onload=()=>{const small=surface(168,126),ratio=Math.max(168/img.naturalWidth,126/img.naturalHeight),w=img.naturalWidth*ratio,h=img.naturalHeight*ratio;small.drawImage(img,(168-w)/2,(126-h)/2,w,h);item.thumb=small.canvas};img.src=url;return item});photoIndex=-1;closePhoto(false);setTree(1);notice.textContent='已添加 '+photoItems.length+' 张照片，仅保留在本页';e.target.value=''};
cv.onpointerdown=e=>{drag={x:e.clientX,start:e.clientX};cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{if(!drag)return;wanted+=(e.clientX-drag.x)*.010;drag.x=e.clientX};
cv.onpointerup=e=>{if(!drag)return;if(Math.abs(e.clientX-drag.start)<7){let box=hit.slice().reverse().find(p=>Math.abs(e.clientX-p.x)<p.w/2&&Math.abs(e.clientY-p.y)<p.h/2);if(box)openPhoto(box.i)}drag=null};cv.onpointercancel=()=>{drag=null};
const runtime='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304';
const model='https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
let stream=null,tracker=null,worker=null,busy=false,epoch=0,starting=false,detectAt=0,lastVideo=-1,candidate='',count=0,accepted='',lastX=null,lastSignal='',pinchHeld=false,releaseFrames=0;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function classify(p){const palm=Math.max(.015,dist(p[0],p[9]));const up=[[8,6],[12,10],[16,14],[20,18]].map(([a,b])=>dist(p[a],p[0])>dist(p[b],p[0])*1.17);
 const fingers=up.filter(Boolean).length,pinch=dist(p[4],p[8])/palm;
 if(pinch<.28&&(up.slice(1).some(Boolean)||dist(p[8],p[0])>palm*1.25))return 'pinch';
 if(fingers===4&&pinch>.36)return 'open';
 if(up[0]&&up[1]&&!up[2]&&!up[3]&&pinch>.36&&dist(p[8],p[12])/palm>.25)return 'peace';
 if(fingers===0)return 'fist';
 return 'neutral';
}
function handleHand(p){
 if(!stream)return;
 if(!p){releaseFrames=0;lastX=null;candidate='';accepted='';count=0;if(lastSignal!=='none'){notice.textContent='把一只手放进摄像头画面';lastSignal='none'}return;}
 const x=1-p[9].x;if(lastX!==null&&spot.hidden)wanted+=Math.max(-.045,Math.min(.045,x-lastX))*6;lastX=x;
 const ratio=dist(p[4],p[8])/Math.max(.015,dist(p[0],p[9]));
 if(pinchHeld){releaseFrames=ratio>.44?releaseFrames+1:0;if(releaseFrames>=2){pinchHeld=false;releaseFrames=0;if(accepted==='pinch')accepted='';scheduleGesturePhotoClose();}}
 const g=classify(p);if(candidate===g)count++;else{candidate=g;count=1}
 if(count<3||accepted===g)return;
 if(g==='pinch'&&pinchHeld)return;
 accepted=g;lastSignal=g;
 if(g==='fist'){closePhoto(false);setTree(0);notice.textContent='识别到握拳：聚合'}
 if(g==='open'){setTree(1);if(spot.hidden){notice.textContent='识别到张掌：散开'}else if(photoCloseTimer===null)notice.textContent='已松开，再捏合查看下一张'}
 if(g==='pinch'){setTree(1);pinchHeld=true;releaseFrames=0;openPhoto(photoIndex+1,true);notice.textContent='松开后 2 秒自动收起'}
 if(g==='peace'){openWish();notice.textContent='识别到 V 手势：拆开一条祝福'}
 if(g==='neutral'&&photoCloseTimer===null)notice.textContent='手势已开启：移动手掌可旋转';
}
function detect(now){
 if(!stream||(!worker&&!tracker)||busy||document.hidden||video.readyState<2||now-detectAt<(worker?72:155)||video.currentTime===lastVideo)return;
 detectAt=now;lastVideo=video.currentTime;
 if(worker){busy=true;const current=worker,id=epoch;createImageBitmap(video).then(bitmap=>{if(current!==worker||id!==epoch){bitmap.close();return;}try{current.postMessage({bitmap,now},[bitmap]);}catch(e){bitmap.close();busy=false}},()=>{busy=false});return;}
 try{handleHand(tracker.detectForVideo(video,now).landmarks[0]);}catch(err){console.error(err);stopCamera();notice.textContent='识别停止，请重新开启或使用鼠标控制'}
}
async function makeWorker(){
 const program='const runtime='+JSON.stringify(runtime)+',model='+JSON.stringify(model)+';'+
 'let engine;onmessage=async({data})=>{try{if(data.init){const {HandLandmarker,FilesetResolver}=await import(runtime+"/vision_bundle.mjs");const files=await FilesetResolver.forVisionTasks(runtime+"/wasm");engine=await HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:model,delegate:"CPU"},runningMode:"VIDEO",numHands:1,minHandDetectionConfidence:.55,minTrackingConfidence:.55});postMessage({ready:true});}else{const lm=engine.detectForVideo(data.bitmap,data.now).landmarks[0];postMessage({frame:true,lm});}}catch(e){postMessage({error:String(e)});}finally{data.bitmap?.close();}}';
 const url=URL.createObjectURL(new Blob([program],{type:'text/javascript'}));let w;
 try{w=new Worker(url);await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('识别启动超时')),18000);w.onerror=e=>{clearTimeout(timer);reject(new Error(e.message))};w.onmessage=e=>{clearTimeout(timer);e.data.ready?resolve():reject(new Error(e.data.error))};w.postMessage({init:true})});
  w.onerror=()=>{if(worker===w){stopCamera();notice.textContent='后台识别停止，请重开摄像头或使用鼠标'}};
  w.onmessage=e=>{if(worker!==w)return;busy=false;if(e.data.error){stopCamera();notice.textContent='手势识别停止，请重开摄像头'}else if(e.data.frame)handleHand(e.data.lm)};
  return w;
 }catch(err){w?.terminate();throw err}finally{URL.revokeObjectURL(url)}
}
async function makeFallback(){const {HandLandmarker,FilesetResolver}=await import(runtime+'/vision_bundle.mjs');const files=await FilesetResolver.forVisionTasks(runtime+'/wasm');return await HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:model,delegate:'CPU'},runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.55,minTrackingConfidence:.55})}
function stopCamera(){cancelGesturePhotoClose();epoch++;stream?.getTracks().forEach(t=>t.stop());stream=null;worker?.terminate();worker=null;tracker?.close();tracker=null;busy=false;video.srcObject=null;video.hidden=true;lastVideo=-1;lastX=null;candidate=accepted=lastSignal='';count=0;pinchHeld=false;releaseFrames=0;cam.lastElementChild.textContent='开手势';cam.setAttribute('aria-label','开启摄像头手势');notice.textContent='摄像头已关闭'}
cam.onclick=async()=>{if(stream&&!starting){stopCamera();return}if(starting)return;if(!globalThis.isSecureContext||!navigator.mediaDevices?.getUserMedia){notice.textContent='需要在 Chrome/Edge 的 HTTPS 或 localhost 页面开启摄像头';return}
 starting=true;cam.disabled=true;const id=++epoch;notice.textContent='正在启动手势…';
 try{const incoming=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:480},height:{ideal:360}},audio:false});if(id!==epoch){incoming.getTracks().forEach(t=>t.stop());return;}stream=incoming;video.srcObject=incoming;video.hidden=false;await video.play();
  try{const w=await makeWorker();if(id!==epoch){w.terminate();return;}worker=w;}catch(err){if(id!==epoch)return;console.info('开启兼容识别',err);const t=await makeFallback();if(id!==epoch){t.close();return;}tracker=t;}
  cam.lastElementChild.textContent='关手势';cam.setAttribute('aria-label','关闭摄像头手势');notice.textContent=worker?'请把手放进画面':'手势已开启（兼容模式）';
 }catch(err){console.warn(err);if(id===epoch){stopCamera();notice.textContent=err.name==='NotAllowedError'?'摄像头权限未开启，可在浏览器地址栏允许后重试':err.name==='NotFoundError'?'未检测到摄像头，可使用鼠标和按钮':'摄像头或识别模型加载失败。请检查网络或改用鼠标';}}
 finally{cam.disabled=false;starting=false}
};
addEventListener('pagehide',stopCamera);
let animationId=0;
const intro=el('envelopeIntro'), treeApp=el('treeApp'), envelope=el('christmasEnvelope'), letter=el('christmasLetter'), seal=el('openSeal'), enter=el('enterTree'), cover=el('openCard'), inner=el('innerCard'), reveal=el('treeReveal'), music=el('winterMusic');
let musicOn=true,transitioning=false;music.volume=.30;
try{musicOn=localStorage.getItem('winter-letter-music')!=='off'}catch{}
function syncMusic(){for(const button of [el('introMusic'),el('treeMusic')]){button.setAttribute('aria-pressed',String(musicOn));button.setAttribute('aria-label',musicOn?'关闭背景音乐':'开启背景音乐');button.textContent=musicOn?'音乐：开':'音乐：关'}}
function playMusic(){if(musicOn&&music.paused){const p=music.play();if(p?.catch)p.catch(()=>{});}}
function toggleMusic(){musicOn=!musicOn;try{localStorage.setItem('winter-letter-music',musicOn?'on':'off')}catch{}if(musicOn)playMusic();else music.pause();syncMusic()}
el('introMusic').onclick=el('treeMusic').onclick=toggleMusic;syncMusic();
function openLetter(){
 playMusic();
 if(envelope.dataset.open==='true')return;
 envelope.dataset.open='true';seal.setAttribute('aria-expanded','true');
 letter.inert=false;letter.setAttribute('aria-hidden','false');
 el('introHint').textContent='贺卡已取出，点一下翻开';
 cover.focus({preventScroll:true});
}
function turnCard(){
 if(envelope.dataset.open!=='true'||envelope.dataset.reading==='true')return;
 envelope.dataset.reading='true';cover.inert=true;cover.setAttribute('aria-hidden','true');
 inner.inert=false;inner.setAttribute('aria-hidden','false');el('introHint').textContent='读完这封信，再点亮圣诞树';
 enter.focus({preventScroll:true});
}
let traceId=0,fadeId=0;
function clearReveal(){
 cancelAnimationFrame(traceId);clearTimeout(fadeId);reveal.hidden=true;reveal.classList.remove('leaving');
}
function showTree(fade=false){
 if(intro.hidden)return;
 if(fade){reveal.classList.add('leaving');fadeId=setTimeout(clearReveal,750)}else clearReveal();
 transitioning=false;intro.hidden=true;intro.inert=false;treeApp.inert=false;treeApp.removeAttribute('aria-hidden');
 last=0;resize();animationId=requestAnimationFrame(frame);warmStills();if(!galaxy)setTimeout(warmGalaxy,220);el('cam').focus({preventScroll:true});
}
function revealTree(){
 if(transitioning||intro.hidden)return;
 playMusic();
 if(reduced){showTree();return}
 transitioning=true;reveal.hidden=false;intro.inert=true;el('skipLight').focus({preventScroll:true});
 resize();
 warmGalaxy();
 const c=el('sparkTrail'),b=c.getContext('2d');
 c.width=cv.width;c.height=cv.height;b.scale(c.width/W,c.height/H);
 const random=seed(791),path=[],specks=Array.from({length:320},()=>[random()*W,random()*H,random()**2*1.5+.25]);
 for(let i=0;i<=540;i++){
  const t=i/540,r=(1-t)*S*1.09,a=t*TAU*2.79-1.25;
  const x=CX+r*Math.cos(a),y=CY+S*(1.26-t*2.58)+r*.32*Math.sin(a);
  path.push({x,y,dx:random()*2-1,dy:random()*2-1,size:.4+random()*1.96});
 }
 const start=performance.now();
 function trace(now){
  if(!transitioning)return;
  const time=(now-start)*.001,portion=Math.min(1,Math.max(0,(time-.44)/2.36));
  const end=Math.floor((1-(1-portion)**1.15)*540);
  b.clearRect(0,0,W,H);
  b.fillStyle='#e5eaff';b.globalAlpha=.36*Math.min(time,1);
  for(const [x,y,r] of specks)b.fillRect(x,y+time*r*3,r,r);
  b.fillStyle='#ffe28c';b.lineWidth=1.25;b.strokeStyle='#ffe998';b.beginPath();
  for(let i=0;i<=end;i++){
   const p=path[i],age=(end-i)/540;
   b.lineTo(p.x,p.y);
   b.globalAlpha=Math.max(.08,1-age*1.55);
   const d=S*(.022+.31*age);b.fillRect(p.x+d*p.dx,p.y+d*p.dy,p.size,p.size);
  }
  b.globalAlpha=.84;b.stroke();const tip=path[end],r=(time<.44?time/.44:1)*Math.max(24,S*.18)*(1+Math.max(0,time-2.8)*3);
  const px=tip.x,py=tip.y-Math.max(0,.44-time)**2*S*2.86;
  b.globalAlpha=1;b.drawImage(halo,px-r,py-r,2*r,2*r);b.drawImage(glint.canvas,px-r*.69,py-r*.69,r*1.38,r*1.38);
  if(time>3.08){showTree(true);return}traceId=requestAnimationFrame(trace);
 }
 traceId=requestAnimationFrame(trace);
}
el('skipLight').onclick=()=>showTree();
function skipTree(){playMusic();showTree()}
function returnToEnvelope(){
 if(!intro.hidden)return;
 clearReveal();setTree(0);blend=0;
 if(stream||starting)stopCamera();
 closePhoto(false);notice.textContent='拖动旋转 · 张掌或点「展开」看星海';cancelAnimationFrame(animationId);intro.hidden=false;treeApp.inert=true;treeApp.setAttribute('aria-hidden','true');
 envelope.dataset.open='false';envelope.dataset.reading='false';seal.setAttribute('aria-expanded','false');letter.inert=true;letter.setAttribute('aria-hidden','true');
 inner.inert=true;inner.setAttribute('aria-hidden','true');cover.inert=false;cover.removeAttribute('aria-hidden');
 el('introHint').textContent='点封印，拆信';seal.focus({preventScroll:true});
}
seal.onclick=openLetter;cover.onclick=turnCard;enter.onclick=revealTree;el('skipIntro').onclick=skipTree;el('replayIntro').onclick=returnToEnvelope;
addEventListener('pagehide',()=>music.pause());
