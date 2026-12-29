'use strict';
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const choose=(items,v)=>items.forEach(b=>b.setAttribute('aria-pressed',String(b===v)));
const zh=()=>document.documentElement.lang==='zh-CN';
const tr=(e,c)=>zh()?c:e;
// Set the two public URLs here when they are available.
const publication={arxiv:'', code:''};
const releaseNote=$('#release-note');
const pending=all('[data-resource]');
function hideNote(){
 releaseNote.hidden=true;
 pending.forEach(b=>b.setAttribute('aria-expanded','false'));
}
function resourceText(key){
 return key==='arxiv'
  ?tr('arXiv preprint coming soon.','预印本发布后将在这里提供 arXiv 链接。')
  :tr('Inference code coming soon on GitHub.','推理代码将在 GitHub 上发布。');
}
function labelResources(){
 pending.forEach(b=>{b.title=resourceText(b.dataset.resource)});
 $('.memory-map').setAttribute('aria-label',tr('Illustration of scene and identity memory','场景记忆与身份记忆示意图'));
 $('.art img').alt=tr('An orange car before and after it passes behind a bus on the same street.','同一条街上，橙色小车被大巴遮挡前后的示意图。');
 all('[data-paper]').forEach(b=>{
  const title=tr('View comparison in Fig. ','查看论文对比图 ')+b.dataset.paper;
  b.title=title;
  b.setAttribute('aria-label',b.innerText.trim()+' · '+title);
 });
}
pending.forEach(b=>{
 const url=publication[b.dataset.resource];
 if(url){
  const link=document.createElement('a');
  link.href=url;link.id=b.id;link.className='btn';link.innerHTML=b.innerHTML;
  link.target='_blank';link.rel='noopener';b.replaceWith(link);
  return;
 }
 b.onclick=()=>{
  const open=b.getAttribute('aria-expanded')==='true';
  hideNote();
  if(open)return;
  b.setAttribute('aria-expanded','true');
  releaseNote.textContent=resourceText(b.dataset.resource);
  releaseNote.hidden=false;
  const pos=b.offsetLeft+(b.offsetWidth-releaseNote.offsetWidth)/2;
  releaseNote.style.left=Math.max(0,Math.min(pos,b.offsetParent.clientWidth-releaseNote.offsetWidth))+'px';
 };
 b.onblur=hideNote;
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')hideNote()});
document.addEventListener('click',e=>{if(!e.target.closest('[data-resource]'))hideNote()});
window.addEventListener('resize',hideNote);
labelResources();
const affiliations=$('#aff-toggle');
affiliations.onclick=()=>affiliations.setAttribute('aria-expanded',String(affiliations.getAttribute('aria-expanded')!=='true'));
function tabs(selector,key,panels,idx){
 const bs=all(selector);
 bs.forEach(b=>{b.onclick=()=>{choose(bs,b);all(panels).forEach(el=>el.hidden=el.dataset[idx]!==b.dataset[key])}});
}
tabs('#figNav button','fig','.method','index');
tabs('#bench button','result','[data-table]','table');
const v=$('#film'), player=$('#player'),frame=$('#frame'),timeline=$('#seek'),picks=all('.pick'),cams=all('.cams button'),toggle=$('#toggle');
let active=0,cam=-1,rate=1,aim=null,id=0;
const capture=JSON.parse($('#capture-us').textContent);
const times=()=>capture[picks[active].dataset.id];
function fmt(n){return (Math.floor((times()[n]+5000)/10000)/100).toFixed(2).padStart(5,'0')}
function frameAt(t){
 const a=times(),us=Math.round(t*1e6);
 let lo=0,hi=a.length;
 while(lo+1<hi){
  const m=(lo+hi)>>1;
  if(a[m]<=us)lo=m;else hi=m;
 }
 return lo;
}
function seekTo(n){
 // Land inside the requested frame, including the final timestamp.
 v.currentTime=(times()[n]+(n===200?0:1000))/1e6;
}
function draw(n){
 n=Math.max(0,Math.min(200,n));
 timeline.value=n;
 timeline.setAttribute('aria-valuetext',fmt(n)+' s');
 $('#idx').textContent=String(n).padStart(3,'0')+' / 200';
 $('#stamp').textContent='00:'+fmt(n);
 all('.points button').forEach(b=>b.classList.toggle('reached',n===+b.dataset.frame));
}
function tick(){
 if(aim===null)draw(frameAt(v.currentTime));
 if(!v.paused&&!v.ended)id=requestAnimationFrame(tick);
}
function sync(){
 cancelAnimationFrame(id);
 const on=!v.paused&&!v.ended;
 player.classList.toggle('playing',on);
 toggle.querySelector('use').setAttribute('href',on?'#pause':'#play');
 const txt=on?tr('Pause','暂停'):tr('Play','播放');
 toggle.setAttribute('aria-label',txt);
 frame.setAttribute('aria-label',txt+' · '+picks[active].innerText.replace(/\n/g,' ')+' · '+cams[cam+1].innerText);
 if(on)tick();
}
function setCamera(i){
 cam=i;
 player.classList.toggle('single',cam>=0);
 frame.style.setProperty('--left',cam<0?'0%':-100*(cam%3)+'%');
 frame.style.setProperty('--top',cam<0?'0%':-100*((cam>2?520:0)+40)/480+'%');
 choose(cams,cams[cam+1]);sync();
}
cams.forEach((b,i)=>b.onclick=()=>setCamera(i-1));
function jump(n){
 v.pause();player.classList.add('inspecting');
 aim=Math.max(0,Math.min(200,Math.round(n)));draw(aim);
 if(v.readyState>=1)seekTo(aim);
}
v.onloadedmetadata=()=>{v.playbackRate=rate;if(aim!==null)seekTo(aim)};
v.onseeked=()=>{
 if(v.seeking)return;
 const n=frameAt(v.currentTime);
 if(aim!==null&&Math.abs(v.currentTime-times()[aim]/1e6)<.003)draw(aim);
 else draw(n);
 aim=null;
};
v.onplay=()=>{player.classList.remove('inspecting');sync()};
v.onpause=sync;v.onended=()=>{player.classList.remove('inspecting');draw(200);sync()};
async function play(){
 if(v.paused||v.ended){
  if(v.ended||v.currentTime>=times()[200]/1e6)v.currentTime=0;
  try{await v.play()}catch(e){if(e.name!=='AbortError')sync()}
 }else v.pause();
}
frame.onclick=play;toggle.onclick=play;
frame.onkeydown=e=>{
 if(['Enter',' '].includes(e.key)){e.preventDefault();play()}
 else if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();jump(+timeline.value+(e.key==='ArrowLeft'?-1:1))}
};
timeline.oninput=()=>jump(+timeline.value);
all('.points button').forEach(b=>b.onclick=()=>jump(+b.dataset.frame));
$('#speed').onclick=()=>{const speeds=[1,1.5,2,.25,.5,.75];rate=speeds[(speeds.indexOf(rate)+1)%speeds.length];v.playbackRate=rate;$('#speed').textContent=rate+'×'};
$('#full').onclick=async()=>{
 if(document.fullscreenElement){await document.exitFullscreen();return}
 if(player.classList.contains('wide')){player.classList.remove('wide');return}
 try{await player.requestFullscreen()}catch(e){player.classList.add('wide')}
};
document.addEventListener('keydown',e=>{if(e.key==='Escape')player.classList.remove('wide')});
function scene(i){
 if(active===i)return;
 const keepPlaying=!v.paused;
 v.pause();active=i;aim=null;
 $('.duration').textContent='00:'+fmt(200);
 const sceneId=picks[i].dataset.id;
 choose(picks,picks[i]);
 player.classList.remove('inspecting');
 v.poster='media/'+sceneId+'-start.png';v.src='media/'+sceneId+'-six-views.mp4';v.load();
 v.playbackRate=rate;
 all('.cue').forEach(c=>{c.hidden=c.dataset.clip!==sceneId});
 draw(0);sync();
 if(keepPlaying)play();
}
picks.forEach((b,i)=>b.onclick=()=>scene(i));
$('#prev').onclick=()=>scene((active+2)%3);
$('#nextScene').onclick=()=>scene((active+1)%3);
$('#language').onclick=()=>{document.documentElement.lang=zh()?'en':'zh-CN';labelResources();sync();$('#status').textContent=''};
const dialog=$('#view'),holder=$('#scroller'),viewer=$('#viewer');
all('.fid').forEach(b=>b.onclick=()=>b.closest('figure').querySelector('.picture').click());
let size=1,base=1,drag;
function adjust(to,center=true){
 const px=(holder.scrollLeft+holder.clientWidth/2)/Math.max(viewer.width,1);
 const py=(holder.scrollTop+holder.clientHeight/2)/Math.max(viewer.height,1);
 size=Math.max(.25,Math.min(to,Math.max(4,viewer.naturalWidth/base)));
 viewer.style.width=Math.round(size*base)+'px';
 holder.scrollLeft=(center?px:.5)*viewer.width-holder.clientWidth/2;
 holder.scrollTop=(center?py:.5)*viewer.height-holder.clientHeight/2;
}
function fit(){base=Math.max(1,Math.min(holder.clientWidth-24,(holder.clientHeight-24)*viewer.naturalWidth/viewer.naturalHeight,viewer.naturalWidth));adjust(1,false)}
const paired={6:3,3:6,5:4,4:5};
function showFigure(index,fromHero=false){
 const fig=$('figure[data-index="'+index+'"]'), img=fig.querySelector('img');
 const text=s=>fig.querySelector(s+' [lang="'+document.documentElement.lang+'"]').textContent;
 const title=tr('Fig. ','图 ')+index+' · '+text('h3');
 $('#figtitle').textContent=title;
 dialog.setAttribute('aria-label',title);
 viewer.alt=title;viewer.style.width='1px';
 $('#figure-detail').hidden=!fromHero;
 dialog.classList.toggle('from-hero',fromHero);
 dialog.classList.toggle('portrait-figure',index==3);
 if(fromHero){
  $('#figure-description').textContent=text('p');
  const other=paired[index];
  $('#related').textContent=(other>4?tr('View comparison','查看实验对比'):tr('How it works','查看记忆机制'))+tr(' · Fig. ',' · 图 ')+other;
  $('#related').onclick=()=>showFigure(other,true);
 }
 if(!dialog.open)dialog.showModal();
 viewer.onload=fit;viewer.src=img.src;
 if(viewer.complete&&viewer.naturalWidth)fit();
}
all('.picture').forEach(b=>b.onclick=()=>showFigure(b.closest('figure').dataset.index));
all('[data-paper]').forEach(b=>b.onclick=()=>showFigure(b.dataset.paper,true));
$('#more').onclick=()=>adjust(size*1.5);$('#less').onclick=()=>adjust(size/1.5);
$('#ori').onclick=()=>adjust(viewer.naturalWidth/base);
$('#fit').onclick=fit;$('#exitview').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog&&(e.clientX<dialog.offsetLeft||e.clientX>dialog.offsetLeft+dialog.offsetWidth||e.clientY<dialog.offsetTop||e.clientY>dialog.offsetTop+dialog.offsetHeight))dialog.close()};
viewer.onpointerdown=e=>{if(e.pointerType==='touch')return;drag=[e.clientX+holder.scrollLeft,e.clientY+holder.scrollTop];viewer.setPointerCapture(e.pointerId)};
viewer.onpointermove=e=>{if(drag){holder.scrollLeft=drag[0]-e.clientX;holder.scrollTop=drag[1]-e.clientY}};
viewer.onpointerup=viewer.onlostpointercapture=()=>{drag=null};
window.addEventListener('resize',()=>{if(dialog.open&&viewer.naturalWidth)fit()});
async function copyText(element){
 const text=element.textContent;
 let ok=false;
 try{await navigator.clipboard.writeText(text);ok=true}
 catch(e){const sel=getSelection(),r=document.createRange();r.selectNodeContents(element);sel.removeAllRanges();sel.addRange(r);try{ok=document.execCommand('copy')}catch(_){}if(ok)sel.removeAllRanges()}
 return ok;
}
$('#copy').onclick=async()=>{
 const ok=await copyText($('#bib'));
 $('#status').textContent=ok?tr('BibTeX copied','已复制 BibTeX'):tr('Press Ctrl+C to copy the selection','按 Ctrl+C 复制选中的引用');
 setTimeout(()=>{$('#status').textContent=''},3500);
};
draw(0);sync();
