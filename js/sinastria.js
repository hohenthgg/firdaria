/* ============================================================
   SINASTRIA.JS — quadro comparativo entre duas natividades.
   Cada planeta é lido pelo que administra no próprio mapa e,
   só então, pelo campo em que incide no mapa do outro.
   ============================================================ */
let SINB=null;                       // mapa da Pessoa B (leve, não mexe nos globais)

/* ---------------- construção do mapa B ---------------- */
function sinBuild(parsed,birthISO,name,place){
  const faltam=[]; parsed.cusps.forEach((c,i)=>{if(c==null)faltam.push(i+1);});
  if(parsed.asc==null)faltam.push(1);
  if(faltam.length)throw new Error('cúspides ausentes no mapa B (casas '+[...new Set(faltam)].join(', ')+')');
  const cusps=parsed.cusps.slice(), asc=parsed.asc, mc=parsed.mc!=null?parsed.mc:cusps[9];
  const rulers={}; for(let h=1;h<=12;h++)rulers[h]=SIGN_RULER[signOf(cusps[h-1])];
  const sunL=parsed.pts.sun?parsed.pts.sun.lon:0;
  /* a seita do mapa B pelo mesmo critério geométrico do mapa A */
  const diurno=parsed.pts.sun?(n360(parsed.pts.sun.lon-asc)>=180):false;
  const pts={};
  ['sun','moon','mercury','venus','mars','jupiter','saturn'].forEach(k=>{
    const p=parsed.pts[k]; if(!p)return;
    const d=dignityOf(k,p.lon,!!p.retro,sunL,diurno);
    pts[k]={lon:p.lon,retro:!!p.retro,h:houseByRule(p.lon,cusps),dig:d.tags.join(' · '),pontos:d.pts};
  });
  return {name:nomeLimpo(name)||'Pessoa B',birth:birthISO||null,place:place||null,asc,mc,cusps,pts,rulers,diurno};
}
function sinSave(st){return guardaGravar('agx_sinB',JSON.stringify(st));}
function sinLoad(){
  try{
    const st=guardaLer('agx_sinB',null,v=>typeof v.text==='string'); if(!st)return null;
    const parsed=parseChartText(st.text); if(!parsed.ok)return null;
    return sinBuild(parsed,st.birth,st.name,st.place);
  }catch(e){console.error('sinastria B',e);return null;}
}
/* o mapa A é o NATAL vigente, adaptado à mesma interface leve */
function sinA(){
  if(typeof NATAL==='undefined'||!NATAL)return null;
  const pts={};
  ['sun','moon','mercury','venus','mars','jupiter','saturn'].forEach(k=>{
    const p=NATAL.pts[k]; if(p)pts[k]={lon:p.lon,retro:!!p.retro,h:p.h,dig:p.dig||''};});
  return {name:(NATAL.meta&&NATAL.meta.name)||'Pessoa A',
    birth:new Date(BIRTH).toISOString().slice(0,10),
    asc:NATAL.asc,mc:NATAL.mc,cusps:NATAL.cusps,pts,rulers:NATAL.rulers};
}


/* ============================================================
   DOIS MAPAS, TRÊS LEITURAS
     1 os contatos entre os dois mapas: todo planeta de um com todo
       planeta e ângulo do outro (antes o app só comparava o planeta
       com o seu homônimo: o Sol de um nunca encontrava a Lua do outro)
     2 a roda: o mesmo planeta nos dois mapas, e em que casa do outro
       cada um cai
     3 por extenso, o planeta escolhido: o que rege no mapa de origem e
       o que toca no mapa do outro
   O aspecto diz a FORMA do encontro, nunca se a relação é boa ou má.
   ============================================================ */
const SIN_PL=['sun','moon','mercury','venus','mars','jupiter','saturn'];
/* do que cada ponto fala num encontro */
const SIN_DE={sun:['o rumo','m'],moon:['o humor','m'],mercury:['a fala','f'],venus:['o afeto','m'],mars:['o ímpeto','m'],
  jupiter:['a confiança','f'],saturn:['a cobrança','f'],asc:['o jeito de chegar','m'],mc:['a carreira','f']};
const SIN_LACO={0:f=>'tendem a andar junt'+f,60:()=>'tendem a se ajudar',120:()=>'tendem a se entender sem esforço',
  90:()=>'tendem a se atritar',180:()=>'tendem a ficar em lados opostos'};
const SIN_PESO={sun:1,moon:1,asc:1,venus:.9,mars:.85,saturn:.8,mercury:.75,jupiter:.75,mc:.6};
const SIN_ORBE=3;
/* as casas: como sujeito, e como o que é tocado no mapa do outro */
const SIN_SUJ={1:'o jeito de ser',2:'o dinheiro',3:'a conversa e os estudos',4:'a casa',5:'o romance e a criação',6:'a rotina e o trabalho',
  7:'o casamento e as sociedades',8:'as dívidas e as heranças',9:'a fé e as viagens',10:'a carreira',11:'os amigos',12:'o recolhimento'};
const SIN_TOCA={1:n=>'o corpo e o jeito de '+n,2:n=>'o dinheiro de '+n,3:n=>'a conversa e os estudos de '+n,4:n=>'a casa e a família de '+n,
  5:n=>'o romance, os filhos e a criação de '+n,6:n=>'a rotina e o trabalho de '+n,7:n=>'o casamento e as sociedades de '+n,
  8:n=>'as dívidas e o dinheiro que '+n+' divide com alguém',9:n=>'a fé, os estudos longos e as viagens de '+n,10:n=>'a carreira de '+n,
  11:n=>'os amigos de '+n,12:n=>'o que '+n+' guarda para si'};
const sinNm=k=>k==='asc'?'Ascendente':k==='mc'?'Meio do Céu':PT_NAME[k];
const sinGl=k=>k==='asc'?'<b>Asc</b>':k==='mc'?'<b>MC</b>':PT_GLYPH[k]+'︎';

function sinContatos(M){
  const de=C=>SIN_PL.filter(k=>C.pts[k]).map(k=>[k,C.pts[k].lon]).concat([['asc',C.asc],['mc',C.mc]]), L=[];
  de(M.A).forEach(([a,la])=>de(M.B).forEach(([b,lb])=>{
    if((a==='asc'||a==='mc')&&(b==='asc'||b==='mc'))return;
    const x=aspectBetween(la,lb); if(!x||x.orb>SIN_ORBE)return;
    L.push({a,b,x,peso:SIN_PESO[a]*SIN_PESO[b]*(1-x.orb/(2*SIN_ORBE))}); }));
  return L.sort((p,q)=>q.peso-p.peso);
}
function sinFrase(c,M){
  const A=SIN_DE[c.a],B=SIN_DE[c.b];
  return [cap1(A[0])+' de '+M.A.name+' e '+B[0]+' de '+M.B.name, SIN_LACO[c.x.ang](A[1]==='f'&&B[1]==='f'?'as':'os')];
}

let SIN_OPEN=null, SIN_FILT='todas';
/* tudo o que o app sabe sobre o mesmo planeta nos dois mapas */
function sinPar(M,k){
  const pA=M.A.pts[k], pB=M.B.pts[k];
  if(!pA&&!pB)return null;
  const hAB=pA?houseByRule(pA.lon,M.B.cusps):null, hBA=pB?houseByRule(pB.lon,M.A.cusps):null;
  const a=(pA&&pB)?aspectBetween(pA.lon,pB.lon):null;
  return {k,pA,pB,hAB,hBA,a,nat:!a?'neutra':(a.cls==='tens'?'tensao':'harmonia'),orb:a?a.orb:99};
}
function sinPares(M){return SIN_PL.map(k=>sinPar(M,k)).filter(Boolean);}
function sinFiltra(P){
  if(SIN_FILT==='harmonias')return P.filter(x=>x.nat==='harmonia');
  if(SIN_FILT==='tensoes')return P.filter(x=>x.nat==='tensao');
  if(SIN_FILT==='fortes')return P.slice().sort((a,b)=>a.orb-b.orb).slice(0,3);
  return P;
}
/* há sempre um planeta aberto: o escolhido ou, sem escolha, o de contato mais fechado */
const sinAberto=M=>SIN_OPEN||(sinPares(M).slice().sort((a,b)=>a.orb-b.orb)[0]||{k:'sun'}).k;
/* onde cada coisa fica, em % do palco. No celular as duas pessoas sobem para
   o topo, para nenhum planeta passar por cima dos nomes */
const sinGeo=()=>document.body.classList.contains('is-mobile')
  ?{A:[25,12],B:[75,12],c:[50,61],r:[37,28]}:{A:[10,50],B:[90,50],c:[50,49],r:[22,36]};
function sinPalcoHTML(M){
  const P=sinPares(M), vis=sinFiltra(P).map(x=>x.k), aberto=sinAberto(M), G=sinGeo(), n=P.length;
  let linhas='', nos='';
  P.forEach((x,i)=>{
    const th=i*(360/n)*Math.PI/180, px=G.c[0]+G.r[0]*Math.sin(th), py=G.c[1]-G.r[1]*Math.cos(th);
    const cls=' '+x.nat+(aberto===x.k?' on':'')+(vis.includes(x.k)?'':' dim');
    const liga=(p,q)=>{const m=(p[0]+q[0])/2;return 'M'+p[0]+','+p[1]+' C'+m+','+p[1]+' '+m+','+q[1]+' '+q[0]+','+q[1];};
    linhas+='<path class="syl'+cls+'" d="'+liga(G.A,[px,py])+'"/><path class="syl'+cls+'" d="'+liga([px,py],G.B)+'"/>';
    nos+='<button class="syn'+cls+'" style="left:'+px.toFixed(1)+'%;top:'+py.toFixed(1)+'%" data-syp="'+x.k+'" aria-pressed="'+(aberto===x.k)+'">'
      +'<i>'+PT_GLYPH[x.k]+'︎</i><em>'+PT_NAME[x.k]+'</em></button>';
  });
  const O=sinPar(M,aberto), pes=(l,C,g)=>'<div class="sy-pes" style="left:'+g[0]+'%;top:'+g[1]+'%"><b>'+C.name+'</b><i>Ascendente em '+SIGNS[signOf(C.asc)]+'</i></div>';
  return '<div class="sy-stage"><svg class="sy-links" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+linhas+'</svg>'
    +pes('a',M.A,G.A)+pes('b',M.B,G.B)
    +'<div class="sy-hub" style="left:'+G.c[0]+'%;top:'+G.c[1]+'%">'+(O&&O.a?'<b>'+O.a.gl+'</b><em>'+JZ_ASP[O.a.ang]+'</em><em>'+fmtOrb(O.a.orb)+'</em>':'<em>sem aspecto</em>')+'</div>'
    +nos+'</div>';
}
function sinDetHTML(M){
  const k=sinAberto(M), x=sinPar(M,k); if(!x)return '';
  const via=(de,para,h)=>{
    const p=de.pts[k]; if(!p||!h)return '';
    const R=[]; for(let c=1;c<=12;c++)if(de.rulers[c]===k)R.push(c);
    const suj=lista(R.map(c=>SIN_SUJ[c])), pl=R.length>1||/\se\s|^(os|as)\s/.test(suj);
    return '<section><h4>De '+de.name+' para '+para.name+'</h4><p>'+cap1(ltPl(k))+' de '+de.name
      +(R.length?' rege '+(R.length>1?'as ':'a ')+ltCasas(R)+' e cai':' não rege nenhuma casa e cai')+' na casa '+h+' de '+para.name+'. '
      +(R.length?'Logo: '+suj+' de '+de.name+(pl?' tendem':' tende')+' a mexer com '+SIN_TOCA[h](para.name)+'.'
        :'Logo: '+SIN_DE[k][0]+' de '+de.name+' tende a mexer com '+SIN_TOCA[h](para.name)+'.')+'</p></section>'; };
  const F=x.a?sinFrase({a:k,b:k,x:x.a},M):null;
  return '<div class="sy-det"><h3>'+PT_NAME[k]+' nos dois mapas</h3>'
    +'<p class="sy-asp">'+(F?F[0]+' '+F[1]+'.':'Os dois não formam aspecto: o encontro se dá pela casa em que cada um cai.')+'</p>'
    +via(M.A,M.B,x.hAB)+via(M.B,M.A,x.hBA)+'</div>';
}
function sinContatosHTML(M,L){
  if(!L.length)return '';
  const li=c=>{const F=sinFrase(c,M); return '<li><span class="sy-g" aria-hidden="true">'+sinGl(c.a)+'<i>'+c.x.gl+'</i>'+sinGl(c.b)+'</span>'
    +'<span class="sy-t">'+F[0]+' '+F[1]+'.<em>'+sinNm(c.a)+' de '+M.A.name+', '+JZ_ASP[c.x.ang]+' com '+sinNm(c.b)+' de '+M.B.name+', '+fmtOrb(c.x.orb)+'</em></span></li>';};
  return '<section class="sy-con"><h3>Os contatos entre os dois mapas</h3><ol>'+L.slice(0,6).map(li).join('')+'</ol>'
    +(L.length>6?'<details class="dob"><summary>Ver os outros '+(L.length-6)+' contatos</summary><ol>'+L.slice(6).map(li).join('')+'</ol></details>':'')
    +'<p class="hj-nota">Só entram contatos até 3° do exato, do mais forte ao mais fraco: Sol, Lua e Ascendente pesam mais.</p></section>';
}
const SIN_FILTS=[['todas','Todos'],['fortes','Mais fechados'],['tensoes','Em tensão'],['harmonias','Em harmonia']];
function sinQuadroHTML(M){
  const L=sinContatos(M), F=L.length?sinFrase(L[0],M):null;
  return '<p class="tp-lead">'+(F?F[0]+' <em>'+F[1]+'</em>.':'Nenhum planeta de um mapa toca o outro <em>a menos de 3°</em>.')+'</p>'
    +sinContatosHTML(M,L)
    +'<section class="sy-iguais"><div class="sy-head"><h3>O mesmo planeta nos dois mapas</h3><div class="sy-chips">'
      +SIN_FILTS.map(([id,l])=>'<button class="sy-chip'+(SIN_FILT===id?' on':'')+'" data-syf="'+id+'" aria-pressed="'+(SIN_FILT===id)+'">'+l+'</button>').join('')+'</div></div>'
    +'<div class="sy-grid">'+sinPalcoHTML(M)+sinDetHTML(M)+'</div></section>';
}
/* ---------------- render ---------------- */
function renderSin(){
  const el=$('sin-body'); if(!el)return;
  if(typeof NATAL==='undefined'||!NATAL){el.innerHTML=emptyState();return;}
  if(!SINB){
    if(!document.getElementById('eb-form')){el.innerHTML='<p class="tp-lead">Com quem você quer comparar o seu mapa?</p>'+ENTRADA_B.html();ENTRADA_B.ligar();}
    if($('sin-main'))$('sin-main').hidden=true;
    return;
  }
  const A=sinA(); if(!A){el.innerHTML='';return;}
  el.innerHTML='';
  if($('sin-main'))$('sin-main').hidden=false;
  const ar=$('sin-arena');
  if(ar){try{ar.innerHTML=sinQuadroHTML({A,B:SINB});}catch(e){console.error('sin quadro',e);}}
}
let sinCarregarB=()=>{};
function bindSinastria(){
  const w=$('p-sin'); if(!w)return;
  SINB=sinLoad();
  w.addEventListener('click',e=>{
    const f=e.target.closest&&e.target.closest('[data-syf]');
    if(f){SIN_FILT=f.dataset.syf;renderSin();return;}
    const o=e.target.closest&&e.target.closest('[data-syp]');
    if(o){SIN_OPEN=o.dataset.syp;const y=scrollY;renderSin();scrollTo(0,y);const b=w.querySelector('[data-syp="'+SIN_OPEN+'"]');if(b)b.focus({preventScroll:true});}
  });
  const st=$('sin-status');
  const okB=(text,birth,name,place)=>{ try{ sinCarregarB(text,birth,name,place); }catch(err){if(st)st.textContent='erro: '+err.message;} };
  sinCarregarB=(text,birth,name,place)=>{

      const parsed=parseChartText(text);
      if(!parsed.ok)throw new Error(parsed.problems.join('; '));
      SINB=sinBuild(parsed,birth,name,place);
      sinSave({text,birth,name,place});
      if(st)st.textContent='Comparando com '+SINB.name+', Ascendente em '+SIGNS[signOf(SINB.asc)]+'.';
      renderSin();
  };
  const imp=$('sin-imp-run');
  if(imp)imp.onclick=()=>{
    const url=($('sin-imp-url')||{}).value||'';
    const P=parseAspectarianURL(url);
    if(!P.ok){if(st)st.textContent=P.err;return;}
    if(typeof Astronomy==='undefined'){if(st)st.textContent='motor astronômico não carregou.';return;}
    if(st)st.textContent='Calculando o mapa…';
    setTimeout(()=>{
      try{
        const utc=localToUTC(P.date,P.tz);
        const ch=computeChart(utc,P.lat,P.lon);
        okB(chartToText(ch),utc.toISOString(),P.name,{lat:P.lat,lon:P.lon});
      }catch(err){if(st)st.textContent='erro: '+err.message;}
    },30);
  };
  const man=$('sin-man-run');
  if(man)man.onclick=()=>{
    const text=($('sin-man-txt')||{}).value||'', birth=($('sin-man-birth')||{}).value||'';
    const name=($('sin-man-name')||{}).value||'Pessoa B';
    if(!text.trim()){if(st)st.textContent='Cole o mapa da segunda pessoa.';return;}
    okB(text,birth?birth+':00Z':null,name,null);
  };
  const rm=$('sin-clear');
  if(rm)rm.onclick=()=>{SINB=null;try{localStorage.removeItem('agx_sinB');}catch(e){}
    if(st)st.textContent='';renderSin();};
}
