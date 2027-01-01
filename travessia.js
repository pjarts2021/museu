/* Travessia entre as salas. Cada túnel tem o tema da sala seguinte: 1 cárcere, 2 casa colonial, 3 mina de ouro, 4 nichos de velas,
   5 muro que racha e deixa a luz entrar, 6 arquivo, 7 biblioteca. a câmera entra pela foto de uma sala, cruza uma porta de pedra em arco e chega à sala seguinte.
   Cada foto tem um mapa de profundidade; a porta é calculada em 3D no próprio shader. */
window.criaTravessia = (tela, nomes) => {
  const gl = location.protocol !== 'file:' && tela.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return null;
  /* cada túnel leva só o relevo do próprio tema: prepara mais rápido */
  gl.getExtension('EXT_shader_texture_lod');
  const F = (tema) => enxuga(tema, F_(tema)), enxuga = (k, x) => { const i = x.indexOf('  float cava(vec2'), j = x.indexOf('  /* anda pelo relevo'); let L = x.slice(i, j).split('\n'); const meu = (l) => { const m = l.match(/^    if\(((?:eh\(\d\.\)(?:\|\|)?)+)\)\{/); return !m || m[1].includes(`eh(${k}.)`); }; if (k < 6) { const f = L.findIndex((l) => l.startsWith('    float al=')); L = [...L.slice(0, f), '    return 0.;}', '']; } return x.slice(0, i) + L.filter(meu).join('\n') + x.slice(j); };
  const F_ = (tema) => `#extension GL_EXT_shader_texture_lod : enable
precision highp float;
#define te ${tema}.
#define eh(x) (te==x)
varying vec2 v;uniform sampler2D A,B,dA,dB,pe,pn,ch,cn,pd,mx,mn,pc,pm;uniform float aA,aB,t,T,sa;uniform vec2 rato,res;
  float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float ss(float a,float b,float x){return smoothstep(a,b,x);}
  /* andar dentro da foto: o que está perto cresce mais depressa */
  float gFo=0.;
  vec3 sala(sampler2D i,sampler2D d,float asp,vec2 s,float anda){vec2 tam=(sa>asp?vec2(1.,asp/sa):vec2(sa/asp,1.))/1.12;vec2 o=s*tam,q=o;float z=.5;
    for(int k=0;k<8;k++){z=mix(z,texture2D(d,clamp(q+.5,.003,.997)).r,.7);q=o/(1.+anda*(.16+1.25*z))-rato*tam*.055*(z-.35);}
    vec3 c=texture2D(i,clamp(q+.5,.003,.997)).rgb,c0=c;float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l)*vec3(1.05,1.,.92),c,.86);c=mix(c,c*c*(3.-2.*c),.35);return mix(c0,c*mix(.80,1.08,z),gFo);}
  const float CH=-1.15,MO=.30,ESP=3.9;
  float arco(vec2 p){if(p.y>MO)return length(p-vec2(0.,MO))-1.;return max(abs(p.x)-1.,CH-p.y);}
  float fb(vec2 p){return n(p)*.55+n(p*2.1+7.)*.28+n(p*4.3+3.)*.17;}
  /* cantaria: fiadas desencontradas, cada pedra com cor, giro e brilho próprios; devolve distância à junta e o lado do chanfro */
  vec4 bloco(vec2 q,vec2 tm){float ro=floor(q.y/tm.y);q.x+=tm.x*(.5*mod(ro,2.)+.22*(h(vec2(ro,3.))-.5));vec2 id=vec2(floor(q.x/tm.x),ro),f=q-id*tm-tm*.5,d=tm*.5-abs(f);float w=.034*(n(q*3.4)-.5)+.014*(n(q*11.)-.5)+.007*(n(q*37.)-.5);
    vec2 g=d.x<d.y?vec2(sign(f.x),0.):vec2(0.,sign(f.y));return vec4(min(d.x,d.y)+w,g,h(id+.5));}
  vec3 fA,fB,fC,fD,fE=vec3(0.),cFim,corT;float gT; // tochas e luz da próxima sala
  float brasa(float k){return .86+.14*n(vec2(T*5.+k*9.,k))+.10*sin(T*(11.+k*3.))*.4;}
  #define PL(k) (.11+.26*(k))
  float lig(float k){float x=t-(.20+.085*k);return x<0.?0.:ss(0.,.022,x)*(1.+1.9*exp(-x*30.))*(1.-.35*ss(.02,.0,abs(x-.045)));}
  float gK=1.,gF=0.,gV=1.;vec2 gG=vec2(0.);
  vec3 luz(vec3 P,vec3 N,vec3 V,float ru,float esp,float dentro){vec3 s=vec3(0.);
    for(int i=0;i<${tema === 3 ? 6 : 5};i++){vec3 L=i==0?fA:i==1?fB:i==2?fC:i==3?fD:i==4?vec3(0.,.05,gT+ESP+.25):fE;vec3 c=i<4?corT*brasa(float(i))*(eh(3.)?.30*lig(float(i)):i<2?.27:.32):i==4?cFim*1.5:corT*.34;float on=eh(3.)?(i<4?max(dentro,.25):1.-dentro):i<2?1.-dentro:dentro;if(i==4)on=mix(.12,1.,dentro);
      vec3 l=L-P;float d2=dot(l,l);l/=sqrt(d2);float nl=max((dot(N,l)+.12)/1.12,0.);vec3 H=normalize(l+V);float nh=max(dot(N,H),0.),a=ru*ru,dn=nh*nh*(a*a-1.)+1.;float fr=1.+3.5*pow(1.-max(dot(H,l),0.),5.);s+=c*on*(i<4?gK:mix(1.,gK,.35))*nl/(d2*(1.+.30*d2)+.075)*(1.+esp*fr*a*a/(dn*dn)*.42);}
    return s;}
  vec3 gC=vec3(0.),gM=vec3(0.,1.,0.),gP=vec3(0.),gE=vec3(0.);float gR=.8,gS=0.,gA=1.,gN=0.,gL=0.;
  void pedra(sampler2D tc,sampler2D tn,vec2 q,vec2 tm,vec3 P,vec3 Tg,vec3 Bt,vec3 N,vec3 V,float ru,float esp,float ao,float dentro,vec3 tom){
    vec4 b=bloco(q,tm);vec2 u=q*.62+vec2(b.w*7.3,fract(b.w*13.)*5.);if(b.w>.5)u=vec2(u.y,-u.x);vec3 c=texture2D(tc,u).rgb,nm=texture2D(tn,u).rgb*2.-1.;if(b.w>.5)nm.xy=vec2(-nm.y,nm.x);
    float lum=dot(c,vec3(.3,.59,.11));c=mix(vec3(lum),c,.8)*tom*mix(.58,1.22,b.w)*mix(vec3(1.),vec3(1.10,.96,.80),fract(b.w*31.));float man=fb(q*1.3+4.),mf=fb(q*5.+b.w*9.);c*=mix(.62,1.12,ss(.25,.7,man));c*=mix(1.,.72,ss(.55,.8,mf)*.7);
    float ju=ss(-.002,.013,b.x),ch=ss(.050,.006,b.x)*ss(-.004,.010,b.x);ju=mix(ju,1.,.62*ss(.42,.66,fb(q*2.3+9.)));c=mix(dot(c,vec3(.33))*vec3(.62,.55,.46)*(.7+.6*n(q*60.)),c,ju);
    {float a1=n(q*62.),a2=n(q*150.);c*=1.+(a1-.5)*.34+(a2-.5)*.30;c*=1.-.16*ss(.26,.16,n(q*34.+b.w*9.));}float um=ss(.52,.74,fb(vec2(q.x*2.6,q.y*.55)+21.))*(1.-dot(Tg,vec3(0.,0.,0.)));c*=1.-.36*um;ru=mix(ru,.34,um*.75);esp+=um*1.2;
    
    vec3 M=normalize(N+Tg*(nm.x*.62*gV+gG.x)+Bt*(nm.y*.62*gV+gG.y));{float su=ss(.45,.75,mf*.6+fb(q*3.1+17.)*.4)+.8*ss(.035,.0,b.x);c*=mix(vec3(1.),vec3(.50,.44,.37),clamp(su,0.,1.)*.75);ru=clamp(ru+.34*su-.30*ss(.5,.7,fb(q*7.+3.))+(1.-ju)*.3,.12,1.);}
    gC=c;gM=M;gP=P;gR=ru;gS=esp*ju;gA=ao*mix(.46,1.,ss(-.006,.040,b.x));gN=dentro;gL=1.;}
  /* relevo: quanto cada ponto está para dentro da parede, 0 na face e 1 no fundo */
  #define DEP (eh(1.)?.075:eh(4.)?.060:eh(2.)?.030:eh(3.)?.110:eh(5.)?.120:.125)
  /* mina: rocha fotografada; cn guarda oclusao, rugosidade e displace da mesma pedra */
  #define RE (eh(1.)?.58:eh(2.)?.47:eh(4.)?.42:eh(5.)?.60:.40)
  #ifdef GL_EXT_shader_texture_lod
  #define DI(u) (1.-texture2DLodEXT(pd,u,0.).b)
  #else
  #define DI(u) (1.-texture2D(pd,u).b)
  #endif
  vec2 esp_(vec2 q,float lado){return vec2(q.x,lado>.5?6.0416-q.y:q.y);}
  vec2 UV(vec2 q,float lado){return esp_(q,lado)*vec2(RE,-RE);}
  float cavaB(vec2 q,vec2 tm){vec4 b=bloco(q,tm);return mix(1.,.46*b.w+.26*(1.-n(q*8.+b.w*9.)),ss(-.004,.036,b.x));}
  float cava(vec2 q,float den,float lado,float arcoP){
    if(arcoP>.5)return eh(3.)||te>5.5?0.:cavaB(q,vec2(.42,.66))*.8;
    float rib=abs(fract(q.x/1.25)-.5)*1.25,nr=den*ss(.17,.155,rib);
    if(eh(1.)||eh(4.)){float d=DI(UV(q,lado));if(eh(4.)){vec2 g=vec2((fract(q.x/.62)-.5)*.62,q.y-.98);float a=g.y>.10?length(g-vec2(0.,.10))-.115:max(abs(g.x)-.115,-.13-g.y);d=mix(.05,d,max(ss(.030,.040,a),1.-step(.5,den)));}return d;}
    if(eh(2.)){if(q.y<1.&&den>.5)return 0.;return DI(UV(q,lado));}
    if(eh(3.)){return nr>.99?0.:mix(.10+.90*DI(UV(q,lado)),0.,nr);}
    if(eh(5.)){if(den<.5)return .1;vec2 j=vec2((fract(q.x/1.25)-.5)*1.25,q.y-1.02);float a=j.y>.34?length(j-vec2(0.,.34))-.30:max(abs(j.x)-.30,-.52-j.y);return a<0.?ss(.0,-.012,a):.14*ss(.068,.078,a);}
    float al=eh(6.)?.36:.40;float y=q.y-.10,fi=floor(y/al),fy=y-fi*al-.030,hu=al-.030;
    if(q.y>2.62||y<0.||den<.5)return .16*ss(.196,.208,abs(fract(q.x/.42)-.5)*.42);
    if(fy<0.||nr>.5)return 0.;
    if(eh(7.)){float x=q.x/.050+3.*h(vec2(fi,lado)),i=floor(x),f=x-i,m=h(vec2(i,fi+lado*31.)),hb=hu*(.68+.26*h(vec2(i+4.,fi+lado*13.)));float cx=(clamp(f+(m-.5)*.10*(fy/hu-.5),0.,1.)-.5)*2.;return fy>hb?1.:.22+.26*fract(m*17.)+.26*cx*cx;}
    float x=q.x/.30+h(vec2(fi,lado+2.)),i=floor(x),cx=(x-i-.5)*2.,m=h(vec2(i,fi+lado*21.));if(m>.66)return mix(.60,.10,ss(.0,.06,min(1.-abs(cx),min(fy,hu-fy)/.15)));float hb=hu*(.55+.35*h(vec2(i+5.,fi)));return fy>hb?1.:.24+.20*fract(m*13.)+.22*cx*cx*cx*cx+.05*n(vec2(m*9.,fy*46.));}
  /* anda pelo relevo na direção do olhar e depois na direção da luz */
  void relevo(inout vec2 q,inout vec3 P,vec3 Tg,vec3 Bt,vec3 N,vec3 V,float den,float lado,float arcoP){
    vec3 vt=vec3(dot(V,Tg),dot(V,Bt),max(dot(V,N),.26));vec2 st=-vt.xy/vt.z*DEP;float z=0.,za=0.,ach=0.;
    for(int i=0;i<17;i++){float m=ach>.5?(za+z)*.5:z,c=cava(q+st*m,den,lado,arcoP);if(ach<.5){if(c<=z){ach=1.;if(z<.001)break;}else{za=z;z+=.0834;}}else{if(c<=m)z=m;else za=m;ach+=1.;if(ach>4.5)break;}}z=min(z,1.);vec2 dq=st*z;q+=dq;P+=Tg*dq.x+Bt*dq.y-N*DEP*z;gF=z;gV=mix(.35,1.,ss(.05,.40,dot(V,N)));{float e_=.0045+.0022*length(P),c0=cava(q,den,lado,arcoP);gG=vec2(cava(q+vec2(e_,0.),den,lado,arcoP)-c0,cava(q+vec2(0.,e_),den,lado,arcoP)-c0)*DEP/e_;gG*=min(1.,.85/max(length(gG),1e-4));}
    if(!eh(2.)&&!eh(5.)){vec3 L=eh(3.)?(den<.5?fE:P.z-gT<ESP*.24?fA:P.z-gT<ESP*.5?fB:P.z-gT<ESP*.76?fC:fD):den<.5?(P.x<0.?fA:fB):P.x<0.?fC:fD;L-=P;vec3 l=vec3(dot(L,Tg),dot(L,Bt),dot(L,N));if(l.z>.0){vec2 sl=l.xy/max(l.z,.20)*DEP;float so=0.;for(int i=1;i<6;i++){float u=float(i)*.17*max(z,.18);float w=z-u;if(w<0.)break;so=max(so,(w-cava(q+sl*u,den,lado,arcoP))/(.10+u*.7));}gK=1.-.80*ss(.0,.8,so);}}
  }

  vec3 gW=vec3(0.,0.,1.);
  vec3 madeira(vec2 q,float k){vec2 u=eh(3.)?vec2(q.y*1.7+k*.37,-q.x*1.05+k*.61):vec2(q.y*.95+k*.3,-q.x*1.5+k*.61);vec3 c=texture2D(mx,u).rgb;gW=texture2D(mn,u).rgb*2.-1.;c*=eh(3.)?c*vec3(1.65,1.22,.86):mix(vec3(1.),c,.55)*vec3(1.05,1.02,1.);return c*(.80+.4*n(vec2(k*7.,q.x*.8)));}
  /* parede fotografada: cor, oclusao, rugosidade e normal da mesma peca */
  vec3 fM;float fO,fR;vec3 foto(vec2 q,float lado,vec3 Tg,vec3 Bt,vec3 N,float f){vec2 u=UV(q,lado);vec3 nm=texture2D(pn,u).rgb*2.-1.,o=texture2D(pd,u).rgb,c=texture2D(pe,u).rgb;fO=o.r;fR=o.g;fM=normalize(N*max(nm.z,.25)+(Tg*nm.x+Bt*nm.y*(lado>.5?-1.:1.))*f*mix(.55,1.,gV));return c*mix(vec3(1.),c,.72);}
  /* chama: base azul, miolo escuro junto do pavio, corpo claro e ponta que ondula; p parte do pavio */
  vec3 fogo(vec2 p,float H,float k){p/=H;float y=p.y;p.x+=(.42*(n(vec2(T*2.1+k*5.,y*1.3-T*2.3))-.5)+.10*sin(T*1.3+k*2.))*max(y,0.)*max(y,0.);float w=.30*pow(clamp(y+.03,0.,1.),.50)*pow(clamp(1.-y,0.,1.),.80);float d=abs(p.x)/max(w,.004),b=ss(1.,.30,d)*step(-.03,y)*step(y,1.);
    vec3 c=mix(vec3(1.,.84,.54),vec3(1.,.50,.15),clamp(ss(.45,1.,y)*.8+.45*d*d,0.,1.));c*=mix(.38,1.,ss(.04,.34,y+.30*d));c=c*b*1.9+vec3(.05,.13,.55)*ss(.20,.0,y)*ss(1.25,.6,d)*step(-.03,y)*.55;return c+vec3(1.,.46,.14)*.20*exp(-length((p-vec2(0.,.42))*vec2(1.5,1.))*3.2);}
  /* cera: a luz da chama entra pelo topo e vai sumindo para baixo; borda derretida, escorridos e pavio */
  vec4 cera(vec2 p,float R,float Hc,float H,float k,float a){float es=n(vec2(p.x/R*2.3+k*7.,p.y/R*.35+k)),y0=.10*R*sin(p.x/R*2.2+k*3.)+.16*R*(n(vec2(p.x/R*3.,k*9.))-.5),rr=R*(.93+.12*ss(.35,.8,es)+.10*n(vec2(sign(p.x)*3.+k,p.y/R*.9)));
    float m=ss(a,-a,max(abs(p.x)-rr,max(p.y-y0,-p.y-Hc))),nx=clamp(p.x/rr,-1.,1.),pr=exp(min(p.y-y0,0.)/(R*2.5));vec3 c=mix(vec3(.20,.105,.045),vec3(1.05,.60,.24),pr)*mix(1.,.55,nx*nx)*(.80+.35*es);c+=vec3(1.,.80,.52)*(.5*pr+.08)*ss(.20,.0,abs(nx+.45-.15*es));c+=vec3(1.,.70,.34)*.55*ss(.16*R,.0,abs(p.y-y0+.10*R));c*=mix(.55,1.,ss(-Hc,-Hc+R*.9,p.y));
    vec2 w=p;w.x+=.10*H*p.y/H*p.y/H*4.;float pv=ss(a,-a,max(abs(w.x)-.028*H,max(p.y-.24*H,-p.y+y0-.02*R)));c=mix(c,mix(vec3(.030,.018,.010),vec3(1.,.34,.06),ss(.15*H,.24*H,p.y)),pv);return vec4(c,max(m,pv));}
  float seg(vec2 p,vec2 a,vec2 b,float e){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.))-e;}
  /* castical de ferro batido preso na parede: lado 0 de frente, -1 ou 1 de perfil */
  vec3 castical(vec3 c,vec3 d,vec3 L,float k,float lado){if(L.z<.14)return c;vec2 p=(d.xy/d.z-L.xy/L.z)*L.z;p.y+=.045;if(abs(p.x)>.30||p.y<-.55||p.y>.30)return c;const float R=.027,Hc=.135,H=.125;float a=1.3/res.y*L.z;vec2 b=p+vec2(0.,Hc);
    c*=1.-.62*ss(.17,.0,length((b-vec2(lado*.09,-.10))*vec2(1.,.62)));
    float e;if(abs(lado)<.5){float pl=max(abs(b.x)-.030*(1.-.35*ss(.05,.12,abs(b.y+.055))),abs(b.y+.055)-.125);e=min(pl,seg(b,vec2(0.,-.006),vec2(0.,-.075),.009));e=min(e,abs(length(vec2(abs(b.x)-.040,b.y+.066))-.021)-.0045);}
    else{vec2 g=vec2(b.x*lado,b.y);e=min(seg(g,vec2(0.,-.008),vec2(.022,-.060),.0065),seg(g,vec2(.022,-.060),vec2(.080,-.074),.0065));e=min(e,seg(g,vec2(.080,-.074),vec2(.150,-.030),.0065));e=min(e,abs(length(g-vec2(.066,-.040))-.022)-.0042);e=min(e,max(abs(g.x-.152)-.008,abs(g.y+.045)-.115));}
    float pt_=max(abs(b.x)-.062,abs(b.y-.10*b.x*b.x/.06)-.0052),cp=max(abs(b.x)-.034*(1.+b.y*9.),abs(b.y+.012)-.014);float ferro=min(e,min(pt_,cp));float am=ss(a,-a,ferro);
    float tre=.90+.16*n(vec2(T*6.,k*9.));vec3 m=vec3(.050,.034,.024)*(.55+.9*n(b*190.))*(.6+.8*n(b*46.+k));m+=vec3(1.,.50,.17)*tre*(.42*ss(-.003,.005,b.y)*ss(.070,.02,abs(b.x))+.085*ss(.0065,.001,-ferro)*exp(-length(b)*9.));m=mix(m,m*vec3(1.35,.72,.45),ss(.5,.72,n(b*70.+4.)));
    c=mix(c,m,am);vec4 v=cera(p,R,Hc-.004,H,k,a);c=mix(c,v.rgb*tre,v.a);vec3 fg_=fogo(p-vec2(0.,.010),H,k);return c*(1.-.55*min(fg_.r,1.))+fg_;}
  /* nicho cavado na pedra: fundo, lados, peitoril e a vela de verdade la dentro */
  float nar(vec2 g){return g.y>.10?length(g-vec2(0.,.10))-.115:max(abs(g.x)-.115,-.13-g.y);}
  /* a vela fica na boca do nicho e e cruzada pelo raio de verdade: some atras da borda quando vista de lado */
  vec3 nicho(vec2 g,vec3 dl,float k,float px){const float ND=.26,VZ=.036,VY=-.022;float dz=max(dl.z,.09);vec2 st=dl.xy/dz;float z0=0.,z1=ND;if(nar(g+st*ND)>0.){for(int i=0;i<10;i++){float m=(z0+z1)*.5;if(nar(g+st*m)>0.)z1=m;else z0=m;}}
    float fun=step(ND-.001,z1);vec2 h2=g+st*z1,e=vec2(.004,0.);vec2 gr=-normalize(vec2(nar(h2+e)-nar(h2-e),nar(h2+e.yx)-nar(h2-e.yx))+1e-5);vec3 No=mix(vec3(gr,0.),vec3(0.,0.,-1.),fun);
    vec2 u=fun>.5?h2:abs(gr.y)>.7?vec2(h2.x,z1):vec2(z1,h2.y);u+=vec2(k*1.7,k*.9);float g1=fb(u*17.),g2=n(u*vec2(38.,120.)),g3=n(u*170.);No=normalize(No+(fun>.5?vec3(g1-.5,g2-.5,0.):vec3(0.,g2-.5,g1-.5))*.9);
    vec3 X=vec3(h2,z1),l=vec3(.004*sin(T*3.+k),VY+.045,VZ)-X;float tr=.84+.18*n(vec2(T*4.+k*9.,k)),d2=dot(l,l);l/=sqrt(d2);vec3 al=vec3(.40,.305,.205)*(.35+.9*g1)*(.72+.36*g2)*(.80+.4*g3);
    float can=fun>.5?-nar(h2):ND-z1;al*=mix(.22,1.,ss(0.,.055,can));al*=1.-.75*ss(.06,.20,h2.y)*ss(.10,.0,abs(h2.x)+.25*z1);
    vec3 c=al*(vec3(1.,.47,.15)*tr*max(dot(No,l)*.80+.20,0.)*.058/(d2+.0085)+.010);
    if(fun<.5&&gr.y>.7){float s_=length(vec2(h2.x,z1-VZ));c*=mix(.16,1.,ss(.020,.052,s_));vec3 cr=vec3(.62,.34,.13)*tr*(.5+.5*g1);c=mix(c,cr,ss(.036,.030,s_+.012*(g1-.5)));}
    vec2 hd=vec2(st.x,1.);float sv=(-g.x*hd.x+VZ)/dot(hd,hd);vec2 pt=vec2(g.x+hd.x*sv,sv-VZ);float lt=dot(pt,vec2(1.,-hd.x))/length(hd);vec2 q=vec2(lt,g.y+st.y*sv-VY);
    if(sv>0.&&sv<z1+.02){const float R=.022,H=.082;vec4 v=cera(q,R,.106,H,k,max(px,.0012));c=mix(c,v.rgb*vec3(1.35,.92,.55)*tr,v.a);vec3 fg_=fogo(q-vec2(0.,.007),H,k);c=c*(1.-.6*min(fg_.r,1.))+fg_*1.35;}return c;}
  /* q.x corre ao longo do túnel, q.y sobe do chão pela parede e pelo arco */
  void casca(vec2 q,vec3 P,vec3 Tg,vec3 Bt,vec3 N,vec3 V,float ao,float den,float lado,float e){
    float rib=abs(fract(q.x/1.25)-.5)*1.25,nr=den*ss(.17,.155,rib);
    if(eh(1.)||eh(4.)){vec3 c1=foto(q,lado,Tg,Bt,N,1.)*(eh(1.)?vec3(2.05,1.86,1.66):vec3(1.10,.98,.82));vec2 qm=esp_(q,lado);float u1=ss(.52,.74,fb(qm*vec2(1.6,.5)+21.));c1*=mix(.66,1.12,fb(qm*.9+3.))*(1.-.36*u1);gC=c1;gM=fM;gP=P;gR=clamp(fR-.32*u1,.28,1.);gS=.6+.8*u1;gA=ao*mix(.30,1.,fO);gN=den;gL=1.;gE+=c1*vec3(.030,.026,.021)*fO;
      if(eh(4.)){vec2 g=vec2((fract(q.x/.62)-.5)*.62,q.y-.98);float id=floor(q.x/.62)+lado*17.,ar_=nar(g),tr=.84+.18*n(vec2(T*4.+id*9.,id));float fu=ss(.0015,-.0015,ar_)*step(.5,den);
        float bx=ss(-.02,.10,-g.y-.10),mo=ss(.034,.030,ar_)*step(0.,ar_)*step(.5,den);gC*=1.+.30*mo;gC*=1.-.70*ss(.007,.0,abs(ar_-.036))*step(.5,den);gE+=gC*vec3(1.,.50,.17)*tr*1.1*ss(.016,.0,ar_)*mo*exp(-length(g-vec2(0.,.02))*7.)*(.5+.9*n(q*60.));gE+=gC*vec3(1.,.52,.19)*tr*den*(.34*exp(-max(ar_,0.)*11.)+.20*exp(-length(g*vec2(.8,1.)-vec2(0.,-.15))*4.5)*bx)*(.55+.45*gM.y+.25);
        gR=mix(gR,.5,ss(.02,.0,ar_)*den);gM=normalize(gM+den*ss(.016,.0,ar_)*step(0.,ar_)*-(Tg*sign(g.x)*step(.09,abs(g.x))+Bt*sign(g.y)*.7)*.7);
        if(fu>.001){vec3 dl=-vec3(dot(V,Tg),dot(V,Bt),dot(V,N));dl.z=-dl.z;dl.z=abs(dot(V,N));vec3 fd=nicho(g,dl,id,1.2/res.y*length(P));gC*=1.-fu;gE=mix(gE,fd,fu);}}
      return;}
    vec3 c,M=N;float ru=.8,esp=.6;vec3 em=vec3(0.);
    if(eh(2.)){ /* cal e azulejo; a sombra da folhagem se mexe com o vento */
      vec2 qc=esp_(q,lado);c=foto(q,lado,Tg,Bt,N,1.)*vec3(1.95,1.78,1.50);c*=mix(.74,1.10,fb(qc*1.1))*mix(1.,.66,ss(.55,.78,fb(vec2(qc.x*3.1,qc.y*.6)+15.)));ru=fR;float tq=0.;
      if(q.y<1.0&&den>.5){vec2 a=q/.142,i=floor(a),f=fract(a)-.5;float o=h(i+lado*5.);vec2 p=abs(f);float az=max(ss(.030,.012,abs(length(p-.5)-.27)),ss(.028,.010,abs(length(p)-.13)));az=max(az,ss(.030,.010,abs(p.x-p.y))*ss(.13,.17,length(p))*ss(.40,.36,length(p)));az=max(az,ss(.055,.035,length(p-vec2(.24,.0)))+ss(.055,.035,length(p-vec2(.0,.24))));float ag=.70+.5*n(a*7.);vec3 z=mix(vec3(.74,.71,.62)*(.88+.2*o),vec3(.045,.105,.36),clamp(az*ag*1.15,0.,1.));if(q.y>.86)z=mix(z,vec3(.035,.075,.34),ss(.86,.875,q.y)*ss(.995,.98,q.y)*.85);float ju=ss(.5,.482,max(p.x,p.y));float qb=step(.955,o);z=mix(mix(vec3(.40,.34,.27),c*.8,qb),z,ju*(1.-qb));c=z;M=normalize(N+Tg*f.x*.07*o+Bt*f.y*.07*(1.-o));ru=mix(.8,.17,ju*(1.-qb));esp=2.;tq=1.;}
      else{M=fM;ao*=mix(.45,1.,fO);}
      vec2 j=vec2((fract(q.x/1.3+.1)-.5)*1.3+(q.y-1.)*.25,q.y-1.02);float jan=ss(.03,-.03,max(abs(j.x)-.30,abs(j.y)-.44))*step(.5,den)*step(lado,.5);float br=.12*sin(T*.9)+.06*sin(T*2.1+1.);vec2 r=mat2(.82,.57,-.57,.82)*(q+vec2(br*.35,br*.12));float fo=ss(.44,.56,n(r*vec2(3.,15.)+vec2(T*.12,0.)))*ss(.30,.52,n(r*2.3+4.));jan*=mix(1.,.12,fo);em+=c*vec3(1.,.86,.66)*jan*1.25;em+=c*vec3(.225,.212,.172)*(1.35-.35*den);}
    else if(eh(3.)){ /* galeria escavada, escoras de madeira e veio de ouro */
      vec2 qr=esp_(q,lado),q3=qr;c=foto(q,lado,Tg,Bt,N,1.);
      float um=ss(.50,.72,fb(qr*vec2(1.3,.6)+21.));c*=vec3(1.75,1.62,1.46)*mix(.72,1.15,fb(qr*.9+3.));c*=1.-.38*um;M=fM;
      ao*=mix(mix(.34,1.,fO),1.,nr);ru=clamp(fR-.30*um,.30,1.);esp=.7+.5*um;em+=c*vec3(.105,.086,.068)*fO*(1.-nr);
      if(nr>.01){float ce_=(rib-.0)/.16;vec3 w=madeira(vec2(qr.y,gF>.012?gF*.11+1.3:q.x),floor(q.x/1.25));c=mix(c,w*1.25*(1.-.80*ss(.02,.30,gF)),nr);M=normalize(mix(M,N*gW.z+Tg*gW.x*.9+Bt*gW.y*.9+Tg*sign(fract(q.x/1.25)-.5)*max(pow(ce_,6.)*.7,step(.012,gF)*1.6),nr));ru=mix(ru,.62,nr);esp=mix(esp,.7,nr);em+=c*vec3(.05,.04,.03)*nr;}
      ao*=mix(ss(.155,.32,rib)*.55+.45,1.,nr);}
    else if(eh(5.)){ /* corredor de janelas fechadas que se abrem à passagem e deixam o dia entrar */
      c=foto(q,lado,Tg,Bt,N,1.)*vec3(1.45,1.34,1.16)*mix(.70,1.08,fb(q*1.3+lado*4.));c*=mix(1.,.62,ss(.52,.75,fb(vec2(q.x*2.6,q.y*.7)+9.)));M=fM;ao*=mix(.5,1.,fO);em+=c*vec3(.085,.070,.054)*(1.-den);
      float id=floor(q.x/1.25),op=ss(0.,1.,(e-.24-.075*id-.03*lado)/.24);vec2 j=vec2((fract(q.x/1.25)-.5)*1.25,q.y-1.02);float ar_=j.y>.34?length(j-vec2(0.,.34))-.30:max(abs(j.x)-.30,-.52-j.y);ar_=mix(9.,ar_,step(.5,den));
      float mol=ss(.075,.068,ar_);c=mix(c,madeira(vec2(q.y,q.x*.6),id+lado*3.)*.9,mol);M=normalize(mix(M,N+Tg*0.,mol));
      float dn=ss(.004,-.004,ar_)*ss(.90,.975,gF),va=.30*op;float x=(abs(j.x)-va)/max(.30-va,.02);vec3 fo=madeira(vec2(q.y,x*.30+sign(j.x)*.7),id*2.+lado+3.)*(.75+.5*op*(1.-x));fo*=mix(.3,1.,ss(.0,.05,abs(fract(x*3.)-.5)*.99))*mix(.45,1.,ss(.0,.03,abs(abs(j.y+.08)-.30)-.012));float ab=ss(.006,-.006,abs(j.x)-va)*step(.002,op);vec2 pa=(j+vec2(0.,.52))/vec2(.15,.172),pi_=floor(pa),pf=fract(pa)-.5;float ch_=min((.5-abs(pf.x))*.15,(.5-abs(pf.y))*.172);vec2 ond=(vec2(h(pi_+id),h(pi_+7.))-.5)*.16+.10*vec2(n(j*17.+id)-.5,n(j*17.+9.)-.5)+pf*dot(pf,pf)*.35;vec2 ol=vec2(-V.z,-V.y)/max(abs(V.x),.30)+ond;vec3 dia=mix(vec3(1.,.70,.38),vec3(.70,.74,.76),ss(-.05,1.1,ol.y));dia+=vec3(1.,.62,.26)*.9*exp(-length(ol-vec2(.9,.20))*2.6);dia*=.80+.30*fb(ol*vec2(2.,6.)+T*.02);float mo=-.16+.34*fb(vec2(ol.x*1.3+lado*4.,2.));dia=mix(dia,vec3(.52,.40,.29),ss(.03,-.03,ol.y-mo));float mt=-.50+.42*fb(vec2(ol.x*3.4+lado*9.,7.));dia=mix(dia,vec3(.17,.145,.085)*(.6+.8*n(ol*28.)),ss(.03,-.02,ol.y-mt));dia*=mix(vec3(.90,.95,.86),vec3(1.05,.98,.88),h(pi_+3.))*(.80+.35*h(pi_+id*3.));dia+=vec3(1.,.85,.6)*.35*ss(.028,.012,ch_)*ss(.0,.2,pf.x+pf.y);
      {float cs=clamp(abs(V.x),0.,1.),fre=.04+.96*pow(1.-cs,5.);float ab_=exp(-.55/max(cs,.18));dia*=mix(vec3(.72,.88,.74),vec3(1.),clamp(ab_*1.7,0.,1.));float est=n(vec2(j.x*9.+id,j.y*46.+2.*n(j*8.)));dia*=.88+.24*est;vec2 bo_=j*38.+id*5.,bi=floor(bo_);float bl=length(fract(bo_)-.5-(vec2(h(bi),h(bi+3.))-.5)*.5),bq=step(.86,h(bi+9.));dia+=bq*(vec3(.9,.75,.5)*ss(.13,.09,bl)*ss(.05,.10,bl)*.5-.15*ss(.10,.0,bl));float po=ss(.05,.0,ch_)*.45+.35*ss(.5,.8,fb(j*11.+id));dia=mix(dia,vec3(.46,.36,.24)*(.5+.5*dot(dia,vec3(.33))),po*.55);vec2 rf=vec2(j.x*3.+ol.x*.6,j.y*2.)+ond*3.;dia+=vec3(1.,.62,.28)*fre*(.25+1.5*exp(-length(rf-vec2(.3,.5))*3.));}
      c=mix(c,fo,dn);M=normalize(mix(M,N-Tg*sign(j.x)*op*.9,dn));float gr=max(ss(.0055,.0030,ch_),ss(.012,.007,abs(j.x)));em=mix(em,dia*1.25*(1.-.95*gr)*(.72+.28*ss(-.0,-.05,ar_)),dn*ab);c*=1.-dn*ab;
      float bo=exp(-max(ar_,0.)*5.)*op*step(ar_,8.)*(1.+1.5*ss(.0,-.004,ar_));em+=c*vec3(1.,.72,.42)*(bo*(1.-dn)*.85+dn*(1.-ab)*op*.30*exp(-x*2.));em+=c*vec3(.062,.054,.046)*(1.+1.6*ss(.3,.9,e));ru=.8;}
    else{ /* estantes: 6 maços e gavetas do arquivo, 7 lombadas de couro */
      float al=eh(6.)?.36:.40;float y=q.y-.10,fi=floor(y/al),fy=y-fi*al;float tb=.030;vec3 mw=madeira(q.yx*vec2(1.,1.)+lado*7.,fi+lado*3.);
      if(q.y>2.62||y<0.||den<.5){float pa=(fract(q.x/.42)-.5)*.42;c=madeira(vec2(q.y,q.x),floor(q.x/.42)+lado*3.)*.9;c*=mix(.4,1.,ss(.0,.012,.21-abs(pa)));M=normalize(N+Tg*ss(.17,.21,abs(pa))*sign(pa)*.6);ru=.42;esp=1.2;}
      else if(fy<tb||nr>.5){c=mix(mw,madeira(q.yx,floor(q.x/1.25)+9.),step(.5,nr))*1.05;M=normalize(N+Bt*(fy/tb-.5)*.5*(1.-nr));ru=.40;esp=1.3;ao*=nr>.5?1.:.95;}
      else{fy-=tb;float hu=al-tb;
        if(eh(7.)){float x=q.x/.050+3.*h(vec2(fi,lado)),i=floor(x),f=x-i;float m=h(vec2(i,fi+lado*31.));float hb=hu*(.68+.26*h(vec2(i+4.,fi+lado*13.)));float inc=(m-.5)*.10;f=clamp(f+inc*(fy/hu-.5),0.,1.);float cx=(f-.5)*2.;vec3 k=m<.34?vec3(.22,.085,.045):m<.55?vec3(.155,.045,.035):m<.70?vec3(.070,.085,.050):m<.86?vec3(.11,.070,.045):vec3(.46,.37,.24);
          float puxa=ss(.93,.96,h(vec2(i+9.,fi+3.)))*(.5+.5*sin(T*.5+m*20.));c=k*(.70+.6*n(vec2(q.x*160.,fy*30.+i)))*(.8+.4*n(q*30.));float yb=fy/hb;float ou=(ss(.014,.007,abs(yb-.16))+ss(.014,.007,abs(yb-.80))+ss(.010,.005,abs(yb-.84)))*step(m,.86);ou=max(ou,step(.60,yb)*step(yb,.74)*step(abs(cx),.55)*step(.45,n(vec2(q.x*420.,fy*260.)))*step(h(vec2(i,7.)),.6)*.7);c=mix(c,vec3(.62,.42,.15)*(.6+.6*n(q*200.)),clamp(ou,0.,1.)*.8);float ner=ss(.022,.0,abs(fract(yb*5.)-.5))*.5;M=normalize(N+Tg*cx*abs(cx)*.35+Bt*ner*.35);ru=.42;esp=1.4;ao*=mix(.25,1.,ss(1.,.72,abs(cx)))*(1.+puxa*.5);if(fy>hb){c=vec3(.020,.012,.008);ao*=.5;}else ao*=mix(1.,.62,ss(hu*.8,hu,fy));}
        else{float x=q.x/.30+h(vec2(fi,lado+2.)),i=floor(x),f=x-i;float m=h(vec2(i,fi+lado*21.));float cx=(f-.5)*2.;
          if(m>.66){c=madeira(vec2(q.x,fy),m*30.)*1.15;float bo=min(1.-abs(cx),min(fy,hu-fy)/.15);c*=mix(.25,1.,ss(.0,.06,bo));M=normalize(N+Tg*0.);float pu=length(vec2(cx*.15,fy-hu*.42));c=mix(c,vec3(.62,.43,.18),ss(.017,.014,pu));M=normalize(M+(Tg*cx*.15+Bt*(fy-hu*.42))*ss(.018,.012,pu)*50.);vec2 et=vec2(cx*.15,fy-hu*.72);c=mix(c,vec3(.70,.60,.42)*(1.-.6*step(.55,n(et*vec2(260.,120.)+m*9.))*step(abs(et.y),.012)),step(abs(et.x),.055)*step(abs(et.y),.024));ru=.40;esp=1.2;}
          else{float hb=hu*(.55+.35*h(vec2(i+5.,fi)));float ond=.02*sin(q.x*30.+m*20.);float l=n(vec2(q.x*7.+m*40.,(fy+ond*.2)*260.)),l2=n(vec2(m*9.,fy*46.));c=mix(vec3(.36,.27,.16),vec3(.78,.67,.47),l*.65+l2*.35);c*=mix(.72,1.05,n(q*14.));float am=ss(.020,.012,abs(abs(cx)-.42));c=mix(c,vec3(.30,.10,.06),am);M=normalize(N+Bt*(l-.5)*.35*gV);ru=.9;esp=.2;ao*=mix(.22,1.,ss(1.,.90,abs(cx)));if(fy>hb){c=vec3(.020,.012,.008);ao*=.5;}}
        }}}
    gC=c;gM=M;gP=P;gR=ru;gS=esp;gA=ao;gN=den;gE=em;gL=1.;}
  vec3 tela(vec3 k){const vec3 w=vec3(.25,.62,.13);float l=max(dot(k,w),1e-4);vec3 c=pow(k/l+1e-4,vec3(.60));c/=dot(c,w);l=l/(1.+.28*l*l);return c*l;}
  void piso(vec2 q,vec3 P,vec3 V,vec3 N,float me,float ao,float den){vec3 c,nm;float ru,esp=1.6;
    if(te>5.5){vec2 u=vec2(q.y*.5,q.x*.95);c=texture2D(ch,u).rgb*vec3(.86,.70,.56);nm=(texture2D(cn,u).rgb*2.-1.).yxz;float tb=abs(fract(q.x/.21)-.5);c*=mix(.72,1.1,h(vec2(floor(q.x/.21),floor(q.y/1.7+h(vec2(floor(q.x/.21),2.))))))*mix(.3,1.,ss(.5,.475,tb));ru=.40-.12*me;esp=1.7;}
    else{vec2 u=q*(eh(2.)?.72:.52)+vec2(.18,.1);c=texture2D(ch,u).rgb;nm=texture2D(cn,u).rgb*2.-1.;nm.y=-nm.y;nm.xy*=1.5;ru=.66-.20*me;c*=1.25;if(eh(2.)){c*=vec3(1.15,1.02,.86);}else if(eh(3.)){c=mix(texture2D(pe,q*.7).rgb*vec3(.62,.43,.28),vec3(.16,.10,.06),.4);nm=texture2D(pn,q*.5).rgb*2.-1.;nm.xy*=vec2(.55,-.55);}else if(eh(4.))c*=vec3(1.35,1.18,.95);else if(eh(5.))c*=.8;}
    float po=(te<1.5?1.:eh(3.)?.9:.25)*ss(.46,.62,fb(q*1.3+4.))*(.4+.6*me);nm.xy*=1.-.8*po;c*=1.-.42*po;ru=mix(ru,.13,po);esp+=po*1.6;vec3 M=normalize(N+vec3(nm.x,0.,nm.y)*.55);gC=c;gM=M;gP=P;gR=ru;gS=esp;gA=ao;gN=den;gL=1.;if(!eh(2.)&&!eh(5.)){for(int i=0;i<4;i++){vec3 L=i==0?fA:i==1?fB:i==2?fC:fD;vec3 m=vec3(L.x*.93,2.*P.y-L.y,L.z)-P;float al=max(-dot(m,V),0.);vec3 pr=m+V*al;pr+=vec3(M.x,0.,M.z)*al*.42;float d2=pr.x*pr.x*1.7+pr.y*pr.y*.10;gE+=corT*brasa(float(i))*(eh(3.)?lig(float(i)):1.)*(exp(-d2*170.)*.95+exp(-d2*22.)*.085)*(.10+.90*po);}}if(eh(5.)&&den>.5){float id=floor(q.y/1.25),op=ss(0.,1.,(t-.25-.075*id)/.24);float jx=abs((fract(q.y/1.25)-.5)*1.25);float b1=ss(.02+.30*op+.05,.02+.22*op,jx)*op;float dd=ss(1.05,.75,abs(q.x))*ss(.10,.28,abs(q.x));gE+=c*vec3(1.,.72,.42)*b1*dd*(1.-.8*ss(.03,.012,abs(jx)))*1.5+c*vec3(.05,.045,.038);}if(eh(2.)){float br=.12*sin(T*.9)+.06*sin(T*2.1+1.);float jj=ss(.03,-.03,abs((fract((q.y+q.x*.5)/1.3+.1)-.5)*1.3)-.26)*ss(-.9,-.6,q.x)*ss(.75,.3,q.x);float fo=ss(.44,.56,n((q+br*.3)*vec2(12.,4.)));gE+=c*vec3(1.,.84,.62)*jj*mix(1.,.15,fo)*1.1*den+c*vec3(.09,.075,.060);}}
  /* o que se mexe no caminho: correntes, lampião, folhas soltas do arquivo, cinza que vira faísca */
  vec4 corrente(vec2 p,float k){float y=.98-p.y;if(y<0.||y>1.02)return vec4(0.);p.x-=.075*y*sin(T*1.25+k*2.)+.02*y*y*sin(T*2.7+k);float s=y/.052,i=floor(s),f=(fract(s)-.5)*.052;float alt=mod(i,2.);vec2 q=vec2(p.x,f);float d=alt>.5?abs(length(vec2(q.x,max(abs(q.y)-.016,0.)))-.0125)-.0045:max(abs(q.x)-.0045,abs(q.y)-.030);if(y>.94){vec2 g=vec2(p.x,y-1.0);d=min(d,abs(length(g)-.055)-.010);}float a=ss(.0025,-.001,d);float lu=ss(.004,-.006,d+q.x*.9);return vec4(vec3(.15,.105,.075)*(.35+1.3*lu)*(.55+.9*n(p*140.))*mix(vec3(1.),vec3(1.25,.78,.52),ss(.5,.7,n(p*46.))),a);}
  vec4 lampiao(vec2 p,float ba,float k,float px){vec4 o=vec4(0.);vec2 q=p-vec2(ba,.83);float y=1.285-p.y,a=max(px*1.3,.0015),li=lig(k),x=abs(q.x);
    float fio=ss(a,-a,abs(p.x-ba*clamp(y/.33,0.,1.))-.0022)*step(.125,q.y)*step(0.,y);float arg=ss(a,-a,abs(length(q-vec2(0.,.142))-.016)-.0028);
    float cu=mix(.050,.036,ss(-.07,.06,q.y))+.006*sin((q.y+.07)*24.);float vi=max(x-cu,abs(q.y)-.072);float tp=max(x-mix(.056,.014,ss(.070,.125,q.y)),abs(q.y-.097)-.028),bs=max(x-.054+.10*abs(q.y+.088),abs(q.y+.088)-.018),ha=max(abs(x-.0545)-.0028,abs(q.y)-.085);float fe=min(min(tp,bs),ha);
    float dv=ss(a,-a,vi);if(dv>.001){float nx=q.x/max(cu,.01),fr=pow(abs(nx),5.);float su=ss(.45,.8,fb(q*vec2(34.,26.)+k*7.))*.55+ss(-.02,-.075,q.y)*.5;
      vec2 c=q-vec2(.10*(ba-0.)*.2,-.045);c.x+=.0035*sin(c.y*70.+T*9.+k*3.)*ss(0.,.05,c.y);float h_=(.036+.052*min(li,1.5))*(1.+.07*sin(T*13.+k*5.)),yy=c.y/h_;float w=.0125*sqrt(max(yy,0.))*ss(1.,.05,yy)*1.5;float ch_=ss(w,w*.2,x-0.*c.x)*step(0.,yy)*step(yy,1.)*min(li,1.);ch_*=ss(w+.001,w*.3,abs(c.x));
      vec3 g=vec3(1.,.50,.16)*min(li,1.8)*(.16+.95*exp(-length(c*vec2(1.25,.8)-vec2(0.,.03))*34.))*(1.-.45*su);g+=vec3(1.,.72,.38)*fr*(.10+.75*min(li,1.5));g+=vec3(1.,.88,.66)*ss(.10,.0,abs(nx+.52-.10*q.y*9.))*.30*(.25+min(li,1.4))*ss(.070,.045,abs(q.y));g=mix(g,vec3(1.,.90,.62)*1.9,ch_);
      float pav=ss(a,-a,max(abs(q.x)-.0025,abs(q.y+.052)-.010));g*=1.-pav*(1.-ch_);o=vec4(g,dv*clamp(.16+.55*su*.6+.6*fr+.62*min(li,1.)*exp(-length(c)*22.)+ch_+pav,0.,1.));}
    float ff=max(ss(a,-a,fe),max(fio,arg));if(ff>.001){float lz=min(li,1.5);vec3 m=vec3(.060,.040,.026)*(.6+.8*n(q*150.+k*9.));m+=vec3(.95,.52,.20)*lz*(.22*ss(.030,.0,abs(vi))+.10*ss(.02,-.01,q.y-.08));m=mix(m,m*vec3(1.5,.75,.45),ss(.5,.7,n(q*60.+k)));o=mix(o,vec4(m,1.),ff);}return o;}
  vec4 papel(vec2 p,float k){float c=T*.10+k*.37,u=fract(c),q=floor(c);vec2 o=vec2((h(vec2(q,k))-.5)*1.3+.16*sin(u*9.+k),.95-u*1.9);p-=o;float a=.9*sin(u*7.+k*3.)+k;p=mat2(cos(a),-sin(a),sin(a),cos(a))*p;float g=cos(u*11.+k*2.),am=max(abs(g),.12);p.y/=am;p.x+=.05*p.y*p.y*8.;float d=max(abs(p.x)-.075,abs(p.y)-.105);float tx=step(.5,n(vec2(p.x*150.+k*9.,floor(p.y*70.)*3.)))*step(abs(p.x),.058)*step(abs(p.y),.085)*step(.35,fract(p.y*70.));vec3 c2=mix(vec3(.74,.60,.38),vec3(.20,.11,.06),tx*.75)*(.45+.55*am)*(g>0.?1.:.72);return vec4(c2,ss(.004,-.002,d));}
  vec3 halo(vec3 d,vec3 L,vec3 c,float at){float b=-dot(d,L),q=dot(L,L),s=1./sqrt(max(q-b*b,.0006));return c*s*(atan((at+b)*s)-atan(b*s));}
  float fumo(vec3 d,vec3 L,float k){if(L.z<.12)return 0.;vec2 p=(d.xy/d.z-L.xy/L.z)*L.z;float y=p.y-.12;if(y<0.)return 0.;p.x+=.10*y*sin(T*1.1+k*2.+y*5.);float w=.035+y*.20;return exp(-p.x*p.x/(w*w))*ss(0.,.12,y)*ss(1.0,.15,y)*ss(.30,.78,fb(vec2(p.x*7.+k*3.,p.y*3.4-T*.75)));}
  float fagulha(vec3 d,vec3 L,float k){if(L.z<.12)return 0.;vec2 p=(d.xy/d.z-L.xy/L.z)*L.z;float s=0.;for(int i=0;i<4;i++){float fi=float(i),cy=T*(.55+.12*fi)+fi*.27+k*.31,u=fract(cy),q=h(vec2(floor(cy),fi+k*7.));vec2 o=vec2((q-.5)*.34*u+.05*sin(u*9.+q*20.)*u,.06+u*(.55+.3*q));s+=ss(.011,.001,length((p-o)*vec2(1.,.55)))*(1.-u)*step(.25,q);}return s;}
  vec3 gota(float k){float per=2.3+k*.7,c=T/per+k*.37,u=fract(c)*per,q=floor(c);return vec3((h(vec2(q,k))-.5)*1.0,h(vec2(k,q+4.))*.8+.1,u);}
  void main(){vec2 s=v-.5;float e=t;vec3 k=vec3(0.);float resp=.018*sin(T*.32);
    /* saída devagar, corre no túnel, assenta na chegada; passo de quem caminha: sobe e desce a cada pisada, gira a cada duas */
    float an=e*e*e*(e*(e*6.-15.)+10.);an=mix(an,e,.28);float ve=ss(.03,.30,e)*ss(1.,.72,e),fa=an*24.;vec2 passo=vec2(.0052*sin(fa*.5),-.0075*abs(sin(fa*.5))+.0022*sin(fa+.7))*ve;float gi=.0045*sin(fa*.5+.5)*ve;
    float coc=0.,cocO=0.,zO=99.;vec2 S=s;s=mat2(cos(gi),-sin(gi),sin(gi),cos(gi))*s+passo;
    float foge=1.-ss(.14,.33,e);gFo=ss(.0,.20,e);if(foge>.001)k=sala(A,dA,aA,s,resp+3.6*an*(1.+an))*foge;
    if(e>.001){float vem=ss(.16,.36,e),D=mix(4.8,-ESP-.05,ss(-.04,1.03,an)*.35+an*.65);vec3 r=vec3(s.x*sa,-s.y,1.);r.xy*=1.12;vec3 V=-normalize(r),d=-V;gT=D;
      float fg=eh(1.)||eh(6.)||eh(7.)?1.:0.;cFim=vec3(1.,.70,.42)*.55;corT=vec3(1.,.58,.26)*(eh(1.)?1.:eh(2.)||eh(5.)?0.:eh(3.)?1.25:eh(4.)?.80:.85);if(eh(5.))cFim*=1.7;if(eh(2.))cFim=vec3(1.,.80,.56)*.8;fA=vec3(-1.62,.42,D-.24);fB=vec3(1.62,.42,D-.24);fC=vec3(-.86,.38,D+ESP*.33);fD=vec3(.86,.38,D+ESP*.70);vec3 tr=vec3(n(vec2(T*4.,1.))-.5,n(vec2(T*5.,5.))-.5,n(vec2(T*3.6,9.))-.5)*.05;fA+=tr;fB+=tr.yzx;fC+=tr.zxy*.8;fD+=tr.yxz*.8;if(eh(3.)){vec3 b4=.085*vec3(sin(T*1.5),sin(T*1.37+2.),sin(T*1.6+4.)),b5=vec3(.080*sin(T*1.43+5.),0.,0.);fA=vec3(b4.x,.83,D+ESP*PL(0.));fB=vec3(b4.y,.83,D+ESP*PL(1.));fC=vec3(b4.z,.83,D+ESP*PL(2.));fD=vec3(b5.x,.83,D+ESP*PL(3.));fE=vec3(-1.25,1.15,D-.75);}
      gFo=1.-ss(.70,.98,e);vec3 b=sala(B,dB,aB,s,mix(-.30,0.,ss(.25,.98,e))+resp*ss(.7,1.,e))*mix(.66,1.,ss(.40,.66,e))*mix(vec3(1.),vec3(1.34,1.24,1.08),ss(.46,.70,e)*(1.-ss(.70,.98,e)));vec3 c=vec3(0.);float qual=0.,cD=0.,cL=0.,cA=1.,cW=0.;vec2 cQ=vec2(0.),cT=vec2(1.);vec3 cP=vec3(0.),cTg=vec3(1.,0.,0.),cB=vec3(0.,1.,0.),cN=vec3(0.,0.,-1.);float fumo_=0.,sai=0.;float a=max(D,0.),fim=D+ESP,zt=fim,vao=arco(r.xy*a)<0.?1.:0.;
      if(fim<=0.)c=b;else{vec3 p=r*a;float f=arco(p.xy);
        if(vao<.5){zt=a;float zc=r.y<0.?CH/r.y:1e3;
          if(zc<a){vec3 g=r*zc;zt=zc;float w=1.-ss(.0,1.0,abs(g.x))*.5;qual=1.;cQ=vec2(g.x,g.z-D);cP=g;cN=vec3(0.,1.,0.);cW=w;cA=mix(.45,1.,ss(.0,.35,a-zc));sai=ss(1.3,.2,abs(g.x))*exp(-(a-zc)*1.1);}
          else{float ang=p.y>MO?atan(p.x,p.y-MO)*1.16:0.;float an2=step(f,.33);
            if(an2>.5){vec2 q=p.y>MO?vec2(ang+.21,f-.33):vec2(p.y*1.0+.13,f-.33);vec2 rd=p.y>MO?normalize(p.xy-vec2(0.,MO)):vec2(sign(p.x),0.);vec3 R3=vec3(rd,0.),T3=vec3(rd.y,-rd.x,0.);vec3 N=normalize(vec3(0.,0.,-1.)-R3*ss(.045,.0,f)*.9+R3*ss(.29,.33,f)*.6);qual=3.;cQ=q;cP=p;cTg=T3;cB=R3;cN=N;cA=mix(.55,1.,ss(.0,.05,f));}
            else{qual=2.;cQ=vec2(p.x+.2,p.y-CH);cP=p;cA=mix(.38,1.,ss(.33,.50,f))*mix(.5,1.,ss(CH,CH+.4,p.y));}}
        }else{vec3 q=r*fim;if(arco(q.xy)<=0.)c=b;else{
            float l0=a,l1=fim;for(int i=0;i<11;i++){float m=(l0+l1)*.5;if(arco(r.xy*m)>0.)l1=m;else l0=m;}p=r*l1;zt=l1;float w=l1-D;
            float ch2=p.y<CH+.004?1.:0.;float fu=exp(-pow((w-ESP*.33)*1.7,2.))*step(p.x,0.)+exp(-pow((w-ESP*.70)*1.7,2.))*step(0.,p.x);
            if(ch2>.5){float me=ss(1.,.15,abs(p.x));vec3 No=vec3(0.,1.,0.);for(int i=0;i<3;i++){vec3 g=gota(float(i));float u=g.z-.70;if(u>0.&&u<1.1){vec2 dd=vec2(p.x-g.x,w-ESP*g.y);float l=length(dd),on=sin((l-u*.55)*42.)*exp(-pow((l-u*.55)*9.,2.))*(1.-u/1.1);No.xz+=dd/max(l,.01)*on*.55;}}No=te<1.5||eh(3.)?normalize(No):vec3(0.,1.,0.);qual=1.;cQ=vec2(p.x,w);cP=p;cN=No;cW=me;cA=mix(.35,1.,ss(1.,.72,abs(p.x)));cD=1.;}
            else{vec2 rd=p.y>MO?normalize(p.xy-vec2(0.,MO)):vec2(sign(p.x),0.);float per=p.y>MO?(MO-CH)+(1.5708-abs(atan(p.x,p.y-MO)))*1.:p.y-CH;vec3 N=vec3(-rd,0.),B3=p.x>0.?vec3(-rd.y,rd.x,0.):vec3(rd.y,-rd.x,0.);
              float rib=abs(fract(w/1.25)-.5)*1.25;float ao=mix(.42,1.,ss(.0,.42,p.y-CH))*mix(.72,1.,ss(.155,.30,rib)+ss(.17,.155,rib));qual=2.;cQ=vec2(w,per);cP=p;cTg=vec3(0.,0.,1.);cB=B3;cN=N;cA=ao;cD=1.;cL=p.x>0.?1.:0.;fumo_=te<1.5?.62*fu*ss(.45,1.1,p.y):0.;}
          }}
      }
      if(qual>1.5){relevo(cQ,cP,cTg,cB,cN,V,cD,cL,step(2.5,qual));cA*=mix(1.,.42,gF*(eh(5.)?.3:1.));}
      if(qual>.5){if(qual<1.5){piso(cQ,cP,V,cN,cW,cA,cD);gE+=gC*cFim*sai*1.3;}else if(qual<2.5){casca(cQ,cP,cTg,cB,cN,V,cA,cD,cL,e);if(te>4.5)gM=normalize(gM+cTg*gG.x+cB*gG.y);gC*=1.-fumo_*(.7+.5*fb(cQ*3.5));}else if(eh(3.)||eh(6.)||eh(7.)){gC=madeira(cQ,3.)*1.15;gM=normalize(cN*gW.z+cB*gW.x*.9+cTg*gW.y*.9);gP=cP;gR=.55;gS=1.2;gA=cA;}else{pedra(pc,pm,cQ,vec2(.42,.66),cP,cTg,cB,cN,V,.72,.7,cA,0.,eh(5.)?vec3(.62,.60,.58):vec3(1.16,1.06,.92));if(eh(2.))gE+=gC*vec3(.21,.185,.145)*(.7+.5*gM.y);if(eh(5.))gE+=gC*vec3(.075,.062,.05)*(.8+.5*gM.y);}
        c=tela(gC*gA*(luz(gP,gM,V,gR,gS,gN)+vec3(.115,.111,.096)*(eh(1.)?2.5:eh(3.)?4.:eh(4.)?1.6:te>5.5?1.9:.6)*(.55+.45*gM.y+.35*max(-gM.z,0.)))+gE);}
      /* luz no ar: some onde a pedra tapa */
      float fr=D>0.?1.:0.;vec3 ar=vec3(0.);if(fim>0.){if(fr>.5&&(fg>.5||eh(4.)))ar+=(halo(d,fA,corT,zt)+halo(d,fB,corT,zt))*.018;float den=D>0.?vao:1.;if(eh(3.))ar+=(halo(d,fA,corT,zt)*lig(0.)+halo(d,fB,corT,zt)*lig(1.)+halo(d,fC,corT,zt)*lig(2.)+halo(d,fD,corT,zt)*lig(3.))*.013*mix(.35,1.,den);else if(!eh(4.))ar+=(halo(d,fC,corT,zt)+halo(d,fD,corT,zt))*.020*mix(.10,1.,den);if(eh(5.)){for(int i=0;i<9;i++){float s_=(float(i)+h(S*res))*.111*min(zt,6.);vec3 w=d*s_;if(w.z<D||arco(w.xy)>0.)continue;float zz=w.z-D,id=floor(zz/1.25),op=ss(0.,1.,(t-.25-.075*id)/.24);ar+=vec3(1.,.72,.42)*ss(.30*op+.06,.30*op-.04,abs(fract(zz/1.25)-.5)*1.25)*op*ss(-.9,.3,w.y-.3+.5*abs(w.x))*ss(.9,.2,w.y-.25)*.034*(.5+1.*n(w.xz*3.+T*.12));}}if(eh(2.)){for(int i=0;i<10;i++){float s_=(float(i)+h(S*res))*.1*min(zt,6.);vec3 w=d*s_;if(w.z<D||arco(w.xy)>0.)continue;float br=fract((w.z-D+w.x*.5+(w.y-.2)*.25)/1.3+.1)-.5;ar+=vec3(1.,.72,.40)*ss(.24,.17,abs(br))*ss(-1.1,.9,w.y+w.x*.6)*.020*(.4+1.2*n(w.xz*3.+T*.1));}}ar+=halo(d,vec3(0.,.05,fim+.2),cFim,zt)*.045*mix(.25,1.,den)*(.75+.5*fb(s*6.+vec2(T*.10,-T*.06)));
        vec3 cha=vec3(0.);float bri=0.;if(den>.5||D<=0.){for(int i=0;i<4;i++){float fi=float(i),zg=D+ESP*(eh(1.)?(fi<2.?.52:.86):eh(3.)?PL(3.-fi):.12+.24*fi);if(zg<.18||zg>zt)continue;vec2 pp=d.xy/d.z*zg;vec4 ob=vec4(0.);if(eh(1.))ob=corrente(pp-vec2(mod(fi,2.)<.5?-.60:.62,.10+.06*fi),fi);else if(eh(3.))ob=lampiao(pp,fi<.5?fD.x:fi<1.5?fC.x:fi<2.5?fB.x:fA.x,3.-fi,1.1/res.y*zg);else if(eh(6.))ob=papel(pp,fi+1.);if(ob.a>.003){vec3 lz=eh(3.)?vec3(1.):cFim*.25+.08+corT*(.10/(.12+dot(pp-fC.xy,pp-fC.xy)+(zg-fC.z)*(zg-fC.z))+.10/(.12+dot(pp-fD.xy,pp-fD.xy)+(zg-fD.z)*(zg-fD.z)));c=eh(3.)?c*(1.-ob.a)+ob.rgb*ob.a+ob.rgb*.25*(1.-ob.a)*step(.01,ob.a):mix(c,ob.rgb*lz,ob.a);cocO=max(cocO,0.);zO=zg;}}}if((fg>.5||eh(4.))&&fr>.5&&vao<.5){c=castical(c,d,fA-tr,1.,0.);c=castical(c,d,fB-tr.yzx,2.,0.);ar+=vec3(.20,.125,.07)*.45*(fumo(d,fA-tr,1.)+fumo(d,fB-tr.yzx,2.));}if(fg>.5&&(vao>.5||D<=0.)){if(te<1.5)for(int i=0;i<3;i++){vec3 g=gota(float(i));float zg=D+ESP*g.y,yy=MO+.95-4.9*g.z*g.z;if(zg>.2&&zg<zt&&yy>CH){vec2 pp=d.xy/d.z*zg-vec2(g.x,yy);cha+=vec3(1.,.74,.46)*ss(.010,.002,abs(pp.x))*ss(.055,.0,abs(pp.y))*.75;}}if(fC.z<zt)c=castical(c,d,fC-tr.zxy*.8,3.,-1.);if(fD.z<zt)c=castical(c,d,fD-tr.yxz*.8,4.,1.);ar+=vec3(.20,.125,.07)*.45*(fumo(d,fC-tr.zxy*.8,3.)+fumo(d,fD-tr.yxz*.8,4.));}c=max(c+min(cha,0.)*c*.24+max(cha,0.),0.)+ar*ss(1.,.80,e);}
      {float veu=1.-exp(-max(zt-.6,0.)*.075);vec3 cv=eh(2.)?vec3(.20,.15,.10):eh(5.)?vec3(.060,.052,.046):vec3(.060,.036,.018);if(fim>0.)c=mix(c,cv,veu*ss(1.,.7,e));}c=mix(c,c/(1.+max(c-.7,0.)),step(.0,fim)*(1.-ss(.80,.98,e)));{float fz=max(mix(1.9,fim,ss(.30,.62,e)),.35),z0=min(zO,fim>0.?zt:99.);coc=fim<=0.?0.:clamp(abs(z0-fz)/max(z0,.12)*.55,0.,1.)*vem;if(qual<.5)coc=max(coc,.42*(1.-ss(.64,.96,e))*vem);}k=k*(1.-vem)+c*vem;
      vec3 pq=vec3(0.);for(int i=0;i<4;i++){float fi=float(i),zc=mod(fi*1.1+7.-an*7.,4.4)+.25;vec2 g=(s*vec2(sa,-1.)*1.12*zc+vec2(.05*sin(T*.21+fi),.035*sin(T*.17+fi*2.)-T*.010))*5.5;g+=.22*vec2(n(g*.6+T*.12),n(g*.6+9.-T*.10));vec2 id=floor(g),f=fract(g)-.5;float r1=h(id+fi*19.),r2=h(id+31.+fi*7.);if(r1<.45)continue;vec2 o=(vec2(h(id+fi*9.),r2)-.5)*.75;float an2=T*(.3+r2)+r1*30.;vec2 p=mat2(cos(an2),-sin(an2),sin(an2),cos(an2))*(f-o);p.y*=1.+2.4*r2;float ta=.0065+.014*r2*r2,bl_=.050*abs(zc-1.9)/zc,tt=ta+bl_;float l=.5+.5*sin(T*(.4+r1)+r2*40.);pq+=ss(tt,tt*.45,length(mix(p,f-o,clamp(bl_/ta*.3,0.,1.))))*ta*ta/(tt*tt)*(.35+.65*l*l*l)*step(zc,zt)*(.45+1.4*n(id+fi));}k+=(eh(3.)?vec3(1.,.68,.26):eh(5.)?vec3(.95,.70,.52):vec3(1.,.74,.46))*pq*.42*ss(.15,.40,e)*ss(1.,.7,e);
    }
    gl_FragColor=vec4(k,1.-coc*.98);}`;
  /* lente: o alfa guarda quanto cada ponto está fora de foco */
  const F2 = `precision highp float;varying vec2 v;uniform sampler2D c;uniform vec2 res;uniform float T,te;float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}void main(){vec2 u=vec2(v.x,1.-v.y);vec4 m=texture2D(c,u);float r0=1.-m.a;vec3 s=m.rgb;float w=1.,a=6.2832*h(v*res),RM=res.y*.0062;for(int i=0;i<18;i++){float r=sqrt((float(i)+.5)/18.),an=float(i)*2.39996+a;vec4 q=texture2D(c,u+vec2(cos(an),sin(an))*r*RM/res);float k=smoothstep(r-.12,r+.06,max(1.-q.a,min(r0,1.-q.a+.25)))*step(.02,r0+1.-q.a);s+=q.rgb*k;w+=k;}vec3 k=s/w;vec2 S=v-.5;float an_=smoothstep(.0,.18,te)*(1.-smoothstep(.78,.99,te));k*=1.-dot(S,S)*.8*an_;k+=(h(v*res+floor(T*18.)*vec2(7.1,3.7))-.5)*.026*an_;gl_FragColor=vec4(k,1.);}`;
  /* enquanto um túnel não fica pronto, a passagem é um avanço simples de uma sala para a outra */
  const F0 = F(1).slice(0, F(1).indexOf('  const float CH=')) + 'void main(){vec2 s=v-.5;float e=t,m=ss(.35,.65,e);vec3 k=vec3(0.);gFo=ss(0.,.3,e)*ss(1.,.7,e);if(m<1.)k=sala(A,dA,aA,s,2.*e*e)*(1.-ss(.2,.5,e));if(m>0.)k=mix(k,sala(B,dB,aB,s,mix(-.3,0.,ss(.4,1.,e))),ss(.5,.8,e));gl_FragColor=vec4(k,1.);}';
  const sh = (tp, x) => { const o = gl.createShader(tp); gl.shaderSource(o, x); gl.compileShader(o); return o; };
  const faz = (f) => { const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, f)); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); return pr; };
  const N1 = ['A', 'B', 'dA', 'dB', 'pe', 'pn', 'ch', 'cn', 'pd', 'mx', 'mn', 'pc', 'pm'], alvoT = gl.createTexture(), fb = gl.createFramebuffer(), par_ = gl.getExtension('KHR_parallel_shader_compile'), progs = {}; let p2, U2 = {}, feito = 0;
  /* cada tema é um programa pequeno, compilado em segundo plano: a página não espera por ele */
  const pede = (k) => progs[k] || (progs[k] = { p: faz(k ? F(k) : F0), U: null, q: 0 });
  const pronto = (k) => { const o = pede(k); if (o.U) return o; if (o.ruim || (par_ ? !gl.getProgramParameter(o.p, par_.COMPLETION_STATUS_KHR) : o.q++ < 1)) return null; if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) { console.error('túnel ' + k + ': ' + gl.getProgramInfoLog(o.p)); o.ruim = true; return null; } o.U = {}; for (const n of [...N1, 'aA', 'aB', 't', 'T', 'sa', 'rato', 'res']) o.U[n] = gl.getUniformLocation(o.p, n); gl.useProgram(o.p); N1.forEach((n, i) => gl.uniform1i(o.U[n], i)); return o; };
  const monta = () => { gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); p2 = faz(F2); pede(0); pede(1); };
  /* parede e chão de cada túnel, na ordem das salas */
  const TEMA = [0, ['rustica', 'mosteiro', 'tabuao'], ['caiado', 'lajota', 'tabuao'], ['rocha', 'mosteiro', 'viga'], ['arenito', 'mosteiro', 'tabuao'], ['barro', 'mosteiro', 'tabuao'], ['tabuao', 'tabua', 'tabuao'], ['tabuao', 'tabua', 'tabuao']], guarda = {};
  const par = (n) => guarda[n] || (guarda[n] = [tx(`arte/t-${n}-cor.webp`, true, [90, 78, 62]), tx(`arte/t-${n}-nor.webp`, true, [128, 128, 255])]);
  const pega = (q) => [...par(q[0]), ...par(q[1]), so((q[0] === 'tabuao' ? 'barro' : q[0]) + '-orm'), ...par(q[2]), ...par('calcario')];
  const so = (n) => guarda[n] || (guarda[n] = tx(`arte/t-${n}.webp`, true, [255, 200, 160]));
  const tx = (src, rep, cor) => { const o = { t: gl.createTexture(), a: 1.5, ok: false }, bota = (im) => { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, o.t); im ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array(cor)); const w = rep && im ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (rep && im) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 6); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); }; bota(null); const i = new Image(); i.onload = () => { bota(i); o.a = i.width / i.height; o.ok = true; }; i.src = src; return o; };
  let fotos = null, prof, W = 0, H = 0, esc = 1, antes_ = 0, fixo = false, som_ = 0, nq = 0, tq_ = 0; // esc: resolução só durante a passagem, conforme a placa aguenta
  return { pronto, prontos: () => Object.keys(progs).filter((k) => progs[k].U).map(Number), prepara() { if (!fotos) return; const f = TEMA.map((_, x) => x).filter((x) => x > 0 && !(progs[x] && (progs[x].U || progs[x].ruim))); f.slice(0, 3).forEach((x) => { pega(TEMA[x]); pronto(x); }); return !f.length; },
    carrega() { if (fotos) return; monta(); fotos = nomes.map((n) => tx(`img/${n}.webp`, false, [12, 8, 6])); prof = nomes.map((n) => tx(`arte/prof-${n}.jpg`, false, [115, 115, 115])); },
    desenha(a, b, t, T, rato) {
      if (!fotos) return; const mv = t > .002 && t < .998, ag = performance.now(); if (mv) { if (tq_) { som_ += Math.min(120, ag - tq_); nq++; } tq_ = ag; } else if (tq_) { if (nq > 12) { const m = som_ / nq; if (fixo) ; else if (antes_ && m > antes_ * .9) { esc = 1; fixo = true; } else if (m > 22 && esc > .75) { antes_ = m; esc -= .15; } else antes_ = 0; } som_ = nq = tq_ = 0; }
      const w = Math.round((mv ? esc : 1) * innerWidth * Math.min(devicePixelRatio || 1, 1.5, 1920 / innerWidth)), hh = Math.round(w * tela.clientHeight / Math.max(1, tela.clientWidth)); if (w !== W || hh !== H) { tela.width = W = w; tela.height = H = hh; gl.viewport(0, 0, w, hh); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, alvoT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, hh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, alvoT, 0); }
      const q = TEMA[b] || TEMA[1]; if (TEMA[b + 1] && t > .5) pega(TEMA[b + 1]); if (!U2.c) { U2 = { c: gl.getUniformLocation(p2, 'c'), res: gl.getUniformLocation(p2, 'res'), T: gl.getUniformLocation(p2, 'T'), te: gl.getUniformLocation(p2, 'te') }; gl.useProgram(p2); gl.uniform1i(U2.c, 0); }
      { const k = [b, b + 1, b - 1, ...TEMA.keys()].find((x) => x > 0 && x < TEMA.length && !(progs[x] && (progs[x].U || progs[x].ruim))); if (k) pronto(k); } // um de cada vez, começando pelos vizinhos
      const o = (t > .002 && t < .998 && pronto(b)) || pronto(0); if (!o) return; const U = o.U; gl.useProgram(o.p); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      [fotos[a], fotos[b], prof[a], prof[b], ...pega(q)].forEach((o, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, o.t); });
      gl.uniform1f(U.aA, fotos[a].a); gl.uniform1f(U.aB, fotos[b].a); gl.uniform1f(U.t, t); gl.uniform1f(U.T, T % 600); gl.uniform1f(U.sa, W / H); gl.uniform2f(U.rato, rato[0], rato[1]); gl.uniform2f(U.res, W, H); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(p2); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, alvoT); gl.uniform2f(U2.res, W, H); gl.uniform1f(U2.T, T % 600); gl.uniform1f(U2.te, t); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  };
};
