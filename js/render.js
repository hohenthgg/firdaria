/* util: estado vazio */
function emptyState(){return '<div class="card"><div class="kicker">sem mapa carregado</div><p>Informe o mapa natal na aba <b>Dados</b> para o sistema gerar a estrutura interpretativa.</p></div>';}
/* ============================================================
   RENDER.JS — renderização das telas.
   ============================================================ */

const $=id=>document.getElementById(id);
let CURSOR=new Date();            // cursor temporal global
const EVENTS=guardaLer('ag_events',[],Array.isArray).filter(e=>e&&e.d); // eventos pessoais
const EVAL=guardaLer('ag_eval',{},v=>typeof v==='object');          // avaliações retrospectivas


/* ================= MAPA NATAL + camadas + promessas ================= */

function renderNatal(){
  if(typeof renderNatalTab==='function'){try{renderNatalTab();}catch(e){console.error('natal',e);}}
}




/* ---- painel de detalhes (ao clicar num cartão/setor) ---- */
let TP_LAYER=null;
document.addEventListener('click',e=>{
  const close=e.target.closest&&e.target.closest('[data-tpclose]');
  if(close){TP_LAYER=null;if(typeof syncTempo==='function')syncTempo();return;}
  const rv=e.target.closest&&e.target.closest('[data-rev]');
  if(rv){revSetKind(rv.dataset.rev);syncTempo();return;}
  const card=e.target.closest&&e.target.closest('#tempo-exec [data-layer]');
  if(card){TP_LAYER=(TP_LAYER===card.dataset.layer)?null:card.dataset.layer;syncTempo();
    const det=document.getElementById('tempo-detail');if(det&&TP_LAYER)det.scrollIntoView({behavior:'smooth',block:'nearest'});}
});
const fdAnos=f=>{const y=a=>new Date(BIRTH+a*365.2425*DAY).getUTCFullYear(); return 'de '+y(f.from)+' a '+y(f.from+f.len);};
function tempoDetailHTML(layer,d){
  const S=tempoState(d); if(!S)return '';
  const mk=S.mk, sk=S.sk, p=S.p, R=S.rev;
  const sec=(k,v)=>'<div class="td-sec"><span class="td-k">'+k+'</span><span class="td-v">'+v+'</span></div>';
  // as três distinções, sempre separadas
  const tri=k=>{const q=qualidade(k), pp=NATAL.pts[k];
    const cs=h=>'Casa '+h+': '+HOUSE_THEME[h]+'.', N=PT_NAME[k];
    return sec('O que '+ltPl(k)+' rege no seu mapa',ruledHouses(k).map(cs).join('<br>')||'—')
      +sec('Onde está',pp?cs(pp.h)+(pp.hBack?' Está no fim da '+pp.hBack+' e já conta para a '+pp.h+' (regra dos 5°).':''):'—')
      +sec('Em que condição',cap1({boa:'tende a entregar o que promete',condicional:'entrega conforme os apoios que recebe',travada:'tende a pedir mais esforço e mais tempo'}[q.nivel]||'sem avaliação')
        +(q.txt&&q.txt!=='—'?' ('+q.txt.replace(/(?:debilitado|dignificado) \((.*?)\)(?= · |$)/,'$1').replace(/ · /g,', ').replace(/ — /g,', ').replace(/(recebido por [^,]+), recebido$/,'$1').replace(/[☉☽☿♀♂♃♄]/g,g=>PT_NAME[Object.keys(PT_GLYPH).find(x=>PT_GLYPH[x]===g)]||g).replace(/por Lua/,'pela Lua').replace(/por Sol/,'pelo Sol').replace(/de Lua/,'da Lua').replace(/de Sol/,'do Sol')+')':'')+'.');};
  let head,sub,body,tags;
  if(layer==='firdaria'&&PT_NAME[mk]){
    head='Firdária de '+PT_NAME[mk]; sub='A fase grande: '+fdAnos(S.f)+'.'; tags=['firdaria','senhor-do-tempo'];
    body=sec('O assunto da fase',cap1(casasTag(S.rulesMk))+'. Tende a ficar em primeiro plano até o fim da fase.')+tri(mk);
  } else if(layer==='sub'){
    if(!sk){head='Subfirdária de '+(PT_NAME[mk]||S.f.major);sub='A fase curta repete o regente da fase grande.';tags=['firdaria','sub'];
      body=sec('O assunto da fase','O mesmo da fase grande, concentrado.');}
    else{head='Subfirdária de '+PT_NAME[sk];sub='A fase curta, dentro da grande.';tags=['firdaria','sub','aspecto'];
      const rel=relBetween(mk,sk);
      body=sec('O assunto da fase',cap1(casasTag(S.rulesSk))+'. Vem em segundo plano, e mais depressa.')
        +sec('Com o regente da fase grande',cap1(rel.txt.replace(/ — /g,', '))+'.')+tri(sk);}
  } else if(layer==='profeccao'){
    head='Profecção: casa '+p.houseN; sub=(p.sign||'')+' é signo '+ltDe(p.lordKey)+': o ano é '+(p.lordKey==='moon'||p.lordKey==='venus'?'dela':'dele')+'.'; tags=['profeccao','senhor-do-ano'];
    body=sec('Do que o ano trata',cap1(HOUSE_THEME[p.houseN])+'.')
      +tri(p.lordKey);
  } else if(layer==='revolucao'){
    if(!R)return '<div class="tdcard"><button class="td-close" data-tpclose>✕</button><div class="td-h">Revolução</div>'
      +'<div class="td-sub">indisponível</div><div class="td-sec"><span class="td-v">Importe o mapa pelo link para calcular as revoluções.</span></div></div>';
    head='Revolução '+R.label; sub='Onde o ano acontece.'; tags=['revolucao','ascendente','dois-tempos'];
    body=sec('Vale',R.end?'De '+fdate(R.start)+' a '+fdate(R.end)+'.':'Desde '+fdate(R.start)+'.')
      +sec('O palco',cap1(casaTag(R.ascNatalHouse))+': o Ascendente da revolução cai na sua casa '+R.ascNatalHouse+'.')
      +sec('Regente do Ascendente',PT_NAME[R.ascRuler]+(R.ascRulerRevHouse?(', na casa '+R.ascRulerRevHouse+' da revolução'):'')+'.')
      +sec('O que este retorno mostra',cap1(R.K.foco)+'.')
      +sec('O que se repete do natal',R.repeats.slice(0,3).map(r=>PT_NAME[r.a]+' '+r.gl+' '+PT_NAME[r.b]).join(', ')||'Nenhum aspecto.');
  } else return '';
  // promessas ligadas à camada
  const relK=layer==='profeccao'?p.lordKey:layer==='sub'?sk:layer==='revolucao'?(R&&R.ascRuler):mk;
  const proms=(typeof PROMESSAS!=='undefined'?PROMESSAS:[]).filter(pr=>relK&&pr.pl===relK).slice(0,3);
  if(proms.length)body+=sec('O que o mapa natal promete aqui',
    proms.map(pr=>pr.t+' ('+({ativada:'em curso agora','disponível':'pode andar neste período',latente:'à espera'}[promiseState(pr,d,S).estado]||'')+')').join('<br>'));
  if(typeof fundamentoHTML==='function')body+=fundamentoHTML(tags);
  return '<div class="tdcard"><button class="td-close" data-tpclose>✕</button><div class="td-h">'+head+'</div><div class="td-sub">'+sub+'</div>'+body+'</div>';
}

/* síntese de IA — hierárquica e literal, gerada pelo motor local */
function tlIaHTML(d){
  const S=tempoState(d); if(!S)return '';
  const R=S.rev, F=[];
  F.push(['1 · Agenda do ciclo (firdária)',
    PT_NAME[S.mk]?('Período de '+PT_NAME[S.mk]+': '+cap1(casasTag(S.rulesMk))+' em primeiro plano'
      +(S.occMk?(', executado por '+casaTag(S.occMk)):'')+'. '+cap1(condDelivery(S.mk))+'.')
      :'Passagem de nodo: capítulo curto, sem casa administrada.']);
  if(S.sk)F.push(['2 · Fase (subfirdária)',
    'A fase de '+PT_NAME[S.sk]+' introduz '+casasTag(S.rulesSk)+' como assunto imediato. '
    +relBetween(S.mk,S.sk).txt+'.']);
  F.push(['3 · Matéria do ano (profecção)',
    'O ano ativa a '+ordinal(S.profHouse)+' — '+casaTag(S.profHouse)+' — administrada por '
    +PT_NAME[S.lord]+(S.occLord?(', que atua por '+casaTag(S.occLord)):'')+'. '
    +crossFirdProf(S.mk,S.sk,S.p)]);
  if(R)F.push(['4 · Ambiente (Revolução '+R.label+')',
    'O Ascendente do retorno em '+R.ascSignNm+' cai na '+ordinal(R.ascNatalHouse)
    +' natal: o período tende a se manifestar por '+casaTag(R.ascNatalHouse)
    +', sob administração de '+PT_NAME[R.ascRuler]+'.'
    +(R.repeats&&R.repeats.length?(' O retorno repete o aspecto natal '+PT_NAME[R.repeats[0].a]+' '+R.repeats[0].gl+' '+PT_NAME[R.repeats[0].b]+': essa promessa tende a ficar mais visível.'):'')]);
  const ativas=(typeof PROMESSAS!=='undefined'?PROMESSAS:[]).map(pr=>({pr,st:promiseState(pr,d,S)}))
    .filter(x=>x.st.estado==='ativada').slice(0,2);
  if(ativas.length)F.push(['5 · Promessas em convergência',
    ativas.map(x=>x.pr.t).join('; ')+'. A repetição entre técnicas as coloca em primeiro plano — não é probabilidade de evento.']);
  return '<div class="ia-out">'+F.map(([k,v])=>'<div class="ia-sec"><span>'+k+'</span><p>'+v+'</p></div>').join('')
    +'<p class="note">Síntese gerada pelo motor interpretativo local, em ordem hierárquica (firdária → fase → profecção → revolução → promessas).</p></div>';
}

/* razão anual (preservado, + destaque de promessa) */
function buildYearReport(a){
  const p=profAt(a), f=firdAt(a+0.05), y=new Date(BIRTH).getUTCFullYear()+a, rs=RS_DATA[y];
  const H=p.houseN, lord=NATAL.pts[p.lordKey];
  const sub=f.subKey&&NATAL.pts[f.subKey]?f.subKey:null;
  const at=new Date(Date.UTC(y,new Date(BIRTH).getUTCMonth(),new Date(BIRTH).getUTCDate()+30));
  // 1) resumo executivo literal primeiro
  let s='<div class="rep">'+execCardHTML(a,false);
  // 2) bloco expansível — como chegamos a essa conclusão
  const fb=firdariaText(f.majorKey), sb=subText(f.majorKey,sub), pb=profBlocks(p);
  s+='<details class="rep-det"><summary>Como chegamos a essa conclusão</summary>'
    +'<div class="rep-sec"><span class="rep-k">Firdária maior — agenda do ciclo</span>'+fb.agenda+'<br>'+fb.canal+'<br>'+fb.cond+'</div>'
    +(sb?('<div class="rep-sec"><span class="rep-k">Sub-firdária — fase atual</span>'+sb.entra+'<br>'+sb.funcao+'<br>'+sb.relacao+'</div>')
        :'<div class="rep-sec"><span class="rep-k">Sub-firdária</span>A fase repete o regente do ciclo: o tema maior em estado concentrado.</div>')
    +'<div class="rep-sec"><span class="rep-k">Profecção — demanda do ano</span>'+pb.materia+'<br>'+pb.admin+'<br>'+pb.traz+'<br>'+pb.local+'</div>'
    +'<div class="rep-sec"><span class="rep-k">Cruzamento firdária × profecção</span>'+crossFirdProf(f.majorKey,sub,p)+'</div>'
    +(rs?('<div class="rep-sec"><span class="rep-k">Revolução Solar '+y+' — cenário anual</span>'+rs.asc+'<br>'+rs.destaque+'</div>'):'')
    +'</details>';
  // 3) promessas relacionadas
  const proms=PROMESSAS.filter(pr=>pr.casas.includes(H)||pr.pl===p.lordKey||pr.pl===f.majorKey);
  if(proms.length)s+='<details class="rep-det"><summary>Potenciais natais atualmente ativados</summary>'
    +proms.map(pr=>{const act=scoreProm(pr,at);return '<div class="rep-sec"><span class="rep-k">'+pr.t+' · '+act.tier+' ('+act.score+')</span>'+pr.fat+(act.factors.length?('<br><span class="mono" style="color:var(--dim2)">'+act.factors.map(x=>'+'+x[0]+' '+x[1]).join('; ')+'</span>'):'')+'</div>';}).join('')
    +'</details>';
  // 4) condição técnica dos planetas
  s+='<details class="rep-det"><summary>Condição técnica dos planetas</summary>'
    +'<div class="rep-sec"><span class="rep-k">Senhor do Ano — '+PT_NAME[p.lordKey]+'</span>'+lord.dig+', casa '+lord.h+'; aspectos: '+((NATAL_ASP[p.lordKey]||[]).join(' · ')||'—')+(lord.star&&lord.star!=='—'?('; estrela: '+lord.star):'')+'</div>'
    +(sub?('<div class="rep-sec"><span class="rep-k">Sub-regente — '+PT_NAME[sub]+'</span>'+NATAL.pts[sub].dig+', casa '+NATAL.pts[sub].h+'</div>'):'')
    +'</details>';
  // 5) síntese simbólica (camada opcional, não na primeira leitura)
  s+='<details class="rep-det"><summary>Síntese simbólica</summary><div class="rep-sec">'+(CONSELHO[p.lordKey]||'')+'</div></details>';
  s+='</div>';
  return s;
}
function renderLedger(){
  if(!NATAL){return;}
  const nowAge=ageAt(new Date());
  let html='',ageStart=0;
  const promYears=[];
  FIRD.forEach(([k,nm,len])=>{
    const a0=ageStart,a1=ageStart+len;ageStart=a1;
    const isNow=nowAge>=a0&&nowAge<a1, mA=MESES[+String(STATE.natal.birth).slice(5,7)-1];
    let cards='';
    for(let a=Math.floor(a0);a<a1;a++){
      const by0=new Date(BIRTH).getUTCFullYear();const y1=by0+a,p=profAt(a),f=firdAt(a+0.05),rs=RS_DATA[y1];
      cards+='<div class="yr'+(Math.floor(nowAge)===a?' now':'')+(rs?' hasrs':'')+(promYears.includes(y1)?' promo':'')+'" data-age="'+a+'">'
        +'<div class="top"><span class="age">'+a+' anos</span><span class="span">'+mA+' '+y1+' → '+mA+' '+(y1+1)+' <span class="chev">▾</span></span></div>'
        +'<div class="row"><b>Casa '+p.houseN+' · '+p.sign+'</b> · Senhor: <b>'+PT_NAME[p.lordKey]+'</b> · '+f.major+(f.sub&&f.sub!=='—'?'/'+f.sub:'')+'</div>'
        +'<div class="row">'+synthYear(a,p,f)+'</div>'
        +'<div class="full" data-open="0"></div></div>';
    }
    const y0=new Date(BIRTH).getUTCFullYear()+Math.round(a0), y1e=new Date(BIRTH).getUTCFullYear()+Math.round(a1);
    html+='<div class="tnode'+(isNow?' now':'')+'">'
      +'<div class="tmed" style="--era-c:'+(FIRD_COLORS[nm]||'var(--gold)')+'">'+(PT_GLYPH[k]||nm[0])+'</div>'
      +'<div class="tcard">'
        +'<div class="t-title">Era de '+nm+'</div>'
        +'<span class="t-years">'+y0+' – '+y1e+' · '+len+' anos</span>'
        +(isNow?'<span class="tag gold" style="margin-left:6px">vigente</span>':'')
        +'<p class="t-intro">'+(ERA_TXT[nm]||'')+'</p>'
        +'<details><summary>ver os '+len+' anos ▾</summary><div class="yrgrid">'+cards+'</div></details>'
      +'</div></div>';
  });
  const led=$('fird-ledger'); led.innerHTML='<div class="tline">'+html+'</div>';
  led.onclick=e=>{
    const yr=e.target.closest('.yr'); if(!yr)return;
    const full=yr.querySelector('.full'); const open=full.dataset.open==='1';
    if(!open&&!full.innerHTML) full.innerHTML=buildYearReport(+yr.dataset.age);
    full.dataset.open=open?'0':'1'; yr.classList.toggle('open',!open);
  };
}
/* retrospectiva */
function renderRetro(dateStr,evtTxt){
  const d=dateStr?new Date(dateStr+'T12:00:00Z'):CURSOR;
  /* idade civil: este relatório consome profAt() logo abaixo */
  const a=(typeof idadeCivil==='function')?idadeCivil(d):Math.floor(ageAt(d));
  if(a<0){$('retro-body').innerHTML='<div class="card">data anterior ao nascimento.</div>';return;}
  const top=scoredHits(d,0).slice(0,4);
  const key=d.toISOString().slice(0,10);
  const proms=PROMESSAS.filter(pr=>pr.casas.includes(profAt(a).houseN)||pr.pl===profAt(a).lordKey);
  $('retro-body').innerHTML='<div class="card"><div class="kicker">O que estava ativo em '+fdate(d)+(evtTxt?(' — “'+esc(evtTxt)+'”'):'')+'</div>'
    +buildYearReport(a)
    +'<div class="rep-sec"><span class="rep-k">Trânsitos do dia</span>'+(top.map(h=>h.tg+' '+h.gl+' '+h.np.g+' ('+h.orb.toFixed(1)+'°, '+h.rel.tier+')').join(' · ')||'—')+'</div>'
    +(proms.length?('<div class="rep-sec"><span class="rep-k">Promessas correspondentes</span>'+proms.map(p=>p.t).join(' · ')+'</div>'):'')
    +'<div class="toolrow"><span class="mono">o evento correspondeu?</span>'
    +'<button class="btn" data-ev="2">muito</button><button class="btn" data-ev="1">parcialmente</button><button class="btn" data-ev="0">não</button>'
    +'<span class="mono" id="retro-saved">'+(EVAL[key]!==undefined?('avaliado: '+['não','parcialmente','muito'][EVAL[key]]):'')+'</span></div></div>';
  $('retro-body').querySelectorAll('[data-ev]').forEach(b=>b.onclick=()=>{
    EVAL[key]=+b.dataset.ev; const gravou=guardaGravar('ag_eval',JSON.stringify(EVAL));
    $('retro-saved').textContent='avaliado: '+['não','parcialmente','muito'][EVAL[key]]+(gravou?' (salvo neste navegador)':' (não foi salvo)');
  });
}

/* ================= REVOLUÇÃO SOLAR ================= */
/* ================= REVOLUÇÕES — roda zodiacal do retorno ================= */
let RS_KIND='solar', RS_CURSOR=null, RS_CMP=false;
function rsCursor(){return RS_CURSOR||new Date();}
/* RS_CURSOR é `let` de escopo de script: nem os testes nem a consola
   conseguiam mover o ano. rsGoto aceita um ano (número) ou uma data. */
function rsGoto(quando){
  if(quando==null){RS_CURSOR=null;}
  else if(typeof quando==='number'&&quando>1000&&quando<4000){
    /* "ano 2019" = a revolução que COMEÇA em 2019, e não a que estava a
       correr em 1 de janeiro. Ancorar no aniversário evita cair na
       revolução anterior quando o mês escolhido é anterior ao
       nascimento: no mapa de teste, 1 de julho de 2019 ainda pertence à
       revolução de 2018. Dois dias depois do aniversário põe o cursor
       seguramente dentro da revolução certa. */
    const nasc=new Date(BIRTH);
    RS_CURSOR=new Date(Date.UTC(quando,nasc.getUTCMonth(),nasc.getUTCDate())+2*DAY);
  }
  else{
    const d=(quando instanceof Date)?quando:new Date(quando);
    if(isNaN(+d))return false;
    RS_CURSOR=d;
  }
  try{ renderRS(); }catch(e){ console.error('rsGoto',e); }
  return true;
}
if(typeof window!=='undefined'){
  window.rsGoto=rsGoto;
  Object.defineProperty(window,'RS_CURSOR',{
    get:()=>RS_CURSOR, set:v=>{RS_CURSOR=v;}, configurable:true});
}
function rsStep(dir){
  const K=REV_BY_ID[RS_KIND]; if(!K)return;
  const R=revolutionFor(RS_KIND,rsCursor()); if(!R)return;
  const t=dir>0?((R.end?R.end.getTime():rsCursor().getTime())+DAY):(R.start.getTime()-DAY);
  RS_CURSOR=new Date(Math.max(BIRTH+DAY,Math.min(Date.now()+K.per*3*DAY,t)));
  renderRS();
}
/* lista de retornos vizinhos (3 antes · atual · 3 depois) */
function rsNeighbors(R,n){
  const K=REV_BY_ID[RS_KIND], out=[{R,rel:'atual'}];
  let cur=R;
  for(let i=0;i<(n||3);i++){ const p=revolutionFor(RS_KIND,new Date(cur.start.getTime()-DAY));
    if(!p)break; out.unshift({R:p,rel:'passado'}); cur=p; }
  cur=R;
  for(let i=0;i<(n||3);i++){ if(!cur.end)break;
    const nx=revolutionFor(RS_KIND,new Date(cur.end.getTime()+DAY));
    if(!nx||nx.start<=cur.start)break; out.push({R:nx,rel:i===0?'próximo':'futuro'}); cur=nx; }
  return out;
}
/* casas mais ativadas do retorno: onde se concentram os planetas */
function rsHousesRank(R){
  const c={}; REV_PL.forEach(k=>{ if(!R.chart.pts[k])return;
    const h=R.houseOfRev(R.chart.pts[k].lon); c[h]=(c[h]||0)+1;});
  const tot=Object.values(c).reduce((a,b)=>a+b,0)||1;
  return Object.entries(c).map(([h,n])=>({h:+h,n,p:Math.round(n/tot*100)}))
    .sort((a,b)=>b.n-a.n).slice(0,4);
}


/* ---------- roda zodiacal ---------- */
const ROMANO_RV=['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
function rsWheelSVG(R){
  /* a mesma roda do mapa natal; acesos: a casa 1 da revolução, onde o
     período começa, e a casa em que o regente dela está */
  return rodaSVG({asc:R.ascLon,mc:R.chart.mc,cusps:R.chart.cusps,pts:R.chart.pts,
    sel:R.ascRuler,regidas:[1],mora:R.ascRulerRevHouse,toque:false,
    centro:PT_GLYPH[R.planetKey],titulo:'mapa da revolução '+R.label.toLowerCase()});
}
/* A leitura de primeiro nível, na ordem de Döşer (cap. 11): a casa natal em
   que o Ascendente da revolução cai; o regente dele, no natal e no ano; o
   que está na casa 1 e nos ângulos; e se a profecção confirma. */
function rsLeituraHTML(R,S){
  const agora=Date.now(), vig=R.start<=agora&&(!R.end||R.end>agora), a0=R.start.getUTCFullYear();
  const per=vig?({solar:'Este ano',lunar:'Este mês'}[R.kind]||'Este ciclo')
    :R.kind==='lunar'?'O mês de '+fdate(R.start):(R.kind==='solar'?'O ano de ':'O ciclo de ')+a0;
  const h=R.ascNatalHouse, L=R.ascRuler, m=R.ascRulerRevNatalHouse||R.ascRulerNatalHouse, nat=NATAL.pts[L];
  const naCasa=n=>REV_PL.filter(k=>R.chart.pts[k]&&R.houseOfRev(R.chart.pts[k].lon)===n);
  const nomes=a=>ltLista(a.map(k=>ltPl(k)));
  const sobre=REV_PL.filter(k=>k!==L&&NATAL.pts[k]&&R.ascRulerRevLon!=null&&adiff(R.ascRulerRevLon,NATAL.pts[k].lon)<=3)
    .sort((x,y)=>adiff(R.ascRulerRevLon,NATAL.pts[x].lon)-adiff(R.ascRulerRevLon,NATAL.pts[y].lon))[0];
  const passo=(rot,txt)=>'<li><b>'+rot+'</b><p>'+txt+'</p></li>';
  const um=naCasa(1), ang=[10,7,4].map(n=>[n,naCasa(n)]).filter(x=>x[1].length);
  const quem=[pessoaDaCasa(m),pessoaDaCasa(h)].filter(Boolean).map(x=>x.rotulo).filter((x,i,a)=>a.indexOf(x)===i);
  /* a solar é o ano: abre pelo mesmo juízo de Hoje e de Tempo, por extenso */
  /* a fase curta pode virar no meio do ano, e com ela o juízo. No ano em que se está, vale a
     mesma data de Hoje e de Tempo; em outro ano, um mês depois do retorno */
  const cabe=x=>x>=R.start&&(!R.end||x<R.end), jaz=new Date();
  const JA=R.kind==='solar'?juizoDoAno(cabe(CURSOR)?CURSOR:cabe(jaz)?jaz:new Date(+R.start+30*DAY)):null;
  let o='<div class="rv-simp"><h3 class="rs-frase">'+(JA?juizoFraseHTML(JA):per+' abre por <em>'+LT_CURTO[h]+'</em>'
    +(m!==h?' e puxa para <em>'+LT_CURTO[m]+'</em>':'')+'.')+'</h3>'
    +(JA?'<div class="jz">'+juizoTexto(JA).map(p=>'<p><b>'+p.rot+'</b>'+p.txt.replace(/^(Comecemos pela parte difícil|Consideremos os atenuantes|Logo)[.:] /,'').replace(/^./,x=>x.toUpperCase())+'</p>').join('')
      +'<details class="dob"><summary>Os testemunhos, casa por casa</summary>'+juizoTestemunhos(JA)+'</details></div><h4 class="rs-h">Como a revolução fala</h4>':'')
    +'<ol class="rs-passos">'
    +passo('Onde começa','O Ascendente da revolução está a '+rodaGrau(R.ascLon)+' de '+R.ascSignNm+'. '+revOnde(R.ascLon).replace(/^Cai/,'Esse grau cai').replace(/sua casa (\d+)/,'sua casa $1 natal')+'.'
      /* limite do motor, medido contra o Swiss Ephemeris */
      +(R.kind==='saturnina'?' Saturno anda tão devagar que o instante do retorno tem folga: este Ascendente pode estar até 4° fora do lugar.':''))
    +passo('Regente desse Ascendente',R.ascSignNm+' é signo '+ltDe(L)+'. Nesta revolução, '+ltPl(L)+' cai na sua casa '+m+' natal'
      +(sobre?', junto '+({sun:'do seu Sol',moon:'da sua Lua'}[sobre]||'de '+PT_NAME[sobre]+' do nascimento'):'')+'.')
    +(nat?passo('De onde vem','No nascimento, '+ltPl(L)+' mora na casa '+nat.h
      +(ruledHouses(L).length?' e rege '+(ruledHouses(L).length>1?'as ':'a ')+ltCasas(ruledHouses(L)):'')+': esses assuntos entram junto.'):'')
    +passo('O que aparece primeiro',(um.length?cap1(nomes(um))+(um.length>1?' estão':' está')+' na casa 1 da revolução.':'Nenhum planeta na casa 1 da revolução.')
      +(ang.length?' Nos outros ângulos: '+ltLista(ang.map(x=>nomes(x[1])+' na '+x[0]))+'.':''))
    +(R.noAngulo&&R.noAngulo.length?passo('Contatos nos ângulos',R.noAngulo.slice(0,4).map(c=>cap1(c.inverso?c.revNm+' cai a '+jzGrau(c.orb)+' do seu '+c.alvoNm:ltPl(c.rev)+' está a '+jzGrau(c.orb)+' do seu '+(c.ang===180?(c.alvo==='asc'?'Descendente':'Fundo do Céu'):c.alvoNm))).join('. ').replace(/do seu (Lua|Vênus)/g,'da sua $1')+'.'):'')
    +(quem.length?'<li><b>Quem pode entrar</b><p>'+cap1(ltLista(quem))+'.</p></li>':'')+'</ol></div>';
  return o;
}

/* ============================================================
   REVOLUÇÕES — quadro de estudo em cartões numerados.
   Mesmo conteúdo de sempre, distribuído em oito blocos; os blocos
   07 e 08 são escritos pelo usuário e ficam salvos localmente.
   ============================================================ */
/* perguntas de estudo, pela matéria da casa ativada — são perguntas,
   não afirmações: cada uma devolve o tema da casa ao próprio nativo */
const RV_PERG={
  1:['Como quero me apresentar neste ciclo?','O que o meu corpo está pedindo agora?','O que já não me representa?'],
  2:['O que eu de fato valorizo neste momento?','Como quero ganhar e gastar neste ciclo?','O que me dá sensação de segurança?'],
  3:['O que quero aprender e com quem quero falar?','Que conversa venho adiando?','Como circulo pelo meu entorno?'],
  4:['O que significa casa para mim agora?','O que herdei da minha origem e quero manter?','De que base preciso para sustentar o resto?'],
  5:['Como posso me colocar no centro da minha vida neste ano?','Que atividades me dão prazer e fazem o tempo voar?','Como usar a minha criação para gerar mais alegria?'],
  6:['Que rotina me sustenta e qual me consome?','O que o trabalho diário exige do meu corpo?','Que hábito eu mudaria primeiro?'],
  7:['O que espero de quem está do outro lado?','Que acordo precisa ser renegociado?','O que projeto no outro que é meu?'],
  8:['O que preciso entregar para receber algo maior?','Que medo venho evitando olhar?','O que depende de recursos que não são meus?'],
  9:['No que eu realmente acredito hoje?','Que estudo longo me chama?','O que me tiraria do lugar conhecido?'],
  10:['Que posição quero ocupar e a que custo?','Que imagem pública estou construindo?','O que chamo de sucesso agora?'],
  11:['Com quem quero caminhar neste ciclo?','Que projeto de futuro me move?','O que espero do grupo a que pertenço?'],
  12:['Do que preciso me recolher para descansar?','O que me sabota sem que eu perceba?','Que silêncio me faria bem?']};
function rvKey(R){return 'agx_rv_'+RS_KIND+'_'+(R&&R.start?R.start.toISOString().slice(0,10):'x');}
function rvLoad(R,campo){return guardaLer(rvKey(R)+'_'+campo,null);}
function rvSave(R,campo,v){return guardaGravar(rvKey(R)+'_'+campo,JSON.stringify(v));}

function renderRS(){
  if(typeof NATAL==='undefined'||!NATAL){if($('rs-resumo'))$('rs-resumo').innerHTML=emptyState();return;}
  if($('rs-kinds'))$('rs-kinds').innerHTML=REV_KINDS.map(k=>{
    const per=k.per<40?'todo mês':k.per<400?'todo ano':('a cada '+Math.round(k.per/365.25)+' anos');
    return '<button class="nchip'+(k.id===RS_KIND?' on':'')+'" data-rsk="'+k.id+'" title="'+per+'"><i>'+(PT_GLYPH[k.key]||'')+'\uFE0E</i>'+k.label+'</button>';}).join('');
  const d=rsCursor(), R=revolutionFor(RS_KIND,d), S=tempoState(d), K=REV_BY_ID[RS_KIND];
  if($('rs-dica'))$('rs-dica').textContent=K.o+' Mostra '+K.campo+'.';
  if(!R){ ['rs-resumo','rs-fatos','rs-cards','rs-natal','rs-perg','rs-passos','rs-notas']
      .forEach(i2=>{if($(i2))$(i2).innerHTML='';});
    if($('rs-wheel'))$('rs-wheel').innerHTML='';
    $('rs-resumo').innerHTML='<p class="rv-vaz">Não foi possível calcular a Revolução '+K.label
      +'. Importe o mapa pelo link do Aspectarian.</p>';return;}
  /* cabeçalho e navegação */
  const nb=rsNeighbors(R,3), sel=$('rs-year'), lab=$('rs-year-k');
  const curto=K.per<40;
  if(lab)lab.textContent=curto?'Mês':'Ano';
  if($('rs-sub'))$('rs-sub').textContent='De '+fdate(R.start)+(R.end?(' a '+fdate(R.end)):'')+'.';
  if(sel){sel.innerHTML=nb.map(x=>{
      const d0=x.R.start;
      const txt=curto?fdate(d0)
        :(d0.getUTCFullYear()+(x.R.end&&x.R.end.getUTCFullYear()!==d0.getUTCFullYear()?(' a '+x.R.end.getUTCFullYear()):''));
      return '<option value="'+d0.getTime()+'"'+(x.rel==='atual'?' selected':'')+'>'+txt+'</option>';}).join('');
    sel.onchange=()=>{RS_CURSOR=new Date(+sel.value+DAY);renderRS();};}
  const pv=$('rs-prev'),nx=$('rs-next');
  if(pv)pv.onclick=()=>rsStep(-1); if(nx)nx.onclick=()=>rsStep(1);
  $('rs-wheel').innerHTML=rsWheelSVG(R);
  if($('rs-leg'))$('rs-leg').textContent='No centro, o planeta que retorna. Em vermelho, a casa 1 da revolução; em claro, a casa onde '+ltPl(R.ascRuler)+', regente dela, está.';

  $('rs-resumo').innerHTML=rsLeituraHTML(R,S);

  /* 03 · os fatos do mapa da revolução */
  const rulerNat=NATAL.pts[R.ascRuler];
  const fato=(g,k,v)=>'<div class="rv-f"><u>'+g+'</u><div><span>'+k+'</span><b>'+v+'</b></div></div>';
  const loc=R.local||{};
  $('rs-fatos').innerHTML=
     fato(sgOf(R.ascLon),'Ascendente',R.ascSignNm+' '+Math.floor(n360(R.ascLon)%30)+'°')
    +fato((PT_GLYPH[R.ascRuler]||'')+'︎','Regente do Asc',PT_NAME[R.ascRuler]
        +(R.ascRulerRevHouse?(' · casa '+R.ascRulerRevHouse):''))
    +fato((PT_GLYPH[R.planetKey]||'')+'︎','Planeta do retorno',PT_NAME[R.planetKey]
        +(R.planetRevHouse?(' · casa '+R.planetRevHouse):''))
    +fato('✦','Vigência',fdate(R.start)+(R.end?(' – '+fdate(R.end)):''))
    +'<div class="rv-loc"><span>Lugar do retorno '
      +(R.localProprio?'<i class="rv-own">próprio</i>':'<i>o do nascimento</i>')+'</span>'
      +'<div class="rv-loci">'
      +'<input type="number" step="0.0001" id="rv-lat" value="'+(loc.lat!=null?loc.lat:'')+'" placeholder="latitude">'
      +'<input type="number" step="0.0001" id="rv-lon" value="'+(loc.lon!=null?loc.lon:'')+'" placeholder="longitude (E+)">'
      +'<button class="rv-plus" id="rv-locok">aplicar</button>'
      +(R.localProprio?'<button class="rv-plus" id="rv-locrst">usar o do nascimento</button>':'')
      +'</div>'
      +'<p class="rv-lochint">O retorno é calculado para onde a pessoa está na hora do retorno. '
      +'Mudar o lugar move os ângulos e as casas — os planetas não mudam.</p>'
      /* cúspides que o método de Placidus não resolve naquela latitude:
         declaradas, e não substituídas em silêncio por um valor plausível */
      +((R.chart&&R.chart.casasIndefinidas&&R.chart.casasIndefinidas.length)
        ? ('<p class="rv-indef"><b>Casas '+R.chart.casasIndefinidas.join(', ')
           +' indefinidas por '+(R.chart.metodoCasas||'Placidus')+'</b> nesta latitude: '
           +'o grau da cúspide é circumpolar, ou a iteração do método não converge. '
           +'O app declara em vez de fixar um valor: as leituras que dependem dessas '
           +'casas ficam sem apoio, e não com apoio inventado.</p>')
        : '')
      +'</div>';
  const bl=$('rv-locok');
  if(bl)bl.onclick=()=>{
    const la=parseFloat(($('rv-lat')||{}).value), lo=parseFloat(($('rv-lon')||{}).value);
    if(!isFinite(la)||!isFinite(lo))return;
    revLocalSet(RS_KIND,R.startMs,{lat:la,lon:lo}); renderRS();};
  const br=$('rv-locrst');
  if(br)br.onclick=()=>{revLocalSet(RS_KIND,R.startMs,null); renderRS();};

  /* 05 · onde isso vai no natal */
  const linha=(g,k,v)=>'<div class="rv-l"><u>'+g+'</u><span>'+k+'</span><b>'+v+'</b></div>';
  $('rs-natal').innerHTML=
     linha(ROMANO_RV[R.ascNatalHouse]||R.ascNatalHouse,'Asc do retorno','casa '+R.ascNatalHouse+' natal')
    +linha((PT_GLYPH[R.ascRuler]||'')+'︎','Regente no natal',rulerNat?('casa '+rulerNat.h+(rulerNat.dig?(' · '+rulerNat.dig.split(' · ')[0]):'')):'—')
    +(S?linha(ROMANO_RV[S.profHouse]||S.profHouse,'Profecção','casa '+S.profHouse):'')
    +(S?linha((PT_GLYPH[S.lord]||'')+'︎','Senhor do ano',PT_NAME[S.lord]):'')
    +'<div class="rv-mat"><span>Matéria</span><p>'+cap1(HOUSE_THEME[R.ascNatalHouse])+'</p></div>';

  /* 04 · destaques: os elementos do retorno, cada um abrível */
  const escopo=S?(' Dentro da firdária de '+(PT_NAME[S.mk]||'—')+(S.sk?(' / '+PT_NAME[S.sk]):'')
    +' e da profecção da '+ordinal(S.profHouse)+', ') : ' ';
  const temas=(hs)=>casasTag([...new Set(hs.filter(Boolean))].slice(0,3));
  const cardEl=(g,tit,sub,natal,rev,tem)=>'<details class="rvel"><summary>'
    +'<span class="rvel-g">'+g+'</span>'
    +'<span class="rvel-t"><b>'+tit+'</b><em>'+sub+'</em></span><i>›</i></summary>'
    +'<div class="rvel-b">'
    +'<div class="rvel-s"><span>No natal</span><p>'+natal+'</p></div>'
    +'<div class="rvel-s"><span>Na revolução</span><p>'+rev+'</p></div>'
    +'<div class="rvel-s"><span>Temas ativáveis</span><p>'+tem+'</p></div>'
    +'</div></details>';
  let cards='';
  cards+=cardEl(sgOf(R.ascLon),'Ascendente do retorno',R.ascSignNm+' · '+R.ascNatalHouse+'ª natal',
    'A '+ordinal(R.ascNatalHouse)+' natal trata de '+HOUSE_THEME[R.ascNatalHouse]+'.',
    'O Ascendente define como o período se apresenta: em '+R.ascSignNm+', regido por '+PT_NAME[R.ascRuler]+'.',
    escopo+'a ativação tende a passar por '+temas([R.ascNatalHouse,S&&S.profHouse])+'.');
  /* Duas posições do regente do Asc da RS, rotuladas: onde ele está no
     NATAL (contexto de vida inteira) e onde cai NESTA REVOLUÇÃO sobre as
     casas natais (o que vale para o ano). Quando divergem, manda a da
     revolução — e o cartão diz isso, em vez de anunciar só a natal. */
  if(rulerNat){
    const casaAno=R.ascRulerRevNatalHouse||rulerNat.h;
    const sobre=(()=>{
      if(R.ascRulerRevLon==null)return '';
      const perto=['sun','moon','mercury','venus','mars','jupiter','saturn']
        .map(k=>NATAL.pts[k]?{k,orb:Math.abs(adiff(R.ascRulerRevLon,NATAL.pts[k].lon))}:null)
        .filter(x=>x&&x.orb<=3&&x.k!==R.ascRuler).sort((x,y)=>x.orb-y.orb)[0];
      return perto?(', sobre '+(PV_FEM&&PV_FEM[perto.k]?'a ':'o ')+PT_NAME[perto.k]
        +' natal ('+fmtOrb(perto.orb)+')'):'';
    })();
    cards+=cardEl((PT_GLYPH[R.ascRuler]||'')+'︎','Regente do Ascendente',
      PT_NAME[R.ascRuler]+' · casa '+casaAno+' natal nesta revolução',
      PT_NAME[R.ascRuler]+' rege a '+(ruledHouses(R.ascRuler).map(h=>h+'ª').join(' e a ')||'—')
        +'. No natal está na '+ordinal(rulerNat.h)+' ('+(rulerNat.dig||'—')+')'
        +(R.ascRulerDivergente
          ? ('; <b>nesta revolução cai na '+ordinal(casaAno)+' natal</b>'+sobre
             +' — para o ano manda a posição da revolução, a natal é contexto.')
          : (sobre?('; nesta revolução mantém-se na '+ordinal(casaAno)+' natal'+sobre+'.')
                  :'; nesta revolução mantém-se na mesma casa natal.')),
      'Administra o retorno'+(R.ascRulerRevHouse?(' a partir da casa '+R.ascRulerRevHouse+' do próprio retorno'):'')+'.',
      escopo+'ele conduz '+temas(ruledHouses(R.ascRuler).concat([casaAno]))+'.');
  }
  const pp=NATAL.pts[R.planetKey];
  if(pp)cards+=cardEl((PT_GLYPH[R.planetKey]||'')+'︎','Planeta do retorno',PT_NAME[R.planetKey]+' · '+K.label,
    PT_NAME[R.planetKey]+' rege a '+(ruledHouses(R.planetKey).map(h=>h+'ª').join(' e a ')||'—')
      +' e está na casa '+pp.h+' natal ('+(pp.dig||'—')+').',
    'É o planeta que retorna ao grau natal'+(R.planetRevHouse?(', posicionado na casa '+R.planetRevHouse+' do retorno'):'')+'. '+cap1(K.campo)+'.',
    escopo+'o retorno reativa '+temas(ruledHouses(R.planetKey).concat([pp.h]))+'.');
  cards+=cardEl(ROMANO_RV[R.ascNatalHouse]||R.ascNatalHouse,'Casa ativada','Casa '+R.ascNatalHouse+' natal',
    cap1(HOUSE_THEME[R.ascNatalHouse])+'.',
    'É o ambiente onde o período tende a se manifestar (Ascendente do retorno).',
    escopo+'esses assuntos convergem com '+temas([S&&S.profHouse,S&&S.occLord])+'.');
  $('rs-cards').innerHTML=cards;

  /* 06 · perguntas para refletir */
  const qs=RV_PERG[R.ascNatalHouse]||[];
  $('rs-perg').innerHTML='<ul class="rv-q">'+qs.map(q=>'<li><i>→</i>'+q+'</li>').join('')+'</ul>';

  /* 07 · passos, escritos pelo usuário */
  const passos=rvLoad(R,'passos')||[];
  $('rs-passos').innerHTML=(passos.length
      ? '<ul class="rv-ck">'+passos.map((p,i)=>'<li><button class="rv-cb'+(p.ok?' on':'')
        +'" data-rvck="'+i+'" aria-label="marcar"></button><span>'+esc(p.t)+'</span>'
        +'<button class="rv-del" data-rvdel="'+i+'" aria-label="remover">×</button></li>').join('')+'</ul>'
      : '<p class="rv-vaz">Nenhum passo ainda. Escreva o que você quer fazer neste ciclo.</p>')
    +'<div class="rv-add"><input type="text" id="rv-np" placeholder="novo passo…" maxlength="120">'
    +'<button class="rv-plus" id="rv-addp">+ Adicionar</button></div>';

  /* 08 · anotações livres */
  const notas=rvLoad(R,'notas')||'';
  $('rs-notas').innerHTML='<textarea id="rv-nt" class="rv-nt" rows="7" '
    +'placeholder="Ideias para o ciclo…">'+esc(notas)+'</textarea>'
    +'<span class="rv-sv" id="rv-sv"></span>';
  const ta=$('rv-nt');
  if(ta)ta.oninput=()=>{const ok=rvSave(R,'notas',ta.value);
    const sv=$('rv-sv'); if(sv){sv.textContent=ok?'salvo':'não foi salvo';clearTimeout(ta._t);
      if(ok)ta._t=setTimeout(()=>{sv.textContent='';},1600);}};
  const inp=$('rv-np'), add=$('rv-addp');
  const novo=()=>{const v=(inp.value||'').trim(); if(!v)return;
    const L=rvLoad(R,'passos')||[]; L.push({t:v,ok:false}); rvSave(R,'passos',L); renderRS();};
  if(add)add.onclick=novo;
  if(inp)inp.onkeydown=e=>{if(e.key==='Enter')novo();};
  const box=$('rs-passos');
  if(box)box.onclick=e=>{
    const c=e.target.closest&&e.target.closest('[data-rvck]');
    const x=e.target.closest&&e.target.closest('[data-rvdel]');
    const L=rvLoad(R,'passos')||[];
    if(c){const i=+c.dataset.rvck; if(L[i]){L[i].ok=!L[i].ok;rvSave(R,'passos',L);renderRS();}}
    else if(x){const i=+x.dataset.rvdel; L.splice(i,1);rvSave(R,'passos',L);renderRS();}};
}

document.addEventListener('click',e=>{
  if(!e.target.closest)return;
  const k=e.target.closest('[data-rsk]');
  if(k){RS_KIND=k.dataset.rsk;RS_CURSOR=null;renderRS();return;}
  const j=e.target.closest('[data-rsjump]');
  if(j){RS_CURSOR=new Date(+j.dataset.rsjump+DAY);renderRS();return;}
  const c=e.target.closest('#rs-cmp-chk-btn');
  if(c){RS_CMP=!RS_CMP;c.classList.toggle('on',RS_CMP);renderRS();return;}
});


/* ================= PERFIL — 8 seções ================= */
let AXES_CACHE=null, TEMPER_CACHE=null;
function profileData(force){
  if(force||!TEMPER_CACHE){TEMPER_CACHE=temperEngine();AXES_CACHE=allAxes();}
  return {T:TEMPER_CACHE,A:AXES_CACHE};
}
function temperament(){return TEMPER_CACHE||(TEMPER_CACHE=temperEngine());}
/* 1 · painel executivo do temperamento (síntese · diagrama · qualidades) */
const QICON={quente:'🜂',frio:'🜄',seco:'🜃','úmido':'🜁'};
function temperDiagram(T,size){
  const W=size||460, C=W/2, R=W/2-78, TAU=Math.PI*2;
  /* quente (topo), seco (direita), frio (baixo), úmido (esquerda) */
  const v={quente:T.quente,seco:T.seco,frio:T.frio,'úmido':T.umido}, ordem=['quente','seco','frio','úmido'];
  const P=(i,r)=>[(C+r*Math.sin(i/4*TAU)).toFixed(1),(C-r*Math.cos(i/4*TAU)).toFixed(1)];
  const alto=ordem.filter(q=>v[q]>=50);
  let s='';
  [1,.75,.5,.25].forEach((f,i)=>{s+='<circle cx="'+C+'" cy="'+C+'" r="'+(R*f)+'" fill="none" stroke="rgba(239,229,208,'+(i?'.12':'.34')+')"/>';});
  s+='<path d="M'+C+' '+(C-R)+'V'+(C+R)+'M'+(C-R)+' '+C+'H'+(C+R)+'" stroke="rgba(239,229,208,.14)"/>'
    +'<polygon points="'+ordem.map((q,i)=>P(i,R*Math.max(.08,v[q]/100)).join(',')).join(' ')+'" fill="rgba(214,58,48,.34)" stroke="#F0705F" stroke-width="2" stroke-linejoin="round"/>';
  ordem.forEach((q,i)=>{ const [x,y]=P(i,R*Math.max(.08,v[q]/100)), [lx,ly]=P(i,R+(i%2?44:26)), on=alto.includes(q);
    s+='<circle cx="'+x+'" cy="'+y+'" r="4.5" fill="#F0705F"/>'
      +'<text x="'+lx+'" y="'+(+ly+(i===0?0:i===2?14:-3))+'" text-anchor="middle" font-size="17" font-weight="'+(on?600:400)+'" fill="'+(on?'#EFE5D0':'#CBBFA8')+'">'+cap1(q)+'</text>'
      +(i%2?'<text x="'+lx+'" y="'+(+ly+17)+'" text-anchor="middle" font-size="16" fill="'+(on?'#F0705F':'#CBBFA8')+'">'+Math.round(v[q])+'%</text>'
           :'<text x="'+(+lx+(q==='quente'?48:36))+'" y="'+(+ly+(i===0?0:14))+'" font-size="16" fill="'+(on?'#F0705F':'#CBBFA8')+'">'+Math.round(v[q])+'%</text>');});
  return '<svg class="tdiag" viewBox="0 0 '+W+' '+W+'" role="img" aria-label="as quatro qualidades do temperamento">'+s+'</svg>';
}
/* ---------- abas internas do Perfil ---------- */
let PF_TAB='temp';
const PF_TODAS=[['temp','Temperamento'],['psi','Perfil psicológico'],['saude','Estudo privado']];
function renderPerfilTabs(){
  const bar=$('pf-tabs'); if(!bar)return;
  /* saúde só no Técnico, e fora do papel: é estudo de quem lê, não texto de cliente */
  const PF_TABS=PF_TODAS.filter(x=>x[0]!=='saude'||modoTecnico()); if(!PF_TABS.some(x=>x[0]===PF_TAB))PF_TAB='temp';
  bar.innerHTML=PF_TABS.map(([id,l])=>'<button class="pf-tab'+(PF_TAB===id?' on':'')+'" data-pftab="'+id+'">'+l+'</button>').join('');
  PF_TODAS.forEach(([id])=>{const el=$('pf-'+id); if(el)el.hidden=(PF_TAB!==id);});
}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-pftab]');
  if(b){PF_TAB=b.dataset.pftab;renderPerfilTabs();window.scrollTo({top:0,behavior:'instant'});}
});

/* ============================================================
   TEMPERAMENTO — leitura editorial em duas colunas.
   Esquerda: o veredito e as quatro entradas de leitura.
   Direita: o mapa das qualidades, os quatro números e a confiança.
   ============================================================ */
const HUMOR_QUAD={'sanguíneo':'Quente + Úmido','colérico':'Quente + Seco',
  'fleumático':'Frio + Úmido','melancólico':'Frio + Seco'};
const HUMOR_ICO={'sanguíneo':'☉','colérico':'🜂','fleumático':'🜄','melancólico':'🜃'};
const QUAL_COR={quente:'#d98a6a',frio:'#7fa8d8',seco:'#dcb877','úmido':'#7fc8d8'};
function renderTemp(){
  if(typeof NATAL==='undefined'||!NATAL){$('temp-body').innerHTML=emptyState();return;}
  const {T,A}=profileData(true);
  if(!T){$('temp-body').innerHTML=emptyState();return;}
  const D=(typeof RU_TEMP!=='undefined')?RU_TEMP[T.humor]:null;
  const contra=T.contra.length;
  const num=['Nenhum testemunho','Um testemunho','Dois testemunhos','Três testemunhos','Quatro testemunhos','Cinco testemunhos','Seis testemunhos'][contra]||contra+' testemunhos';
  $('temp-body').innerHTML='<div class="rs-top tq"><div>'
      +'<p class="tp-lead">O seu temperamento pende ao <em>'+T.humor+'</em>: '+T.poloH+' e '+T.poloD+'.</p>'
      +'<p>'+(D?D.virtudes:cap1(HUMOR_TXT[T.humor])+'.')+'</p>'
      +(D?'<p class="tq-som">'+D.sombras+'</p>':'')
      +'<p class="tq-som">Quando essa qualidade afrouxa, o tipo tende a escorregar para o '+T.secundario+' ('+(HUMOR_QUAD[T.secundario]||'').toLowerCase().replace(' + ',' e ')+').</p>'
      +'<p class="tq-conf2"><b>Confiança '+T.confLabel+', '+T.conf+'%.</b> '+(contra?num+(contra>1?' do mapa apontam':' do mapa aponta')+' para outro lado.':'Todos os testemunhos do mapa concordam.')+'</p>'
    +'</div><figure class="nt-roda">'+temperDiagram(T)
      +'<figcaption>Dois eixos separados: quente e frio somam 100%, seco e úmido também.</figcaption></figure></div>'
    +temperFundoHTML(T)+quickReadHTML(T,A);
}
const QUAL_SENTIDO={
  quente:'move, dilata e acelera — o que gasta energia para fora',
  frio:'retém, contrai e desacelera — o que poupa energia',
  seco:'separa, define e endurece — o que mantém forma e distingue uma coisa da outra',
  'úmido':'une, dissolve e amolece — o que mistura, adapta e recebe a forma do outro'};
function tsec(t,sub,corpo){
  return '<details class="dob"><summary>'+t+(sub?(': '+sub):'')+'</summary><div>'+corpo+'</div></details>';
}
function temperFundoHTML(T){
  const D=(typeof RU_TEMP!=='undefined')?RU_TEMP[T.humor]:null;
  const par=v=>'<p class="tp-p">'+v+'</p>';
  let h='<div class="tpdeep">';

  /* 1 · as quatro qualidades, em três colunas */
  h+='<details class="dob"><summary>As quatro qualidades e como ler os dois eixos</summary>'
    +'<div class="tq-3">'
      +'<div><p class="tq-sub">Dois eixos independentes, cada um normalizado em 100%.</p>'
        +'<p class="tp-p">O temperamento não é um rótulo: é o cruzamento de dois eixos. '
        +'<b>Quente × frio</b> mede quanto o organismo gasta ou poupa; <b>seco × úmido</b>, '
        +'quanto ele separa ou mistura. Cada eixo soma 100% por si, e o quadrante em que os dois '
        +'se cruzam dá o humor. No seu caso, o par dominante é <b>'+T.poloH+' e '+T.poloD
        +'</b> — daí o quadrante <b>'+T.humor+'</b>.</p></div>'
      +'<div><p class="tq-ex">Eixo quente e frio</p>'
        +'<p class="tp-p">'+cap1(QUAL_SENTIDO.quente)+'; o frio '+QUAL_SENTIDO.frio+'. '
        +'Um representa gasto de energia para fora; o outro, poupança para dentro. '
        +'Aqui, <b>'+T.quente+'% quente</b> contra <b>'+T.frio+'% frio</b>.</p></div>'
      +'<div><p class="tq-ex">Eixo seco e úmido</p>'
        +'<p class="tp-p">'+cap1(QUAL_SENTIDO.seco)+'; o úmido '+QUAL_SENTIDO['úmido']+'. '
        +'Um mantém forma, estrutura e distinção; o outro mistura, adapta e recebe forma. '
        +'Aqui, <b>'+T.seco+'% seco</b> contra <b>'+T.umido+'% úmido</b>.</p></div>'
    +'</div></details>';

  /* 2 · o humor, em doutrina */
  if(D) h+=tsec('O humor '+T.humor,'segundo a doutrina dos quatro humores',
    '<div class="tpd-g">'
      +[['elemento',D.el],['qualidades',D.q],['humor do corpo',D.humor],
        ['estação',D.est],['idade da vida',D.idade]].map(x=>
        '<div class="tpd-i"><span>'+x[0]+'</span><b>'+x[1]+'</b></div>').join('')
    +'</div>'
    +'<div class="tpd-vs"><div class="tpd-v"><span>virtudes do tipo</span><p>'+D.virtudes+'</p></div>'
      +'<div class="tpd-s"><span>sombras do tipo</span><p>'+D.sombras+'</p></div></div>'
    +'<p class="tp-irma"><span>a mesma raiz</span>'+D.irma+'</p>');

  /* 3 · a mistura com o quadrante vizinho */
  const dist=Math.abs(T.quente-50)+Math.abs(T.seco-50);
  const puro=dist>=45?'muito marcado':dist>=25?'nítido':dist>=12?'moderado':'quase equilibrado';
  h+=tsec('A mistura','quanto o tipo é puro e para onde ele escorrega',
    par('O afastamento do centro nos dois eixos é <b>'+puro+'</b>. Quanto mais perto do meio, '
      +'mais o comportamento alterna entre quadrantes conforme a situação; quanto mais longe, '
      +'mais constante e mais previsível — inclusive nos defeitos.')
    +par('O quadrante vizinho é <b>'+T.secundario+'</b>: é para lá que o tipo tende a escorregar '
      +'quando a qualidade dominante afrouxa. '+(HUMOR_TXT[T.secundario]?('Nesse registro, '+HUMOR_TXT[T.secundario]+'.'):'')));

  /* 4 · o regime tradicional */
  if(D) h+=tsec('O regime','o que a tradição prescrevia contra o excesso',
    par(D.regime)
    +(D.regimeClassico?'<p class="tp-sub">'+D.regimeClassico+'</p>':'')
    +'<p class="pf-aviso">Regime de higiene tradicional, de valor histórico e simbólico. '
      +'Não é prescrição médica nem substitui orientação profissional.</p>');

  /* 5 · confiança e divergências */
  h+=tsec('Confiança e divergências','o quanto os testemunhos concordam entre si',
    par('A confiança do veredito é <b>'+T.conf+'% ('+T.confLabel+')</b>. Ela mede a concordância '
      +'entre os testemunhos, não a intensidade do temperamento: um tipo pode ser moderado e '
      +'estar bem estabelecido, ou extremo e mal sustentado.')
    +par(T.contra.length
      ? 'Testemunhos que apontam para outro lado: <b>'+T.contra.map(c=>c.fonte+' ('+c.qs.join('-')+')').join('; ')+'</b>. '
        +'São a parte do mapa que contradiz o veredito — e que costuma aparecer nas situações em que a pessoa "não se reconhece".'
      : 'Nenhuma divergência interna: todos os testemunhos apontam para o mesmo quadrante.'));

  /* 6 · os testemunhos, um a um */
  h+=tsec('Os testemunhos','de onde cada ponto do cálculo veio',
    '<div class="tp-tbw"><table class="pf-tb"><tr><th>Fonte</th><th>Detalhe</th><th>Qualidades</th><th>Peso</th></tr>'
    +T.fx.map(f=>'<tr><td>'+f.fonte+'</td><td class="m">'+f.detalhe+'</td><td class="m">'
      +f.qs.join(' · ')+'</td><td class="m">'+f.w+'</td></tr>').join('')+'</table></div>'
    +'<details class="np-int"><summary>Como os pesos são atribuídos</summary>'
    +par('Ascendente 3 · planeta na cúspide da casa 1 = 3 (não recontado como planeta na casa 1) · '
      +'planeta dentro da casa 1 = 2 · regente do Ascendente, sobretudo pelo seu signo = 3 · Lua 2 · '
      +'fase lunar 1 · Senhor da Genitura 1. Signo, casa, dignidade e condição modulam o peso entre '
      +'0,75× e 1,25×, sem criar pontuação nova.')
    +par('A normalização é feita por eixo: quente × frio = 100% e seco × úmido = 100%, calculados '
      +'separadamente. Por isso os quatro números não somam 100 entre si.')+'</details>');

  return h+'</div>';
}
function quickReadHTML(T,A){
  const fortes=A.slice().sort((a,b)=>Math.abs(b.pos-50)-Math.abs(a.pos-50)).slice(0,3);
  const rapida=[
    'Compleição '+T.humor+': '+HUMOR_TXT[T.humor]+'.',
    'Traço mais marcado: '+fortes[0].frase.replace(/^Inclina-se\s+/,'').replace(/^\w/,c=>c.toUpperCase()),
    'Em seguida vêm '+fortes[1].name.split('–')[fortes[1].pos>=50?0:1].toLowerCase()
      +' e '+fortes[2].name.split('–')[fortes[2].pos>=50?0:1].toLowerCase()+'.'];
  return '<details class="dob"><summary>Os três traços mais marcados</summary><div class="pf-cb">'
    +rapida.map(f=>'<p>'+f+'</p>').join('')+'</div></details>';
}
/* 5 · os 48 eixos — cartões de família + trilhos ao abrir */
const FAM_ORDEM=['físico','emocional','mental','comportamental'];
const FAM_INFO={
 'físico':{t:'Físico',d:'Força, energia, resistência, vitalidade e estrutura corporal.'},
 'emocional':{t:'Emocional',d:'Sensibilidade, reatividade, equilíbrio e expressividade.'},
 'mental':{t:'Mental',d:'Raciocínio, clareza, foco, aprendizado e memória.'},
 'comportamental':{t:'Comportamental',d:'Ações, hábitos, disciplina, adaptação e decisões.'}};
let AX_FAM=null;
function axisCardHTML(a){
  const esq=a.pos>=50, polo=esq?a.poloA:a.poloB, v=esq?a.pos:100-a.pos;
  return '<div class="axc">'
    +'<div class="axc-h"><span class="axc-n">'+a.name+'</span>'
      +'<span class="axc-v">'+v+'%<i> '+polo.toLowerCase()+'</i></span></div>'
    +'<div class="axc-bar"><i class="axc-mid"></i><i class="axc-dot" style="left:'+a.pos+'%"></i></div>'
    +'<div class="axc-p"><span>'+a.poloA+'</span><span>'+a.poloB+'</span></div>'
    +'<p class="axc-f">'+a.frase+'</p>'
    +'<div class="axc-m">confiança '+a.conf+'% ('+a.confLabel+') · '+a.marks.length+' testemunhos</div>'
    +'<details class="fund"><summary>Fundamento técnico</summary><ul class="ilist">'
      +a.marks.slice().sort((x,y)=>Math.abs(y.dir*y.w)-Math.abs(x.dir*x.w))
        .map(m=>'<li>'+m.txt+' <i>→ '+(m.dir>=0?a.poloA:a.poloB)+', peso '+m.w+'</i></li>').join('')
      +'</ul></details>'
    +'</div>';
}
function famCardsHTML(A){
  return '<div class="famgrid">'+FAM_ORDEM.map(f=>{const I=FAM_INFO[f], n=A.filter(a=>a.fam===f).length;
    return '<button class="famc'+(AX_FAM===f?' on':'')+'" data-fam="'+f+'">'
      +'<span class="famc-b"><b>'+I.t+'</b><em>'+I.d+'</em><i>'+n+' eixos</i></span>'
      +'<span class="famc-x">›</span></button>';}).join('')+'</div>';
}
function renderPers(){
  if(typeof NATAL==='undefined'||!NATAL){$('pers-body').innerHTML=emptyState();return;}
  const {T,A}=profileData();
  const q=($('ax-search')&&$('ax-search').value||'').toLowerCase();
  const sort=($('ax-sort')&&$('ax-sort').value)||'dom';
  let html='<p class="tp-lead">Quarenta e oito traços, em quatro famílias.</p>'
    +famCardsHTML(A);
  // trilhos da família aberta (ou da busca)
  let L=A.filter(a=>(!q||a.name.toLowerCase().includes(q))&&(!AX_FAM||a.fam===AX_FAM));
  if(sort==='val')L=L.slice().sort((a,b)=>Math.abs(b.pos-50)-Math.abs(a.pos-50));
  if(sort==='conf')L=L.slice().sort((a,b)=>b.conf-a.conf);
  if(sort==='tens')L=L.slice().sort((a,b)=>Math.abs(a.pos-50)-Math.abs(b.pos-50));
  if(AX_FAM||q) html+='<div class="axgrid">'+L.map(axisCardHTML).join('')+'</div>';
  else html+='<p class="note axhint">Escolha uma família acima para abrir os doze eixos, ou use a busca.</p>';
  // fundamento técnico dos eixos
  html+='<details class="dob"><summary>Como os 48 eixos são calculados</summary>'
    +'<div class="pf-cb">'
    +'<div class="pf-cr"><span>Marcadores</span>Cada eixo soma marcadores próprios (Ascendente, regente, Lua, planetas indicados, Senhor da Genitura, modalidades, elementos, casas e estrelas). Casas e estrelas entram como modificadores, nunca como prova isolada.</div>'
    +'<div class="pf-cr"><span>Posição e confiança</span>A posição é a média ponderada das direções; a confiança combina concordância direcional (75%) e volume de testemunhos (25%). Confiança alta com posição perto do meio significa que os testemunhos concordam em que não há inclinação — não que faltem dados.</div>'
    +(typeof fundamentoHTML==='function'?fundamentoHTML(['temperamento','lua','aspecto','dignidade']):'')
    +'</div></details>';
  $('pers-body').innerHTML=html;
}
document.addEventListener('click',e=>{
  const f=e.target.closest&&e.target.closest('[data-fam]');
  if(f){AX_FAM=(AX_FAM===f.dataset.fam)?null:f.dataset.fam;renderPers();}
});


/* ================= FONTES E MÉTODO ================= */

/* ================= AJUSTES — pesos manuais das tipologias ================= */
const CFG_LBL={
  tw:{asc:'Ascendente',cusp:'Planeta na cúspide da 1',h1:'Planeta na casa 1',ruler:'Regente do Ascendente',
      moon:'Lua',phase:'Fase da Lua',lord:'Senhor da Genitura'},
  cw:{promessa:'Promessa natal explícita',firdaria:'Senhor da firdária',sub:'Sub-regente',
      casaProf:'Casa da promessa = profectada',senhorAno:'Senhor do Ano',revAlta:'Reforço alto da revolução',
      revMedia:'Reforço médio da revolução',repete:'Aspecto repetido no retorno',bonus:'Bônus de convergência'}};
/* ---------- sistema de termos e fuso, em Ajustes ---------- */
function cfgTermosHTML(){
  const T=(typeof termosEstado==='function')?termosEstado():null;
  const F=(typeof fusoEstado==='function')?fusoEstado():null;
  if(!T)return '';
  return '<details class="dob cfg" open><summary>Tábua de termos e fuso</summary>'
    +'<p class="pb-nota">A tábua escolhida vale para todas as leituras: dignidades, recepções, Senhor da Genitura, '
    +'Oikodespotes, revoluções e trânsitos.</p>'
    +'<label class="cfg-l"><span>Tábua de termos</span><select id="cfg-termos">'
      +T.disponiveis.map(x=>'<option value="'+x.id+'"'+(x.id===T.emUso?' selected':'')+'>'+x.nome+'</option>').join('')
      +(T.pendente?('<option disabled>'+T.pendente.nome+' (ainda não conferidos)</option>'):'')
      +'</select></label>'
    +(T.aviso?('<p class="note alerta">'+T.aviso+'</p>'):'')
    +(F?('<div class="cfg-l"><span>Fuso do mapa</span><button class="bt-l" id="cfg-fuso">'+(F.definido?enFusoNome(F.tz):'Definir fuso')+'</button></div>'
      +(F.aviso?('<p class="pb-nota">'+F.aviso+'</p>'):'')):'')
    +'<button class="lk" id="cfg-termos-cmp">Conferir a tábua grau a grau</button><div id="cfg-termos-tab"></div>'
    +'<p class="pb-nota">'+T.nota+'</p>'+(T.pendente?('<p class="pb-nota">'+T.pendente.porQue+'</p>'):'')
    +'</details>';
}
function cfgLigarTermos(el){
  const sel=el.querySelector('#cfg-termos');
  if(sel)sel.onchange=()=>{
    if(typeof termosDefinirSistema==='function')termosDefinirSistema(sel.value);
    if(typeof probInvalidar==='function')probInvalidar();
    renderConfig();
  };
  const cmp=el.querySelector('#cfg-termos-cmp');
  if(cmp)cmp.onclick=()=>{
    const alvo=el.querySelector('#cfg-termos-tab');
    if(alvo)alvo.innerHTML=cfgTermosComparaHTML();
  };
  const fz=el.querySelector('#cfg-fuso');
  if(fz)fz.onclick=()=>{
    if(typeof probPedirFuso==='function'){probPedirFuso();renderConfig();}
  };
}
/* comparação lado a lado dos dois sistemas, signo a signo */
function cfgTermosComparaHTML(){
  if(typeof TERM_SYSTEMS==='undefined')return '';
  const pt=TERM_SYSTEMS.ptolemaic;
  const antiga=(typeof TERMS!=='undefined')?TERMS:null;
  const D=(typeof TERMO_DIVERGENCIA_ANTIGA!=='undefined')?TERMO_DIVERGENCIA_ANTIGA:null;
  const fmt=(lim,i)=>{
    if(!lim)return '<em>não transcrito</em>';
    let a=0;
    return lim[i].map(([f,l])=>{const r=a+'–'+f+' '+(PT_GLYPH[l]||l);a=f;return r;}).join(' · ');
  };
  /* compara a transcrição da imagem com a tábua que o projeto usava antes.
     É esta a comparação que informa: mostra onde a leitura muda, e é o
     registo da única divergência encontrada nos 60 limites. */
  const difere=i=>{
    if(!antiga||!pt.limites)return false;
    return JSON.stringify(antiga[i])!==JSON.stringify(pt.limites[i]);
  };
  const linhas=SIGNS.map((nm,i)=>'<tr'+(difere(i)?' class="cmp-dif"':'')+'>'
    +'<th scope="row">'+nm+(difere(i)?' <b>≠</b>':'')+'</th>'
    +'<td>'+fmt(pt.limites,i)+'</td><td>'+fmt(antiga,i)+'</td></tr>').join('');
  const n=SIGNS.filter((x,i)=>difere(i)).length;
  return '<div class="cfg-cmp"><table class="pb-tab"><thead><tr>'
    +'<th scope="col">Signo</th>'
    +'<th scope="col">Imagem (em uso)</th>'
    +'<th scope="col">Tábua anterior</th></tr></thead><tbody>'
    +linhas+'</tbody></table>'
    +'<p class="note">Comparação entre a transcrição da imagem “Table of '
    +'Essential Dignities”, que é o que o app usa, e a tábua que estava no '
    +'projeto antes — rotulada de egípcia sem o ser. '
    +(n?('Divergem em '+n+' signo(s), marcado(s) com ≠. '+(D?D.nota:''))
       :'Coincidem em todos os signos.')+'</p></div>';
}
function cfgEscolasHTML(){
  return '<details class="dob cfg" open><summary>Onde os livros discordam</summary>'
    +'<p class="pb-nota">O app usa casas de Placidus com a regra dos 5° e termos de Ptolomeu. Nestes dois pontos, a escolha é sua. Trocar reabre a página.</p>'
    +Object.keys(ESCOLAS).map(q=>{const E=ESCOLAS[q],v=escola(q);
      return '<label class="cfg-l"><span>'+E.nome+'</span><select data-escola="'+q+'">'+Object.keys(E.ops).map(o=>'<option value="'+o+'"'+(o===v?' selected':'')+'>'+E.ops[o]+'</option>').join('')+'</select></label>'
        +'<p class="pb-nota">'+E.nota+'</p>';}).join('')+'</details>';
}
let CFG_T=0;
function renderConfig(){
  const el=$('config-body'); if(!el)return;
  const grp=(id,tit,sub,obj,lbls,defs)=>'<details class="dob cfg"><summary>'+tit+'</summary>'
    +'<p class="pb-nota">'+sub+'</p>'
    +Object.keys(lbls).map(k=>'<label class="cfg-r"><span>'+lbls[k]+'</span>'
      +'<input type="range" min="0" max="5" step="0.5" value="'+obj[k]+'" data-cfg="'+id+':'+k+'">'
      +'<b>'+String(obj[k]).replace('.',',')+'</b><i>de fábrica: '+String(defs[k]).replace('.',',')+'</i></label>').join('')
    +'</details>';
  el.innerHTML=cfgTermosHTML()+cfgEscolasHTML()
    +grp('tw','Peso de cada testemunho no temperamento','Quanto cada ponto do mapa conta para quente ou frio, seco ou úmido.',CFG.tw,CFG_LBL.tw,CFG_DEF.tw)
    +grp('cw','Peso de cada técnica na previsão','Quanto cada técnica conta na ordem das promessas e dos planetas acionados.',CFG.cw,CFG_LBL.cw,CFG_DEF.cw)
    +'<div class="cfg-f"><button class="bt-l" id="cfg-reset">Voltar aos pesos de fábrica</button>'
    +'<span class="pb-nota">As mudanças valem na hora e ficam só neste navegador.</span></div>';
  cfgLigarTermos(el);
  el.querySelectorAll('[data-escola]').forEach(x=>{x.onchange=()=>escolaDefinir(x.dataset.escola,x.value);});
  el.querySelectorAll('[data-cfg]').forEach(inp=>{
    inp.oninput=function(){
      const [g,k]=this.dataset.cfg.split(':');
      CFG[g][k]=+this.value; this.nextElementSibling.textContent=this.value.replace('.',',');
      clearTimeout(CFG_T); CFG_T=setTimeout(()=>{cfgSave();cfgApply();},180);  /* recalcula quando a mão para */
    };});
  const rb=$('cfg-reset');
  if(rb)rb.onclick=()=>{
    const antes=JSON.stringify(CFG); if(antes===JSON.stringify(CFG_DEF))return;
    CFG=JSON.parse(JSON.stringify(CFG_DEF));cfgSave();cfgApply();renderConfig();
    $('cfg-reset').insertAdjacentHTML('afterend','<button class="bt-l" id="cfg-volta">Desfazer</button>');
    $('cfg-volta').onclick=()=>{CFG=JSON.parse(antes);cfgSave();cfgApply();renderConfig();}; };
}
function cfgApply(){
  if(typeof NATAL==='undefined'||!NATAL)return;
  try{
    TEMPER_CACHE=null; AXES_CACHE=null;                 // invalida os caches
    CHARTMETA.temper=temperEngine();
    profileData(true);                                   // recalcula temperamento e eixos
    renderTemp(); renderPers();
  }catch(e){console.error('cfg perfil',e);}
  try{ renderNatal(); }catch(e){console.error('cfg natal',e);}
  try{ if($('tl-info'))syncTempo(); }catch(e){console.error('cfg timeline',e);}
}
