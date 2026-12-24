/* ============================================================
   JUIZO.JS — o juízo do ano.

   O app calculava os quatro ciclos e listava os rótulos lado a lado; a
   pessoa é que tinha de juntar. Aqui eles são comparados por regra, na
   ordem de quem julga: a parte difícil, os atenuantes, as regências, e só
   então o "Logo:".

   Votos de assunto, um por casa natal: a casa do ano; a de cada planeta
   natal no signo do ano; a do regente do ano, no natal e na revolução; a
   do Ascendente da revolução e a do regente dele. Os regentes da
   firdária e da fase só confirmam casa já votada. A menos de 5° da
   cúspide seguinte, o voto se divide entre as duas casas.

   Uma casa com um voto só não é dita. Morte, doença e acontecimento
   nunca são ditos.
   Fontes: Döşer, caps. 3, 4 e 11; Obert, The Classical Seven Planets.
   ============================================================ */
const JZ_PL=['sun','moon','mercury','venus','mars','jupiter','saturn'];
const JZ_ANG={asc:['o Ascendente','do seu Ascendente','o corpo e o jeito de se apresentar'],dsc:['o Descendente','do seu Descendente','quem está do outro lado'],
  mc:['o Meio do Céu','do seu Meio do Céu','a carreira e o nome'],ic:['o Fundo do Céu','do seu Fundo do Céu','a casa e a família']};
/* sujeito no singular, verbo no infinitivo: assim qualquer casa combina com qualquer casa */
const JZ_SUJ={1:'o que você decidir por conta própria',2:'o dinheiro que entrar e sair',3:'o que você estudar, escrever ou assinar',4:'o que acontecer em casa',
  5:'o que envolver filhos, romance ou criação',6:'o trabalho de todo dia',7:'o casamento ou a sociedade',8:'o que envolver dívida, herança ou dinheiro dos outros',
  9:'o estudo longo, a fé ou a viagem',10:'a carreira',11:'o que vier de amigos e de grupos',12:'o que você fizer longe dos olhos dos outros'};
const JZ_VAI={1:'mexer com o corpo e com a sua presença',2:'mexer com dinheiro',3:'pedir conversa, estudo e papel',4:'mexer com a casa e a família',
  5:'mexer com filhos, romance ou criação',6:'cair na rotina e no trabalho',7:'passar pelo casamento ou por um sócio',8:'mexer com dívida e com dinheiro dos outros',
  9:'levar a estudo longo ou a viagem',10:'aparecer na carreira',11:'passar por amigos e grupos',12:'pedir recolhimento'};
/* o que demora ou se atropela, por casa do ano (plural) */
const JZ_COISA={1:'as suas decisões',2:'os pagamentos',3:'papéis e respostas',4:'os assuntos de casa',5:'os planos de romance, filhos e criação',6:'as tarefas do dia a dia',
  7:'os acordos',8:'os acertos de dívida e de dinheiro dos outros',9:'os estudos longos e as viagens',10:'os reconhecimentos',11:'os projetos em grupo',12:'as pausas'};
const JZ_PESO={saturn:{asc:'o ano tende a começar mais lento e mais pesado para você',dsc:'quem está do outro lado tende a cobrar mais',mc:'a carreira tende a andar devagar e a pedir prova',ic:'a casa e a família tendem a pesar'},
  mars:{asc:'o ano tende a pedir pressa e a criar atrito',dsc:'o atrito tende a vir de quem está do outro lado',mc:'a carreira tende a pedir disputa',ic:'a casa tende a ficar agitada'}};
const JZ_BEM={venus:{asc:'as pessoas tendem a se aproximar de você',dsc:'os acordos tendem a sair com menos esforço',mc:'o seu nome tende a ser bem recebido',ic:'a casa tende a ficar mais leve'},
  jupiter:{asc:'o ano tende a abrir espaço para você',dsc:'quem está do outro lado tende a ajudar',mc:'a carreira tende a crescer',ic:'a família tende a amparar'}};

/* antes dos 16 anos não se fala em romance, casamento, dívida nem carreira */
const JZ_CEDO={suj:{2:'o que for seu de verdade',5:'o que envolver brincadeira e criação',6:'a rotina de todo dia',7:'a convivência com quem está mais perto',8:'o que for dividido em família',10:'o que você mostrar aos outros'},
  vai:{2:'mexer com o que é seu',5:'mexer com brincadeira e criação',6:'cair na rotina e nas tarefas',7:'passar por quem está mais perto',8:'mexer com o que é dividido em família',10:'aparecer diante dos outros'},
  coisa:{2:'as coisas suas',5:'os planos de brincadeira e criação',7:'os combinados',8:'os acertos em família'},curto:{2:'o que é seu',5:'brincadeira e criação',7:'convivência',8:'o que é dividido em família',10:'o que os outros veem'}};
const jzTab=(J,q,x)=>(J.S.idade<16&&JZ_CEDO[q][x])||{suj:JZ_SUJ,vai:JZ_VAI,coisa:JZ_COISA,curto:LT_CURTO}[q][x];
const jzCedo=(J,t)=>J.S.idade<16?t.replace('a carreira e o nome','o que os outros veem').replace('a carreira','o que você mostra aos outros'):t;

function jzGeo(l){const C=NATAL.cusps; for(let i=0;i<12;i++)if(n360(l-C[i])<n360(C[(i+1)%12]-C[i]))return i+1; return 0;}
const jzCasas=l=>[...new Set([jzGeo(l),houseByRule(l,NATAL.cusps)])];
const jzGrau=o=>o<0.5?'menos de 1°':Math.round(o)+'°';
const jzVe=(a,b)=>{const d=Math.abs(signOf(a)-signOf(b)),k=Math.min(d,12-d);return k!==1&&k!==5;};
/* "28 de fevereiro"; com o ano, quando a data está longe */
function jzData(t){const d=new Date(t), tz=fusoDoMapa()||'UTC', longe=Math.abs(+t-Date.now())>330*DAY;
  return d.toLocaleDateString('pt-BR',longe?{timeZone:tz,day:'numeric',month:'long',year:'numeric'}:{timeZone:tz,day:'numeric',month:'long'}).replace(/^1 de/,'1º de');}

/* datas em que Saturno, no céu do ano, faz contato duro exato com um ponto */
function jzSaturno(alvo,ini,fim){
  const out=[], passo=5*DAY, dif=(t,a)=>wrap180(geoLon('saturn',new Date(t))-alvo-a);
  [0,90,180,270].forEach(a=>{ let p=null,tp=0;
    for(let t=ini;t<=fim+passo;t+=passo){ const T=Math.min(t,fim), v=dif(T,a);
      if(p!==null&&(p<=0)!==(v<=0)&&Math.abs(p-v)<20){ let x=tp,y=T,fx=p; for(let i=0;i<30&&y-x>60000;i++){const m=(x+y)/2,f=dif(m,a); if((fx<=0)===(f<=0)){x=m;fx=f;}else y=m;} out.push({t:(x+y)/2,ang:a}); }
      p=v;tp=T; if(T>=fim)break; } });
  return out.sort((a,b)=>a.t-b.t);
}

let JZ_CACHE={};
function juizoDoAno(d){
  if(typeof NATAL==='undefined'||!NATAL||!ceuPronto())return null;
  const S=tempoState(d); if(!S||!S.lord||!NATAL.pts[S.lord])return null;
  const ck=pvFingerprint()+'§'+S.idade+'§'+S.mk+'§'+S.sk; if(JZ_CACHE[ck])return JZ_CACHE[ck];
  const N=NATAL.pts, ctx=ctxNatal(), diu=ctx.diurno, W=tlWindows(S), A=S.lord, F=S.mk, P=S.sk||S.mk, h=S.profHouse;
  const R=revolutionFor('solar',new Date((+W.prof.ini+ +W.prof.fim)/2));
  /* a firdária vota pela escola escolhida em Ajustes. Em mapa noturno a outra
     escola põe os nodos noutro lugar e, em 20 dos 75 anos, dá outro regente:
     quando é o caso, os testemunhos dizem qual seria */
  const outra=diu?null:firdOutraEscola(S.age);
  const J={S,R,A,F,P,outra:outra&&outra!==S.f.majorKey?outra:null,casa:h,signo:S.p.signIdx,ini:W.prof.ini,fim:W.prof.fim,duro:[],bom:[],votos:{},semRevolucao:!R};
  const angulos=(asc,mc)=>({asc,dsc:n360(asc+180),mc,ic:n360(mc+180)});
  const angN=angulos(NATAL.asc,NATAL.mc), r=R?R.chart.pts:null, angR=R?angulos(R.ascLon,R.chart.mc):null;
  const perto=(l,G)=>Object.keys(G).map(k=>[k,adiff(l,G[k])]).filter(x=>x[1]<=3).sort((x,y)=>x[1]-y[1])[0];
  const contato=(x,y,L)=>L.map(a=>[a,Math.abs(adiff(x,y)-a)]).filter(z=>z[1]<=3).sort((p,q)=>p[1]-q[1])[0];

  /* ---- a parte difícil: um item por planeta, para o mesmo Saturno contar uma vez ---- */
  if(R)['saturn','mars'].forEach(m=>{ if(m===A)return;
    const no=perto(r[m].lon,angN), sob=perto(N[m].lon,angR), ap=contato(r[m].lon,N[A].lon,[0,90,180]);
    const tr=m==='saturn'?jzSaturno(N[A].lon,+R.start,+(R.end||W.prof.fim)):[];
    if(!no&&!sob&&!ap&&!tr.length)return;
    J.duro.push({k:m,no,sob,ap,tr,orb:Math.min(no?no[1]:9,sob?sob[1]:9,ap?ap[1]:9,tr.length?1.5:9),deb:digProprias(m,r[m].lon,false).find(x=>x==='exílio'||x==='queda')||''}); });
  const dN=digProprias(A,N[A].lon,diu), rDia=R?n360(r.sun.lon-R.ascLon)>=180:false, dR=R?digProprias(A,r[A].lon,rDia):[];
  const fraco=x=>x.find(y=>y==='exílio'||y==='queda')||'', digno=x=>x.find(y=>['domicílio','exaltação','triplicidade'].includes(y))||'';
  const comb=R&&A!=='sun'?adiff(r[A].lon,r.sun.lon):99, eComb=comb>=LUZ_LIM.cazimi&&comb<LUZ_LIM.combusto;
  const eRetro=!!(R&&r[A].retro);
  if(fraco(dN)||fraco(dR)||eComb||eRetro)J.duro.push({k:A,proprio:true,natal:fraco(dN),rs:fraco(dR),comb:eComb,retro:eRetro,orb:fraco(dN)?2:4});
  J.duro.sort((a,b)=>a.orb-b.orb);

  /* ---- os atenuantes ---- */
  [[F,'os seus anos',W.fird.fim],[S.sk,'a fase',W.sub.fim]].forEach(([k,oq,ate])=>{ if(!k||k===A||!N[k]||J.bom.some(x=>x.t==='recepcao'))return;
    const m=recepcaoMutua(A,k,ctx.pts,diu); if(m&&m.peso==='forte')J.bom.push({t:'recepcao',com:k,oq,ate,m}); });
  if(R){const g=perto(N[A].lon,angR); if(g)J.bom.push({t:'angulo',ang:g[0],orb:g[1]});}
  if(digno(dN))J.bom.push({t:'natal',dig:digno(dN),fraco:fraco(dN)});
  const H=SIGN_RULER[signOf(N[A].lon)]; if(H!==A&&jzVe(N[A].lon,N[H].lon))J.bom.push({t:'hospede',de:H});
  if(R)['jupiter','venus'].forEach(m=>{ if(m===A)return; const g=perto(r[m].lon,angN), a=contato(r[m].lon,N[A].lon,[0,60,120]);
    if(g)J.bom.push({t:'benefico',k:m,ang:g[0],orb:g[1]}); else if(a)J.bom.push({t:'benefico',k:m,asp:a[0],orb:a[1]}); });
  /* o Sol volta sempre ao mesmo signo: a dignidade dele não é notícia do ano */
  if(digno(dR)&&A!=='sun'&&!(digno(dN)&&signOf(r[A].lon)===signOf(N[A].lon)))J.bom.push({t:'rs',dig:digno(dR)});

  /* ---- os votos de assunto ---- */
  const voto=(txt,L)=>{const u=[...new Set(L)]; u.forEach(x=>{(J.votos[x]=J.votos[x]||{n:0,quem:[]}).n+=1/u.length; J.votos[x].quem.push({txt,meio:u.length>1});});};
  const pos=(k,l)=>{const u=jzCasas(l);return u.length>1?', no fim da casa '+u[0]+' e a '+jzFalta(l,u[1])+' da '+u[1]:'';};
  voto('é a casa do ano, '+SIGNS[S.p.signIdx]+' por signos inteiros',[h]);
  J.noSigno=JZ_PL.filter(k=>k!==A&&N[k]&&signOf(N[k].lon)===S.p.signIdx);
  J.noSigno.forEach(k=>voto(ltPl(k)+' nasceu no signo do ano e mora aqui'+pos(k,N[k].lon),jzCasas(N[k].lon)));
  voto(ltPl(A)+', regente do ano, mora aqui'+pos(A,N[A].lon),jzCasas(N[A].lon));
  if(R){ voto('na revolução, '+ltPl(A)+' cai aqui'+pos(A,r[A].lon),jzCasas(r[A].lon));
    voto('o Ascendente da revolução cai aqui'+pos(0,R.ascLon),jzCasas(R.ascLon));
    voto('na revolução, '+ltPl(R.ascRuler)+', regente desse Ascendente, cai aqui'+pos(0,r[R.ascRuler].lon),jzCasas(r[R.ascRuler].lon)); }
  const usados=[A].concat(J.noSigno);
  [[F,'os seus anos'],[S.sk,'a fase']].forEach(([k,q])=>{ if(!k||!N[k])return;
    const rege=ruledHouses(k), mora=usados.includes(k)?[]:jzCasas(N[k].lon);
    rege.filter(x=>J.votos[x]).forEach(x=>{J.votos[x].n+=1;J.votos[x].quem.push({txt:ltPl(k)+', que conduz '+q+', rege esta casa'});});
    mora.filter(x=>J.votos[x]&&!rege.includes(x)).forEach(x=>{J.votos[x].n+=1/mora.length;J.votos[x].quem.push({txt:ltPl(k)+', que conduz '+q+', mora aqui',meio:mora.length>1});}); });
  J.fortes=Object.keys(J.votos).map(Number).filter(x=>J.votos[x].n>=2).sort((a,b)=>J.votos[b].n-J.votos[a].n||a-b);
  /* para onde o assunto do ano vai: a casa mais votada que não é a própria */
  const outras=J.fortes.filter(x=>x!==h); J.para=outras[0]||null;
  J.centro=J.fortes[0]===h&&(!J.para||J.votos[h].n>J.votos[J.para].n);
  /* empate, ou meio voto de diferença: o título diz os dois, e não decide sozinho */
  const n=x=>J.votos[x].n; J.segundo=null;
  if(J.centro){ if(J.para&&n(h)-n(J.para)<=.5)J.segundo=J.para; }
  else if(outras.length>1&&n(outras[0])-n(outras[1])<=.5)J.segundo=outras[1];
  J.igual=!!J.segundo&&n(J.segundo)===(J.centro?n(h):n(J.para));
  J.perto=J.segundo?Object.keys(J.votos).filter(x=>+x!==h&&n(x)>=n(J.segundo)&&+x!==+J.para&&+x!==+J.segundo).map(Number):[];
  return (JZ_CACHE[ck]=J);
}
function jzFalta(l,casa){const g=n360(NATAL.cusps[casa-1]-l), m=Math.round(g*60); return Math.floor(m/60)+'°'+String(m%60).padStart(2,'0')+'′ da cúspide'.replace(' da cúspide','');}

/* ---------- a frase do ano (até uns vinte termos) ---------- */
const jzVigente=(J,d)=>+(d||new Date())>=+J.ini&&+(d||new Date())<+J.fim;
/* "mexer com dinheiro ou com a casa e a família": o verbo repetido some */
function jzVai(J){
  const a=jzTab(J,'vai',J.para), b=J.segundo&&jzTab(J,'vai',J.segundo); if(!b)return a;
  const v=a.split(' ')[0]+' ', v2=a.split(' ').slice(0,2).join(' ')+' ';
  return a+(/ ou /.test(a)?', ou ':' ou ')+(b.startsWith(v2)?b.slice(v.length):b.startsWith(v)?b.slice(v.length):b);
}
function juizoFrase(J,hoje){
  const s=jzTab(J,'suj',J.casa), n=J.S.idade, q=jzVigente(J,hoje)?'Este ano, ':n<1?'No primeiro ano de vida, ':n===1?'Com 1 ano, ':'Aos '+n+' anos, ';
  if(J.centro||!J.para)return [q,s,' tende a ','ocupar o centro'+(J.segundo?' e a '+jzTab(J,'vai',J.segundo):'')];
  return [q,s,' tende a ',jzVai(J)];
}
/* a cor fica só no fim, que é o que muda de um ano para o outro */
const juizoFraseHTML=(J,hoje)=>{const f=juizoFrase(J,hoje);return '<span data-jz>'+f[0]+f[1]+f[2]+'<em>'+f[3]+'</em>.</span>';};
/* o próximo prazo do aperto de Saturno, se ainda houver */
function jzPrazo(J,d){const D=J.duro.find(x=>x.k==='saturn'&&x.tr&&x.tr.length); if(!D)return null;
  const f=D.tr.filter(x=>x.t>+d); return f.length?{t:f[f.length-1].t,resta:f.length,todas:D.tr}:{passou:D.tr[D.tr.length-1].t,todas:D.tr};}

/* ---------- o texto ---------- */
function juizoTexto(J,d){
  d=d||new Date(); const r=J.R?J.R.chart.pts:null, A=J.A, ela=k=>k==='moon'||k==='venus', P=[];
  const vale=jzVigente(J), aniv=vale?'No seu último aniversário':'No aniversário de '+(J.R?J.R.start.getUTCFullYear():''), noAniv=vale?'No aniversário':aniv;
  const an=g=>JZ_ANG[g], grau=o=>o<0.75?'em cima':'a '+Math.round(o)+'°';
  /* 1 · a parte difícil, até duas */
  const D=J.duro.slice(0,2), f1=[];
  D.forEach((x,i)=>{ const k=x.k, Pk=cap1(ltPl(k));
    if(x.proprio){ const t=[];
      if(x.natal)t.push(x.natal==='queda'?'nasceu no signo em que perde força (a queda '+(ela(k)?'dela':'dele')+')':'nasceu no signo em que fica sem ferramenta (exílio)');
      else if(x.rs)t.push('estava, '+(vale?'no aniversário':'no aniversário daquele ano')+', '+(x.rs==='queda'?'no signo em que perde força (queda)':'no signo em que fica sem ferramenta (exílio)'));
      if(x.comb)t.push((t.length?'':'estava, no aniversário, ')+'escondid'+(ela(k)?'a':'o')+' pela luz do Sol (combust'+(ela(k)?'a':'o')+')');
      if(x.retro&&t.length<2)t.push((t.length?'':'estava, no aniversário, ')+'andando para trás no céu (retrógrad'+(ela(k)?'a':'o')+')');
      f1.push(Pk+', regente do seu ano, '+t.slice(0,2).join(' e ')+': '+(x.retro&&!x.natal?'o que parecia resolvido tende a ser revisto.':'o resultado tende a vir tarde, ou por caminho indireto.')); return; }
    const deb=x.deb?', no signo em que '+(x.deb==='queda'?'perde força':'fica sem ferramenta')+' ('+SIGNS[signOf(r[k].lon)]+', '+(x.deb==='queda'?'a queda':'o exílio')+' dele)':'';
    if(x.no)f1.push((i?'Também ali, ':aniv+', ')+ltPl(k)+' estava '+grau(x.no[1])+' '+an(x.no[0])[1]+' ('+jzCedo(J,an(x.no[0])[2])+')'+deb+': '+jzCedo(J,JZ_PESO[k][x.no[0]])+'.');
    else if(x.sob)f1.push(aniv+', '+an(x.sob[0])[0]+' caiu em cima do seu '+PT_NAME[k]+' de nascimento: '+jzCedo(J,JZ_PESO[k][x.sob[0]])+'.');
    if(x.ap||x.tr.length){ const o=x.no||x.sob?'Ele':cap1(ltPl(k)), c=jzTab(J,'coisa',J.casa);
      f1.push(k==='saturn'?o+' aperta '+ltPl(A)+', regente do seu ano: '+c+' tendem a demorar.':o+' fere '+ltPl(A)+', regente do seu ano: '+c+' tendem a vir com pressa e atrito.');
      const pz=x.tr.length?jzPrazo(J,d):null;
      if(pz)f1.push(pz.passou?'O último aperto exato foi em '+jzData(pz.passou)+': dali em diante, afrouxa.':pz.resta>1?'O aperto volta a ficar exato '+pz.resta+' vezes; a última, em '+jzData(pz.t)+'.':'O aperto fica exato em '+jzData(pz.t)+(pz.todas.length>1?', pela última vez.':'.')); }
  });
  if(f1.length)P.push({rot:'A parte difícil',txt:'Comecemos pela parte difícil. '+f1.join(' ')});
  /* 2 · os atenuantes, até dois */
  const f2=J.bom.slice(0,2).map((x,i)=>{ const oa=ela(A)?'a':'o', disse=i&&['natal','hospede','recepcao','rs'].includes(J.bom[0].t);
    const PA=disse&&x.t!=='recepcao'?(ela(A)?'Ela':'Ele'):cap1(ltPl(A));
    if(x.t==='recepcao'){ /* cada um no signo do outro, dito por extenso */
      const onde=(p,dono,dig)=>'está em '+SIGNS[signOf(NATAL.pts[p].lon)]+', '+(dig==='domicílio'?'signo '+ltDe(dono):'onde '+ltPl(dono)+' é honrad'+(ela(dono)?'a':'o'));
      return cap1(ltPl(x.com))+', que conduz '+x.oq+' até '+jzAno(x.ate)+', '+onde(x.com,A,x.m.a.dig)+'. '+cap1(ltPl(A))+' '+onde(A,x.com,x.m.b.dig)+' (recepção mútua): '
        +(ela(A)&&ela(x.com)?'uma ampara a outra.':'um ampara o outro.'); }
    if(x.t==='angulo')return noAniv+', '+an(x.ang)[0]+' caiu em cima '+({sun:'do seu Sol',moon:'da sua Lua',venus:'da sua Vênus'}[A]||'do seu '+PT_NAME[A])+' de nascimento: '+(ela(A)?'ela':'ele')+' ganha força neste ano.';
    if(x.t==='natal')return PA+(x.dig==='domicílio'?' mora no próprio signo (domicílio): tem meios para entregar.':x.dig==='exaltação'?' mora no signo em que é honrad'+(ela(A)?'a':'o')+' (exaltação): tem meios para entregar.':(x.fraco?' tem, ainda assim, algum chão no signo onde está (triplicidade).':' tem apoio de fundo no signo onde está (triplicidade).'));
    if(x.t==='hospede')return PA+' mora em '+SIGNS[signOf(NATAL.pts[A].lon)]+', signo '+ltDe(x.de)+', que faz aspecto com '+(ela(A)?'ela':'ele')+': há quem '+oa+' ampare.';
    if(x.t==='benefico')return x.ang?noAniv+', '+ltPl(x.k)+' estava '+grau(x.orb)+' '+an(x.ang)[1]+': '+jzCedo(J,JZ_BEM[x.k][x.ang])+'.':noAniv+', '+ltPl(x.k)+' fazia bom contato com '+({sun:'o seu Sol',moon:'a sua Lua',venus:'a sua Vênus'}[A]||'o seu '+PT_NAME[A])+': as portas tendem a se abrir com menos esforço.';
    return noAniv+', '+ltPl(A)+' estava '+(x.dig==='domicílio'?'no próprio signo':x.dig==='exaltação'?'no signo em que é honrad'+(ela(A)?'a':'o'):'com algum apoio no signo')+' ('+x.dig+').'; });
  if(f2.length)P.push({rot:'O que atenua',txt:(f1.length?'Consideremos os atenuantes. ':'')+f2.join(' ')});
  /* 3 · logo */
  let t='Logo: '+jzTab(J,'suj',J.casa)+' ';
  if(J.centro||!J.para)t+='tende a ocupar o centro do ano.'+(J.para?' Tende também a '+jzTab(J,'vai',J.para)+'.':'');
  else t+='tende a '+jzVai(J)+'.'+(J.segundo?' Os dois caminhos têm '+(J.igual?'a mesma força':'quase a mesma força')+(J.perto.length?', com '+ltLista(J.perto.map(x=>jzTab(J,'curto',x)))+' logo atrás':'')+': falta um testemunho para decidir.':'');
  const W=tlWindows(J.S);
  if(J.S.sk&&W.sub.fim&&+W.sub.fim>+d&&jzData(W.sub.fim)===jzData(J.fim))t+=' '+cap1(ltPl(J.S.sk))+' conduz a fase até o fim do ano, em '+jzData(J.fim)+'.';
  else if(J.S.sk&&W.sub.fim&&+W.sub.fim<+J.fim&&+W.sub.fim>+d){ const nf=firdAt(ageAt(new Date(+W.sub.fim+DAY))), nx=nf.subKey||nf.majorKey;
    t+=' '+cap1(ltPl(J.S.sk))+' conduz a fase até '+jzData(W.sub.fim)+'. Depois, '+(!NATAL.pts[nx]?'vem um período curto, de nodo, e o ano fecha em '+jzData(J.fim)+'.':nx===A?ltPl(A)+' rege o ano e a fase, até '+jzData(J.fim)+': é quando a resposta tende a vir.':'quem conduz é '+ltPl(nx)+', e o ano fecha em '+jzData(J.fim)+'.'); }
  else t+=' O ano fecha em '+jzData(J.fim)+'.';
  P.push({rot:'Logo',txt:t});
  return P;
}
const jzAno=t=>+t-Date.now()>400*DAY?String(new Date(t).getUTCFullYear()):jzData(t);

/* ---------- os testemunhos, por casa ---------- */
function juizoTestemunhos(J){
  const tec=modoTecnico(), n=v=>(Math.round(v*10)/10).toLocaleString('pt-BR');
  return '<ul class="jz-t">'+J.fortes.map(x=>'<li><b>Casa '+x+', '+jzTab(J,'curto',x)+(tec?' <i>'+n(J.votos[x].n)+' votos</i>':'')+'</b>'
    +'<ul>'+J.votos[x].quem.map(q=>'<li>'+cap1(q.txt)+(tec&&q.meio?' <i>(meio voto)</i>':'')+'.</li>').join('')+'</ul></li>').join('')+'</ul>'
    +(J.fortes.length?'':'<p>Só a casa do ano fala: nenhuma outra junta dois testemunhos.</p>')
    +(J.outra?'<p>Nesta idade as escolas divergem: aqui quem conduz os anos é '+(ltPl(J.F)||'o nodo')+'; com os nodos '+(escola('nodos')==='fim'?'entre Marte e o Sol':'no fim')+', seria '+(NATAL.pts[J.outra]?ltPl(J.outra):'um nodo')+'. Troca-se em Ajustes.</p>':'')
    +(J.semRevolucao?'<p>Sem lugar de nascimento não há revolução: o juízo ficou sem ela.</p>':'')
    +'<p class="hj-nota">Só entram as casas com dois testemunhos ou mais. Quando um ponto está a menos de 5° da casa seguinte, ele fala pelas duas.</p>';
}

/* ============================================================
   A FRASE DO DIA
   O trânsito é gatilho, não testemunho (Döşer, p. 8): só conta o que fica
   exato hoje sobre quem já conduz o ano (regente do ano, da fase e dos
   anos) ou sobre um ângulo. Planeta lento pesa mais que rápido, e a Lua
   dá a hora.
   ============================================================ */
const JZ_VERBO={0:'passa por',60:'apoia',120:'apoia',90:'aperta',180:'aperta'};
const JZ_ASP={0:'conjunção',60:'sextil',90:'quadratura',120:'trígono',180:'oposição'};
const JZ_LENTO={saturn:3,jupiter:3,mars:3,sun:2,venus:2,mercury:2,moon:1};
const jzHora=t=>{const p=new Date(t+fusoOffsetMs(fusoDoMapa()||'UTC',t));return p.getUTCHours()+'h'+String(p.getUTCMinutes()).padStart(2,'0');};
function jzAlvos(J){
  /* um planeta pode ter mais de um papel: "que rege o ano e conduz a fase" */
  const o=[], add=(k,papel,lon,coisa,peso)=>{const j=o.find(x=>x.k===k); if(j){j.papel+=' e '+(/conduz/.test(j.papel)?papel.replace('conduz ',''):papel);return;} o.push({k,papel,lon,coisa,peso});};
  const N=NATAL.pts;
  add(J.A,'rege o ano',N[J.A].lon,JZ_COISA[J.casa],3);
  if(J.S.sk&&N[J.S.sk])add(J.S.sk,'conduz a fase',N[J.S.sk].lon,JZ_COISA[N[J.S.sk].h],2);
  if(N[J.F])add(J.F,'conduz os seus anos',N[J.F].lon,JZ_COISA[N[J.F].h],1);
  o.push({k:'asc',lon:NATAL.asc,coisa:JZ_COISA[1],peso:2},{k:'mc',lon:NATAL.mc,coisa:JZ_COISA[10],peso:2});
  return o;
}
/* contatos exatos entre dois instantes */
function jzExatos(J,ini,fim){
  const out=[], alvos=jzAlvos(J), n=8, h=(fim-ini)/n;
  JZ_PL.forEach(T=>{ const L=[]; for(let i=0;i<=n;i++)L.push(geoLon(T,new Date(ini+i*h)));
    alvos.forEach(a=>[0,60,90,120,180].forEach(g=>(g===0||g===180?[1]:[1,-1]).forEach(s=>{
      const f=l=>wrap180(l-a.lon-s*g);
      for(let i=0;i<n;i++){ let x=f(L[i]),y=f(L[i+1]); if((x<=0)===(y<=0)||Math.abs(x-y)>20)continue;
        let t0=ini+i*h,t1=t0+h; for(let j=0;j<24;j++){const m=(t0+t1)/2,v=f(geoLon(T,new Date(m))); if((v<=0)===(x<=0)){t0=m;x=v;}else t1=m;}
        out.push({T,a,g,t:(t0+t1)/2,peso:JZ_LENTO[T]*10+a.peso}); }
    })));});
  return out.sort((p,q)=>q.peso-p.peso||p.t-q.t);
}
const jzCanto=x=>(x.a.k==='asc'||x.a.k==='mc')&&(x.g===0||x.g===180);
/* a Lua troca de casa no meio do dia: a frase diz a hora, e não depende de quando se abre o app */
function jzLuaDoDia(ini,fim){
  const casa=t=>houseByRule(geoLon('moon',new Date(t)),NATAL.cusps), H=3600000, a=casa(ini+6*H);
  for(let t=ini+6*H;t<fim-2*H;t+=H){ if(casa(t+H)===a)continue;
    let x=t,y=t+H; while(y-x>30000){const m=(x+y)/2; if(casa(m)===a)x=m;else y=m;} return {casa:a,muda:{t:y,casa:casa(y+30000)}}; }
  return {casa:a,muda:null};
}
let JZ_DIA={};
function juizoDoDia(d){
  const J=juizoDoAno(d); if(!J)return null;
  const dia=diaLocal(+d), ck=pvFingerprint()+'§'+dia+'§'+J.S.sk+'§'+J.casa; if(JZ_DIA[ck])return JZ_DIA[ck];
  const lim=limitesDoDiaLocal(dia), ini=lim.ini, D={dia,J,L:jzExatos(J,ini,lim.fim),lua:jzLuaDoDia(ini,lim.fim)};
  /* o mesmo minuto conta uma vez: chegar ao Fundo do Céu já é a quadratura ao Ascendente */
  D.L=D.L.filter(x=>!(!jzCanto(x)&&(x.a.k==='asc'||x.a.k==='mc')&&D.L.some(y=>y!==x&&y.T===x.T&&jzCanto(y)&&Math.abs(y.t-x.t)<20*60000)));
  if(!D.L.length)for(let i=1;i<6&&!D.prox;i++)D.prox=jzExatos(J,ini+i*DAY,ini+(i+1)*DAY)[0]||null;
  return (JZ_DIA[ck]=D);
}
/* "a Lua apoia o seu Mercúrio, que rege o ano". No ângulo oposto, diz o nome do lugar a que se chega */
function jzContato(x,tec){
  const L=x.a.k==='asc'?(x.g===180?'dsc':'asc'):x.a.k==='mc'?(x.g===180?'ic':'mc'):'';
  if(jzCanto(x))return [ltPl(x.T)+' chega ao ',JZ_ANG[L][0].replace(/^o /,''),' ('+JZ_ANG[L][2]+')'+(tec?', em '+JZ_ASP[x.g]:'')];
  const por=k=>k==='moon'||k==='venus'?'pela sua ':'pelo seu ';
  if(x.g===0)return [ltPl(x.T)+' passa '+por(x.a.k).slice(0,5),por(x.a.k).slice(5)+PT_NAME[x.a.k],', que '+x.a.papel+(tec?' (conjunção)':'')];
  /* "o seu Mercúrio": é o do nascimento, e não o que está hoje no céu */
  const alvo=x.a.k==='asc'?'o seu Ascendente':x.a.k==='mc'?'o seu Meio do Céu':(x.a.k==='moon'||x.a.k==='venus'?'a sua ':'o seu ')+PT_NAME[x.a.k]+', que '+x.a.papel;
  const [quem,papel]=alvo.split(', que ');
  return [ltPl(x.T)+' '+JZ_VERBO[x.g]+' ',quem,(papel?', que '+papel:'')+(tec?' ('+JZ_ASP[x.g]+')':'')];
}
const JZ_LUA={1:'tende a pedir atenção ao corpo',2:'tende a girar em torno de dinheiro',3:'tende a encher de conversa e recado',4:'tende a puxar para casa',5:'tende a pedir prazer e criação',
  6:'tende à rotina e ao trabalho',7:'tende a girar em torno dos outros',8:'tende a mexer com contas e pendências',9:'tende a pedir estudo ou viagem',10:'tende a expor o seu trabalho',11:'tende a reunir gente',12:'tende a pedir recolhimento'};
function juizoDiaHTML(D){
  const tec=modoTecnico(), x=D.L[0], M=D.lua, lua=M.muda?'Às '+jzHora(M.muda.t)+' a Lua entra na sua casa '+M.muda.casa+': dali em diante, o dia '+JZ_LUA[M.muda.casa]+'.'
    :'A Lua está na sua casa '+M.casa+': o dia '+JZ_LUA[M.casa]+'.';
  /* dia sem contato: quem abre a tela é o ano, e isto vira a linha de baixo */
  if(!x)return {t:'',p:'Hoje nada toca quem conduz o seu ano. '+lua+(D.prox?' O próximo contato é '+jzQuando(D.prox.t)+', às '+jzHora(D.prox.t)+'.':''),mais:[]};
  const c=jzContato(x,tec), canto=jzCanto(x), tom=x.g===0||canto?' tendem a vir à tona':JZ_VERBO[x.g]==='apoia'?' tendem a andar com menos esforço':' tendem a pedir paciência';
  const coisa=canto&&x.g===180?jzTab(D.J,'coisa',x.a.k==='asc'?7:4):x.a.coisa;
  return {t:'Hoje, às '+jzHora(x.t)+', '+c[0]+'<em>'+c[1]+'</em>'+(canto?'':c[2])+'.',p:cap1(coisa)+tom+'. '+lua,
    mais:D.L.slice(1,4).sort((p,q)=>p.t-q.t).map(y=>({h:jzHora(y.t),txt:cap1(jzContato(y,tec).join(''))}))};
}
const jzQuando=t=>diaLocal(t)===diaLocal(Date.now()+DAY)?'amanhã':'em '+jzData(t);
