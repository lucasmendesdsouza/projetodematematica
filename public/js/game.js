/* Batalha de Criaturas — código original do minigame, com ganchos (MG) para XP e ranking. */
(function(){
const MG=window.MG={active:false,onWin(){},onLose(){},setPlayerName(name){playerName=name;if(P)P.n=name}};
const c=document.getElementById('c'),x=c.getContext('2d');
const NPCS=[
 {tag:'GUARDIÃO',names:['Léo','Ravi','Nico'],src:'/sprites/sprite1.png'},
 {tag:'DESAFIANTE',names:['Maya','Lina','Bia'],src:'/sprites/sprite3.png'},
 {tag:'RIVAL',names:['Caio','Theo','Lucas'],src:'/sprites/sprite2.png'}
].map(npc=>{const sprite=new Image();sprite.src=npc.src;return{...npc,sprite}});
const PLAYER_SPRITE=new Image();
PLAYER_SPRITE.src='/sprites/sprite2.png';
function drawSprite(image,a,b,h){
 if(!image.complete||!image.naturalWidth)return;
 const w=h*image.naturalWidth/image.naturalHeight;
 x.drawImage(image,a-w/2,b-h,w,h);
}
const TY={water:'ÁGUA',ground:'TERRA',normal:'NORMAL',electric:'ELÉTRICO',rock:'PEDRA',fire:'FOGO',dark:'SOMBRA',ice:'GELO'};
const EF={water:{ground:2,rock:2,fire:2,water:.5},ground:{electric:2,rock:2,fire:2},electric:{water:2,ground:0,electric:.5},normal:{rock:.5},rock:{fire:2},fire:{water:.5,rock:.5,fire:.5},dark:{},ice:{ground:2,fire:.5,water:.5,ice:.5}};
const FOES=[
 {type:'fire',hp:60,id:6,mv:[['Brasa','fire',45],['Arranhão','normal',40],['Chama Rápida','fire',55]]},
 {type:'ice',hp:62,id:6,mv:[['Raio Gélido','ice',50],['Arranhão','normal',40],['Nevasca','ice',60]]},
 {type:'dark',hp:80,id:6,mv:[['Mordida','dark',55],['Arranhão','normal',40],['Uivo Sombrio','dark',60]]},
 {type:'normal',hp:68,id:6,mv:[['Cauda Rosa','normal',45],['Arranhão','normal',40],['Luz Aurora','electric',55]]},
 {type:'rock',hp:76,id:6,mv:[['Folha Dura','rock',50],['Investida','normal',40],['Trovejada','electric',55]]},
 {type:'electric',hp:64,id:6,mv:[['Raio Azul','electric',50],['Arranhão','normal',40],['Pulso Celeste','electric',60]]},
 {type:'water',hp:70,id:6,mv:[['Bolha','water',40],['Choque','electric',50],['Investida','normal',40]]},
 {type:'rock',hp:85,id:6,mv:[['Investida','normal',40],['Lançar Pedra','rock',55]]},
 {type:'electric',hp:65,id:6,mv:[['Choque','electric',50],['Investida','normal',40]]}];
let playerName='Jogador',P,E,Q,txt,ts,mode,sel,quiz,over,round,shake={t:null,u:0},lunge={t:null,u:0};
let lastNpcName='';
function randomNpcName(npc){
 const available=npc.names.filter(name=>name!==lastNpcName);
 const name=available[Math.floor(Math.random()*available.length)];
 lastNpcName=name;
 return name;
}
function lg(o){if(lunge.t!==o)return 0;const r=(lunge.u-performance.now())/400;return r>0?Math.sin(r*Math.PI)*36:0}
function init(){
 P={n:playerName,type:'water',lv:24,hp:100,max:100,d:100,exp:.3,
  mv:[['BOLHA','water',40,25,100],['TIRO DE LAMA','ground',55,15,100],['GARRA FORTE','normal',55,15,100],['PODER SECRETO','normal',70,5,85]]};
 P.mv.forEach(m=>m.pp=m[3]);
 round=0;over=false;sel=1;Q=[];spawn(true);
}
function spawn(first){
 const f=FOES[round%FOES.length],b=round*6;
 const npc=NPCS[Math.floor(Math.random()*NPCS.length)];
 E={n:randomNpcName(npc),tag:npc.tag,sprite:npc.sprite,type:f.type,id:f.id,mv:f.mv,lv:22+round*2,max:f.hp+b,hp:f.hp+b,d:f.hp+b};
 Q.unshift({t:`${E.n} apareceu!`});
 if(first)Q.push({t:`Vai, ${P.n}!`});
 next();
}
function next(){
 while(Q.length){const e=Q.shift();if(e.f)e.f();if(e.t){txt=e.t;ts=performance.now();mode='msg';return}}
 mode='menu';
}
function eff(a,d){const v=(EF[a]||{})[d];return v===undefined?1:v}
function atk(a,d,m,isP,sureHit){
 const pw=m[2],acc=sureHit?100:(m[4]||100),k=isP?'P':'E';
 if(Math.random()*100>acc)return[{t:`${a.n} usou ${m[0]}!`},{t:'Mas errou!'}];
 const e=eff(m[1],d.type),dm=e==0?0:Math.max(1,Math.floor(pw*.4*e*(.85+Math.random()*.15)));
 const o=[{t:`${a.n} usou ${m[0]}!`,f:()=>{lunge={t:a,u:performance.now()+400};setTimeout(()=>{shake={t:d,u:performance.now()+350}},180);d.hp=Math.max(0,d.hp-dm)}}];
 if(e==0)o.push({t:`Não afeta ${d.n}...`});
 else if(e>1)o.push({t:'Foi super efetivo!'});
 else if(e<1)o.push({t:'Não foi muito efetivo...'});
 return o;
}
function choose(i){
 const m=P.mv[i];if(m.pp<=0){txt='Sem PP para esse golpe!';ts=performance.now();return}
 m.pp--;quiz=MG.makeQuestion();quiz.move=m;quiz.sel=0;mode='quiz';
}
function answerQuiz(){
 const q=quiz,ok=q.sel===q.answer;quiz=null;MG.onAnswer(ok,q.difficulty);
 if(ok)Q=[{t:'Resposta correta!'},...atk(P,E,q.move,true,true),{f:()=>{E.hp<=0?win():foeTurn()}}];
 else Q=[{t:'Resposta incorreta! O ataque falhou.'},{f:()=>foeTurn()}];
 next();
}
function foeTurn(){
 const m=E.mv[Math.floor(Math.random()*E.mv.length)];
 Q.unshift(...atk(E,P,m,false),{f:()=>{if(P.hp<=0)lose()}});
}
function win(){
 Q.unshift({t:`${E.n} inimigo desmaiou!`},{t:`${P.n} ganhou ${E.lv*6} de EXP!`},
  {t:`${P.n} subiu para o Lv${P.lv+1}!`,f:()=>{MG.onWin(round+1,E.n);P.lv++;P.max+=6;P.hp=Math.min(P.max,P.hp+40);P.mv.forEach(m=>m.pp=Math.min(m[3],m.pp+4));round++}},
  {f:()=>spawn(false)});
}
function lose(){Q.unshift({t:`${P.n} desmaiou...`},{t:`Fim de jogo! Você venceu ${round} batalha(s). Toque para recomeçar.`,f:()=>{over=true;MG.onLose(round)}})}
function press(){
 if(mode=='quiz'){answerQuiz();return}
 if(mode=='msg'){
  if(performance.now()-ts<txt.length*22)ts=0;
  else if(over&&!Q.length)init();else next();
 }else choose(sel);
}
addEventListener('keydown',e=>{
 if(!MG.active)return;const k=e.key;
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(k))e.preventDefault();
 if(mode=='quiz'){
  if(k=='ArrowLeft'&&quiz.sel%2)quiz.sel--;if(k=='ArrowRight'&&quiz.sel%2==0)quiz.sel++;
  if(k=='ArrowUp'&&quiz.sel>1)quiz.sel-=2;if(k=='ArrowDown'&&quiz.sel<2)quiz.sel+=2;
 }else if(mode=='menu'){
  if(k=='ArrowLeft'&&sel%2)sel--;if(k=='ArrowRight'&&sel%2==0)sel++;
  if(k=='ArrowUp'&&sel>1)sel-=2;if(k=='ArrowDown'&&sel<2)sel+=2;
 }
 if(k=='z'||k=='Z'||k=='Enter'||k==' ')press();
});
c.addEventListener('click',e=>{
 const r=c.getBoundingClientRect(),px=(e.clientX-r.left)*480/r.width,py=(e.clientY-r.top)*320/r.height;
 if(mode=='quiz'&&py>224){const i=(px>=240?1:0)+(py>=278?2:0);if(i==quiz.sel)answerQuiz();else quiz.sel=i;return}
 if(mode=='menu'&&py>224&&px<300){const i=(px>160?1:0)+(py>278?2:0);if(i==sel)press();else sel=i}else press();
});
function ell(a,b,rx,ry,col){x.fillStyle=col;x.beginPath();x.ellipse(a,b,rx,ry,0,0,7);x.fill()}
function tri(pts,col){x.fillStyle=col;x.beginPath();x.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)x.lineTo(...pts[i]);x.fill()}
function crab(a,b){
 for(const s of[-1,1]){ell(a+s*38,b+8,10,24,'#f0dca8');ell(a+s*20,b+52,8,24,'#f0dca8')}
 ell(a,b+22,46,32,'#d2481f');ell(a,b+34,34,20,'#e8703a');
 for(const s of[-1,1]){ell(a+s*52,b-18,26,30,'#d2481f');ell(a+s*52,b-22,13,18,'#8f2a10');tri([[a+s*52,b-52],[a+s*40,b-20],[a+s*64,b-20]],'#e8e8e0');ell(a+s*48,b-6,10,12,'#e8703a')}
}
function drawFoe(a,b,id,t,sprite){
 b+=Math.sin(t/300)*2;
 if(id==6){
  drawSprite(sprite,a,b+46,120);
 }else if(id==0){
  ell(a,b,48,30,'#3d6fd1');ell(a+4,b+8,34,18,'#f2c53a');ell(a+16,b-4,7,7,'#fff');ell(a+17,b-4,3,5,'#c01010');
  tri([[a+26,b-22],[a+46,b-66],[a+56,b-16]],'#2a54b0');tri([[a+44,b-6],[a+66,b-4],[a+50,b+14]],'#d9a836');
  x.strokeStyle='#2a54b0';x.lineWidth=4;x.beginPath();x.moveTo(a-26,b-24);x.quadraticCurveTo(a-48,b-60,a-62,b-30);x.stroke();ell(a-62,b-24,9,9,'#f2c53a');
 }else if(id==1){
  tri([[a-34,b-22],[a-30,b-54],[a-12,b-30]],'#6d6862');tri([[a+34,b-22],[a+30,b-54],[a+12,b-30]],'#6d6862');
  ell(a,b,42,36,'#8d8780');ell(a,b+14,28,18,'#b9b3a8');ell(a-14,b-8,5,6,'#222');ell(a+14,b-8,5,6,'#222');ell(a,b+2,4,3,'#222');
  ell(a-30,b+30,10,7,'#6d6862');ell(a+30,b+30,10,7,'#6d6862');
 }else if(id==3||id==5||id==6||id==7||id==8||id==9){
  const[O,C,I,L]=id==5?['#f4f7fc','#cfe4ff','#a9bfdc','#b4c2d8']:id==6?['#e8741c','#fff4e0','#4a2210','#5a2a10']:id==7?['#f17db0','#fff0f6','#9c3b76','#6f2958']:id==8?['#62ad68','#daf1ce','#2d6c43','#245434']:id==9?['#4b82d8','#dcecff','#1d4e9a','#17386a']:['#2b2633','#5d5070','#15111c','#1a1622'];
  const EY=id==5?'#3a7bd5':id==6?'#ff4040':'#222',TP=id==5?'#9fd0ff':id==6?'#8a3cff':C;
  const w=Math.sin(t/180)*9,ew=Math.sin(t/350)*4,bl=(t%3200)<140;
  x.fillStyle=O;x.beginPath();x.ellipse(a+52,b+4+w*.4,15,36,.75+w*.035,0,7);x.fill();
  x.fillStyle=TP;x.beginPath();x.ellipse(a+66+w*.6,b-22+w*.2,9,13,.75+w*.035,0,7);x.fill();
  ell(a-2,b+8,38,30,O);ell(a-8,b+18,22,16,C);
  ell(a-18,b+36,8,6,L);ell(a+14,b+36,8,6,L);
  tri([[a-34,b-30],[a-40,b-76+ew],[a-12,b-42]],O);tri([[a+10,b-36],[a+18,b-76-ew],[a+30,b-30]],O);
  tri([[a-32,b-36],[a-37,b-66+ew],[a-18,b-42]],I);tri([[a+14,b-38],[a+18,b-66-ew],[a+26,b-34]],I);
  ell(a-6,b-22,30,22,O);tri([[a-36,b-14],[a-8,b-2],[a-6,b-18]],C);ell(a-26,b-14,12,9,C);ell(a-35,b-17,3,3,id==6?'#ddd':'#222');
  if(bl){x.fillStyle=EY;x.fillRect(a-24,b-27,8,2);x.fillRect(a,b-27,8,2)}else{ell(a-20,b-26,4,5,EY);ell(a+4,b-26,4,5,EY);ell(a-19,b-28,1.5,1.5,'#fff');ell(a+5,b-28,1.5,1.5,'#fff')}
  const op=lg(E)>2,mc=id==6?'#ddd':'#222';
  if(op){tri([[a-36,b-9],[a-20,b-8],[a-29,b+5]],'#7a1020');ell(a-28,b+1,4,3,'#ff7a90');tri([[a-34,b-9],[a-31,b-9],[a-32,b-4]],'#fff')}
  else{x.strokeStyle=mc;x.lineWidth=2;x.beginPath();x.moveTo(a-36,b-8);x.quadraticCurveTo(a-28,b-2,a-20,b-8);x.stroke()}
 }else if(id==4){
  const br=Math.sin(t/350)*2,w=Math.sin(t/260)*6,ej=Math.sin(t/500)*2;
  x.fillStyle='#5c6672';x.beginPath();x.ellipse(a+54,b+2,10,34,.5+w*.04,0,7);x.fill();
  ell(a+2,b+8,44,32+br,'#7c8794');ell(a-8,b-2,32,28+br,'#aab4c0');
  ell(a-20,b+40,9,6,'#4a525c');ell(a+18,b+40,9,6,'#4a525c');
  tri([[a-34,b-30],[a-38,b-74+ej],[a-12,b-42]],'#5c6672');tri([[a+8,b-40],[a+16,b-76-ej],[a+30,b-30]],'#5c6672');
  ell(a-10,b-22,28,22,'#7c8794');ell(a-32,b-16,17,11,'#aab4c0');ell(a-46,b-19,4,3,'#111');
  tri([[a-40,b-8],[a-36,b+2],[a-32,b-8]],'#fff');tri([[a-28,b-8],[a-25,b+1],[a-21,b-8]],'#fff');
  ell(a-18,b-26,4,3,'#ffd23a');ell(a+2,b-26,4,3,'#ffd23a');x.strokeStyle='#222';x.lineWidth=2;x.beginPath();x.moveTo(a-24,b-33);x.lineTo(a-12,b-29);x.moveTo(a+10,b-33);x.lineTo(a-2,b-29);x.stroke();
 }else{
  tri([[a-26,b-20],[a-44,b-70],[a-10,b-34]],'#f2d230');tri([[a+26,b-20],[a+44,b-70],[a+10,b-34]],'#f2d230');
  tri([[a-44,b-70],[a-38,b-52],[a-30,b-58]],'#222');tri([[a+44,b-70],[a+38,b-52],[a+30,b-58]],'#222');
  ell(a,b,38,34,'#f2d230');ell(a-14,b-6,5,6,'#222');ell(a+14,b-6,5,6,'#222');ell(a-26,b+10,7,7,'#e03a2a');ell(a+26,b+10,7,7,'#e03a2a');ell(a,b+8,3,2,'#222');
  tri([[a+34,b+10],[a+62,b-6],[a+54,b+12],[a+72,b+4],[a+48,b+34]],'#d9b520');
 }
}
function drawPlayer(a,b,t){
 b+=Math.sin(t/450)*2;
 drawSprite(PLAYER_SPRITE,a,b+42,132);
}
function box(a,b,w,h,fill,line){x.fillStyle=line;x.fillRect(a,b,w,h);x.fillStyle=fill;x.fillRect(a+3,b+3,w-6,h-6)}
function txtAt(s,a,b,sz,col){x.font=`bold ${sz}px "Courier New",monospace`;x.fillStyle='#b8b8a8';x.fillText(s,a+1,b+1);x.fillStyle=col||'#404040';x.fillText(s,a,b)}
function hpbar(a,b,w,v,m){
 const r=Math.max(0,v/m);x.fillStyle='#404040';x.fillRect(a,b,w,9);x.fillStyle='#e8e8d8';x.fillRect(a+1,b+1,w-2,7);
 x.fillStyle=r>.5?'#38c868':r>.2?'#f0c020':'#e03a2a';x.fillRect(a+1,b+1,Math.round((w-2)*r),7);
}
function frame(t){if(!MG.active){requestAnimationFrame(frame);return}
 for(const o of[E,P]){o.d+=(o.hp-o.d)*.08;if(Math.abs(o.hp-o.d)<.3)o.d=o.hp}
 x.fillStyle='#e6e6dc';x.fillRect(0,0,480,224);
 for(let y=0;y<224;y+=10){x.fillStyle=y<12?'#d8d4b8':'#f2f2ea';x.fillRect(0,y,480,3)}
 ell(380,138,90,20,'#eeeee6');ell(120,224,110,20,'#eeeee6');
 let sx=0;if(shake.t&&performance.now()<shake.u)sx=Math.sin(t/20)*5;
 if(E.d>0.5)drawFoe(380+(shake.t===E?sx:0)-lg(E),102,E.id,t,E.sprite);
 if(P.d>0.5)drawPlayer(120+(shake.t===P?sx:0)+lg(P),176,t);
 // HUDs
 box(14,20,214,54,'#f8f0c8','#506058');
 txtAt(E.n.toUpperCase(),26,42,16);txtAt('Lv'+E.lv,160,42,16);
 txtAt(E.tag,26,58,10,'#506058');
 txtAt('HP',26,68,12,'#e08020');hpbar(50,60,162,E.d,E.max);
 box(250,126,224,84,'#f8f0c8','#506058');
 txtAt(P.n.toUpperCase(),264,148,16);txtAt('Lv'+P.lv,396,148,16);
 txtAt('HP',264,170,12,'#e08020');hpbar(288,162,170,P.d,P.max);
 txtAt(`${Math.ceil(P.d)}/ ${P.max}`,370,192,15);
 x.fillStyle='#404040';x.fillRect(264,198,196,5);x.fillStyle='#40a0f0';x.fillRect(265,199,Math.floor(194*P.exp),3);
 // bottom
 x.fillStyle='#303040';x.fillRect(0,224,480,96);
 if(mode=='menu'){
  box(4,228,296,88,'#f8f8f8','#6a6a9a');box(304,228,172,88,'#f8f8f8','#6a6a9a');
  P.mv.forEach((m,i)=>{const a=i%2?176:36,b=i<2?262:296;txtAt(m[0],a,b,i%2?13:15);if(i==sel){x.fillStyle='#202020';tri([[a-18,b-14],[a-18,b],[a-8,b-7]],'#202020')}});
  const m=P.mv[sel];txtAt('PP',326,262,16);txtAt(`${m.pp}/${m[3]}`,396,262,22);txtAt('TIPO/'+TY[m[1]],320,300,14);
  }else if(mode=='quiz'){
   box(4,228,472,88,'#f8f8f8','#6a6a9a');
   const lines=[];let line='';
   for(const word of quiz.text.split(' ')){if((line+word).length>54){lines.push(line);line=''}line+=word+' '}
   lines.push(line);lines.slice(0,2).forEach((s,i)=>txtAt(s,20,245+i*14,12));
   quiz.options.forEach((v,i)=>{const a=i%2?258:32,b=i<2?277:304;txtAt(`${String.fromCharCode(65+i)}. ${v}`,a,b,14);if(i==quiz.sel)tri([[a-14,b-13],[a-14,b],[a-5,b-6]],'#202020')});
 }else{
  box(4,228,472,88,'#f8f8f8','#6a6a9a');
  const s=ts?txt.slice(0,Math.floor((performance.now()-ts)/22)):txt;
  const ws=s.split(' ');let ln='',y=266;
  for(const w of ws){if((ln+w).length>34){txtAt(ln,24,y,17);y+=26;ln=''}ln+=w+' '}
  txtAt(ln,24,y,17);
 }
 requestAnimationFrame(frame);
}
init();requestAnimationFrame(frame);
})();
