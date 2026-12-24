/* ============================================================
   TIMELINE.JS — painel temporal compacto
   Duas visões: Síntese (faixas horizontais) · Órbita (mandala ≤460px)
   Três colunas: técnicas · visualização · síntese do momento
   A leitura longa (IA e detalhe técnico) vai para um drawer lateral.
   ============================================================ */
/* visão única: Síntese (a Órbita foi removida) */

/* glifo de signo como ícone de texto: o seletor de variação impede o emoji */
function sgGlyph(idx){return (SIGN_GLYPHS[idx]||'')+'\uFE0E';}
function sgOf(lon){return sgGlyph(signOf(lon));}

/* ---------- janelas de cada técnica (só datas, sem recalcular nada) ---------- */
function tlWindows(S){
  const f=S.f;
  const yr=a=>new Date(BIRTH+a*365.2425*DAY);
  /* A janela da profecção vem de anoProfectado(), em core.js — a mesma
     fonte que decide o signo profectado. Antes havia aqui uma segunda
     implementação da virada de aniversário, que podia discordar da
     primeira: o índice da idade vinha de anos médios e as datas, do
     calendário. Uma técnica, uma fonte. */
  const P=(typeof anoProfectado==='function')?anoProfectado(S.d||new Date()):null;
  return {
    fird:{ini:yr(f.from||0), fim:yr((f.from||0)+(f.len||0))},
    sub:{ini:f.subStart?new Date(f.subStart):null, fim:f.subEnd?new Date(f.subEnd):null},
    prof:P?{ini:P.ini, fim:P.fim}:{ini:null, fim:null},
    rev:S.rev?{ini:S.rev.start, fim:S.rev.end}:null
  };
}

/* ---------- as quatro barras, uma por ciclo ---------- */
function tlBarras(d,S){
  const W=tlWindows(S), TAU=FIRD.reduce((a,f)=>a+f[2],0);
  const faixa=(segs,pos)=>'<div class="tk-bar">'+segs
    +'<span class="tk-now" style="left:'+Math.max(0,Math.min(100,pos)).toFixed(2)+'%"></span></div>';
  const seg=(peso,rot,on,goto,tit)=>'<i class="tk-s'+(on?' on':'')+'" style="flex:'+peso+'"'
    +(goto!=null?(' data-goto="'+goto+'"'):'')+(tit?(' title="'+tit+'"'):'')+'>'+(rot||'')+'</i>';
  const out={};

  /* firdária — a vida inteira, proporcional */
  const volta=Math.floor(S.age/TAU)*TAU; let acc=volta, s1='';
  FIRD.forEach(([k,nm,len])=>{
    const on=(S.age>=acc&&S.age<acc+len);
    s1+=seg(len,(PT_GLYPH[k]||'')+'︎'+(on?'<b> '+(PT_NAME[k]||nm)+'</b>':''),on,acc+len/2,(PT_NAME[k]||nm)+' · '+len+' anos');
    acc+=len;});
  out.firdaria=faixa(s1,(S.age-volta)/TAU*100);

  /* subfirdária — sete fases do período vigente */
  const base=S.f.from||0, len=S.f.len||1, part=len/7;
  const subs=firdSete(); let si=subs.indexOf(S.f.majorKey); if(si<0)si=0;
  let s2='';
  for(let i=0;i<7;i++){const sk=subs[(si+i)%7], on=(S.age>=base+i*part&&S.age<base+(i+1)*part);
    s2+=seg(1,(PT_GLYPH[sk]||'')+'︎'+(on?'<b> '+PT_NAME[sk]+'</b>':''),on,base+i*part+part/2,PT_NAME[sk]);}
  out.sub=subs.indexOf(S.f.majorKey)<0?'':faixa(s2,(S.age-base)/len*100);

  /* profecção — doze casas do ciclo, só os números */
  const anoBase=Math.floor(S.age)-(Math.floor(S.age)%12);
  let s3='';
  for(let i=0;i<12;i++){const casa=i+1, on=(S.profHouse===casa);
    s3+=seg(1,''+casa,on,anoBase+i+0.5,'Casa '+casa+' — '+casaTag(casa));}
  out.profeccao=faixa(s3,(S.age-Math.floor(S.age/12)*12)/12*100);

  /* revolução — o retorno vigente em doze partes */
  const R=revNow(d);
  if(R&&R.end){
    const sAsc=signOf(R.ascLon);
    /* os doze signos em ordem zodiacal fixa; o aceso é o signo do
       Ascendente do retorno — a agulha aponta esse mesmo signo,
       porque aqui a barra ordena signos, não tempo */
    let s4='';
    for(let i=0;i<12;i++)s4+=seg(1,sgGlyph(i),i===sAsc,null,SIGNS[i]);
    out.revolucao=faixa(s4,(sAsc+0.5)/12*100);
  }
  return out;
}

/* ---------- as quatro camadas, cada uma com o seu relógio ---------- */
function tempoExecCards(d){
  const S=tempoState(d); if(!S)return '';
  const W=tlWindows(S), B=tlBarras(d,S), ano=x=>x.getUTCFullYear(), R=revNow(d);
  const card=(layer,rot,periodo,glifo,nome,frase,bar)=>
    '<article class="tc"><div class="tc-h"><span>'+rot+'</span><em>'+periodo+'</em></div>'
    +'<h3><i>'+glifo+'</i>'+nome+'</h3><p>'+frase+'</p>'+(bar||'')
    +'<button class="lk" data-layer="'+layer+'">Ver em detalhe</button></article>';
  const diz=k=>{ if(!k||!NATAL.pts[k])return 'Período de nodo: curto e sem casa regida.';
    const H=ruledHouses(k), m=NATAL.pts[k].h, o=H.filter(h=>h!==m);
    return (H.length?'Rege '+(H.length>1?'as ':'a ')+ltCasas(H)+(ltMora(k).geo!==ltMora(k).vale?'. '+cap1(ltMora(k).txt):' e '+ltMora(k).txt):cap1(ltMora(k).txt))+'. '
      +(o.length?cap1(o.map(h=>LT_NAT[h]).join(', e '))+(o.length>1||/^os |^as | e /.test(LT_NAT[o[0]])?' tendem':' tende')+' a '+JZ_VAI[m]+'.':'');};
  const g=k=>(PT_GLYPH[k]||'✦')+'\uFE0E';
  return card('firdaria','Firdária, a fase grande',ano(W.fird.ini)+' a '+ano(W.fird.fim),g(S.mk),PT_NAME[S.mk]||S.f.major,diz(S.mk),B.firdaria)
    +card('sub','Subfirdária, a fase curta',W.sub.fim?'até '+fdate(W.sub.fim):'',g(S.sk||S.f.majorKey),PT_NAME[S.sk||S.f.majorKey]||S.f.major,
       S.sk?diz(S.sk):S.f.subKey?'A fase repete o regente do ciclo grande.':'Os nodos não se dividem em fases.',B.sub)
    +card('profeccao','Profecção, o ano',W.prof.fim?'até '+fdate(W.prof.fim):'',sgGlyph(S.p.signIdx),'Casa '+S.profHouse+', '+PT_NAME[S.lord],
       S.p.sign+' é signo '+ltDe(S.lord)+', que '+ltMora(S.lord).txt+'.',B.profeccao)
    +(R?card('revolucao','Revolução '+R.label.toLowerCase(),R.end?'até '+fdate(R.end):'',sgOf(R.ascLon),'Ascendente em '+R.ascSignNm,
       revOnde(R.ascLon)+': '+jzCasas(R.ascLon).map(h=>LT_CURTO[h]).join('; ')+'.',B.revolucao)
      :card('revolucao','Revolução','','✦','Sem cálculo','Monte o mapa com data, hora e cidade para calcular os retornos.',''));
}
/* Em que assunto os ciclos se encontram: conta quantos dos quatro tocam
   cada casa, pela casa que ativam ou pela casa onde o regente mora. */
function tlConvergencia(S){
  const v={}, vota=(n,hs)=>[...new Set(hs.filter(Boolean))].forEach(h=>(v[h]=v[h]||new Set()).add(n));
  if(S.mk)vota(1,S.rulesMk.concat([S.occMk]));
  if(S.sk)vota(2,S.rulesSk.concat([S.occSk]));
  vota(3,[S.profHouse,S.occLord]);
  if(S.rev)vota(4,[S.rev.ascNatalHouse,S.rev.ascRulerRevNatalHouse]);
  const max=Math.max(0,...Object.values(v).map(x=>x.size));
  return {n:max,casas:Object.keys(v).filter(h=>v[h].size===max).map(Number)};
}
function tlLeadHTML(S){
  const C=tlConvergencia(S), num=['','um','dois','três','quatro'];
  if(C.n<2||C.casas.length>4)return 'Agora os quatro ciclos falam de assuntos diferentes.';
  const t=ltLista(C.casas.map(h=>'<em>'+LT_CURTO[h]+'</em>'));
  return (C.casas.length>1?cap1t(t)+' aparecem':cap1t(t)+' aparece')+' em '+num[C.n]+' dos quatro ciclos.';
}
/* onde um ponto da revolução cai no natal: a menos de 5° da cúspide seguinte, são duas casas */
const revOnde=l=>{const u=jzCasas(l);return u.length>1?'Cai no fim da sua casa '+u[0]+' e já conta para a '+u[1]+' (regra dos 5°)':'Cai na sua casa '+u[0];};
const cap1t=t=>t.replace(/^(<em>)?(.)/,(m,a,b)=>(a||'')+b.toUpperCase());
/* ---------- coluna direita: a leitura, camada por camada ---------- */
/* a síntese junta as três frases que já existem nos cartões — não cria leitura nova */
function tlSinteseTxt(S){
  const m=[];
  const push=(tag,fonte)=>{if(!tag)return;
    const e=m.find(x=>x.tag===tag); if(e)e.f.push(fonte); else m.push({tag,f:[fonte]});};
  if(S.rulesMk&&S.rulesMk.length)push(casasTag(S.rulesMk),'a firdária');
  if(S.sk&&S.rulesSk&&S.rulesSk.length)push(casasTag(S.rulesSk),'a fase');
  push(casaTag(S.profHouse),'a profecção');
  if(S.rev)push(casaTag(S.rev.ascNatalHouse),'a revolução');
  if(!m.length)return '';
  const fr=m.map(x=>x.f.length>1
    ? lista(x.f)+' apontam '+prep('para',x.tag)
    : x.f[0]+' aponta '+prep('para',x.tag));
  return cap1(fr.join('; '))+'.'
    +(m.some(x=>x.f.length>1)?' As técnicas convergem sobre a mesma matéria.':'');
}
function tlSideHTML(d,S){
  return '<button class="lk" data-ano-ir>Ler o juízo do ano</button><button class="lk" id="tl-ia">Ler a síntese do período</button>';
}
/* ---------- drawer lateral: leitura longa fora do fluxo da página ---------- */
function tlDrawer(titulo,html){
  const d=$('tl-drawer'); if(!d)return;
  $('drw-t').textContent=titulo;
  $('drw-body').innerHTML=html;
  $('drw-body').scrollTop=0;
  d.hidden=false; document.body.classList.add('drw-open');
}
function tlDrawerClose(){
  const d=$('tl-drawer'); if(!d)return;
  d.hidden=true; document.body.classList.remove('drw-open');
  TP_LAYER=null;
  const ex=$('tempo-exec'); if(ex)ex.querySelectorAll('.tpc2.on').forEach(b=>b.classList.remove('on'));
}

/* ---------- orquestração ---------- */
function syncTempo(){
  if(typeof NATAL==='undefined'||!NATAL){
    ['tempo-exec','tl-side','fird-ledger'].forEach(id=>{if($(id))$(id).innerHTML='';});
    if($('tl-viz'))$('tl-viz').innerHTML=emptyState();
    return;}
  const d=CURSOR, S=tempoState(d); if(!S)return;
  if($('tempo-date'))$('tempo-date').textContent=fdate(d);
  if($('tempo-age'))$('tempo-age').textContent=S.idade+' anos em '+fdate(d);
  if($('tempo-pick'))$('tempo-pick').value=diaLocal(+d);
  const sel=$('tempo-revsel2');
  if(sel){ if(sel.dataset.built!=='1'){
      sel.innerHTML=revKinds().map(k=>'<option value="'+k.id+'">'+k.label+'</option>').join('');
      sel.dataset.built='1'; sel.onchange=()=>{revSetKind(sel.value);syncTempo();}; }
    sel.value=REV_SEL; }
  const viz=$('tl-viz');
  const JA=juizoDoAno(d);
  if(viz)viz.innerHTML='<p class="tp-lead">'+(JA?juizoFraseHTML(JA):tlLeadHTML(S))+'</p>';
  if($('tempo-exec'))$('tempo-exec').innerHTML=tempoExecCards(d);
  if($('tl-side'))$('tl-side').innerHTML=tlSideHTML(d,S);
  try{ if(typeof renderPreditivas==='function')renderPreditivas(); }catch(e){console.error('preditivas',e);}
}
function bindTimeline(){
  const p=$('p-tempo'); if(!p)return;
  p.addEventListener('click',e=>{
    const g=e.target.closest&&e.target.closest('[data-goto]');
    const lay=e.target.closest&&e.target.closest('[data-layer]');
    // setores da mandala e segmentos das faixas navegam no tempo
    if(g){const age=+g.dataset.goto;
      if(isFinite(age)&&age>=0&&age<150)CURSOR=instanteDaIdade(age);}
    if(lay)TP_LAYER=lay.dataset.layer;
    if(g||lay)syncTempo();
    if(lay){try{tlDrawer('Em detalhe',tempoDetailHTML(TP_LAYER,CURSOR));}catch(x){console.error(x);}}
    if(g||lay)return;
    if(e.target.closest&&e.target.closest('#tl-ia')){
      try{tlDrawer('Síntese do período',tlIaHTML(CURSOR));}catch(x){console.error(x);}
    }
  });
  const dr=$('tl-drawer');
  if(dr)dr.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('[data-drwclose]'))tlDrawerClose();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')tlDrawerClose();});
}
