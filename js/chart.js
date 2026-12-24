/* ============================================================
   CHART.JS — construtor genérico: do texto colado à estrutura
   interpretativa completa. Define os globais que o resto usa:
   NATAL, BIRTH, FIRD, RS_DATA, RSMETA, ERA_TXT,
   NATAL_ASP, PROMESSAS, STR, EL, MO, HAS, CHARTMETA.
   ============================================================ */
let NATAL=null, BIRTH=null, FIRD=[], RS_DATA={}, RSMETA={angular:{},echo:{}};
let ERA_TXT={}, NATAL_ASP={}, PROMESSAS=[], STR={}, EL={}, MO={}, HAS={}, CHARTMETA={};

const n360=x=>{x%=360;return x<0?x+360:x;};
const adiff=(a,b)=>{let d=Math.abs(n360(a)-n360(b))%360;return d>180?360-d:d;};
/* minuto arredondado, sem nunca virar 30°: 29°59′56″ de Câncer ainda é Câncer */
const minutosNoSigno=L=>Math.min(1799,Math.round((n360(L)%30)*60));
const zfmt=L=>{const s=Math.floor(n360(L)/30),t=minutosNoSigno(L);return SG[s]+' '+Math.floor(t/60)+'°'+String(t%60).padStart(2,'0')+'′';};
const signOf=L=>Math.floor(n360(L)/30);
/* termLord vive agora em termos.js, que trata os limites como SISTEMAS
   selecionáveis (egípcio e ptolomaico) e devolve também o segmento. */
/* ---------- regra dos 5°: posição liminar graduada ----------
   Um planeta a menos de 5° da cúspide seguinte NÃO troca simplesmente de casa:
   participa fortemente da casa seguinte (main) e conserva a anterior como fundo (back).
   O peso da casa seguinte cresce com a proximidade da cúspide:
   0–1° ≈ 0.95–0.88 (quase integral) · 1–3° ≈ 0.88–0.74 (muito forte) ·
   3–5° ≈ 0.74–0.60 (compartilhada, predominância moderada). Interpolação linear contínua. */
function liminalOf(L,cusps){
  for(let i2=0;i2<12;i2++){const a=cusps[i2],b=cusps[(i2+1)%12];
    if(a===null||b===null)continue;
    const span=n360(b-a),off=n360(L-a);
    if(off<span){
      const dist=span-off;
      if(dist<5) return {main:(i2+1)%12+1, back:i2+1, w:0.95-(dist/5)*0.35, dist};
      return {main:i2+1, back:null, w:1, dist:null};
    }}
  return {main:1,back:null,w:1,dist:null};
}
function houseByRule(L,cusps){ // casa funcional (quadrante + regra dos 5°)
  return liminalOf(L,cusps).main;
}
/* dignityOf e aspectBetween vivem em dignidades.js — motor único */
/* ---------- construir NATAL a partir do parse ---------- */
/* ---------- precisão: os segundos de volta ao mapa salvo ----------
   O texto salvo guarda graus e minutos; o cálculo precisa dos segundos. Meio
   minuto de arco no Sol são doze minutos de relógio na revolução: até 2,6° no
   Ascendente dela, e 26° na de Vênus. Quando o texto foi gerado pelo próprio
   app, as dezenove posições batem com o recálculo dentro de meio minuto: aí
   vale o valor exato. Mapa colado de outra fonte não bate em tudo e fica como
   a pessoa o colou. */
function comSegundos(parsed,birthISO){
  const pl=(typeof STATE!=='undefined'&&STATE.natal&&STATE.natal.place)||null;
  if(typeof Astronomy==='undefined'||!pl||!isFinite(pl.lat)||!isFinite(pl.lon))return parsed;
  let ex; try{ex=computeChart(new Date(birthISO),pl.lat,pl.lon);}catch(e){return parsed;}
  const bate=(a,b)=>a!=null&&b!=null&&adiff(a,b)<=31/3600;
  const ok=Object.keys(PT_NAME).every(k=>parsed.pts[k]&&bate(parsed.pts[k].lon,ex.pts[k].lon))
    &&parsed.cusps.every((c,i)=>bate(c,ex.cusps[i]));
  if(!ok)return parsed;
  const pts=Object.assign({},parsed.pts);
  Object.keys(ex.pts).forEach(k=>{if(pts[k])pts[k]=Object.assign({},pts[k],{lon:ex.pts[k].lon});});
  return Object.assign({},parsed,{pts,cusps:ex.cusps.slice(),asc:ex.asc,mc:ex.mc});
}
function buildChart(parsed, birthISO, sectMode, name){
  // cúspide ausente NÃO vira 0° de Áries — interrompe e informa o que falta
  const faltando=[];
  parsed.cusps.forEach((c,i)=>{if(c===null)faltando.push(i+1);});
  if(parsed.asc===null)faltando.push(1);
  if(faltando.length){
    const uniq=[...new Set(faltando)].sort((a,b)=>a-b);
    throw new Error('Cúspides ausentes (casas '+uniq.join(', ')+'). O cálculo foi interrompido: informe todas as 12 cúspides — nenhuma é assumida como 0° de Áries.');
  }
  parsed=comSegundos(parsed,birthISO);
  const cusps=parsed.cusps.slice();
  const asc=parsed.asc, mcv=parsed.mc!==null?parsed.mc:cusps[9];
  BIRTH=new Date(birthISO).getTime();
  /* seita — posição geométrica do Sol em relação ao eixo Ascendente–Descendente.
     O horizonte corta a eclíptica exatamente no Asc e no Desc, então o teste é
     exato: 0°–180° a partir do Ascendente são as casas 1 a 6, abaixo do
     horizonte; 180°–360° são as casas 7 a 12, acima. Não se aplica aqui a
     regra dos 5°, que é de leitura de casa e chegava a inverter a seita de um
     Sol a menos de 5° da cúspide da 7ª. */
  const solAcimaHorizonte=n360(parsed.pts.sun.lon-asc)>=180;
  let sect=sectMode&&sectMode!=='auto'?sectMode:(solAcimaHorizonte?'diurno':'noturno');
  FIRD=firdSerie(sect);
  // lotes
  const sunL=parsed.pts.sun.lon, moonL=parsed.pts.moon.lon;
  const fortL=parsed.pts.fort?parsed.pts.fort.lon:n360(sect==='diurno'?asc+moonL-sunL:asc+sunL-moonL);
  const spiritL=n360(sect==='diurno'?asc+sunL-moonL:asc+moonL-sunL);
  // pontos com dignidades
  const pts={}, order=['sun','moon','mercury','venus','mars','jupiter','saturn','nn','sn','fort'];
  // força acidental: angular +2 · sucedente +1 · cadente 0 · casas 6/8/12 penalizam (−2)
  const angBonus=h=>([1,4,7,10].includes(h)?2:[2,5,8,11].includes(h)?1:0)-([6,8,12].includes(h)?2:0);
  order.forEach(k=>{
    const src=parsed.pts[k]; if(!src&&k!=='fort')return;
    const lon=src?src.lon:fortL;
    const retro=src?src.retro:false;
    const lim=liminalOf(lon,cusps);
    const h=lim.main;
    let dig='—';
    if(PT_NAME[k]){const d=dignityOf(k,lon,retro,sunL,sect==='diurno');dig=d.tags.join(' · ');
      // ponderação liminar: casa principal pesa w, a de fundo pesa 1-w
      let acc=lim.back?lim.w*angBonus(lim.main)+(1-lim.w)*angBonus(lim.back):angBonus(h);
      // colado num ângulo (≤3° da cúspide angular): mais forte que estar apenas dentro da casa
      if(lim.back&&[1,4,7,10].includes(lim.main)&&lim.dist<=3) acc+=1;
      STR[k]=Math.max(1,Math.min(8,4+d.pts+Math.round(acc)));}
    pts[k]={g:PT_GLYPH[k],nm:PT_FULL[k],lon,h,hBack:lim.back,limW:lim.w,limDist:lim.dist,dig,retro,star:''};
  });
  pts.spirit={g:PT_GLYPH.spirit,nm:'Espírito',lon:spiritL,h:houseByRule(spiritL,cusps),dig:'regido por '+PT_NAME[SIGN_RULER[signOf(spiritL)]],star:''};
  // estrelas → anexar aos pontos / ângulos
  const angStars=[];
  (parsed.stars||[]).forEach(st=>{
    const gloss=STAR_MEANINGS[st.star]||null;
    const line=st.star+(st.orb!==null?(' '+Math.floor(st.orb)+'°'+String(Math.round((st.orb%1)*60)).padStart(2,'0')+'′'):'')+(gloss?(' — '+gloss):'');
    if(st.who==='asc'||st.who==='mc'||st.who==='ic'||st.who==='dsc') angStars.push([st.who.toUpperCase(),line]);
    else if(pts[st.who]) pts[st.who].star=(pts[st.who].star?pts[st.who].star+' · ':'')+line;
  });
  order.concat(['spirit']).forEach(k=>{if(pts[k]&&!pts[k].star)pts[k].star='—';});
  // estrelas violentas derrubam força; reais protetoras somam — o senhor da genitura
  // exige dignidade essencial E acidental (Vênus domiciliada na 12ª ☌ Algol não preside)
  const STAR_MALUS={'Algol':-2,'Scheat':-1,'Alphard':-1,'Antares':-1};
  const STAR_BONUS={'Regulus':1,'Spica':1};
  Object.keys(PT_NAME).forEach(k=>{
    const p=pts[k]; if(!p||!p.star||p.star==='—')return;
    Object.entries(STAR_MALUS).forEach(([s,v])=>{if(p.star.includes(s))STR[k]=Math.max(1,(STR[k]||4)+v);});
    Object.entries(STAR_BONUS).forEach(([s,v])=>{if(p.star.includes(s))STR[k]=Math.min(8,(STR[k]||4)+v);});
  });
  // regências das casas
  const rulers={}; for(let h=1;h<=12;h++) rulers[h]=SIGN_RULER[signOf(cusps[h-1])];
  // aspectos entre planetas (dos dados; completar por cálculo se não vieram)
  const PL=['sun','moon','mercury','venus','mars','jupiter','saturn'];
  /* motor único: se o arquivo não trouxe aspectos, recompõe-se por cálculo */
  let asp=(parsed.aspects||[]).slice();
  const aspRecompostos=!asp.length;
  if(aspRecompostos)asp=aspectosDe(lonsDe(pts),PL);
  NATAL_ASP={}; HAS={};
  asp.forEach(x=>{
    const gl=ASPECTS.find(A=>A[0]===x.ang)[1], cls=ASPECTS.find(A=>A[0]===x.ang)[2];
    const line=gl+' '+PT_GLYPH[x.b]+' '+(x.orb!==null?x.orb.toFixed(2).replace('.','°').slice(0,5)+'′':'');
    (NATAL_ASP[x.a]=NATAL_ASP[x.a]||[]).push(gl+' '+PT_GLYPH[x.b]+(x.orb!==null?(' '+fmtOrb(x.orb)):''));
    (NATAL_ASP[x.b]=NATAL_ASP[x.b]||[]).push(gl+' '+PT_GLYPH[x.a]+(x.orb!==null?(' '+fmtOrb(x.orb)):''));
    HAS[x.a+'_'+x.b+'_'+cls]=true; HAS[x.b+'_'+x.a+'_'+cls]=true;
  });
  // recepções
  const receptions=[], recPairs={};
  asp.forEach(x=>{
    [[x.a,x.b],[x.b,x.a]].forEach(([g,hst])=>{ // hst hospeda g?
      const sg=signOf(pts[g].lon);
      if(SIGN_RULER[sg]===hst||EXALT[hst]===sg){
        receptions.push(PT_GLYPH[hst]+' recebe '+PT_GLYPH[g]+' ('+(SIGN_RULER[sg]===hst?'domicílio':'exaltação')+', '+ASPECTS.find(A=>A[0]===x.ang)[1]+')');
        recPairs[g]=recPairs[g]||[]; recPairs[g].push(hst);
        pts[g].dig+=' · recebido por '+PT_GLYPH[hst];
      }
    });
  });
  // recepção mútua
  Object.keys(recPairs).forEach(g=>{(recPairs[g]||[]).forEach(hst=>{
    if((recPairs[hst]||[]).includes(g)&&g<hst) receptions.push('recepção mútua: '+PT_GLYPH[g]+' ⇄ '+PT_GLYPH[hst]);
  });});
  // dispositores: cadeia e anéis / dispositor final
  const dispOf={}; PL.forEach(k=>{if(pts[k])dispOf[k]=SIGN_RULER[signOf(pts[k].lon)];});
  const finals=[],loops=[];
  PL.forEach(k=>{if(!pts[k])return;
    let cur=k,seen=[k];
    for(let s2=0;s2<9;s2++){const d=dispOf[cur];
      if(d===cur){if(!finals.includes(cur))finals.push(cur);break;}
      if(seen.includes(d)){const loop=seen.slice(seen.indexOf(d));if(loop.length>1&&!loops.find(l=>l.join()===loop.join()))loops.push(loop);break;}
      seen.push(d);cur=d;}
  });
  // elementos/modos ponderados (Asc, Sol, Lua, regente do Asc ×3)
  EL={fogo:0,terra:0,ar:0,'água':0}; MO={cardinal:0,fixo:0,'mutável':0};
  const w3=[['asc',asc],['sun',sunL],['moon',moonL],['ruler',pts[rulers[1]]?pts[rulers[1]].lon:asc]];
  w3.forEach(([_,L])=>{EL[SIGN_ELEM[signOf(L)]]+=3;MO[SIGN_MODE[signOf(L)]]+=3;});
  PL.forEach(k=>{if(pts[k]){EL[SIGN_ELEM[signOf(pts[k].lon)]]+=1;MO[SIGN_MODE[signOf(pts[k].lon)]]+=1;}});
  NATAL={sect,asc,mc:mcv,cusps,pts,rulers,aspRecompostos,houseTheme:HOUSE_SHORT,angStars,
    loop:loops[0]||[], meta:{receptions,finals,loops,name:nomeLimpo(name)||'mapa',ascRuler:rulers[1]}};
  // textos derivados
  buildEraTexts(); buildAspLabels(); buildOlavoFallback(); buildPromises(); buildConteudoDyn();
  CHARTMETA.temper=(typeof temperEngine==='function')?temperEngine():null;
  /* mapa novo (ou reconstruído com outra configuração) invalida a hipótese
     tipológica em cache. Navegar no TEMPO não a invalida — só o mapa muda
     os fatos de que ela depende. */
  if(typeof tipInvalidar==='function')tipInvalidar();
  if(typeof rsAnoInvalidar==='function')rsAnoInvalidar();
  return NATAL;
}
function fmtOrb(o){return Math.floor(o)+'°'+String(Math.round((o%1)*60)).padStart(2,'0')+'′';}
function ruledHousesOf(k){return Object.entries(NATAL.rulers).filter(([h,r])=>r===k).map(([h])=>+h);}
function buildEraTexts(){
  ERA_TXT={};
  FIRD.forEach(([k,nm])=>{
    if(!PT_NAME[k]){ERA_TXT[nm]=k==='nn'?'Capítulo breve de acréscimo nos assuntos da casa do Nodo Norte.':'Capítulo breve de soltura e síntese (Nodo Sul).';return;}
    const ru=ruledHousesOf(k), p=NATAL.pts[k];
    // distingue: assunto administrado (regidas) x campo de execução (ocupada) x condição
    ERA_TXT[nm]=PT_NAME[k]+' administra a '+ru.map(h=>h+'ª').join(' e a ')+' ('+ru.map(h=>HOUSE_THEME[h]).join('; ')+')'
      +' e executa esses assuntos na casa '+p.h+' ('+HOUSE_THEME[p.h]+'); '+condDelivery(k)+'. '
      +'Esses assuntos permanecem em primeiro plano durante o ciclo.';
  });
}
function buildAspLabels(){/* NATAL_ASP já montado em buildChart */}
function buildOlavoFallback(){

  const NAT={sun:'a vontade e a identidade',moon:'o sentir e os hábitos',mercury:'a razão e a palavra',venus:'o afeto e o gosto',mars:'a força e o corte',jupiter:'a expansão e a fé',saturn:'o limite e a estrutura'};
  // tentar substituir pelo corpus (assíncrono, não bloqueia)
}
/* ---------- motor de promessas por múltiplos testemunhos ----------
   Uma promessa nasce da relação REGÊNCIA × POSIÇÃO (regente de X na casa Y)
   e só é registrada quando há ≥2 testemunhos natais convergentes.
   É classificada: forte · disponível · condicional · conflitiva · latente. */
function buildPromises(){
  PROMESSAS=[];
  const PL=['sun','moon','mercury','venus','mars','jupiter','saturn'];
  const angulars=NATAL.meta.angStars; // (não usado aqui)
  const yearsForHouses=hs=>{const out=[];const by=new Date(BIRTH).getUTCFullYear();
    for(let a=0;a<75&&out.length<10;a++){if(hs.includes(((a)%12)+1))out.push(by+a);}return out;};
  const vitalHouses={}; // casa ocupada por Asc/MC/Sol/Lua/Fortuna/Espírito → reforço temático
  [['asc',1],['mc',10]].forEach(()=>{});
  ['sun','moon','fort','spirit'].forEach(pt=>{const p=NATAL.pts[pt];if(p)vitalHouses[p.h]=(vitalHouses[pt]||0);});
  const vitalSet=new Set();
  ['sun','moon','fort','spirit'].forEach(pt=>{const p=NATAL.pts[pt];if(p)vitalSet.add(p.h);});
  vitalSet.add(1); vitalSet.add(NATAL.pts.mc?houseByRule(NATAL.mc,NATAL.cusps):10);

  PL.forEach(k=>{
    const p=NATAL.pts[k]; if(!p)return;
    const ru=ruledHousesOf(k); if(!ru.length)return;
    const occ=p.h;
    // casas do tema: as regidas + a ocupada
    const casas=[...new Set(ru.concat(occ))];
    // ---- testemunhos ----
    const testemunhos=[];
    testemunhos.push('regência × posição: regente da '+ru.map(h=>h+'ª').join('/')+' posto na casa '+occ);
    let score=1;
    // angular
    if([1,4,7,10].includes(occ)){testemunhos.push(PT_NAME[k]+' angular na casa '+occ);score++;}
    // dignificado
    const dignified=(p.dig||'').includes('domicílio')||(p.dig||'').includes('exaltação');
    if(dignified){testemunhos.push(PT_NAME[k]+' dignificado ('+p.dig+')');score++;}
    // aspecto com outro regente relacionado
    PL.forEach(o=>{if(o===k)return;
      if(HAS[k+'_'+o+'_harm']||HAS[k+'_'+o+'_conj']){
        const or=ruledHousesOf(o);
        testemunhos.push(PT_NAME[k]+' em aspecto favorável a '+PT_NAME[o]+(or.length?(' (regente da '+or.map(h=>h+'ª').join('/')+')'):''));score++;}
    });
    // recepção
    const rec=NATAL.meta.receptions.filter(r=>r.includes(PT_GLYPH[k]));
    if(rec.length){testemunhos.push('recepção: '+rec.join('; '));score++;}
    // ponto vital repete tema (Asc/MC/Sol/Lua/Fort/Espírito em casa do tema)
    if(casas.some(h=>vitalSet.has(h))){testemunhos.push('ponto vital do mapa reforça o mesmo campo de casas');score++;}
    if(testemunhos.length<2)return; // exige ≥2 testemunhos convergentes
    // ---- condição ----
    const debil=(p.dig||'').includes('exílio')||(p.dig||'').includes('queda');
    const combust=(p.dig||'').includes('combusto');
    const tenseAsp=PL.some(o=>o!==k&&HAS[k+'_'+o+'_tens']);
    let cond;
    if(dignified||[1,4,7,10].includes(occ)||rec.length)cond='forte';
    else if(debil||combust)cond='condicional';
    else if(tenseAsp&&score>=3)cond='conflitiva';
    else cond='disponivel';
    // ---- título e texto (assunto administrado × campo de execução) ----
    const tagRu=HOUSE_TAG[ru[0]], tagOcc=HOUSE_TAG[occ];
    const t=ru.includes(occ)?(cap(tagOcc)+' como campo central'):(cap(tagRu)+' por meio de '+tagOcc);
    const fat='<b>'+PT_NAME[k]+'</b> rege a '+ru.map(h=>h+'ª').join(' e a ')+' ('+ru.map(h=>HOUSE_THEME[h]).join('; ')+') e está na casa '+occ+' ('+HOUSE_THEME[occ]+'): '
      +ru.map(h=>HOUSE_THEME[h].split(',')[0]).join(' e ')+' tendem a se desenvolver por meio de '+HOUSE_THEME[occ].split(',')[0]+'.';
    PROMESSAS.push({
      id:'prom-'+k, t, pl:k, casas, ruled:ru, occ,
      fat,
      cond, testemunhos,
      cond_manif:'Manifesta-se '+condDelivery(k)+'.',
      facilit:(rec.length?rec.join('; '):(dignified?'dignidade de '+PT_NAME[k]:'aspectos favoráveis a '+PT_NAME[k])),
      atencao:(debil?'debilidade essencial: tende a exigir mais esforço, revisão ou tempo':(combust?'combustão: o tema opera encoberto pela identidade':(tenseAsp?'aspecto tenso: pede conciliação':'sem debilidades essenciais relevantes detectadas'))),
      tec:'Ativação: firdária de '+PT_NAME[k]+'; profecção das casas '+casas.map(h=>h+'ª').join(', ')+'; '+PT_NAME[k]+' como Senhor do Ano; reforço na revolução selecionada; trânsitos a '+PT_NAME[k]+'.'});
  });
  // ordena por condição e força
  const rank={forte:0,disponivel:1,conflitiva:2,condicional:3,latente:4};
  PROMESSAS.sort((a,b)=>(rank[a.cond]-rank[b.cond])||(STR[b.pl]-STR[a.pl]));
  PROMESSAS=PROMESSAS.slice(0,8);
}
function cap(s){return s.charAt(0).toUpperCase()+s.slice(1);}
/* índice de convergência da ativação — delega ao motor de convergência
   (motor.js). Mantido o nome para compatibilidade com o restante do app.
   A pontuação é interna: serve para ORDENAR, não é probabilidade de evento. */
function scoreProm(pr, d){
  if(typeof promiseState==='function'){
    const st=promiseState(pr,d);
    const tier=st.estado==='ativada'?'promessa ativada':st.estado==='disponível'?'promessa disponível':'promessa latente';
    return {score:st.score, tier, estado:st.estado, factors:st.itens, papeis:st.papeis};
  }
  return {score:0,tier:'promessa latente',estado:'latente',factors:[]};
}
function buildConteudoDyn(){
  const sp=NATAL.pts.spirit, spr=SIGN_RULER[signOf(sp.lon)];
  CONTEUDO.daimon='O <b>Lote do Espírito a '+zfmt(sp.lon)+' (casa '+sp.h+')</b> é o daimon deste mapa — o Eu-celeste a integrar. Seu regente é <b>'+PT_NAME[spr]+'</b>, no natal na casa '+NATAL.pts[spr].h+' ('+NATAL.pts[spr].dig+'): a missão vital passa por converter os assuntos da casa '+sp.h+' ('+HOUSE_SHORT[sp.h]+') na direção que esse regente aponta ('+HOUSE_SHORT[NATAL.pts[spr].h]+').';
  const su=NATAL.pts.sun, mo=NATAL.pts.moon;
  CONTEUDO.solLua='O <b>Sol</b> ('+zfmt(su.lon)+', casa '+su.h+', '+su.dig+') é a fonte de direção; a <b>Lua</b> ('+zfmt(mo.lon)+', casa '+mo.h+', '+mo.dig+') é a receptora que encarna. Mapa '+NATAL.sect+': '+(NATAL.sect==='diurno'?'o Sol preside — a identidade manda e o sentir serve.':'a Lua preside — o sentir conduz e a identidade amadurece ao longo da vida.')+(NATAL.meta.receptions.length?(' Recepções ativas: '+NATAL.meta.receptions.join('; ')+'.'):'');
}
/* temperTestimonies foi substituída por temperEngine() em perfil.js */
/* ---------- Revolução Solar: interpretação automática ---------- */
function addRS(parsed, year){
  const by=new Date(BIRTH).getUTCFullYear(), age=year-by;
  /* fonte única: o senhor do ano vem de profAt(), pelo signo profectado.
     O regente da cúspide Placidus fica disponível em p.lordCuspide como
     critério alternativo — nomeado, nunca somado nem substituído. */
  const p=profAt(age);
  const lord=NATAL.pts[p.lordKey];
  const rsAscHouseNatal=parsed.asc!==null?houseByRule(parsed.asc,NATAL.cusps):null;
  const notes=[], angular=[];
  // Ascendente da RS em frase completa: signo → regente → casa natal onde cai
  let ascTxt;
  if(parsed.asc!==null){
    const ascSg=signOf(parsed.asc), ascRuler=SIGN_RULER[ascSg];
    const rsRulerPos=parsed.pts[ascRuler];
    ascTxt='A Revolução nasce com o <b>Ascendente em '+SIGNS[ascSg]+'</b>; quem governa o ano da Revolução é <b>'+PT_NAME[ascRuler]+'</b>'
      +(rsRulerPos?(', que está em '+SIGNS[signOf(rsRulerPos.lon)]+(rsRulerPos.h?(', casa '+rsRulerPos.h+' da própria Revolução'):'')):'')+'.'
      +(rsAscHouseNatal?(' Esse Ascendente cai na <b>casa '+rsAscHouseNatal+' natal</b> — '+HOUSE_BLUNT[rsAscHouseNatal]+'. É por aí que o ano entra.'):'');
  } else ascTxt='O Ascendente da Revolução não consta nos dados.';
  // Senhor do Ano (pela profecção), sem rodeio
  const rsLord=parsed.pts[p.lordKey];
  if(rsLord){
    const rsDiurno=(parsed.pts.sun&&parsed.asc!=null)?(n360(parsed.pts.sun.lon-parsed.asc)>=180):(NATAL.sect==='diurno');
    const d=dignityOf(p.lordKey,rsLord.lon,rsLord.retro,parsed.pts.sun?parsed.pts.sun.lon:undefined,rsDiurno);
    notes.push('Pela profecção por signos inteiros, o ano ativa '+SIGNS[p.signIdx]+' — casa '+p.houseN+', '+HOUSE_BLUNT[p.houseN]+' — e o Senhor do Ano é o regente desse signo, <b>'+PT_NAME[p.lordKey]+'</b>.'
      +(p.divergeCuspide?(' (Pelo critério alternativo das cúspides Placidus, a casa '+p.houseN+' começa em '+p.cuspSignNm+' e seria regida por '+PT_NAME[p.lordCuspide]+' — outro critério, não somado a este.)'):'')+'  Na Revolução ele está em '+SIGNS[signOf(rsLord.lon)]+(rsLord.h?(', casa '+rsLord.h):'')+', '+d.tags.join(', ')
      +(signOf(rsLord.lon)===signOf(lord.lon)?' — e <b>repete o signo natal</b>: promessa confirmada para este ano':'')+'.');
  } else notes.push('Pela profecção, o Senhor do Ano é '+PT_NAME[p.lordKey]+', mas ele não consta nos dados da Revolução.');
  // planetas da RS sobre pontos natais / retornos ao próprio grau
  Object.entries(parsed.pts).forEach(([k,rp])=>{
    if(!PT_NAME[k])return;
    Object.entries(NATAL.pts).forEach(([nk,np])=>{
      if(nk==='spirit')return;
      const o=adiff(rp.lon,np.lon);
      if(k==='sun'&&nk==='sun')return;
      if(o<1.2) notes.push(PT_NAME[k]+' da Revolução pousa exatamente sobre '+(k===nk?('o próprio lugar natal — <b>retorno de '+PT_NAME[k]+' ao grau de nascimento</b>'):('<b>'+np.nm+' natal</b>'))+' (distância de '+fmtOrb(o)+'): o que esse ponto promete no mapa é convocado neste ano');
    });
    if(rp.h&&[1,4,7,10].includes(rp.h)) angular.push(k);
    if(k!=='sun'&&signOf(rp.lon)===signOf(NATAL.pts[k]?NATAL.pts[k].lon:-99)&&k!==p.lordKey)
      notes.push(PT_NAME[k]+' volta ao signo que ocupa no natal — reforço da promessa desse planeta no ano');
  });
  // aglomerados por casa da RS
  const byH={}; Object.entries(parsed.pts).forEach(([k,rp])=>{if(PT_NAME[k]&&rp.h){(byH[rp.h]=byH[rp.h]||[]).push(PT_NAME[k]);}});
  Object.entries(byH).forEach(([h,arr])=>{if(arr.length>=3)notes.push('Três ou mais planetas ('+arr.join(', ')+') concentram-se na casa '+h+' da Revolução: o ano converge para '+HOUSE_SHORT[h]);});
  /* ---- aspectos da Revolução: recompostos quando o arquivo não os traz ----
     O natal já fazia isto; a Revolução não, e por isso a pontuação de
     trânsitos ficava dependente de o arquivo importado trazer a lista de
     aspectos. Sem ela, RSMETA.echo[ano] saía vazio e o critério “repete
     aspecto presente na Revolução” nunca somava. Uma técnica, um motor. */
  let rsAsp=(parsed.aspects||[]).filter(a=>a.orb!==null);
  const rsAspRecompostos=!rsAsp.length;
  let rsAspErro=null;
  if(rsAspRecompostos){
    /* ASP_PL vem de dignidades.js, que é o motor único de aspectos. Não se
       usa aqui a lista local de buildChart: ela é privada daquela função,
       e referenciá-la lançava ReferenceError — que um catch silencioso
       transformava em "zero aspectos", exatamente o sintoma relatado. */
    try{ rsAsp=aspectosDe(lonsDe(parsed.pts), ASP_PL); }
    catch(e){ rsAsp=[]; rsAspErro=e.message; console.error('RS: aspectos não recompostos —',e); }
  }
  // aspectos mais apertados
  const asps=rsAsp.slice().sort((a,b)=>a.orb-b.orb).slice(0,3)
    .map(a=>PT_NAME[a.a]+' '+({harm:'em harmonia com',tens:'em tensão com',conj:'em conjunção com'})[ASPECTS.find(A=>A[0]===a.ang)[2]]+' '+PT_NAME[a.b]+' ('+fmtOrb(a.orb)+')');
  if(asps.length)notes.push('Os aspectos mais exatos da Revolução: '+asps.join('; '));
  // estrelas nos ângulos e no senhor
  const angSt=(parsed.stars||[]).filter(s=>['asc','mc','ic','dsc'].includes(s.who))
    .map(s=>'o '+s.who.toUpperCase()+' da Revolução em conjunção com a estrela '+s.star+(STAR_MEANINGS[s.star]?(' — '+STAR_MEANINGS[s.star]):''));
  const lordSt=(parsed.stars||[]).filter(s=>s.who===p.lordKey).map(s=>PT_NAME[s.who]+' em conjunção com a estrela '+s.star+(STAR_MEANINGS[s.star]?(' — '+STAR_MEANINGS[s.star]):''));
  RSMETA.angular[year]=angular;
  RSMETA.echo[year]=rsAsp.map(a=>[a.a,a.b,a.ang]);
  RS_DATA[year]={
    asc:ascTxt,
    aspectos:rsAsp, aspRecompostos:rsAspRecompostos, aspErro:rsAspErro,
    destaque:notes.join('. ')+'.',
    estrelas:(angSt.concat(lordSt).join('; ')||'sem estrelas nos ângulos da Revolução'),
    raw:parsed};
  return RS_DATA[year];
}
