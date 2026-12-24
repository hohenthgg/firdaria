/* ============================================================
   ESCOLAS.JS — onde os livros discordam, o app declara o que usa e
   deixa trocar. O padrão é o que o app sempre usou.

   nodos: na firdária de mapa noturno, no fim da série (Schoener) ou
          entre Marte e o Sol (Bonatti). Döşer, cap. 3, registra as duas
          e segue Bonatti. Em mapa diurno dão no mesmo.
   tripl: triplicidades de Doroteu, com três regentes, ou de Ptolomeu,
          com um de dia e um de noite e Marte na água (Obert, p. 49).
   ============================================================ */
const ESCOLAS={
  nodos:{padrao:'fim',nome:'Nodos na firdária de mapa noturno',ops:{fim:'No fim da série (Schoener)',meio:'Entre Marte e o Sol (Bonatti)'},
    nota:'Muda quem conduz os anos entre os 39 e os 75, só em mapa noturno.'},
  tripl:{padrao:'doroteu',nome:'Triplicidades',ops:{doroteu:'Doroteu, com três regentes',ptolomeu:'Ptolomeu, com dois'},
    nota:'Em Ptolomeu, os signos de água são de Marte de dia e de noite.'}
};
function escola(q){let v=null;try{v=localStorage.getItem('agx_escola_'+q);}catch(e){} return ESCOLAS[q].ops[v]?v:ESCOLAS[q].padrao;}
/* a série da firdária conforme a seita e a escola */
function firdSerie(seita,ond){
  if(seita==='diurno')return FIRD_DIURNAL.map(x=>x.slice());
  const N=FIRD_NOCTURNAL.map(x=>x.slice()); if((ond||escola('nodos'))==='fim')return N;
  const no=N.filter(x=>x[0]==='nn'||x[0]==='sn'), pl=N.filter(x=>x[0]!=='nn'&&x[0]!=='sn'), i=pl.findIndex(x=>x[0]==='sun');
  return pl.slice(0,i).concat(no,pl.slice(i));
}
/* os sete planetas, na ordem da série: são eles que dividem cada período */
const firdSete=()=>FIRD.filter(f=>f[0]!=='nn'&&f[0]!=='sn').map(f=>f[0]);
/* quem conduziria esta idade pela outra escola (só em mapa noturno) */
function firdOutraEscola(age){
  let a=age%75; for(const [k,,len] of firdSerie('noturno',escola('nodos')==='fim'?'meio':'fim')){if(a<len)return k;a-=len;} return null;
}
function escolaDefinir(q,v){
  if(!ESCOLAS[q]||!ESCOLAS[q].ops[v]||!guardaPode())return false;
  if(!guardaGravar('agx_escola_'+q,v))return false;
  /* muda dignidade, firdária e juízo de uma vez: reabre a página na mesma aba */
  try{history.replaceState({aba:'config',troca:1},'');}catch(e){}
  location.reload();
  return true;
}
