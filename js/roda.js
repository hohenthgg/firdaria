/* ============================================================
   RODA.JS — a roda do mapa, uma só para o app inteiro.

   Desenho: ângulos fortes, cúspides leves, glifos grandes com o grau
   ao lado, e nenhum glifo encostado numa linha (glifo sobre cúspide
   faz parecer que o planeta está nela).

   A roda não calcula nada: recebe longitudes, cúspides e a seleção.
   Quando há um planeta selecionado, acende as casas que ele rege e a
   casa onde mora — é a cadeia "rege → está em" vista no próprio mapa.
   ============================================================ */
const RODA_GL={sun:'☉',moon:'☽',mercury:'☿',venus:'♀',mars:'♂',jupiter:'♃',saturn:'♄'};
const RODA_SG='♈♉♊♋♌♍♎♏♐♑♒♓'.split('');
const VS15='\uFE0E';

/* grau e minuto dentro do signo: 29,9999° não vira 29°60′ nem muda de signo */
function rodaGrau(L){
  const t=minutosNoSigno(L);
  return Math.floor(t/60)+'°'+String(t%60).padStart(2,'0')+'′';
}

/* Posição de DESENHO de cada glifo. O tique na borda fica no grau
   verdadeiro; o glifo pode se afastar, mas nunca muda de lado em relação
   a uma cúspide nem encosta nela: glifo sobre a linha faz ler o planeta
   como se estivesse na cúspide. Por isso a acomodação é feita dentro de
   cada casa, com margem dos dois lados, maior junto dos quatro ângulos.
   Casa cheia: primeiro aperta o passo, depois a margem e, só no fim,
   divide os glifos em dois níveis. */
function rodaAcomodar(itens,cusps){
  const rel=(a,b)=>((b-a)%360+360)%360, sai=[];
  for(let h=0;h<12;h++){
    const c0=cusps[h], arco=rel(c0,cusps[(h+1)%12])||360;
    const g=itens.filter(p=>rel(c0,p.lon)<arco).map(p=>({...p,x:rel(c0,p.lon)})).sort((x,y)=>x.x-y.x);
    if(!g.length)continue;
    const n=g.length; let a=h%3===0?8.4:6, b=(h+1)%3===0?8.4:6, passo=12, nivel=1, tam=30;
    const falta=()=>(n-1)*passo+a+b-arco;
    if(falta()>0&&n>1)passo=Math.max(8.7,(arco-a-b)/(n-1));
    if(falta()>0){const f=Math.max(.75,(arco-(n-1)*passo)/(a+b)); a*=f; b*=f;}
    if(falta()>0&&n>1){tam=25; passo=Math.max(7.4,(arco-a-b)/(n-1));}
    if(falta()>0&&n>1){nivel=2; passo=Math.max(3.4,(arco-a-b)/(n-1));}
    if(falta()>0){const f=Math.max(0,arco-(n-1)*passo)/(a+b); a*=f; b*=f;}
    const lo=a, hi=arco-b;
    g.forEach(p=>p.y=Math.min(hi,Math.max(lo,p.x)));
    for(let v=0;v<400;v++){ let mexeu=false;
      for(let i=0;i<n-1;i++){ const d=g[i+1].y-g[i].y;
        if(d<passo-0.01){const f=(passo-d)/2+0.005; g[i].y-=f; g[i+1].y+=f; mexeu=true;} }
      g.forEach(p=>{const y=Math.min(hi,Math.max(lo,p.y)); if(Math.abs(y-p.y)>0.001){p.y=y;}});
      if(!mexeu)break; }
    g.forEach((p,i)=>sai.push({...p,q:(c0+p.y)%360,nivel:nivel===2?i%2:0,cheia:nivel===2,tam}));
  }
  return sai;
}

/* o: {asc, mc, cusps[12], pts:{k:{lon,retro}}, sel, regidas:[casas], mora:casa, fecha:casa, titulo, centro}
   fecha: a fatia onde o planeta está desenhado quando, pela regra dos 5°,
   ele já conta na seguinte. Uma seta leva de uma à outra */
function rodaSVG(o){
  const S=520,c=S/2,R1=250,R2=212,R3=82,o1=[];
  const pt=(L,r)=>{const a=(180+(L-o.asc))*Math.PI/180;return [c+r*Math.cos(a),c-r*Math.sin(a)];};
  const f=n=>n.toFixed(1);
  const linha=(L,a,b,cl)=>{const p=pt(L,a),q=pt(L,b);
    o1.push('<line class="'+cl+'" x1="'+f(p[0])+'" y1="'+f(p[1])+'" x2="'+f(q[0])+'" y2="'+f(q[1])+'"/>');};
  const texto=(L,r,t,s,cl,dy)=>{const p=pt(L,r);
    o1.push('<text class="'+cl+'" x="'+f(p[0])+'" y="'+f(p[1]+s*.35+(dy||0))+'" font-size="'+s+'">'+t+'</text>');};
  /* setor de uma casa, entre a borda interna e a faixa do zodíaco */
  const setor=(h,cl)=>{const L0=o.cusps[h-1],L1=o.cusps[h%12],arco=((L1-L0)%360+360)%360;
    const g=arco>180?1:0,A=pt(L0,R2),B=pt(L1,R2),C=pt(L1,R3),D=pt(L0,R3);
    o1.push('<path class="'+cl+'" data-casa="'+h+'" d="M'+f(A[0])+' '+f(A[1])+' A'+R2+' '+R2+' 0 '+g+' 0 '+f(B[0])+' '+f(B[1])
      +' L'+f(C[0])+' '+f(C[1])+' A'+R3+' '+R3+' 0 '+g+' 1 '+f(D[0])+' '+f(D[1])+' Z"/>');};
  for(let h=1;h<=12;h++){
    const reg=(o.regidas||[]).indexOf(h)>=0, mora=o.mora===h;
    setor(h,'rd-setor'+(reg?' rege':'')+(mora?' mora':'')+(o.fecha===h?' fecha':''));
  }
  [[R1,'rd-c1'],[R2,'rd-c2'],[R3,'rd-c2']].forEach(x=>
    o1.push('<circle class="'+x[1]+'" cx="'+c+'" cy="'+c+'" r="'+x[0]+'"/>'));
  for(let i=0;i<12;i++){
    linha(i*30,R2,R1,'rd-sg');
    texto(i*30+15,(R1+R2)/2,RODA_SG[i]+VS15,23,'rd-signo');
    for(let k=1;k<6;k++)linha(i*30+k*5,R2,R2-(k%2?5:7),'rd-tq');
  }
  o.cusps.forEach((L,i)=>{
    linha(L,R3,R2,i%3===0?'rd-ang':'rd-cusp');
    const n=o.cusps[(i+1)%12],m=(L+(((n-L)%360+360)%360)/2)%360;
    const reg=(o.regidas||[]).indexOf(i+1)>=0||o.mora===i+1;
    texto(m,R3+15,String(i+1),13,'rd-casa'+(reg?' on':''));
  });
  [['ASC',o.asc],['DSC',o.asc+180],['MC',o.mc],['FC',o.mc+180]].forEach(x=>texto(x[1],R3-19,x[0],12.5,'rd-anome'));
  const itens=Object.keys(RODA_GL).filter(k=>o.pts[k]).map(k=>({k,lon:((o.pts[k].lon%360)+360)%360,retro:o.pts[k].retro}));
  /* caixas já ocupadas: números das casas e glifos; o grau procura vaga */
  const cx=[], bate=r=>cx.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]);
  o.cusps.forEach((L,i)=>{const n=o.cusps[(i+1)%12],q=pt((L+(((n-L)%360+360)%360)/2)%360,R3+15);cx.push([q[0]-8,q[1]-7,q[0]+8,q[1]+7]);});
  /* a caixa do grau toca alguma cúspide? (recorte do segmento na caixa) */
  const seg=o.cusps.map(L=>[pt(L,R3),pt(L,R2)]);
  const cruza=r=>seg.some(([A,B])=>{let t0=0,t1=1;const dx=B[0]-A[0],dy=B[1]-A[1];
    for(const [p,q] of [[-dx,A[0]-r[0]],[dx,r[2]-A[0]],[-dy,A[1]-r[1]],[dy,r[3]-A[1]]]){
      if(Math.abs(p)<1e-9){if(q<0)return false;continue;}
      const u=q/p; if(p<0){if(u>t1)return false;if(u>t0)t0=u;}else{if(u<t0)return false;if(u<t1)t1=u;}}
    return true;});
  const pos=rodaAcomodar(itens,o.cusps).map(p=>{const r=R2-31-p.nivel*31,g=pt(p.q,r);
    const w=p.tam*.4; cx.push([g[0]-w,g[1]-w-1,g[0]+w,g[1]+w+1]);return {...p,r,g};});
  /* o grau pertence ao glifo mais próximo: só vale a vaga em que o dono
     está claramente mais perto do que qualquer outro planeta */
  const dono=(p,q)=>{const d=g=>Math.hypot(g[0]-q[0],(g[1]-q[1])*1.35), meu=d(p.g);
    return pos.every(z=>z===p||d(z.g)>meu+9);};
  pos.sort((x,y)=>(o.sel===y.k)-(o.sel===x.k)).forEach(p=>{
    const on=o.sel===p.k, t=rodaGrau(p.lon)+(p.retro?' ℞':'');
    linha(p.lon,R2,R2-13,'rd-pos'+(on?' on':''));
    /* o grau procura a primeira vaga perto do glifo, para dentro, sem cobrir
       glifo, número de casa nem linha de cúspide. Três formatos, do mais legível
       ao mais estreito: numa linha; grau sobre minuto; só o grau. Sem vaga
       (cinco planetas numa casa, por exemplo), quem informa é o texto ao lado */
    const cl='rd-grau'+(on?' on':''), livre=L=>L.every(c=>!bate(c)&&!cruza(c));
    const caixa=(q,n)=>[q[0]-n*3.4-1,q[1]-7,q[0]+n*3.4+1,q[1]+7];
    const numaLinha=()=>{ for(let r=p.r-(p.cheia?16:8);r>R3+16;r-=4)for(const d of [0,2,-2,4,-4,6,-6,8,-8,10,-10,12,-12]){
        const q=pt(p.q+d,r),c1=caixa(q,t.length);
        if(!livre([c1])||!dono(p,q))continue; cx.push(c1); texto(p.q+d,r,t,12.5,cl); return true;} return false; };
    const empilhado=so=>{ const [a,b]=[t.slice(0,t.indexOf('°')+1),t.slice(t.indexOf('°')+1).replace(' ','')];
      for(const d of [0,1,-1,2,-2,3,-3]){ const x=Math.abs(Math.cos((180+(p.q+d-o.asc))*Math.PI/180));
        const r1=p.r-(p.tam>26?20:18)-5*x, r2=r1-12.5-(9.5+(b.length-3)*3)*x, u=pt(p.q+d,r1), w=pt(p.q+d,r2),
          /* o grau vem sempre primeiro: em cima, ou à esquerda, conforme o lado da roda */
          troca=!so&&(Math.abs(u[0]-w[0])>Math.abs(u[1]-w[1])?w[0]<u[0]:w[1]<u[1]), q1=troca?w:u, q2=troca?u:w, L=so?[caixa(q1,a.length)]:[caixa(q1,a.length),caixa(q2,b.length)];
        if((so?r1:r2)<R3+20||!livre(L))continue;
        L.forEach(c=>cx.push(c)); texto(p.q+d,troca?r2:r1,a,12.5,cl); if(!so)texto(p.q+d,troca?r1:r2,b,12.5,cl); return true;} return false; };
    numaLinha()||empilhado(false)||empilhado(true);
    o1.push('<g class="rd-pl'+(on?' on':'')+'"'+(o.toque===false?'':' data-rp="'+p.k+'" role="button" tabindex="0" aria-label="'
      +((typeof PT_NAME!=='undefined'&&PT_NAME[p.k])||p.k)+', '+rodaGrau(p.lon)+'"')+'>'
      +'<circle class="rd-hit" cx="'+f(p.g[0])+'" cy="'+f(p.g[1])+'" r="22"/>'
      +'<text class="rd-gl" x="'+f(p.g[0])+'" y="'+f(p.g[1]+p.tam*.35)+'" font-size="'+p.tam+'">'+RODA_GL[p.k]+VS15+'</text></g>');
  });
  if(o.fecha&&o.sel&&o.pts[o.sel]){      /* a seta: do grau do planeta até dentro da casa em que ele age */
    const L0=((o.pts[o.sel].lon%360)+360)%360, L1=o.cusps[o.fecha%12]+4.8, r=R2-9, A=pt(L0,r), B=pt(L1,r), t=(180+(L1-o.asc))*Math.PI/180;
    const dx=-Math.sin(t), dy=-Math.cos(t), nx=Math.cos(t), ny=-Math.sin(t), v=(a,b)=>f(B[0]-dx*a+nx*b)+' '+f(B[1]-dy*a+ny*b);
    o1.push('<path class="rd-vai" d="M'+f(A[0])+' '+f(A[1])+' A'+r+' '+r+' 0 0 0 '+f(B[0])+' '+f(B[1])+' M'+v(8,5)+' L'+f(B[0])+' '+f(B[1])+' L'+v(8,-5)+'"/>');
  }
  if(o.centro)o1.push('<text class="rd-centro" x="'+c+'" y="'+(c+16)+'" font-size="46">'+o.centro+VS15+'</text>');
  return '<svg class="roda" viewBox="0 0 '+S+' '+S+'" role="img" aria-label="'+(o.titulo||'roda do mapa')+'">'+o1.join('')+'</svg>';
}

/* a roda antes do mapa: só a armação, sem ângulos nem planetas */
function rodaVazia(){
  const S=520,c=S/2,o=[];
  [[250,'rd-c1'],[212,'rd-c2'],[82,'rd-c2']].forEach(x=>o.push('<circle class="'+x[1]+'" cx="'+c+'" cy="'+c+'" r="'+x[0]+'"/>'));
  for(let i=0;i<12;i++){const a=(180+i*30)*Math.PI/180,b=a+Math.PI/12,f=n=>n.toFixed(1);
    o.push('<line class="rd-sg" x1="'+f(c+212*Math.cos(a))+'" y1="'+f(c-212*Math.sin(a))+'" x2="'+f(c+250*Math.cos(a))+'" y2="'+f(c-250*Math.sin(a))+'"/>');
    o.push('<text class="rd-signo" x="'+f(c+231*Math.cos(b))+'" y="'+f(c-231*Math.sin(b)+8)+'" font-size="23">'+RODA_SG[i]+VS15+'</text>');}
  return '<svg class="roda vazia" viewBox="0 0 '+S+' '+S+'" aria-hidden="true">'+o.join('')+'</svg>';
}
