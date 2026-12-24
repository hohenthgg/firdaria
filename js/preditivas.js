/* ============================================================
   PREDITIVAS.JS — três camadas estritamente separadas:

   1. CÁLCULO ASTRONÔMICO   — geometria esférica pura. Não conhece
      promessas, relevância nem texto.
   2. CLASSIFICAÇÃO         — normaliza eixos, casa com promessas
      natais, mede confirmações e atribui relevância.
   3. INTERPRETAÇÃO         — só lê o que as camadas 1 e 2 produziram.

   Nenhuma interpretação altera um número. Nenhum contato calculado
   é apresentado como acontecimento por si só.
   ============================================================ */
const PRAD=Math.PI/180, PDEG=180/Math.PI;
const norm180=x=>{let d=n360(x); return d>180?d-360:d;};
/* ortografia: concordância de gênero dos nomes planetários */
const PV_FEM={moon:1,venus:1};                   // concordância nos textos
const pvArtigo=k=>PV_FEM[k]?'à ':'ao ';

const pvGen=(k,txt)=>PV_FEM[k]
  ? txt.replace(/\bdignificado\b/g,'dignificada').replace(/\bdebilitado\b/g,'debilitada')
       .replace(/\brecebido\b/g,'recebida').replace(/\bcombusto\b/g,'combusta')
  : txt;
const pvPart=k=>PV_FEM[k]?'dirigida':'dirigido';

/* ============================================================
   CAMADA 1 — CÁLCULO ASTRONÔMICO
   ============================================================ */

/* métodos de direção primária — fórmulas separadas, sem mistura */
const PV_MET={
  pup:{lab:'Placidus sob o polo do significador (PUP)',
       curto:'Placidus · polo do significador',
       nota:'o significador recebe um polo próprio (tan polo = tan φ · MD/SA); ambos os pontos são reduzidos à ascensão oblíqua sob esse polo e o arco é a diferença entre elas'},
  psa:{lab:'Placidus proporcional por semi-arcos (PSA)',
       curto:'Placidus · proporcional em mundo',
       nota:'o promissor é levado pelo movimento primário até ocupar a mesma posição proporcional que o significador ocupa no seu próprio semi-arco'}};
const PV_KEYS={naibod:{lab:'Naibod',v:0.9856473,nota:"0°59'08\" de ascensão reta por ano"},
               ptolomeu:{lab:'Ptolomeu',v:1,nota:'1° de ascensão reta por ano'}};
const PV_PL=['sun','moon','mercury','venus','mars','jupiter','saturn'];
const PV_ASP=[[0,'☌','conjunção','conj'],[60,'⚹','sextil','harm'],[90,'□','quadratura','tens'],
              [120,'△','trígono','harm'],[180,'☍','oposição','tens']];
/* Asc e MC são os ângulos principais; Dsc e IC são as extremidades opostas
   dos mesmos eixos e por isso não entram como significadores próprios. */
const PV_ANG={asc:{nm:'Ascendente',ab:'Asc',casa:1,op:'Descendente',opCasa:7},
              mc :{nm:'Meio do Céu',ab:'MC', casa:10,op:'Fundo do Céu',opCasa:4}};

function eqFrom(lon,lat,eps){                    // eclíptica → equatorial
  const l=lon*PRAD, b=(lat||0)*PRAD, e=eps*PRAD;
  const ra=Math.atan2(Math.sin(l)*Math.cos(e)-Math.tan(b)*Math.sin(e),Math.cos(l))*PDEG;
  const dec=Math.asin(Math.sin(b)*Math.cos(e)+Math.cos(b)*Math.sin(e)*Math.sin(l))*PDEG;
  return {ra:n360(ra),dec};
}
function adOf(dec,polo){                         // diferença ascensional sob um polo
  const x=Math.tan(dec*PRAD)*Math.tan(polo*PRAD);
  if(!isFinite(x)||Math.abs(x)>=1)return null;   // circumpolar sob esse polo
  return Math.asin(x)*PDEG;
}
function geoLatEcl(k,date){                      // latitude eclíptica do planeta
  if(k==='sun')return 0;
  try{const v=Astronomy.GeoVector(Astronomy.Body[AE_BODY[k]],date,true);
      return Astronomy.Ecliptic(v).elat;}catch(e){return 0;}
}
/* bisseção genérica: devolve a raiz de f entre a e b */
function pvRaiz(f,a,b,it){
  let fa=f(a), fb=f(b); if(fa===0)return a; if(fb===0)return b;
  if(fa*fb>0)return null;
  for(let i=0;i<(it||48);i++){
    const m=(a+b)/2, fm=f(m);
    if(fm===0)return m;
    if(fa*fm<0){b=m;fb=fm;} else {a=m;fa=fm;}
  }
  return (a+b)/2;
}
/* latitude só é inferida como recurso auxiliar, e o fato fica registrado */
function pvSolveLat(ramc,eps,asc){
  const f=p=>norm180(ascFromRAMC(ramc,eps,p)-asc);
  const r=pvRaiz(f,-66,66,60);
  return r===null?0:r;
}
let PV_FRAME=null;
function pvFrame(){
  const fp=pvFingerprint();
  if(PV_FRAME&&PV_FRAME.fp===fp)return PV_FRAME;
  const bd=new Date(BIRTH), eps=obliquity(bd);
  const ramc=n360(Math.atan2(Math.sin(NATAL.mc*PRAD)*Math.cos(eps*PRAD),Math.cos(NATAL.mc*PRAD))*PDEG);
  let phi=null, lon=null, inferida=false;
  try{const pl=STATE&&STATE.natal&&STATE.natal.place;
      if(pl&&isFinite(pl.lat)){phi=pl.lat; lon=isFinite(pl.lon)?pl.lon:null;}}catch(e){}
  if(phi===null){phi=pvSolveLat(ramc,eps,NATAL.asc); inferida=true;}
  PV_FRAME={fp,bd,eps,ramc,phi,lonGeo:lon,inferida};
  return PV_FRAME;
}
/* impressão digital de tudo que, mudando, obriga a recalcular */
let PV_FP=null;
function pvFingerprint(){
  if(typeof NATAL==='undefined'||!NATAL)return 'vazio';
  let pl=''; try{const p=STATE&&STATE.natal&&STATE.natal.place;
    if(p)pl=(p.lat||'')+','+(p.lon||'');}catch(e){}
  /* é pedida a cada contato avaliado: só se remonta quando algo mudou de fato */
  let soma=NATAL.asc*3+NATAL.mc*7; PV_PL.forEach((k,i)=>{if(NATAL.pts[k])soma+=NATAL.pts[k].lon*(i+11);}); NATAL.cusps.forEach((c,i)=>{soma+=(c||0)*(i+29);});
  const M=PV_FP; if(M&&M.n===NATAL&&M.soma===soma&&M.b===BIRTH&&M.pl===pl&&M.a===PV_METODO&&M.k===PV_KEY&&M.s===PV_SENT)return M.v;
  const v=[BIRTH,
    NATAL.asc.toFixed(6), NATAL.mc.toFixed(6),
    NATAL.cusps.map(c=>c==null?'x':c.toFixed(4)).join('|'),
    PV_PL.map(k=>NATAL.pts[k]?NATAL.pts[k].lon.toFixed(6):'x').join('|'),
    pl, PV_METODO, PV_KEY, PV_SENT].join('§');
  PV_FP={n:NATAL,soma,b:BIRTH,pl,a:PV_METODO,k:PV_KEY,s:PV_SENT,v};
  return v;
}

/* ---- posição de um ponto no círculo diurno ----
   μ ∈ (−2,2]: 0 no MC, ±1 no horizonte (+ leste), ±2 no IC.
   Serve ao método PSA; o PUP não usa μ.                        */
function pvMu(ra,dec,F){
  const ad=adOf(dec,F.phi); if(ad===null)return null;
  const dsa=90+ad, nsa=90-ad;
  const hd=norm180(ra-F.ramc);                   // leste positivo
  if(Math.abs(hd)<=dsa)return {mu:hd/dsa, dsa, nsa, hd, acima:true};
  const s=hd>=0?1:-1, mdIC=180-Math.abs(hd);
  return {mu:s*(2-mdIC/nsa), dsa, nsa, hd, acima:false};
}
/* ---- PUP: polo do significador e ascensão oblíqua sob ele ---- */
function pvPoloPUP(ra,dec,F){
  const M=pvMu(ra,dec,F); if(!M)return null;
  const sa=M.acima?M.dsa:M.nsa;
  const md=M.acima?Math.abs(M.hd):(180-Math.abs(M.hd));
  if(!(sa>0))return null;
  const f=Math.max(0,Math.min(1,md/sa));
  return {polo:Math.atan(Math.tan(F.phi*PRAD)*f)*PDEG, md, sa, f, leste:M.hd>0, acima:M.acima};
}
function oaSob(ra,dec,polo,leste){
  const ad=adOf(dec,polo); if(ad===null)return null;
  return n360(leste? ra-ad : ra+ad);
}
/* ---- arcos: DIRETA e CONVERSA são séries independentes ----
   Direta  : o promissor é levado pelo movimento primário ao lugar do significador.
   Conversa: o significador é levado, no sentido contrário, ao lugar do promissor. */
function pvArcosPUP(sig,prom,F){
  let polo,leste,oaS;
  if(sig.ang){
    polo = sig.ang==='mc' ? 0 : F.phi;
    leste = true;
    oaS  = sig.ang==='mc' ? F.ramc : n360(F.ramc+90);
  } else {
    const P=pvPoloPUP(sig.ra,sig.dec,F); if(!P)return null;
    polo=P.polo; leste=P.leste; oaS=oaSob(sig.ra,sig.dec,polo,leste);
  }
  const oaP=oaSob(prom.ra,prom.dec,polo,leste);
  if(oaS===null||oaP===null)return null;
  return {direta:n360(oaP-oaS), conversa:n360(oaS-oaP), polo, oaS, oaP};
}
function pvArcosPSA(sig,prom,F){
  // posição proporcional que o significador ocupa no seu próprio semi-arco
  const muS = sig.ang ? (sig.ang==='mc'?0:1) : (()=>{const M=pvMu(sig.ra,sig.dec,F);return M?M.mu:null;})();
  const Mp = pvMu(prom.ra,prom.dec,F);
  if(muS===null||!Mp)return null;
  // μ de um ponto quando o RAMC gira θ (θ>0 = movimento primário adiante)
  const muDe=(ra,dec,theta)=>{const M=pvMu(ra,dec,{ramc:n360(F.ramc+theta),phi:F.phi});return M?M.mu:null;};
  // procura o primeiro θ∈(0,360] em que μ(θ) cruza o alvo, e refina por bisseção
  const busca=(ra,dec,alvo,sinal)=>{
    let ant=muDe(ra,dec,0), passo=1;
    for(let t=passo;t<=360;t+=passo){
      const cur=muDe(ra,dec,sinal*t);
      if(cur===null||ant===null){ant=cur;continue;}
      if(Math.abs(cur-ant)<1.5){                       // sem salto na descontinuidade ±2
        const g0=ant-alvo, g1=cur-alvo;
        if(g0===0)return t-passo;
        if(g0*g1<0){
          const r=pvRaiz(x=>{const m=muDe(ra,dec,sinal*x);return m===null?g0:m-alvo;},t-passo,t,44);
          if(r!==null&&r>1e-4)return r;
        }
      }
      ant=cur;
    }
    return null;
  };
  return {
    // direta: o promissor avança com o movimento primário até a posição do significador
    direta: busca(prom.ra,prom.dec,muS,+1),
    // conversa: o significador recua contra o movimento primário até a posição do promissor
    conversa: sig.ang ? busca(sig.ra2,sig.dec2,Mp.mu,-1) : busca(sig.ra,sig.dec,Mp.mu,-1),
    polo:null, oaS:null, oaP:null, muS, muP:Mp.mu};
}

/* ---- significadores e promissores ---- */
function pvSignificadores(F){
  const out=[];
  Object.keys(PV_ANG).forEach(a=>{
    const lon=a==='asc'?NATAL.asc:NATAL.mc;
    const e=eqFrom(lon,0,F.eps);
    out.push({key:a, ang:a, nm:PV_ANG[a].nm, ab:PV_ANG[a].ab, lon, lat:0,
      ra:e.ra, dec:e.dec, ra2:e.ra, dec2:e.dec, casa:PV_ANG[a].casa});
  });
  PV_PL.forEach(k=>{const p=NATAL.pts[k]; if(!p)return;
    const lat=geoLatEcl(k,F.bd), e=eqFrom(p.lon,lat,F.eps);
    out.push({key:k, pl:k, nm:PT_NAME[k], ab:(PT_GLYPH[k]||'')+'︎',
      lon:p.lon, lat, ra:e.ra, dec:e.dec, casa:p.h});
  });
  return out;
}
/* Os pontos promissores de cada planeta cobrem os dois lados de cada aspecto.
   Como o conjunto é fechado sob +180°, dirigir só a Asc e MC já cobre, sem
   repetir, todo contato com Dsc e IC. */
function pvPromissores(F){
  const out=[];
  PV_PL.forEach(k=>{const p=NATAL.pts[k]; if(!p)return;
    const lat=geoLatEcl(k,F.bd);
    PV_ASP.forEach(([A,gl,nome,cls])=>{
      const alvos = A===0 ? [[p.lon,lat,0]] : A===180 ? [[n360(p.lon+180),0,180]]
                  : [[n360(p.lon+A),0,A],[n360(p.lon-A),0,-A]];
      alvos.forEach(([L,B,sinal])=>{const e=eqFrom(L,B,F.eps);
        out.push({pl:k, nm:PT_NAME[k], A, sinal, gl, aspNome:nome, cls,
          lon:L, lat:B, ra:e.ra, dec:e.dec});});
    });
  });
  return out;
}
/* seleção do método — nenhuma fórmula é compartilhada entre eles */
function pvArcos(sig,prom,F){
  return PV_METODO==='psa' ? pvArcosPSA(sig,prom,F) : pvArcosPUP(sig,prom,F);
}
let PV_DIR_CACHE=null;
function direcoesPrimarias(){
  const fp=pvFingerprint();
  if(PV_DIR_CACHE&&PV_DIR_CACHE.fp===fp)return PV_DIR_CACHE.lista;
  const F=pvFrame(), chave=PV_KEYS[PV_KEY];
  const sigs=pvSignificadores(F), proms=pvPromissores(F), out=[];
  const querSent=s=>PV_SENT==='ambas'||PV_SENT===s;
  sigs.forEach(sig=>{
    proms.forEach(prom=>{
      if(sig.pl&&sig.pl===prom.pl)return;
      const R=pvArcos(sig,prom,F); if(!R)return;
      [['direta',R.direta],['conversa',R.conversa]].forEach(([sent,arc])=>{
        if(arc===null||!isFinite(arc))return;
        if(!querSent(sent))return;
        const anos=arc/chave.v;
        if(anos<0.15||anos>95)return;
        // extremidade do eixo em que o contato realmente cai
        let eixo=null;
        if(sig.ang){
          const dif=Math.abs(norm180(prom.lon-sig.lon));
          eixo = dif>90 ? PV_ANG[sig.ang].op : PV_ANG[sig.ang].nm;
        }
        out.push({tipo:'dir', sig, prom, arc, sentido:sent, metodo:PV_METODO, chave:PV_KEY,
          polo:R.polo, oaS:R.oaS, oaP:R.oaP, eixo, anos,
          data:new Date(BIRTH+anos*365.2425*DAY)});
      });
    });
  });
  out.sort((a,b)=>a.anos-b.anos);
  PV_DIR_CACHE={fp,lista:out};
  return out;
}

/* ---------------- progressões secundárias ---------------- */
/* casa GEOMÉTRICA: só o setor entre cúspides. É ela que define ingressos. */
function casaGeom(L,cusps){
  for(let i=0;i<12;i++){
    const a=cusps[i], b=cusps[(i+1)%12];
    if(a==null||b==null)continue;
    const span=n360(b-a), off=n360(L-a);
    if(off<span)return i+1;
  }
  return 1;
}
/* participação antecipada da casa seguinte (regra dos 5°), só interpretativa */
function pvLiminar(L,cusps){
  const g=casaGeom(L,cusps);
  const prox=cusps[g%12];
  if(prox==null)return {casa:g, participa:null, dist:null};
  const d=n360(prox-L);
  return d<5 ? {casa:g, participa:(g%12)+1, dist:d} : {casa:g, participa:null, dist:d};
}
function pvProgDate(age){return new Date(BIRTH+age*DAY);}     // 1 dia após o nascimento = 1 ano
let PV_SAMP={}, PV_SAMP_FP=null;
function pvAmostra(age,F){
  const fp=pvFingerprint();
  if(PV_SAMP_FP!==fp){PV_SAMP={};PV_SAMP_FP=fp;}
  const ck=age.toFixed(4);
  return PV_SAMP[ck]||(PV_SAMP[ck]=pvAmostraCalc(age,F));
}
function pvAmostraCalc(age,F){
  const d=pvProgDate(age), o={age,d,lon:{}};
  PV_PL.slice(0,5).forEach(k=>{o.lon[k]=geoLon(k,d);});       // Lua a Marte
  // ângulos progredidos: arco solar em longitude aplicado ao MC natal
  const arco=norm180(o.lon.sun-NATAL.pts.sun.lon);
  const mc=n360(NATAL.mc+arco);
  const ramc=n360(Math.atan2(Math.sin(mc*PRAD)*Math.cos(F.eps*PRAD),Math.cos(mc*PRAD))*PDEG);
  o.lon.mcP=mc; o.lon.ascP=ascFromRAMC(ramc,F.eps,F.phi); o.arcoSolar=arco;
  return o;
}
const PV_MOV={moon:'Lua progredida',sun:'Sol progredido',mercury:'Mercúrio progredido',
  venus:'Vênus progredida',mars:'Marte progredido',
  ascP:'Ascendente progredido',mcP:'MC progredido'};
const PV_MOV_CASA={ascP:1,mcP:10};               // o ângulo progredido representa a sua casa
function pvAlvos(){
  const t={}; PV_PL.forEach(k=>{if(NATAL.pts[k])
    t[k]={nm:PT_NAME[k],lon:NATAL.pts[k].lon,pl:k,casa:NATAL.pts[k].h};});
  t.asc={nm:'Ascendente',lon:NATAL.asc,casa:1}; t.mc={nm:'Meio do Céu',lon:NATAL.mc,casa:10};
  return t;
}
let PV_PROG_CACHE=null;
function progressoesSecundarias(a0,a1){
  a0=Math.max(0,Math.floor(a0/4)*4); a1=Math.min(100,Math.ceil(a1/4)*4);
  const fp=pvFingerprint(), ck=fp+'§'+a0+'/'+a1;
  if(PV_PROG_CACHE&&PV_PROG_CACHE.ck===ck)return PV_PROG_CACHE.lista;
  const F=pvFrame(), passo=0.08, S=[];
  for(let a=a0;a<=a1+1e-9;a+=passo)S.push(pvAmostra(a,F));
  const alvos=pvAlvos(), out=[];
  const lonEm=(m,a)=>pvAmostra(a,F).lon[m];
  const ev=o=>{o.tipo='prog'; o.data=new Date(BIRTH+o.anos*365.2425*DAY);
               o.refino='bisseção'; out.push(o);};

  Object.keys(PV_MOV).forEach(m=>{
    for(let i=0;i<S.length-1;i++){
      const A0=S[i].age, A1=S[i+1].age, L0=S[i].lon[m], L1=S[i+1].lon[m];
      if(Math.abs(norm180(L1-L0))>15)continue;                 // salto: ignora
      // ingresso de signo — raiz real sobre a distância à fronteira
      const s0=Math.floor(n360(L0)/30), s1=Math.floor(n360(L1)/30);
      if(s0!==s1){
        const fron=n360((L1>L0||norm180(L1-L0)>0? s1 : s0)*30);
        const r=pvRaiz(a=>norm180(lonEm(m,a)-fron),A0,A1,40);
        ev({classe:'signo', mover:m, anos:r===null?A1:r, casas:[], planetas:[m.replace('P','')],
            titulo:PV_MOV[m]+' entra em '+SIGNS[Math.floor(n360(lonEm(m,(r===null?A1:r)+0.01))/30)]});
      }
      // ingresso de CASA pela cúspide geométrica
      const h0=casaGeom(L0,NATAL.cusps), h1=casaGeom(L1,NATAL.cusps);
      if(h0!==h1){
        const cusp=NATAL.cusps[h1-1];
        const r=pvRaiz(a=>norm180(lonEm(m,a)-cusp),A0,A1,40);
        ev({classe:'casa', mover:m, anos:r===null?A1:r, casaNova:h1, cusp,
            casas:[h1].concat(PV_MOV_CASA[m]?[PV_MOV_CASA[m]]:[]), planetas:[m.replace('P','')],
            titulo:PV_MOV[m]+' cruza a cúspide da casa '+h1});
      }
      // estação — raiz da velocidade
      if(PV_PL.includes(m)&&m!=='sun'&&m!=='moon'&&i>0){
        const vel=a=>norm180(lonEm(m,a+0.02)-lonEm(m,a-0.02));
        const v0=vel(A0), v1=vel(A1);
        if(v0!==0&&v1!==0&&Math.sign(v0)!==Math.sign(v1)){
          const r=pvRaiz(vel,A0,A1,36);
          ev({classe:'estacao', mover:m, anos:r===null?A0:r, casas:[], planetas:[m],
              titulo:PV_MOV[m]+' estaciona '+(v1<0?'retrógrado':'direto')});
        }
      }
      // aspectos exatos a pontos natais — raiz real
      Object.keys(alvos).forEach(tk=>{
        if(tk===m||(m==='ascP'&&tk==='asc')||(m==='mcP'&&tk==='mc'))return;
        PV_ASP.forEach(([A,gl,nome,cls])=>{
          [A,-A].forEach((sinal,idx)=>{
            if(idx===1&&(A===0||A===180))return;
            const g=a=>norm180(lonEm(m,a)-alvos[tk].lon-sinal);
            const g0=g(A0), g1=g(A1);
            if(g0===0||Math.sign(g0)===Math.sign(g1))return;
            if(Math.abs(g0)+Math.abs(g1)>20)return;
            const r=pvRaiz(g,A0,A1,40); if(r===null)return;
            ev({classe:'aspecto', mover:m, alvo:tk, A, gl, cls, anos:r,
                titulo:PV_MOV[m]+' em '+nome+' '+(alvos[tk].pl?pvArtigo(alvos[tk].pl):'ao ')+alvos[tk].nm+' natal',
                casas:(PV_MOV_CASA[m]?[PV_MOV_CASA[m]]:[]).concat(alvos[tk].casa?[alvos[tk].casa]:[]),
                planetas:[m.replace('P',''),alvos[tk].pl].filter(x=>PT_NAME[x])});
          });
        });
      });
    }
  });
  // lunações progredidas — raiz da elongação
  for(let i=0;i<S.length-1;i++){
    const el=a=>{const s=pvAmostra(a,F);return norm180(s.lon.moon-s.lon.sun);};
    const e0=el(S[i].age), e1=el(S[i+1].age);
    if(e0<0&&e1>=0&&Math.abs(e0)+Math.abs(e1)<40){
      const r=pvRaiz(el,S[i].age,S[i+1].age,40);
      ev({classe:'lunacao', mover:'moon', anos:r===null?S[i+1].age:r, planetas:['sun','moon'],
          casas:[casaGeom(pvAmostra(r===null?S[i+1].age:r,F).lon.sun,NATAL.cusps)],
          titulo:'Lua Nova progredida'});
    }
    const fl=a=>{const s=pvAmostra(a,F);return norm180(s.lon.moon-s.lon.sun-180);};
    const f0=fl(S[i].age), f1=fl(S[i+1].age);
    if(f0<0&&f1>=0&&Math.abs(f0)+Math.abs(f1)<40){
      const r=pvRaiz(fl,S[i].age,S[i+1].age,40);
      ev({classe:'lunacao', mover:'moon', anos:r===null?S[i+1].age:r, planetas:['sun','moon'],
          casas:[casaGeom(pvAmostra(r===null?S[i+1].age:r,F).lon.moon,NATAL.cusps)],
          titulo:'Lua Cheia progredida'});
    }
  }
  out.sort((a,b)=>a.anos-b.anos);
  PV_PROG_CACHE={ck,lista:out};
  return out;
}
/* janela geométrica de permanência numa casa */
function pvJanelaCasa(mover,casa,anos){
  const F=pvFrame(), dentro=a=>casaGeom(pvAmostra(a,F).lon[mover],NATAL.cusps)===casa;
  const borda=dir=>{
    let a=anos;
    for(let n=0;n<90;n++){const b=a+dir*0.5; if(b<0||b>100||!dentro(b))break; a=b;}
    for(let n=0;n<12;n++){const b=a+dir*0.05; if(b<0||b>100||!dentro(b))break; a=b;}
    return a;
  };
  return {ini:new Date(BIRTH+borda(-1)*365.2425*DAY), fim:new Date(BIRTH+borda(1)*365.2425*DAY)};
}

/* ============================================================
   CAMADA 2 — CLASSIFICAÇÃO ASTROLÓGICA
   ============================================================ */
let PV_TAB='dir', PV_METODO='pup', PV_KEY='naibod', PV_SENT='ambas', PV_MARG=6;

let PV_OPEN=null;

/* papéis: o significador é o CAMPO atingido; o promissor é a NATUREZA da ativação */
function pvPapeis(it){
  if(it.tipo==='dir'){
    const campoCasa = it.sig.ang
      ? (it.eixo===PV_ANG[it.sig.ang].op?PV_ANG[it.sig.ang].opCasa:PV_ANG[it.sig.ang].casa)
      : it.sig.casa;
    return {
      significador:{nome:it.eixo||it.sig.nm, pl:it.sig.pl||null, casa:campoCasa,
                    rege:it.sig.pl?ruledHouses(it.sig.pl):[]},
      promissor:{nome:PT_NAME[it.prom.pl], pl:it.prom.pl,
                 rege:ruledHouses(it.prom.pl),
                 ocupa:NATAL.pts[it.prom.pl]?NATAL.pts[it.prom.pl].h:null},
      aspecto:it.prom.aspNome, cls:it.prom.cls};
  }
  const mv=it.mover.replace('P','');
  const alvo=it.alvo?pvAlvos()[it.alvo]:null;
  return {
    significador:{nome:alvo?alvo.nm:(it.casaNova?('casa '+it.casaNova):PV_MOV[it.mover]),
                  pl:alvo&&alvo.pl||null,
                  casa:alvo&&alvo.casa||it.casaNova||PV_MOV_CASA[it.mover]||null,
                  rege:(alvo&&alvo.pl)?ruledHouses(alvo.pl):[]},
    promissor:{nome:PV_MOV[it.mover], pl:PT_NAME[mv]?mv:null,
               rege:PT_NAME[mv]?ruledHouses(mv):[],
               ocupa:NATAL.pts[mv]?NATAL.pts[mv].h:null},
    aspecto:it.classe==='aspecto'?(PV_ASP.find(a=>a[0]===it.A)||[])[2]:it.classe, cls:it.cls||'conj'};
}
/* casas e planetas envolvidos, separados por origem */
function pvEnvolvidos(it){
  const P=pvPapeis(it), pls=new Set(), casasSig=new Set(), casasProm=new Set();
  if(P.significador.pl)pls.add(P.significador.pl);
  if(P.promissor.pl)pls.add(P.promissor.pl);
  if(P.significador.casa)casasSig.add(P.significador.casa);
  P.significador.rege.forEach(h=>casasSig.add(h));
  P.promissor.rege.forEach(h=>casasProm.add(h));
  if(P.promissor.ocupa)casasProm.add(P.promissor.ocupa);
  (it.casas||[]).forEach(h=>{if(h)casasSig.add(h);});
  return {pls:[...pls], casasSig:[...casasSig], casasProm:[...casasProm],
          casas:[...new Set([...casasSig,...casasProm])], papeis:P};
}
/* promessa natal: o vínculo forte é pelo PLANETA; casa coincidente vale menos */
function pvPromessa(it){
  const E=pvEnvolvidos(it), lista=(typeof PROMESSAS!=='undefined'?PROMESSAS:[]);
  let melhor=null;
  lista.forEach(pr=>{
    const porPlaneta=E.pls.includes(pr.pl);
    const inter=(pr.casas||[]).filter(h=>E.casas.includes(h));
    if(!porPlaneta&&!inter.length)return;
    const sc=(porPlaneta?3:0)+Math.min(1,inter.length);   // casa nunca supera o planeta
    const forte=(pr.cond==='forte');
    if(!melhor||sc>melhor.sc)melhor={pr,sc,casas:inter,porPlaneta,forte};
  });
  return melhor;
}
/* confirmações, distinguindo planeta / casa / tema, na DATA DE PERFEIÇÃO */
function pvConfirmacoes(it,comTransito){
  const E=pvEnvolvidos(it), out=[];
  let S=null; try{S=tempoState(it.data);}catch(e){}
  if(!S)return out;
  const push=(k,via,txt,pl)=>out.push({k,via,txt,pl:pl||null});
  if(E.pls.includes(S.lord))push('profecção','planeta','Senhor do Ano é '+PT_NAME[S.lord],S.lord);
  else if(E.casas.includes(S.profHouse))push('profecção','casa','profecção da '+ordinal(S.profHouse));
  if(E.pls.includes(S.mk)||E.pls.includes(S.sk))
    push('firdária','planeta','firdária de '+(PT_NAME[S.mk]||'—')+(S.sk?(' / '+PT_NAME[S.sk]):''),E.pls.includes(S.mk)?S.mk:('sub:'+S.sk));
  else if(S.rulesMk.some(h=>E.casas.includes(h))||S.rulesSk.some(h=>E.casas.includes(h)))
    push('firdária','casa','a firdária administra a mesma casa');
  if(S.rev){
    if(E.pls.includes(S.rev.ascRuler)||E.pls.includes(S.rev.planetKey))
      push('revolução','planeta','Revolução '+S.rev.label+' regida por '+PT_NAME[S.rev.ascRuler],E.pls.includes(S.rev.ascRuler)?S.rev.ascRuler:null);
    else if(E.casas.includes(S.rev.ascNatalHouse))
      push('revolução','casa','Asc da Revolução na '+ordinal(S.rev.ascNatalHouse)+' natal');
  }
  if(comTransito){
    try{const h=transitHits(it.data).filter(x=>x.orb<3&&(E.pls.includes(x.tKey)||E.pls.includes(x.nk)))
          .sort((a,b)=>a.orb-b.orb)[0];
        if(h)push('trânsito','planeta',PT_NAME[h.tKey]+' '+h.gl+' '+h.np.nm+' natal ('+fmtOrb(h.orb)+')',h.tKey);
    }catch(e){}
  }
  return out;
}
/* relevância — regras explícitas, sem inflar por casa coincidente */
const PV_VITAIS=['asc','mc','sun','moon'];
function pvEstrutural(it){
  const P=pvPapeis(it), r=[];
  const alvoVital = it.tipo==='dir'
    ? (it.sig.ang||it.sig.pl==='sun'||it.sig.pl==='moon')
    : (it.alvo&&PV_VITAIS.includes(it.alvo))||!!PV_MOV_CASA[it.mover];
  const duro = it.tipo==='dir' ? (it.prom.A===0||it.prom.A===180)
                               : (it.classe==='aspecto'?(it.A===0||it.A===180):it.classe!=='signo');
  if(alvoVital&&duro)r.push('conjunção ou oposição a ponto vital');
  const regAsc=NATAL.rulers[1], regMC=NATAL.rulers[10];
  if(P.promissor.pl===regAsc)r.push('promissor rege o Ascendente');
  if(P.promissor.pl===regMC)r.push('promissor rege o Meio do Céu');
  if(P.promissor.ocupa&&[1,4,7,10].includes(P.promissor.ocupa))r.push('promissor angular no natal');
  return {alvoVital, duro, motivos:r};
}
function pvRelevancia(it,prom,conf){
  /* marco do ciclo progredido: relevante por si, sem depender de
     coincidir com uma promessa natal */
  if(pvLunacaoSobreSol(it))return 'alta';
  const st=pvEstrutural(it);
  const confPlaneta=conf.filter(c=>c.via==='planeta').length;
  const promForte=prom&&prom.porPlaneta&&prom.forte;
  const promReal=prom&&prom.porPlaneta;
  if((st.alvoVital&&st.duro&&promReal) ||
     (promForte&&confPlaneta>=1) ||
     (promReal&&confPlaneta>=2) ||
     (st.motivos.length>=2&&promReal&&conf.length>=1))
    return 'alta';
  if(promReal || (st.duro&&conf.length>=1) || (st.alvoVital&&conf.length>=1))
    return 'média';
  return 'contextual';
}
/* clusters: eventos vizinhos que servem à mesma promessa viram um período */
function pvClusters(itens,janelaAnos){
  const usados=new Set(), out=[];
  itens.forEach((a,i)=>{
    if(usados.has(i))return;
    const grupo=[a]; usados.add(i);
    itens.forEach((b,j)=>{
      if(usados.has(j)||j===i)return;
      if(Math.abs(b.anos-a.anos)>janelaAnos)return;
      const mesmaProm=a.promessa&&b.promessa&&a.promessa.pr.id===b.promessa.pr.id;
      const mesmoPl=a.env.pls.some(p=>b.env.pls.includes(p));
      if(mesmaProm||mesmoPl){grupo.push(b);usados.add(j);}
    });
    grupo.sort((x,y)=>x.anos-y.anos);
    const pls={}; grupo.forEach(g=>g.env.pls.forEach(p=>pls[p]=(pls[p]||0)+1));
    const dom=Object.keys(pls).sort((x,y)=>pls[y]-pls[x])[0];
    const casas={}; grupo.forEach(g=>g.env.casas.forEach(h=>casas[h]=(casas[h]||0)+1));
    const casasTop=Object.keys(casas).map(Number).sort((x,y)=>casas[y]-casas[x]).slice(0,3);
    const peso={alta:3,'média':2,contextual:1};
    const forca=grupo.reduce((s,g)=>s+peso[g.nivel],0)
      + (grupo.length>1?grupo.length:0)
      + (Object.values(pls).some(v=>v>1)?2:0);
    out.push({grupo, dom, casasTop, forca,
      nivel:grupo.map(g=>g.nivel).sort((x,y)=>peso[y]-peso[x])[0],
      ini:grupo[0].anos, fim:grupo[grupo.length-1].anos,
      principal:grupo.slice().sort((x,y)=>
        pvPrioridadeContato(x)-pvPrioridadeContato(y)
        ||peso[y.nivel]-peso[x.nivel]||x._dist-y._dist)[0]});
  });
  out.sort((a,b)=>b.forca-a.forca);
  return out;
}

/* ============================================================
   CAMADA 3 — INTERPRETAÇÃO (só lê o que já foi calculado)
   ============================================================ */

const PV_ADJ={sun:'solar',moon:'lunar',mercury:'mercurial',venus:'venusiana',
  mars:'marcial',jupiter:'jupiteriana',saturn:'saturnina'};
function pvIdadeTxt(anos){
  const a=Math.floor(anos), m=Math.round((anos-a)*12);
  return m===12?(a+1)+' anos':(a+' anos'+(m?' e '+m+(m===1?' mês':' meses'):''));
}
const MESL=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto',
  'setembro','outubro','novembro','dezembro'];
function pvMesAno(d){return MESL[d.getUTCMonth()]+' de '+d.getUTCFullYear();}
/* "Saturno dirigido ao Ascendente" — promissor primeiro, nunca invertido */
function pvTitulo(it){
  if(it.tipo!=='dir')return it.titulo;
  const P=pvPapeis(it);
  const alvo = it.sig.ang ? ('ao '+P.significador.nome)
             : ((it.sig.pl==='sun'?'ao ':it.sig.pl==='moon'?'à ':'a ')+P.significador.nome);
  const dir = pvPart(it.prom.pl);
  const asp = it.prom.A===0 ? dir : (dir+' em '+it.prom.aspNome);
  return (PT_GLYPH[it.prom.pl]||'')+'\uFE0E '+PT_NAME[it.prom.pl]+' '+asp+' '+alvo
    +(it.sentido==='conversa'?' <i>(conversa)</i>':'');
}


function pvCondicaoNatal(k){
  const p=NATAL.pts[k]; if(!p)return 'condição não avaliável';
  const q=qualidade(k);
  const rec=(NATAL.meta.receptions||[]).filter(r=>r.includes(PT_GLYPH[k]));
  const nivel={boa:'com maior capacidade de entrega',
    condicional:'com entrega dependente dos apoios que receber',
    travada:'com entrega que tende a exigir mais esforço, revisão e tempo'}[q.nivel]||'em condição não avaliável';
  return pvGen(k, cap1(PT_NAME[k])+' '+(q.txt||'—')+', na casa '+p.h+', '+nivel
    +(rec.length?'; recebido por outro planeta':'')+'.');
}
/* blocos na ordem pedida: campo atingido, origem, condição, síntese */
function pvLeitura(it){
  const P=it.env.papeis, prom=it.promessa, L=[];
  L.push(['Ativação', pvTitulo(it)]);
  L.push(['Promessa natal', prom
    ? (PT_NAME[prom.pr.pl]+' rege '+(prom.pr.ruled||[]).map(ordinal).join(' e ')
       +' e ocupa a '+ordinal(prom.pr.occ)+' — '+prom.pr.t)
    : 'nenhuma promessa natal suficientemente testemunhada corresponde a este contato']);
  L.push(['Campo atingido', P.significador.casa
    ? (cap1(HOUSE_THEME[P.significador.casa])+' ('+ordinal(P.significador.casa)+')')
    : cap1(P.significador.nome)]);
  const ori=[];
  if(P.promissor.rege.length)ori.push(casasTag(P.promissor.rege));
  if(P.promissor.ocupa)ori.push('a partir de '+casaTag(P.promissor.ocupa));
  L.push(['Origem da manifestação', ori.length?cap1(ori.join(', '))+'.'
    :'sem casa administrada pelo promissor.']);
  if(P.promissor.pl)L.push(['Condição natal', pvCondicaoNatal(P.promissor.pl)]);
  const campo=P.significador.casa?casaTag(P.significador.casa):'o campo atingido';
  const origem=P.promissor.rege.length?casasTag(P.promissor.rege):'os assuntos do promissor';
  const verbo={conj:'tendem a se somar a',harm:'tendem a favorecer',tens:'tendem a pressionar'}[P.cls]||'tendem a tocar';
  L.push(['Síntese', cap1(origem)+' '+verbo+' '+campo
    +(it.tipo==='dir'?', com possibilidade de definição ou reorganização nesse campo.'
                     :', com amadurecimento interno antes de qualquer forma exterior.')]);
  return L;
}
function pvClusterNome(C){
  const adj=PV_ADJ[C.dom]||'';
  const temas=C.casasTop.length?casasTag(C.casasTop):'assuntos gerais';
  return 'Convergência '+(adj||'temática')+': '+temas;
}

/* ============================================================
   SELEÇÃO E RENDER
   ============================================================ */
function pvEstado(it,agora){
  const dif=(it.data-agora)/DAY/365.2425*12;
  if(Math.abs(dif)<=PV_MARG)return 'ativo';
  return dif>0?'proximo':'passado';
}

function pvCalcHTML(it){
  const F=pvFrame(), g=x=>x==null?'—':((Math.round(x*1000)/1000).toFixed(3)+'°');
  const lin=(a,b)=>'<div class="pv-cr"><span>'+a+'</span><b>'+b+'</b></div>';
  const horaAviso=(it.tipo==='dir'&&it.sig.ang)
    ? '<p class="pv-nota">Direções a Ascendente e Meio do Céu dependem do horário exato: '
      +'quatro minutos de erro deslocam o ângulo cerca de 1°, ou seja, cerca de um ano de vida.</p>' : '';
  if(it.tipo==='dir'){
    const zod=adiff(it.sig.lon,it.prom.lon);
    return '<div class="pv-calc">'
      +lin('Método',PV_MET[it.metodo].lab)
      +lin('Fórmula',PV_MET[it.metodo].nota)
      +lin('Sentido',it.sentido==='direta'
        ?'direta — o promissor é levado ao lugar do significador'
        :'conversa — o significador é levado ao lugar do promissor')
      +lin('Chave',PV_KEYS[it.chave].lab+' — '+PV_KEYS[it.chave].nota)
      +lin('Latitude geográfica',g(F.phi)+(F.inferida?' (INFERIDA do Asc/MC — menor confiabilidade)':' (do local de nascimento)'))
      +lin('Obliquidade',g(F.eps))+lin('RAMC natal',g(F.ramc))
      +lin('Significador (campo)',it.sig.nm+' · λ '+g(it.sig.lon)+' · AR '+g(it.sig.ra)+' · δ '+g(it.sig.dec))
      +lin('Promissor (agente)',PT_NAME[it.prom.pl]+' · '+it.prom.aspNome
          +' · λ '+g(it.prom.lon)+' · β '+g(it.prom.lat)+' · AR '+g(it.prom.ra)+' · δ '+g(it.prom.dec))
      +(it.metodo==='pup'?(lin('Polo do significador',g(it.polo))+lin('AO sob o polo',g(it.oaS)+' → '+g(it.oaP))):'')
      +lin('Arco de direção',g(it.arc))
      +lin('Perfeição',pvIdadeTxt(it.anos)+' · '+pvMesAno(it.data)+' · margem ±'+PV_MARG+' meses')
      +'<p class="pv-nota">A distância zodiacal simples entre os dois pontos daria '+g(zod)
        +' ('+pvIdadeTxt(zod/PV_KEYS[it.chave].v)+'). A diferença vem da latitude do promissor, '
        +'da declinação e do semi-arco.</p>'+horaAviso+'</div>';
  }
  const F2=pvFrame(), s=pvAmostra(it.anos,F2), lim=pvLiminar(s.lon[it.mover],NATAL.cusps);
  return '<div class="pv-calc">'
    +lin('Método','Progressão secundária — 1 dia após o nascimento = 1 ano de vida')
    +lin('Data progredida',fdate(s.d)+' (nascimento + '+(Math.round(it.anos*100)/100)+' dias)')
    +lin('Ângulos progredidos','por arco solar em longitude ('+g(s.arcoSolar)+' aos '+pvIdadeTxt(it.anos)+')')
    +lin('Móvel',PV_MOV[it.mover]+' · λ '+g(s.lon[it.mover]))
    +lin('Casa geométrica','casa '+lim.casa+(lim.participa?(' · a '+g(lim.dist)+' da cúspide da '+lim.participa+'ª'):''))
    +lin('Refinamento','bisseção sobre a função de contato (48 iterações)')
    +lin('Perfeição',pvIdadeTxt(it.anos)+' · '+pvMesAno(it.data))
    +(lim.participa?('<p class="pv-nota">Regra dos 5°: a casa '+lim.participa
      +' já começa a participar, mas o ingresso só é declarado no cruzamento geométrico da cúspide.</p>'):'')
    +'</div>';
}
/* ============================================================
   CAMADA 4 — ACONTECIMENTOS (biografia futura)
   promessa natal + ativação + confirmações → evento datável.
   Esta camada só LÊ as anteriores: nenhum número é alterado aqui.
   ============================================================ */
/* vocabulário de eventos por casa atingida — literal, mas condicional.
   s/ds: contato suave ou conjunção · t/dt: contato tenso */
const PV_EVT={
 1:{s:'Nova fase pessoal',t:'Redefinição pessoal sob pressão',
    ds:'Mudança visível de postura, de corpo ou de direção pessoal.',
    dt:'O modo de se apresentar e de conduzir a própria vida tende a ser revisto sob pressão.'},
 2:{s:'Novo patamar financeiro',t:'Reorganização financeira sob aperto',
    ds:'Dinheiro próprio tende a ganhar novo patamar ou nova estrutura.',
    dt:'Orçamento e recursos próprios tendem a exigir corte, revisão e novo arranjo.'},
 3:{s:'Novo ciclo de estudos, escrita ou trajetos',t:'Sobrecarga de papéis, estudos e trajetos',
    ds:'Curso, publicação, contrato ou rotina nova de comunicação e deslocamentos.',
    dt:'Prazos, documentos e comunicação tendem a concentrar o esforço do período.'},
 4:{s:'Mudança de residência ou da base familiar',t:'Tensão doméstica ou mudança de base',
    ds:'Casa nova, reforma ou reorganização concreta da vida doméstica e familiar.',
    dt:'A base doméstica tende a ser mexida — mudança, obra ou renegociação familiar.'},
 /* O TOM NÃO TROCA O ASSUNTO. A versão tensa dizia "Prova nos afetos",
    que é outro acontecimento — e não o mesmo acontecimento em condições
    difíceis. Um filho nascido aos 19 anos é 5ª casa tensa: é um filho,
    em condições difíceis, e não uma prova amorosa. */
 5:{v:['Filhos, romance ou criação tendem a ganhar corpo','Filhos e criação tendem a pedir esforço'],
    s:'Romance, filho ou criação ganhando corpo',
    t:'Romance, filho ou criação, em condições difíceis',
    ds:'Início de romance, filhos ou uma criação importante saindo do papel.',
    dt:'Um romance, um filho ou uma criação tende a chegar por caminho difícil: com custo, com pressa ou fora do tempo planejado.'},
 6:{s:'Novo regime de trabalho e rotina',t:'Rotina e corpo exigindo ajuste',
    ds:'Mudança concreta no dia a dia de trabalho, na equipe ou nos hábitos de saúde.',
    dt:'Carga de trabalho e cuidado com o corpo tendem a impor limites novos.'},
 7:{s:'Início ou formalização de um vínculo',t:'Redefinição de um vínculo importante',
    ds:'Entrada de uma pessoa nova ou formalização de relacionamento ou sociedade.',
    dt:'Um vínculo importante — afetivo ou societário — tende a ser renegociado.'},
 8:{s:'Reorganização de recursos compartilhados',t:'Aperto em dívidas e recursos de terceiros',
    ds:'Herança, financiamento, sociedade ou dívida tende a mudar de figura.',
    dt:'Dívidas, partilhas e recursos de terceiros tendem a concentrar a tensão.'},
 9:{s:'Viagem longa, formação ou virada de convicções',t:'Choque de convicções ou revés longe da base',
    ds:'Estrangeiro, estudos superiores ou fé tendem a ganhar papel decisivo.',
    dt:'Planos ligados a longe — viagem, formação, publicação — tendem a ser revistos.'},
 10:{s:'Mudança profissional',t:'Virada profissional sob pressão',
    ds:'Saída de função, promoção ou entrada em nova direção de carreira.',
    dt:'Posição e reputação tendem a ser reestruturadas — troca de função ou cobrança pública.'},
 11:{s:'Novo grupo, aliança ou apoio decisivo',t:'Reconfiguração de amizades e apoios',
    ds:'Um grupo, um amigo ou um apoio novo tende a abrir caminho concreto.',
    dt:'Alianças e apoios tendem a ser filtrados; alguns saem para outros entrarem.'},
 12:{s:'Fase de bastidores e preparação',t:'Desgaste silencioso pedindo pausa',
    ds:'Trabalho interno, projeto reservado ou retirada estratégica de cena.',
    dt:'O período tende a pedir recolhimento e encerramento do que corre por fora.'}};

function pvAvaliaContato(x,idade){
  const p=pvPromessa(x), e=pvEnvolvidos(x), st=pvEstrutural(x), conf=pvConfirmacoes(x,false);
  return Object.assign({},x,{promessa:p,env:e,estr:st,conf,nivel:pvRelevancia(x,p,conf),
    _rank:(p?p.sc:0)+st.motivos.length+(st.alvoVital?2:0)+(st.duro?1:0),
    _dist:Math.abs(x.anos-idade)});
}
/* ============================================================
   CAMPO DO EVENTO — VOTAÇÃO PONDERADA
   ============================================================
   Antes: `significador.casa || casasSig[0] || casas[0]`. Isto é, a casa
   OCUPADA pelo alvo, que vem primeiro e existe sempre — as casas que o
   alvo REGE nunca decidiam nada. Num mapa com Asc em Áries, o Sol ocupa
   a 4ª e rege a 5ª: uma lunação progredida contra o Sol natal saía
   rotulada como mudança de endereço, quando o assunto é a 5ª.

   Morin (Astrologia Gallica XXI) é explícito: um planeta SIGNIFICA as
   casas que rege e AGE a partir da casa que ocupa. Regência é o
   assunto; posição é o lugar de onde o assunto se exerce. A votação
   abaixo dá à regência peso maior do que à ocupação, e nenhuma das duas
   anula a outra.

   Pesos (do brief, e conformes a Lilly CA I.20 e III):
     alvo natal  · casa ocupada .............................. 2
                 · cada casa regida por DOMICÍLIO ............ 3
                 · regente do TERMO do Asc/MC (nunca face) ... 1,5
     promissor   · casa ocupada .............................. 1
                 · cada casa regida ......................... 1,5
     eixo tocado · casa do eixo (Asc/Dsc/MC/IC, natal ou prog) 3
     Lotes       · casa que o lote ocupa ..................... 2
                 · casa(s) do regente do lote ................ 1
     bónus       · alvo rege a casa profectada do ano ........ +2
                 · alvo é senhor da firdária/subfirdária ..... +1
   ============================================================ */
const PV_PESO={
  alvoOcupa:2, alvoRegeDomicilio:3, alvoRegeTermo:1.5,
  promOcupa:1, promRege:1.5,
  eixo:3, loteOcupa:2, loteRegente:1,
  /* a lunação sobre o Sol acrescenta isto à casa que o Sol rege */
  lunacaoRegida:2,
  bonusProfeccao:2, bonusFirdaria:1
};
/* ---------- ambiguidade ----------
   A 0,70 saíam ambíguos 67% dos eventos: nomear duas casas em dois
   terços das leituras não protege ninguém, dilui. Ambiguidade tem de
   ser a exceção que evita um erro, não o modo de falar.

   Duas condições CUMULATIVAS para declarar a alternativa:
     · a segunda casa alcança 85% da primeira;
     · e tem pelo menos um voto por REGÊNCIA ou por EIXO — uma casa que
       só aparece por ocupação ou pelo promissor é eco, não assunto.
   Fica a exceção anterior: a casa que o alvo REGE entra como
   alternativa mesmo abaixo do limiar quando a vencedora é a que ele
   OCUPA (o conflito é dentro do mesmo significador). */
let PV_AMBIGUO=0.85;
/* vias que qualificam uma casa como assunto, e não como eco */
/* piso da exceção de regência: a casa regida precisa de apoio REAL, e
   não de um voto simbólico. Sem piso a exceção disparava em 13 de 30
   eventos e passava a ser a principal fonte de ambiguidade — o inverso
   do que se queria. */
let PV_EXCECAO_PISO=0.60;
const PV_VIAS_FORTES=/rege a |regente d|eixo da |lunação progredida/;

/* regente do termo do Asc e do MC — dignidade menor, por isso 1,5 e não
   3. A face NÃO entra: é dignidade fraca demais para mover o assunto. */
function pvTermoDosEixos(){
  const out={};
  if(typeof termLord!=='function'||typeof NATAL==='undefined'||!NATAL)return out;
  try{
    const a=termLord(NATAL.asc), m=termLord(NATAL.mc);
    if(a)(out[a]=out[a]||[]).push(1);
    if(m)(out[m]=out[m]||[]).push(10);
  }catch(e){}
  return out;
}

/* ---------- Lotes ----------
   O lote só vota quando o contato CAI SOBRE ELE. Fazer o Lote votar em
   todo contato — como cheguei a escrever — punha um viés constante em
   cima de tudo: no mapa de teste a Fortuna e o seu regente empurravam
   a 10ª para cima de qualquer evento, e a votação inteira colapsou
   nessa casa. O Lote é um ponto do mapa, não um pano de fundo.
   Nota honesta: este motor não toma os Lotes como significadores nem
   como alvos (ver pvAlvos/pvSignificadores), portanto esta regra só
   dispara quando o grau dirigido ou progredido passa sobre o Lote. */
const PV_ORBE_LOTE=3;
function pvVotosDeLote(add,chave,rotulo,graus){
  if(typeof NATAL==='undefined'||!NATAL||!NATAL.pts[chave])return;
  if(!graus||!graus.length)return;
  const L=NATAL.pts[chave];
  const toca=graus.some(g=>g!=null&&Math.abs(adiff(g,L.lon))<=PV_ORBE_LOTE);
  if(!toca)return;
  const casa=L.h||(typeof houseByRule==='function'?houseByRule(L.lon,NATAL.cusps):null);
  if(casa)add(casa,PV_PESO.loteOcupa,'o contato cai sobre '+(rotulo==='Fortuna'?'a Fortuna':'o Espírito')
    +', que ocupa a '+ordinal(casa));
  const reg=SIGN_RULER[signOf(L.lon)];
  if(reg&&typeof ruledHouses==='function')
    ruledHouses(reg).forEach(h=>add(h,PV_PESO.loteRegente,
      'regente d'+(rotulo==='Fortuna'?'a Fortuna':'o Espírito')+' ('+PT_NAME[reg]+') administra a '+ordinal(h)));
}
/* graus operativos de um contato, para saber se toca um Lote */
function pvGrausDoContato(it){
  const g=[];
  if(it.tipo==='dir'){ if(it.sig&&it.sig.lon!=null)g.push(it.sig.lon); }
  else{
    const alvo=it.alvo?pvAlvos()[it.alvo]:null;
    if(alvo&&alvo.lon!=null)g.push(alvo.lon);
  }
  return g;
}

/* ---------- lunação progredida sobre o Sol natal ----------
   Lua progredida ☌ ou ☍ Sol natal é a Lua Nova / Lua Cheia progredida
   caindo sobre o luminar do mapa: um marco do ciclo de ~29,5 anos, não
   um contato de passagem. O motor tratava-a como satélite de qualquer
   aglomerado vizinho — em outubro de 2019, no mapa de teste, ela entrou
   como acompanhante de um ingresso de signo e o campo saiu da Lua (4ª)
   em vez de sair do Sol (regente da 5ª).
   Passa a contar com peso inteiro na votação e a ser relevante por si.
   O ASSUNTO vem das casas do Sol natal — ocupada e regidas —, e a
   polaridade decide só o tom. */
function pvLunacaoSobreSol(it){
  return !!(it&&it.tipo==='prog'&&it.mover==='moon'&&it.alvo==='sun'
    &&it.classe==='aspecto'&&(it.A===0||it.A===180));
}

/* ============================================================
   PRIORIDADE DO CONTATO PRINCIPAL — por NATUREZA, antes de tudo

   O principal de um aglomerado era escolhido por nível de relevância e
   depois por proximidade da data. Em outubro de 2019, no mapa de teste,
   isso elegeu um INGRESSO DE SIGNO ("Lua progredida entra em Aquário")
   como principal, e deixou a lunação progredida sobre o Sol natal como
   satélite — justamente o contato que devia mandar. O campo saiu certo
   por 0,13 ponto, o que é o mesmo que sair por acaso.

   A ordem abaixo é de natureza, não de força: o que um contato É pesa
   antes de quão perto está ou de quantos testemunhos reuniu.

     0  lunação progredida sobre o Sol (☌/☍)
     1  contato com ângulo natal (Asc/MC/Dsc/IC)
     2  contato com luminar, ou com o regente do Ascendente
     3  contato com o regente da casa profectada do ano
     4  demais aspectos
     5  ingressos de signo e cruzamentos de cúspide — SEMPRE por último

   Um ingresso nunca é principal havendo aspecto no mesmo aglomerado.
   Um ingresso marca uma mudança de fundo, de meses ou anos; um aspecto
   marca um momento. Tomar o primeiro pelo segundo é o que produzia
   janelas de vinte e três anos apresentadas como acontecimento.
   ============================================================ */
/* um ingresso é o cruzamento de um limiar — signo ou cúspide */
function pvEhIngresso(it){
  return !!(it&&it.tipo==='prog'&&(it.classe==='signo'||it.classe==='casa'));
}
/* meia-janela do ingresso, em meses */
const PV_ING_PROG=3, PV_ING_DIR=6;

function pvPrioridadeContato(it){
  if(pvLunacaoSobreSol(it))return 0;
  const ingresso=(it.tipo==='prog'&&(it.classe==='signo'||it.classe==='casa'));
  if(ingresso)return 5;
  const P=it.env?it.env.papeis:pvPapeis(it);
  const alvoPl=P.significador.pl, promPl=P.promissor.pl;
  const eixo=(it.tipo==='dir'&&it.sig&&it.sig.ang)||(it.alvo&&PV_ANG[it.alvo])
    ||(it.mover&&PV_MOV_CASA[it.mover]);
  if(eixo)return 1;
  const luminar=['sun','moon'];
  const regAsc=(typeof NATAL!=='undefined'&&NATAL&&NATAL.rulers)?NATAL.rulers[1]:null;
  if([alvoPl,promPl].some(k=>k&&(luminar.indexOf(k)>=0||k===regAsc)))return 2;
  try{
    const S=tempoState(it.data);
    if(S&&S.profHouse){
      const regProf=NATAL.rulers[S.profHouse];
      if([alvoPl,promPl].indexOf(regProf)>=0)return 3;
    }
  }catch(e){}
  return 4;
}

/* A votação de UM contato. Devolve {votos, linhas} — linhas são a
   justificação, para o modo técnico poder mostrar de onde veio cada
   ponto em vez de pedir confiança. */
function pvVotosDoContato(it){
  const votos={}, linhas=[];
  const add=(h,peso,porque)=>{
    if(!(h>=1&&h<=12)||!peso)return;
    votos[h]=(votos[h]||0)+peso;
    linhas.push({casa:h, peso, porque});
  };
  const P=it.env?it.env.papeis:pvPapeis(it);
  const termos=pvTermoDosEixos();

  /* --- o alvo (significador) --- */
  const alvoPl=P.significador.pl;
  if(P.significador.casa)
    add(P.significador.casa,PV_PESO.alvoOcupa,
      (alvoPl?PT_NAME[alvoPl]:P.significador.nome)+' ocupa a '+ordinal(P.significador.casa));
  (P.significador.rege||[]).forEach(h=>
    add(h,PV_PESO.alvoRegeDomicilio,
      (alvoPl?PT_NAME[alvoPl]:P.significador.nome)+' rege a '+ordinal(h)+' por domicílio'));
  if(alvoPl&&termos[alvoPl])termos[alvoPl].forEach(h=>
    add(h,PV_PESO.alvoRegeTermo,PT_NAME[alvoPl]+' é regente do termo d'
      +(h===1?'o Ascendente':'o Meio do Céu')+' (dignidade menor)'));

  /* --- o promissor: o planeta que se move também traz o seu assunto ---
     EXCETO na lunação progredida sobre o Sol: aí a Lua é o RELÓGIO do
     ciclo, não a matéria. O brief é literal — "campo = casas do Sol
     natal (ocupada e regida)". Deixar a Lua votar aqui devolvia o campo
     à 4ª que ela rege, que é exatamente o erro que se está a corrigir:
     a 4ª somava a ocupação do Sol (2) com a regência da Lua (1,5) e
     passava à frente da 5ª que o Sol rege (3). */
  const lunacao=pvLunacaoSobreSol(it);
  const promPl=lunacao?null:P.promissor.pl;
  if(!lunacao&&P.promissor.ocupa)
    add(P.promissor.ocupa,PV_PESO.promOcupa,
      (promPl?PT_NAME[promPl]:P.promissor.nome)+' ocupa a '+ordinal(P.promissor.ocupa));
  if(!lunacao)(P.promissor.rege||[]).forEach(h=>
    add(h,PV_PESO.promRege,
      (promPl?PT_NAME[promPl]:P.promissor.nome)+' rege a '+ordinal(h)));
  /* bónus da lunação na casa que o Sol REGE: sem ele o resultado certo
     ficava a 0,13 ponto do errado, e qualquer ajuste de peso o revertia.
     O bónus só toca a casa regida por domicílio — a ocupada já entrou
     com o seu peso normal. */
  if(lunacao)(P.significador.rege||[]).forEach(h=>
    add(h,PV_PESO.lunacaoRegida,
      'lunação progredida sobre o Sol natal, que rege a '+ordinal(h)));
  if(lunacao)linhas.push({casa:null,peso:0,
    porque:'lunação progredida sobre o Sol natal: o assunto vem das casas do '
      +'Sol (ocupa a '+ordinal(P.significador.casa||0)+', rege a '
      +(P.significador.rege||[]).map(h=>ordinal(h)).join(' e a ')
      +'); a Lua marca o tempo, não a matéria'});

  /* --- eixo tocado ----------------------------------------------
     Quando um ângulo PROGREDIDO toca um ângulo NATAL, há dois eixos em
     jogo e ambos valem. A primeira versão que escrevi devolvia um só, e
     devolvia o do ângulo que SE MOVE: em "MC progredido em quadratura
     ao Ascendente natal" o peso do eixo ia para o MC e o campo saía 10,
     quando o ponto tocado é o Ascendente. O alvo entra sempre; o
     ângulo que se move entra também, mas o alvo ainda soma a sua
     ocupação e por isso fica à frente, que é o que se quer. */
  const eixos=[];
  if(it.tipo==='dir'&&it.sig&&it.sig.ang)
    eixos.push([it.eixo===PV_ANG[it.sig.ang].op?PV_ANG[it.sig.ang].opCasa
      :PV_ANG[it.sig.ang].casa,'tocado']);
  if(it.alvo&&PV_ANG[it.alvo])eixos.push([PV_ANG[it.alvo].casa,'tocado']);
  if(it.mover&&PV_MOV_CASA[it.mover])eixos.push([PV_MOV_CASA[it.mover],'em movimento']);
  const vistos=new Set();
  eixos.forEach(([h,papel])=>{
    if(!h||vistos.has(h))return; vistos.add(h);
    add(h,PV_PESO.eixo,'o contato toca o eixo da '+ordinal(h)
      +(papel==='em movimento'?' (o ângulo que se move)':''));
  });

  /* --- Lotes: só quando o contato cai sobre o ponto --- */
  const graus=pvGrausDoContato(it);
  pvVotosDeLote(add,'fort','Fortuna',graus);
  pvVotosDeLote(add,'spirit','Espírito',graus);

  /* --- bónus temporais: reaproveitam o que pvConfirmacoes já apurou --- */
  let S=null; try{ S=tempoState(it.data); }catch(e){}
  if(S){
    const envolvidos=[alvoPl,promPl].filter(Boolean);
    if(S.profHouse&&envolvidos.some(pl=>ruledHouses(pl).includes(S.profHouse)))
      add(S.profHouse,PV_PESO.bonusProfeccao,
        'o alvo rege a casa profectada do ano ('+ordinal(S.profHouse)+')');
    [[S.mk,'firdária'],[S.sk,'subfirdária']].forEach(([sen,nm])=>{
      if(!sen||!envolvidos.includes(sen))return;
      ruledHouses(sen).forEach(h=>add(h,PV_PESO.bonusFirdaria,
        PT_NAME[sen]+', senhor da '+nm+', administra a '+ordinal(h)));
    });
  }
  return {votos,linhas};
}

/* A votação do AGLOMERADO: o contato principal pesa inteiro, os
   acompanhantes a meio. Um aglomerado é um período, e o que o define é
   a convergência — mas o contato mais forte não pode ser diluído pelos
   satélites. */
function pvVotacaoCampo(C){
  const votos={}, linhas=[];
  const juntar=(res,fator,origem)=>{
    Object.entries(res.votos).forEach(([h,v])=>{votos[h]=(votos[h]||0)+v*fator;});
    res.linhas.forEach(l=>linhas.push(Object.assign({},l,
      {peso:+(l.peso*fator).toFixed(2), origem})));
  };
  /* Quando há lunação progredida sobre o Sol no aglomerado, é ela que
     decide: os outros contatos passam a contexto. Sem isto, meia dúzia
     de satélites lunares somava mais do que o marco do ciclo. */
  const temLunacao=(C.grupo||[]).some(pvLunacaoSobreSol)||pvLunacaoSobreSol(C.principal);
  const fatorSat=temLunacao?0.35:0.5;
  if(!pvLunacaoSobreSol(C.principal))
    juntar(pvVotosDoContato(C.principal),temLunacao?fatorSat:1,'contato principal');
  else juntar(pvVotosDoContato(C.principal),1,'lunação progredida sobre o Sol');
  (C.grupo||[]).forEach(g=>{ if(g===C.principal)return;
    const lun=pvLunacaoSobreSol(g);
    juntar(pvVotosDoContato(g),lun?1:fatorSat,
      lun?'lunação progredida sobre o Sol':'acompanha'); });

  /* ---------- deduplicação ----------
     "A Lua rege a 4ª" é UM facto do mapa, não um por contato. Somar a
     mesma justificação a cada item do aglomerado inflava a casa do
     planeta que se move: no mapa de teste a Lua entrava como promissora
     em três contatos seguidos e a 4ª somava a mesma regência três
     vezes, mais três vezes o bónus de subfirdária — 4,63 contra 3 da
     5ª que o Sol rege. É a mesma disciplina que o motor de
     probabilidades já aplica por originId: cada facto conta uma vez,
     com o seu maior peso. */
  const porFacto={};
  linhas.forEach(l=>{
    if(l.casa==null||!l.peso)return;
    const id=l.casa+'§'+l.porque;
    if(!porFacto[id]||l.peso>porFacto[id].peso)porFacto[id]=l;
  });
  const votosU={};
  Object.values(porFacto).forEach(l=>{votosU[l.casa]=(votosU[l.casa]||0)+l.peso;});
  Object.keys(votos).forEach(h=>{ if(votosU[h]==null)votosU[h]=0; });

  const ordem=Object.entries(votosU).map(([h,v])=>({casa:+h,peso:+v.toFixed(2)}))
    .filter(o=>o.peso>0)
    .sort((a,b)=>b.peso-a.peso||a.casa-b.casa);
  const primeiro=ordem[0]||null, segundo=ordem[1]||null;
  /* uma casa só qualifica como alternativa se tiver voto de regência ou
     de eixo — não basta ter somado ocupações e votos do promissor */
  const temViaForte=h=>Object.values(porFacto)
    .some(l=>l.casa===h&&PV_VIAS_FORTES.test(l.porque));
  let ambiguo=!!(primeiro&&segundo&&primeiro.peso>0
    &&segundo.peso>=PV_AMBIGUO*primeiro.peso
    &&temViaForte(segundo.casa));
  let alternativa=ambiguo?segundo.casa:null;
  let porRegencia=false;

  /* ---------- invariante da regência ----------
     Se a casa vencedora é a que o alvo OCUPA, e o mesmo alvo REGE outra
     casa com apoio real, essa casa regida entra como alternativa mesmo
     que fique abaixo do limiar dos 70%.
     Não é um remendo para passar no teste: é o próprio ponto de Morin.
     Ocupação e regência são coisas distintas, e deixar a ocupação
     engolir em silêncio a regência do MESMO planeta é a confusão que
     produzia "muda de residência" para um contato contra o regente da
     5ª. O limiar dos 70% compara casas quaisquer; aqui o conflito é
     dentro do mesmo significador, e aí a regência nunca desaparece.
     Exemplo no mapa de teste: Lua progredida em QUADRATURA ao Sol natal
     — que não é lunação, e por isso não cai na regra anterior — dava
     4ª (o Sol ocupa) a 4,5 contra 3,0 da 5ª (o Sol rege), razão 0,67,
     abaixo do limiar. A 5ª sumia. */
  const Pp=C.principal&&C.principal.env?C.principal.env.papeis:null;
  if(primeiro&&Pp&&Pp.significador){
    const ocupa=Pp.significador.casa, rege=Pp.significador.rege||[];
    if(ocupa&&primeiro.casa===ocupa&&rege.length){
      const regidaComApoio=ordem.find(o=>rege.indexOf(o.casa)>=0
        &&o.peso>=PV_EXCECAO_PISO*primeiro.peso
        &&o.casa!==primeiro.casa);
      if(regidaComApoio&&alternativa!==regidaComApoio.casa){
        alternativa=regidaComApoio.casa; ambiguo=true;
      }
    }
  }
  /* `porRegencia` significa: a casa vencedora OU a alternativa vieram de
     REGÊNCIA. Estava a marcar só o caso especial da ocupação-versus-
     regência, e por isso outubro de 2019 saía com porRegencia:false
     embora o voto vencedor fosse "Sol rege a 5ª por domicílio" — o
     modo técnico descrevia o caso errado. */
  const porRegenciaDe=h=>h!=null&&Object.values(porFacto)
    .some(l=>l.casa===h&&/rege a |regente d/.test(l.porque));
  porRegencia=porRegenciaDe(primeiro?primeiro.casa:null)||porRegenciaDe(alternativa);
  const vencedoraPorRegencia=porRegenciaDe(primeiro?primeiro.casa:null);
  return {
    campo:primeiro?primeiro.casa:null,
    alternativa,
    ambiguo, porRegencia, vencedoraPorRegencia, ordem,
    razao:(primeiro&&segundo&&primeiro.peso)?+(segundo.peso/primeiro.peso).toFixed(2):0,
    linhas:Object.values(porFacto).sort((a,b)=>b.peso-a.peso),
    linhasBrutas:linhas.length, factos:Object.keys(porFacto).length,
    limiar:PV_AMBIGUO
  };
}
/* assinatura antiga preservada: devolve só a casa vencedora */
function pvCampoDe(C){
  const V=(C&&C._votacao)||pvVotacaoCampo(C);
  return V.campo||null;
}
/* hierarquia de certeza: EVENTO PRINCIPAL · DESDOBRAMENTO PROVÁVEL · SINAL */
function pvTierCluster(C){
  const temDir=C.grupo.some(g=>g.tipo==='dir'), temProg=C.grupo.some(g=>g.tipo==='prog');
  const prom=C.principal.promessa;
  const confP=Math.max(0,...C.grupo.map(g=>g.conf.filter(c=>c.via==='planeta').length));
  const confT=Math.max(0,...C.grupo.map(g=>g.conf.length));
  const pp=prom&&prom.porPlaneta;
  // principal exige confirmação PELO PLANETA — casa coincidente não basta
  if(pp&&((temDir&&temProg&&confP>=1)||confP>=2||(prom.forte&&confP>=1)))return 'principal';
  if((pp&&(confT>=1||(temDir&&temProg)))||C.nivel==='alta')return 'desdobramento';
  return 'sinal';
}
/* ---------- assinaturas compostas de evento ----------
   Nunca casa→evento direto: a casa atingida só vira acontecimento quando a
   companhia (planetas envolvidos, casas do promissor, promessa, natureza do
   contato) sustenta uma leitura específica. Sem assinatura, cai no
   vocabulário genérico por casa (PV_EVT). */
const PV_ASSIN=[
 {c:7, pls:['venus','moon'], extra:C=>C.casasProm.includes(5)||['venus','moon'].includes(C.promPl),
  v:['Um relacionamento tende a começar','Um relacionamento tende a passar por crise ou acerto de contas'], s:'Começa um relacionamento amoroso', t:'O relacionamento entra em crise e tende a ser encerrado ou renegociado a fundo',
  ds:'Entrada de uma pessoa nova, com potencial de vínculo que dura.',
  dt:'Um vínculo existente tende a passar por afastamento, ruptura ou renegociação profunda.'},
 {c:7, pls:['saturn','mercury'], extra:C=>C.casasProm.some(h=>h===2||h===10),
  v:['Um contrato ou uma sociedade tende a se firmar','Um contrato ou uma sociedade tende a pedir revisão'], s:'Assina contrato ou entra em sociedade', t:'Sociedade ou contrato tende a ser rompido ou renegociado',
  ds:'Um acordo formal — societário, comercial ou de trabalho — tende a ser firmado.',
  dt:'Um acordo formal existente tende a ser desfeito ou reescrito sob pressão.'},
 {c:7, v:['O casamento ou uma sociedade tende a ganhar forma nova','O casamento ou uma sociedade tende a pedir renegociação'], s:'Um vínculo importante muda de patamar', t:'Um vínculo importante é posto à prova',
  ds:'Relação afetiva ou societária tende a ganhar forma nova.',
  dt:'Relação afetiva ou societária tende a exigir renegociação.'},
 {c:10, pls:['jupiter','sun'], cls:'harm',
  v:['A carreira tende a subir um degrau','A sua posição tende a ser cobrada em público'], s:'Promoção ou aumento de autoridade', t:'Cobrança pública sobre a posição alcançada',
  ds:'Reconhecimento, promoção ou ganho visível de autoridade na carreira.',
  dt:'A posição conquistada tende a ser cobrada em público.'},
 {c:10, pls:['mars','saturn'],
  v:['A carreira tende a trocar de função','Um ciclo da carreira tende a se encerrar'], s:'Sai da função atual e assume outra posição', t:'Encerramento de ciclo profissional sob pressão',
  ds:'Saída do posto atual e entrada em nova função ou direção.',
  dt:'O ciclo profissional vigente tende a ser encerrado — por corte, atrito ou esgotamento.'},
 {c:10, v:['A carreira tende a mudar de função ou de direção','A carreira tende a pedir uma virada, sob pressão'], s:'Muda de função ou de direção profissional', t:'Virada profissional sob pressão',
  ds:'Troca de função, de área ou de direção de carreira.',
  dt:'Posição e reputação tendem a ser reestruturadas.'},
 /* a Lua só vota em 4ª se REGE a 4ª ou está nela: o gatilho anterior
    (`pls.includes('moon')`) disparava para qualquer contato lunar, e a
    Lua toca quase tudo ao longo de uma vida */
 {c:4, extra:C=>C.pls.includes(NATAL.rulers[4])
    ||C.pls.some(p=>NATAL.pts[p]&&NATAL.pts[p].h===4)||C.moverAng,
  v:['A casa ou a família tende a mudar','A casa tende a ser mexida: mudança, obra ou acerto de família'], s:'Muda de residência', t:'Mudança de residência ou reconfiguração forçada do lar',
  ds:'Mudança de endereço ou alteração concreta do núcleo doméstico.',
  dt:'A base doméstica tende a ser mexida — mudança, obra ou renegociação familiar.'},
 {c:4, v:['A casa e a família tendem a se reorganizar','A casa e a família tendem a pedir rearranjo'], s:'A base doméstica muda de configuração', t:'Tensão doméstica pedindo rearranjo',
  ds:'Casa, família de origem ou raízes tendem a se reorganizar.',
  dt:'Casa e família tendem a concentrar a tensão do período.'},
 {c:2, v:['O dinheiro tende a vir por uma fonte nova','O dinheiro tende a apertar e a pedir reorganização'], s:'Passa a ganhar por uma nova fonte de renda', t:'Corte de renda pedindo reorganização',
  ds:'Nova fonte de dinheiro ou mudança na estrutura da renda.',
  dt:'A renda tende a ser cortada ou reestruturada.'},
 {c:9, v:['Uma viagem longa, um estudo superior ou outra cidade tende a sair do papel','Viagens e estudos longos tendem a ser adiados ou refeitos'], s:'Viagem longa, mudança de cidade ou início de formação superior', t:'Planos de longe são revistos',
  ds:'Período longe da base, formação superior ou virada de convicções.',
  dt:'Viagem, formação ou publicação tendem a ser adiadas ou refeitas.'},
 {c:3, v:['Um curso, um texto ou um contrato tende a começar','Prazos, papéis ou irmãos tendem a pedir esforço'], s:'Inicia curso, publicação ou novo circuito de comunicação', t:'Prazos e papéis concentram o esforço',
  ds:'Estudo, escrita, contrato de comunicação ou rotina nova de trajetos.',
  dt:'Documentos, irmãos e deslocamentos tendem a exigir atenção contínua.'},
 /* assinatura de 5ª pelo REGENTE, e não só por quem ocupa a casa: o
    motor só tinha entradas por casa ocupada, e um contato contra o
    regente da 5ª não encontrava vocabulário próprio */
 {c:5, extra:C=>C.pls.indexOf(NATAL.rulers[5])>=0,
  v:['Filhos, romance ou criação tendem a ganhar corpo','Filhos e criação tendem a pedir esforço'], s:'Filho, romance ou criação ganhando corpo',
  t:'Filho, romance ou criação, por caminho difícil',
  ds:'Um filho, um romance ou uma criação tende a ganhar corpo.',
  dt:'Um filho, um romance ou uma criação tende a chegar com custo, com pressa ou fora do tempo planejado.'},
 {c:5, pls:['venus','moon','jupiter','sun'],
  v:['Romance, filhos ou uma obra tendem a sair do papel','Romance, filhos ou uma obra tendem a pedir esforço'], s:'Romance, filho ou obra criativa saindo do papel',
  t:'Romance, filho ou criação, em condições difíceis',
  ds:'Romance novo, filhos ou uma criação importante ganhando corpo.',
  dt:'Um romance, um filho ou uma criação tende a chegar por caminho difícil, com custo ou fora de hora.'},
 /* assinaturas por REGENTE nas outras casas de pessoa — mesma lacuna */
 {c:4, extra:C=>C.pls.indexOf(NATAL.rulers[4])>=0,
  v:['A casa ou um dos pais tende a tomar o centro','A casa ou um dos pais tende a concentrar a pressão'], s:'A casa ou um dos pais entra em primeiro plano',
  t:'A casa ou um dos pais entra em primeiro plano, sob tensão',
  ds:'A casa, ou um dos pais, tende a tomar o centro do período.',
  dt:'A casa, ou um dos pais, tende a concentrar a pressão do período.'},
 {c:10, extra:C=>C.pls.indexOf(NATAL.rulers[10])>=0,
  v:['A carreira ou a mãe tende a tomar o centro','A carreira ou a mãe tende a concentrar a cobrança'], s:'A posição pública, ou a mãe, entra em primeiro plano',
  t:'A posição pública, ou a mãe, entra em primeiro plano sob cobrança',
  ds:'A carreira, ou a mãe, tende a tomar o centro do período.',
  dt:'A carreira, ou a mãe, tende a concentrar a cobrança do período.'},
 {c:7, extra:C=>C.pls.indexOf(NATAL.rulers[7])>=0,
  v:['O casamento ou uma sociedade tende a tomar o centro','O casamento ou uma sociedade tende a passar por atrito'], s:'O parceiro ou sócio entra em primeiro plano',
  t:'O parceiro ou sócio entra em primeiro plano, em atrito',
  ds:'O vínculo a dois tende a ganhar forma nova, por sua iniciativa ou pela do outro.',
  dt:'O vínculo a dois tende a exigir renegociação, com atrito às claras.'},
 {c:3, extra:C=>C.pls.indexOf(NATAL.rulers[3])>=0,
  v:['Um irmão, um curso ou um texto tende a tomar o centro','Um irmão, um prazo ou um documento tende a pesar'], s:'Irmãos, estudos ou a palavra entram em primeiro plano',
  t:'Irmãos, estudos ou a palavra entram em primeiro plano, sob pressão',
  ds:'Um irmão, um curso, a escrita ou os trajetos curtos tendem a tomar o centro do período.',
  dt:'Um irmão, um prazo ou um documento tende a concentrar a pressão do período.'},
 {c:1, v:['A sua postura e o seu rumo tendem a mudar','O seu rumo tende a ser revisto, sob pressão'], s:'Redefine visivelmente a própria direção pessoal', t:'Redefinição pessoal sob pressão',
  ds:'Mudança visível de postura, de corpo ou de rumo pessoal.',
  dt:'O modo de conduzir a própria vida tende a ser revisto sob pressão.'},
 {c:6, v:['O trabalho e a rotina tendem a mudar','O trabalho e a rotina tendem a pesar'], s:'Muda o regime de trabalho e de rotina', t:'Rotina e corpo exigindo ajuste',
  ds:'Mudança concreta no dia a dia de trabalho ou nos hábitos de saúde.',
  dt:'Carga de trabalho e cuidado com o corpo tendem a impor limites.'},
 {c:8, v:['Herança, financiamento ou partilha tende a andar a seu favor','Dívidas e partilhas tendem a apertar'], s:'Herança, financiamento ou partilha muda de figura', t:'Aperto em dívidas e recursos de terceiros',
  ds:'Recursos compartilhados tendem a ser reorganizados a favor.',
  dt:'Dívidas e partilhas tendem a concentrar a tensão.'},
 {c:11, v:['Um grupo ou um apoio novo tende a abrir caminho','Amigos e alianças tendem a ser filtrados'], s:'Entra em novo grupo ou ganha um apoio decisivo', t:'Reconfiguração de amizades e apoios',
  ds:'Um grupo, um amigo ou um apoio novo tende a abrir caminho.',
  dt:'Alianças tendem a ser filtradas; algumas saem.'},
 {c:12, v:['Um trabalho reservado tende a pedir o seu tempo','O desgaste tende a pedir uma pausa'], s:'Período de bastidores, preparação ou recolhimento', t:'Desgaste silencioso pedindo pausa',
  ds:'Trabalho interno ou projeto reservado, longe de cena.',
  dt:'O período tende a pedir recolhimento e encerramentos discretos.'}];
/* na infância o mapa se manifesta pelo ambiente e pela família;
   na juventude, pelas primeiras versões próprias dos assuntos */
const PV_EVT_INF={
 1:{v:['O corpo e o jeito tendem a mudar de fase','O corpo e o temperamento tendem a pedir mais cuidado'], s:'Mudança visível de fase na infância',t:'Fase exigente para o corpo e o temperamento',
    ds:'Crescimento, mudança de aparência ou de lugar dentro da família.',
    dt:'Saúde, adaptação ou temperamento da criança tendem a exigir cuidado extra.'},
 2:{v:['O dinheiro da família tende a mudar de patamar','O dinheiro da família tende a apertar'], s:'A base material da família muda',t:'Aperto material no ambiente de criação',
    ds:'A condição material em volta da criança tende a mudar de patamar.',
    dt:'A vida material da casa tende a passar por corte e rearranjo.'},
 3:{v:['A escola e a fala tendem a tomar o centro','A escola ou os irmãos tendem a pedir esforço'], s:'Escola nova, alfabetização ou mundo que se abre',t:'Mudança ou dificuldade no ciclo escolar',
    ds:'O estudo, a fala e os trajetos curtos tendem a ganhar papel central na fase.',
    dt:'Escola, irmãos ou deslocamentos tendem a concentrar o esforço.'},
 4:{v:['A casa da família tende a mudar','A casa da família tende a ser mexida'], s:'Mudança de casa ou do núcleo familiar',t:'Reconfiguração forçada do lar',
    ds:'Mudança de endereço ou alteração concreta do núcleo doméstico.',
    dt:'A base doméstica tende a ser mexida — mudança, separação ou rearranjo.'},
 5:{v:['Brincadeiras e criações tendem a marcar a fase','Brincadeiras e criações tendem a ser contidas'], s:'Brincadeira, arte ou criação ganhando papel central',t:'Prova nos afetos e na expressão da criança',
    ds:'Expressão própria, jogos e criações tendem a marcar a fase.',
    dt:'A expressão da criança tende a ser testada ou contida.'},
 6:{v:['A rotina e os hábitos tendem a mudar','A rotina tende a pedir atenção'], s:'Rotina e saúde mudam de regime',t:'Saúde ou rotina exigindo atenção',
    ds:'Rotina, escola e hábitos tendem a mudar de forma concreta.',
    dt:'Saúde e rotina tendem a exigir acompanhamento na fase.'},
 7:{v:['As pessoas em volta tendem a mudar','O convívio próximo tende a passar por separação ou atrito'], s:'A convivência próxima muda de configuração',t:'Separações ou atritos no convívio próximo',
    ds:'As pessoas em volta — casa, escola, vizinhança — tendem a mudar.',
    dt:'O convívio próximo tende a passar por separação ou atrito.'},
 8:{v:['O dinheiro dividido na família tende a mudar de figura','Dívidas ou partilhas tendem a tocar a família'], s:'Perdas ou heranças tocam a família',t:'Crise de recursos no ambiente familiar',
    ds:'Recursos compartilhados da família tendem a mudar de figura.',
    dt:'Perdas, dívidas ou partilhas tendem a tocar o ambiente da criança.'},
 9:{v:['A família tende a mudar de lugar ou de referência','Uma mudança de lugar ou de fé tende a mexer com a base'], s:'Mudança de cidade, de fé ou de escola de referência',t:'Deslocamento ou choque de referências',
    ds:'A família tende a mudar de lugar ou de horizonte de referência.',
    dt:'Mudanças de lugar ou de convicções tendem a mexer com a base.'},
 10:{v:['A posição de quem cria você tende a mudar','A posição de quem cria você tende a ser testada'], s:'A situação dos responsáveis perante o mundo muda',t:'Instabilidade na condição dos responsáveis',
    ds:'A posição pública ou profissional de quem cria tende a mudar.',
    dt:'A condição de quem cria tende a passar por prova.'},
 11:{v:['Amigos e turma nova tendem a entrar em cena','A turma tende a ser refeita'], s:'Novo círculo de amigos ou de comunidade',t:'Reconfiguração do círculo de convivência',
    ds:'Amigos, turma ou comunidade nova tendem a entrar em cena.',
    dt:'O círculo de convivência tende a ser refeito.'},
 12:{v:['A fase tende a ser mais recolhida','A fase tende a pedir resguardo'], s:'Fase mais recolhida ou protegida',t:'Fase de recolhimento imposto',
    ds:'Período mais interno, protegido ou afastado de cena.',
    dt:'A fase tende a pedir resguardo e cuidado discreto.'}};
/* aos 14 anos a 5ª não é filho nem romance: é jogo, criação e primeiros afetos */
const PV_EVT_JUV={
 5:{v:['Criação, jogo e primeiros afetos tendem a ganhar corpo','Criação, jogo e primeiros afetos tendem a ser testados'],
    s:'Criação, jogo e primeiros afetos ganham corpo',t:'Criação, jogo e primeiros afetos postos à prova',
    ds:'Uma criação, um jogo ou um afeto tende a tomar o centro da fase.',
    dt:'Uma criação, um jogo ou um afeto tende a ser contido ou testado.'},
 2:{v:['O primeiro dinheiro próprio tende a aparecer','O primeiro dinheiro próprio tende a vir com limite'], s:'Primeiro dinheiro próprio',t:'Aperto no primeiro dinheiro próprio',
    ds:'Primeira renda ou primeiro controle do próprio dinheiro.',
    dt:'O primeiro dinheiro próprio tende a vir com limite e cobrança.'},
 7:{v:['Os primeiros vínculos de peso tendem a aparecer','Os primeiros vínculos de peso tendem a ser testados'], s:'Primeiros vínculos importantes',t:'Primeiros vínculos postos à prova',
    ds:'Primeiras relações com peso próprio — afetivas ou de parceria.',
    dt:'Os primeiros vínculos tendem a passar por teste.'},
 10:{v:['O rumo de estudo e trabalho tende a se definir','O rumo de estudo e trabalho tende a ser disputado'], s:'A primeira direção de estudo e trabalho se define',t:'Conflito sobre o rumo de estudo e trabalho',
    ds:'Escolha de área, curso ou primeiro trabalho com direção própria.',
    dt:'O rumo de estudo e trabalho tende a ser disputado ou revisto.'}};
function pvAssinatura(C,campo,cls){
  const ctx={pls:C.principal.env.pls, casasProm:C.principal.env.casasProm,
    promPl:C.principal.promessa?C.principal.promessa.pr.pl:null, cls,
    moverAng:C.grupo.some(g=>g.mover==='ascP'||g.mover==='mcP')};
  for(const r of PV_ASSIN){
    if(r.c!==campo)continue;
    if(r.cls&&r.cls!==cls)continue;
    if(r.pls&&!r.pls.some(p=>ctx.pls.includes(p)))continue;
    if(r.extra&&!r.extra(ctx))continue;
    return r;
  }
  return null;
}
/* ---------- fases da mesma promessa: a sequência vira história ---------- */
const PV_FASE_TXT={
  abertura:'Primeira ativação relevante desta promessa — o assunto entra em cena.',
  'tensão':'A promessa passa por teste, poda ou crise dentro do ciclo já aberto.',
  reabertura:'Depois do período de tensão, a promessa reabre em termos novos.',
  desenvolvimento:'A promessa avança um degrau dentro do ciclo já aberto.',
  'maturação':'Momento de maturação principal: a manifestação mais forte da promessa no período varrido.',
  'consolidação':'O que amadureceu tende a se firmar em forma estável.',
  'ativação única':'Única ativação forte desta promessa no período varrido.'};
function pvAtribuiFases(evs){
  const porProm={};
  evs.forEach(e=>{if(e.promId)(porProm[e.promId]=porProm[e.promId]||[]).push(e);});
  Object.values(porProm).forEach(lista=>{
    lista.sort((a,b)=>a.pico-b.pico);
    const peso={principal:3,desdobramento:2,sinal:1};
    const forte=lista.reduce((m,x)=>(!m||peso[x.tier]>peso[m.tier]
      ||(peso[x.tier]===peso[m.tier]&&x.nEvid>m.nEvid))?x:m,null);
    lista.forEach((e,i)=>{
      if(lista.length===1){e.fase=e.tier==='principal'?'maturação':'ativação única';return;}
      if(e===forte)e.fase='maturação';
      else if(i===0)e.fase='abertura';
      else if(e.cls==='tens')e.fase='tensão';
      else if(lista[i-1].cls==='tens')e.fase='reabertura';
      else if(i===lista.length-1&&e.pico>forte.pico)e.fase='consolidação';
      else e.fase='desenvolvimento';
    });
  });
}
/* ---------- validação do usuário: ✓ aconteceu · ~ parcial · × não ---------- */
let PV_VAL=guardaLer('agx_pvval',{},v=>typeof v==='object');
function pvValSave(){return guardaGravar('agx_pvval',JSON.stringify(PV_VAL));}
function pvValKey(ev){return (ev.promId||'x')+'|'+ev.campo+'|'+Math.round(ev.pico*10);}
/* Com os segundos de volta, o pico de alguns acontecimentos anda um décimo de
   ano e a chave muda. A marca antiga é achada ao lado e continua valendo; se o
   ASSUNTO mudou, a pergunta é feita de novo. A chave velha não é apagada. */
function pvValVer(ev){
  const k=pvValKey(ev); if(PV_VAL[k]!==undefined)return PV_VAL[k];
  const p=Math.round(ev.pico*10), b=(ev.promId||'x')+'|'+ev.campo+'|';
  for(const d of [-1,1])if(PV_VAL[b+(p+d)]!==undefined)return PV_VAL[b+(p+d)];
  return undefined;
}
let PV_EVT_CACHE=null;
function pvItens(){
  const agora=CURSOR, idade=ageAt(agora);
  const base = PV_TAB==='dir' ? direcoesPrimarias()
             : progressoesSecundarias(Math.max(0,idade-10),idade+10);
  const jan=PV_TAB==='dir'?10:8;
  const perto=base.filter(x=>Math.abs(x.anos-idade)<=jan);
  const bruta=perto.length?perto:base.slice(0,40);
  const pre=bruta.map(x=>{const p=pvPromessa(x), e=pvEnvolvidos(x), s=pvEstrutural(x);
    return Object.assign({},x,{promessa:p,env:e,estr:s,
      _rank:(p?p.sc:0)+s.motivos.length+(s.alvoVital?2:0)+(s.duro?1:0),
      _dist:Math.abs(x.anos-idade)});});
  pre.sort((a,b)=>(b._rank-a._rank)||(a._dist-b._dist));
  const iPerto=pre.reduce((mi,x,i)=>(x._dist<pre[mi]._dist?i:mi),0);
  const sel=pre.slice(0,16);
  if(iPerto>=16)sel[15]=pre[iPerto];
  const curta=sel.map(x=>{const conf=pvConfirmacoes(x,false);
    return Object.assign({},x,{conf,nivel:pvRelevancia(x,x.promessa,conf)});});
  const peso={alta:0,'média':1,contextual:2};
  curta.sort((a,b)=>(peso[a.nivel]-peso[b.nivel])||(b._rank-a._rank)||(a._dist-b._dist));
  return {lista:curta, clusters:pvClusters(curta,PV_TAB==='dir'?2.5:1.5), idade, agora};
}
function pvEventos(){
  // biografia inteira: do nascimento até ~4,5 anos além de hoje.
  // Independe do cursor — só o recorte visual muda com a data lida.
  const ck=pvFingerprint()+'§bio§'+PV_MARG;
  if(PV_EVT_CACHE&&PV_EVT_CACHE.ck===ck)return PV_EVT_CACHE.ev;
  const fimIdade=Math.min(96,ageAt(new Date())+4.5);
  const dirs=direcoesPrimarias().filter(x=>x.anos<=fimIdade);
  const progs=progressoesSecundarias(0,Math.ceil(fimIdade));
  const todos=dirs.concat(progs).map(x=>pvAvaliaContato(x,0));
  const ev=pvClusters(todos,0.7).map((C,ix)=>{
    const tier=pvTierCluster(C);
    /* a votação corre UMA vez por aglomerado e fica guardada: o modo
       técnico mostra as pontuações, e pvCampoDe reaproveita em vez de
       recalcular */
    const V=pvVotacaoCampo(C); C._votacao=V;
    const campo=V.campo||1, cls=C.principal.env.papeis.cls, tenso=cls==='tens';
    const temDir=C.grupo.some(g=>g.tipo==='dir'), temProg=C.grupo.some(g=>g.tipo==='prog');
    const marg=C.principal.tipo==='dir'?PV_MARG/12:1/12;
    let dIni=new Date(BIRTH+(C.principal.anos-marg)*365.2425*DAY);
    let dFim=new Date(BIRTH+(C.principal.anos+marg)*365.2425*DAY);
    let faixa=false, permanencia=null;
    /* ---------- ingressos: janela do CRUZAMENTO, não da permanência ----
       A janela de um ingresso era a permanência inteira na casa — 277
       meses num caso do mapa de teste — e o nível simples apresentava
       isso como a duração do acontecimento: "muda o regime de trabalho,
       de junho de 2027 a julho de 2050".
       Um ingresso é um LIMIAR: acontece quando se cruza. A permanência
       existe, é informação boa, mas é outra coisa — fica guardada à
       parte e só aparece no modo técnico. */
    const ehIngresso=pvEhIngresso(C.principal);
    if(ehIngresso){
      const meia=(C.principal.tipo==='dir'?PV_ING_DIR:PV_ING_PROG)/12;
      dIni=new Date(BIRTH+(C.principal.anos-meia)*365.2425*DAY);
      dFim=new Date(BIRTH+(C.principal.anos+meia)*365.2425*DAY);
      faixa=false;
      if(C.principal.classe==='casa'){
        try{
          const j=pvJanelaCasa(C.principal.mover,C.principal.casaNova,C.principal.anos);
          permanencia={ini:j.ini, fim:j.fim, casa:C.principal.casaNova};
        }catch(e){}
      }
    }
    // assinatura composta primeiro; vocabulário por casa como reserva;
    // e a fase da vida manda: infância fala pelo ambiente, juventude
    // pelas primeiras versões próprias dos assuntos
    const idadeEv=C.principal.anos;
    let Voc = pvAssinatura(C,campo,cls) || PV_EVT[campo] || PV_EVT[1];
    if(idadeEv<13 && PV_EVT_INF[campo]) Voc=PV_EVT_INF[campo];
    else if(idadeEv<18 && PV_EVT_JUV[campo]) Voc=PV_EVT_JUV[campo];
    const titulo = tier==='sinal' ? cap1(casaTag(campo)) : (tenso?Voc.t:Voc.s);
    const desc = (tier==='desdobramento'?'Tendência provável: ':'')+(tenso?Voc.dt:Voc.ds);
    const A=Voc;
    const nEvid=C.grupo.length+C.principal.conf.length;
    return {id:'pvev-'+ix, C, tier, campo, cls, titulo, desc, simples:Voc.v?Voc.v[tenso?1:0]:null, temDir, temProg, faixa, nEvid,
      votacao:V, campoAlt:V.alternativa, ambiguo:V.ambiguo,
      ingresso:ehIngresso, permanencia,
      promId:C.principal.promessa?C.principal.promessa.pr.id:null,
      assinada:!!A,
      ini:C.ini, fim:C.fim, pico:C.principal.anos,
      dIni, dFim, dPico:C.principal.data};
  });
  ev.sort((a,b)=>a.pico-b.pico);
  // hierarquia disputada: o nível "principal" é o acontecimento mais forte de
  // cada ano; os demais que cumpriram o critério descem a desdobramento.
  // (curadoria de exibição — o critério técnico de cada um segue no detalhe)
  const porAno={};
  ev.forEach(e=>{if(e.tier==='principal'){const y=e.dPico.getUTCFullYear();
    (porAno[y]=porAno[y]||[]).push(e);}});
  Object.values(porAno).forEach(l=>{
    l.sort((a,b)=>(b.C.forca-a.C.forca)||(b.nEvid-a.nEvid));
    l.slice(1).forEach(e=>{e.tier='desdobramento';});
  });
  pvAtribuiFases(ev.filter(x=>x.tier!=='sinal'));
  PV_EVT_CACHE={ck,ev};
  return ev;
}

/* ============================================================
   RENDER — biografia futura navegável
   ============================================================ */
let PV_CALC=null;
function pvMesCurto(d){return MESES[d.getUTCMonth()].toUpperCase();}
function pvJanelaTxt(ev){
  const a=ev.dIni, b=ev.dFim;
  if(a.getUTCFullYear()===b.getUTCFullYear()){
    if(a.getUTCMonth()===b.getUTCMonth())return pvMesAno(a);
    return MESL[a.getUTCMonth()]+'–'+MESL[b.getUTCMonth()]+' de '+a.getUTCFullYear();
  }
  return pvMesAno(a)+' – '+pvMesAno(b);
}
function pvPicoTxt(ev){
  return ev.C.principal.tipo==='prog'?fdate(ev.dPico):pvMesAno(ev.dPico);
}
/* barra da janela temporal: meses, preenchidos dentro da janela, pico marcado */
function pvBarraJanela(ev){
  const m0=Date.UTC(ev.dIni.getUTCFullYear(),ev.dIni.getUTCMonth()-1,1);
  const mTot=Math.min(14,Math.max(4,Math.round((ev.dFim-ev.dIni)/DAY/30.44)+3));
  const mesKey=d=>d.getUTCFullYear()*12+d.getUTCMonth();
  const k0=mesKey(ev.dIni), k1=mesKey(ev.dFim), kp=mesKey(ev.dPico);
  let c='';
  for(let i=0;i<mTot;i++){
    const d=new Date(m0); d.setUTCMonth(d.getUTCMonth()+i);
    const k=mesKey(d), dentro=k>=k0&&k<=k1, pico=k===kp;
    c+='<span class="pv-jm'+(dentro?' in':'')+(pico?' pico':'')+'">'+MESES[d.getUTCMonth()]+'</span>';
  }
  return '<div class="pv-jan">'+c+'</div><div class="pv-jan-p">pico: '+pvPicoTxt(ev).toLowerCase()+'</div>';
}
/* cadeia de evidência: promessa → ativação → confirmação → evento */
function pvCadeiaHTML(ev){
  const P=ev.C.principal, prom=P.promessa;
  const elo=(k,corpo)=>'<div class="pv-elo"><span>'+k+'</span><div>'+corpo+'</div></div>';
  const seta='<div class="pv-seta">↓</div>';
  const ativ=ev.C.grupo.map(g=>{
    const quando=g.tipo==='prog'?fdate(g.data):pvMesAno(g.data);
    return '<p>'+pvTitulo(g)+' <em>('+(g.tipo==='dir'?'direção primária':'progressão')+' · '+quando+')</em></p>';
  }).join('');
  const conf=P.conf.length
    ? P.conf.map(c=>'<p>'+cap1(c.k)+' <em>('+c.via+')</em> — '+c.txt+'</p>').join('')
    : '<p class="pv-fraco">sem confirmação anual — por isso o evento não sobe de nível.</p>';
  return '<div class="pv-cad">'
    +elo('promessa natal', prom
      ? '<p>'+prom.pr.t+' — '+PT_NAME[prom.pr.pl]+' rege '+(prom.pr.ruled||[]).map(ordinal).join(' e ')
        +' e ocupa a '+ordinal(prom.pr.occ)+'.</p>'
      : '<p class="pv-fraco">sem promessa natal claramente correspondente — leitura rebaixada.</p>')
    +seta+elo('ativação',ativ)
    +seta+elo('confirmação',conf)
    +seta+'<div class="pv-elo ev"><span>evento</span><div><p><b>'+ev.titulo+'</b> — '+pvJanelaTxt(ev)+'</p></div></div>'
    +'</div>';
}
function pvSubtec(ev){
  const P=ev.C.principal.env.papeis;
  const t=[];
  if(P.promissor.pl)t.push(PT_NAME[P.promissor.pl]);
  if(ev.campo)t.push('casa '+ev.campo);
  if(ev.temDir)t.push('direção primária');
  if(ev.temProg)t.push('progressão');
  return t.join(' · ');
}
/* ============================================================
   RÉGUA + FEED + ZOOM SEMÂNTICO

   A linha do tempo não cresce em comprimento quando se quer ver
   mais: ela troca de ESCALA. Cada escala responde a uma pergunta
   diferente e mostra outro nível de detalhe.

     vida   — só os marcos biográficos centrais
     10a    — grandes processos e marcos
     3a     — eventos e progressões relevantes
     1a     — meses, janelas e a precisão possível
   ============================================================ */
let PV_ESC=(function(){try{return localStorage.getItem('agx_pvesc')||'3a';}catch(e){return '3a';}})();
let PV_ANO=null;                       // ano focal da régua (null = ano corrente)
const PV_ESCALAS=[
  {id:'1a', lab:'1 ano',  anos:1,  tiers:['principal','desdobramento'], meses:true},
  {id:'3a', lab:'3 anos', anos:3,  tiers:['principal','desdobramento'], meses:false},
  {id:'10a',lab:'10 anos',anos:10, tiers:['principal'],                 meses:false},
  {id:'vida',lab:'Vida',  anos:999,tiers:['principal'],                 meses:false, soMarcos:true}
];
const pvEsc=()=>PV_ESCALAS.find(e=>e.id===PV_ESC)||PV_ESCALAS[1];

/* filtra os eventos conforme a escala — menos escala, mais seleção */
function pvNaEscala(vis,idade){
  const E=pvEsc();
  const foco=PV_ANO!=null?PV_ANO:new Date().getUTCFullYear();
  let out=vis.filter(x=>E.tiers.includes(x.tier));
  if(E.id!=='vida'){
    const meia=E.anos/2;
    out=out.filter(x=>{const y=x.dPico.getUTCFullYear();
      return y>=foco-Math.floor(meia)&&y<=foco+Math.ceil(meia);});
  }
  if(E.soMarcos){
    /* na vida inteira só cabem os de maior lastro: ordena por evidências
       e guarda no máximo um por biênio, para a linha não engrossar */
    const porBienio={};
    out.slice().sort((a,b)=>(b.nEvid||0)-(a.nEvid||0)).forEach(x=>{
      const bi=Math.floor(x.dPico.getUTCFullYear()/2);
      if(!porBienio[bi])porBienio[bi]=x;
    });
    out=Object.values(porBienio).sort((a,b)=>a.pico-b.pico);
  }
  return out;
}
/* a régua: anos navegáveis, com HOJE marcado */
function pvReguaHTML(vis,idade){
  const E=pvEsc(), hoje=new Date().getUTCFullYear();
  const foco=PV_ANO!=null?PV_ANO:hoje;
  const anos=vis.map(x=>x.dPico.getUTCFullYear());
  const min=Math.min(hoje,...anos), max=Math.max(hoje,...anos);
  let corpo;
  if(E.id==='vida'){
    corpo='<span class="pvru-all">'+min+' – '+max+' · vida inteira</span>';
  } else {
    const meia=Math.floor(E.anos/2), ini=Math.max(min,foco-meia), fim=Math.min(max,foco+Math.ceil(E.anos/2));
    const cels=[];
    for(let y=ini;y<=fim;y++){
      const n=vis.filter(x=>x.dPico.getUTCFullYear()===y).length;
      cels.push('<button class="pvru-y'+(y===foco?' on':'')+(y===hoje?' hoje':'')+'" data-pvano="'+y+'">'
        +'<b>'+y+'</b>'+(n?('<i>'+Math.min(n,5)+'</i>'):'<i class="z"></i>')+'</button>');
    }
    corpo=cels.join('');
  }
  return '<div class="pvru">'
    +'<button class="pvru-nav" data-pvstep="-1" aria-label="antes">‹</button>'
    +'<div class="pvru-t">'+corpo+'</div>'
    +'<button class="pvru-nav" data-pvstep="1" aria-label="depois">›</button>'
    +'</div>'
    +'<div class="pvru-b">'
      +'<div class="seg pv-seg">'+PV_ESCALAS.map(e=>'<button class="'+(e.id===PV_ESC?'on':'')
        +'" data-pvesc="'+e.id+'">'+e.lab+'</button>').join('')+'</div>'
      +'<button class="pvru-hoje" data-pvhoje>● Hoje</button>'
    +'</div>';
}
/* o feed: eventos em coluna, agrupados por mês/ano conforme a escala */
function pvFeedHTML(vis,idade,agora){
  const E=pvEsc(), sel=pvNaEscala(vis,idade);
  if(!sel.length)return '<p class="pv-fraco pv-vazio">Nenhum evento nesta escala. Amplie para 10 anos ou Vida.</p>';
  let h='<div class="pv-feed">', rot=null, hojePosto=false;
  sel.forEach(x=>{
    if(!hojePosto&&x.pico>=idade){
      h+='<div class="pv-hoje"><span>hoje</span></div>'; hojePosto=true; rot=null;
    }
    const y=x.dPico.getUTCFullYear();
    const r=E.meses?(pvMesCurto(x.dPico)+' '+y):(''+y);
    if(r!==rot){h+='<div class="pvf-r">'+r+'</div>';rot=r;}
    h+=pvEventoHTML(x,agora,x.pico<idade);
  });
  return h+'</div>';
}
function pvCordaHTML(vis,idade,agora){
  return pvReguaHTML(vis,idade)+pvFeedHTML(vis,idade,agora);
}
/* ============================================================
   NÍVEL SIMPLES — o que aconteceu, quando, e por quê em português

   Três linhas, no máximo. A primeira diz o acontecimento e a janela; a
   segunda diz o motivo sem uma só palavra de ofício; a terceira nomeia
   a pessoa e, quando o campo é ambíguo, as alternativas por ordem.

   O motivo NÃO é construído a partir da mecânica do contato — é daí
   que vinham "progredida" e "dirigido". Constrói-se do que o motor já
   decidiu: quem foi tocado, o que esse planeta administra, e que
   camadas do tempo concordam. Assim o vocabulário técnico não tem por
   onde entrar.
   ============================================================ */
/* a fase entra como tempo do processo, não como adjetivo solto */
const PV_FASE_SIMPLES={
  abertura:'é a entrada do assunto',
  'tensão':'é o momento de aperto dentro de um processo já em curso',
  reabertura:'o assunto reabre em termos novos',
  desenvolvimento:'o assunto avança um degrau',
  'maturação':'é o ponto mais forte do processo',
  'consolidação':'o que veio antes tende a firmar-se',
  'ativação única':'é a única passagem forte deste assunto no período'
};
function pvPessoaDoCampo(ev){
  if(typeof pessoaDaCasa!=='function')return null;
  const P=pessoaDaCasa(ev.campo);
  if(!P)return null;
  /* quem, pelos planetas que o contato toca — com o desempate à vista */
  const pls=ev.C.principal.env.pls||[];
  const casas=(ev.votacao&&ev.votacao.ordem||[]).map(o=>o.casa);
  const tocado=pls.map(pl=>typeof pessoaDoContato==='function'
    ? pessoaDoContato(pl,{pls,casas}) : null).filter(Boolean)
    .find(r=>r.principal&&r.principal.casa===ev.campo);
  return {casa:P, tocado};
}
/* põe em minúscula a inicial de um rótulo para o encaixar no meio de
   uma frase, preservando nomes próprios já maiúsculos no interior */
function pvMinuscula(t){
  if(!t)return '';
  return t.charAt(0).toLowerCase()+t.slice(1);
}
/* No nível simples o título é a frase inteira: assunto, "tende a", e o prazo na
   linha de baixo ("Filhos e criação tendem a pedir esforço / De dezembro de
   2019 a fevereiro de 2020"). "Muda de residência" anunciava como certo o que o
   mapa só inclina; o acontecimento por extenso continua no nível Técnico. */
const PV_ASSUNTO=['','O seu rumo','O dinheiro','Estudos, papéis ou irmãos','A casa e a família','Filhos e criação',
  'O trabalho e a rotina','O casamento ou uma sociedade','Dívidas e heranças','Viagens longas e estudos superiores','A carreira',
  'Amigos e apoios','O recolhimento e os bastidores'];
const pvAssunto=ev=>ev.simples||PV_ASSUNTO[ev.campo]||cap1(casaTag(ev.campo));
function pvPrazo(ev){
  if(ev.ingresso)return 'a partir de '+pvMesAno(ev.dPico)+', aos poucos';
  const a=ev.dIni,b=ev.dFim, y=d=>d.getUTCFullYear(), m=d=>MESL[d.getUTCMonth()];
  if(y(a)===y(b)&&a.getUTCMonth()===b.getUTCMonth())return 'em '+m(a)+' de '+y(a);
  return 'de '+m(a)+(y(a)===y(b)?'':' de '+y(a))+' a '+m(b)+' de '+y(b);
}
function pvTende(ev){
  const d=ev.desc.replace(/^Tendência provável: /,'').replace(/ — /g,': ');
  return /tende/.test(d)?d:'Tende a trazer '+pvMinuscula(d);
}
function pvLinhaAcontecimento(ev){
  /* um ingresso não tem "de X a Y": tem um começo, e a permanência não é a
     duração do acontecimento ("de junho de 2027 a julho de 2050") */
  return pvTende(ev)+(ev.ingresso?' É mudança de fundo, sem dia marcado.':'');
}
/* ============================================================
   O PORQUÊ, EM QUATRO MOLDES POR SITUAÇÃO

   A versão anterior tinha um molde só, e por isso a mesma frase — "…e é
   esse ponto que está em jogo agora, com um dos ciclos longos do ano a
   apontar para o mesmo lado" — saía em 30 dos 40 primeiros eventos. Uma
   leitura que repete o mesmo período não é lida: é saltada.

   Os moldes variam a SINTAXE, e não só as palavras: uns começam pela
   pessoa, outros pelo assunto, outros pelo tempo. A escolha é por hash
   determinístico do id do evento — a mesma leitura sai igual em cada
   recarga, que é o que separa variedade de aleatoriedade.
   ============================================================ */
function pvHash(txt){
  let h=2166136261;
  for(let i=0;i<(txt||'').length;i++){h^=txt.charCodeAt(i);h=Math.imul(h,16777619);}
  return Math.abs(h);
}
const pvEscolhe=(lista,semente)=>lista[pvHash(semente)%lista.length];

/* ---------- a confirmação pelos ciclos longos ----------
   Era sempre "um dos ciclos longos do ano". Passa a nomear QUAL ciclo,
   em português comum, e só quando existe. */
/* "regido por Lua" não é português. A Lua e o Sol pedem artigo; os
   outros cinco, não. */
const PV_POR={'Lua':'pela Lua','Sol':'pelo Sol'};
const pvPor=pl=>PV_POR[pl]||('por '+pl);
const pvArt=pl=>pl==='Lua'?'a Lua':pl==='Sol'?'o Sol':pl;
const PV_CICLO_NOME={
  'profecção':pl=>'o ano corre '+pvPor(pl)+', que também toca este assunto',
  'firdária':pl=>'o período longo regido '+pvPor(pl)+' aponta para o mesmo assunto',
  'fase':pl=>'a fase regida '+pvPor(pl)+' aponta para o mesmo assunto',
  'revolução':pl=>'o mapa do aniversário deste ano é regido '+pvPor(pl),
  'trânsito':pl=>(PV_POR[pl]?('a '+pl.toLowerCase()).replace('a sol','o Sol').replace('a lua','a Lua'):pl)+' passa agora pelo mesmo ponto'
};
/* O planeta vem do cálculo (c.pl). Antes era procurado dentro do texto da
   confirmação, e a busca achava "Sol" em "Revolução Solar": a frase dizia
   que o ano era regido pelo Sol fosse qual fosse o regente. */
function pvClausulaCiclo(ev){
  const c=(ev.C.principal.conf||[]).find(c=>c.via==='planeta'&&c.pl); if(!c)return '';
  const fase=String(c.pl).startsWith('sub:'), k=fase?c.pl.slice(4):c.pl, f=PV_CICLO_NOME[fase?'fase':c.k];
  return f&&PT_NAME[k]?f(PT_NAME[k]):'';
}

function pvLinhaPorque(ev){
  const P=ev.C.principal.env.papeis;
  const alvo=P.significador.pl;
  const nomeAlvo=alvo?PT_NAME[alvo]:null;
  const rege=(P.significador.rege||[]);
  const assunto=ev.campo?casaTag(ev.campo):null;
  const quando=pvMesAno(ev.dPico);
  const semente=ev.id+'|'+(alvo||'')+'|'+ev.campo;
  const pessoa=(()=>{
    try{ const Q=pvPessoaDoCampo(ev);
      return (Q&&Q.casa)?pvPessoaFrase(Q.casa.figura):null; }catch(e){ return null; }
  })();

  let frase;
  if(pvEhIngresso(ev.C.principal)){
    frase=pvEscolhe([
      'É uma passagem de fase: o mapa muda de casa e o assunto entra devagar, sem data marcada',
      'Nada acontece num dia aqui — o que muda é o pano de fundo, e muda por anos',
      assunto?('A partir daqui '+assunto+' passa a ser o terreno onde as coisas correm')
             :'A partir daqui o terreno muda',
      'É o tipo de mudança que só se reconhece olhando para trás'
    ],semente);
  }else if(nomeAlvo&&rege.length){
    /* "responde POR x e POR y" repete a preposição; "administra x e y"
       não a leva. Duas junções, para o molde não produzir
       "administra estudos e POR bastidores". */
    const casasE=rege.map(h=>casaTag(h)).join(' e ');
    frase=pvEscolhe([
      cap1(pvArt(nomeAlvo))+' rege '+casasE+' no seu mapa, e recebe o contato agora',
      (assunto&&rege.includes(ev.campo))
        ? (cap1(assunto)+': quem rege esse assunto no seu mapa é '+pvArt(nomeAlvo)+', e é ali que o contato cai')
        : ('O contato cai sobre '+pvArt(nomeAlvo)+', que rege '+casasE),
      cap1(quando)+' é quando '+pvArt(nomeAlvo)+', que rege '+casasE+', recebe o contato',
      pessoa?(cap1(pessoa)+' entra nisso porque o contato cai sobre '+pvArt(nomeAlvo)+', que rege '+casasE)
            :('O contato cai sobre '+pvArt(nomeAlvo)+', que rege '+casasE)
    ],semente);
  }else if(assunto){
    frase=pvEscolhe([
      'O período mexe com '+assunto,
      cap1(assunto)+' é o terreno deste período',
      cap1(quando)+' concentra-se em '+assunto,
      'O que está em jogo aqui é '+assunto
    ],semente);
  }else{
    frase=pvEscolhe([
      'O período concentra-se num só assunto',
      'Há um único fio a puxar aqui',
      cap1(quando)+' traz um assunto isolado',
      'O mapa aponta para um ponto só'
    ],semente);
  }
  const ciclo=pvClausulaCiclo(ev);
  return frase+(ciclo?('; '+ciclo):'')+'.';
}
/* "um filho", "o pai", "um irmão" — a forma com que a pessoa entra
   numa frase. O plural das figuras ("os filhos", "os irmãos") serve
   para a tábua, não para dizer quem aparece num período. */
const PV_PESSOA_UM={pai:'o pai', mae:'a mãe', irmaos:'um irmão',
  filhos:'um filho', conjuge:'o parceiro'};
function pvPessoaFrase(f){ return PV_PESSOA_UM[f]||(f?PESSOA_ROTULO[f]:''); }

function pvLinhaQuemEAlternativa(ev){
  const bits=[];
  const Q=pvPessoaDoCampo(ev);
  if(Q&&Q.tocado){
    const p=Q.tocado;
    bits.push(p.empatado&&p.segunda
      ? ('pode envolver '+pvPessoaFrase(p.principal.figura)
         +', ou '+pvPessoaFrase(p.segunda.figura))
      : ('tende a envolver '+pvPessoaFrase(p.principal.figura)));
  }else if(Q&&Q.casa){
    bits.push('pode envolver '+pvPessoaFrase(Q.casa.figura));
  }
  if(ev.ambiguo&&ev.campoAlt){
    bits.push('mais provável: '+casaTag(ev.campo)
      +'; também possível: '+casaTag(ev.campoAlt));
  }
  /* cada pedaço é uma frase: entra com maiúscula e acaba com ponto */
  return bits.length?bits.map(x=>cap1(x)+'.').join(' '):'';
}
/* as três linhas, já prontas */
function pvSimples(ev){
  /* um SINAL é uma ativação sem convergência para previsão literal.
     Herdar o molde de três linhas dos eventos principais dava-lhe um
     peso que ele não tem — e repetia o assunto duas vezes. Uma linha,
     sem pessoa e sem alternativa. */
  if(ev.tier==='sinal')
    /* um sinal que é INGRESSO continua a ser um limiar: "por volta de"
       sugere um momento, e um ingresso não tem momento. As duas regras
       convivem — uma linha só, com a data dita como começo. */
    return {acontecimento:'Sinal de '+pvMinuscula(casaTag(ev.campo))
              +(ev.ingresso?', a partir de ':', por volta de ')
              +pvMesAno(ev.dPico)+'.',
            porque:'', quem:'', sinal:true};
  return {
    acontecimento:pvLinhaAcontecimento(ev),
    porque:pvLinhaPorque(ev),
    quem:pvLinhaQuemEAlternativa(ev)
  };
}
/* à vista fica o título, que já é a frase; o exemplo, o motivo e quem pode estar
   envolvido abrem no toque. A 6ª fala do corpo, e isso é estudo privado */
function pvMotivoHTML(ev){
  const S=pvSimples(ev);
  return (ev.campo===6?'':'<p class="pvb-d">'+pvTende(ev)+'</p>')+(S.porque?'<p class="pvb-d">'+S.porque+'</p>':'')+(S.quem?'<p class="pvb-d">'+S.quem+'</p>':'')
    +(ev.fase&&PV_FASE_SIMPLES[ev.fase]?'<p class="pvb-d">'+cap1(PV_FASE_SIMPLES[ev.fase])+'.</p>':'');
}

/* a votação de campo, aberta, no nível técnico: de onde veio cada
   ponto, e por que a segunda casa ficou (ou não) como alternativa */
function pvVotacaoHTML(ev){
  const V=ev.votacao; if(!V||!V.ordem||!V.ordem.length)return '';
  const barra=V.ordem.slice(0,5).map(o=>{
    const pc=Math.round(100*o.peso/V.ordem[0].peso);
    return '<div class="pvv-l'+(o.casa===V.campo?' on':'')
      +(o.casa===V.alternativa?' alt':'')+'">'
      +'<span>'+ordinal(o.casa)+'</span>'
      +'<i><b style="width:'+pc+'%"></b></i>'
      +'<u>'+o.peso.toFixed(2)+'</u></div>';
  }).join('');
  const linhas=V.linhas.slice(0,10).map(l=>'<li>'+ordinal(l.casa)+' +'+l.peso
    +' — '+l.porque+(l.origem?(' <em>('+l.origem+')</em>'):'')+'</li>').join('');
  return '<div class="pvv"><span class="pvv-k">votação do campo</span>'
    +'<div class="pvv-b">'+barra+'</div>'
    +'<p class="pvv-n">'+(()=>{
      const pc=Math.round(V.razao*100), lim=Math.round(V.limiar*100);
      if(!V.ambiguo)
        return 'A segunda casa fica em '+pc+'% da primeira'
          +(pc>=lim?', mas não tem voto de regência nem de eixo — só ocupação e '
            +'promissor, que é eco e não assunto'
                   :', abaixo do limiar de '+lim+'%')
          +': campo único.';
      /* a nota tem de descrever o caso REAL, e não sempre o mesmo */
      if(pc<lim)
        return 'A casa vencedora é a que o alvo OCUPA, e o mesmo alvo REGE a '
          +ordinal(V.alternativa)+': a casa regida entra como alternativa mesmo abaixo '
          +'do limiar de '+lim+'%. Ocupação e regência são coisas distintas, e a '
          +'regência de um significador não desaparece diante da sua própria posição.';
      return 'A segunda casa alcança '+pc+'% da primeira — acima do limiar de '+lim
        +'% — e tem voto de regência ou de eixo. Por isso o evento é declarado AMBÍGUO '
        +'e as duas são nomeadas, nesta ordem.'
        +(V.vencedoraPorRegencia?' A casa vencedora veio de regência.':'');
    })()
    +' '+V.factos+' fatos distintos, de '+V.linhasBrutas+' testemunhos: '
    +'o mesmo fato conta uma vez.</p>'
    +'<ul class="pvv-u">'+linhas+'</ul>'
    +pvPessoaTecnicaHTML(ev)+'</div>';
}
/* quem é a figura da casa vencedora, com as pretensões à vista — e, se
   os pesos estiverem invertidos, a inversão declarada em vez de
   escondida atrás da ordenação */
function pvPessoaTecnicaHTML(ev){
  if(typeof pessoaDaCasa!=='function')return '';
  const P=pessoaDaCasa(ev.campo); if(!P)return '';
  const cands=(P.candidatos||[]).slice(0,4).map(c=>
    '<li>'+c.nome+' — '+c.origens.join(' / ')+' <em>('+c.peso
    +(c.primario?', pretensão forte':'')+')</em></li>').join('');
  return '<div class="pvv-pes"><span class="pvv-k">quem, na '+ordinal(P.casa)+'</span>'
    +'<ul class="pvv-u">'+cands+'</ul>'
    +(P.inversao?('<p class="pvv-n">'+P.inversao.nota+'</p>'):'')
    +'</div>';
}

function pvEventoHTML(ev,agora,passado){
  const aberto=PV_OPEN===ev.id;
  const tec=(typeof modoTecnico==='function')?modoTecnico():true;
  const P=ev.C.principal;
  const st=pvEstado({data:ev.dPico},agora);
  /* um ingresso é limiar de fase, não acontecimento: pelo §1 só chega a
     principal quando não há aspecto nenhum no aglomerado, e nesse caso
     o que se está a ler é uma mudança de fundo */
  const tierLb=ev.ingresso?'tendência de fundo'
    :{principal:'evento principal',desdobramento:'desdobramento provável',sinal:'sinal'}[ev.tier];
  const vk=pvValKey(ev), val=pvValVer(ev);
  const valBadge = passado&&val!==undefined
    ? '<i class="pv-vm v'+(val===1?'1':val===0?'0':'5')+'">'+(val===1?'✓':val===0?'×':'~')+'</i>' : '';
  let h='<article class="pvb '+ev.tier+' '+st+(passado?' past':' fut')+'" id="'+ev.id+'">'
    +(tec?'<span class="pvb-m">'+pvMesCurto(ev.dPico)+'</span>':'')
    +'<span class="pvb-dot'+(ev.faixa?' fx':'')+'"></span>'
    +'<div class="pvb-c">'
    +'<div class="pvb-t"><b>'+(tec?ev.titulo:pvAssunto(ev))+'</b>'+valBadge
      +(tec?('<em>'+tierLb+'</em>'):'')
      +(tec&&ev.fase?('<u class="pvb-f">'+ev.fase+'</u>'):'')+'</div>'
    +'<div class="pvb-w">'+(!tec?cap1(pvPrazo(ev)):ev.ingresso
        ? ('a partir de '+pvMesAno(ev.dPico))
        : ev.faixa ? (pvMesAno(ev.dIni)+' → '+pvMesAno(ev.dFim))
        : pvJanelaTxt(ev))+'</div>'
    +(tec&&ev.permanencia
        ? ('<div class="pvb-perm">fica na '+ordinal(ev.permanencia.casa)
           +' até '+pvMesAno(ev.permanencia.fim)+'</div>'):'')
    +(tec?('<div class="pvb-sub">'+pvSubtec(ev)+'</div>'):'')
    +(tec||!ev.ingresso?'':'<div class="pvb-simp"><p class="pvs-l1">É mudança de fundo, sem dia marcado.</p></div>')
    +'<button class="pv-exp" data-pvev="'+ev.id+'">'
      +(tec?(ev.nEvid+' evidência'+(ev.nEvid>1?'s':'')+' astrológica'+(ev.nEvid>1?'s':''))
           :'Ver o motivo')
      +(aberto?' ↑':' ↓')+'</button>';
  if(aberto){
    h+='<div class="pvb-x">'
      +(tec?'<p class="pvb-d">'+ev.desc+'</p>':pvMotivoHTML(ev))
      +(tec&&ev.fase?('<p class="pvb-d fase"><b>Fase da promessa — '+ev.fase+'.</b> '
        +(PV_FASE_TXT[ev.fase]||'')+'</p>'):'')
      +pvBarraJanela(ev)
      +(tec?pvCadeiaHTML(ev):'')
      +(tec?pvVotacaoHTML(ev):'');
    if(passado){
      const opt=(v,lb,cls)=>'<button class="pv-vb'+(val===v?' on':'')+' '+cls
        +'" data-pvval="'+vk+':'+v+'">'+lb+'</button>';
      h+='<div class="pv-val"><span>aconteceu?</span>'
        +opt(1,'✓ sim','v1')+opt(0.5,'~ em parte','v5')+opt(0,'× não','v0')
        +'</div>';
    }
    h+='<div class="pvc-b">'
      +(tec?('<button class="pv-lnk" data-pvcalc="'+ev.id+'">Ver cálculo técnico</button>'):'')
      +(P.promessa?('<button class="pv-lnk" data-pvprom="'+P.promessa.pr.id+'">Ver promessa e trajetória</button>'):'')
      +'</div>'
      +(PV_CALC===ev.id?pvCalcHTML(P):'')
      +'</div>';
  }
  h+='</div></article>';
  return h;
}
/* trajetória de uma promessa: sua história inteira, do nascimento ao horizonte */
function pvTrajetoriaHTML(prId){
  let evs=[]; try{evs=pvEventos().filter(e=>e.promId===prId&&e.tier!=='sinal');}catch(e){}
  if(!evs.length)return '';
  const a0=evs[0].pico, a1=evs[evs.length-1].pico, span=Math.max(1,a1-a0);
  const pos=a=>evs.length===1?50:Math.max(3,Math.min(97,(a-a0)/span*94+3));
  const linha=evs.map(e=>'<span class="pv-tj-p" style="left:'+pos(e.pico).toFixed(1)+'%">'
      +'<i></i><b>'+e.dPico.getUTCFullYear()+'</b><em>'+(e.fase||'')+'</em></span>').join('');
  const lista=evs.map(e=>'<div class="pv-tj"><b>'+e.dPico.getUTCFullYear()+'</b>'
      +'<em>'+(e.fase||'—')+'</em><span>'+e.titulo+'</span>'
      +(pvValVer(e)!==undefined
        ?('<u class="pv-vm v'+(pvValVer(e)===1?'1':pvValVer(e)===0?'0':'5')+'">'
          +(pvValVer(e)===1?'✓':pvValVer(e)===0?'×':'~')+'</u>'):'')
      +'</div>').join('');
  return '<div class="pv-ps"><span>trajetória da promessa</span>'
    +'<div class="pv-tl">'+linha+'</div>'+lista+'</div>';
}
/* Uma data FUTURA só vai para o nível simples com três testemunhos: duas
   técnicas de natureza diferente no mesmo período; um dos regentes do ano no
   contato; e a casa do assunto votada no juízo daquele ano. O que tem menos
   fica no Técnico. O passado aparece inteiro: é por ele que se testa o modelo. */
const PV_FIRME={};
function pvFirme(ev){
  const ck=pvFingerprint()+'§'+ev.id+'§'+ev.pico.toFixed(3); if(PV_FIRME[ck]!==undefined)return PV_FIRME[ck];
  const P=ev.C.principal, g=ev.C.grupo&&ev.C.grupo.length?ev.C.grupo:[P], tipos=new Set(g.map(x=>x.tipo)).size;
  if(tipos<2||typeof juizoDoAno!=='function')return (PV_FIRME[ck]=false);
  const K=x=>{ if(x==null)return null; const s=typeof x==='string'?x:(x.k||x.key||x.id||x.nm||''); return JZ_PL.find(p=>p===s||PT_NAME[p]===s)||null; };
  const J=juizoDoAno(new Date(BIRTH+ev.pico*365.2425*DAY)); if(!J)return (PV_FIRME[ck]=false);
  const pl=new Set(g.flatMap(x=>[x.mover,x.alvo,x.sig,x.prom].map(K)).filter(Boolean)), ano=[J.A,J.F,J.S.sk,J.R&&J.R.ascRuler].filter(Boolean);
  return (PV_FIRME[ck]=ano.some(k=>pl.has(k))&&!!J.votos[ev.campo]&&J.votos[ev.campo].n>=1);
}
function renderPreditivas(){
  const el=$('pv-body'); if(!el)return;
  if(typeof NATAL==='undefined'||!NATAL){el.innerHTML='';return;}
  /* a vida inteira custa alguns segundos: só se calcula quando a dobra está aberta */
  const w=$('pv-wrap'); if(w&&!w.open){el.innerHTML='';return;}
  let ev; try{ev=pvEventos();}catch(e){console.error('preditivas',e);
    el.innerHTML='<p class="note">não foi possível calcular as técnicas preditivas.</p>';return;}
  const agora=CURSOR, idade=ageAt(agora);
  // recorte: no passado distante (>4 anos) só os eventos principais;
  // na vizinhança do presente, principais + desdobramentos
  const tec=(typeof modoTecnico==='function')?modoTecnico():true, corte=ageAt(new Date());
  const todas=ev.filter(x=>x.tier!=='sinal')
    .filter(x=>x.pico>=idade-4?true:x.tier==='principal');
  const vis=tec?todas:todas.filter(x=>x.pico<corte||pvFirme(x)), fora=todas.length-vis.length;
  const sinais=ev.filter(x=>x.tier==='sinal'&&Math.abs(x.pico-idade)<=3.5);
  const F=pvFrame();
  const met=PV_MET[PV_METODO].curto+' · '+PV_KEYS[PV_KEY].lab
    +' · '+({ambas:'diretas e conversas',direta:'só diretas',conversa:'só conversas'}[PV_SENT])
    +' · progressões 1 dia = 1 ano · ±'+PV_MARG+' meses · lat '+(Math.round(F.phi*100)/100)+'°';
  let h=(F.inferida?'<p class="pv-warn">Latitude do nascimento ausente: inferida do Asc/MC, com menor confiabilidade. Informe o local na aba Dados.</p>':'')
    +(tec?('<p class="pv-met">'+met+'</p>'):'')
    +'<p class="pv-int">'+(tec
      ? 'Reconstrução do nascimento ao horizonte, apenas pelas técnicas — nada vem de eventos cadastrados. Nos acontecimentos passados dá para marcar se aconteceram, para testar o modelo.'
      : 'Daqui para a frente, só entra a data em que duas técnicas concordam, um regente do ano está no contato e o juízo daquele ano fala do mesmo assunto.'
        +(fora?' Outras '+fora+', com menos apoio, ficam no Técnico.':''))
    +'</p>';
  const prox=vis.filter(x=>x.pico>=idade-0.08&&x.pico<=idade+1.55);
  /* no nível simples a lista de baixo já é curta: um atalho repetiria as mesmas linhas */
  if(!tec){ const px=vis.filter(x=>x.pico>=corte).sort((a,b)=>a.pico-b.pico)[0];
    h+='<p class="pv-prox">'+(prox.length?'Nos próximos 18 meses, '+(prox.length===1?'uma data tem':prox.length+' datas têm')+' esse apoio.'
      :'Nos próximos 18 meses, nenhuma data tem esse apoio.'+(px?' A próxima: '+pvMinuscula(pvAssunto(px))+', '+pvPrazo(px)+'.':''))+'</p>'; }
  else h+='<div class="pv-sin"><div class="pv-sin-k">Próximos 18 meses</div>'
    +(prox.length?prox.map(x=>'<a class="pv-sin-i" href="#" data-pvgo="'+x.id+'">'
        +'<b>'+(tec?pvMesCurto(x.dPico)+' '+x.dPico.getUTCFullYear():cap1(pvPrazo(x)))+'</b><span>'+(tec?x.titulo:pvAssunto(x))+'</span>'
        +'<u class="'+x.tier+'"></u></a>').join('')
      :'<p class="pv-fraco">nenhum evento com convergência suficiente nos próximos 18 meses.</p>')
    +'</div>';
  if(vis.length)h+=pvCordaHTML(vis,idade,agora);
  if(sinais.length&&tec){
    h+='<details class="pvb-sn"'+(PV_SINAIS?' open':'')+' id="pv-sinais"><summary>'+sinais.length
      +' sina'+(sinais.length>1?'is':'l')+' secundário'+(sinais.length>1?'s':'')
      +''+(tec?' — ativações sem convergência para previsão literal':', de uma técnica só')+'</summary>'
      +sinais.map(x=>'<div class="pvb-si"><b>'+pvMesCurto(x.dPico)+' '+x.dPico.getUTCFullYear()+'</b>'
        +'<span>'+(tec?pvTitulo(x.C.principal):cap1(casaTag(x.campo)))+'</span>'
        +'<em>'+(tec?cap1(casaTag(x.campo)):'sinal fraco')+'</em></div>').join('')
      +'</details>';
  }
  el.innerHTML=h;
}
let PV_SINAIS=false;
function bindPreditivas(){
  const w=$('p-tempo'); if(!w)return;
  const dob=$('pv-wrap');
  if(dob)dob.addEventListener('toggle',()=>{ if(!dob.open||$('pv-body').innerHTML)return;
    $('pv-body').innerHTML='<p class="hj-nota" role="status">Calculando a vida inteira…</p>'; setTimeout(renderPreditivas,30); });
  w.addEventListener('click',e=>{
    const g=e.target.closest&&e.target.closest('[data-pvgo]');
    if(g){e.preventDefault();
      const alvo=document.getElementById(g.dataset.pvgo);
      if(alvo){PV_OPEN=g.dataset.pvgo;renderPreditivas();
        const a2=document.getElementById(g.dataset.pvgo);
        if(a2)a2.scrollIntoView({behavior:'smooth',block:'center'});}
      return;}
    /* régua: escala, ano focal e volta para hoje */
    const es=e.target.closest&&e.target.closest('[data-pvesc]');
    if(es){PV_ESC=es.dataset.pvesc;try{localStorage.setItem('agx_pvesc',PV_ESC);}catch(x){}
      PV_ANO=null;renderPreditivas();return;}
    const an=e.target.closest&&e.target.closest('[data-pvano]');
    if(an){PV_ANO=+an.dataset.pvano;renderPreditivas();return;}
    const st2=e.target.closest&&e.target.closest('[data-pvstep]');
    if(st2){const E=pvEsc(), base=PV_ANO!=null?PV_ANO:new Date().getUTCFullYear();
      PV_ANO=base+(+st2.dataset.pvstep)*Math.max(1,Math.round(E.anos/2));
      renderPreditivas();return;}
    if(e.target.closest&&e.target.closest('[data-pvhoje]')){PV_ANO=null;renderPreditivas();return;}
    const x=e.target.closest&&e.target.closest('[data-pvev]');
    if(x){PV_OPEN=(PV_OPEN===x.dataset.pvev)?null:x.dataset.pvev;PV_CALC=null;renderPreditivas();return;}
    const c=e.target.closest&&e.target.closest('[data-pvcalc]');
    if(c){PV_CALC=(PV_CALC===c.dataset.pvcalc)?null:c.dataset.pvcalc;renderPreditivas();return;}
    const sn=e.target.closest&&e.target.closest('#pv-sinais summary');
    if(sn){PV_SINAIS=!PV_SINAIS;}
    const vb=e.target.closest&&e.target.closest('[data-pvval]');
    if(vb){const [k,v]=vb.dataset.pvval.split(':');
      /* a marca antiga, um décimo de ano ao lado, passa para a chave de agora */
      const [a,b,c]=k.split('|'), viz=[-1,1].map(d=>a+'|'+b+'|'+(+c+d)), tinha=PV_VAL[k]!==undefined?PV_VAL[k]:viz.map(q=>PV_VAL[q]).find(x=>x!==undefined);
      viz.forEach(q=>delete PV_VAL[q]);
      if(tinha===+v)delete PV_VAL[k]; else PV_VAL[k]=+v;
      pvValSave(); renderPreditivas(); return;}
    const p=e.target.closest&&e.target.closest('[data-pvprom]');
    if(p){
      const pr=(typeof PROMESSAS!=='undefined'?PROMESSAS:[]).find(q=>q.id===p.dataset.pvprom);
      if(pr&&typeof tlDrawer==='function')tlDrawer('Promessa natal',
        '<div class="pv-prom"><h4>'+pr.t+'</h4><p>'+pr.fat+'</p>'
        +pvTrajetoriaHTML(pr.id)
        +'<div class="pv-ps"><span>testemunhos</span><p>'+pr.testemunhos.join('<br>')+'</p></div>'
        +'<div class="pv-ps"><span>condição</span><p>'+pr.cond+' · '+pr.cond_manif+'</p></div>'
        +'<div class="pv-ps"><span>facilitadores</span><p>'+pr.facilit+'</p></div>'
        +'<div class="pv-ps"><span>atenção</span><p>'+pr.atencao+'</p></div></div>');
    }
  });
  [['pv-metodo',v=>PV_METODO=v],['pv-key',v=>PV_KEY=v],['pv-sent',v=>PV_SENT=v],
   ['pv-marg',v=>PV_MARG=+v]].forEach(([id,set])=>{
    const s=$(id); if(!s)return;
    s.addEventListener('change',function(){set(this.value);PV_OPEN=null;PV_CALC=null;renderPreditivas();});});
}
