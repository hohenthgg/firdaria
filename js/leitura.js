/* ============================================================
   LEITURA.JS — as frases do primeiro nível.

   Uma ordem só em todo o app, a da leitura tradicional:
     a casa ▸ o signo em que ela começa ▸ o regente ▸ onde ele mora ▸
     o sentido.
   O caminho aparece dentro da frase, e nenhuma frase passa de "tende a".
   Aqui não se calcula nada: tudo vem de NATAL, do estado do tempo e do
   juízo de condição que o app já fazia.
   ============================================================ */
const LT_PL={sun:'o Sol',moon:'a Lua',mercury:'Mercúrio',venus:'Vênus',mars:'Marte',jupiter:'Júpiter',saturn:'Saturno'};
const LT_ART={'o Sol':['do Sol','pelo Sol','ao Sol'],'a Lua':['da Lua','pela Lua','à Lua']};
const ltPl=k=>LT_PL[k]||PT_NAME[k]||k;
const ltDe=k=>(LT_ART[ltPl(k)]||['de '+ltPl(k)])[0];
const ltA=k=>(LT_ART[ltPl(k)]||[0,0,'a '+ltPl(k)])[2];
const ltPor=k=>(LT_ART[ltPl(k)]||[0,'por '+ltPl(k)])[1];
/* a matéria de uma casa (sujeito da frase) */
const LT_MAT={1:'corpo e apresentação pessoal',2:'dinheiro e bens próprios',3:'irmãos, estudos e comunicação',
  4:'casa, família e pai',5:'filhos, romance e prazeres',6:'saúde, rotina e trabalho',7:'casamento, sociedades e contratos',
  8:'perdas, dívidas e dinheiro dos outros',9:'estudos longos, fé e estrangeiro',10:'carreira, nome público e mãe',
  11:'amigos, grupos e projetos',12:'recolhimento, bastidores e o que fica oculto'};
/* o mesmo, como caminho ("passa por…") */
const LT_VIA={1:'pelo corpo e pelo jeito de se apresentar',2:'pelo dinheiro e pelos bens próprios',3:'pelos irmãos, pelos estudos e pelas conversas',
  4:'pela casa e pela família',5:'pelos filhos, pelo romance e pelos prazeres',6:'pela rotina, pela saúde e pelo trabalho',
  7:'pelo casamento e pelas parcerias',8:'pelas perdas e pelo dinheiro dos outros',9:'pelos estudos longos, pela fé e pelo estrangeiro',
  10:'pela carreira e pelo nome público',11:'pelos amigos, pelos grupos e pelos projetos',12:'pelo recolhimento e pelos bastidores'};
const LT_CURTO={1:'corpo',2:'dinheiro',3:'estudos e irmãos',4:'casa e família',5:'filhos e prazeres',6:'rotina e saúde',7:'casamento e parcerias',
  8:'perdas e dinheiro alheio',9:'estudos longos e estrangeiro',10:'carreira',11:'amigos e projetos',12:'bastidores'};
const ltLista=a=>{a=a.filter(Boolean);return a.length<2?(a[0]||''):a.slice(0,-1).join(', ')+' e '+a[a.length-1];};
const ltCasas=a=>a.length?(a.length>1?'casas ':'casa ')+ltLista(a.map(String)):'';
const ltSigno=h=>SIGNS[signOf(NATAL.cusps[h-1])];

/* os mesmos assuntos no plural do natal: aqui se fala da vida, não de um ano */
const LT_NAT={1:'o corpo e o jeito de se apresentar',2:'o dinheiro',3:'os estudos, os papéis e os irmãos',4:'a casa e a família',5:'os filhos, o romance e a criação',
  6:'a rotina e o trabalho',7:'o casamento e as sociedades',8:'as dívidas, as heranças e o dinheiro dos outros',9:'os estudos longos, a fé e as viagens',10:'a carreira',
  11:'os amigos e os grupos',12:'o que você faz longe dos olhos dos outros'};
/* a casa pela regra dos 5° e a geométrica: quando divergem, as duas são ditas */
function ltMora(k){
  const p=NATAL.pts[k], g=p.hBack;
  return g&&g!==p.h?{geo:g,vale:p.h,falta:jzFalta(p.lon,p.h),txt:'está no fim da casa '+g+' e já conta para a '+p.h+' (regra dos 5°)'}
    :{geo:p.h,vale:p.h,txt:'mora na casa '+p.h};
}
/* ---------- natal: a cadeia de um planeta, por extenso ---------- */
function ltCadeia(k){
  const p=NATAL.pts[k], R=ruledHouses(k), casa=p.h, P=ltPl(k), M=ltMora(k), ela=k==='moon'||k==='venus';
  const tras=M.geo!==M.vale;
  if(!R.length)return {antes:cap1(P)+' não rege nenhuma cúspide neste mapa.',
    logo:cap1(P)+' '+M.txt+': fala dela e dos planetas que toca.'};
  const comeca=R.length===1
    ?'A casa '+R[0]+' começa em '+ltSigno(R[0])+', signo '+ltDe(k)+'.'
    :'A casa '+R[0]+' começa em '+ltSigno(R[0])+' e a casa '+R.slice(1).map(h=>h+', em '+ltSigno(h)).join('; a casa ')+'. '
      +(R.length===2?'Os dois signos são ':'Todos são ')+ltDe(k)+'.';
  const outras=R.filter(h=>h!==casa), propria=R.includes(casa);
  const mora=' '+cap1(P)+' '+(tras?'está no fim da casa '+M.geo+', a '+M.falta+' da '+M.vale+'. A menos de 5° da cúspide, já conta para a seguinte':M.txt+(propria?', que é '+(ela?'dela':'dele')+' mesmo':''))+'.';
  const suj=outras.map(h=>LT_NAT[h]).join(', e também '), junta=outras.length>1?', ':' ';
  const plural=outras.length>1||/^os |^as | e /.test(suj);
  const logo=outras.length
    ?'Logo: '+suj+junta+(plural?'tendem':'tende')+' a '+JZ_VAI[casa]+'.'
    :'Logo: '+LT_NAT[casa]+(/^os |^as | e /.test(LT_NAT[casa])?' tendem':' tende')+' a se resolver ali mesmo, sem depender de outra casa.';
  return {antes:comeca+mora,logo};
}
/* a parte difícil primeiro, depois o que atenua, e um veredito que não se
   contradiz: força (dignidade), palco (ângulo), apoio e luz são ditos juntos */
function ltPesa(k){
  const c=condicaoDe(k,ctxNatal()); if(!c)return {pesa:[],ajuda:[],nivel:''};
  const t=x=>cap1(x.t)+'.', tem=d=>c.digs.includes(d);
  const forte=tem('domicílio')||tem('exaltação'), fraco=tem('exílio')||tem('queda');
  const apoio=tem('triplicidade')||tem('termo')||!!(c.dispositor&&c.dispositor.recebido);
  const comb=c.fatores.some(f=>f.f==='luz'&&f.v===-2), a=c.angular;
  const passo=a==='angular'?'à vista':a==='sucedente'?'com algum atraso':'por vias indiretas';
  const v=forte?'Tende a entregar o que promete, '+passo:fraco?(apoio?'Tende a realizar tarde, com apoio, e '+passo:'Tende a realizar tarde e com esforço, '+passo)
    :apoio?'Tende a entregar com ajuda, '+passo:'Tende a depender de quem o recebe, e age '+passo;
  return {pesa:c.fatores.filter(f=>f.v<0).map(t),ajuda:c.fatores.filter(f=>f.v>0).map(t),nivel:c.nivel,
    txt:v.replace('de quem o recebe',k==='moon'||k==='venus'?'de quem a recebe':'de quem o recebe')+(comb?'; a luz do Sol '+(k==='venus'||k==='moon'?'a':'o')+' encobre':'')+'.'};
}

/* quem conduz agora, do período maior ao menor */
function ltConduz(S){
  const W=tlWindows(S), ate=d=>d?'até '+fdate(d):'', o=[];
  const linha=(k,nome,quando)=>{ if(!k||!NATAL.pts[k])return;
    const R=ruledHouses(k), m=NATAL.pts[k].h;
    o.push({k,nome,quando,txt:(R.length?'rege '+(R.length>1?'as casas ':'a casa ')+ltLista(R.map(String))+(ltMora(k).geo!==ltMora(k).vale?'; ':' e '):'')+ltMora(k).txt});};
  linha(S.mk,'Fase grande','firdária, '+ate(W.fird.fim));
  if(S.sk)linha(S.sk,'Fase curta','subfirdária, '+ate(W.sub.fim));
  linha(S.lord,'Ano','profecção, '+ate(W.prof.fim));
  return o;
}
