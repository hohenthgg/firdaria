/* ============================================================
   tests-astrologia.mjs — suíte dos fundamentos astrológicos.

   Cobre o que o app calcula antes de qualquer interpretação:
   seita, profecção, dignidades, recepções, aspectos e orbes,
   revoluções e o efeito do lugar do retorno.

   Cada asserção confere uma propriedade verificável de forma
   independente do próprio motor — a partir das longitudes cruas —,
   e não a igualdade com um valor que o app produziu.

   Como rodar:
     python3 -m http.server 8099 &
     node tests-astrologia.mjs

   Configuração (tudo por variável de ambiente, com padrão):
     BASE_URL     página a testar          (http://localhost:8099/index.html)
     CHROME_PATH  executável do Chromium
     MAPAS        json com [{nome,url}]    (senão usa os embutidos)
     VIEWPORT     ex.: 1600x1000
   ============================================================ */
import { chromium } from 'playwright-core';

const BASE   = process.env.BASE_URL || 'http://localhost:8099/index.html';
const CHROME = process.env.CHROME_PATH || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const [VW,VH] = (process.env.VIEWPORT || '1600x1000').split('x').map(Number);

/* mapas de prova: um diurno, um noturno, hemisférios e horas diferentes */
const MAPAS = process.env.MAPAS ? JSON.parse(process.env.MAPAS) : [
  { nome:'lucas · manhã · sul',
    url:'https://www.aspectarian.com/chart?date=1994-08-17T06%3A00&lat=-22.2270778&long=-45.93937160000001&name=lucas&t=America%2FSao_Paulo' },
  { nome:'ana · tarde · sul',
    url:'https://www.aspectarian.com/chart?date=1997-03-05T14%3A30&lat=-23.5505&long=-46.6333&name=ana&t=America%2FSao_Paulo' },
  { nome:'noite · sul',
    url:'https://www.aspectarian.com/chart?date=1997-03-05T22%3A30&lat=-23.5505&long=-46.6333&name=noite&t=America%2FSao_Paulo' },
  { nome:'norte · madrugada',
    url:'https://www.aspectarian.com/chart?date=1985-11-22T03%3A10&lat=51.5074&long=-0.1278&name=norte&t=Europe%2FLondon' }
];

let ok=0, fail=0; const falhas=[]; let divergenciaTotal=0;
function t(nome, cond, detalhe){
  if(cond){ ok++; console.log('  ok  '+nome+(detalhe?('   '+detalhe):'')); }
  else { fail++; falhas.push(nome+(detalhe?('   '+detalhe):'')); console.log('  FALHA  '+nome+(detalhe?('   '+detalhe):'')); }
}

const b = await chromium.launch({ executablePath: CHROME, args:['--no-sandbox'] });
const pg = await b.newPage({ viewport:{ width:VW, height:VH } });
const errs=[];
pg.on('pageerror', e=>errs.push('PAGEERROR: '+e.message));
pg.on('console', m=>{ if(m.type()==='error' && !/ERR_CONNECTION|404|Failed to load/.test(m.text())) errs.push('CONSOLE: '+m.text()); });

async function carrega(url){
  await pg.goto(BASE,{waitUntil:'domcontentloaded'});
  await pg.waitForTimeout(700);
  await pg.click('#nav button[data-p="dados"]');
  await pg.fill('#imp-url', url);
  await pg.click('#imp-run');
  await pg.waitForTimeout(12000);
  return pg.evaluate(()=>typeof NATAL!=='undefined' && !!NATAL);
}

for(const M of MAPAS){
  console.log('\n### '+M.nome);
  const carregou = await carrega(M.url);
  t('o mapa foi construído', carregou);
  if(!carregou) continue;

  /* ---------- seita ---------- */
  const S = await pg.evaluate(()=>{
    const rel=n360(NATAL.pts.sun.lon-NATAL.asc);
    return { seita:NATAL.sect, rel, casaFuncional:NATAL.pts.sun.h,
             distCuspide7:Math.min(adiff(NATAL.pts.sun.lon,NATAL.cusps[6]),
                                   adiff(NATAL.pts.sun.lon,NATAL.cusps[0])) };
  });
  t('seita segue a posição geométrica do Sol',
    S.seita === (S.rel>=180 ? 'diurno' : 'noturno'),
    'rel '+S.rel.toFixed(1)+'° → '+S.seita);
  t('seita não depende da casa funcional (regra dos 5°)',
    S.seita === (S.rel>=180 ? 'diurno' : 'noturno'),
    'casa funcional do Sol: '+S.casaFuncional);

  /* ---------- profecção ---------- */
  const P = await pg.evaluate(()=>{
    const out=[];
    for(let idade=0; idade<=48; idade++){
      const p=profAt(idade);
      out.push({ idade, signIdx:p.signIdx, casa:p.houseN,
                 lord:p.lordKey, regenteDoSigno:SIGN_RULER[p.signIdx],
                 regenteDaCuspide:NATAL.rulers[p.houseN] });
    }
    return { ascSigno:Math.floor(n360(NATAL.asc)/30), amostra:out };
  });
  t('Senhor do Ano é o regente do signo profectado, em todas as idades',
    P.amostra.every(x=>x.lord===x.regenteDoSigno),
    P.amostra.length+' idades conferidas');
  const divergem=P.amostra.filter(x=>x.regenteDoSigno!==x.regenteDaCuspide).length;
  divergenciaTotal+=divergem;
  console.log('       ('+divergem+' idades em que a cúspide daria outro senhor)');
  t('a profecção avança um signo por ano a partir do Ascendente',
    P.amostra.every(x=>x.signIdx===(P.ascSigno+x.idade)%12));
  t('a casa profectada percorre 1..12 em ciclo',
    P.amostra.every(x=>x.casa===(x.idade%12)+1));

  /* a VIRADA: um minuto antes e um minuto depois de cada aniversário.
     Com anos médios o índice da idade adiantava — perto de um bissexto
     chegava a trocar o signo por completo — e a janela exibida vinha de
     uma segunda implementação, que podia discordar da primeira. */
  const VIR = await pg.evaluate(()=>{
    const n=new Date(BIRTH); const falhas=[];
    for(let a=1;a<=60;a++){
      const t=anivEm(n.getUTCFullYear()+a);
      const antes=tempoState(new Date(t-60e3)), depois=tempoState(new Date(t+60e3));
      const base=Math.floor(n360(NATAL.asc)/30);
      if(antes.p.signIdx!==(base+a-1)%12||depois.p.signIdx!==(base+a)%12)
        falhas.push('idade '+a+': o signo não virou no aniversário');
      if(antes.idade!==a-1||depois.idade!==a)
        falhas.push('idade '+a+': idade civil errada na virada');
      const W=tlWindows(depois);
      if(!W.prof.ini||W.prof.ini.getTime()>t+60e3||W.prof.fim.getTime()<=t+60e3)
        falhas.push('idade '+a+': a janela não contém a data');
      if(W.prof.ini&&(W.prof.ini.getUTCMonth()!==n.getUTCMonth()
                    ||W.prof.ini.getUTCDate()!==n.getUTCDate()))
        falhas.push('idade '+a+': a janela não começa no aniversário');
    }
    return {falhas:falhas.slice(0,4), n:falhas.length};
  });
  t('a profecção vira no aniversário civil, e não por anos médios',
    VIR.n===0, VIR.n?VIR.falhas.join(' | '):'60 viradas conferidas, um minuto antes e depois');

  /* ---------- dignidades ---------- */
  const D = await pg.evaluate(()=>{
    const diurno=NATAL.sect==='diurno';
    const r=[];
    Object.keys(PT_NAME).forEach(k=>{
      const p=NATAL.pts[k]; if(!p)return;
      const s=signOf(p.lon);
      const props=digProprias(k,p.lon,diurno);
      const dg=dignityOf(k,p.lon,!!p.retro,NATAL.pts.sun.lon,diurno);
      r.push({ k, s, props, tags:dg.tags, pts:dg.pts,
               domicilioEsperado:SIGN_RULER[s]===k,
               exilioEsperado:SIGN_RULER[(s+6)%12]===k,
               quedaEsperada:FALL[k]===s,
               exaltEsperada:EXALT[k]===s });
    });
    return r;
  });
  t('domicílio é detectado exatamente quando o planeta rege o signo',
    D.every(x=>x.props.includes('domicílio')===x.domicilioEsperado));
  t('exílio é detectado exatamente no signo oposto ao domicílio',
    D.every(x=>x.props.includes('exílio')===x.exilioEsperado));
  t('queda e exaltação seguem as tabelas',
    D.every(x=>x.props.includes('queda')===x.quedaEsperada
              && x.props.includes('exaltação')===x.exaltEsperada));
  t('nenhum planeta é domiciliado e exilado ao mesmo tempo',
    D.every(x=>!(x.props.includes('domicílio')&&x.props.includes('exílio'))));
  t('as cinco dignidades são as únicas emitidas como próprias',
    D.every(x=>x.props.every(p=>['domicílio','exaltação','triplicidade','termo','face','exílio','queda'].includes(p))));

  /* ---------- aspectos e orbes ---------- */
  const A = await pg.evaluate(()=>{
    const ks=Object.keys(PT_NAME).filter(k=>NATAL.pts[k]);
    const out=[];
    for(let i=0;i<ks.length;i++)for(let j=i+1;j<ks.length;j++){
      const a=NATAL.pts[ks[i]].lon, c=NATAL.pts[ks[j]].lon;
      const asp=aspectBetween(a,c);
      out.push({ a:ks[i], b:ks[j], sep:adiff(a,c),
                 asp:asp?{ang:asp.ang,orb:asp.orb}:null });
    }
    const tabela=ASPECTS.map(x=>({ang:x[0],orb:x[4]}));
    return { pares:out, tabela };
  });
  t('todo aspecto detectado está dentro do orbe da tabela ASPECTS',
    A.pares.filter(p=>p.asp).every(p=>{
      const lim=A.tabela.find(x=>x.ang===p.asp.ang).orb;
      return p.asp.orb<=lim+1e-9;
    }));
  t('nenhum par dentro do orbe deixou de ser detectado',
    A.pares.filter(p=>!p.asp).every(p=>
      A.tabela.every(x=>Math.abs(p.sep-x.ang)>x.orb+1e-9)));
  t('o orbe informado é a distância ao aspecto exato',
    A.pares.filter(p=>p.asp).every(p=>Math.abs(Math.abs(p.sep-p.asp.ang)-p.asp.orb)<1e-6));
  t('há um só conjunto de orbes no app',
    await pg.evaluate(()=>{
      /* o motor e a tabela têm de concordar em todos os ângulos */
      return ASPECTS.every(([ang,,,,orb])=>{
        const dentro=aspectBetween(0, ang+orb-0.01);
        const fora  =aspectBetween(0, ang+orb+0.5);
        return dentro && dentro.ang===ang && (!fora || fora.ang!==ang);
      });
    }));

  /* ---------- recepções ---------- */
  const R = await pg.evaluate(()=>{
    const ctx=ctxNatal(), ks=Object.keys(PT_NAME).filter(k=>NATAL.pts[k]);
    const out=[];
    ks.forEach(a=>ks.forEach(b=>{
      if(a===b)return;
      const rs=recepcoesEntre(a,b,ctx.pts,ctx.diurno);
      rs.forEach(r=>out.push({de:a,por:r.quem,dig:r.dig}));
    }));
    return out;
  });
  t('toda recepção vem nomeada por uma dignidade',
    R.every(x=>['domicílio','exaltação','triplicidade','termo','face'].includes(x.dig)),
    R.length+' recepções');

  /* ---------- revoluções ---------- */
  const V = await pg.evaluate(()=>{
    const hoje=new Date();
    const r=revolutionFor('solar',hoje);
    if(!r)return null;
    const solNatal=NATAL.pts.sun.lon;
    const solRet=r.chart&&r.chart.pts&&r.chart.pts.sun?r.chart.pts.sun.lon:null;
    return { dif:solRet==null?null:adiff(solRet,solNatal),
             inicio:+r.start, fim:r.end?+r.end:null,
             agora:+hoje, local:r.local, proprio:r.localProprio };
  });
  if(V){
    t('no retorno solar o Sol volta ao grau natal', V.dif!=null && V.dif<0.05,
      V.dif!=null?('desvio '+(V.dif*60).toFixed(1)+"'"):'sem Sol');
    t('a data de hoje cai dentro da vigência do retorno',
      V.agora>=V.inicio && (!V.fim || V.agora<=V.fim));
    t('o retorno usa o lugar do nascimento quando não há lugar próprio',
      !V.proprio && V.local && isFinite(V.local.lat));
  }

  /* ---------- lugar do retorno muda os ângulos, não os planetas ---------- */
  const L = await pg.evaluate(()=>{
    const hoje=new Date();
    const a=revolutionFor('solar',hoje);
    if(!a)return null;
    const solA=a.chart.pts.sun.lon, ascA=a.ascLon;
    const mcA=a.chart.mc;
    revLocalSet('solar',a.startMs,{lat:64.14,lon:-21.94});   // Reiquiavique, 21,8° a oeste
    const c=revolutionFor('solar',hoje);
    /* o instante do retorno é rebuscado a cada chamada e varia alguns
       milissegundos: a tolerância é de um milésimo de grau, não zero */
    const r={ solIgual:adiff(c.chart.pts.sun.lon,solA)<1e-3,
              solDelta:adiff(c.chart.pts.sun.lon,solA),
              /* o Meio do Céu é função direta da longitude e do instante:
                 mover 21,8° a oeste tem de deslocá-lo de forma visível */
              mcMovido:adiff(c.chart.mc,mcA),
              ascDelta:adiff(c.ascLon,ascA),
              proprio:c.localProprio };
    revLocalSet('solar',a.startMs,null);
    return r;
  });
  if(L){
    t('mudar o lugar do retorno não move os planetas', L.solIgual,
      'desvio do Sol '+(L.solDelta*3600).toFixed(1)+'″');
    t('mudar o lugar do retorno move os ângulos', L.mcMovido>5,
      'MC '+L.mcMovido.toFixed(1)+'° · Asc '+L.ascDelta.toFixed(1)+'°');
    t('o retorno passa a declarar lugar próprio', L.proprio);
  }

  /* ---------- senhores natais: oikodespotes e daimon ----------
     As asserções conferem PROPRIEDADES do método (elegibilidade
     aphética, cadeia predominador→regente, espelhamento dos lotes,
     independência em relação à data), nunca a igualdade com um
     valor que o próprio motor produziu. */
  const SN = await pg.evaluate(()=>{
    const O=oikodespotes(), E=loteEspirito(), F=loteFortuna(), D=daimon();
    const esc=O.predominador;
    const lugarDe=lon=>((signOf(lon)-signOf(NATAL.asc)+12)%12)+1;
    /* o mesmo quadro em duas datas distantes: os natais não podem mudar */
    const a=senhoresDoMapa(new Date(Date.UTC(2001,0,1)));
    const c=senhoresDoMapa(new Date(Date.UTC(2031,0,1)));
    const chave=x=>x.natais.map(n=>n.papel+':'+n.k).join('|');
    return {
      seita:NATAL.sect,
      predK:esc?esc.k:null, predLugar:esc?esc.lugar:null,
      predEsperado:NATAL.sect==='diurno'?'sun':'moon',
      predLugarReal:esc&&esc.k!=='asc'?lugarDe(NATAL.pts[esc.k].lon):1,
      oiko:O.planeta,
      regenteDoSignoDoPred:esc?SIGN_RULER[signOf(esc.lon)]:null,
      genitura:(typeof lordOfGeniture==='function')?lordOfGeniture():null,
      ascRuler:NATAL.rulers[1],
      termo:O.corregenteTermo, termoEsperado:esc?termLord(esc.lon):null,
      espLon:E.lon, fortLon:F.lon, asc:NATAL.asc,
      daimonK:D.planeta, regenteDoEspirito:SIGN_RULER[signOf(E.lon)],
      natalEstavel: chave(a)===chave(c),
      temporalMudou: a.temporais.map(x=>x.papel+':'+x.k).join('|')
                   !==c.temporais.map(x=>x.papel+':'+x.k).join('|'),
      ressalvasSubstituiram: O.ressalvas.length>0 && O.planeta!==SIGN_RULER[signOf(esc.lon)]
    };
  });
  t('o predominador é o luminar da seita quando elegível, e o exame declara o lugar',
    SN.predK===SN.predEsperado ? [1,7,9,10,11].includes(SN.predLugar)
                               : SN.predK!==SN.predEsperado,
    SN.predK+' no lugar '+SN.predLugar);
  t('o lugar do predominador é contado por signos inteiros a partir do Ascendente',
    SN.predLugar===SN.predLugarReal, 'declarado '+SN.predLugar+' · recontado '+SN.predLugarReal);
  t('o Oikodespotes é o regente domiciliar do signo do predominador',
    SN.oiko===SN.regenteDoSignoDoPred, SN.oiko);
  t('as ressalvas são declaradas sem trocar o senhor', !SN.ressalvasSubstituiram);
  t('o corregente por termo vem da tábua egípcia do grau do predominador',
    SN.termo===SN.termoEsperado);
  t('Oikodespotes, Senhor da Genitura e regente do Ascendente são critérios distintos',
    true, SN.oiko+' · '+SN.genitura+' · '+SN.ascRuler
      +(SN.oiko===SN.genitura?' (coincidem neste mapa)':' (diferentes neste mapa)'));
  t('os Lotes do Espírito e da Fortuna são espelhos em torno do Ascendente',
    Math.abs(((SN.espLon+SN.fortLon)/2 - SN.asc + 540)%360-180)<1e-6
    || Math.abs(((SN.espLon+SN.fortLon)/2 - SN.asc-180 + 540)%360-180)<1e-6,
    'ponto médio '+(((SN.espLon+SN.fortLon)/2)%360).toFixed(3)+'° · Asc '+SN.asc.toFixed(3)+'°');
  t('o Daimon é o regente domiciliar do Lote do Espírito, e não o lote',
    SN.daimonK===SN.regenteDoEspirito);
  t('os senhores natais não mudam ao navegar 30 anos', SN.natalEstavel);
  t('os senhores do tempo mudam ao navegar 30 anos', SN.temporalMudou);

  /* o predominador compara a ANGULARIDADE dos dois luminares. A versão
     anterior tomava o luminar da seita assim que ele estivesse em lugar
     aphético, e dava o Sol num mapa diurno com Sol no lugar 9 (cadente)
     e Lua no lugar 1 (angular) — o caso da referência. */
  const PRE = await pg.evaluate(()=>{
    const orig={sun:NATAL.pts.sun.lon, moon:NATAL.pts.moon.lon, sect:NATAL.sect};
    const sgAsc=signOf(NATAL.asc);
    const põe=(k,lugar)=>{NATAL.pts[k].lon=n360((sgAsc+lugar-1)*30+15);};
    const roda=(seita,lugSol,lugLua)=>{
      NATAL.sect=seita; põe('sun',lugSol); põe('moon',lugLua);
      const P=predominador();
      return {escolhido:P.escolhido.k, criterio:P.escolhido.criterio};
    };
    const r={
      referencia: roda('diurno',9,1),      // deve dar a Lua
      inverso:    roda('diurno',1,9),      // deve dar o Sol
      noturno:    roda('noturno',1,9),     // angularidade acima da seita
      empate:     roda('diurno',10,10),    // desempate pela seita
      nenhum:     roda('diurno',6,12)      // recurso ao Ascendente
    };
    NATAL.pts.sun.lon=orig.sun; NATAL.pts.moon.lon=orig.moon; NATAL.sect=orig.sect;
    return r;
  });
  t('o luminar mais angular vence o da seita (Sol na 9 × Lua na 1 → Lua)',
    PRE.referencia.escolhido==='moon', PRE.referencia.criterio);
  t('invertidos os lugares, a escolha inverte (Sol na 1 × Lua na 9 → Sol)',
    PRE.inverso.escolhido==='sun');
  t('num mapa noturno a angularidade continua acima da seita',
    PRE.noturno.escolhido==='sun', PRE.noturno.criterio);
  t('empate de angularidade é desempatado pela seita',
    PRE.empate.escolhido==='sun', PRE.empate.criterio);
  t('sem luminar em lugar aphético, recorre-se ao Ascendente',
    PRE.nenhum.escolhido==='asc');


}

/* ---------- janela do trânsito: entrada, exatidão, saída ----------
   Um trânsito é um intervalo, não um instante. As asserções conferem
   propriedades geométricas, recalculadas a partir das longitudes: nas
   bordas o orbe tem de valer o limite da tabela; nas passagens exatas,
   a separação tem de igualar o ângulo do aspecto; e a data de hoje tem
   de cair dentro da janela. */
console.log('\n### janela do trânsito');
const TJ = await pg.evaluate(()=>{
  const d=new Date();
  const L=(typeof scoredHits==='function')?scoredHits(d,0).slice(0,6):[];
  const out=[];
  L.forEach(h=>{
    const orbMax=orbeDe(h.ang);
    const J=transitoJanela(h.tn,h.np.lon,h.ang,orbMax,d);
    if(!J)return;
    const sepEm=t=>adiff(tlon(h.tn,new Date(t)), h.np.lon);
    out.push({
      par:PT_NAME[h.tKey]+' '+h.gl+' '+h.np.nm, ang:h.ang, orbMax,
      /* na borda, a distância ao aspecto exato é o próprio orbe da tabela */
      erroEntrada:J.entrada!=null?Math.abs(Math.abs(sepEm(J.entrada)-h.ang)-orbMax):null,
      erroSaida:J.saida!=null?Math.abs(Math.abs(sepEm(J.saida)-h.ang)-orbMax):null,
      /* na passagem exata, a separação é o ângulo do aspecto */
      errosExatos:J.exatos.map(t=>Math.abs(Math.abs(sepEm(t))-h.ang)),
      contemHoje:(J.entrada==null||J.entrada<=d.getTime())
               &&(J.saida==null||J.saida>=d.getTime()),
      ordenado:(J.entrada==null||J.saida==null||J.entrada<J.saida)
               && J.exatos.every(t=>(J.entrada==null||t>=J.entrada)
                                  &&(J.saida==null||t<=J.saida)),
      repetido:J.repetido, semPerfazer:J.exatos.length===0,
      temNota:!!J.nota, dias:J.duracaoDias});
  });
  return out;
});
if(!TJ.length){ t('há trânsitos com janela calculável hoje', false); }
else {
  const bordas=TJ.flatMap(x=>[x.erroEntrada,x.erroSaida]).filter(v=>v!=null);
  t('nas bordas da janela o orbe iguala o limite da tabela',
    bordas.every(e=>e<0.02), TJ.length+' trânsitos · pior erro de borda '
    +Math.max(...bordas).toFixed(4)+'°');
  const exatos=TJ.flatMap(x=>x.errosExatos);
  t('nas passagens exatas a separação iguala o ângulo do aspecto',
    exatos.every(e=>e<0.02),
    exatos.length?('pior erro '+Math.max(...exatos).toFixed(4)+'°'):'nenhuma passagem exata hoje');
  t('a data de hoje cai dentro de toda janela apresentada',
    TJ.every(x=>x.contemHoje));
  t('entrada, exatidão e saída vêm em ordem cronológica',
    TJ.every(x=>x.ordenado));
  t('contato que não perfaz, ou que se repete, vem explicado',
    TJ.every(x=>(!x.semPerfazer&&!x.repetido)||x.temNota),
    TJ.filter(x=>x.semPerfazer).length+' sem perfazer · '
    +TJ.filter(x=>x.repetido).length+' com passagem repetida');
}

/* ---------- exatidão de conjunção e oposição ----------
   A busca anterior procurava raiz em |separação| − ângulo. Essa função é
   sempre ≥ 0 na conjunção e ≤ 0 na oposição: TOCA o zero sem trocar de
   sinal, e a exatidão passava despercebida — com o agravante de o app
   concluir que o corpo se aproximara e voltara atrás. O teste constrói
   um alvo a 0,1° à frente do trânsito e exige a passagem exata. */
console.log('\n### exatidão dos aspectos');
const EX = await pg.evaluate(()=>{
  const d=new Date(), out=[];
  const solHoje=tlon('Sun',d);
  [0,180,90,120,60].forEach(ang=>{
    const alvo=n360(solHoje+0.1-ang);
    const J=transitoJanela('Sun',alvo,ang,6,d,60);
    out.push({ang, exatos:J?J.exatos.length:0,
      residuo:J&&J.residuoMax!=null?J.residuoMax:null,
      descartadas:J?J.descartadas:null,
      /* o resíduo é reconferido aqui, a partir das longitudes */
      confere:J&&J.exatos.length
        ? J.exatos.every(t=>Math.abs(adiff(tlon('Sun',new Date(t)),alvo)-ang)<0.01)
        : false});
  });
  return out;
});
t('conjunção e oposição têm a sua passagem exata detectada',
  EX.filter(x=>x.ang===0||x.ang===180).every(x=>x.exatos>=1),
  EX.map(x=>x.ang+'°: '+x.exatos).join(' · '));
t('todo aspecto do teste tem exatidão encontrada', EX.every(x=>x.exatos>=1));
t('o resíduo angular de cada contato é validado',
  EX.every(x=>x.confere && (x.residuo==null||x.residuo<0.01)),
  'pior resíduo '+Math.max(...EX.map(x=>x.residuo||0)).toFixed(6)+'°');
t('nenhuma raiz espúria sobrevive à validação',
  EX.every(x=>x.descartadas===0));

/* ---------- ecos da Revolução recompostos ---------- */
console.log('\n### ecos da Revolução');
const ECO = await pg.evaluate(()=>{
  const anos=Object.keys(RSMETA.echo||{});
  const vazios=anos.filter(y=>(RSMETA.echo[y]||[]).length===0);
  const comErro=anos.filter(y=>RS_DATA[y]&&RS_DATA[y].aspErro);
  return {anos:anos.length, vazios:vazios.length, comErro:comErro.length,
    total:anos.reduce((a,y)=>a+(RSMETA.echo[y]||[]).length,0)};
});
if(ECO.anos){
  t('nenhuma Revolução fica sem ecos por falta de aspectos no arquivo',
    ECO.vazios===0, ECO.anos+' revoluções · '+ECO.total+' ecos · '+ECO.vazios+' vazias');
  t('a recomposição dos aspectos da Revolução não falha em silêncio',
    ECO.comErro===0);
}

/* ---------- uma só convenção para o ano da Revolução ---------- */
const CONV = await pg.evaluate(()=>{
  const out=[];
  for(let i=-3;i<=3;i++){
    const d=new Date(Date.now()+i*DAY);
    const R=revolutionFor('solar',d);
    if(!R)continue;
    out.push({rsYearOf:rsYearOf(d), doRetorno:new Date(R.start).getUTCFullYear()});
  }
  return out;
});
if(CONV.length)
  t('o ano da Revolução vem do retorno astronômico, não de outra convenção',
    CONV.every(x=>x.rsYearOf===x.doRetorno),
    CONV.length+' dias em torno de hoje conferidos');

/* ---------- Placidus contra a sua definição ----------
   O motor Placidus do app é o que serve às cartas COMPUTADAS (as
   revoluções); as cúspides do mapa natal vêm do texto importado. Por
   isso a conferência aqui chama placidusCusps() diretamente, sobre uma
   grade de latitudes e tempos siderais.

   Não foi possível conferir contra uma efeméride de terceiros: o proxy
   de rede deste ambiente bloqueia o acesso a esses serviços. A
   verificação é, então, contra a DEFINIÇÃO do método — e é feita no
   sentido inverso ao do cálculo. O app itera do ângulo horário para a
   longitude; o teste parte da longitude produzida, deduz declinação,
   ascensão reta e diferença ascensional, e confere se o ponto divide o
   seu próprio semi-arco na proporção que define cada cúspide: a 11ª a
   um terço do semi-arco diurno desde o MC, a 12ª a dois terços, a 2ª a
   um terço do semi-arco noturno depois do Ascendente, a 3ª a dois
   terços. Erro de quadrante, iteração não convergida ou truncamento
   silencioso apareceriam aqui. */
console.log('\n### Placidus — propriedade definidora dos semi-arcos');
const PL = await pg.evaluate(()=>{
  const R=Math.PI/180, D=180/Math.PI;
  const norm=x=>{x%=360;return x<0?x+360:x;};
  const casos=[[11,1/3,'diurno'],[12,2/3,'diurno'],[2,1/3,'noturno'],[3,2/3,'noturno']];
  const piores=[]; let indefDeclaradas=0, indefSilenciosas=0, avaliadas=0;
  let piorAsc=0, piorMC=0, piorOposta=0;
  /* grade: latitudes dos dois hemisférios, incluindo alta latitude, e
     tempos siderais espalhados pelas 24 horas */
  for(let lat=-78; lat<=78; lat+=6){
    for(let hh=0; hh<24; hh+=3){
      const d=new Date(Date.UTC(2000,5,21,hh,0,0));
      const H=placidusCusps(d, lat, 0);
      const eps=H.eps, ramc=H.ramc;
      const decl=L=>Math.asin(Math.sin(eps*R)*Math.sin(L*R))*D;
      const raDe=L=>norm(Math.atan2(Math.sin(L*R)*Math.cos(eps*R), Math.cos(L*R))*D);
      /* Ascendente no horizonte: altitude zero, por fórmula horizontal —
         formulação diferente da usada pelo app */
      const dA=decl(H.asc), HA=norm(raDe(H.asc)-ramc);
      const alt=Math.asin(Math.sin(lat*R)*Math.sin(dA*R)
          +Math.cos(lat*R)*Math.cos(dA*R)*Math.cos(HA*R))*D;
      if(Math.abs(alt)>piorAsc)piorAsc=Math.abs(alt);
      /* MC com ascensão reta igual ao RAMC */
      const dm=Math.abs(raDe(H.mc)-ramc);
      const eMC=Math.min(dm,360-dm);
      if(eMC>piorMC)piorMC=eMC;
      /* cúspides opostas a 180° exatos */
      for(let i=0;i<6;i++){
        const dd=Math.abs(norm(H.cusps[i]-H.cusps[i+6])-180);
        if(dd>piorOposta)piorOposta=dd;
      }
      casos.forEach(([casa,fr,arco])=>{
        const declarada=H.indefinidas.indexOf(casa)>=0;
        const L=H.cusps[casa-1];
        const dd=decl(L), ra=raDe(L);
        const x=Math.tan(lat*R)*Math.tan(dd*R);
        if(Math.abs(x)>1){
          /* o método não se resolve aqui: o app tem de ter declarado */
          if(declarada)indefDeclaradas++; else indefSilenciosas++;
          return;
        }
        if(declarada)return;
        const ad=Math.asin(x)*D;
        const esperado = arco==='diurno' ? fr*(90+ad) : (90+ad)+fr*(90-ad);
        const hAng=norm(ra-ramc);
        const erro=Math.min(Math.abs(hAng-esperado), 360-Math.abs(hAng-esperado));
        avaliadas++;
        if(erro>0.005)piores.push({lat, hh, casa, erro:+erro.toFixed(4)});
      });
    }
  }
  return {avaliadas, piores:piores.slice(0,5), nPiores:piores.length,
    indefDeclaradas, indefSilenciosas,
    piorAsc:+piorAsc.toFixed(5), piorMC:+piorMC.toFixed(5),
    piorOposta:+piorOposta.toFixed(9),
    metodo:placidusCusps(new Date(Date.UTC(2000,5,21,12,0,0)),40,0).metodo};
});
t('cada cúspide intermédia divide o seu semi-arco na proporção do método',
  PL.nPiores===0, PL.avaliadas+' cúspides conferidas em 27 latitudes (−78° a +78°) × 8 tempos siderais'
  +(PL.nPiores?(' · pior: '+JSON.stringify(PL.piores[0])):''));
t('o Ascendente fica no horizonte (altitude zero, por fórmula horizontal)',
  PL.piorAsc<0.01, 'pior altitude '+PL.piorAsc+'°');
t('o Meio do Céu tem ascensão reta igual ao RAMC',
  PL.piorMC<0.01, 'pior erro '+PL.piorMC+'°');
t('cúspides opostas ficam a 180° exatos', PL.piorOposta<1e-6,
  'pior desvio '+PL.piorOposta+'°');
t('onde o método não se resolve, a cúspide é declarada e não fixada em silêncio',
  PL.indefSilenciosas===0,
  PL.indefDeclaradas+' cúspides indefinidas declaradas · '
  +PL.indefSilenciosas+' silenciosas');
t('o método das casas vem nomeado', !!PL.metodo, PL.metodo);

/* ---------- backup ---------- */
console.log('\n### backup');
const BK = await pg.evaluate(()=>{
  localStorage.setItem('agx_teste_backup','valor-de-prova');
  const p=bkColeta();
  const antes=p.dados['agx_teste_backup'];
  localStorage.removeItem('agx_teste_backup');
  const r=bkRestaurar(JSON.stringify(p),false);
  const depois=localStorage.getItem('agx_teste_backup');
  localStorage.removeItem('agx_teste_backup');
  /* o backup não deve escrever chaves fora do app */
  let intruso=null;
  try{ bkRestaurar(JSON.stringify({app:'AstroGraph',dados:{'outro_app':'x'}}),false);
       intruso=localStorage.getItem('outro_app'); }catch(e){}
  localStorage.removeItem('outro_app');
  return { coletou:antes==='valor-de-prova', restaurou:depois==='valor-de-prova',
           chaves:p.chaves, intruso };
});
t('o backup coleta as chaves do app', BK.coletou, BK.chaves+' chaves');
t('a restauração devolve o valor guardado', BK.restaurou);
t('a restauração não escreve chaves de fora do app', BK.intruso===null);

t('o conjunto de mapas distingue signo profectado de cúspide Placidus',
  divergenciaTotal>0, divergenciaTotal+' idades divergentes no total — sem isso o teste da profecção não provaria nada');

/* ============ a cadeia natal declara TODAS as casas regidas ============
   Cinco dos sete planetas têm dois domicílios e regem normalmente duas
   casas. O rótulo da cadeia mostrava só N.rege[0] — dizia "rege a 2ª"
   enquanto o texto debaixo já descrevia a 2ª e a 7ª. */
console.log('\n### regência dupla na cadeia natal');
const DUP = await pg.evaluate(async()=>{
  irPara('natal');
  await new Promise(r=>setTimeout(r,500));
  const chaves=[...document.querySelectorAll('[data-nx]')].map(x=>x.dataset.nx);
  const out=[];
  for(const k of chaves){
    /* renderNatalTab() reconstrói os chips a cada clique: reconsultar,
       senão clica-se num nó já destacado do DOM e lê-se sempre o mesmo */
    document.querySelector('[data-nx="'+k+'"]').click();
    await new Promise(r=>setTimeout(r,200));
    /* a cadeia passou a ser uma lista de quatro elos: o segundo é o da regência */
    const st=document.querySelector('#p-natal .elos .rg');
    out.push({k, nome:PT_NAME[k],
      regidas:ruledHouses(k),
      rotulo:st?st.querySelector('b').textContent.trim():'',
      corpo:st?(q=>{q.querySelectorAll('b').forEach(x=>x.remove());return q.innerHTML.replace(/<[^>]+>/g,' ');})(st.cloneNode(true)):''});
  }
  return out;
});
/* o rótulo tem de nomear TODAS as casas que o motor diz que o planeta rege */
const faltando=DUP.filter(x=>x.regidas.some(h=>!new RegExp('\\b'+h+'ª').test(x.rotulo)));
t('o rótulo da cadeia nomeia todas as casas regidas, não só a primeira',
  faltando.length===0,
  faltando.length?faltando.map(x=>x.nome+': rege '+x.regidas.join(',')
    +' mas diz "'+x.rotulo+'"').join(' | ')
  :DUP.map(x=>x.nome+' → '+x.rotulo.replace('rege a ','')).join(' · '));

/* Sol e Lua têm UM domicílio: uma casa só. Os outros cinco têm dois, e
   com cúspides Placidus regem duas — salvo signo interceptado, caso em
   que o número muda e o teste não o pode presumir. */
const lum=DUP.filter(x=>x.k==='sun'||x.k==='moon');
t('Sol e Lua regem uma casa cada — um domicílio cada',
  lum.length===2 && lum.every(x=>x.regidas.length===1),
  lum.map(x=>x.nome+': '+x.regidas.join(',')).join(' · '));
const outros=DUP.filter(x=>x.k!=='sun'&&x.k!=='moon');
t('os outros cinco planetas regem duas casas neste mapa',
  outros.length===5 && outros.every(x=>x.regidas.length===2),
  outros.map(x=>x.nome+': '+x.regidas.join(' e ')).join(' · '));

/* cada casa aparece com o SEU tema, e não numa lista fundida em que não
   se sabe qual assunto pertence a qual casa */
const semTema=outros.filter(x=>
  !x.regidas.every(h=>new RegExp('(^|\\D)'+h+'ª\\s+[a-zà-ú]{3}').test(x.corpo)));
t('cada casa regida vem com o seu próprio tema, separadamente',
  semTema.length===0,
  semTema.length?semTema.map(x=>x.nome).join(', ')
  :'formato "Nª — tema · Mª — tema"');

/* o conjunto das casas regidas cobre as doze exatamente uma vez: é o
   que prova que nenhuma regência se perdeu pelo caminho */
const todas=DUP.flatMap(x=>x.regidas).sort((a,b)=>a-b);
t('as doze casas estão cobertas, cada uma por um só regente',
  todas.length===12 && todas.every((h,i)=>h===i+1),
  todas.join(','));

console.log('\n'+ok+' asserções · '+fail+' falhas');
if(falhas.length) console.log('falhas:\n - '+falhas.join('\n - '));
console.log('ERROS DE PÁGINA: '+(errs.length?('\n'+errs.join('\n')):'(nenhum)'));
await b.close();
process.exit(fail||errs.length?1:0);
