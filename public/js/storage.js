/* Comunicação com o servidor Node.js (contas, XP, conquistas e ranking). */
const DB=(()=>{
  const T='om_token';let me=null;
  const level=xp=>Math.floor(Math.sqrt(xp/50))+1;
  const start=l=>50*(l-1)**2;
  const TITLES=[
    'Novato','Aprendiz','Calculista','Estrategista','Desbravador',
    'Mestre das Frações','Guardião da Álgebra','Gênio da Geometria',
    'Campeão das Olimpíadas','Lenda dos Números'
  ];
  const ACH=[
    {id:'hello',icon:'👋',name:'Bem-vindo',desc:'Criar sua conta',reward:'Questão especial'},
    {id:'win1',icon:'⚔️',name:'Primeira vitória',desc:'Vencer 1 batalha',reward:'Avança 1 nível'},
    {id:'win5',icon:'🛡️',name:'Campeão de arena',desc:'Vencer 5 batalhas',reward:'Questão especial'},
    {id:'round4',icon:'🔥',name:'Sobrevivente',desc:'Chegar à rodada 4 no minigame',reward:'Avança 1 nível'},
    {id:'c10',icon:'🧮',name:'Calculista',desc:'Acertar 10 questões',reward:'Questão especial'},
    {id:'c50',icon:'🧠',name:'Mente brilhante',desc:'Acertar 50 questões',reward:'Avança 1 nível'},
    {id:'perf',icon:'💯',name:'Nota 10',desc:'Gabaritar um desafio de 5 questões',reward:'Questão especial'},
    {id:'str5',icon:'⚡',name:'Em sequência',desc:'Acertar 5 seguidas',reward:'Avança 1 nível'},
    {id:'lv5',icon:'⭐',name:'Nível 5',desc:'Alcançar o nível 5',reward:'Questão especial'},
    {id:'lv10',icon:'👑',name:'Nível 10',desc:'Alcançar o nível 10',reward:'Avança 1 nível'}
  ];
  async function api(path,body){
    try{
      const r=await fetch('/api/'+path,{method:body===undefined?'GET':'POST',
        headers:{'Content-Type':'application/json',Authorization:'Bearer '+(localStorage.getItem(T)||'')},
        body:body===undefined?undefined:JSON.stringify(body)});
      return{ok:r.ok,status:r.status,d:await r.json().catch(()=>({}))};
    }catch(e){return{ok:false,status:0,d:{erro:'Sem conexão com o servidor.'}}}
  }
  async function enter(path,body){
    const r=await api(path,body);if(!r.ok)return r.d.erro||'Erro inesperado.';
    localStorage.setItem(T,r.d.token);me=r.d.user;return'';
  }
  const register=(name,pass,avatar)=>enter('register',{name,pass,avatar});
  const login=(name,pass)=>enter('login',{name,pass});
  async function load(){
    if(!localStorage.getItem(T))return null;
    const r=await api('me');
    if(r.ok){me=r.d.user;return me}
    if(r.status==401)localStorage.removeItem(T);
    return null;
  }
  const logout=()=>{localStorage.removeItem(T);me=null};
  async function event(type,data){
    const r=await api('event',{type,...data});if(!r.ok)return null;
    me=r.d.user;return{xp:r.d.xp,levelUp:r.d.levelUp,ach:r.d.ach.map(id=>ACH.find(a=>a.id==id))};
  }
  async function setAvatar(a){const r=await api('avatar',{avatar:a});if(r.ok)me=r.d.user}
  async function setTitle(title){const r=await api('title',{title});if(r.ok){me=r.d.user;return true}return false}
  const ranking=async()=>(await api('ranking')).d.list||[];
  return{ACH,TITLES,level,start,cur:()=>me,register,login,load,logout,event,setAvatar,setTitle,ranking};
})();
