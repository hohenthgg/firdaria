/* ============================================================
   HOJE.JS — a tela inicial.

   Resume, numa página só, o que está vigente agora: os quatro ciclos,
   os trânsitos que o motor considera mais relevantes hoje e o que vem
   a seguir (viradas de ciclo, retornos e eventos marcados).
   Não calcula nada por conta própria: lê o mesmo estado que as
   outras abas usam.
   ============================================================ */

function hojeCiclosHTML(S){
  if(!S)return '';
  const W=(typeof tlWindows==='function')?tlWindows(S):null;
  const per=(a,b)=>a?(fdate(a)+(b?(' – '+fdate(b)):'')):'—';
  const it=[
    ['k1','Firdária',(PT_GLYPH[S.mk]||'✦')+'︎',PT_NAME[S.mk]||S.f.major,
      W?per(W.fird.ini,W.fird.fim):'—',
      S.rulesMk.length?('Mantém '+casasTag(S.rulesMk)+' em primeiro plano.'):'Capítulo curto, sem casa administrada.'],
    ['k2','Subfirdária',(PT_GLYPH[S.sk||S.f.majorKey]||'✦')+'︎',PT_NAME[S.sk||S.f.majorKey]||'—',
      W&&W.sub.fim?('até '+fdate(W.sub.fim)):'—',
      S.sk?('Traz '+casasTag(S.rulesSk)+' como assunto imediato.'):'A fase repete o regente do ciclo.'],
    /* o SIGNO ativado vem escrito no rótulo: é ele que define o Senhor do
       Ano, e sem nomeá-lo a casa 12 parece contradizer a cúspide natal */
    ['k3','Profecção',(PT_GLYPH[S.lord]||'✦')+'︎',
      'Casa '+S.profHouse+' · '+(S.p&&S.p.sign?S.p.sign:'')+' · '+PT_NAME[S.lord],
      W?per(W.prof.ini,W.prof.fim):'—',
      'O ano trata de '+casaTag(S.profHouse)+', sob '+PT_NAME[S.lord]+'.'
      +(S.p&&S.p.divergeCuspide
        ? ('<span class="hj-alt">Contado por signos inteiros, o '+S.profHouse
           +'º lugar a partir do Ascendente é <b>'+S.p.sign+'</b> — por isso o '
           +'Senhor do Ano é '+PT_NAME[S.p.lordKey]+'. A cúspide Placidus dessa '
           +'casa cai em '+S.p.cuspSignNm+', que daria '+PT_NAME[S.p.lordCuspide]
           +': critério alternativo, mostrado ao lado e nunca somado nem '
           +'substituído a este.</span>')
        : '')],
    S.rev
      ? ['k4','Revolução '+S.rev.label,sgOf(S.rev.ascLon),S.rev.ascSignNm,
         per(S.rev.start,S.rev.end),
         'O período tende a se manifestar por '+casaTag(S.rev.ascNatalHouse)+'.']
      : ['k4','Revolução','✦','—','—','Importe o mapa pelo link para calcular os retornos.']
  ];
  return '<div class="hj-ciclos">'+it.map(x=>
    '<article class="hj-c '+x[0]+'"><em>'+x[1]+'</em>'
    +'<div class="hj-ct"><span class="hj-cg">'+x[2]+'</span><b>'+x[3]+'</b></div>'
    +'<i>'+x[4]+'</i><p>'+x[5]+'</p></article>').join('')+'</div>';
}

/* trânsitos: os mesmos que o motor de relevância já pontua */
function hojeTransitosHTML(d){
  let L=[];
  try{ L=(typeof scoredHits==='function')?scoredHits(d,0).slice(0,5):[]; }catch(e){ L=[]; }
  if(!L.length)return '<p class="hj-vaz">Nenhum trânsito dentro do orbe sobre pontos natais sensíveis hoje.</p>';
  /* cada trânsito é mostrado como INTERVALO: entrada no orbe, exatidão e
     saída — e não como um instante nem como um acontecimento */
  const janela=h=>{
    let J=null;
    try{ J=(typeof transitoJanela==='function')
      ? transitoJanela(h.tn, h.np.lon, h.ang, h.orbMax||orbeDe(h.ang), d) : null; }
    catch(e){ J=null; }
    if(!J)return '';
    const dt=t=>t==null?'—':fdate(new Date(t));
    const ex=J.exatos.length
      ? J.exatos.map(t=>dt(t)).join(' · ')
      : 'não chega a perfazer';
    return '<span class="hj-jan">'
      +'<i>entra</i> '+dt(J.entrada)+' <i>exato</i> '+ex+' <i>sai</i> '+dt(J.saida)
      +(J.duracaoDias?(' <i>·</i> '+Math.round(J.duracaoDias)+' dias no orbe'):'')
      +(J.nota?('<em>'+J.nota+'</em>'):'')+'</span>';
  };
  return '<ul class="hj-tr">'+L.map(h=>
    '<li class="'+(h.cls||'')+'">'
    +'<span class="hj-tg">'+(PT_GLYPH[h.tKey]||'')+'︎</span>'
    +'<span class="hj-tt"><b>'+PT_NAME[h.tKey]+' '+h.gl+' '+(h.np?h.np.nm:'')+'</b>'
    /* scoreHit devolve {score, tier, factors} — nunca houve um `txt`, e
       por isso esta linha saía sempre vazia. A explicação é montada dos
       fatores reais, que são os mesmos que compõem a pontuação. */
    +'<em>'+((h.rel&&h.rel.tier)?(h.rel.tier
        +(h.rel.factors&&h.rel.factors.length
          ? ' · '+h.rel.factors.map(f=>f[1]).join(' · ') : '')):'')+'</em>'
    +janela(h)+'</span>'
    +'<span class="hj-to">'+h.orb.toFixed(1)+'°</span></li>').join('')+'</ul>';
}

/* próximos acontecimentos: viradas de ciclo, retornos e eventos marcados */
function hojeProximosHTML(d,S){
  const hoje=d.getTime(), out=[];
  const add=(t,rot,txt)=>{
    if(!t||t<=hoje)return;
    const dia=Math.round(+t/86400000);
    if(out.some(x=>x.rot===rot&&Math.round(x.t/86400000)===dia))return;   // sem repetir a mesma virada
    out.push({t:+t,rot,txt});};
  if(S&&S.lord){
    const W=tlWindows(S), J=juizoDoAno(d), p2=profAt(S.idade+1), quem=k=>NATAL.pts[k]?ltA(k):'';
    const depois=t=>firdAt(ageAt(new Date(+t+DAY)));
    add(W.prof.fim,'O ano passa '+ltA(p2.lordKey)+', casa '+p2.houseN,'profecção');
    if(W.sub.fim){const n=depois(W.sub.fim); add(W.sub.fim,quem(n.subKey||n.majorKey)?'A fase passa '+quem(n.subKey||n.majorKey):'Começa um período de nodo','subfirdária');}
    if(W.fird.fim){const n=depois(W.fird.fim); add(W.fird.fim,quem(n.majorKey)?'Os anos passam '+quem(n.majorKey):'Começa um período de nodo','firdária');}
    /* o prazo que o juízo do ano dá também é uma data */
    const D=J&&J.duro.find(x=>x.k==='saturn'&&x.tr&&x.tr.length);
    if(D)D.tr.filter(x=>x.t>hoje).forEach((x,i,a)=>add(x.t,'Saturno aperta '+(J.A==='moon'||J.A==='venus'?'a sua ':'o seu ')+PT_NAME[J.A]+(i===a.length-1?', pela última vez':''),'trânsito exato'));
  }
  if(typeof revKinds==='function'&&typeof revolutionFor==='function'){
    revKinds().forEach(K=>{
      try{const R=revolutionFor(K.id,d); if(R&&R.end)add(R.end,'Nova revolução '+K.label.toLowerCase(),cap1(ltPl(K.key))+' volta ao grau do nascimento');}catch(e){}
    });
  }
  /* eventos que a pessoa marcou */
  try{(typeof EVENTS!=='undefined'?EVENTS:[]).forEach(e=>{
    const t=Date.parse(/^\d{4}-\d\d-\d\d$/.test(e.d)?e.d+'T12:00:00Z':e.d); add(t,'Evento marcado',esc(e.txt));});}catch(e){}
  out.sort((a,b)=>a.t-b.t);
  const L=out.slice(0,5);
  if(!L.length)return '<p class="hj-vaz">Nada agendado adiante a partir dos dados atuais.</p>';
  const dias=t=>{const n=Math.round((t-hoje)/DAY);
    return n<=0?'hoje':n===1?'amanhã':n<31?('em '+n+' dias'):n<365?('em '+Math.round(n/30)+' meses'):('em '+(n/365.25).toFixed(1)+' anos');};
  return '<ul class="hj-px">'+L.map(x=>'<li><span class="hj-pd">'+fdate(new Date(x.t))+'</span>'
    +'<span class="hj-pt"><b>'+x.rot+'</b><em>'+x.txt+'</em></span>'
    +'<span class="hj-pq">'+dias(x.t)+'</span></li>').join('')+'</ul>';
}

/* ---------- a tela ----------
   Primeira dobra: a frase do ano, a roda com o caminho aceso e quem
   conduz agora. Tudo o que é cálculo continua aqui, dobrado. */
function hojeCabecalho(d,idade){
  const dia=d.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
  return '<p class="hj-data">'+cap1(dia)+'<span>'+(idade!=null?idade+(idade===1?' ano':' anos'):'')+'</span></p>';
}
/* a primeira dobra: o que acontece hoje com quem conduz o ano, e logo abaixo
   o juízo do ano numa linha. As três abas de previsão usam o mesmo juízo */
function hojeAnoHTML(S,d){
  const J=juizoDoAno(d); if(!J)return '';
  const D=juizoDoDia(d), H=juizoDiaHTML(D), A=J.A, M=ltMora(A);
  const roda=rodaSVG({asc:NATAL.asc,mc:NATAL.mc,cusps:NATAL.cusps,pts:NATAL.pts,sel:A,regidas:[J.casa],mora:M.vale,fecha:M.geo!==M.vale?M.geo:0,
    titulo:'mapa natal com a casa do ano acesa'});
  const quem=ltConduz(S).map(x=>'<li><button class="hj-q" data-nx-ir="'+x.k+'"><i>'+PT_GLYPH[x.k]+'\uFE0E</i>'
    +'<span><b>'+PT_NAME[x.k]+'</b> <em>'+x.nome.toLowerCase()+' ('+x.quando+')</em><small>'+cap1(x.txt)+'</small></span></button></li>').join('');
  /* dia com contato: abre o dia, com o ano logo abaixo. Sem contato, abre o ano */
  const ano=juizoFraseHTML(J,d), ler='<button class="lk" data-ano-ir>Ler o juízo do ano</button>';
  return '<section class="hj-ano"><div class="hj-frase">'+(H.t?'<h2>'+H.t+'</h2><p>'+H.p+'</p>'
      +(H.mais.length?'<ul class="hj-mais">'+H.mais.map(m=>'<li><i>'+m.h+'</i>'+m.txt+'</li>').join('')+'</ul>':'')
      +'<div class="hj-doano"><h3>O ano</h3><p>'+ano+'</p>'+ler+'</div>':'<h2>'+ano+'</h2><p>'+H.p+'</p>'+ler)+'</div>'
    +'<figure class="hj-roda" data-goto-tab="natal">'+roda
      +'<figcaption>Casa '+J.casa+': o assunto do ano. '+cap1(ltPl(A))+', regente dela, '+M.txt+'.</figcaption></figure>'
    +'<div class="hj-quem"><h3>Quem conduz agora</h3><ul>'+quem+'</ul></div></section>';
}
/* os três temas mais ativos do dia e as formas mais plausíveis: a mesma
   conta da aba Probabilidades, com a hipótese de base sempre à vista */
function hojeAtivosHTML(){
  if(typeof dailyActivation!=='function')return '';
  let R=null; try{R=dailyActivation(hojeLocal(),{});}catch(e){return '';}
  if(!R||R.semMapa)return '';
  const top=R.temas.filter(t=>t.bruto>0).slice(0,3), tec=modoTecnico();
  if(!top.length)return '<p class="hj-vaz">Nenhum tema se destaca hoje.</p>';
  let formas='';
  try{ const M=manifRanking(R,{limite:9});
    const li=(x,c)=>'<li'+(c?' class="'+c+'"':'')+'>'+(tec?'<em>'+x.share.toFixed(0)+'%</em>':'')+x.texto+'</li>';
    formas='<h4>Como pode aparecer</h4><ul class="hj-pforma'+(tec?'':' s')+'">'
      +M.barras.filter(x=>x.tipo!=='nada').slice(0,3).map(x=>li(x)).join('')
      +(tec&&M.nada?li(M.nada,'hj-pnada'):'')+'</ul>';
  }catch(e){ console.error('formas possíveis em Hoje:',e); }
  return '<ul class="hj-at">'+top.map(t=>'<li><div><b>'+t.rotulo+'</b><span>casa '+t.casa+'</span>'+(tec?'<i>'+t.indice+'</i>':'')+'</div>'
      +(tec?'<u style="--v:'+Math.max(2,Math.min(100,t.indice))+'%"></u>':'')+'</li>').join('')+'</ul>'
    +(tec?'<p class="hj-nota">Convergência de hoje, de 0 a 100: o peso somado das técnicas sobre cada tema. Não é chance de acontecer.</p>'
      :'<p class="hj-nota">Do mais tocado ao menos tocado hoje.</p>')
    +formas+'<button class="lk" data-goto-tab="prob">Ver todas as probabilidades</button>';
}
function renderHoje(){
  const el=$('hoje-body'); if(!el)return;
  if(typeof NATAL==='undefined'||!NATAL){el.innerHTML=emptyState();return;}
  const d=new Date(), S=(typeof tempoState==='function')?tempoState(d):null;
  /* idade CIVIL — a mesma que decide a profecção */
  const idade=(typeof idadeCivil==='function')?idadeCivil(d)
            : (typeof ageAt==='function'?Math.floor(ageAt(d)):null);
  el.innerHTML=hojeCabecalho(d,idade)+hojeAnoHTML(S,d)
    +'<div class="hj-2">'
      +'<section class="hj-s"><h3>Assuntos de hoje</h3>'+hojeAtivosHTML()+'</section>'
      +'<section class="hj-s"><h3>Próximas datas</h3>'+hojeProximosHTML(d,S)+'</section>'
    +'</div>'
    +'<details class="dob"><summary>Trânsitos de hoje, com entrada, exato e saída</summary>'+hojeTransitosHTML(d)+'</details>'
    +'<details class="dob"><summary>Os quatro ciclos vigentes, em detalhe</summary>'+hojeCiclosHTML(S)+'</details>'
    +'<details class="dob"><summary>Senhores natais: Oikodespotes e Daimon, com o cálculo</summary>'
      +((typeof senhoresHTML==='function')?senhoresHTML(d):'')+'</details>';
}
