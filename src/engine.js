// WebGL2 renderer: physically based materials, wet-street reflections, interior-mapped windows,
// skinned characters, soft moon shadows, ambient occlusion, bloom and film grading.
const GL = {};
{
  const cv = document.getElementById('view');
  const gl = (GL.gl = cv.getContext('webgl2', {
    antialias: false,
    powerPreference: 'high-performance',
    alpha: false,
    depth: false,
  }));
  if (!gl) {
    document.getElementById('nogl').hidden = false;
    throw Error('WebGL2 unavailable');
  }
  const HDR = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  const H =
    '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;precision highp sampler2DShadow;\n' +
    (HDR ? '' : '#define LDR\n');
  const COMMON = `
uniform vec3 uEye,uMoon;uniform sampler2D uNoise;uniform float uTime;
const vec3 FOG=vec3(.030,.046,.092);
vec3 sky(vec3 d){float y=max(d.y,0.);vec3 c=mix(FOG*1.25,vec3(.006,.011,.032),pow(y,.42));float m=max(dot(d,uMoon),0.);return c+vec3(.22,.29,.46)*pow(m,24.)*.35+vec3(.10,.055,.022)*pow(1.-y,9.)*.55;}
vec3 fog(vec3 c,vec3 p){vec3 v=p-uEye;float l=length(v);float f=1.-exp(-pow(l*.0098,1.6));f=max(f,(1.-exp(-l*.011))*smoothstep(3.2,0.,p.y)*.55);return mix(c,FOG*1.25+vec3(.16,.2,.32)*pow(max(dot(v/l,uMoon),0.),8.)*.2,f);}
#ifdef LDR
vec4 enc(vec3 c){return vec4(sqrt(min(c*.25,1.)),1);}
#else
vec4 enc(vec3 c){return vec4(min(c,60.),1);}
#endif
`;
  const LIGHT = `
uniform vec4 uFP;uniform vec3 uFD;uniform sampler2DShadow uSh;uniform mat4 uSM;uniform vec4 uL[8];uniform vec3 uLC[8];uniform float uShOn,uCheap;
float shadow(vec3 p,vec3 N){if(uShOn<.5||uCheap>.5)return 1.;vec3 c=(uSM*vec4(p+N*.05,1)).xyz*.5+.5;if(any(lessThan(c,vec3(.01)))||any(greaterThan(c,vec3(.99))))return 1.;c.z-=.0009;
 float a=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)*6.283,s=sin(a),k=cos(a),r=0.;mat2 R=mat2(k,s,-s,k)*(1.7/uShOn);
 r+=texture(uSh,c+vec3(R*vec2(.9,.3),0));r+=texture(uSh,c+vec3(R*vec2(-.4,.85),0));r+=texture(uSh,c+vec3(R*vec2(-.8,-.5),0));r+=texture(uSh,c+vec3(R*vec2(.35,-.8),0));r+=texture(uSh,c);
 vec2 b=smoothstep(.49,.42,abs(c.xy-.5));return mix(1.,r*.2,b.x*b.y);}
float spc(vec3 N,vec3 L,vec3 V,float r){vec3 h=normalize(L+V);float nh=max(dot(N,h),0.),lh=max(dot(L,h),.12),a=r*r,a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(d*d*lh*lh*(r*4.+2.));}
vec3 lit(vec3 p,vec3 N,vec3 G,vec3 V,vec3 alb,float r,float metal,float ao){
 vec3 F0=mix(vec3(.04),alb,metal),dif=alb*(1.-metal);float sh=shadow(p,G),nv=max(dot(N,V),0.);
 vec3 amb=mix(vec3(.044,.050,.074),vec3(.040,.058,.110),N.y*.5+.5)*ao;
 float ml=max(dot(N,uMoon),0.)*sh;vec3 M=vec3(.20,.275,.47);
 vec3 c=dif*(amb+M*ml)+F0*M*(ml*spc(N,uMoon,V,r)*3.);
 for(int i=0;i<8;i++){vec3 d=uL[i].xyz-p;float R=uL[i].w,l2=dot(d,d);if(l2>=R*R)continue;float l=sqrt(l2);d/=l;float a=1.-l2/(R*R);a=a*a*(13./(11.+l2));float nl=max(dot(N,d),0.);vec3 q=uLC[i]*a;c+=dif*q*(nl+.07*ao)+F0*q*(nl*min(spc(N,d,V,r),14.));}
 if(uFP.w>0.){vec3 d=uFP.xyz-p;float l=length(d);d/=l;float cs=dot(-d,uFD),b=smoothstep(.90,.965,cs)*.55+smoothstep(.955,.992,cs);if(b>0.){float nl=max(dot(N,d),0.);vec3 q=vec3(3.0,3.1,3.0)*uFP.w*b*min(1.,.25+l*.16)/(1.+l*l*.022)*smoothstep(38.,20.,l);c+=dif*q*nl+F0*q*nl*min(spc(N,d,V,r),10.);}}
 vec3 rf=reflect(-V,N);c+=sky(rf)*(F0+(1.-F0)*pow(1.-nv,5.)*(1.-r))*(1.-r*.75)*ao*1.3;
 return c;}
`;
  const SVS = `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec3 aT;layout(location=3)in vec4 aC;uniform mat4 uVP;uniform float uFlip;out vec3 vP,vN;out vec3 vT;out vec4 vC;
void main(){vP=aP;vN=aN;vT=aT;vC=aC;vec3 p=aP;p.y*=uFlip;gl_Position=uVP*vec4(p,1);}`;
  const BVS = `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=3)in vec4 aC;layout(location=4)in vec4 m0;layout(location=5)in vec4 m1;layout(location=6)in vec4 m2;
uniform mat4 uVP;uniform float uFlip;out vec3 vP,vN,vO;out vec4 vC;
#ifdef CAR
layout(location=7)in vec4 aX;flat out float vK;out float vA;uniform float uKind;
#endif
void main(){vec3 l=aP;
#ifdef CAR
 l*=3.2767;vK=uKind;vA=aX.x;
#endif
 vec4 p=vec4(l,1);vO=l;vP=vec3(dot(m0,p),dot(m1,p),dot(m2,p));vec3 a=vec3(m0.x,m1.x,m2.x),b=vec3(m0.y,m1.y,m2.y),c=vec3(m0.z,m1.z,m2.z);vN=a*aN.x/dot(a,a)+b*aN.y/dot(b,b)+c*aN.z/dot(c,c);vC=aC;vec3 q=vP;q.y*=uFlip;gl_Position=uVP*vec4(q,1);}`;
  const KVS = `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;layout(location=3)in vec4 aW;layout(location=4)in vec4 aB;layout(location=5)in vec2 aX;
uniform mat4 uVP;uniform float uFlip;uniform vec4 uB[51];out vec3 vP,vN,vO;out vec4 vC,vW;out vec2 vX;
void main(){vec4 p=vec4(aP*3.2767,1);int a=int(aB.x*255.+.5)*3,b=int(aB.y*255.+.5)*3;float w=aB.z;vec4 r0=mix(uB[b],uB[a],w),r1=mix(uB[b+1],uB[a+1],w),r2=mix(uB[b+2],uB[a+2],w);
vP=vec3(dot(r0,p),dot(r1,p),dot(r2,p));vN=vec3(dot(r0.xyz,aN),dot(r1.xyz,aN),dot(r2.xyz,aN));vO=p.xyz;vC=aC;vW=aW;vX=aX;vec3 q=vP;q.y*=uFlip;gl_Position=uVP*vec4(q,1);}`;
  // walls, roofs, props: texture arrays with normal maps; windows trace a small room behind the glass
  const SFS = `in vec3 vP,vN,vT;in vec4 vC;out vec4 o;uniform sampler2DArray uTex,uNra;
float h1(float n){return fract(sin(n*91.345)*47453.5);}
vec3 room(vec2 uv,vec4 d,float s,float lit,float shop){float dep=shop>.5?5.5:3.2;float W=1./max(d.w,.01);vec3 p=vec3(uv,0.);d.z=max(d.z,.02);vec3 t=vec3(((d.x>0.?1.:0.)-p.x)/d.x,((d.y>0.?1.:0.)-p.y)/d.y,dep/d.z);t=abs(t);float m=min(t.x,min(t.y,t.z));vec3 q=p+d.xyz*m;
 vec3 w=mix(vec3(.50,.30,.17),vec3(.30,.36,.30),h1(s));w=mix(w,vec3(.52,.42,.30),h1(s+3.));vec3 c;
 if(m==t.z){c=w*(.7+.3*q.y);if(shop>.5){float kd=floor(h1(s+7.)*3.);vec2 g=vec2(q.x*floor(W*2.1+1.),q.y*8.);vec2 i=floor(g),f=fract(g);float k=h1(dot(i,vec2(7.3,13.7))+s*50.);
   if(q.y<.72){c=vec3(.16,.09,.05);if(k>.12){float e=step(.06,f.x)*step(f.x,.94)*step(f.y,.35+k*.5);vec3 it=kd<1.?vec3(.55,.2,.12)*(.4+k):kd<2.?vec3(k,h1(k),h1(k+2.))*.6:mix(vec3(.6,.55,.4),vec3(.15,.3,.35),h1(k+1.));it*=.6+.4*step(.5,fract(f.x*(2.+floor(k*4.))));c=mix(c,it,e);}c*=mix(1.,.3,step(.9,f.y));c*=mix(1.,.35,step(.985,abs(fract(q.x*floor(W*.4+1.))-.5)*2.));}
   else{float cl=smoothstep(.16,.15,length((q.xy-vec2(.5+.2*(h1(s+4.)-.5),.86))*vec2(3.,1.)));c=mix(c,vec3(.9,.8,.55)*.8,cl*.5);}}
  else{vec2 g=vec2(q.x*3.,q.y*2.);vec2 i=floor(g),f=fract(g);float k=h1(dot(i,vec2(7.3,13.7))+s*50.);if(q.y<.6&&k>.25){float e=step(.12,f.x)*step(f.x,.86)*step(f.y,.3+k*.6);c=mix(c,vec3(k,h1(k),h1(k+2.))*.45+.05,e);}else if(q.y>.6&&k>.55){float e=step(.25,f.x)*step(f.x,.75)*step(.15,f.y)*step(f.y,.7);c=mix(c,vec3(.12,.1,.08)+.5*vec3(h1(k),h1(k+1.),h1(k+4.)),e);}}}
 else if(m==t.y){if(d.y>0.){float n=shop>.5?floor(W*.45+1.):1.;vec2 l=vec2(fract(q.x*n)-.5,(fract(q.z/dep*(shop>.5?2.:1.))-.5)*1.2);c=mix(vec3(.34,.31,.27),vec3(7.,5.9,4.2),smoothstep(.17,.10,length(l)));}else{vec2 g=floor(vec2(q.x*W*1.6,q.z*1.6));c=mix(vec3(.20,.12,.07),vec3(.10,.07,.05),mod(g.x+g.y,2.));}}
 else c=w*.55*(.7+.3*step(.5,fract(q.z*.7)));
 if(shop>.5){for(int j=0;j<2;j++){float z=.8+float(j)*1.5;vec3 r=p+d.xyz*(z/d.z);if(z/d.z<m){float n=floor(W*(.5+float(j)*.22)+1.);float ix=floor(r.x*n),k=h1(ix+float(j)*17.+s*31.);vec2 f=vec2(fract(r.x*n)-.5,r.y);if(k>.45){float cw=W/n;float b=k>.76?max(step(length((f-vec2(0,.62))*vec2(cw/2.6,1.)),.042),step(abs(f.x)*cw,.24-.12*smoothstep(.3,.56,f.y))*step(f.y,.565)*step(.1,f.y)):step(abs(f.x)*cw,.75)*step(f.y,.22+.1*k);c=mix(c,mix(vec3(.10,.07,.05),vec3(h1(k+3.),h1(k+5.),h1(k+8.))*.5,.75)*(.85-.2*float(j)),b);}}}}
 c*=mix(1.2,.5,q.z/dep);if(shop<.5){float cu=max(step(uv.x,.24+.05*sin(uv.y*3.)),step(.76-.05*sin(uv.y*3.),uv.x))*step(.45,h1(s+9.));c=mix(c,vec3(.42,.27,.17)*(.7+.3*sin(uv.x*160.)),cu);float bl=step(1.-h1(s+11.)*.55,uv.y)*step(.6,h1(s+12.));c=mix(c,vec3(.5,.42,.3)*(.85+.15*sin(uv.y*220.)),bl);}
 return c*(lit>.5?vec3(1.5,1.08,.66)*1.25:vec3(.03,.04,.066));}
void main(){
 vec4 A=texture(uTex,vT);
#ifdef FOLI
 if(A.a<.42)discard;A.a=0.;
#endif
 vec4 Q=texture(uNra,vT);vec3 V=normalize(uEye-vP),G=normalize(vN);if(dot(G,V)<0.)G=-G;
 vec3 N=G;float layer=floor(vT.z+.5);vec3 tint=pow(vC.rgb,vec3(2.2)),alb=pow(A.rgb,vec3(2.2));alb*=mix(tint,vec3(1),A.a);
 float rough=Q.b,sp=Q.a,em=0.,ao=1.;vec3 T=normalize(abs(G.y)>.9?vec3(1,0,0):vec3(G.z,0,-G.x)),B=cross(G,T);
 vec4 n1=texture(uNoise,abs(G.y)>.7?vP.xz*.21:vec2(vP.x+vP.z,vP.y)*.21),n2=texture(uNoise,abs(G.y)>.7?vP.xz*1.3:vec2(vP.x+vP.z,vP.y)*1.3);
 if(uCheap<.5){vec2 t=(Q.rg*2.-1.)*step(.5,layer)+(n2.rg*2.-1.)*.22;N=normalize(G+T*t.x+B*t.y);}
 if(layer<.5){rough=.62;}
 alb*=.78+.44*n1.b;alb*=mix(1.,.62+.38*n1.a,smoothstep(3.,.0,vP.y)*(abs(G.y)<.5?1.:0.));ao=mix(.45,1.,smoothstep(-.1,1.1,vP.y+(abs(G.y)<.5?0.:1.)))*(.55+.45*smoothstep(0.,.5,Q.b));
 vec3 add=vec3(0);
#ifndef FOLI
 if(sp>.3){float L=step(.75,sp),shop=step(3.5,layer)*step(layer,6.5);vec3 d=-V;vec3 td=normalize(vec3(dot(d,T),d.y,-dot(d,G)));vec2 uv=fract(vT.xy);uv.y=1.-uv.y;float tp=dot(vP,T);vec2 ds=vec2((abs(dFdx(vT.x))+abs(dFdy(vT.x)))/max(abs(dFdx(tp))+abs(dFdy(tp)),1e-5),(abs(dFdx(vT.y))+abs(dFdy(vT.y)))/max(abs(dFdx(vP.y))+abs(dFdy(vP.y)),1e-5));ds=clamp(ds,vec2(.02),vec2(2.));if(layer>7.5&&layer<15.5&&layer>14.5)add=alb*(1.4+n1.b);else add=room(uv,vec4(td.x*ds.x,td.y*ds.y,td.z,ds.x),vC.a*37.,L,shop);
  float fr=.05+.95*pow(1.-max(dot(G,V),0.),5.);vec3 r=reflect(-V,normalize(G+(n1.rgb-.5)*.03));add=add*(1.-fr)+sky(r)*fr*2.2;alb*=.02;rough=.07;N=G;sp=1.;
  float fs=smoothstep(.62,.95,n2.b*.5+abs(uv.x-.5)*.7+abs(uv.y-.45)*.75);alb=mix(alb,vec3(.5,.58,.68),fs*.55*(1.-shop));add*=1.-fs*.45;}
 else em=vC.a>1.?vC.a-1.:0.;
#endif
 float sn=smoothstep(.40,.62,G.y+(n1.b-.5)*.55+(n2.b-.5)*.35)*step(vC.a,1.);if(layer>9.5&&layer<10.5)sn*=smoothstep(.32,.56,n1.b*.7+n2.b*.3+(G.y-.8)*1.);
#ifdef FOLI
 sn=smoothstep(.48,.7,A.g*.55+n1.b*.3+max(vN.y,0.)*.25)*vC.a;
#endif
 if(sn>0.){vec3 sN=normalize(G+vec3(n1.r-.5,0,n1.g-.5)*.8+vec3(n2.r-.5,0,n2.g-.5)*.35);alb=mix(alb,vec3(.66,.74,.86),sn);N=normalize(mix(N,sN,sn));rough=mix(rough,.55,sn);}
 vec3 c=lit(vP,N,G,V,alb,clamp(rough,.06,1.),0.,ao)+add+tint*em*5.;
 o=enc(fog(c,vP));}`;
  const GFS = `in vec3 vP,vN,vT;in vec4 vC;out vec4 o;uniform sampler2D uGround,uMask,uRefl;uniform vec4 uGR;uniform vec2 uRes;uniform float uRfOn;
void main(){vec2 x=vP.xz,uv=(x-uGR.xy)/uGR.zw;vec3 bc=texture(uGround,uv).rgb,m=texture(uMask,uv).rgb;vec4 n0=texture(uNoise,x*.043),n1=texture(uNoise,x*.19),n2=texture(uNoise,x*.83),n3=texture(uNoise,x*3.1);
 vec3 V=uEye-vP;float dist=length(V);V/=dist;float nf=1./(1.+dist*.035);
 float road=smoothstep(.45,.6,m.r+(n2.b-.5)*.1),sn=smoothstep(.44,.56,m.b+(n1.b-.5)*.42+(n2.b-.5)*.22+(n0.b-.5)*.22),pt=smoothstep(.38,.62,m.g-(n2.b*.35+n3.b*.25-.22));
 vec3 as=vec3(.026,.028,.034)*(.65+.8*n3.b)*(.7+.6*n1.b);float ck=smoothstep(.035,.0,abs(n1.b-n0.a*.35-.32))*.7;float tc=smoothstep(.02,.006,abs(texture(uNoise,x*.021).b-.5)*(.6+n1.b))*step(.52,n0.a);as=mix(as*(1.-ck),vec3(.008),tc*.85);
 vec3 co=vec3(.17,.165,.16)*(.62+.5*n2.b+.25*n3.b);vec2 j=abs(fract(x/1.6)-.5);float jt=smoothstep(.482,.497,max(j.x,j.y));co*=1.-jt*.65;co*=.8+.35*fract(sin(dot(floor(x/1.6),vec2(12.9,78.2)))*437.5);
 float bk=pt*(1.-road);if(bk>.01){vec2 q=vec2(x.x+x.y,x.x-x.y)*vec2(4.2,8.4);q.x+=step(1.,mod(q.y,2.))*.5;vec2 f=abs(fract(q)-.5);float mo=smoothstep(.40,.48,max(f.x*1.02,f.y));co=mix(co,vec3(.23,.075,.045)*(.6+.8*fract(sin(dot(floor(q),vec2(12.9,78.2)))*437.5))*(1.-mo*.6),bk);}vec3 alb=mix(co,as,road);vec3 pc=pow(bc,vec3(2.2));alb=mix(alb,(pc.r>pc.b*1.7?vec3(.55,.33,.05):vec3(.55,.57,.6))*(.6+.5*n3.b),pt*road);
 float bl=clamp((bc.r-bc.g*1.25-.02)*4.,0.,1.);if(pt>.2)bl=0.;
 vec2 g=((n2.rg-.5)*.5+(n3.rg-.5)*mix(.55,.85,road))*nf;
 float wet=road*smoothstep(.46,.56,n0.b*.62+n1.b*.40)*(1.-sn)*(1.-pt*.4),dmp=mix(.35,1.,road)*(1.-sn);
 float rough=mix(.72,.36,dmp);rough=mix(rough,.06,wet);g*=1.-wet*.93;alb*=mix(1.,.55,wet*.8);
 vec3 sa=mix(vec3(.60,.68,.80),vec3(.30,.29,.28),clamp((1.-m.b)*1.1+(n2.b-.6)*.4,0.,.8)*(.35+.65*road));alb=mix(alb,sa,sn);rough=mix(rough,.5,sn);
 g=mix(g,((n0.rg-.5)*.7+(n1.rg-.5)*1.15+(n2.rg-.5)*.55+(n3.rg-.5)*.25*nf),sn);
 g+=(1.-road)*(1.-sn)*jt*.2;alb=mix(alb,vec3(.062,.004,.005),bl*.85);
 vec3 N=normalize(vec3(g.x,1.,g.y));float ao=mix(1.,.72+.28*n1.b,sn);
 vec3 c=lit(vP,N,vec3(0,1,0),V,alb,rough,0.,ao);
 if(sn>.2){float s=fract(sin(dot(floor(x*55.),vec2(127.1,311.7))+floor(dot(V,vec3(9,7,11))*3.))*43758.5);c+=step(.9965,s)*nf*nf*vec3(.5,.62,.8)*sn*1.6*smoothstep(18.,4.,dist);}
 float rs=(1.-sn)*(1.-smoothstep(.06,.60,rough));if(uRfOn>.5&&rs>.02){float F=.06+.94*pow(1.-max(V.y,0.),3.);vec2 q=gl_FragCoord.xy/uRes+N.xz*vec2(.05,.09);float bq=.004+rough*.05;vec3 r=vec3(0);for(int i=0;i<6;i++){float k=float(i)/5.-.5;r+=texture(uRefl,q+vec2(k*bq*.35*(mod(float(i),2.)*2.-1.),k*bq*2.2)).rgb;}
#ifdef LDR
 r=r*r*4.*6.;
#endif
 c+=min(r/6.,vec3(8.))*F*rs*1.25;}
 o=enc(fog(c,vP));}`;
  const BFS = `in vec3 vP,vN,vO;in vec4 vC;out vec4 o;
#ifdef CAR
flat in float vK;in float vA;
float seg(vec2 p,vec2 a,vec2 b){return (b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);}
#endif
void main(){vec3 V=normalize(uEye-vP),G=normalize(vN);if(dot(G,V)<0.)G=-G;vec4 n2=texture(uNoise,vO.xz*1.7+vO.y*1.1);vec3 alb=pow(vC.rgb,vec3(2.2)),N=G,add=vec3(0);float r=.6,mt=0.,ao=1.;
#ifdef CAR
 ao=vA;float T=step(.5,vK);vec2 s=vO.zy;float X=abs(vO.x);r=.22;
 vec2 a0=mix(vec2(-1.52,1.0),vec2(-.52,1.12),T),a1=mix(vec2(-.98,1.38),vec2(-.42,1.66),T),a2=mix(vec2(.12,1.38),vec2(.42,1.68),T),a3=mix(vec2(.92,1.0),vec2(.98,1.12),T);
 float ins=min(min(seg(s,a3,a2)/length(a2-a3),seg(s,a2,a1)/length(a1-a2)),min(seg(s,a1,a0)/length(a0-a1),s.y-a0.y));bool side=abs(G.y)<.62&&X>.45;
 float gls=0.;if(side)gls=step(0.,ins)*step(.035,abs(s.x-mix(-.28,-9.,T)));else if(s.y>a0.y+.02&&s.y<a1.y+.02&&X<mix(.72,.76,T)-(s.y-1.)*.25&&abs(vO.z)<3.)gls=1.;
 if(T>.5&&vO.z<-.65)gls=0.;
 float zf=mix(2.2,2.38,T),hl=step(zf-.22,vO.z)*step(.42,X)*step(X,.78)*step(abs(vO.y-mix(.72,.86,T)),.085),zr=mix(-2.22,-2.52,T),tl=step(vO.z,zr+.14)*step(.45,X)*step(X,.86)*step(abs(vO.y-mix(.78,.86,T)),.075);
 float gr=step(zf-.16,vO.z)*step(X,.4)*step(abs(vO.y-mix(.68,.82,T)),.09),lo=step(vO.y,.45);
 float dl=0.;if(side&&gls<.5){float z=vO.z;dl=max(max(step(abs(z-mix(-.28,-9.,T)),.009),step(abs(z-mix(.88,1.0,T)),.009)),step(abs(z-mix(-1.12,-.6,T)),.009))*step(.42,vO.y);dl=max(dl,step(abs(vO.y-.5),.012));float hd=max(step(abs(z-mix(-.08,-.42,T)),.075),step(abs(z+.98),.075)*(1.-T))*step(abs(vO.y-mix(.86,.95,T)),.014);alb=mix(alb,vec3(.6),hd);mt=hd;}
 alb*=.75+.4*n2.b;alb=mix(alb,vec3(.075,.028,.012),smoothstep(.62,.75,n2.b*.7+texture(uNoise,vO.zy*.33).b*.45-vO.y*.12));alb*=1.-dl*.92;
 if(gls>.5){alb=vec3(.006,.009,.014);r=.05;add=sky(reflect(-V,G))*.5;}if(hl>.5){alb=vec3(.7);r=.1;add+=vec3(.05,.055,.06);}if(tl>.5){alb=vec3(.3,.008,.006);r=.15;add+=vec3(.05,.001,.001);}if(gr>.5){alb=vec3(.02)+.3*step(.5,fract(vO.y*26.));mt=.6;}if(lo>.5){alb=vec3(.022);r=.7;}
 vec4 n1=texture(uNoise,vP.xz*.35);float sn=smoothstep(.62,.8,G.y+(n1.b-.5)*.6+(n2.b-.5)*.3);alb=mix(alb,vec3(.62,.71,.84),sn);r=mix(r,.55,sn);add*=1.-sn;mt*=1.-sn;N=normalize(G+(n2.rgb-.5)*mix(.04,.55,sn));ao*=smoothstep(.0,.6,vP.y)*.6+.4;
#else
 if(vC.a<0.){mt=.85;r=-vC.a;alb*=.8+.4*n2.b;}else add=alb*vC.a*5.;alb*=.8+.4*n2.b;N=normalize(G+(n2.rgb-.5)*.25);
#endif
 o=enc(fog(lit(vP,N,G,V,alb,r,mt,ao)+add,vP));}`;
  const KFS = `in vec3 vP,vN,vO;in vec4 vC,vW;in vec2 vX;out vec4 o;uniform vec3 uT[5];uniform float uHit,uSeed,uPat,uHS;uniform vec3 uEyeC;
float ln(float v,float w){float f=abs(fract(v)-.5);return smoothstep(w,w*.6,f);}
void main(){vec3 V=normalize(uEye-vP),G=normalize(vN);if(dot(G,V)<0.)G=-G;vec3 b=abs(normalize(vN));vec2 s=vec2(uSeed*.37,uSeed*.61);
 vec4 a=texture(uNoise,vO.xy*2.3+s),a2=texture(uNoise,vO.zy*1.6-s),d=texture(uNoise,vO.xy*9.),e=texture(uNoise,vO.zy*9.+.3);vec4 f=mix(d,e,smoothstep(.4,.7,b.x)),k=texture(uNoise,(b.x>.6?vO.zy:vO.xy)*27.);
 vec3 T0=pow(uT[0],vec3(2.2)),T4=pow(uT[4],vec3(2.2));float cl=vW.x+vW.y,sk=vW.z,an=atan(vO.x,vO.z+.02);
 vec2 cq=abs(vO.x)>.24?vec2(vO.z*14.,(abs(vO.x)*.574-vO.y*.819)*14.):vec2(an*2.2,vO.y*13.);
 if(uPat>.5&&uPat<1.5){float p=ln(cq.x,.26),q=ln(cq.y,.26);T0=mix(T0,T4,.5*p+.5*q);T0*=1.-.45*max(ln(cq.x*1.+.31,.05),ln(cq.y+.31,.05));}
 else if(uPat>1.5&&uPat<2.5){float y=cq.y*.75,st=ln(y,.34);vec2 g=vec2(cq.x*5.,y*6.);float z=step(.5,fract(g.x+floor(g.y)*.5));T0=mix(T0,T4,st*mix(1.,z,step(.18,abs(fract(y)-.5))));T0*=.75+.25*sin(vO.y*620.);}
 else if(uPat>2.5&&uPat<3.5)T0=mix(T0,T4,step(.5,fract(cq.y*.9)));
 else if(uPat>3.5&&uPat<4.5){float r=max(step(abs(vO.y-1.16),.028),step(abs(vO.y-1.03),.028));r=max(r,step(abs(abs(vO.x)-.1),.022)*step(1.16,vO.y)*step(abs(vO.x),.2));T0=mix(vec3(.75,.24,.02),vec3(.75,.78,.7),r);}
 else if(uPat>4.5){float c1=smoothstep(.48,.52,a.b*.6+a2.b*.4),c2=smoothstep(.55,.58,a2.a);T0=mix(mix(T0,T4,c1),T0*.35,c2);}
 vec3 t=vec3(1)*(1.-clamp(vW.x+vW.y+vW.z+vW.w,0.,1.))+T0*vW.x+pow(uT[1],vec3(2.2))*vW.y+pow(uT[2],vec3(2.2))*vW.z+pow(uT[3],vec3(2.2))*vW.w;
 vec3 alb=pow(vC.rgb,vec3(2.1))*t*.60;float nf=uCheap>.5?0.:smoothstep(14.,3.,length(uEye-vP));
 float wv=sin(vO.y*760.)*sin((vO.x+vO.z)*760.),tw=sin((vO.y+vO.x+vO.z)*520.);alb*=1.+nf*(vW.x*wv*.13+vW.y*tw*.16+cl*(f.b-.5)*.6+(k.b-.5)*.5);
 alb*=mix(1.,.72+.56*a.b,.8);if(uT[1].b>uT[1].r*1.3){float wn=smoothstep(.07,.0,abs(vO.y-.52))*smoothstep(-.02,.05,vO.z)+smoothstep(.12,.0,abs(vO.y-.76))*smoothstep(.02,.08,vO.z)*.6;alb*=1.+vW.y*wn*.9;}
 // dead skin: mottling, veins, bruising, raw patches
 float dead=step(.01,uEyeC.r+uEyeC.b);alb*=mix(vec3(1),vec3(.62,.70,.60),sk*dead);float rt=smoothstep(.60,.70,a2.b*.55+f.b*.3+a.a*.2)*sk*dead;alb=mix(alb,alb*vec3(.55,.66,.62),sk*dead*smoothstep(.5,.72,a.a));alb=mix(alb,alb*vec3(.72,.42,.52),sk*dead*smoothstep(.55,.7,a2.a)*.8);
 float vn=smoothstep(.028,.0,abs(a.b*.7+f.b*.3-.5))*sk*dead;alb=mix(alb,alb*vec3(.38,.36,.62),vn*.75);alb=mix(alb,vec3(.062,.006,.005)*(.6+k.b),rt*.92);
 float bw=max(rt,smoothstep(.12,.02,alb.g/max(alb.r,.001)*.5));
 vec3 N=normalize(G+(f.rgb-.5)*vec3(.9,.9,.5)*mix(.30,.62,cl)+(k.rgb-.5)*vec3(.9,.9,.4)*nf*.55+(a.rgb-.5)*.25);float r=clamp(1.-vX.y+.14*(f.b-.5)-sk*.12*(k.b-.3),.12,1.);r=mix(r,.24,clamp(bw,0.,1.)*.8);
 float ey=smoothstep(.55,.8,vC.a)*step(.75,vC.a);vec3 add=vec3(0);
 // eyes: sclera, iris and pupil drawn from the bind pose
 vec2 q=vec2(abs(vO.x)/uHS-.0318,(vO.y-1.55)/uHS+1.55-1.6752);float er=length(q);float isE=smoothstep(.0182,.0168,length(vec3(q,vO.z/uHS-.0735)))*step(.06,vO.z/uHS);
 if(isE>.01){vec3 ir=dead>.5?uEyeC*.12+vec3(.25,.24,.2):vec3(.10,.16,.20);vec3 ec=mix(mix(vec3(.50,.47,.42),vec3(.20,.13,.07),dead),vec3(.16,.015,.012),smoothstep(.008,.0165,er)*(.45+.55*step(.5,f.b))*dead);ec=mix(ec,ir,smoothstep(.0092,.0080,er));ec=mix(ec,vec3(.004),smoothstep(mix(.0044,.0026,dead),mix(.0035,.0018,dead),er));ec*=mix(1.,.18,smoothstep(.0045,.0095,q.y));alb=mix(alb,ec,isE);r=mix(r,.08,isE);N=normalize(mix(N,G,isE));add+=uEyeC*.3*smoothstep(.0098,.006,er)*smoothstep(.0018,.0034,er)*isE*(1.-smoothstep(.005,.0085,q.y));}
 vec3 c=lit(vP,N,G,V,alb,r,0.,vX.x*vX.x);float rim=pow(1.-max(dot(N,V),0.),3.);c+=rim*vX.x*(vec3(.045,.065,.13)+alb*.3);c+=alb*sk*vec3(.05,.018,.012)*vX.x+alb*vX.x*(vec3(.040,.050,.080)*(1.+.4*N.y)+vec3(.05,.052,.06)*max(dot(N,V),0.));
 c+=add+(vC.a>.2&&vC.a<.75?alb*vC.a*3.5:vec3(0));c=mix(c,vec3(1.1,.12,.05)*(.3+rim),uHit*.4);
 o=enc(fog(c,vP));}`;
  const DFS = `void main(){}`;
  const DAF = `in vec3 vT;uniform sampler2DArray uTex;void main(){if(texture(uTex,vT).a<.42)discard;}`;
  const QVS = `out vec2 q;void main(){q=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(q*2.-1.,.99999,1);}`;
  const SKF = `in vec2 q;out vec4 o;uniform vec3 r,u,f;float h(vec3 p){return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.5);}
void main(){vec2 k=q*2.-1.;vec3 d=normalize(f+r*k.x+u*k.y);vec3 c=sky(d);float m=dot(d,uMoon);vec2 w=d.xz/max(d.y+.12,.05);float cl=texture(uNoise,w*.035+uTime*.0007).b*.6+texture(uNoise,w*.11-uTime*.001).b*.4;cl=smoothstep(.44,.72,cl)*smoothstep(.02,.25,d.y);
 float md=smoothstep(.99935,.9996,m);vec3 g=floor(d*210.);float st=step(.9972,h(g))*smoothstep(.06,.4,d.y);c+=st*vec3(.5,.55,.7)*h(g+3.)*(1.-cl);c+=md*vec3(3.2,3.3,3.4)*(.72+.4*texture(uNoise,d.xy*9.).b)*(1.-cl*.8);
 c=mix(c,vec3(.022,.03,.058)+vec3(.30,.36,.5)*pow(max(m,0.),10.)*.35,cl*.8);o=enc(c);}`;
  const PVS = `layout(location=0)in vec4 a;layout(location=1)in vec4 c;uniform mat4 uVP;uniform float uH;out vec4 v;void main(){gl_Position=uVP*vec4(a.xyz,1);gl_PointSize=clamp(a.w*uH/gl_Position.w,1.,700.);v=c;}`;
  const PFS = `in vec4 v;out vec4 o;void main(){float d=length(gl_PointCoord-.5)*2.,a=max(1.-d,0.);vec3 c=v.rgb*(v.a>1.5?a*a*a:v.a>.5?a*a:smoothstep(1.,.3,d));
#ifdef LDR
c=sqrt(c*.25)*.5;
#endif
o=vec4(c,1);}`;
  const DEC = HDR ? '#define D(c) (c)\n' : '#define D(c) ((c)*(c)*4.)\n';
  const DWN =
    `in vec2 q;out vec4 o;uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0);for(int i=0;i<4;i++){vec2 d=vec2(i&1,i>>1)*2.-1.;vec3 s=D(texture(t,q+d*px).rgb);if(th>0.)s/=1.+max(s.r,max(s.g,s.b))*.25;c+=s;}c*.25;c*=.25;if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th*.45,th*1.7,l)*1.2;}o=vec4(HDRE(c),1);}`
      .replace('c*.25;', '')
      .replace('HDRE(c)', HDR ? 'c' : 'sqrt(min(c*.25,1.))');
  const UPS = `in vec2 q;out vec4 o;uniform sampler2D t;uniform vec2 px;void main(){vec3 c=vec3(0);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)c+=texture(t,q+vec2(x,y)*px).rgb*float((2-abs(x))*(2-abs(y)));o=vec4(c/16.,1);}`;
  const AOF = `out vec4 o;uniform sampler2D t;uniform vec2 px;uniform vec4 pr;float z(vec2 u){float d=texture(t,u).r*2.-1.;return pr.y/(d+pr.x);}
void main(){vec2 q=(floor(gl_FragCoord.xy)*2.+.5)*px;float c=z(q);if(c>70.){o=vec4(1);return;}vec2 k=pr.zw;vec3 P=vec3((q*2.-1.)*k*c,c);vec2 e=px*1.;float zx=z(q+vec2(e.x,0)),zX=z(q-vec2(e.x,0)),zy=z(q+vec2(0,e.y)),zY=z(q-vec2(0,e.y));
 vec3 dx=abs(zx-c)<abs(zX-c)?vec3(((q+vec2(e.x,0))*2.-1.)*k*zx,zx)-P:P-vec3(((q-vec2(e.x,0))*2.-1.)*k*zX,zX);vec3 dy=abs(zy-c)<abs(zY-c)?vec3(((q+vec2(0,e.y))*2.-1.)*k*zy,zy)-P:P-vec3(((q-vec2(0,e.y))*2.-1.)*k*zY,zY);vec3 n=normalize(cross(dy,dx));if(n.z>0.)n=-n;
 ivec2 ip=ivec2(gl_FragCoord.xy)&3;float a=float((ip.x*4+ip.y*7+(ip.x^ip.y)*6)&15)/16.*6.283,s=0.;float R=min(.55/(c*k.y)*.5,.09);for(int i=0;i<9;i++){float r=(float(i)+.6)/9.,g=a+float(i)*2.4;vec2 u=q+vec2(cos(g)*k.y/k.x,sin(g))*r*R;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)continue;u=(floor(u/px)+.5)*px;float d=z(u);vec3 v=vec3((u*2.-1.)*k*d,d)-P;float l=dot(v,v);s+=max(dot(v,n)-.02*c*.1-.012,0.)/(l+.02)*smoothstep(1.1,.3,sqrt(l));}
 o=vec4(clamp(1.-s*.2,0.,1.));}`;
  const CMP = `in vec2 q;out vec4 o;uniform sampler2D t,b,a;uniform vec2 ap;uniform float uAO,uTime,uHurt;
void main(){vec3 c=D(texture(t,q).rgb);if(uAO>.5){float s=0.;vec2 u=floor(q/ap+.5)*ap;for(int x=0;x<2;x++)for(int y=0;y<2;y++)s+=texture(a,u+(vec2(x,y)*2.-1.)*ap).r;s*=.25;float l=dot(c,vec3(.3,.6,.1));c*=mix(s,1.,smoothstep(.5,2.5,l));}
 c+=D(texture(b,q).rgb)*.32;c*=1.7;
 vec2 v=q-.5;c*=1.-dot(v,v)*.95;
 c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(.4545));
 float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.04);c=mix(c,c*c*(3.-2.*c),.38);c+=vec3(-.004,.0,.014)*(1.-l);c=mix(c,vec3(l)*vec3(1.1,.75,.7),uHurt*.7);
 c+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime)*91.,vec2(12.9898,78.233)))*43758.5)-.5)*.026;o=vec4(c,dot(c,vec3(.3,.59,.11)));}`;
  const FXA = `in vec2 q;out vec4 o;uniform sampler2D t;uniform vec2 px;void main(){vec4 m=texture(t,q);float a=texture(t,q+vec2(-1,-1)*px).a,b=texture(t,q+vec2(1,-1)*px).a,c=texture(t,q+vec2(-1,1)*px).a,d=texture(t,q+px).a,lo=min(m.a,min(min(a,b),min(c,d))),hi=max(m.a,max(max(a,b),max(c,d)));if(hi-lo<max(.035,hi*.09)){o=m;return;}
 vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float r=1./(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03,.008));g=clamp(g*r,-7.,7.)*px;vec3 A=.5*(texture(t,q+g*(1./3.-.5)).rgb+texture(t,q+g*(2./3.-.5)).rgb),B=A*.5+.25*(texture(t,q-g*.5).rgb+texture(t,q+g*.5).rgb);float l=dot(B,vec3(.3,.59,.11));o=vec4(l<lo||l>hi?A:B,1);}`;
  const UN = { uTex: 0, uGround: 1, uSh: 2, uNra: 3, uNoise: 4, uMask: 5, uRefl: 6, t: 7, b: 8, a: 9 };
  function prog(v, f, d = '') {
    const p = gl.createProgram();
    for (const [t, s] of [
      [gl.VERTEX_SHADER, v],
      [gl.FRAGMENT_SHADER, f],
    ]) {
      const h = gl.createShader(t);
      gl.shaderSource(h, H + DEC + d + s);
      gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h) + s.slice(0, 60));
      gl.attachShader(p, h);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const u = {};
    gl.useProgram(p);
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
      const a = gl.getActiveUniform(p, i);
      const k = a.name.replace('[0]', '');
      u[k] = gl.getUniformLocation(p, a.name);
      if (k in UN && a.type != gl.FLOAT) gl.uniform1i(u[k], UN[k]);
    }
    return { p, u };
  }
  const CL = COMMON + LIGHT;
  const PR = {
    s: prog(SVS, CL + SFS),
    f: prog(SVS, CL + SFS, '#define FOLI\n'),
    g: prog(SVS, CL + GFS),
    b: prog(BVS, CL + BFS),
    c: prog(BVS, CL + BFS, '#define CAR\n'),
    k: prog(KVS, CL + KFS),
  };
  const DP = {
    s: prog(SVS, DFS),
    f: prog(SVS, DAF),
    b: prog(BVS, DFS),
    c: prog(BVS, DFS, '#define CAR\n'),
    k: prog(KVS, DFS),
  };
  const pSky = prog(QVS, COMMON + SKF);
  const pPt = prog(PVS, PFS);
  const pD = prog(QVS, DWN);
  const pU = prog(QVS, UPS);
  const pA = prog(QVS, AOF);
  const pC = prog(QVS, CMP);
  const pF = prog(QVS, FXA);
  // ---------- static geometry, bucketed into culled chunks ----------
  const CH = 44;
  const bk = { s: new Map(), f: new Map() };
  let kind = 's';
  GL.kind = k => (kind = k);
  GL.ys = 1;
  const put = vs => {
    let x = 0;
    let z = 0;
    for (const v of vs) {
      x += v[0];
      z += v[2];
    }
    const n = vs.length;
    const k = Math.floor(x / n / CH) + ',' + Math.floor(z / n / CH);
    let a = bk[kind].get(k);
    if (!a) bk[kind].set(k, (a = []));
    for (const v of vs) for (let i = 0; i < 13; i++) a.push(v[i]);
  };
  GL.quad = (a, b, c, d, n, t, uv, col, e = 0, ns) => {
    const [u0, v0, u1, v1] = uv;
    const N = ns || [n, n, n, n];
    const m = (p, i, u, v) => [
      p[0],
      p[1] * GL.ys,
      p[2],
      N[i][0],
      N[i][1],
      N[i][2],
      u,
      v,
      t,
      col[0],
      col[1],
      col[2],
      e,
    ];
    const A = m(a, 0, u0, v1);
    const B = m(b, 1, u1, v1);
    const C = m(c, 2, u1, v0);
    const D = m(d, 3, u0, v0);
    put([A, B, C, A, C, D]);
  };
  GL.tri = (a, b, c, col, t = 0, e = 0, ns) => {
    const x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const y = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
    const l = Math.hypot(...n) || 1;
    n = n.map(v => v / l);
    if (n[1] < -0.01) n = n.map(v => -v);
    const h = Math.abs(n[0]) > Math.abs(n[2]);
    put(
      [a, b, c].map((p, i) => {
        const q = ns ? ns[i] : n;
        return [
          p[0],
          p[1] * GL.ys,
          p[2],
          q[0],
          q[1],
          q[2],
          (h ? p[2] : p[0]) / 3.6,
          Math.abs(n[1]) < 0.3 ? p[1] / 3.6 : ((h ? p[0] : p[2]) / 3.6) * 1.15,
          t,
          col[0],
          col[1],
          col[2],
          e,
        ];
      }),
    );
  };
  function attr(l, n, ty, nm, st, o, d) {
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, n, ty, nm, st, o);
    if (d) gl.vertexAttribDivisor(l, d);
  }
  const ST = {};
  GL.bake = () => {
    let n = 0;
    for (const k of ['s', 'f']) {
      let tot = 0;
      for (const a of bk[k].values()) tot += a.length;
      const D = new Float32Array(tot);
      const R = [];
      let o = 0;
      for (const a of bk[k].values()) {
        D.set(a, o);
        const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
        for (let i = 0; i < a.length; i += 13)
          for (let j = 0; j < 3; j++) {
            b[j] = Math.min(b[j], a[i + j]);
            b[j + 3] = Math.max(b[j + 3], a[i + j]);
          }
        R.push({
          o: o / 13,
          n: a.length / 13,
          c: [(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2],
          r: Math.hypot(b[3] - b[0], b[4] - b[1], b[5] - b[2]) / 2,
        });
        o += a.length;
      }
      const v = gl.createVertexArray();
      gl.bindVertexArray(v);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, D, gl.STATIC_DRAW);
      attr(0, 3, gl.FLOAT, false, 52, 0);
      attr(1, 3, gl.FLOAT, false, 52, 12);
      attr(2, 3, gl.FLOAT, false, 52, 24);
      attr(3, 4, gl.FLOAT, false, 52, 36);
      ST[k] = { v, R };
      n += tot / 13;
      bk[k].clear();
    }
    const g = new Float32Array(6 * 13);
    [
      [-400, -400],
      [600, -400],
      [600, 700],
      [-400, -400],
      [600, 700],
      [-400, 700],
    ].forEach((p, i) => g.set([p[0], 0, p[1], 0, 1, 0], i * 13));
    const v = gl.createVertexArray();
    gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, g, gl.STATIC_DRAW);
    attr(0, 3, gl.FLOAT, false, 52, 0);
    attr(1, 3, gl.FLOAT, false, 52, 12);
    ST.g = v;
    return n;
  };
  // ---------- instanced bevelled boxes and tubes ----------
  const CB = [];
  {
    const k = 0.44;
    const h = 0.5;
    const add = (p, n) => {
      const l = Math.hypot(...n);
      for (const v of p) CB.push(...v, n[0] / l, n[1] / l, n[2] / l);
    };
    const pt = (s, a) => s.map((v, i) => v * (i == a ? h : k));
    for (let a = 0; a < 3; a++) {
      const b = (a + 1) % 3;
      const c = (a + 2) % 3;
      for (const s of [1, -1]) {
        const q = [
          [1, 1],
          [-1, 1],
          [-1, -1],
          [1, -1],
        ].map(([x, y]) => {
          const v = [0, 0, 0];
          v[a] = s;
          v[b] = x;
          v[c] = y;
          return pt(v, a);
        });
        const A = [0, 0, 0];
        A[a] = s;
        add([q[0], q[1], q[2], q[0], q[2], q[3]], A);
        for (const s2 of [1, -1]) {
          const e = [];
          for (const w of [1, -1]) {
            const v = [0, 0, 0];
            v[a] = s;
            v[b] = s2;
            v[c] = w;
            e.push(pt(v, a), pt(v, b));
          }
          const n = [0, 0, 0];
          n[a] = s;
          n[b] = s2;
          add([e[0], e[1], e[3], e[0], e[3], e[2]], n);
        }
      }
    }
    for (const x of [1, -1])
      for (const y of [1, -1])
        for (const z of [1, -1])
          add(
            [0, 1, 2].map(a => pt([x, y, z], a)),
            [x, y, z],
          );
  }
  const nCB = CB.length / 6;
  for (let i = 0; i < 14; i++) {
    const p = [i, i + 1].map(j => [Math.cos((j / 14) * 6.2832), Math.sin((j / 14) * 6.2832)]);
    const v = (k, z, n) => [p[k][0] * 0.5, p[k][1] * 0.5, z, ...(n || [p[k][0], p[k][1], 0])];
    CB.push(...v(0, -0.5), ...v(1, -0.5), ...v(1, 0.5), ...v(0, -0.5), ...v(1, 0.5), ...v(0, 0.5));
    for (const s of [1, -1])
      CB.push(0, 0, 0.5 * s, 0, 0, s, ...v(0, 0.5 * s, [0, 0, s]), ...v(1, 0.5 * s, [0, 0, s]));
  }
  const nTB = CB.length / 6 - nCB;
  const MAX = 2600;
  const mkI = () => {
    const v = gl.createVertexArray();
    gl.bindVertexArray(v);
    const b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(CB), gl.STATIC_DRAW);
    attr(0, 3, gl.FLOAT, false, 24, 0);
    attr(1, 3, gl.FLOAT, false, 24, 12);
    const i = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, i);
    gl.bufferData(gl.ARRAY_BUFFER, MAX * 64, gl.DYNAMIC_DRAW);
    for (const [l, o] of [
      [4, 0],
      [5, 16],
      [6, 32],
      [3, 48],
    ])
      attr(l, 4, gl.FLOAT, false, 64, o, 1);
    return { v, b: i, d: new Float32Array(MAX * 16), n: 0 };
  };
  const IB = mkI();
  const IT = mkI();
  GL.jt = (M, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const a = Math.cos(rx);
    const b = Math.sin(rx);
    const c = Math.cos(ry);
    const d = Math.sin(ry);
    const e = Math.cos(rz);
    const f = Math.sin(rz);
    const r = [
      c * e + d * b * f,
      -c * f + d * b * e,
      d * a,
      a * f,
      a * e,
      -b,
      -d * e + c * b * f,
      d * f + c * b * e,
      c * a,
    ];
    if (!M) return [r[0], r[1], r[2], x, r[3], r[4], r[5], y, r[6], r[7], r[8], z];
    return GL.mm(M, [r[0], r[1], r[2], x, r[3], r[4], r[5], y, r[6], r[7], r[8], z]);
  };
  GL.mm = (M, r) => {
    const o = new Array(12);
    for (let i = 0; i < 3; i++) {
      const p = M[i * 4];
      const q = M[i * 4 + 1];
      const s = M[i * 4 + 2];
      o[i * 4] = p * r[0] + q * r[4] + s * r[8];
      o[i * 4 + 1] = p * r[1] + q * r[5] + s * r[9];
      o[i * 4 + 2] = p * r[2] + q * r[6] + s * r[10];
      o[i * 4 + 3] = p * r[3] + q * r[7] + s * r[11] + M[i * 4 + 3];
    }
    return o;
  };
  const addI = (I, M, x, y, z, sx, sy, sz, c, e) => {
    if (I.n >= MAX) return;
    let j = I.n++ * 16;
    const D = I.d;
    for (let i = 0; i < 3; i++) {
      const p = M[i * 4];
      const q = M[i * 4 + 1];
      const r = M[i * 4 + 2];
      D[j++] = p * sx;
      D[j++] = q * sy;
      D[j++] = r * sz;
      D[j++] = p * x + q * y + r * z + M[i * 4 + 3];
    }
    D[j++] = c[0];
    D[j++] = c[1];
    D[j++] = c[2];
    D[j] = e;
  };
  GL.bx = (M, x, y, z, sx, sy, sz, c, e = 0) => addI(IB, M, x, y, z, sx, sy, sz, c, e);
  GL.tb = (M, x, y, z, r, l, c, e = 0) => addI(IT, M, x, y, z, r * 2, r * 2, l, c, e);
  GL.beam = (a, b, w, c, e) => {
    const x = b[0] - a[0];
    const y = b[1] - a[1];
    const z = b[2] - a[2];
    const l = Math.hypot(x, y, z);
    if (l < 0.01) return;
    GL.tb(
      GL.jt(
        null,
        (a[0] + b[0]) / 2,
        (a[1] + b[1]) / 2,
        (a[2] + b[2]) / 2,
        -Math.asin(y / l),
        Math.atan2(x, z),
      ),
      0,
      0,
      0,
      w / 2,
      l,
      c,
      e,
    );
  };
  // ---------- baked models ----------
  const un = (s, T) => {
    const b = atob(s);
    const a = new Uint8Array(b.length);
    for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i);
    return T ? new T(a.buffer) : a;
  };
  const mesh = (m, car) => {
    const v = gl.createVertexArray();
    gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, un(m.v), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    const i = un(m.i, Uint16Array);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, i, gl.STATIC_DRAW);
    attr(0, 3, gl.SHORT, true, 24, 0);
    attr(1, 3, gl.BYTE, true, 24, 8);
    if (car) {
      attr(7, 2, gl.UNSIGNED_BYTE, true, 24, 6);
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, 64 * 96, gl.DYNAMIC_DRAW);
      for (const [l, o] of [
        [4, 0],
        [5, 16],
        [6, 32],
        [3, 48],
      ])
        attr(l, 4, gl.FLOAT, false, 64, o, 1);
      return { v, n: i.length, b };
    }
    attr(2, 4, gl.UNSIGNED_BYTE, true, 24, 12);
    attr(3, 4, gl.UNSIGNED_BYTE, true, 24, 16);
    attr(4, 4, gl.UNSIGNED_BYTE, true, 24, 20);
    attr(5, 2, gl.UNSIGNED_BYTE, true, 24, 6);
    return { v, n: i.length };
  };
  const MD = (GL.models = {});
  for (const k in MODELS)
    MD[k] = { J: MODELS[k].J, lod: MODELS[k].lod.map(l => l.map(m => mesh(m, !MODELS[k].J))) };
  GL.cars = [];
  let SK = [];
  GL.skin = o => SK.push(o); // {m:model, b:Float32Array(204), t:4 tints, hit, seed, eye, d:distance, x,z, head}
  // ---------- glow points ----------
  const PM = 2400;
  const PD = new Float32Array(PM * 8);
  let nP = 0;
  const vP = gl.createVertexArray();
  gl.bindVertexArray(vP);
  const bP = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, bP);
  gl.bufferData(gl.ARRAY_BUFFER, PD.byteLength, gl.DYNAMIC_DRAW);
  attr(0, 4, gl.FLOAT, false, 32, 0);
  attr(1, 4, gl.FLOAT, false, 32, 16);
  GL.pt = (x, y, z, s, r, g, b, soft = 1) => {
    if (nP < PM) PD.set([x, y, z, s, r, g, b, soft], nP++ * 8);
  };
  // ---------- textures ----------
  const ax = gl.getExtension('EXT_texture_filter_anisotropic');
  const aniso = t => ax && gl.texParameterf(t, ax.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  const bind = (u, t, x) => {
    gl.activeTexture(gl.TEXTURE0 + u);
    gl.bindTexture(t, x);
  };
  // each layer paints three canvases in 256-unit space: colour, data (r own colour, g roughness, b glass) and height
  GL.layers = (n, size, draw) => {
    const ts = [gl.createTexture(), gl.createTexture()];
    ts.forEach((t, i) => {
      bind(i ? 3 : 0, gl.TEXTURE_2D_ARRAY, t);
      gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, size, size, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    });
    const C = [0, 1, 2].map(() => {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      return c.getContext('2d', { willReadFrequently: true });
    });
    for (let i = 0; i < n; i++) {
      C.forEach((c, k) => {
        c.save();
        c.scale(size / 256, size / 256);
        c.fillStyle = ['#fff', 'rgb(0,190,0)', '#808080'][k];
        c.fillRect(0, 0, 256, 256);
      });
      const al = draw(i, ...C);
      C.forEach(c => c.restore());
      const [p, m, h] = C.map(c => c.getImageData(0, 0, size, size).data);
      const q = new Uint8Array(p.length);
      const w = size - 1;
      for (let y = 0, k = 0; y < size; y++)
        for (let x = 0; x < size; x++, k += 4) {
          if (!al) p[k + 3] = m[k];
          const g = (X, Y) => h[((Y & w) * size + (X & w)) * 4];
          const dx = g(x - 1, y) - g(x + 1, y);
          const dy = g(x, y + 1) - g(x, y - 1);
          q[k] = Math.max(0, Math.min(255, 128 + dx * 1.5));
          q[k + 1] = Math.max(0, Math.min(255, 128 + dy * 1.5));
          q[k + 2] = m[k + 1];
          q[k + 3] = m[k + 2];
        }
      bind(0, gl.TEXTURE_2D_ARRAY, ts[0]);
      gl.texSubImage3D(
        gl.TEXTURE_2D_ARRAY,
        0,
        0,
        0,
        i,
        size,
        size,
        1,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array(p.buffer),
      );
      bind(3, gl.TEXTURE_2D_ARRAY, ts[1]);
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, size, size, 1, gl.RGBA, gl.UNSIGNED_BYTE, q);
    }
    for (const u of [0, 3]) {
      gl.activeTexture(gl.TEXTURE0 + u);
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      aniso(gl.TEXTURE_2D_ARRAY);
    }
  };
  const tex2 = (u, src, rep) => {
    bind(u, gl.TEXTURE_2D, gl.createTexture());
    if (src.length)
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        Math.sqrt(src.length / 4),
        Math.sqrt(src.length / 4),
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        src,
      );
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (!rep)
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
        gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    aniso(gl.TEXTURE_2D);
  };
  GL.ground = (c, m, r) => {
    tex2(1, c);
    tex2(5, m);
    GL.gr = r;
  };
  {
    const S = 512;
    const h = new Float32Array(S * S);
    const g = new Float32Array(S * S);
    const oct = (out, f, a, sd) => {
      const G = new Float32Array(f * f);
      let s = sd;
      for (let i = 0; i < G.length; i++) {
        s = (s * 16807) % 2147483647;
        G[i] = s / 2147483647;
      }
      for (let y = 0; y < S; y++) {
        const v = (y / S) * f;
        const j = v | 0;
        let fy = v - j;
        fy = fy * fy * (3 - 2 * fy);
        const r0 = (j % f) * f;
        const r1 = ((j + 1) % f) * f;
        for (let x = 0; x < S; x++) {
          const u = (x / S) * f;
          const i = u | 0;
          let fx = u - i;
          fx = fx * fx * (3 - 2 * fx);
          const i0 = i % f;
          const i1 = (i + 1) % f;
          const p = G[r0 + i0] + (G[r0 + i1] - G[r0 + i0]) * fx;
          const q = G[r1 + i0] + (G[r1 + i1] - G[r1 + i0]) * fx;
          out[y * S + x] += (p + (q - p) * fy - 0.5) * a;
        }
      }
    };
    [
      [4, 0.5],
      [8, 0.42],
      [16, 0.32],
      [32, 0.24],
      [64, 0.18],
      [128, 0.13],
      [256, 0.09],
    ].forEach(([f, a], i) => {
      oct(h, f, a, 11 + i * 77);
      oct(g, f, a * (i < 4 ? 1.2 : 0.4), 991 + i * 53);
    });
    const D = new Uint8Array(S * S * 4);
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const i = y * S + x;
        const H = (X, Y) => h[(Y & 511) * S + (X & 511)];
        const b = v => Math.max(0, Math.min(255, v));
        D[i * 4] = b(128 + (H(x - 1, y) - H(x + 1, y)) * 560);
        D[i * 4 + 1] = b(128 + (H(x, y - 1) - H(x, y + 1)) * 560);
        D[i * 4 + 2] = b(128 + h[i] * 190);
        D[i * 4 + 3] = b(128 + g[i] * 190);
      }
    tex2(4, D, true);
  }
  // ---------- render targets ----------
  const tgt = u => ({ f: gl.createFramebuffer(), t: gl.createTexture(), w: 0, h: 0 });
  const size = (o, w, h, fmt, dep) => {
    if (o.w == w && o.h == h) return;
    o.w = w;
    o.h = h;
    const [a, b, c] = fmt;
    bind(7, gl.TEXTURE_2D, o.t);
    gl.texImage2D(gl.TEXTURE_2D, 0, a, w, h, 0, b, c, null);
    const L = b == gl.DEPTH_COMPONENT ? gl.NEAREST : gl.LINEAR;
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, L],
      [gl.TEXTURE_MAG_FILTER, L],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    if (b == gl.DEPTH_COMPONENT) return;
    gl.bindFramebuffer(gl.FRAMEBUFFER, o.f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.t, 0);
    if (dep) gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, dep.t, 0);
  };
  const FH = HDR ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
  const F8 = [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
  const FD = [gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT];
  if (HDR) gl.getExtension('OES_texture_float_linear');
  const M0 = tgt();
  const MZ = tgt();
  const RF = tgt();
  const RZ = tgt();
  const AO = tgt();
  const LD = tgt();
  const BL = [0, 1, 2, 3, 4].map(tgt);
  const BU = [0, 1, 2, 3].map(tgt);
  let SZ = 0;
  const sT = gl.createTexture();
  const sF = gl.createFramebuffer();
  const shSize = s => {
    if (s == SZ) return;
    SZ = s;
    bind(2, gl.TEXTURE_2D, sT);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      ...[gl.DEPTH_COMPONENT24, s, s, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT],
      null,
    );
    for (const [k, v] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
      [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sF);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, sT, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
  };
  shSize(1024);
  // ---------- matrices ----------
  const mul = (a, b) => {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 4; r++)
        o[c * 4 + r] =
          a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  };
  const nrm = v => {
    const l = Math.hypot(...v) || 1;
    return v.map(x => x / l);
  };
  const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const view = (e, f) => {
    const r = nrm(crs(f, [0, 1, 0]));
    const u = crs(r, f);
    return {
      r,
      u,
      m: [
        r[0],
        u[0],
        -f[0],
        0,
        r[1],
        u[1],
        -f[1],
        0,
        r[2],
        u[2],
        -f[2],
        0,
        -dot(r, e),
        -dot(u, e),
        dot(f, e),
        1,
      ],
    };
  };
  GL.moon = nrm([0.5, 0.6, -0.46]);
  GL.fov = 1;
  GL.hurt = 0;
  GL.fp = [0, 0, 0, 0];
  GL.fd = [0, 0, 1];
  // quality 0 low, 1 medium, 2 high; scale adapts to the device
  GL.q = 2;
  GL.scale = 1;
  GL.size = () => {
    const w0 = cv.clientWidth;
    const h0 = cv.clientHeight;
    let d = Math.min(devicePixelRatio || 1, [1.25, 1.6, 2][GL.q]);
    d = Math.min(d, Math.sqrt([0.55e6, 0.9e6, 1.5e6][GL.q] / (w0 * h0))) * GL.scale;
    const w = Math.max(8, Math.round(w0 * d));
    const h = Math.max(8, Math.round(h0 * d));
    if (cv.width != w || cv.height != h) {
      cv.width = w;
      cv.height = h;
    }
  };
  const LP = new Float32Array(32);
  const LC = new Float32Array(24);
  let fr = 0;
  const frustum = vp => {
    const P = [];
    for (const [r, s] of [
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [2, 1],
    ]) {
      const p = [0, 1, 2, 3].map(c => vp[c * 4 + 3] + s * vp[c * 4 + r]);
      const l = Math.hypot(p[0], p[1], p[2]);
      P.push(p.map(v => v / l));
    }
    return (x, y, z, r) => P.every(p => p[0] * x + p[1] * y + p[2] * z + p[3] > -r);
  };
  const full = (p, o, w, h) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, o);
    gl.viewport(0, 0, w, h);
    gl.useProgram(p.p);
  };
  // one pass over the whole scene
  function scene(set, VP, flip, eye, o) {
    const vis = frustum(flip < 0 ? mul(VP, [1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]) : VP);
    const col = !o.depth;
    const use = p => {
      const u = p.u;
      gl.useProgram(p.p);
      gl.uniformMatrix4fv(u.uVP, false, VP);
      gl.uniform1f(u.uFlip, flip);
      if (col) {
        gl.uniformMatrix4fv(u.uSM, false, o.SM);
        gl.uniform3fv(u.uEye, eye);
        gl.uniform3fv(u.uMoon, GL.moon);
        gl.uniform4fv(u.uL, LP);
        gl.uniform3fv(u.uLC, LC);
        gl.uniform1f(u.uShOn, SZ);
        gl.uniform1f(u.uCheap, o.cheap ? 1 : 0);
        gl.uniform4fv(u.uFP, GL.fp);
        gl.uniform3fv(u.uFD, GL.fd);
        if (u.uTime) gl.uniform1f(u.uTime, GL.time || 0);
      }
      return u;
    };
    const near = (x, z, r) => Math.hypot(x - o.f[0], z - o.f[2]) - r < o.far;
    let T = 0;
    use(set.k);
    const u = set.k.u;
    for (const s of SK) {
      if (!near(s.x, s.z, 1.5) || !vis(s.x, 1, s.z, 2.2 * (s.s || 1))) continue;
      const lq = o.lod || s.d > (GL.q > 1 ? 10 : 6) ? 1 : 0;
      const L = [MD[s.m].lod[lq][0], MD[s.hm || s.m].lod[lq][1]];
      gl.uniform4fv(u.uB, s.b);
      if (col) {
        gl.uniform3fv(u.uT, s.t);
        gl.uniform1f(u.uHit, Math.max(0, s.hit || 0));
        gl.uniform1f(u.uSeed, s.seed || 0);
        gl.uniform1f(u.uPat, s.pat || 0);
        gl.uniform1f(u.uHS, s.hs || 1.14);
        gl.uniform3fv(u.uEyeC, s.eye);
      }
      for (let i = 0; i < (s.head === false ? 1 : 2); i++) {
        gl.bindVertexArray(L[i].v);
        gl.drawElements(gl.TRIANGLES, L[i].n, gl.UNSIGNED_SHORT, 0);
        T += L[i].n / 3;
      }
    }
    use(set.b);
    for (const [I, s, n] of [
      [IB, 0, nCB],
      [IT, nCB, nTB],
    ])
      if (I.n) {
        gl.bindVertexArray(I.v);
        gl.drawArraysInstanced(gl.TRIANGLES, s, n, I.n);
      }
    const uc = use(set.c);
    for (const k of ['sedan', 'truck']) {
      for (const l of [0, 1]) {
        const D = [];
        for (const c of GL.cars) {
          if (c.k != k) continue;
          const d = Math.hypot(c.M[3] - o.f[0], c.M[11] - o.f[2]);
          if ((o.lod || d > 16 ? 1 : 0) != l || !near(c.M[3], c.M[11], 3) || !vis(c.M[3], 0.8, c.M[11], 2.8))
            continue;
          D.push(...c.M, ...c.c, 1);
        }
        if (!D.length) continue;
        const m = MD[k].lod[l][0];
        gl.bindBuffer(gl.ARRAY_BUFFER, m.b);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(D));
        gl.bindVertexArray(m.v);
        if (uc.uKind) gl.uniform1f(uc.uKind, k == 'truck' ? 1 : 0);
        gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, D.length / 16);
        T += ((m.n / 3) * D.length) / 16;
      }
    }
    for (const k of ['s', 'f']) {
      if (k == 'f' && o.cheap && GL.q < 2) continue;
      use(set[k]);
      gl.bindVertexArray(ST[k].v);
      for (const r of ST[k].R)
        if (near(r.c[0], r.c[2], r.r) && vis(...r.c, r.r)) {
          gl.drawArrays(gl.TRIANGLES, r.o, r.n);
          T += r.n / 3;
        }
    }
    return T;
  }
  GL.render = (eye, f, focus, lights) => {
    fr++;
    GL.size();
    shSize([1024, 1536, 2048][GL.q]);
    const w = cv.width;
    const h = cv.height;
    const as = w / h;
    const t = Math.tan(GL.fov / 2);
    const n = 0.12;
    const fa = 320;
    const V = view(eye, f);
    const P = [
      1 / (t * as),
      0,
      0,
      0,
      0,
      1 / t,
      0,
      0,
      0,
      0,
      -(fa + n) / (fa - n),
      -1,
      0,
      0,
      (-2 * fa * n) / (fa - n),
      0,
    ];
    const VP = (GL.vp = mul(P, V.m));
    LP.fill(0);
    LC.fill(0);
    lights.slice(0, 8).forEach((l, i) => {
      LP.set([l[0], l[1], l[2], l[3]], i * 4);
      LC.set([l[4], l[5], l[6]], i * 3);
    });
    for (const I of [IB, IT])
      if (I.n) {
        gl.bindBuffer(gl.ARRAY_BUFFER, I.b);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, I.d.subarray(0, I.n * 16));
      }
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.depthMask(true);
    gl.depthFunc(gl.LEQUAL);
    const E = GL.q ? 28 : 22;
    const m = GL.moon;
    const snap = ((E * 2) / SZ) * 4;
    const c = [Math.round(focus[0] / snap) * snap, 0, Math.round(focus[2] / snap) * snap];
    const sv = view(
      c.map((v, i) => v + m[i] * 60),
      m.map(v => -v),
    );
    const SM = mul([1 / E, 0, 0, 0, 0, 1 / E, 0, 0, 0, 0, -1 / 60, 0, 0, 0, -1, 1], sv.m);
    bind(2, gl.TEXTURE_2D, null);
    bind(6, gl.TEXTURE_2D, null);
    bind(7, gl.TEXTURE_2D, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sF);
    gl.viewport(0, 0, SZ, SZ);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.6, 3);
    let T = scene(DP, SM, 1, eye, { depth: 1, f: c, far: E * 1.45, lod: 1 });
    gl.disable(gl.POLYGON_OFFSET_FILL);
    bind(2, gl.TEXTURE_2D, sT);
    const skyP = fl => {
      gl.useProgram(pSky.p);
      const u = pSky.u;
      gl.uniform3fv(
        u.r,
        V.r.map(v => v * t * as),
      );
      gl.uniform3f(u.u, V.u[0] * t, V.u[1] * t * fl, V.u[2] * t);
      gl.uniform3f(u.f, f[0], f[1] * fl, f[2]);
      if (fl < 0) gl.uniform3f(u.r, V.r[0] * t * as, -V.r[1] * t * as, V.r[2] * t * as);
      gl.uniform3fv(u.uMoon, m);
      gl.uniform1f(u.uTime, GL.time || 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const pts = (o, H, mir) => {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.depthMask(false);
      gl.useProgram(pPt.p);
      gl.uniformMatrix4fv(
        pPt.u.uVP,
        false,
        mir ? mul(VP, [1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]) : VP,
      );
      gl.uniform1f(pPt.u.uH, H / t / 2);
      gl.bindVertexArray(vP);
      gl.bindBuffer(gl.ARRAY_BUFFER, bP);
      if (!mir || 1) gl.bufferSubData(gl.ARRAY_BUFFER, 0, PD.subarray(0, nP * 8));
      gl.drawArrays(gl.POINTS, 0, nP);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    };
    const opt = { SM, f: eye, far: 130 };
    const refl = GL.q > 0;
    if (refl) {
      const k = GL.q > 1 ? 0.5 : 0.36;
      const rw = Math.max(4, (w * k) | 0);
      const rh = Math.max(4, (h * k) | 0);
      size(RZ, rw, rh, FD);
      size(RF, rw, rh, FH, RZ);
      bind(7, gl.TEXTURE_2D, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, RF.f);
      gl.viewport(0, 0, rw, rh);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      T += scene(PR, VP, -1, [eye[0], -eye[1], eye[2]], { ...opt, cheap: 1, lod: 1, far: 85 });
      skyP(-1);
      pts(0, rh, 1);
    }
    size(MZ, w, h, FD);
    size(M0, w, h, FH, MZ);
    bind(7, gl.TEXTURE_2D, null);
    bind(6, gl.TEXTURE_2D, refl ? RF.t : null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, M0.f);
    gl.viewport(0, 0, w, h);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    T += scene(PR, VP, 1, eye, opt);
    {
      const p = PR.g;
      const u = p.u;
      gl.useProgram(p.p);
      gl.uniformMatrix4fv(u.uVP, false, VP);
      gl.uniform1f(u.uFlip, 1);
      gl.uniformMatrix4fv(u.uSM, false, SM);
      gl.uniform3fv(u.uEye, eye);
      gl.uniform3fv(u.uMoon, m);
      gl.uniform4fv(u.uL, LP);
      gl.uniform3fv(u.uLC, LC);
      gl.uniform1f(u.uShOn, SZ);
      gl.uniform1f(u.uCheap, 0);
      gl.uniform4fv(u.uFP, GL.fp);
      gl.uniform3fv(u.uFD, GL.fd);
      gl.uniform4fv(u.uGR, GL.gr);
      gl.uniform2f(u.uRes, w, h);
      gl.uniform1f(u.uRfOn, refl ? 1 : 0);
      gl.bindVertexArray(ST.g);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
    skyP(1);
    pts(0, h);
    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(vP);
    const q = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
    const ao = GL.q > 0;
    if (ao) {
      const aw = w >> 1;
      const ah = h >> 1;
      size(AO, aw, ah, F8);
      full(pA, AO.f, aw, ah);
      bind(7, gl.TEXTURE_2D, MZ.t);
      gl.uniform2f(pA.u.px, 1 / w, 1 / h);
      gl.uniform4f(pA.u.pr, -(fa + n) / (fa - n), (-2 * fa * n) / (fa - n), t * as, t);
      q();
    }
    let src = M0;
    let bw = w;
    let bh = h;
    const lv = GL.q ? 5 : 4;
    for (let i = 0; i < lv; i++) {
      const ow = bw;
      const oh = bh;
      bw = Math.max(2, bw >> 1);
      bh = Math.max(2, bh >> 1);
      size(BL[i], bw, bh, FH);
      full(pD, BL[i].f, bw, bh);
      bind(7, gl.TEXTURE_2D, src.t);
      gl.uniform2f(pD.u.px, (0.5 / ow) * 1.2, (0.5 / oh) * 1.2);
      gl.uniform1f(pD.u.th, i ? 0 : 1.5);
      q();
      src = BL[i];
    }
    for (let i = lv - 2; i >= 0; i--) {
      const o = BL[i];
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      full(pU, o.f, o.w, o.h);
      bind(7, gl.TEXTURE_2D, src.t);
      gl.uniform2f(pU.u.px, 1 / src.w, 1 / src.h);
      q();
      gl.disable(gl.BLEND);
      src = o;
    }
    size(LD, w, h, F8);
    full(pC, LD.f, w, h);
    bind(7, gl.TEXTURE_2D, M0.t);
    bind(8, gl.TEXTURE_2D, BL[0].t);
    bind(9, gl.TEXTURE_2D, ao ? AO.t : null);
    gl.uniform2f(pC.u.ap, 1 / (w >> 1), 1 / (h >> 1));
    gl.uniform1f(pC.u.uAO, ao ? 1 : 0);
    gl.uniform1f(pC.u.uTime, GL.time || 0);
    gl.uniform1f(pC.u.uHurt, GL.hurt);
    q();
    full(pF, null, w, h);
    bind(7, gl.TEXTURE_2D, LD.t);
    gl.uniform2f(pF.u.px, 1 / w, 1 / h);
    q();
    bind(7, gl.TEXTURE_2D, null);
    GL.tris = T | 0;
    GL.drawn = IB.n + IT.n;
    IB.n = IT.n = 0;
    SK = [];
    nP = 0;
  };
}
