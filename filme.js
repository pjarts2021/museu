/* Documentário conduzido pela rolagem.
   Cada plano é uma obra de época com mapa de profundidade; a passagem entre planos nasce do que a cena conta (ver TROCA). */
(() => {
  const filme = document.querySelector('#filme');
  const tela = document.querySelector('#tela');
  const sobre = document.querySelector('#sobretela');
  const cenas = [...document.querySelectorAll('.cena')];
  const marcas = [...document.querySelectorAll('#regua nav a')];
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // de/ate = [centro x, centro y, zoom] em coordenadas da imagem; prof = força do relevo; fogo = onde o papel começa a queimar
  const PLANOS = [
    { img: 'goya',     prof: .085, de: [.46, .60, 1.22], ate: [.40, .62, 1.62], cor: .95, fogo: [.42, .42] },
    { img: 'pia',      prof: 0,    de: [.50, .50, 1.00], ate: [.50, .50, 1.06], cor: 1, fogo: [.66, .50], viva: 'criaPia', fixo: .22, p: (g) => (g + .22) / 1.0 },
    { img: 'bula',     prof: 0,    de: [.50, .42, 1.04], ate: [.44, .34, 1.85], cor: .80, fogo: [.60, .30], viva: 'criaBula', fixo: 1, p: (g) => (g + .24) / .84 },
    { img: 'cantino',  prof: 0,    de: [.36, .50, 1.20], ate: [.20, .47, 1.55], cor: .85, fogo: [.58, .72] },
    { img: 'janela',   prof: 0,    de: [.50, .50, 1.00], ate: [.50, .50, 1.06], cor: 1, fogo: [.66, .50], viva: 'criaJanela', fixo: .42, p: (g) => (g + .20) / .98 },
    { img: 'navio',    prof: 0,    de: [.50, .50, 1.00], ate: [.50, .50, 1.06], cor: 1, fogo: [.40, .50], viva: 'criaNavio', fixo: .40, p: (g) => (g + .26) / 1.26 },
    { img: 'mina',     prof: 0,    de: [.50, .50, 1.00], ate: [.50, .50, 1.06], cor: 1, fogo: [.60, .60], viva: 'criaOuro', fixo: .36, p: (g) => (g + .20) / .94 },
    { img: 'porta',    prof: 0,    de: [.50, .50, 1.00], ate: [.50, .50, 1.06], cor: 1, fogo: [.62, .45], viva: 'criaPorta', fixo: .62, p: (g) => (g + .20) / 1.02 },
    { img: 'processo', prof: 0,    de: [.50, .36, 1.00], ate: [.50, .78, 1.12], cor: .80, fogo: [.50, .50], viva: 'criaFogo', fixo: 1, p: (g) => (g + .20) / 1.04 }
  ];
  // ano gigante dentro do quadro: [texto, profundidade que o encobre, cor, centro x, centro y]
  const ANOS = {};
  // o que se mexe dentro de cada obra
  const MOVE = { bula: 3, processo: 7 };
  const NO = Object.fromEntries(PLANOS.map((p, i) => [p.img, i])), N = PLANOS.length, QUEIMA = .72;

  // a luz conduz a história: a cena se apaga deixando só o brilho e a próxima nasce pelas partes claras (10). Três passagens têm assunto próprio: 1 gota d'água, 4 mar, 7 clarão da porta
  // outras formas guardadas: 9 a pintura escorre lavada pela água, 1 gota d'água, 2 tinta, 3 vela na noite, 4 mar, 5 névoa, 6 pó de ouro, 7 clarão da porta; 8 = troca simples (menos movimento)
  const TROCA = [10, 1, 10, 10, 4, 10, 10, 7, 0];
  // tempo de cada cena na rolagem: as que têm ação respiram mais
  const PESO = [.70, 1.10, 1.12, .98, 1.14, 1.04, .94, 1.12, 1.06], SOMA = PESO.reduce((a, p) => [...a, a[a.length - 1] + p], [0]), FIMG = 8.84, tempoDe = (g) => { const i = Math.min(8, Math.floor(g)); return SOMA[i] + (g - i) * PESO[i]; }, cenaDe = (s) => { let i = 0; while (i < 8 && s >= SOMA[i + 1]) i++; return i + (s - SOMA[i]) / PESO[i]; }, TOTAL = tempoDe(FIMG);
  const PONTE = ['A história começa três séculos antes.', 'Batizados, mas nunca deixados em paz.', 'Quem pôde, cruzou o mar.', 'No Brasil, o perigo morava ao lado.', 'Então, outra bandeira surgiu no mar.', 'O ouro abriu um novo caminho.', 'Mais de um século até a porta se abrir.', 'Dos presos, ficaram os papéis.'];
  const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const suave = (a, b, v) => { v = lim((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const mix = (a, b, t) => a + (b - a) * t;

  /* ---------- WebGL ---------- */
  const gl = location.protocol !== 'file:' && tela.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) document.documentElement.classList.add('sem-gl');

  const FRAG = `precision highp float;
  varying vec2 v; uniform sampler2D A,B,dA,dB; uniform vec2 res,rato,fogo; uniform vec4 cA,cB;
  uniform float aA,aB,pA,pB,sA,sB,queima,tempo,escuro,acende; uniform vec2 vela;uniform sampler2D tA,tB;uniform vec4 yA,yB,kA,kB;uniform float mA,mB,tipo;
  float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+17.;a*=.5;}return s;}
  // nuvem ou fumaça que corre: duas fases que se revezam, sem salto
  vec3 corre(sampler2D t,vec2 q,vec2 dir,float vel){float a=fract(tempo*vel),b=fract(tempo*vel+.5);
    return mix(texture2D(t,q-dir*(a-.5)).rgb,texture2D(t,q-dir*(b-.5)).rgb,abs(a*2.-1.));}
  float fumo(vec2 q,vec2 f,float larg){float up=f.y-q.y;if(up<-.02)return 0.;float w=larg*(.35+up*2.6);float x=(q.x-f.x-up*.10-(n(vec2(up*9.-tempo*.7,2.))-.5)*.10*up*4.)/w;
    return exp(-x*x*2.2)*smoothstep(-.01,.05,up)*smoothstep(.42,.05,up)*smoothstep(.28,.72,fbm(vec2(q.x*20.,q.y*11.+tempo*1.1)));}
  vec3 plano(sampler2D t,sampler2D d,vec4 c,float asp,float pr,float sat,vec2 uv,sampler2D ty,vec4 yp,vec4 yk,float mv){
    vec2 s=uv-.5;float sa=res.x/res.y;
    vec2 tam=(sa>asp?vec2(1.,asp/sa):vec2(sa/asp,1.))/c.z;
    vec2 p=c.xy+s*tam;
    vec2 off=(s*c.w*2.2+rato)*tam*pr;
    float z=.5;vec2 q=p;
    for(int i=0;i<7;i++){z=mix(z,texture2D(d,q).r,.65);q=p-off*(z-.45);}
    float T=tempo,agua=0.,ceu=0.;
    if(mv>.5&&mv<1.5){ // multidão respira, lanças oscilam
      float g=smoothstep(.22,.5,z);q.x+=(n(vec2(q.x*11.,T*.55))-.5)*.016*g*(1.1-q.y);q.y+=sin(T*1.5+floor(q.x*13.)*1.9)*.0011*g;ceu=smoothstep(.16,.04,z);
    }else if(mv>1.5&&mv<2.5){ // naus balançam, mar corre
      float g=smoothstep(.26,.44,z)*smoothstep(.95,.72,q.y);
      q.x+=sin(T*.75+q.x*4.2)*.034*g*(.74-q.y);q.y+=sin(T*.95+q.x*5.)*.0042*g;
      agua=(1.-g)*smoothstep(.40,.56,q.y);ceu=smoothstep(.34,.2,q.y)*(1.-g);
    }else if(mv>3.5&&mv<4.5){float g=smoothstep(.45,.7,z);q.x+=sin(T*.9+q.x*9.)*.0024*g*(1.-q.y);float m=smoothstep(.2,.45,z)*(1.-g);q.x+=(n(vec2(q.x*40.,T*.9))-.5)*.0035*m;ceu=smoothstep(.2,.08,q.y);}
    else if(mv>4.5&&mv<5.5){ceu=smoothstep(.43,.30,q.y)*smoothstep(.35,.1,z);agua=smoothstep(.42,.48,q.y)*smoothstep(.62,.36,z);float a=smoothstep(.5,.75,z)*smoothstep(.8,.9,q.x);q.x+=sin(T*1.1+q.y*9.)*.0035*a;}
    else if(mv>5.5&&mv<6.5){agua=smoothstep(.79,.84,q.y)*smoothstep(.24,.36,q.x)*smoothstep(.62,.45,z);ceu=smoothstep(.34,.2,q.y)*smoothstep(.3,.1,z);float a=smoothstep(.45,.62,z);q.x+=sin(T*1.2+q.y*14.)*.003*a*(1.-q.y);}
    if(mv>4.5&&mv<5.5){vec3 w=texture2D(t,q).rgb;float mx=max(w.r,max(w.g,w.b));agua*=smoothstep(.34,.20,(mx-min(w.r,min(w.g,w.b)))/max(mx,.05))*smoothstep(.16,.30,mx);}
    if(agua>.01){float pe=.35+q.y;q.x+=sin(q.y*150./pe-T*1.7+n(vec2(q.x*16.,T*.4))*5.)*.0030*agua*pe;q.y+=sin(q.x*46.+T*1.25+q.y*60.)*.0024*agua*pe;}
    vec3 k=texture2D(t,clamp(q,.002,.998)).rgb;
    if(ceu>.01)k=mix(k,corre(t,clamp(q,.03,.97),vec2(.055,.004),.045),ceu);
    if(agua>.01)k*=1.+agua*.30*(smoothstep(.55,.90,n(vec2(q.x*150.+T*.8,q.y*430.-T*1.6)))*smoothstep(.35,.65,n(vec2(q.x*14.-T*.2,q.y*30.)))-.05);
    if(mv>4.5&&mv<5.5)k*=1.-.26*smoothstep(.42,.72,fbm(vec2(q.x*2.6-T*.05,q.y*3.4)))*smoothstep(.36,.5,q.y);
    if(mv>3.5&&mv<4.5){float f1=fumo(q,vec2(.395,.545),.085),f2=fumo(q,vec2(.285,.80),.08);k=mix(k,vec3(.80,.74,.63),clamp((f1+f2)*1.5,0.,1.)*.8);
      float br=.55+.6*n(vec2(T*6.,1.));vec2 a=(q-vec2(.395,.535))*vec2(1.35,1.),b2=(q-vec2(.285,.80))*vec2(1.35,1.);k+=vec3(1.,.36,.07)*(exp(-dot(a,a)*620.)*.75+exp(-dot(b2,b2)*800.)*.6)*br;}
    if(mv>5.5&&mv<6.5){float ne=smoothstep(.40,.78,fbm(vec2(q.x*3.4-T*.075,q.y*7.+T*.02)))*smoothstep(.12,.38,q.y)*smoothstep(.80,.60,q.y)*smoothstep(.55,.25,z);k=mix(k,vec3(.90,.89,.86),ne*.62);}
    if(mv>2.5&&mv<3.5||mv>6.5&&mv<7.5){ // a pena escreve linha por linha
      float bula=step(mv,3.5),lin=mix(29.,38.,bula),pr2=clamp((c.w+.35-.12)/mix(.36,.42,bula),0.,1.);
      float faz=pr2*mix(.72,.96,bula)*lin,y=q.y*lin+(q.x-.5)*mix(-.9,.1,bula),id=floor(y);
      float fr=mix(y+q.x*.6,id+q.x,bula);float tinta=smoothstep(faz,faz-mix(1.4,.12,bula),fr);float lm=dot(k,vec3(.3,.59,.11));vec3 pg=k;for(int i=0;i<10;i++){float an=float(i)*2.4,ra=.006+float(i)*.0026;pg=max(pg,texture2D(t,clamp(q+vec2(cos(an),sin(an)*1.2)*ra,.002,.998)).rgb);}pg*=.975;
      float eh=smoothstep(.97,.80,lm/dot(pg,vec3(.3,.59,.11)));k=mix(mix(k,pg,smoothstep(.0,.25,eh)),k,tinta);
      float pena=exp(-pow((fr-faz)*14.,2.))*bula;k=mix(k,k*vec3(.55,.42,.32),pena*eh);}
    float l=dot(k,vec3(.3,.59,.11));
    k=mix(vec3(l)*vec3(1.04,1.,.93),k,sat);
    if(pr>0.)k=mix(k,k*k*(3.-2.*k),.45);else{float lc=clamp(dot(k,vec3(.3,.59,.11)),0.,1.);k*=mix(1.,lc*(3.-2.*lc),.20);}
    // ar entre as camadas: o fundo recua, a frente ganha corpo
    if(pr>0.)k=mix(k,k*mix(.72,1.12,z),.8);
    if(yp.w>0.){vec2 r=vec2(sa>1.?.60:.98,0.);r.y=r.x*sa*.5;vec2 g=(uv-yp.xy-rato*.05)/(r*(1.+c.w*.10))+.5;
      float in_=step(0.,g.x)*step(g.x,1.)*step(0.,g.y)*step(g.y,1.);float m=texture2D(ty,g).r*in_*smoothstep(yp.z+.05,yp.z-.05,z)*yp.w;
      k=mix(k,yk.rgb*mix(.72,1.12,l),m*.94);}
    return k;}
  void main(){
    vec2 uv=v;float sa=res.x/res.y;vec2 e=vec2(uv.x*sa,uv.y);
    vec2 ua=uv,ub=uv;float onda=0.,q=queima,dc=length((uv-fogo)*vec2(sa,1.));
    if(q>0.&&tipo>.5&&tipo<1.5){float R=q*2.1,w=dc-R;onda=sin(w*48.)*exp(-w*w*46.)*smoothstep(0.,.08,q)*smoothstep(1.,.8,q);vec2 di=normalize(uv-fogo+1e-4);ua+=di*onda*.026;ub+=di*onda*.026;}
    float ln=0.;if(q>0.&&tipo>3.5&&tipo<4.5){float su=q*q*(3.-2.*q);ln=uv.y-(1.12-1.36*su+.030*sin(e.x*5.5+tempo*1.7+q*5.)+.014*sin(e.x*13.-tempo*2.3)+.03*(n(vec2(e.x*4.,tempo*.8))-.5));if(ln>0.)ub.x+=sin(uv.y*46.-tempo*3.+e.x*4.)*.011*exp(-ln*5.)*smoothstep(1.,.85,q);}
    float es9=9.;if(q>0.&&tipo>9.5){float z=q*q*(3.-2.*q);ua=fogo+(uv-fogo)*(1.-.17*q*q);ub=vec2(.5)+(uv-.5)*(.94+.06*z);}if(q>0.&&tipo>8.5&&tipo<9.5){float su=q*(.55+.45*q);float fr=su*2.05-.12-.55*fbm(vec2(e.x*3.6,2.))-.16*n(vec2(e.x*21.,5.))-.07*n(vec2(e.x*70.,9.));es9=uv.y-fr;ua.y=mix(fr+.02,uv.y,smoothstep(-.02,.46,es9))-.10*su*n(vec2(e.x*46.,1.))*smoothstep(.5,0.,es9);ua.x+=.006*sin(uv.y*22.+e.x*30.)*smoothstep(.4,0.,es9);ub+=vec2(n(vec2(e.x*30.,uv.y*6.-tempo))-.5,0.)*.05*smoothstep(-.30,0.,es9)*step(es9,0.);}
    vec3 k=plano(A,dA,cA,aA,pA,sA,ua,tA,yA,kA,mA);
    // luz de vela sobre o quadro
    float tre=.94+.06*n(vec2(tempo*5.,3.))+.03*sin(tempo*11.);
    float d=length((uv-vela)*vec2(sa,1.));
    float luz=exp(-d*d*3.4/(.55*tre));
    vec3 noite=k*(.10+1.45*luz*vec3(1.16,.98,.72))+vec3(.20,.085,.02)*luz*.28;
    k=mix(k,noite*acende,escuro);
    if(queima>0.&&tipo>.5){
      vec3 b=plano(B,dB,cB,aB,pB,sB,ub,tB,yB,kB,mB);
      if(tipo<1.5){k=mix(k,b,smoothstep(0.,-.16,dc-q*2.1+.02));k+=vec3(1.,.80,.52)*max(onda,0.)*.30;k*=1.+.35*min(onda,0.);}
      else if(tipo<2.5){float m=fbm(e*2.3+7.)*.62+fbm(e*9.)*.20+dc*.30-(q*1.95-.28);float bo=.5+.5*n(e*60.);k=mix(k,k*vec3(.62,.46,.30),smoothstep(.12,.0,m));k=mix(k,vec3(.020,.012,.008)+.012*bo,smoothstep(.012,-.012,m+.02*(bo-.5)));k=mix(k,b,smoothstep(-.14,-.52,m));}
      else if(tipo<3.5){float tr=.94+.06*n(vec2(tempo*6.,1.));float fe=smoothstep(0.,.52,q);k*=mix(1.,smoothstep(1.35*(1.-fe)+.02,.25*(1.-fe),dc)*(1.-fe*.8),fe);k*=1.-smoothstep(.42,.56,q);float R=smoothstep(.44,1.,q);k+=b*smoothstep(R*2.3+.001,R*.9,dc)*R*mix(tr,1.,R);k+=vec3(1.,.50,.15)*exp(-dc*dc*mix(900.,30.,R))*smoothstep(.40,.50,q)*(1.-R)*tr*.9;}
      else if(tipo<4.5){float es=n(vec2(e.x*26.,uv.y*30.-tempo*1.5))*.6+n(vec2(e.x*80.,uv.y*70.))*.4;vec3 mar=b*mix(.22,1.,smoothstep(.0,.42,ln+q*q*.42));k=mix(k*(1.-.35*exp(ln*9.)*step(ln,0.)),mar,smoothstep(-.002,.004,ln));k+=vec3(.86,.66,.42)*(exp(-abs(ln)*130.)*.55+exp(-max(ln,0.)*26.)*step(0.,ln)*smoothstep(.50,.80,es)*.40)*smoothstep(1.,.9,q);}
      else if(tipo<5.5){float f=fbm(e*2.1+vec2(tempo*.10+q*.9,q*.4)),f2=fbm(e*4.3-vec2(tempo*.13+q*1.2,0.));vec3 nv=mix(vec3(.46,.30,.16),vec3(.055,.028,.014),smoothstep(.30,.85,q))*(.65+.7*f);k=mix(k,nv,smoothstep(.0,.42,q*1.25-.45*f+.0*f2)*smoothstep(0.,.06,q));k=mix(k,b,smoothstep(.0,.36,q*1.9-.82-.42*f2+.05));k=mix(k,b,smoothstep(.93,1.,q));}
      else if(tipo<6.5){float gr=n(e*190.+vec2(0.,tempo*.6)),m=fbm(e*vec2(2.4,3.2)+vec2(-tempo*.05,q*.6))*.72+gr*.20+dc*.28-(q*1.78-.16);k=mix(k,b,smoothstep(.012,-.012,m));float br=smoothstep(.70,.95,n(e*230.+vec2(tempo*1.4,-tempo*2.)));k+=(vec3(1.,.58,.16)*exp(-abs(m)*20.)*br*2.2+vec3(.95,.45,.10)*exp(-abs(m)*9.)*.16)*smoothstep(1.,.92,q);}
      else if(tipo<7.5){float cl=smoothstep(.0,.50,q),al=exp(-dc*dc*mix(9.,.25,cl));k=k*(1.+2.2*cl*al)+vec3(1.,.70,.36)*al*cl*.95;k=mix(k,vec3(1.,.80,.50),cl*cl*.92);k=mix(k,b+vec3(1.,.62,.28)*pow(1.-q,2.)*1.6*exp(-dc*dc*.9),smoothstep(.56,.94,q));}
      else if(tipo<8.5)k=mix(k,b,q);
      else if(tipo>9.5){vec3 pl=vec3(.3,.59,.11);float nf=fbm(e*1.5+vec2(q*.5,-tempo*.04)),la=min(dot(k,pl)*1.9,.9),lb=min(dot(b,pl)*2.1,1.);float cai=smoothstep(0.,.62,q)*1.75,sobe=smoothstep(.34,1.,q)*1.6;vec3 ka=k*(1.-smoothstep(la+nf*.35+.02,la+nf*.35+.40,cai));ka=mix(ka,ka*vec3(1.18,.92,.66),smoothstep(0.,.5,q));float th=(1.-lb)*.85+nf*.32;vec3 kb=b*smoothstep(th-.02,th+.36,sobe);kb*=mix(vec3(1.22,.95,.70),vec3(1.),smoothstep(.55,1.,q));k=ka+kb;}
      else{float fio=n(vec2(e.x*120.,uv.y*3.));vec3 mo=k*(1.+.55*fio*smoothstep(.34,.0,es9))+vec3(1.,.86,.62)*pow(fio,5.)*smoothstep(.16,.0,es9)*.22;vec3 lav=b*(.72+.28*smoothstep(0.,-.22,es9))+mo*.35*smoothstep(-.16,0.,es9);k=mix(lav,mo,smoothstep(-.010,.010,es9));k+=vec3(1.,.88,.66)*exp(-abs(es9)*150.)*.40*(.3+fio);}
    }else if(queima>0.){
      float cam=length((uv-fogo)*vec2(sa,1.))*.42;
      float m=fbm(e*3.1+4.)*.62+fbm(e*13.)*.13+cam*.55-(queima*1.62-.28);
      vec3 b=plano(B,dB,cB,aB,pB,sB,uv,tB,yB,kB,mB);
      float dentro=smoothstep(.0,-.004,m);
      vec3 pap=k*smoothstep(.0,.13,m)*mix(vec3(1.),vec3(1.05,.8,.55),smoothstep(.22,.05,m));
      vec3 novo=b*mix(.25,1.,smoothstep(0.,-.12,m));
      k=mix(pap,novo,dentro);
      float br=.6+.8*n(e*26.+vec2(0.,-tempo*1.6));
      k+=vec3(1.,.36,.06)*exp(-abs(m)*95.)*br*1.5+vec3(1.,.82,.45)*exp(-abs(m)*420.)*br+vec3(.55,.13,.02)*exp(-abs(m)*17.)*.33;
    }
    // sombra para a legenda, vinheta e grão de película
    float leg=sa>1.?smoothstep(1.,.22,length(vec2(uv.x*1.25,(1.-uv.y)*.98))):smoothstep(.30,.70,uv.y);
    k*=1.-.93*leg;k*=1.-.8*smoothstep(.80,.97,uv.y);
    k*=mix(1.,.22,smoothstep(.17,0.,uv.y));
    vec2 w=uv-.5;k*=1.-dot(w,w)*.75;
    float tg=tempo*9.,fg=floor(tg);vec2 pg=uv*res*.62;float g0=n(pg+vec2(fg*7.31,fg*3.17)),g1=n(pg+vec2((fg+1.)*7.31,(fg+1.)*3.17)),mg=smoothstep(0.,1.,fract(tg)),g=(mix(g0,g1,mg)-.5)/sqrt(mg*mg+(1.-mg)*(1.-mg));
    float lg=dot(k,vec3(.3,.59,.11));k+=g*(.004+.024*smoothstep(.02,.22,lg)*smoothstep(.95,.50,lg))+(h(uv*res)-.5)*.005;
    gl_FragColor=vec4(k,1.);}`;
  const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';

  let U = {}, tex = [], dep = [], armado = false; // armado: o efeito já compilou na placa, sem segurar a página
  if (gl) {
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); const par = gl.getExtension('KHR_parallel_shader_compile');
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const arma = () => {
      if (par && !gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR)) return setTimeout(arma, 40);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return console.error('filme: ' + gl.getProgramInfoLog(pr));
      gl.useProgram(pr);
      for (const n of ['A', 'B', 'dA', 'dB', 'res', 'rato', 'fogo', 'cA', 'cB', 'aA', 'aB', 'pA', 'pB', 'sA', 'sB', 'queima', 'tempo', 'escuro', 'acende', 'vela', 'tA', 'tB', 'yA', 'yB', 'kA', 'kB', 'mA', 'mB', 'tipo']) U[n] = gl.getUniformLocation(pr, n);
      ['A', 'B', 'dA', 'dB', 'tA', 'tB'].forEach((n, i) => gl.uniform1i(U[n], i));
      armado = true; tela.style.transition = 'opacity .8s'; tela.style.opacity = 1;
    };
    setTimeout(arma, 40);
  }
  const params = () => { for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); };
  const solido = (c) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([c, c, c])); params(); return t; };
  const carrega = (src) => new Promise((ok) => {
    const i = new Image(); i.onerror = () => ok(null);
    i.onload = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, i); params(); ok({ t, a: i.width / i.height }); };
    i.src = src;
  });
  // cada obra só é baixada quando o visitante chega perto dela
  const pedidos = [], pede = (i) => pedidos[i] ||= Promise.all([carrega(`arte/${PLANOS[i].img}.webp`), PLANOS[i].prof ? carrega(`arte/prof-${PLANOS[i].img}.jpg`) : null]).then(([a, d]) => { if (vivas[i] && vivas[i].tem) { vivas[i].foto = a; return; } tex[i] = a; dep[i] = d; });
  let preto, cinza, nasceu = 0; const anos = [];
  if (gl) {
    preto = solido(0); cinza = solido(115);
    document.fonts.load('500 400px "Grenze Gotisch"', '0123456789').then(() => PLANOS.forEach((p, i) => {
      const an = ANOS[p.img]; if (!an) return; const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d');
      x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 1024); x.fillStyle = '#fff'; x.font = '500 1000px "Grenze Gotisch"'; x.fontVariantNumeric = 'lining-nums'; c.style.fontVariantNumeric = 'lining-nums';
      const m = x.measureText(an[0]), al = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, e = Math.min(1980 / m.width, 980 / al);
      x.translate(1024, 512); x.scale(e, e); x.fillText(an[0], -m.width / 2, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c); params(); anos[i] = t; cenas[i].classList.add('dentro');
    }));
    pede(0).then(() => { nasceu = performance.now(); document.documentElement.classList.add('pronto'); return pede(1); }).then(() => { document.documentElement.dataset.filme = 'completo'; PLANOS.reduce((a, _, i) => a.then(() => pede(i)), Promise.resolve()); });
    /* enquanto a placa prepara os efeitos, o quadro parado segura a cena: nunca uma tela preta */
    setTimeout(() => { if (armado) return; tela.style.opacity = 0; document.querySelector('#parado').innerHTML = PLANOS.map((p) => `<img src="arte/${p.img}.webp" alt="">`).join(''); }, 500);
  } else {
    document.documentElement.classList.add('pronto');
    document.querySelector('#parado').innerHTML = PLANOS.map((p) => `<img src="arte/${p.img}.webp" alt="">`).join('');
  }

  /* ---------- medidas, mouse ---------- */
  const c2 = sobre.getContext('2d');
  let W = 1, H = 1, R = 1;
  let topo = 0, alto = 1; const lugar = () => { topo = filme.getBoundingClientRect().top + scrollY; alto = filme.offsetHeight; };
  const mede = () => {
    W = innerWidth; H = filme.querySelector('.palco').clientHeight; R = Math.min(devicePixelRatio || 1, W < 700 ? 1.5 : 1.6);
    if (gl) { tela.width = W * R; tela.height = H * R; gl.viewport(0, 0, tela.width, tela.height); }
    sobre.width = W * R; sobre.height = H * R; lugar();
  };
  addEventListener('resize', mede); mede(); addEventListener('load', lugar); new ResizeObserver(lugar).observe(document.body);
  const rato = { x: 0, y: 0, vx: .66, vy: .4, tx: 0, ty: 0, mexeu: false };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; rato.tx = e.clientX / W; rato.ty = e.clientY / H; rato.mexeu = true; }, { passive: true });

  /* ---------- cenas 3D ao vivo: desenhadas à parte e usadas como se fossem um quadro ---------- */
  const vivas = []; let vez = 0, calma = 0, nivel = W < 700 ? 1 : .72; // nível aprendido no aparelho: a próxima cena já nasce no tamanho certo
  let proxima = -1, folgaT = 0; const PC = W >= 700 && (navigator.deviceMemory || 8) >= 8;
  const solta = (i) => { const o = vivas[i]; if (o.tem) tex[i] = o.foto; gl.deleteTexture(o.t); o.v.gl.dispose(); o.v.gl.forceContextLoss(); vivas[i] = null; };
  const cuida = (G, t, dt) => { vez++;
    /* no computador as outras cenas vão sendo montadas nas pausas, uma por vez, da mais perto para a mais longe: subir e descer não encontra foto parada */
    if (Math.abs(alvo() - G) > .02 || vivas.some((x) => x && !x.v && !x.falhou)) folgaT = t; else if (PC && !calmo && t - folgaT > .7) { let m = 99; proxima = -1; PLANOS.forEach((p, i) => { if (p.viva && !vivas[i] && Math.abs(G - i) < m) { m = Math.abs(G - i); proxima = i; } }); folgaT = t; if (proxima >= 0 && vivas.filter(Boolean).length >= 5) { let k = -1; vivas.forEach((o, i) => { if (o && o.v && (k < 0 || Math.abs(G - i) > Math.abs(G - k))) k = i; }); if (k >= 0 && Math.abs(G - k) > m + 1) solta(k); else proxima = -1; } }
    if (PC && vivas.filter(Boolean).length > 5) { let k = -1; vivas.forEach((o, i) => { if (o && o.v && Math.abs(G - i) > 1.95 && (k < 0 || Math.abs(G - i) > Math.abs(G - k))) k = i; }); if (k >= 0) solta(k); }
    const naTela = PLANOS.filter((p, i) => p.viva && vivas[i] && vivas[i].v && G - i >= -.34 && G - i <= 1.02).length; PLANOS.forEach((p, i) => {
    if (!p.viva || !gl) return; const g = G - i; let o = vivas[i];
    if (!o) {
      if (!window[p.viva] || (Math.abs(g) > 1.55 && i !== proxima)) return; if (i === proxima) proxima = -1; o = vivas[i] = { c: document.createElement('canvas'), e: nivel, m: 16, w: 0, h: 0 };
      window[p.viva](o.c, { leve: W < 700, filme: true }).then((v) => { o.v = v; if (nivel < .62 && v.im) v.im.leveza = 1; const x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); params(); o.t = x; }).catch((e) => { o.falhou = true; console.warn('cena 3D indisponível', e); }); return;
    }
    if (o.v && o.visto && !o.mini && Math.abs(g) > 1.55) { o.mini = true; o.v.tamanho(64, 36, 1); o.w = 0; }
    if (o.v && !PC && Math.abs(g) > 1.95) { solta(i); return; } // longe: devolve a memória
    if (!o.v || g < -.34 || g > 1.02 || (calmo && o.tem && o.w === W && o.h === H)) { if (o.v && !o.visto && (o.quente || 0) < 4 && (o.pausa = (o.pausa || 0) + 1) % 8 === 0) { o.quente = (o.quente || 0) + 1; if (o.quente === 1) { o.v.tamanho(64, 36, 1); o.w = 0; } o.v.quadro([0, .45, .7, .98][o.quente - 1], o.quente); } return; }
    if (vivas.some((x) => x && !x.v && !x.falhou)) calma = t + 1.2; // carregando outra cena: o tranco não conta
    o.visto = true; o.mini = false; if (t - (o.pt ?? -9) > .4) { o.m = 16; o.seg = 0; o.ate = t + 1.6; o.boa = t; o.w = 0; }
    o.seg = dt >= .045 ? (o.seg || 0) + 1 : 0; if (t > calma && (!o.seg || o.seg > 3)) o.m += (dt * 1000 - o.m) * .05; if (t < calma) o.boa = t; if (o.m > 27 && o.e > .68 && t > (o.ate || 0)) { o.e = Math.max(.66, o.e * .82); nivel = Math.max(.66, Math.min(nivel, o.e)); if (o.e < .62 && o.v.im) o.v.im.leveza = 1; if (o.subiu) { o.teto = o.e; o.teTo = t + 9; } o.boa = t; o.ate = t + 1.5; o.w = 0; o.m = 16; }
    if (o.teTo && t > o.teTo) { o.teto = undefined; o.teTo = 0; }
    if (o.m > 19.5) o.boa = t; else if (t - (o.boa ??= t) > 2.5 && o.e < (o.teto || .99) * .84) { o.e = Math.min(1, o.e / .82); nivel = o.e; o.subiu = true; o.boa = t; o.w = 0; if (o.e >= .62 && o.v.im) o.v.im.leveza = 0; }
    if (o.w !== W || o.h !== H) { o.w = W; o.h = H; const sa = W < 700 ? Math.min(1.3, R) : Math.max(1, 1920 / W); o.v.tamanho(W, H, sa * o.e, W < 700 || o.e < .8 ? sa : Math.max(sa, Math.min(R, 2560 / W))); }
    if (naTela > 1 && o.tem && (vez + i) % 2) { tex[i] = { t: o.t, a: W / H }; return; } // na passagem entre duas cenas, cada uma se redesenha num quadro
    { const al = lim(p.p(g)), d2 = Math.min(.08, t - (o.pt ?? t)); o.pt = t; if (o.px === undefined || calmo || Math.abs(al - o.px) > .75 || d2 <= 0) { o.px = al; o.pv = 0; } else for (let n = 0; n < 4; n++) { const h = d2 / 4; o.pv += (34 * (al - o.px) - 10.6 * o.pv) * h; o.px += o.pv * h; } } // peso: a cena parte devagar, passa um fio e assenta
    o.v.quadro(calmo ? p.fixo : lim(o.px), calmo ? 4 : t % 600, [rato.x, -rato.y]);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, o.c);
    if (!o.tem) { o.tem = true; o.foto = tex[i]; } tex[i] = { t: o.t, a: W / H };
  }); };

  /* ---------- câmera ---------- */
  const camera = (i, G) => {
    const p = PLANOS[i]; if (vivas[i] && vivas[i].tem) return { x: .5, y: .5, z: 1, w: 0, tw: 1, th: 1, asp: W / H }; if (i === NO.cantino && tex[i]) return camMapa(G - i); let u = lim((G - i + .26) / 1.26); if (i === 0) u = lim(G);
    u = u * .55 + u * u * (3 - 2 * u) * .45;
    const asp = tex[i] ? tex[i].a : 1.6, sa = W / H, z = (sa < 1 && p.zr ? p.zr : mix(p.de[2], p.ate[2], u)) * (1 + p.prof * .5);
    const tw = (sa > asp ? 1 : sa / asp) / z, th = (sa > asp ? asp / sa : 1) / z;
    let cx = mix(p.de[0], p.ate[0], u), cy = mix(p.de[1], p.ate[1], u);
    if (sa < 1 && p.retrato) [cx, cy] = p.retrato;
    return { x: lim(cx, tw / 2, 1 - tw / 2), y: lim(cy, th / 2, 1 - th / 2), z, w: u - .35, tw, th, asp };
  };
  // no celular a janela é estreita: centraliza no assunto de cada obra
  for (const [n, o] of Object.entries({ pia: { retrato: [.66, .5] }, janela: { retrato: [.66, .5] }, navio: { retrato: [.70, .5] }, mina: { retrato: [.68, .5] }, porta: { retrato: [.62, .5] }, goya: { retrato: [.31, .60] }, bula: { retrato: [.14, .30] }, cantino: { retrato: [.295, .59], zr: 1.22 }, processo: { retrato: [.43, .84], zr: 1.3 } })) Object.assign(PLANOS[NO[n]], o);
  const naTela = (c, u, v) => [(.5 + (u - c.x) / c.tw) * W, (.5 + (v - c.y) / c.th) * H];

  /* ---------- 1591: a viagem desenhada à pena sobre a carta ---------- */
  const LX = [.335, .272], BR = [.2545, .672], IDA = [LX, [.268, .36], [.288, .55], BR], VOLTA = [BR, [.33, .665], [.365, .40], LX];
  const bez = (P, k) => { const a = 1 - k; return [0, 1].map((j) => a * a * a * P[0][j] + 3 * a * a * k * P[1][j] + 3 * a * k * k * P[2][j] + k * k * k * P[3][j]); };
  const peso = (x) => { x = lim(x); return x < .5 ? 4 * x * x * x * .55 + x * x * 2 * .45 : 1 - (Math.pow(-2 * x + 2, 3) / 2 * .55 + Math.pow(-2 * x + 2, 2) / 2 * .45); };
  const mola = (x) => x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-6.5 * x) * Math.cos(x * 10);
  const viagem = (g) => { const ida = peso((g + .02) / .40), volta = peso((g - .47) / .25); return { ida, volta, em: volta > 0 ? bez(VOLTA, volta) : bez(IDA, ida) }; };
  function camMapa(g) {
    const asp = tex[NO.cantino].a, sa = W / H, v = viagem(g), at = viagem(g - .05), ch = suave(.30, .40, g) * (1 - suave(.47, .60, g)), abre = suave(.50, .72, g), z = sa < 1 ? 1.35 + .15 * ch : mix(1.62, 1.86, ch) - .42 * abre + .10 * (1 - suave(-.2, .06, g));
    const tw = (sa > asp ? 1 : sa / asp) / z, th = (sa > asp ? asp / sa : 1) / z, m = [0, 1].map((k) => mix(at.em[k], v.em[k], .6)), T = calmo ? 0 : performance.now() / 1000;
    const x = m[0] - (sa < 1 ? .02 : .15) * tw + .0012 * Math.sin(T * .43) + .0006 * Math.sin(T * 1.1), y = mix(m[1], .47, .25 + .5 * abre) + (sa < 1 ? .14 * th : 0) + .0011 * Math.sin(T * .37 + 1);
    return { x: lim(x, tw / 2, 1 - tw / 2), y: lim(y, th / 2, 1 - th / 2), z, w: g - .09, tw, th, asp };
  }
  const sorte = (n) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };
  const SEPIA = '#2b160b', LACRE = '#8f0d18';
  /* traço de pena: engrossa e afina, falha um pouco e deixa o papel absorver a tinta */
  const pena = (c, P, t, cor, larg, solto = 0) => {
    const n = 150, q = []; for (let i = 0; i <= n * t; i++) q.push(naTela(c, ...bez(P, i / n))); if (q.length < 2) return;
    for (const [w, al] of [[2.6, .10], [1, .92]]) { c2.fillStyle = cor; const a0 = c2.globalAlpha; c2.globalAlpha = a0 * al; c2.beginPath(); const A = [], B = []; q.forEach((p, i) => { const r = q[Math.min(i + 1, q.length - 1)], s = q[Math.max(i - 1, 0)], dx = r[0] - s[0], dy = r[1] - s[1], l = Math.hypot(dx, dy) || 1, e = larg * w * (.55 + .55 * sorte(Math.floor(i / 5)) * (1 - i % 5 / 5) + .55 * sorte(Math.floor(i / 5) + 1) * (i % 5 / 5)) * .5 * Math.min(1, (q.length - i) / 5 + .25); A.push([p[0] - dy / l * e, p[1] + dx / l * e]); B.push([p[0] + dy / l * e, p[1] - dx / l * e]); }); if (solto) { for (let i = 0; i < q.length - 3; i += 5) { c2.moveTo(...A[i]); c2.lineTo(...A[i + 1]); c2.lineTo(...A[i + 2]); c2.lineTo(...B[i + 2]); c2.lineTo(...B[i + 1]); c2.lineTo(...B[i]); c2.closePath(); } } else { [...A, ...B.reverse()].forEach((p, i) => i ? c2.lineTo(...p) : c2.moveTo(...p)); c2.closePath(); } c2.fill(); c2.globalAlpha = a0; }
  };
  const linha = (pts, larg, cor) => { c2.strokeStyle = cor; c2.lineWidth = larg; c2.lineCap = c2.lineJoin = 'round'; c2.beginPath(); pts.forEach((p, i) => i ? c2.lineTo(...p) : c2.moveTo(...p)); c2.stroke(); };
  /* ondas de gravura: três riscos que sobem e descem */
  const onda = (x, y, e, t, k) => { const a = Math.sin(t * 1.1 + k * 1.7) * .5 + .5; c2.save(); c2.translate(x, y - a * 3 * e); c2.scale(e, e); c2.strokeStyle = SEPIA; c2.lineCap = 'round'; for (let i = 0; i < 3; i++) { c2.lineWidth = 1.5 - i * .35; c2.beginPath(); c2.moveTo(-17 + i * 5, i * 4.4); c2.quadraticCurveTo(-9 + i * 3, -6 - 4 * a + i * 4.4, -1 + i * 2, i * 4.4 - 1); c2.quadraticCurveTo(6, -4 - 4 * a + i * 4.4, 15 - i * 4, i * 4.4); c2.stroke(); } c2.beginPath(); c2.lineWidth = 1.1; c2.arc(-2, -2 - 3 * a, 2.6, 3.4, 6.6); c2.stroke(); c2.restore(); };
  /* rosa dos ventos com agulha que procura o rumo */
  const rosa = (x, y, r, a, rumo, t) => { c2.save(); c2.translate(x, y); c2.globalAlpha *= a; c2.rotate((1 - mola(a)) * -1.2); c2.strokeStyle = SEPIA; c2.lineWidth = r * .018; for (const k of [1, .93, .60]) { c2.beginPath(); c2.arc(0, 0, r * k, 0, 6.2832); c2.stroke(); } for (let i = 0; i < 64; i++) { const g = i / 64 * 6.2832; c2.beginPath(); c2.moveTo(Math.cos(g) * r * .93, Math.sin(g) * r * .93); c2.lineTo(Math.cos(g) * r * (i % 4 ? .97 : 1), Math.sin(g) * r * (i % 4 ? .97 : 1)); c2.stroke(); }
    for (const [n, l, w, o] of [[8, .60, .10, .3927], [4, .78, .13, .7854], [4, .98, .16, 0]]) for (let i = 0; i < n; i++) { c2.save(); c2.rotate(i / n * 6.2832 + o); for (const s of [-1, 1]) { c2.beginPath(); c2.moveTo(0, 0); c2.lineTo(s * r * w, -r * w); c2.lineTo(0, -r * l); c2.closePath(); c2.fillStyle = s > 0 ? (n === 4 && !o ? LACRE : '#4a2c17') : '#e6d3a8'; c2.fill(); c2.lineWidth = r * .010; c2.stroke(); } c2.restore(); }
    c2.rotate(rumo + .05 * Math.sin(t * 2.3) + .03 * Math.sin(t * 5.1)); c2.shadowColor = 'rgba(0,0,0,.5)'; c2.shadowBlur = r * .08; c2.shadowOffsetY = r * .04; c2.fillStyle = '#1b0f08'; c2.beginPath(); c2.moveTo(0, -r * .82); c2.lineTo(r * .045, 0); c2.lineTo(0, r * .5); c2.lineTo(-r * .045, 0); c2.fill(); c2.fillStyle = '#b98a3e'; c2.beginPath(); c2.arc(0, 0, r * .07, 0, 7); c2.fill(); c2.restore(); };
  /* serpente do mar: as voltas do corpo sobem e afundam em sequência */
  const serpente = (x, y, e, a, t) => { c2.save(); c2.translate(x, y); c2.scale(e, e); c2.globalAlpha *= Math.min(1, a * 1.4); c2.lineJoin = c2.lineCap = 'round'; for (let i = 3; i >= 0; i--) { const h = (30 - i * 5) * mola(lim(a * 2 - i * .22)) * (1 + .12 * Math.sin(t * 1.6 - i * 1.1)), X = i * 33, w = 19 - i * 2.2; if (h < 2) continue; c2.save(); c2.beginPath(); c2.rect(X - 40, -90, 90, 90 + 2 * Math.sin(t + i)); c2.clip(); c2.beginPath(); c2.moveTo(X - w, 8); c2.bezierCurveTo(X - w, -h * 1.35, X + w, -h * 1.35, X + w, 8); c2.lineTo(X + w * .45, 8); c2.bezierCurveTo(X + w * .45, -h * .62, X - w * .45, -h * .62, X - w * .45, 8); c2.closePath(); c2.fillStyle = '#5d6a4c'; c2.fill(); c2.strokeStyle = SEPIA; c2.lineWidth = 1.7; c2.stroke(); c2.lineWidth = .9; for (let k = 1; k < 9; k++) { const u = k / 9, q = Math.PI * (1 - u), cx = Math.cos(q), s = Math.sin(q); c2.beginPath(); c2.moveTo(X + cx * w * .55, -s * h * .52); c2.lineTo(X + cx * w * .98, -s * h * .98); c2.stroke(); } c2.restore(); onda(X, 5, .85, t, i); }
    const h = mola(lim(a * 2)) * 40, b = Math.sin(t * 1.6 + .8) * 3; c2.save(); c2.beginPath(); c2.rect(-90, -110, 80, 112); c2.clip(); c2.beginPath(); c2.moveTo(-26, 8); c2.bezierCurveTo(-30, -h * .7, -34, -h - 4 + b, -50, -h - 8 + b); c2.lineTo(-66, -h + 1 + b); c2.lineTo(-52, -h + 2 + b); c2.lineTo(-63, -h + 8 + b); c2.quadraticCurveTo(-46, -h + 12 + b, -44, -h * .5); c2.lineTo(-42, 8); c2.closePath(); c2.fillStyle = '#5d6a4c'; c2.fill(); c2.strokeStyle = SEPIA; c2.lineWidth = 1.7; c2.stroke(); c2.fillStyle = LACRE; c2.beginPath(); c2.arc(-52, -h - 2 + b, 1.9, 0, 7); c2.fill(); c2.beginPath(); c2.moveTo(-44, -h - 7 + b); c2.quadraticCurveTo(-36, -h - 20 + b, -30, -h - 14 + b); c2.quadraticCurveTo(-34, -h - 8 + b, -34, -h + 2 + b); c2.fillStyle = '#7a3a22'; c2.fill(); c2.stroke(); c2.restore(); onda(-36, 5, .9, t, 9); c2.restore(); };
  /* a nau: casco de tábuas, castelos, enxárcias, velas que enchem, cruz e flâmulas */
  const nau = (x, y, dir, e, t, sombria, vel, calado = 1) => {
    const bal = Math.sin(t * 1.15) * .055 + Math.sin(t * .63 + 1) * .035, sob = Math.sin(t * 1.15 + 1.1) * 2.2, tra = c2.globalAlpha;
    c2.save(); c2.translate(x, y); c2.scale(e * dir, e);
    c2.globalAlpha = tra * .34; c2.fillStyle = '#140a05'; c2.beginPath(); c2.ellipse(6, 17, 50, 8, 0, 0, 7); c2.fill(); c2.globalAlpha = tra;
    for (let i = 0; i < 9; i++) { const k = ((t * .42 + i / 9) % 1), X = -36 - k * 92 * (.35 + vel), Y = 13 + (i % 3 - 1) * (3 + k * 9); c2.globalAlpha = tra * (1 - k) * .75 * (.3 + vel); c2.strokeStyle = i % 2 ? '#f3e7cb' : SEPIA; c2.lineWidth = 1.5; c2.beginPath(); c2.moveTo(X + 13, Y); c2.quadraticCurveTo(X + 6, Y - 4, X, Y); c2.quadraticCurveTo(X - 6, Y + 3, X - 13, Y); c2.stroke(); } c2.globalAlpha = tra;
    c2.save(); c2.translate(0, sob); c2.rotate(bal);
    const mastro = (X, y0, y1, w) => { const g = c2.createLinearGradient(X - w, 0, X + w, 0); g.addColorStop(0, '#6d4a2b'); g.addColorStop(1, '#23130a'); c2.fillStyle = g; c2.beginPath(); c2.moveTo(X - w, y0); c2.lineTo(X - w * .5, y1); c2.lineTo(X + w * .5, y1); c2.lineTo(X + w, y0); c2.fill(); };
    c2.save(); c2.translate(34, -6); c2.rotate(-.42); mastro(0, 0, 0, 0); c2.fillStyle = '#3b2415'; c2.fillRect(-4, -1.3, 36, 2.6); c2.restore();
    mastro(22, 0, -62, 1.7); mastro(-3, 2, -84, 2.2); mastro(-27, -4, -56, 1.5);
    c2.strokeStyle = 'rgba(35,19,10,.75)'; c2.lineWidth = .55; for (const [X, T, w] of [[22, -50, 9], [-3, -66, 12], [-27, -44, 8]]) { for (let i = -2; i <= 2; i++) { c2.beginPath(); c2.moveTo(X + i * .4, T); c2.lineTo(X + i * w / 2, 0); c2.stroke(); } for (let k = 1; k < 8; k++) { const u = k / 8; c2.beginPath(); c2.moveTo(X - w * u, T * (1 - u)); c2.lineTo(X + w * u, T * (1 - u)); c2.stroke(); } } for (const q of [[61, -20, 22, -60], [22, -60, -3, -80], [-3, -80, -27, -54], [-27, -54, -45, -16]]) { c2.beginPath(); c2.moveTo(q[0], q[1]); c2.lineTo(q[2], q[3]); c2.stroke(); }
    const vela = (X, Y, l0, l1, h, k, cruz) => { const v = (6 + 3.2 * Math.sin(t * 1.3 + k) + 1.2 * Math.sin(t * 3.1 + k * 2)) * (.35 + .65 * vel), a = X - l0, b = X + l0, c = X - l1, d = X + l1, g = c2.createLinearGradient(a, Y, b + v, Y + h); (sombria ? [[0, '#6b5a48'], [.45, '#a08a6d'], [1, '#4a3929']] : [[0, '#b99b6c'], [.42, '#f4e7c8'], [.75, '#dcc596'], [1, '#8f6f45']]).forEach((s) => g.addColorStop(...s)); c2.fillStyle = g; c2.strokeStyle = SEPIA; c2.lineWidth = 1.1; c2.beginPath(); c2.moveTo(a, Y); c2.lineTo(b, Y); c2.bezierCurveTo(b + v * 1.5, Y + h * .3, d + v * 1.7, Y + h * .75, d + v * .3, Y + h); c2.quadraticCurveTo(X + v * .8, Y + h - 5, c + v * .3, Y + h); c2.bezierCurveTo(c + v * 1.1, Y + h * .72, a + v * .9, Y + h * .3, a, Y); c2.closePath(); c2.fill(); c2.stroke(); c2.save(); c2.clip(); c2.globalAlpha = tra * .32; c2.lineWidth = .6; for (let i = 1; i < 5; i++) { const u = i / 5; c2.beginPath(); c2.moveTo(mix(a, b, u), Y); c2.bezierCurveTo(mix(a, b, u) + v * 1.3, Y + h * .3, mix(c, d, u) + v * 1.4, Y + h * .75, mix(c, d, u) + v * .4, Y + h); c2.stroke(); } c2.globalAlpha = tra; if (cruz) { const q = h * .27, X2 = X + v * .95, Y2 = Y + h * .47; c2.fillStyle = sombria ? '#5b1318' : '#a0141f'; for (const r of [0, 1.5708, 3.1416, 4.7124]) { c2.save(); c2.translate(X2, Y2); c2.rotate(r); c2.beginPath(); c2.moveTo(-1.5, 0); c2.lineTo(-1.6, -q * .55); c2.lineTo(-q * .34, -q); c2.lineTo(q * .34, -q); c2.lineTo(1.6, -q * .55); c2.lineTo(1.5, 0); c2.fill(); c2.restore(); } } c2.restore(); c2.strokeStyle = '#3b2415'; c2.lineWidth = 2; c2.beginPath(); c2.moveTo(a - 2, Y); c2.lineTo(b + 2, Y); c2.stroke(); };
    vela(22, -58, 8, 10, 16, 4, 0); vela(22, -39, 12, 13, 27, 1, 1); vela(-3, -80, 9, 12, 19, 5, 0); vela(-3, -58, 16, 17, 40, 2, 1);
    { const v = 4 + 2 * Math.sin(t * 1.4); c2.fillStyle = sombria ? '#8a7458' : '#e3d0a4'; c2.strokeStyle = SEPIA; c2.lineWidth = 1; c2.beginPath(); c2.moveTo(-40, -28); c2.lineTo(-20, -56); c2.quadraticCurveTo(-14 + v, -34, -20, -14); c2.quadraticCurveTo(-30, -16, -40, -28); c2.fill(); c2.stroke(); }
    const g = c2.createLinearGradient(0, -16, 0, 19); g.addColorStop(0, sombria ? '#5c3c22' : '#8a5a30'); g.addColorStop(.5, '#4a2a15'); g.addColorStop(1, '#180c06'); c2.fillStyle = g; c2.strokeStyle = '#180c06'; c2.lineWidth = 1.3; c2.beginPath(); c2.moveTo(-47, -19); c2.lineTo(-24, -14); c2.lineTo(-22, -3); c2.quadraticCurveTo(0, 2, 18, -3); c2.lineTo(19, -12); c2.lineTo(40, -14); c2.quadraticCurveTo(41, 2, 27, 15); c2.quadraticCurveTo(0, 21, -34, 15); c2.quadraticCurveTo(-45, 4, -47, -19); c2.closePath(); c2.fill(); c2.stroke(); c2.save(); c2.clip(); c2.lineWidth = .7; c2.strokeStyle = 'rgba(20,9,4,.7)'; for (let i = 0; i < 7; i++) { c2.beginPath(); c2.moveTo(-50, -13 + i * 4.6); c2.quadraticCurveTo(0, -1 + i * 3.6, 44, -11 + i * 4.8); c2.stroke(); } c2.strokeStyle = '#c0914a'; c2.lineWidth = 1.2; c2.beginPath(); c2.moveTo(-50, -4); c2.quadraticCurveTo(0, 7, 44, -4); c2.stroke(); for (let i = 0; i < 5; i++) { c2.fillStyle = '#120805'; c2.fillRect(-20 + i * 9, 5 + Math.abs(i - 2) * -.6, 3.6, 3.2); } c2.restore();
    for (let i = 0; i < 3; i++) { c2.fillStyle = `rgba(255,${168 + 30 * Math.sin(t * 6 + i)},70,.95)`; c2.fillRect(-42 + i * 6, -12 + i * 1.4, 3, 3.6); } { const l = c2.createRadialGradient(-48, -24, 0, -48, -24, 13); l.addColorStop(0, 'rgba(255,190,90,.95)'); l.addColorStop(1, 'rgba(255,120,30,0)'); c2.fillStyle = l; c2.beginPath(); c2.arc(-48, -24, 13, 0, 7); c2.fill(); }
    for (const [X, Y, l, cor] of [[22, -62, 17, LACRE], [-3, -84, 26, LACRE], [-27, -56, 14, '#c9b283']]) { c2.fillStyle = cor; c2.beginPath(); const p = [], q = []; for (let i = 0; i <= 10; i++) { const u = i / 10, o = Math.sin(t * 5 - u * 6 + X) * 3 * u; p.push([X + u * l, Y + o]); q.unshift([X + u * l * (i === 10 ? .82 : 1), Y + 5.5 * (1 - u * .55) + o]); } [...p, ...q].forEach((k, i) => i ? c2.lineTo(...k) : c2.moveTo(...k)); c2.fill(); }
    c2.restore();
    c2.strokeStyle = '#f3e7cb'; c2.lineWidth = 1.7; c2.globalAlpha = tra * .85; for (let i = 0; i < 6; i++) { const X = -38 + i * 14.5, a = Math.sin(t * 2.4 + i * 1.3); c2.beginPath(); c2.moveTo(X, 16 + a); c2.quadraticCurveTo(X + 6, 11 + a * 2 - (i === 5 ? 5 * vel : 0), X + 13, 16 - a); c2.stroke(); } onda(-24, 24, .9, t, 2); onda(20, 25, 1, t, 5); c2.restore(); c2.globalAlpha = tra;
  };
  /* terra: torre de Lisboa e mata do Brasil surgem riscadas à pena */
  const torre = (x, y, e, a) => { if (a <= 0) return; const s = mola(a); c2.save(); c2.translate(x, y); c2.scale(e, e * s); c2.strokeStyle = SEPIA; c2.lineWidth = 1.3; c2.lineJoin = 'round'; for (const [X, w, h, cor] of [[-20, 13, 20, '#c9ab77'], [16, 12, 17, '#b8955f'], [-4, 18, 36, '#e0c794']]) { c2.fillStyle = cor; c2.beginPath(); c2.moveTo(X - w / 2, 0); c2.lineTo(X - w / 2, -h); for (let i = 0; i < 5; i++) { const q = X - w / 2 + w * i / 5; c2.lineTo(q, -h - (i % 2 ? 0 : 3.6)); c2.lineTo(q + w / 5, -h - (i % 2 ? 0 : 3.6)); } c2.lineTo(X + w / 2, 0); c2.closePath(); c2.fill(); c2.stroke(); c2.fillStyle = 'rgba(43,22,11,.32)'; c2.fillRect(X + w * .12, -h, w * .38, h); c2.fillStyle = SEPIA; c2.fillRect(X - 1.6, -h * .62, 3.2, 5.5); } c2.beginPath(); c2.moveTo(-4, -39); c2.lineTo(-4, -56); c2.stroke(); c2.fillStyle = LACRE; c2.beginPath(); c2.moveTo(-4, -56); c2.lineTo(12, -52); c2.lineTo(-4, -47); c2.fill(); c2.restore(); };
  const mata = (x, y, e, a, t) => { if (a <= 0) return; c2.save(); c2.translate(x, y); c2.scale(e, e); [[-26, 0, .8], [-9, 5, 1], [10, 1, .9], [27, 6, .75], [-18, 14, .9], [4, 16, 1.05]].forEach(([X, Y, k], i) => { const s = mola(lim(a * 1.8 - i * .13)) * k; if (s <= 0) return; c2.save(); c2.translate(X, Y); c2.scale(s, s); c2.rotate(.03 * Math.sin(t * 1.2 + i)); c2.strokeStyle = SEPIA; c2.lineWidth = 1.2; c2.beginPath(); c2.moveTo(0, 0); c2.lineTo(0, -17); c2.stroke(); c2.fillStyle = i % 2 ? '#4f6034' : '#65713c'; c2.beginPath(); for (let j = 0; j < 7; j++) { const an = j / 7 * 6.2832; c2.moveTo(Math.cos(an) * 7 + 5, -24 + Math.sin(an) * 6); c2.arc(Math.cos(an) * 7, -24 + Math.sin(an) * 6, 5, 0, 6.2832); } c2.stroke(); c2.fill(); c2.beginPath(); c2.arc(0, -24, 7, 0, 7); c2.fill(); c2.lineWidth = .7; for (let j = 0; j < 4; j++) { c2.beginPath(); c2.arc(-2 + j * 2.4, -20 + (j % 2) * 4, 4, .3, 2.4); c2.stroke(); } c2.restore(); }); c2.restore(); };
  /* faixa de pergaminho que se desenrola com o nome */
  const faixa = (x, y, txt, a, lado, t) => { if (a <= .01) return; const T = W < 700 ? 21 : Math.max(28, W * .0168), k = mola(a); c2.save(); c2.font = `600 ${T}px "Grenze Gotisch"`; const w = c2.measureText(txt).width + T * 1.5, h = T * 1.38, L = w * k; c2.translate(x + (lado > 0 ? 0 : -w), y); c2.rotate(-.025 + .006 * Math.sin(t * .9)); c2.shadowColor = 'rgba(10,4,0,.55)'; c2.shadowBlur = T * .5; c2.shadowOffsetY = T * .22; const on = (u) => Math.sin(u * 3.14 + .3) * T * .10; const g = c2.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#a98350'); g.addColorStop(.10, '#ecd9ae'); g.addColorStop(.86, '#e3cb98'); g.addColorStop(1, '#8f693b');
    c2.fillStyle = '#7d5a31'; for (const s of [0, 1]) { const X = s ? L : 0, d = s ? 1 : -1; c2.beginPath(); c2.moveTo(X - d * T * .35, -h * .30); c2.lineTo(X + d * T * .75, -h * .22); c2.lineTo(X + d * T * .42, h * .16); c2.lineTo(X + d * T * .78, h * .56); c2.lineTo(X - d * T * .35, h * .66); c2.closePath(); c2.fill(); } c2.fillStyle = g; c2.beginPath(); for (let i = 0; i <= 14; i++) c2.lineTo(L * i / 14, -h / 2 + on(i / 14)); for (let i = 14; i >= 0; i--) c2.lineTo(L * i / 14, h / 2 + on(i / 14)); c2.closePath(); c2.fill(); c2.shadowColor = 'transparent'; c2.strokeStyle = 'rgba(60,32,14,.8)'; c2.lineWidth = 1.2; c2.stroke(); c2.clip(); c2.globalAlpha *= suave(.25, .6, a); c2.fillStyle = '#2a130a'; c2.fillText(txt, T * .75, T * .30 + on(.5)); c2.restore(); };
  const lacre = (x, y, r, a) => { if (a <= 0) return; const s = a < .35 ? mix(2.6, .88, suave(0, .35, a)) : mix(.88, 1, mola((a - .35) / .65)); c2.save(); c2.translate(x, y); c2.scale(s, s); c2.globalAlpha *= lim(a * 4); c2.shadowColor = 'rgba(20,0,0,.6)'; c2.shadowBlur = r * .7 * s; c2.shadowOffsetY = r * .3 * s; const g = c2.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r * 1.2); g.addColorStop(0, '#e0505a'); g.addColorStop(.35, '#a5141f'); g.addColorStop(1, '#4b060c'); c2.fillStyle = g; c2.beginPath(); for (let i = 0; i <= 40; i++) { const q = i / 40 * 6.2832, R2 = r * (1 + .07 * Math.sin(q * 3 + 1) + .05 * Math.sin(q * 7)); c2.lineTo(Math.cos(q) * R2, Math.sin(q) * R2); } c2.fill(); c2.shadowColor = 'transparent'; c2.strokeStyle = 'rgba(60,4,8,.8)'; c2.lineWidth = r * .09; c2.beginPath(); c2.arc(0, 0, r * .68, 0, 7); c2.stroke(); c2.lineWidth = r * .16; c2.beginPath(); c2.moveTo(0, -r * .42); c2.lineTo(0, r * .42); c2.moveTo(-r * .28, -r * .12); c2.lineTo(r * .28, -r * .12); c2.stroke(); c2.restore(); };
  let rumoA = 0;
  const desenhos = (G) => {
    const g = G - NO.cantino;
    if (g > -.24 && g < .99 && tex[NO.cantino]) {
      const c = camera(NO.cantino, G), t = calmo ? 1.2 : performance.now() / 1000, a = suave(-.10, .02, g) * (1 - suave(.80, .92, g)), v = viagem(g), M = W / c.tw, e = M / (W < 700 ? 1500 : 2500), frente = v.volta > 0 ? bez(VOLTA, Math.min(1, v.volta + .02)) : bez(IDA, Math.min(1, v.ida + .02)), P = naTela(c, ...v.em), F2 = naTela(c, ...frente), L = naTela(c, ...LX), B = naTela(c, ...BR), vel = v.volta > 0 ? suave(0, .06, v.volta) * (1 - suave(.93, 1, v.volta)) : suave(0, .06, v.ida) * (1 - suave(.93, 1, v.ida)), noite = suave(.40, .56, g);
      /* só a vela sobre a mesa ilumina a carta: a luz acompanha a nau */
      { const tr = .97 + .03 * Math.sin(t * 7.1) * Math.sin(t * 2.9), r = H * mix(.62, .50, noite) * tr, z = c2.createRadialGradient(P[0], P[1], r * .12, P[0], P[1], r * 1.55); z.addColorStop(0, 'rgba(190,92,18,.20)'); z.addColorStop(.32, 'rgba(92,38,6,.40)'); z.addColorStop(.62, 'rgba(26,10,3,.76)'); z.addColorStop(1, 'rgba(6,3,1,.93)'); c2.globalAlpha = suave(-.22, -.02, g) * (1 - suave(.86, .99, g)); c2.fillStyle = z; c2.fillRect(0, 0, W, H); }
      c2.globalAlpha = a;
      const Rz = naTela(c, .165, .50), ra = suave(-.02, .14, g); c2.save(); c2.globalAlpha = a * .20 * ra; for (let i = 0; i < 32; i++) { const q = i / 32 * 6.2832, l = M * .42 * suave(i / 60, i / 60 + .5, ra); linha([[Rz[0] + Math.cos(q) * 62 * e, Rz[1] + Math.sin(q) * 62 * e], [Rz[0] + Math.cos(q) * l, Rz[1] + Math.sin(q) * l]], i % 4 ? .8 : 1.5, i % 4 ? SEPIA : LACRE); } c2.restore();
      const rm = Math.atan2(F2[1] - P[1], F2[0] - P[0]) + Math.PI / 2; if (vel > .02) { let d = rm - rumoA; d = Math.atan2(Math.sin(d), Math.cos(d)); rumoA += d * (calmo ? 1 : .04); } c2.globalAlpha = a * .9; rosa(Rz[0], Rz[1], 60 * e, ra, rumoA, t);
      for (let i = 0; i < 46; i++) { const u = sorte(i + 1), q = bez(i % 2 ? IDA : VOLTA, .06 + .86 * sorte(i + 60)), X = naTela(c, q[0] + (u - .5) * .085, q[1] + (sorte(i + 120) - .5) * .05), d = Math.hypot(X[0] - P[0], X[1] - P[1]) / H; c2.globalAlpha = a * .62 * (1 - suave(.16, .52, d)) * suave(.05, .09, d); if (c2.globalAlpha > .01) onda(...X, e * (.75 + .4 * u), t, i); }
      c2.globalAlpha = a; const se = suave(.13, .22, g) * (1 - suave(.33, .40, g)); if (se > .01) serpente(...naTela(c, .222, .475), e * 1.05, se, t);
      c2.globalAlpha = a; torre(L[0] + 34 * e, L[1] + 4 * e, e * 1.05, suave(-.12, .03, g)); mata(B[0] - 44 * e, B[1] + 14 * e, e * 1.05, suave(.28, .42, g), t);
      pena(c, IDA, v.ida, LACRE, Math.max(3, 5.4 * e)); if (v.volta > 0) pena(c, VOLTA, v.volta, '#1a0c06', Math.max(2.6, 4.6 * e), 1);
      c2.globalAlpha = a; lacre(L[0], L[1], 11 * e, suave(-.06, .04, g)); lacre(B[0], B[1], 13 * e, suave(.37, .45, g));
      const dir = v.volta > 0 ? 1 : -1, vira = calmo ? 1 : Math.max(.12, Math.abs(1 - 2 * suave(.415, .485, g)) * (1 + .16 * Math.sin(Math.PI * suave(.48, .56, g)) + .06 * Math.sin(Math.PI * suave(.385, .418, g)))), some = 1; c2.save(); c2.globalAlpha = a * some; nau(P[0], P[1] - 20 * e, (g > .45 ? 1 : -1) * vira, e * (W < 700 ? 1.0 : 1.22), t, g > .45, vel); c2.restore();
      if (!calmo) for (let i = 0; i < 5; i++) { const k = t * .16 + i * 1.3, X = L[0] - 60 * e + Math.sin(k + i) * 85 * e + i * 14 * e, Y = L[1] - 62 * e + Math.cos(k * 1.3 + i * 2) * 22 * e, b = Math.sin(t * 6 + i * 2) * 3.4 * e; c2.globalAlpha = a * .8 * (1 - suave(.10, .24, g) * (1 - suave(.60, .68, g))); linha([[X - 8 * e, Y - b], [X - 3 * e, Y - 2 * e], [X, Y], [X + 3 * e, Y - 2 * e], [X + 8 * e, Y - b]], 1.5 * e, SEPIA); }
      c2.globalAlpha = a; faixa(L[0] + (W < 700 ? -26 : 78) * e, L[1] - 26 * e, 'Lisboa', suave(-.08, .06, g), W < 700 ? -1 : 1, t); faixa(B[0] + 40 * e, B[1] + 50 * e, 'Brasil', suave(.33, .45, g), 1, t); c2.globalAlpha = 1;
    }
    const f = G - NO.processo;
    if (f > .1 && !(vivas[NO.processo] && vivas[NO.processo].tem)) {
      const c = camera(NO.processo, G), t = suave(.42, .76, f), [x0, y0] = naTela(c, .165, .632), [x1] = naTela(c, .93, .632);
      c2.strokeStyle = '#b3121d'; c2.lineWidth = Math.max(3, W * .0032); c2.lineCap = 'round'; c2.beginPath();
      for (let i = 0; i <= 40 * t; i++) { const k = i / 40; c2.lineTo(mix(x0, x1, k), y0 + Math.sin(k * 9) * 2.2 - k * 4); } c2.stroke();
    }
  };

  /* ---------- fagulhas ---------- */
  const F = Array.from({ length: W < 700 ? 34 : 70 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random(), f: Math.random() * 9 }));
  const fagulhas = (t, forca, dt) => {
    if (forca < .02) return; c2.globalCompositeOperation = 'lighter';
    for (const p of F) {
      p.y -= dt * (.05 + p.s * .16); p.x += Math.sin(t * 1.4 + p.f) * dt * .035; if (p.y < -.03) { p.y = 1.03; p.x = Math.random(); }
      const b = forca * (.35 + .65 * Math.abs(Math.sin(t * 3 + p.f))) * lim(p.y * 3), r = .7 + p.s * 1.9;
      c2.fillStyle = `rgba(255,${120 + p.s * 90 | 0},50,${b})`; c2.beginPath(); c2.ellipse(p.x * W, p.y * H, r, r * 1.7, Math.sin(t + p.f), 0, 7); c2.fill();
      c2.fillStyle = `rgba(255,90,20,${b * .1})`; c2.beginPath(); c2.arc(p.x * W, p.y * H, r * 6, 0, 7); c2.fill();
    }
    c2.globalCompositeOperation = 'source-over';
  };

  /* ---------- laço ---------- */
  let G = null, antes = 0, ativa = -1, ponI = -1; const ponte = document.querySelector('#ponte');
  const alvo = () => cenaDe(lim((scrollY - topo) / (alto - H)) * TOTAL);
  filme.vai = (g) => irPara(g, 'instant');
  const irPara = (g, comp = 'smooth') => scrollTo({ top: filme.offsetTop + tempoDe(g) / TOTAL * (filme.offsetHeight - H), behavior: calmo ? 'auto' : comp });
  marcas.forEach((m, i) => m.addEventListener('click', (e) => { e.preventDefault(); para(); irPara(i ? i + .3 : 0, 'auto'); }));

  const pula = (d) => { para(); const k = Math.max(0, ativa) + d; if (k >= N) document.querySelector('#atalhos').scrollIntoView({ behavior: calmo ? 'auto' : 'smooth' }); else irPara(k > 0 ? k + .3 : 0, 'auto'); };
  document.querySelector('#ant').addEventListener('click', () => pula(-1)); document.querySelector('#prox').addEventListener('click', () => pula(1));
  addEventListener('keydown', (e) => { if (e.target.closest('input,select,dialog,#corredor') || filme.getBoundingClientRect().bottom < H * .6) return; const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pula(d); } });

  let nq = 0; // com a vela na tela, o filme descansa
  const passo = (ms) => {
    requestAnimationFrame(passo);
    const dt = Math.min(.05, (ms - antes) / 1000); antes = ms;
    { const y = topo - scrollY; if (y + alto < -50 || (y > H * 1.15 && nq++ > 12)) return; }
    const a = alvo(); G = G === null || calmo ? a : G + (a - G) * (1 - Math.exp(-dt * 7.5)); if (Math.abs(a - G) < 1e-4) G = a;
    const t = ms / 1000, i = Math.min(N - 1, Math.floor(G)), q = i < N - 1 ? lim((G - i - QUEIMA) / (1 - QUEIMA)) : 0;
    rato.x += ((rato.tx || .5) - .5 - rato.x) * dt * 3; rato.y += ((rato.ty || .5) - .5 - rato.y) * dt * 3;
    const vx = rato.mexeu ? rato.tx : (W < 700 ? .5 : .5 + Math.sin(t * .35) * .16), vy = rato.mexeu ? rato.ty : .36 + Math.sin(t * .5) * .05;
    rato.vx += (vx - rato.vx) * dt * 3.2; rato.vy += (vy - rato.vy) * dt * 3.2;

    if (armado && gl) {
      for (let k = 0; k < N; k++) if (!pedidos[k] && Math.abs(G - k) < 2.2 && nasceu && filme.getBoundingClientRect().top < H * 1.2) pede(k);
      cuida(G, t, dt);
      const poe = (k, s, un, dn, cn, an, pn, sn) => {
        const c = camera(s, G);
        gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, tex[s] ? tex[s].t : preto);
        gl.activeTexture(gl.TEXTURE2 + k); gl.bindTexture(gl.TEXTURE_2D, dep[s] ? dep[s].t : cinza);
        const ano = ANOS[PLANOS[s].img], L = k ? 'B' : 'A'; gl.activeTexture(gl.TEXTURE4 + k); gl.bindTexture(gl.TEXTURE_2D, anos[s] || preto);
        const ok = ano && anos[s] && dep[s], ret = W < H; gl.uniform4f(U['y' + L], ret ? .5 : ano ? ano[3] : 0, ret ? .27 : ano ? ano[4] : 0, ano ? ano[1] + (ret ? .38 : 0) : 0, ok ? suave(-.30, .02, G - s) : 0); gl.uniform4f(U['k' + L], ...(ano ? ano[2] : [0, 0, 0]), 1);
        gl.uniform4f(U[cn], c.x, c.y, c.z, c.w); gl.uniform1f(U[an], c.asp); gl.uniform1f(U[pn], dep[s] ? PLANOS[s].prof : 0); gl.uniform1f(U[sn], PLANOS[s].cor); gl.uniform1f(U['m' + L], vivas[s] && vivas[s].tem ? 0 : MOVE[PLANOS[s].img] || 0);
      };
      poe(0, i, 'A', 'dA', 'cA', 'aA', 'pA', 'sA'); poe(1, Math.min(i + 1, N - 1), 'B', 'dB', 'cB', 'aB', 'pB', 'sB');
      gl.uniform2f(U.res, tela.width, tela.height); gl.uniform2f(U.rato, rato.x * .5, rato.y * .4); gl.uniform2f(U.fogo, ...PLANOS[i].fogo);
      gl.uniform1f(U.queima, q); gl.uniform1f(U.tipo, calmo ? 8 : TROCA[i]); gl.uniform1f(U.tempo, calmo ? 1 : t % 600); gl.uniform1f(U.escuro, i === 0 ? 1 - suave(.0, .30, G) : 0);
      gl.uniform1f(U.acende, nasceu ? suave(0, 2200, ms - nasceu) : 0); gl.uniform2f(U.vela, rato.vx, rato.vy);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else document.querySelectorAll('#parado img').forEach((im, k) => { im.style.opacity = k === i ? 1 : k === i + 1 ? q : 0; });

    c2.setTransform(R, 0, 0, R, 0, 0); c2.clearRect(0, 0, W, H); desenhos(G);
    if (!calmo) fagulhas(t, Math.max(TROCA[i] ? 0 : Math.sin(q * Math.PI) * .9, i === 0 ? .35 : 0), dt);

    let at = -1;
    cenas.forEach((el, k) => {
      const g = G - k, v = (k === 0 ? 1 : suave(.0, .10, g)) * (k === N - 1 ? 1 : 1 - suave(.56, .67, g));
      el.style.opacity = v; el.style.visibility = v < .01 ? 'hidden' : 'visible';
      el.style.transform = `translate3d(0,${(g - .3) * (k ? -46 : -30)}px,0)`;
      el.classList.toggle('viva', v > .25); el.classList.toggle('vai', k < N - 1 && g > .55); if (g > -.12) at = k;
    });
    { const f = G - i, po = i < N - 1 ? suave(.66, .69, f) * (1 - suave(.93, .995, f)) : 0; if (i !== ponI) { ponI = i; { const ps = (PONTE[i] || '').split(' '); ponte.innerHTML = ps.map((p, n) => `<span style="--i:${n}">${p}</span>`).join(' '); ponte.style.setProperty('--n', ps.length); } } ponte.style.opacity = po; ponte.style.visibility = po < .01 ? 'hidden' : 'visible'; ponte.style.setProperty('--k', (f - .84).toFixed(3)); ponte.style.setProperty('--e', calmo ? 1 : lim((f - .665) / .145).toFixed(3)); }
    if (at !== ativa) { ativa = at; document.querySelector('#ant').disabled = at < 1; document.querySelector('#conta').textContent = `${at + 1} de ${N}`; marcas.forEach((m, k) => m.toggleAttribute('aria-current', k === at)); }
    document.querySelector('#convite').classList.toggle('sai', G > .12);
    document.querySelector('#regua i').style.transform = `scaleX(${lim(G / (N - .16))})`;
  };
  requestAnimationFrame(passo);

  /* ---------- assistir: a página rola sozinha ---------- */
  const bt = document.querySelector('#tocar'); let toca = false, y = 0, ult = 0, va = 0;
  /* ritmo de leitura: com o texto inteiro na tela o filme vai devagar, conforme o número de palavras; entre um texto e outro ele anda */
  /* o filme acompanha a narração: cada texto fica na tela até a fala dele acabar; entre uma fala e outra, a passagem anda no ritmo dela */
  const DUR = [8.64,4.4,13.84,15.52,17.28,14.72,13.28,18.88,13.52,14.16,14.64], FOLGA = .7, PASSA = 3.8, vsec = document.querySelector('#vela'); let nv = -1, vt = 0, yFim = 0;
  const yDe = (g) => filme.offsetTop + tempoDe(g) / TOTAL * (filme.offsetHeight - H);
  const trecho = (y) => {
    if (y < filme.offsetTop) { const h = vsec.offsetHeight - H, p = h > 4 ? (y - vsec.offsetTop) / h : -1; return p >= .37 && p < .62 ? [0, vsec.offsetTop + .62 * h] : p >= .90 && p < 1 ? [1, vsec.offsetTop + h] : null; }
    const g = cenaDe(lim((y - filme.offsetTop) / (filme.offsetHeight - H)) * TOTAL), i = Math.min(N - 1, Math.floor(g)), q = g - i, f = i === N - 1 ? .838 : .57; return q >= (i ? .07 : 0) && q < f ? [i + 2, yDe(i + f)] : null;
  };
  const anda = (ms) => {
    if (!toca) return; const dt = Math.min(.25, (ms - ult) / 1000); ult = ms;
    const T = trecho(y), g = cenaDe(lim((y - filme.offsetTop) / (filme.offsetHeight - H)) * TOTAL); let vel = y < filme.offsetTop ? H * .5 : .5 / PASSA * PESO[Math.min(8, Math.floor(g))] / TOTAL * (filme.offsetHeight - H), teto = Infinity;
    if (T) {
      if (T[0] !== nv) { nv = T[0]; vt = 0; }
      if (vt < DUR[nv]) { const s = window.__som?.fala(nv, vt) ?? null; if (s === null) vt += dt; else if (s !== 'espera') vt = s; } else vt += dt;
      const falta = DUR[nv] + FOLGA - vt; if (falta > 0) { vel = Math.max(0, T[1] - y) / (falta + .15); teto = T[1] - 1; } yFim = y;
    }
    va += (vel - va) * (1 - Math.exp(-dt * 3.2)); y = Math.max(y, Math.min(teto, y + va * dt)); scrollTo({ top: y, behavior: 'instant' });
    if (y >= filme.offsetTop + filme.offsetHeight - H - 1) return para(); requestAnimationFrame(anda);
  };
  const pz = document.querySelector('#pausa');
  function para() { toca = false; const acabou = y >= filme.offsetTop + filme.offsetHeight - H - 2, nome = acabou ? 'Assistir' : 'Continuar'; pz.querySelector('span').textContent = nome; document.documentElement.classList.add('pausado'); window.__som?.calaVoz(); if (vt < DUR[nv]) vt = Math.max(0, vt - .25); document.documentElement.classList.remove('tocando'); bt.classList.remove('toca'); bt.querySelector('span').textContent = nome; }
  const toque = () => { if (toca) return para(); toca = true; pz.querySelector('span').textContent = 'Pausar'; document.documentElement.classList.remove('pausado'); document.documentElement.classList.add('tocando'); if (alvo() > N - .3) scrollTo({ top: filme.offsetTop, behavior: 'instant' }); y = scrollY; va = 0; if (vt >= (DUR[nv] || 0) && y < yFim - 20) nv = -1; ult = performance.now(); bt.classList.add('toca'); bt.querySelector('span').textContent = 'Pausar'; requestAnimationFrame(anda); };
  bt.addEventListener('click', toque); document.querySelector('#tocar2').addEventListener('click', toque); pz.addEventListener('click', toque);
  for (const e of ['wheel', 'touchmove']) addEventListener(e, () => toca && para(), { passive: true }); /* arrastar o dedo para; tocar num botão não */
  addEventListener('keydown', (e) => toca && /Arrow|Page|Home|End|Escape/.test(e.key) && para());

  window.__filme = { vivas, estado: () => ({ G, p: PLANOS.map((p, i) => p.p ? lim(p.p(G - i)) : lim(G - i)), vis: filme.getBoundingClientRect().top < H * .45 && filme.getBoundingClientRect().bottom > H * .55, toca, fala: [nv, +vt.toFixed(2)], viagem: viagem(G - NO.cantino) }), irPara: (g) => { G = g; irPara(g, 'instant'); } };
})();
