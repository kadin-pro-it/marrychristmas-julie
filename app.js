(() => {
'use strict';
const $=id=>document.getElementById(id);
const el={start:$('start'),game:$('game'),end:$('end'),sceneArt:$('sceneArt'),artBg:$('artBg'),artPanel:$('artPanel'),magic:$('magic'),location:$('location'),toast:$('toast'),line:$('line'),speaker:$('speaker'),avatar:$('avatar'),cue:$('sceneCue'),chapter:$('chapter'),counter:$('counter'),progress:$('progressBar'),choices:$('choices'),wardrobe:$('wardrobe'),tarot:$('tarot'),next:$('next'),back:$('back'),sound:$('sound'),auto:$('auto'),music:$('music'),hint:$('hint')};
const visible=(node,on)=>node.classList.toggle('hidden',!on);
const KEY='midnight2027-story-v2';
const blank=()=>({edition:4,index:0,dress:0,answers:{},tarot:[],reaction:null,history:[]});
let state=blank(),playing=false,auto=false,muted=false,typing=0,autoTimer=0,toastTimer=0,fullText='',currentArt='',inGame=false;
function getSaved(){try{const raw=localStorage.getItem(KEY);const v=raw&&JSON.parse(raw);if(!v||!Number.isInteger(v.index)||v.index<0||!Array.isArray(v.history))return null;if(v.edition!==4){const newIndex=i=>i>=16?i+1:i;v.index=newIndex(v.index);v.history=v.history.map(h=>({...h,index:newIndex(h.index),edition:4}));v.edition=4;}return v.index<STORY.length?v:null;}catch{return null}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));localStorage.setItem(KEY+'-muted',String(muted));}catch{}}
function copy(){return{edition:4,index:state.index,dress:state.dress,answers:{...state.answers},tarot:[...state.tarot],reaction:state.reaction?{...state.reaction}:null}}
function restore(s){const hist=state.history;state={...s,history:hist,edition:4};}
function toScene(i){state.history.push(copy());state.index=Math.max(0,Math.min(STORY.length-1,i));state.reaction=null;render(true);}
function loadStart(resume=false){const s=resume?getSaved():null;state=s||blank();inGame=true;visible(el.start,false);visible(el.end,false);visible(el.game,true);render(true);if(!muted)musicPlay();window.scrollTo({top:0,behavior:'instant'});}
function goHome(){stopTimers();save();inGame=false;visible(el.game,false);visible(el.end,false);visible(el.start,true);visible($('resume'),!!getSaved());window.scrollTo(0,0);}
function finish(){save();stopTimers();inGame=false;visible(el.game,false);visible(el.end,true);visible(el.start,false);window.scrollTo(0,0);}
const asset=key=>'assets/'+key+'.webp';
function resolveArt(key){const dress=DRESSES[state.dress]||DRESSES[0];return key==='dressSelected'?dress.art:key==='dressBall'?dress.ball:key==='dressKiss'?dress.kiss:key;}
function showArt(key,portrait=false,actor='',s=current(),reaction=false){
const k=actor==='malek'?(s.ch===4?'malek-ball':'malek-solo'):resolveArt(key);
const close=/^(yulia|nastya|pers|lucifer)-[1-6]$/.test(k);
const male=actor==='malek', casual=male&&k==='malek-solo', lock=!!s.lockscreen&&!reaction;
el.artPanel.classList.toggle('portrait-art',casual||k==='portrait-original'||k==='malek-selfie'||(portrait&&k!=='home-6'&&!close));
el.artPanel.classList.toggle('solo-male',casual);
el.artPanel.classList.toggle('speaker-close',close);
el.artPanel.classList.toggle('kiss-scene',/^kiss-[1-3]$/.test(k));
el.artPanel.classList.toggle('lockscreen-active',lock);
el.artPanel.classList.toggle('mirror-year',!!s.mirrorYear&&k==='memory-1'&&!reaction);
visible($('phoneScreen'),lock);
$('dialogPanel').classList.toggle('notification-mode',lock);
const backdrop=casual?'home-3':close?(s.ch===7?'future-5':s.ch===5||s.ch===6?'memory-5':s.ch>=9?'end-4':'home-1'):k;
el.artBg.style.backgroundImage='url("'+asset(backdrop)+'")';
el.sceneArt.classList.remove('motion','m0','m1','m2','m3','m4','m5');
el.sceneArt.style.animation='none';
if(k!==currentArt){currentArt=k;el.sceneArt.src=asset(k);}
el.sceneArt.alt=male?(casual?'Малек один':'Малек с бокалом шампанского на балу'):/^kiss-/.test(k)?'Малек целует руку Юлии в бальном зале':s.location;
void el.sceneArt.offsetWidth;
el.sceneArt.style.animation='';
el.sceneArt.classList.add('motion','m'+((state.index+(reaction?1:0))%6));
}
function stopTimers(){clearInterval(typing);typing=0;clearTimeout(autoTimer);autoTimer=0;}
function showToast(str){if(!str)return;clearTimeout(toastTimer);el.toast.textContent=str;visible(el.toast,true);toastTimer=setTimeout(()=>visible(el.toast,false),3400)}
function showMagic(){el.magic.classList.remove('active');void el.magic.offsetWidth;el.magic.classList.add('active')}
function typeText(str,animate){clearInterval(typing);typing=0;fullText=str;el.line.textContent='';if(!animate||matchMedia('(prefers-reduced-motion: reduce)').matches){el.line.textContent=str;arrangeActions();return;}
let n=0;typing=setInterval(()=>{n=Math.min(str.length,n+2);el.line.textContent=str.slice(0,n);if(n>=str.length){clearInterval(typing);typing=0;arrangeActions()}},19);
}
function completeText(){if(!typing)return false;clearInterval(typing);typing=0;el.line.textContent=fullText;arrangeActions();return true}
function current(){return STORY[state.index]}
function actorRow(actor,emotion,cue){el.speaker.textContent=ACTORS[actor]||'Повествование';el.cue.textContent=cue||((actor==='message'||actor==='oracle')?'Из-за грани времени':'');const avatar=['yulia','nastya','lucifer','pers'].includes(actor)&&emotion;visible(el.avatar,!!avatar);if(avatar)el.avatar.src=asset(actor+'-'+emotion);}
function render(animate){stopTimers();clearTimeout(toastTimer);visible(el.toast,false);const s=current();const react=state.reaction;
el.chapter.textContent=CHAPTERS[s.ch];el.counter.textContent=(state.index+1)+' / '+STORY.length;el.progress.style.width=((state.index+1)/STORY.length*100)+'%';
el.location.textContent=s.location;
const actor=react?.actor||s.actor;
const art=react?.art||(react?.actor==='nastya'?'nastya-'+(state.answers[s.choiceKey]===0?2:5):s.art);
showArt(art,s.portrait,actor,s,!!react);
actorRow(s.lockscreen&&!react?'narrator':actor,react?(actor==='nastya'?5:0):s.emotion,s.cue);
visible(el.choices,false);visible(el.wardrobe,false);visible(el.tarot,false);
el.next.disabled=false;el.next.textContent='Продолжить ✧';visible(el.next,true);
if(s.effect&&!react)showMagic();
if(react?.toast)showToast(react.toast);
el.back.disabled=!state.history.length;save();typeText(s.lockscreen&&!react?'Телефон засветился. На заблокированном экране появилось сообщение.':react?.reply||s.text,animate);
const next=STORY[state.index+1];if(next){const img=new Image();img.src=asset(resolveArt(next.art));}
}
function arrangeActions(){const s=current();const react=state.reaction;
visible(el.choices,false);visible(el.wardrobe,false);visible(el.tarot,false);visible(el.next,true);
if(!react&&s.choices){visible(el.next,false);el.choices.replaceChildren();s.choices.forEach((c,i)=>{const b=document.createElement('button');b.className='choice';b.textContent=c.label;b.onclick=()=>choose(c,i);el.choices.append(b)});visible(el.choices,true);}
else if(!react&&s.wardrobe){visible(el.next,false);el.wardrobe.replaceChildren();DRESSES.forEach((d,i)=>{const b=document.createElement('button');b.className='dress-button';b.innerHTML='<img alt="" src="'+asset(d.art)+'"><span>'+d.name+'</span>';b.onclick=()=>selectDress(i);el.wardrobe.append(b)});visible(el.wardrobe,true);}
else if(!react&&s.tarot){renderTarot();visible(el.next,state.tarot.length===3);el.next.textContent='Прочитать расклад ✧';}
else {if(s.final)el.next.textContent='Открыть новую главу ✧';else el.next.textContent='Продолжить ✧';scheduleAuto();}
}
function choose(c,i){if(typing||state.reaction)return;state.history.push(copy());state.answers[current().choiceKey]=i;state.reaction={reply:c.reply,actor:c.actor,art:c.art,toast:c.toast};render(true);}
function selectDress(i){state.history.push(copy());state.dress=i;state.reaction={reply:'Выбран наряд: «'+DRESSES[i].name+'». Вся ночь ещё впереди.',actor:'narrator',art:DRESSES[i].art,toast:'✦ Наряд выбран'};render(true)}
function renderTarot(){el.tarot.replaceChildren();TAROT.forEach((c,i)=>{const b=document.createElement('button');const open=state.tarot.includes(i);b.className='tarot-card'+(open?' revealed':'');b.disabled=open;b.setAttribute('aria-label',open?c.name:'Перевернуть карту '+(i+1));b.innerHTML='<span class="tarot-inner"><span class="tarot-side tarot-back">☾</span><span class="tarot-side tarot-front"><span class="symbol">'+c.symbol+'</span><span class="card-name">'+c.name+'</span><small>'+c.meaning+'</small></span></span>';b.onclick=()=>{state.history.push(copy());state.tarot.push(i);save();b.classList.add('revealed');b.disabled=true;showMagic();showToast(c.name+' · '+c.meaning);if(state.tarot.length===3){visible(el.next,true);el.next.textContent='Прочитать расклад ✧';}};el.tarot.append(b)});visible(el.tarot,true)}
function next(){if(!inGame)return;if(completeText())return;const s=current();if(!state.reaction&&(s.choices||s.wardrobe||(s.tarot&&state.tarot.length!==3)))return;if(s.final){finish();return}toScene(state.index+1)}
function back(){if(!state.history.length)return;const snap=state.history.pop();restore(snap);render(false)}
function scheduleAuto(){clearTimeout(autoTimer);if(!auto||!inGame||el.next.classList.contains('hidden')||current().final)return;autoTimer=setTimeout(next,Math.max(3000,Math.min(9000,fullText.length*27+1500)))}
function musicPlay(){el.music.volume=.36;el.music.play().then(()=>{playing=true;updateSound()}).catch(()=>{playing=false;updateSound()});}
function updateSound(){const on=!muted;el.sound.innerHTML='<span class="sound-symbol" aria-hidden="true">'+(on?'♪':'♩')+'</span> Звук: '+(on?'вкл.':'выкл.');el.sound.setAttribute('aria-pressed',String(on));$('endSound').textContent='Музыка: '+(on?'вкл.':'выкл.')}
function toggleSound(){muted=!muted;if(muted){el.music.pause();playing=false}else musicPlay();updateSound();save()}
function toggleAuto(){auto=!auto;el.auto.textContent='Авто: '+(auto?'вкл.':'выкл.');el.auto.setAttribute('aria-pressed',String(auto));if(auto&&!typing)scheduleAuto();else clearTimeout(autoTimer)}
function restart(){if(typeof $('confirmDialog').showModal==='function')$('confirmDialog').showModal();else if(confirm('Начать историю заново?'))loadStart(false)}
$('begin').onclick=()=>loadStart(false);$('resume').onclick=()=>loadStart(true);$('homeButton').onclick=goHome;el.next.onclick=next;el.back.onclick=back;el.sound.onclick=toggleSound;el.auto.onclick=toggleAuto;$('restart').onclick=restart;$('replay').onclick=()=>loadStart(false);$('endSound').onclick=toggleSound;$('cancelRestart').onclick=()=>$('confirmDialog').close();$('yesRestart').onclick=()=>{$('confirmDialog').close();loadStart(false)};
el.artPanel.addEventListener('click',next);
document.addEventListener('keydown',e=>{if(!inGame||$('confirmDialog').open||['BUTTON','INPUT','TEXTAREA'].includes(document.activeElement?.tagName))return;if(e.key===' '||e.key==='ArrowRight'||e.key==='Enter'){e.preventDefault();next()}else if(e.key==='ArrowLeft')back()});
window.addEventListener('pagehide',()=>{if(inGame)save()});
try{muted=localStorage.getItem(KEY+'-muted')==='true'}catch{}updateSound();visible($('resume'),!!getSaved());
for(let i=0;i<32;i++){const dot=document.createElement('i');dot.className='spark';dot.style.left=(Math.random()*100)+'%';dot.style.top='-8vh';dot.style.setProperty('--duration',(12+Math.random()*20)+'s');dot.style.setProperty('--delay',(-Math.random()*24)+'s');dot.style.setProperty('--drift',(-45+Math.random()*90)+'px');if(i%4===0)dot.style.width=dot.style.height='2px';$('snow').append(dot)}
})();
