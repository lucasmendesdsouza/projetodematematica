/* Interface: login, telas, desafios, ranking, conquistas e ligação com o minigame. */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const AV=['personagem_1','personagem_2','personagem_3'];
const TITLES=[
  'Novato','Aprendiz','Calculista','Estrategista','Desbravador',
  'Mestre das Frações','Guardião da Álgebra','Gênio da Geometria',
  'Campeão das Olimpíadas','Lenda dos Números'
];
const titleForLevel=level=>TITLES[level-1]||`Lenda Suprema · Nível ${level}`;
const titleLevel=title=>TITLES.indexOf(title)+1;
let view='home',mode='login',avSel=AV[0],sessionXp=0;

function avatarMarkup(avatar,className){
  return AV.includes(avatar)?`<img class="${className}" src="/personagens/${avatar}.png" alt="">`:esc(avatar||'🦊');
}
function toast(msg,cls=''){const t=document.createElement('div');t.className='toast '+cls;t.textContent=msg;$('#toasts').append(t);setTimeout(()=>t.remove(),3200)}
function notify(r,quiet){
  if(!r)return;sessionXp+=r.xp;
  if(!quiet&&r.xp)toast(`+${r.xp} XP`);
  if(r.levelUp)toast(`🎉 Nível ${r.levelUp}!${TITLES[r.levelUp-1]?` Novo título desbloqueado: ${titleForLevel(r.levelUp)}`:''}`,'lv');
  r.ach.forEach(a=>toast(`${a.icon} Conquista: ${a.name} — ${a.reward}`,'ach'));
  chip();$('#gameInfo').textContent='XP nesta sessão: '+sessionXp;
}

/* ---------- Login e cadastro ---------- */
$('#avList').innerHTML=AV.map((a,i)=>`<button type="button" data-a="${a}" aria-label="Personagem ${i+1}" title="Personagem ${i+1}">${avatarMarkup(a,'avatar-option-image')}</button>`).join('');
$('#avList').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;avSel=b.dataset.a;$$('#avList button').forEach(x=>x.classList.toggle('on',x===b))});
$('#avList button').classList.add('on');
$$('.tabs button').forEach(b=>b.onclick=()=>{mode=b.dataset.m;$$('.tabs button').forEach(x=>x.classList.toggle('on',x===b));
  $('#avPick').hidden=mode!='reg';$('#authBtn').textContent=mode=='reg'?'Criar conta':'Entrar';$('#authErr').textContent=''});
$('#authForm').addEventListener('submit',async e=>{
  e.preventDefault();const u=$('#fUser').value,p=$('#fPass').value;
  const err=mode=='reg'?await DB.register(u,p,avSel):await DB.login(u,p);
  $('#authErr').textContent=err;if(!err){$('#authForm').reset();boot()}
});
$('#logout').onclick=()=>{DB.logout();MG.active=false;boot()};

async function boot(){
  const u=await DB.load();$('#auth').hidden=!!u;$('#app').hidden=!u;
  MG.setPlayerName(u?u.name:'Jogador');
  if(u){sessionXp=0;chip();go('home')}
}
function chip(){const u=DB.cur();if(!u)return;$('#chipAv').innerHTML=avatarMarkup(u.avatar,'chip-avatar');$('#chipName').textContent=u.name;$('#chipLv').textContent=`Nível ${DB.level(u.xp)} · ${u.xp} XP`}

/* ---------- Navegação ---------- */
function go(v){
  view=v;MG.active=v=='play';
  $$('main>section').forEach(s=>s.hidden=s.id!='v-'+v);
  $$('.nav button').forEach(b=>b.classList.toggle('on',b.dataset.v==v));
  ({home:renderHome,rank:renderRank,ach:renderAch,chal:renderChalStart,play:()=>$('#c').focus({preventScroll:true})})[v]();
  scrollTo(0,0);
}
$('.nav').addEventListener('click',e=>{const b=e.target.closest('button');if(b)go(b.dataset.v)});

/* ---------- Início ---------- */
async function renderHome(){
  const u=DB.cur(),L=DB.level(u.xp),a=DB.start(L),b=DB.start(L+1),p=Math.round((u.xp-a)/(b-a)*100),s=u.stats;
  const nextTitle=TITLES[L];
  const mine=DB.ACH.filter(x=>u.ach.includes(x.id)).slice(-4).reverse();
  const pos=(await DB.ranking()).findIndex(x=>x.me)+1;
  $('#v-home').innerHTML=`
  <div class="card hero"><button class="av" id="avBtn" title="Trocar personagem" aria-label="Trocar personagem">${avatarMarkup(u.avatar,'profile-avatar-image')}</button>
   <div><h1>Olá, ${esc(u.name)}!</h1><span class="pill">🏅 Título em uso: ${esc(u.title||TITLES[0])}</span>
   <div class="bar" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><i style="width:${p}%"></i></div>
   <small>${u.xp-a} / ${b-a} XP para o nível ${L+1} · total: ${u.xp} XP</small></div></div>
  <div class="card title-next"><div><small>${nextTitle?'PRÓXIMO TÍTULO':'PROGRESSO DE TÍTULOS'}</small><h3>${nextTitle?titleForLevel(L+1):'Todos os títulos desbloqueados!'}</h3></div><span class="pill">${nextTitle?`Nível ${L+1}`:'Concluído'}</span></div>
  <div class="card title-picker">
   <h3>Escolher título</h3>
   <p class="muted">Desbloqueie novos títulos ao subir de nível. Você pode equipar qualquer título já liberado.</p>
   <div class="title-options">${DB.TITLES.map(t=>{const required=titleLevel(t),unlocked=L>=required;return `<button type="button" class="title-option ${(u.title||DB.TITLES[0])===t?'on':''}" data-title="${esc(t)}"${unlocked?'':` disabled aria-label="${esc(t)} — desbloqueia no nível ${required}"`}>${unlocked?'🏅':'🔒'} ${esc(t)}<small>${unlocked?'Desbloqueado':`Nível ${required}`}</small></button>`}).join('')}</div>
  </div>
  <div class="grid stats">
   <div class="card stat"><b>#${pos}</b>ranking</div><div class="card stat"><b>${s.correct}</b>acertos</div>
   <div class="card stat"><b>${s.battles}</b>vitórias no jogo</div><div class="card stat"><b>${u.ach.length}/${DB.ACH.length}</b>conquistas</div>
   <div class="card stat"><b>${s.specialQuestions||0}</b>questões especiais</div></div>
  <div class="grid two">
   <button class="card go" data-g="play"><h3>🎮 Batalha de Criaturas</h3><span class="muted">Vença batalhas e ganhe XP.</span></button></div>
  <h2>Últimas conquistas</h2>
  <div class="grid medals">${mine.map(m=>`<div class="card medal"><i>${m.icon}</i><div><b>${m.name}</b><br><small>${m.desc}</small><br><b class="reward">${m.reward}</b></div></div>`).join('')||'<p class="muted">Jogue ou resolva um desafio para ganhar sua primeira medalha.</p>'}</div>`;
  $('#avBtn').onclick=()=>DB.setAvatar(AV[(AV.indexOf(u.avatar)+1)%AV.length]).then(()=>{chip();renderHome()});
  $$('.title-option').forEach(b=>b.onclick=async()=>{
    if(await DB.setTitle(b.dataset.title)){toast(`🏅 Título equipado: ${b.dataset.title}`,'ach');chip();renderHome()}
  });
  $$('[data-g]').forEach(b=>b.onclick=()=>go(b.dataset.g));
}

/* ---------- Minigame ---------- */
MG.onWin=round=>DB.event('win',{round}).then(notify);
MG.onLose=round=>DB.event('lose',{round}).then(notify);
MG.onAnswer=(ok,difficulty)=>DB.event('answer',{ok,d:difficulty}).then(notify);

/* ---------- Desafios ---------- */
const BANK=[
 ['Aritmética',1,'Quanto é 7 × 8?',['54','56','58','64'],1,'7 × 8 = 56.'],
 ['Aritmética',1,'Qual é o resultado de 144 ÷ 12?',['10','11','12','14'],2,'12 × 12 = 144.'],
 ['Aritmética',2,'Qual é o MMC de 4 e 6?',['10','12','24','2'],1,'Múltiplos de 4: 4, 8, 12… e de 6: 6, 12… O primeiro em comum é 12.'],
 ['Aritmética',2,'Qual é o resultado de 3 + 4 × 5?',['35','23','27','60'],1,'Multiplicação primeiro: 4 × 5 = 20; depois 3 + 20 = 23.'],
 ['Frações',2,'Quanto é 1/2 + 1/4?',['2/6','3/4','1/6','2/4'],1,'1/2 = 2/4, então 2/4 + 1/4 = 3/4.'],
 ['Frações',2,'Qual fração é equivalente a 3/5?',['6/10','5/3','3/10','9/20'],0,'Multiplique numerador e denominador por 2.'],
 ['Álgebra',2,'Se 2x + 3 = 11, quanto vale x?',['3','4','5','7'],1,'2x = 8, logo x = 4.'],
 ['Álgebra',3,'Qual é o valor de (x + 2)² quando x = 3?',['11','25','13','16'],1,'(3 + 2)² = 5² = 25.'],
 ['Geometria',1,'Quantos lados tem um hexágono?',['5','6','7','8'],1,'Hexa significa seis.'],
 ['Geometria',2,'Qual é a área de um retângulo de 6 cm por 4 cm?',['10 cm²','20 cm²','24 cm²','48 cm²'],2,'Área = base × altura = 6 × 4 = 24.'],
 ['Geometria',3,'A soma dos ângulos internos de um triângulo é:',['90°','180°','270°','360°'],1,'Em qualquer triângulo, a soma é 180°.'],
 ['Geometria',3,'Um triângulo retângulo tem catetos 3 e 4. Quanto mede a hipotenusa?',['5','6','7','√7'],0,'Pitágoras: 9 + 16 = 25, e √25 = 5.'],
 ['Lógica',2,'Qual é o próximo número: 2, 4, 8, 16, …?',['24','30','32','20'],2,'Cada termo é o dobro do anterior.'],
 ['Lógica',3,'Quantos números primos existem entre 1 e 20?',['6','7','8','9'],2,'São 2, 3, 5, 7, 11, 13, 17 e 19: oito primos.'],
 ['Porcentagem',2,'Um produto de R$ 80 tem 25% de desconto. Qual o preço final?',['R$ 55','R$ 60','R$ 65','R$ 70'],1,'25% de 80 = 20; 80 − 20 = 60.'],
 ['Potências',3,'Quanto é 2⁵?',['10','16','32','64'],2,'2 × 2 × 2 × 2 × 2 = 32.']
];
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),shuf=a=>a.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
const SPECIAL=[
 ['Especial',3,'Qual é o próximo termo da sequência: 1, 1, 2, 3, 5, 8, …?',['11','13','15','21'],1,'É a sequência de Fibonacci: cada termo é a soma dos dois anteriores.'],
 ['Especial',3,'Quantos graus mede o maior ângulo formado pelos ponteiros de um relógio às 6:00?',['180°','90°','270°','360°'],0,'Às 6:00, os ponteiros estão em direções opostas.'],
 ['Especial',3,'Se um cubo tem 125 cm³ de volume, quanto mede sua aresta?',['4 cm','5 cm','15 cm','25 cm'],1,'A aresta é a raiz cúbica de 125, ou seja, 5 cm.']
];
function gen(){
  const t=rnd(0,2);let q,r,ex,d;
  if(t==0){const a=rnd(3,12),b=rnd(6,15);q=`Quanto é ${a} × ${b}?`;r=a*b;ex=`${a} × ${b} = ${r}.`;d=1}
  else if(t==1){const x=rnd(2,9),a=rnd(2,6),b=rnd(1,15);q=`Resolva: ${a}x + ${b} = ${a*x+b}. Quanto vale x?`;r=x;ex=`${a}x = ${a*x}, logo x = ${x}.`;d=2}
  else{const p=[10,20,25,50][rnd(0,3)],n=40*rnd(1,10);q=`Quanto é ${p}% de ${n}?`;r=p*n/100;ex=`${p}% de ${n} = ${r}.`;d=2}
  const s=new Set([r]);while(s.size<4){const v=r+rnd(-6,6);if(v>0)s.add(v)}
  const o=shuf([...s]);return['Cálculo',d,q,o.map(String),o.indexOf(r),ex];
}
MG.makeQuestion=()=>{
  const q=Math.random()<.4?gen():BANK[rnd(0,BANK.length-1)];
  return{text:q[2],options:q[3],answer:q[4],difficulty:q[1]};
};
let ch=null;
const XPQ={1:10,2:15,3:25};
function renderChalStart(){
  const unlocked=DB.cur().stats.specialQuestions||0;
  $('#v-chal').innerHTML=`<h2>Desafios matemáticos</h2><div class="card"><p>Responda 5 questões de aritmética, frações, álgebra, geometria e lógica.</p>
  <p class="${unlocked?'pill':'muted'}">${unlocked?`✨ ${unlocked} questão(ões) especial(is) liberada(s)`:'Conquiste medalhas para liberar questões especiais.'}</p>
  <p class="muted">Fácil: 10 XP · Médio: 15 XP · Difícil: 25 XP. Errar dá 2 XP por tentar. Gabaritar vale +20 XP.</p><button class="btn" id="startCh">Começar desafio</button></div>`;
  $('#startCh').onclick=()=>{
    ch={i:0,hits:0,qs:[...shuf(BANK).slice(0,3),gen(),gen()]};
    if(unlocked)ch.qs[4]=SPECIAL[rnd(0,SPECIAL.length-1)];
    ch.qs=shuf(ch.qs);renderQ();
  };
}
function renderQ(){
  const q=ch.qs[ch.i];
  $('#v-chal').innerHTML=`<h2>Questão ${ch.i+1} de 5</h2><div class="card"><span class="tag">${q[0]}</span><span class="muted">${['','Fácil','Médio','Difícil'][q[1]]}</span>
  <p class="q">${q[2]}</p><div class="opts">${q[3].map((o,i)=>`<button class="opt" data-i="${i}">${o}</button>`).join('')}</div><div id="fb"></div></div>`;
  $$('.opt').forEach(b=>b.onclick=()=>answer(+b.dataset.i));
}
function answer(i){
  const q=ch.qs[ch.i],ok=i==q[4];$$('.opt').forEach((b,k)=>{b.disabled=true;if(k==q[4])b.classList.add('ok');else if(k==i)b.classList.add('bad')});
  if(ok)ch.hits++;
  DB.event('answer',{ok,d:q[1]}).then(notify);
  const last=ch.i==4;
  $('#fb').innerHTML=`<p><b>${ok?'Correto!':'Não foi dessa vez.'}</b> ${q[5]}</p><button class="btn" id="nx">${last?'Ver resultado':'Próxima questão'}</button>`;
  $('#nx').onclick=()=>{if(last)finish();else{ch.i++;renderQ()}};$('#nx').focus();
}
function finish(){
  const perfect=ch.hits==5;
  if(perfect)DB.event('perfect').then(notify);
  $('#v-chal').innerHTML=`<h2>Resultado</h2><div class="card"><p class="q">Você acertou ${ch.hits} de 5 ${perfect?'🎉 Gabaritou! +20 XP':''}</p>
  <button class="btn" id="again">Novo desafio</button> <button class="ghost" id="home">Ver meu progresso</button></div>`;
  $('#again').onclick=renderChalStart;$('#home').onclick=()=>go('home');
}

/* ---------- Ranking ---------- */
async function renderRank(){
  const list=await DB.ranking();
  $('#v-rank').innerHTML=`<h2>Ranking</h2><p class="muted">Jogadores com marca “exemplo” são perfis fictícios para o ranking não ficar vazio.</p><div class="card" style="overflow-x:auto"><table>
  <tr><th>#</th><th>Jogador</th><th>Nível</th><th>XP</th></tr>${list.slice(0,20).map((u,i)=>`
  <tr class="${u.me?'me':''}"><td class="pos">${['🥇','🥈','🥉'][i]||i+1}</td><td>${avatarMarkup(u.avatar,'rank-avatar')} ${esc(u.name)}<br><small>🏅 ${esc(u.title||DB.TITLES[0])}</small>${u.demo?' <small>(exemplo)</small>':''}</td><td>${DB.level(u.xp)}</td><td>${u.xp}</td></tr>`).join('')}</table></div>`;
}

/* ---------- Conquistas ---------- */
function renderAch(){
  const u=DB.cur();
  $('#v-ach').innerHTML=`<h2>Conquistas · ${u.ach.length}/${DB.ACH.length}</h2><div class="grid medals">${DB.ACH.map(a=>`
  <div class="card medal ${u.ach.includes(a.id)?'':'lock'}"><i>${a.icon}</i><div><b>${a.name}</b><br><small>${a.desc}</small><br><b class="reward">${a.reward}</b></div></div>`).join('')}</div>`;
}

boot();
