/* shaders.js: how light behaves on the island. engine.js compiles these and feeds them. */
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2DArrayShadow; precision highp sampler3D;
#define PI 3.14159265
`;
export const VSQ = `#version 300 es
out vec2 v_uv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); v_uv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
const HASH = `float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h12(i),h12(i+vec2(1,0)),f.x),mix(h12(i+vec2(0,1)),h12(i+1.),f.x),f.y); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
`;
const PANO = `vec2 pdir(vec3 d){ return vec2(atan(d.z,d.x)/(2.*PI)+.5,acos(clamp(-d.y,-1.,1.))/PI); }
/* the colour of far air. the sea, the hills and the edge of the sky all ask here, so they meet without a line */
vec3 air(sampler2D p,vec3 d,vec3 sun,vec3 sunc,float night){ vec2 q=pdir(d); vec3 c=(textureLod(p,q,3.6).rgb*2.+textureLod(p,q+vec2(.018,0.),3.6).rgb+textureLod(p,q-vec2(.018,0.),3.6).rgb+textureLod(p,q+vec2(.041,0.),3.6).rgb+textureLod(p,q-vec2(.041,0.),3.6).rgb)/6.; c+=sunc*pow(max(dot(d,sun),0.),10.)*.045*(1.-night); return c/(1.+max(dot(c,vec3(.3,.5,.2))-.55,0.)*.75); }
`;
// ---- instances: three rows of a matrix, a colour, and (material + rounding, sway, glow, always lit) ---------
const INST = `layout(location=0) in vec3 a_pos; layout(location=1) in vec3 a_nrm; layout(location=7) in vec2 a_uv;
layout(location=2) in vec4 a_r0; layout(location=3) in vec4 a_r1; layout(location=4) in vec4 a_r2; layout(location=5) in vec4 a_col; layout(location=6) in vec4 a_misc;
uniform float u_t; uniform int u_kind; uniform vec4 u_pl;
vec3 S,L,N; mat3 Rm;
vec3 world(){ vec3 c0=vec3(a_r0.x,a_r1.x,a_r2.x),c1=vec3(a_r0.y,a_r1.y,a_r2.y),c2=vec3(a_r0.z,a_r1.z,a_r2.z); S=max(vec3(length(c0),length(c1),length(c2)),1e-5); Rm=mat3(c0/S.x,c1/S.y,c2/S.z); N=a_nrm;
 float m=min(S.x,min(S.y,S.z));
 if(u_kind==1){ float r=min(.045,m*.17); L=sign(a_pos)*(S*.5-r*(1.-abs(a_nrm))); }
 else if(u_kind==2){ float r=max(.02,fract(a_misc.x))*m*.5; L=sign(a_pos)*(S*.5-r)+a_nrm*r; }
 else { L=a_pos*S; N=normalize(a_nrm/S); }
 vec3 w=Rm*L+vec3(a_r0.w,a_r1.w,a_r2.w);
 if(a_misc.y>0.){ float g=.55+.45*sin(u_t*.37+w.x*.021+w.z*.017); float s=sin(u_t*1.5+w.x*.23+w.z*.19)+.5*sin(u_t*2.9+w.x*.6); vec2 k=vec2(1.,.55)*a_misc.y*s*g*.7; if(u_kind==3){ float f=sin(u_t*5.3+dot(a_pos,vec3(19.,23.,29.))+w.x*2.)*.035*g; k*=.6+a_pos.y; w.y+=f; k+=f; } w.xz+=k; }
 return w; }
`;
// ---- light ------------------------------------------------------------------------------------------------------
const LIGHT = HASH + PANO + `uniform vec3 u_eye,u_sun,u_sunc,u_amb,u_gnd,u_fog,u_fogs; uniform float u_fogd,u_night,u_expo; uniform sampler2DArrayShadow u_sh; uniform mat4 u_lvp[2]; uniform vec4 u_shp; uniform sampler2D u_pano;
uniform vec4 u_lp[NL]; uniform vec3 u_lc[NL]; uniform int u_ln;
const vec2 VG[12]=vec2[12](vec2(.204,0.),vec2(-.261,.239),vec2(.040,-.455),vec2(.332,.433),vec2(-.604,-.107),vec2(.560,-.356),vec2(-.193,.710),vec2(-.350,-.710),vec2(.774,.337),vec2(-.813,.356),vec2(.375,-.856),vec2(.330,.922));
float tap(int c,vec3 w,vec3 n,float rad){ vec4 q=u_lvp[c]*vec4(w+n*(c==0?u_shp.x:u_shp.y)*2.2,1.); vec3 p=q.xyz*.5+.5; float a=ign(gl_FragCoord.xy)*6.2831853; mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a)); float s=0.; for(int i=0;i<SHN;i++) s+=texture(u_sh,vec4(p.xy+m*VG[i]*rad*u_shp.z,float(c),p.z-(c==0?.0006:.0012))); return s/float(SHN); }
float shadow(vec3 w,vec3 n){ vec2 a=abs((u_lvp[0]*vec4(w,1.)).xy),b=abs((u_lvp[1]*vec4(w,1.)).xy); float e=max(a.x,a.y),f=max(b.x,b.y); if(f>.985) return 1.; float s=e<.96?tap(0,w,n,2.6):tap(1,w,n,1.5); if(e>.84&&e<.96) s=mix(s,tap(1,w,n,1.5),(e-.84)/.12); return mix(s,1.,smoothstep(.88,.985,f)); }
vec3 sky(vec3 d,float r){ return textureLod(u_pano,pdir(d),r).rgb; }
struct Surf{ vec3 c; vec3 n; float rough; float metal; float ao; float back; float coat; };
float D(float nh,float a){ float a2=a*a,d=nh*nh*(a2-1.)+1.; return a2/(PI*d*d+1e-6); }
vec3 envB(vec3 f0,float r,float nv){ vec4 q=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y; vec2 ab=vec2(-1.04,1.04)*a+q.zw; return f0*ab.x+ab.y; }
vec3 lit(Surf s,vec3 w){ vec3 v=normalize(u_eye-w); float nv=max(dot(s.n,v),.02),nl=dot(s.n,u_sun); vec3 f0=mix(vec3(.04),s.c,s.metal),dc=s.c*(1.-s.metal);
 float wrap=s.back>0.?clamp(nl*.6+.4,0.,1.):max(nl,0.); float sh=nl>-.35*step(.001,s.back)-.0001?shadow(w,s.n):0.; vec3 h=normalize(v+u_sun); float nh=max(dot(s.n,h),0.),a=max(s.rough*s.rough,.025); float vis=.25/mix(nv*max(nl,0.)+.05,1.,a*.5);
 vec3 fr=f0+(1.-f0)*pow(1.-max(dot(v,h),0.),5.); vec3 col=u_sunc*sh*(dc*wrap+fr*min(D(nh,a)*vis,12.)*max(nl,0.)); if(s.back>0.) col+=u_sunc*sh*dc*s.back*pow(max(dot(-v,u_sun),0.),3.)*1.6;
 if(s.coat>0.) col+=u_sunc*sh*min(D(nh,.012)*.25,60.)*max(nl,0.)*.05*s.coat;
 vec3 am=mix(u_gnd,u_amb,s.n.y*.5+.5); col+=dc*am*s.ao; vec3 r=reflect(-v,s.n); vec3 en=sky(r,min(6.5,s.rough*7.5)); col+=en*envB(f0,s.rough,nv)*s.ao*mix(.55,1.,smoothstep(-.3,.3,r.y)); if(s.coat>0.){ float f=.04+.96*pow(1.-nv,5.); col=mix(col,sky(r,.6),f*s.coat*.9); }
 for(int i=0;i<NL;i++){ if(i>=u_ln) break; vec3 d=u_lp[i].xyz-w; float R=u_lp[i].w,q=length(d); if(q<R){ d/=q; float k=1.-q/R; k*=k; float at=k*3.2/(1.+q*q*.22),l=max(dot(s.n,d),0.)*.85+.15; vec3 hh=normalize(v+d); col+=u_lc[i]*at*(dc*l+f0*min(D(max(dot(s.n,hh),0.),max(a,.06)),8.)*l*.3); } }
 return col; }
vec3 haze(vec3 c,vec3 w){ vec3 d=w-u_eye; float q=length(d); d/=q; float hd=exp(-max(w.y,0.)*.012); float f=1.-exp(-pow(q*u_fogd,1.45)*mix(.55,1.,hd)); f=max(f,smoothstep(420.,1350.,q)); vec3 fc=air(u_pano,normalize(vec3(d.x,max(d.y,.015)*.5+.012,d.z)),u_sun,u_sunc,u_night); return mix(c,fc,f); }
`;
// ---- the materials. columns: repeats per metre, bump, roughness scale, metal, tone contrast, coat ------------------
const MATS = `uniform sampler2DArray u_mat;
const vec4 MA[26]=vec4[26](vec4(.8,.5,1.1,.55),vec4(.45,.7,1.,.8),vec4(.8,.75,1.,1.05),vec4(.62,1.,1.,1.05),vec4(.55,.75,1.,1.),vec4(.42,.5,1.,.95),vec4(.7,.6,.95,.8),vec4(.62,1.,1.,1.1),vec4(5.5,.45,1.,.6),vec4(.4,1.,1.,1.),vec4(.5,1.,1.,1.),vec4(.4,1.,1.,1.),vec4(.14,1.2,1.,1.),vec4(.4,1.,1.,1.),vec4(.8,1.3,1.,1.15),vec4(1.3,.8,1.,.9),vec4(.5,1.2,1.,1.05),vec4(.3,1.,1.,0.),vec4(.42,1.,.9,1.),vec4(.8,.12,.42,.18),vec4(.4,.08,.06,.1),vec4(2.2,.25,1.,.22),vec4(1.6,.5,1.9,.4),vec4(1.,0.,1.2,0.),vec4(.45,.13,.95,.22),vec4(.42,.05,.40,.25));
vec4 tri(int l,vec3 p,vec3 n,float sc,vec4 seed,out vec3 b){ vec3 a=abs(n); vec4 t; 
 vec2 u=a.x>a.y&&a.x>a.z?p.zy:a.y>a.z?p.xz:p.xy; t=texture(u_mat,vec3(u*sc+seed.xy,float(l))); vec2 g=t.xy*2.-1.; b=a.x>a.y&&a.x>a.z?vec3(0.,g.y,g.x):a.y>a.z?vec3(g.x,0.,g.y):vec3(g.x,g.y,0.); return t; }
`;
const VARY = (d) => `${d} vec3 v_w,v_n,v_p,v_ln; ${d} vec2 v_uv; flat ${d} vec3 v_c,v_S,v_c0,v_c1,v_c2; flat ${d} vec4 v_m; flat ${d} vec4 v_seed; flat ${d} vec4 v_rect;`;
export const VS = HEAD + INST + VARY('out') + `uniform mat4 u_vp; uniform float u_dyn;
float h(float n){ return fract(sin(n)*43758.5453); }
void main(){ vec3 w=world(); v_w=w; v_n=Rm*N; v_p=L; v_ln=N; v_S=S; v_c0=Rm[0]; v_c1=Rm[1]; v_c2=Rm[2]; v_c=pow(a_col.rgb,vec3(2.2)); v_m=vec4(floor(a_misc.x),a_misc.yzw); float k=u_dyn>.5?dot(floor(S*97.)+.5,vec3(12.9898,78.233,37.719))+a_col.r*57.:dot(floor(vec3(a_r0.w,a_r1.w,a_r2.w)*7.)+.5,vec3(12.9898,78.233,37.719)); v_seed=vec4(h(k),h(k+1.7),h(k+3.1),h(k+5.3));
 v_rect=a_col; v_uv=u_kind==4?vec2(fract(a_col.x),a_col.y)+a_uv*a_col.zw:a_uv; gl_Position=u_vp*vec4(w,1.); }`;
export const FS = HEAD + LIGHT + MATS + VARY('in') + `uniform int u_kind; uniform vec4 u_pl; out vec4 o;
/* a room behind the glass: cast the view into a box and shade what it hits */
vec3 room(vec3 v,vec2 f,vec2 sz,float id,float on){ vec3 d=vec3(v.xy,max(v.z,.05)); vec3 p=vec3(f,0.),b=vec3(sz*.5+.35,1.7); vec3 t=(sign(d)*b-p)/d; t.z=b.z/d.z; float m=min(t.x,min(t.y,t.z)); vec3 q=p+d*m; vec3 wall=mix(vec3(.52,.40,.30),vec3(.36,.42,.46),id); float l=t.y==m?(d.y>0.?1.1:.35):t.z==m?.8:.6; float fur=t.z==m?step(q.y,-b.y*.25+.25*h12(floor(vec2(q.x*1.6+id*9.,1.))))*.7:0.; float cur=smoothstep(sz.x*.5-.16*sz.x,sz.x*.5-.12*sz.x,abs(f.x)); vec3 c=wall*l*(1.-fur*.75); c=mix(c,vec3(.75,.66,.52)*(.7+.3*sin(f.x*46.)),cur*.8); return c*mix(.05,1.,on); }
void main(){ vec3 n=normalize(v_n),ln=normalize(v_ln); int id=int(v_m.x+.5);
 if(id==14&&u_pl.w>0.){ vec3 d=u_pl.xyz-u_eye; float L=length(d); d/=L; float k=dot(v_w-u_eye,d); if(k<L-.4&&ign(gl_FragCoord.xy)>min(smoothstep(.3,1.3,length(v_w-u_eye-d*k)),smoothstep(.9,2.6,length(v_w-u_eye)))) discard; } vec3 raw=v_c; Surf s; s.back=0.; s.coat=0.; s.ao=1.; s.metal=0.; int lay=id==19||id==20||id==21||id==22?0:id==23?0:id==24?1:id==25?5:id; vec4 M=MA[id];
 vec3 p=v_p; vec3 q=p,qn=ln; if(id==2||id==3||id==15||id==14){ if(v_S.y>v_S.x&&v_S.y>v_S.z){ q=p.yxz; qn=ln.yxz; } else if(v_S.z>v_S.x){ q=p.zyx; qn=ln.zyx; } if(id==14){ q=q.yxz; qn=qn.yxz; } }
 vec3 b; vec4 t=tri(lay,q,qn,M.x,v_seed,b); if(id==2||id==3||id==15||id==14){ if(id==14) b=b.yxz; if(v_S.y>v_S.x&&v_S.y>v_S.z) b=b.yxz; else if(v_S.z>v_S.x) b=b.zyx; }
 float dist=length(u_eye-v_w); float fade=1.-smoothstep(25.,95.,dist)*.6; vec3 nn=normalize(ln+b*M.y*fade); s.n=normalize(v_c0*nn.x+v_c1*nn.y+v_c2*nn.z); float tone=(t.z*2.-1.)*M.w;
 // real things are darker and a little richer than paper
 vec3 c=v_c; float lu=dot(c,vec3(.3,.59,.11)); c=max(mix(vec3(lu),c,1.06),0.); c*=mix(.80,.60,smoothstep(.5,.95,lu)); if(id==2||id==3) c*=vec3(.80,.68,.56); else if(id==14) c*=vec3(.62,.52,.44); else if(id==7) c*=vec3(.92,.62,.50); else if(id==16) c*=vec3(.95,.66,.54); else if(id==6) c*=.62; else if(id==5||id==4) c*=.72; else if(id==15) c*=vec3(.92,.82,.72);
 c*=1.+tone*.85; c*=.90+.2*v_seed.z; if(id==7) c=mix(c,vec3(.42,.38,.33),smoothstep(.72,.86,t.z)); s.rough=clamp(t.w*M.z,.05,1.); if(id==6){ s.metal=.75; s.rough=clamp(s.rough+.05,.2,1.); }
 // dirt low down, rain marks under the eaves, worn paint on the edges
 float big=smoothstep(.9,2.2,v_S.y); if(big>0.&&id!=20&&id<24&&abs(ln.y)<.5){ float up=p.y+v_S.y*.5; float a=vn(v_w.xz*1.7+v_w.y*.8),st=vn(vec2((p.x+p.z)*6.5+v_seed.x*30.,p.y*.35)); float g=smoothstep(.9,0.,up+a*.5)*.5+smoothstep(.55,.95,st)*smoothstep(0.,1.6,up)*.26; c*=mix(vec3(1.),vec3(.52,.47,.41),g*big); s.rough=mix(s.rough,.95,g*big); s.ao*=mix(1.,.72+.28*smoothstep(0.,.8,up),big); }
 if(u_kind==1&&(id==0||id==6||id==18||id==2)){ vec3 e=v_S*.5-abs(p)+abs(ln)*9.; float d=min(e.x,min(e.y,e.z)),w=vn(v_p.xz*19.+v_p.y*23.+v_seed.y*50.); float k=smoothstep(.030,.004,d+w*.022)*smoothstep(.25,.7,w)*smoothstep(40.,12.,dist); c=mix(c,id==6?c*1.8+.05:id==2?c*1.45:mix(c,vec3(.40,.35,.29),.75),k*.7); }
 if(id==19){ s.coat=1.; s.rough=.38; float fl=h12(floor(v_p.xz*260.)+floor(v_p.y*260.)); c=v_c*vec3(.62)*(1.+.12*fl); c=mix(vec3(dot(c,vec3(.33))),c,1.45); }
 // stucco: smooth and freshly painted, a little sun-bleached high up. terrazzo: chips of stone in a polished floor
 if(id==24){ float a=vn(v_w.xz*.8+v_w.y*.6),up=v_w.y; c=max(mix(vec3(dot(v_c,vec3(.3,.59,.11))),v_c,1.22),0.)*vec3(.84,.82,.79)*(1.+tone*.4)*(.95+.09*a); if(abs(ln.y)<.5) c*=mix(vec3(.88,.86,.83),vec3(1.),smoothstep(1.9,3.,up+a*.5)); }
 if(id==25){ vec2 q=v_w.xz*9.; vec2 f=floor(q); float a=h12(f),b=h12(f+7.3),k=length(fract(q)-.5-(vec2(b,h12(f+3.1))-.5)*.5); vec3 chip=a<.33?vec3(.80,.74,.64):a<.55?vec3(.46,.36,.30):a<.75?vec3(.60,.62,.58):vec3(.94,.90,.82); float m=smoothstep(.10+.2*b,.05+.2*b,k)*step(.35,a+b*.4)*smoothstep(26.,7.,dist); c=v_c*vec3(.72,.70,.67)*(.96+tone*.3); c=mix(c,chip*.62,m*.6); s.rough=mix(.24,.34,m); s.n=normalize(mix(s.n,n,.9)); }
 if(id==21){ s.back=.12; c=v_c*vec3(.92,.80,.74)*(1.+tone*.4); s.rough=.55; } if(id==22){ c=v_c*.22; s.rough=.86; } if(id==23) c=v_c*.8;
 float em=v_m.w+v_m.z*u_night; vec3 ge=vec3(0.); bool win=id==20||(v_m.z>.5&&min(max(v_S.x,v_S.z),v_S.y)>.55&&abs(ln.y)<.4);
 if(win){ vec3 v=normalize(v_w-u_eye); vec3 lv=vec3(dot(v,v_c0),dot(v,v_c1),dot(v,v_c2)); bool X=abs(ln.x)>abs(ln.z); vec2 f=X?p.zy:p.xy,sz=X?v_S.zy:v_S.xy; vec3 dv=X?vec3(lv.z,lv.y,abs(lv.x)):vec3(lv.x,lv.y,abs(lv.z)); float on=v_m.z>.5?u_night:0.; vec3 rm=room(dv,f,sz,v_seed.x,.25+on); s.c=vec3(.02); s.rough=.05; s.coat=1.; s.metal=0.; s.n=normalize(n+(s.n-n)*.25); vec3 col=lit(s,v_w); col+=rm*(v_m.z>.5?mix(u_amb*.5,raw*1.25,u_night):u_amb*.55); o=vec4(haze(col,v_w),1.); return; }
 s.c=c; if(id==23&&em>.5){ o=vec4(haze(raw*(1.+em),v_w),1.); return; } vec3 col=lit(s,v_w); float gl=v_m.z*u_night; col=mix(col,raw*(v_m.w>0.?1.35:0.)+raw*raw*2.6*gl,clamp(em,0.,1.)); o=vec4(haze(col,v_w),1.); }`;
export const FSQUAD = HEAD + LIGHT + VARY('in') + `uniform sampler2DArray u_at; out vec4 o;
void main(){ if(!gl_FrontFacing) discard; vec4 t=texture(u_at,vec3(v_uv,floor(v_rect.x))); if(t.a<.02) discard; Surf s; s.c=pow(t.rgb/max(t.a,.001),vec3(2.2))*.72; s.n=normalize(v_n); s.rough=.75; s.metal=0.; s.ao=1.; s.back=0.; s.coat=0.; vec3 raw=s.c*1.35; vec3 col=lit(s,v_w); float em=clamp(v_m.w+v_m.z*u_night,0.,1.); col=mix(col,raw*(1.2+.8*u_night),em); o=vec4(haze(col,v_w),t.a); }`;
export const FSLEAF = HEAD + LIGHT + VARY('in') + `uniform sampler2DArray u_leaf; uniform vec4 u_pl; out vec4 o;
void main(){ vec4 t=texture(u_leaf,vec3(v_uv,v_m.x)); float lod=log2(max(length(dFdx(v_uv)),length(dFdy(v_uv)))*512.); float a=t.a*(1.+max(lod,0.)*.16); a=clamp((a-.45)/max(fwidth(a),.12)+.5,0.,1.); if(a<.12) discard; t.rgb/=max(t.a,.05);
 // a crown between the camera and the player lets you see through it
 if(u_pl.w>0.){ vec3 d=u_pl.xyz-u_eye; float L=length(d); d/=L; float k=dot(v_w-u_eye,d); if(k<L-.4){ float q=length(v_w-u_eye-d*k); float cut=smoothstep(.5,1.7,q+max(0.,k-1.5)*0.); cut=min(cut,1.); if(k<1.6) cut=min(cut,smoothstep(.7,1.6,length(v_w-u_eye))); if(ign(gl_FragCoord.xy)>cut) discard; } }
 vec3 c=v_c; float lu=dot(c,vec3(.3,.59,.11)); bool green=v_c.g>v_c.r*1.02&&v_c.g>v_c.b; c=max(mix(vec3(lu),c,green?.86:.94),0.); c*=green?vec3(.45,.45,.33):vec3(.74); c*=.86+.3*v_seed.x; c=mix(vec3(.13,.125,.05)*1.2,c,t.r)*mix(.42,1.28,t.g);
 Surf s; s.n=normalize(v_n); vec3 fn=normalize(cross(dFdx(v_w),dFdy(v_w))); if(dot(fn,s.n)<0.) fn=-fn; s.n=normalize(s.n+fn*.35); s.c=c; s.rough=.62; s.metal=0.; s.coat=0.; s.back=.60; s.ao=v_m.x==1.||v_m.x==2.?.9:mix(.50,1.,smoothstep(-.2,.9,length(v_p/v_S)*1.6-.15+v_p.y/v_S.y*.5)); o=vec4(haze(lit(s,v_w),v_w),a); }`;
export const VSS = HEAD + INST + `uniform mat4 u_lp1; out vec2 v_uv; flat out float v_l; void main(){ v_uv=a_uv; v_l=floor(a_misc.x); gl_Position=u_lp1*vec4(world(),1.); }`;
export const FSS = HEAD + `void main(){}`;
export const FSSL = HEAD + `in vec2 v_uv; flat in float v_l; uniform sampler2DArray u_leaf; void main(){ if(texture(u_leaf,vec3(v_uv,v_l)).a<.4) discard; }`;

// ---- the land ------------------------------------------------------------------------------------------------------
const ROADS = `float roadd(vec2 p){ float d=abs(length(p)-62.)-4.; vec2 a=abs(p); float sx=max(a.x-3.5,max(13.-a.y,a.y-58.)); float sz=max(a.y-3.5,max(13.-a.x,a.x-58.)); float ox=max(a.x-3.5,max(65.-a.y,a.y-(p.y<0.?79.:76.))); float oz=max(a.y-3.5,max(65.-a.x,a.x-76.)); return min(d,min(min(sx,sz),min(ox,oz))); }
`;
const TURF = `vec3 turf(vec2 p){ float a=vn(p*.031+7.),b=vn(p*.11+3.),c=vn(p*.9); vec3 g=mix(vec3(.042,.088,.020),vec3(.098,.142,.034),smoothstep(.25,.8,a*.6+b*.5)); g=mix(g,vec3(.190,.172,.066),smoothstep(.66,.96,b*.6+a*.35+c*.15)*.55); return g*(.82+.36*c); }
`;
export const VSG = HEAD + `layout(location=0) in vec3 a_p; layout(location=1) in vec3 a_n; uniform mat4 u_vp; out vec3 v_w,v_n; void main(){ v_w=a_p; v_n=a_n; gl_Position=u_vp*vec4(a_p,1.); }`;
export const FSG = HEAD + LIGHT + ROADS + TURF + `in vec3 v_w,v_n; uniform sampler2DArray u_mat; uniform sampler2D u_mask; uniform float u_half,u_t; out vec4 o;
vec4 tx(float l,vec2 p,float s){ vec4 a=texture(u_mat,vec3(p*s,l)); vec4 b=texture(u_mat,vec3(p.yx*s*.37+.31,l)); return mix(a,b,.38); }
void main(){ vec3 n=normalize(v_n); vec2 p=v_w.xz; vec4 mk=texture(u_mask,p/(2.*u_half)+.5); float dist=length(u_eye-v_w); float steep=1.-n.y; float nz=vn(p*.35)*.6+vn(p*1.3)*.4;
 vec4 g=tx(10.,p,.42),t; vec3 c=turf(p)*(.55+.95*g.z); vec2 bn=(g.xy*2.-1.)*.8; float r=.92; Surf s; s.back=0.; s.metal=0.; s.coat=0.; s.ao=1.;
 // sand below, soil on banks, rock where it is steep, snow on the very top
 float snd=smoothstep(1.75,1.25,v_w.y+nz*.45-.2); t=tx(11.,p,.36); float dry=smoothstep(.12,.75,v_w.y+nz*.3); vec3 sc=mix(vec3(.20,.155,.10),vec3(.50,.395,.255),dry)*(.62+.72*t.z); c=mix(c,sc,snd); bn=mix(bn,(t.xy*2.-1.)*.9,snd); r=mix(r,mix(.28,t.w,dry),snd);
 float bank=smoothstep(.10,.20,steep+nz*.05)*(1.-snd); t=tx(13.,p,.34); c=mix(c,vec3(.150,.098,.058)*(.5+t.z*1.1),bank*.85); bn=mix(bn,t.xy*2.-1.,bank);
 float rk=smoothstep(.20,.33,steep+(nz-.5)*.12+smoothstep(6.,14.,v_w.y)*.09); if(rk>0.){ vec3 a=pow(abs(n),vec3(4.)); a/=a.x+a.y+a.z; vec4 X=texture(u_mat,vec3(v_w.zy*.13,12.)),Y=texture(u_mat,vec3(v_w.xz*.13,12.)),Z=texture(u_mat,vec3(v_w.xy*.13,12.)),X2=texture(u_mat,vec3(v_w.zy*.47+.2,12.)),Z2=texture(u_mat,vec3(v_w.xy*.47+.2,12.)); vec4 q=X*a.x+Y*a.y+Z*a.z; float fine=X2.z*a.x+Z2.z*a.z+Y.z*a.y; vec3 rc=mix(vec3(.13,.115,.10),vec3(.40,.36,.31),clamp(q.z*1.25-.12,0.,1.))*(.6+fine*.8); rc=mix(rc,vec3(.10,.12,.045),smoothstep(.72,.95,n.y)*smoothstep(.45,.7,nz)*.7); c=mix(c,rc,rk); vec3 pn=vec3(0.,X.y*2.-1.,X.x*2.-1.)*a.x+vec3(Y.x*2.-1.,0.,Y.y*2.-1.)*a.y+vec3(Z.x*2.-1.,Z.y*2.-1.,0.)*a.z; n=normalize(n+pn*.9*rk); r=mix(r,.88,rk); bn*=1.-rk; }
 float sn=smoothstep(13.2,15.4,v_w.y+nz*2.)*smoothstep(.42,.26,steep); c=mix(c,vec3(.78,.82,.88)*(.92+.1*g.z),sn); bn*=1.-sn*.8; r=mix(r,.55,sn);
 // roads: worn asphalt with patches, tyre polish, paint and a little standing water
 float d=roadd(p)+(vn(p*2.3)-.5)*.10; float rd=(1.-smoothstep(-.06,.05,d))*step(1.5,v_w.y); float dirt=smoothstep(1.1,.0,d)*(1.-rd)*(1.-bank)*smoothstep(1.6,1.9,v_w.y); c=mix(c,vec3(.16,.125,.085)*(.5+g.z),dirt*.75);
 if(rd>0.){ t=texture(u_mat,vec3(p*.42,9.)); vec4 t2=texture(u_mat,vec3(p*.11+.4,9.)); vec3 a=vec3(.086,.085,.088)*(.45+1.1*t.z)*(.7+.6*t2.z); float pt=step(.80,vn(floor(p*.22)+4.))*.0; float R=length(p),A=atan(p.x,p.y); bool ring=abs(R-62.)<4.; vec2 ap=abs(p); bool ns=ap.x<ap.y; float across=ring?R-62.:ns?p.x:p.y,along=ring?A*62.:ns?p.y:p.x; float wh=smoothstep(.55,.0,abs(abs(abs(across)-1.95)-.78)); a*=1.-wh*.20; float rr=mix(min(1.,t.w*1.08),.72,wh*.5); float en=smoothstep(3.,3.55,abs(across)); a=mix(a,vec3(.15,.125,.095),en*.5*nz);
  float w=vn(p*7.)*.55+t.z*.6; float wear=smoothstep(.22,.42,w); float cl=ring?1.:step(20.,ap.x+ap.y)*(1.-step(52.,ap.x+ap.y)*step(ap.x+ap.y,58.5)); float ax=ring?min(abs(mod(A,PI*.5)),PI*.5-abs(mod(A,PI*.5)))*62.:99.; float dg=ring?abs(mod(A,PI*.5)-PI*.25)*62.:99.; float ln=smoothstep(.10,.07,abs(across))*step(fract(along*.2),.44)*cl*step(6.,ax)*step(3.6,dg); ln=max(ln,smoothstep(.07,.045,abs(abs(across)-(ring?3.62:3.12)))*step(4.6,ax)*(ring?1.:step(21.,max(ap.x,ap.y)))*.9);
  float z1=ring?0.:max(1.-step(1.25,abs(max(ap.x,ap.y)-17.)),1.-step(1.25,abs(max(ap.x,ap.y)-53.6))); ln=max(ln,z1*step(fract(across*1.05+.25),.5)*step(abs(across),3.)); if(ring) ln=max(ln,(1.-step(1.25,dg))*step(fract(across*.95+.25),.5)*step(abs(across),3.4));
  a=mix(a,vec3(.60,.58,.53),ln*wear*.92); rr=mix(rr,.6,ln*wear); float pud=smoothstep(.70,.78,vn(p*.33+11.)*.72+vn(p*1.1)*.28)*smoothstep(3.6,2.4,abs(across))*(.75+.25*u_night); vec2 ab=(t.xy*2.-1.)*.38; a=mix(a,a*.45,pud); rr=mix(rr,.035,pud); ab*=1.-pud; c=mix(c,a,rd); r=mix(r,rr,rd); bn=mix(bn,ab,rd); s.coat=pud*rd; n=normalize(mix(n,vec3(0.,1.,0.),pud*rd)); }
 float ga=mk.g*(1.-rd*.5); s.ao=1.-ga*.62; c*=1.-ga*.30; float wet=smoothstep(.55,.05,v_w.y); c*=1.-.35*wet; if(v_w.y<.0){ r=.9; float ca=pow(1.-abs(vn(p*1.1+u_t*.35)-vn(p*1.3-u_t*.3+5.)),9.); c*=1.+ca*1.3*smoothstep(-5.,-.4,v_w.y); }
 s.c=c; s.n=normalize(n+vec3(bn.x,0.,bn.y)*(1.-smoothstep(20.,80.,dist)*.6)); s.rough=clamp(r,.03,1.); o=vec4(haze(lit(s,v_w),v_w),1.); }`;
/* one blade per instance: a_b = place in the tile, height, turn. the tile and its reach are uniforms */
export const VSGR = HEAD + HASH + TURF + `layout(location=0) in vec2 a_v; layout(location=1) in vec4 a_b; uniform mat4 u_vp; uniform vec3 u_eye,u_tile; uniform vec4 u_pl,u_reach; uniform float u_t,u_half; uniform sampler2D u_hm,u_mask; out vec3 v_w,v_n,v_c; out float v_h;
void main(){ vec2 p=u_tile.xy+a_b.xy*u_tile.z; vec2 uv=p/(2.*u_half)+.5; vec4 mk=texture(u_mask,uv); float y=texture(u_hm,(p+u_half+.5)/(2.*u_half+1.)).r; float ds=length(p-u_eye.xz); float far=1.-smoothstep(u_reach.x*.72,u_reach.x,ds+a_b.z*6.); float k=mk.r; float hn=vn(p*.16+3.),lush=vn(p*.7);
 float H=(.10+.30*a_b.z*a_b.z+.26*hn*hn+.10*lush)*mix(1.,.36,mk.b)*smoothstep(.12,.5,k-a_b.z*.22)*far; if(k<.12||H<.025){ gl_Position=vec4(2.,2.,2.,1.); v_w=v_n=v_c=vec3(0.); v_h=0.; return; }
 float a=a_b.w*6.2831853; vec2 dr=vec2(cos(a),sin(a)); float wd=(.011+.010*a_b.z)*u_reach.y; float gust=sin(p.x*.13+u_t*1.5+sin(p.y*.09+u_t*.5)*2.)*.5+.5; vec2 wind=vec2(.86,.5)*(.10+.42*gust*gust+.06*sin(u_t*6.+a_b.w*40.+p.x)); vec2 lean=dr*(.18+.36*fract(a_b.w*7.7))+wind; vec2 q=p-u_pl.xz; float pd=length(q); float near=smoothstep(1.05,.15,pd)*step(abs(u_pl.y-y),1.2); lean+=q/max(pd,.05)*near*1.7; float t=a_v.y; float hh=H*(1.-near*.45);
 vec3 w=vec3(p.x,y-.015,p.y); w.xz+=lean*hh*t*t; w.y+=hh*(t-.22*dot(lean,lean)*t*t); vec2 sd=vec2(-dr.y,dr.x); vec3 to=normalize(u_eye-w); vec2 fc=normalize(vec2(-to.z,to.x)); sd=normalize(mix(sd,fc*sign(dot(sd,fc)+.001),.55)); w.xz+=sd*a_v.x*wd*(1.-t*.86);
 v_w=w; v_n=normalize(vec3(dr.x*.35+sd.x*a_v.x*.5,1.,dr.y*.35+sd.y*a_v.x*.5)); vec3 c=turf(p); c=mix(c,vec3(.24,.20,.085),step(.86,fract(a_b.w*13.3))*.6); v_c=c*mix(.50,2.0,t)*(.8+.4*fract(a_b.w*5.1)); v_h=t; gl_Position=u_vp*vec4(w,1.); }`;
export const FSGR = HEAD + LIGHT + `in vec3 v_w,v_n,v_c; in float v_h; out vec4 o; void main(){ Surf s; s.c=v_c; s.n=normalize(v_n); s.rough=.7; s.metal=0.; s.ao=mix(.42,1.,v_h); s.back=.55*v_h; s.coat=0.; o=vec4(haze(lit(s,v_w),v_w),1.); }`;

// ---- the sky ---------------------------------------------------------------------------------------------------------
const ATMO = `const float RP=6360e3,RA=6440e3; const vec3 BR=vec3(5.8e-6,13.5e-6,33.1e-6),OZ=vec3(.65e-6,1.88e-6,.085e-6)*1.25; const float BM=5.2e-6;
float hit(vec3 o,vec3 d,float R){ float b=dot(o,d),c=dot(o,o)-R*R,k=b*b-c; return k<0.?-1.:-b+sqrt(k); }
vec3 dens(float h){ return vec3(exp(-h/8000.),exp(-h/1200.),max(0.,1.-abs(h-25000.)/15000.)); }
vec3 atmo(vec3 d,vec3 s){ d.y=max(d.y,-.004); d=normalize(d); vec3 o=vec3(0.,RP+300.,0.); float T=hit(o,d,RA)/16.; vec3 od=vec3(0.),R=vec3(0.),M=vec3(0.); for(int i=0;i<16;i++){ vec3 p=o+d*T*(float(i)+.5); float h=max(length(p)-RP,0.); vec3 k=dens(h)*T; od+=k; float g=dot(p,s),q=dot(p,p)-g*g; float lit=g<0.?smoothstep(RP-9e3,RP+14e3,sqrt(q)):1.; if(lit<=0.) continue; float Ls=hit(p,s,RA)/6.; vec3 ol=vec3(0.); for(int j=0;j<6;j++){ float e=max(length(p+s*Ls*(float(j)+.5))-RP,0.); ol+=dens(e)*Ls; } vec3 t=exp(-(BR*(od.x+ol.x)+BM*1.1*(od.y+ol.y)+OZ*(od.z+ol.z))); R+=t*k.x*lit; M+=t*k.y*lit; }
 float c=dot(d,s),g=.78; float pr=.0597*(1.+c*c),pm=.1194*((1.-g*g)*(1.+c*c))/((2.+g*g)*pow(1.+g*g-2.*g*c,1.5)); vec3 c0=20.*(R*BR*pr+M*BM*pm); float av=(c0.r+c0.b)*.5; c0.g=min(c0.g,mix(c0.g,av*1.02,.75)); return c0; }
`;
const CLOUD = `uniform sampler3D u_n3; uniform float u_cov;
float cden(vec3 p,bool fine){ float h=(p.y-420.)/520.; if(h<0.||h>1.) return 0.; vec3 w=p+vec3(u_t*7.,0.,u_t*3.); float big=textureLod(u_n3,vec3(w.xz*.000105,.3).xzy,0.).r*.6+textureLod(u_n3,vec3(w.xz*.00031+.4,.7).xzy,0.).r*.4; float cv=smoothstep(1.-u_cov,1.30-u_cov,big+.12); if(cv<=.02) return 0.; float b=textureLod(u_n3,w*vec3(.00085,.0011,.00085),0.).r; float sh=smoothstep(0.,.10,h)*smoothstep(1.,.25,h/(.35+.65*cv)); float d=b*sh-(1.-cv*.72)*.62; if(d<=0.) return 0.; if(fine){ vec3 e=textureLod(u_n3,w*.0046+vec3(0.,-u_t*.006,0.),0.).rgb; d-=(e.g*.55+e.b*.45)*.17*(1.-d); } return clamp(d*3.2,0.,1.); }
vec4 clouds(vec3 d,vec3 sun,vec3 sc,vec3 am,vec3 hz,int N,float j){ if(d.y<.012) return vec4(0.,0.,0.,1.); float a=420./d.y,b=min(940./d.y,a+3600.); if(a>17000.) return vec4(0.,0.,0.,1.); float st=(b-a)/float(N),T=1.; vec3 L=vec3(0.); float mu=dot(d,sun),ph=mix(.0796*(1.-.42)/pow(1.42-1.3*mu*.9,1.5)*1.9,.0796,.45)*9.; ph=clamp(ph,.35,5.5);
 for(int i=0;i<N;i++){ vec3 p=d*(a+st*(float(i)+j)); float D=cden(p,true); if(D>0.){ float od=0.; for(int k=1;k<=4;k++) od+=cden(p+sun*float(k*k)*13.,false)*float(2*k-1)*13.; float be=exp(-od*.030)*.72+exp(-od*.007)*.20; float pw=1.-exp(-D*5.); vec3 l=sc*be*ph*mix(.6,1.,pw)+am*(.55+.65*clamp((p.y-420.)/520.,0.,1.)); float q=exp(-D*st*.024); L+=T*(1.-q)*l; T*=q; if(T<.02) break; } }
 float f=exp(-max(a-700.,0.)*.00016); return vec4(mix(hz*(1.-T),L,f),mix(1.,T,max(f,.02))); }
`;
const SKYU = `uniform vec3 u_ssun,u_sun,u_sunc,u_top,u_fog,u_fogs,u_gnd,u_amb; uniform float u_night,u_t,u_atmo;
vec3 base(vec3 d){ if(u_atmo<.5){ float y=max(d.y,0.); vec3 c=mix(u_fog,u_top,1.-exp(-y*4.6)); return mix(c,u_fogs,pow(max(dot(d,u_sun),0.),6.)*.45*(1.-y*.6)); }
 vec3 c=atmo(d,u_ssun)*1.05; float low=smoothstep(.34,.02,abs(u_ssun.y+.01)); float to=max(dot(normalize(d.xz+1e-4),normalize(u_ssun.xz)),0.); float hz=exp(-max(d.y,0.)*5.5); c+=low*(vec3(.62,.17,.30)*hz*(.16+.34*to*to)+vec3(.22,.11,.36)*exp(-max(d.y,0.)*2.2)*.20); float day=smoothstep(.02,.45,u_ssun.y); float lm=dot(c,vec3(.3,.5,.2)); c=mix(c,vec3(.66,.88,1.20)*max(lm,.42)*1.12,exp(-max(d.y,0.)*9.)*day*.72); float dim=smoothstep(-.32,.10,u_ssun.y); c=c*mix(.35,1.,dim)+vec3(.010,.018,.036)*(1.+hz*1.5)*u_night; return c; }
`;
const SKYFN = ATMO + SKYU + CLOUD;
export const FSPANO = HEAD + SKYFN + `uniform float u_cl; in vec2 v_uv; out vec4 o;
void main(){ float a=(v_uv.x-.5)*2.*PI,t=v_uv.y*PI; vec3 d=vec3(cos(a)*sin(t),-cos(t),sin(a)*sin(t)); vec3 u=vec3(d.x,max(d.y,.004),d.z); vec3 c=base(normalize(u)); if(u_atmo>.5&&u_cl>.5&&d.y>.02){ vec4 k=clouds(d,u_sun,u_sunc,u_amb,c,12,.5); c=c*k.a+k.rgb; } if(u_atmo>.5&&d.y<0.) c=mix(c,(u_gnd*.45+c*.18),smoothstep(0.,-.12,d.y)); o=vec4(min(c,vec3(60.)),1.); }`;
export const FSCLOUD = HEAD + HASH + PANO + SKYFN + `uniform mat4 u_ivp; uniform vec3 u_eye; uniform sampler2D u_pano0; uniform int u_steps; in vec2 v_uv; out vec4 o;
void main(){ vec4 q=u_ivp*vec4(v_uv*2.-1.,1.,1.); vec3 d=normalize(q.xyz/q.w-u_eye); vec3 h=textureLod(u_pano0,pdir(normalize(vec3(d.x,max(d.y,.02),d.z))),1.).rgb; o=clouds(d,u_sun,u_sunc,u_amb,h,u_steps,ign(gl_FragCoord.xy)); }`;
export const FSSKY = HEAD + HASH + PANO + `uniform mat4 u_ivp; uniform vec3 u_eye,u_ssun,u_sun,u_sunc,u_orb; uniform sampler2D u_pano0,u_pano,u_cld; uniform float u_night,u_t,u_atmo,u_hascl; in vec2 v_uv; out vec4 o;
float h3(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
vec3 stars(vec3 d,float n){ vec3 c=vec3(0.); float s=n; for(int k=0;k<2;k++){ vec3 a=d*s,f=floor(a); float r=h3(f); if(r>.985){ vec3 g=fract(a)-.5-(vec3(h3(f+1.),h3(f+2.),h3(f+3.))-.5)*.6; float m=exp(-dot(g,g)*70.); float mag=pow(h3(f+4.),5.)*3.+.25; c+=mix(vec3(1.,.82,.62),vec3(.68,.80,1.),h3(f+5.))*m*mag*(.75+.25*sin(u_t*(2.+3.*h3(f+6.))+r*900.)); } s*=1.9; } return c; }
void main(){ vec4 q=u_ivp*vec4(v_uv*2.-1.,1.,1.); vec3 d=normalize(q.xyz/q.w-u_eye); vec3 c=textureLod(u_pano0,pdir(vec3(d.x,max(d.y,.003),d.z)),0.).rgb;
 if(u_atmo<.5){ float m=dot(d,u_sun); c+=u_orb*smoothstep(.9985,.9990,m)*.9+u_orb*.10*exp(-(1.-m)*60.); if(u_night>.01&&d.y>0.) c+=stars(d,70.)*u_night*smoothstep(0.,.25,d.y); o=vec4(c,1.); return; }
 float m=dot(d,u_ssun),up=smoothstep(-.012,.006,d.y); vec3 sc=vec3(1.,.93,.82)*mix(vec3(1.,.30,.08),vec3(1.),smoothstep(-.02,.35,u_ssun.y)); c+=sc*(smoothstep(.99988,.99992,m)*42.+.35*pow(max(m,0.),900.)+.045*pow(max(m,0.),60.))*up*smoothstep(-.03,.0,u_ssun.y);
 if(u_night>.02&&d.y>-.02){ float ext=smoothstep(0.,.3,d.y); vec3 ax=normalize(vec3(.42,.36,-.83)); float bd=dot(d,ax),mw=exp(-bd*bd*22.); vec3 a1=normalize(cross(ax,vec3(0.,1.,0.))),a2=cross(ax,a1); vec2 mp=vec2(atan(dot(d,a1),dot(d,a2)),bd)*vec2(5.,6.); float cl=vn(mp*1.7)*.5+vn(mp*4.1)*.3+vn(mp*9.7)*.2; mw*=smoothstep(.22,.8,cl)*(1.-.75*exp(-bd*bd*260.)*vn(mp*3.)); c+=u_night*ext*(stars(d,62.)*(1.+mw*2.)*1.1+vec3(.040,.046,.078)*mw+vec3(.055,.034,.046)*mw*cl*cl*1.6);
  vec3 md=u_sun; float k=dot(d,md); if(k>.99){ vec3 r=normalize(cross(vec3(0,1,0),md)),u=cross(md,r); vec2 p=vec2(dot(d,r),dot(d,u))/.026; float R=dot(p,p); if(R<1.){ float z=sqrt(1.-R); float cr=vn(p*3.+4.)*.6+vn(p*8.)*.4; float ph=smoothstep(-.25,.7,dot(vec3(p,z),normalize(vec3(.55,.25,.65)))); c=mix(c,vec3(1.25,1.22,1.12)*(.45+.65*cr)*ph,smoothstep(1.,.92,R)*u_night); } } c+=vec3(.10,.12,.16)*pow(max(k,0.),240.)*u_night; }
 if(u_hascl>.5){ vec2 tx=1./vec2(textureSize(u_cld,0)); vec4 k=(texture(u_cld,v_uv+tx*vec2(-.75,-.75))+texture(u_cld,v_uv+tx*vec2(.75,-.75))+texture(u_cld,v_uv+tx*vec2(-.75,.75))+texture(u_cld,v_uv+tx*vec2(.75,.75)))*.25; c=c*k.a+k.rgb; } vec3 hz=air(u_pano,normalize(vec3(d.x,.0195,d.z)),u_sun,u_sunc,u_night); c=mix(hz,c,smoothstep(.0,.07,d.y)); o=vec4(min(c,vec3(60.)),1.); }`;

// ---- the sea. drawn after the rest, so it can bend and mirror what is already there ---------------------------------
export const VSW = HEAD + `layout(location=0) in vec2 a_p; uniform mat4 u_vp; uniform float u_y; uniform vec3 u_eye; out vec3 v_w; out vec4 v_q; void main(){ v_w=vec3(a_p.x+u_eye.x,u_y,a_p.y+u_eye.z); gl_Position=u_vp*vec4(v_w,1.); v_q=gl_Position; }`;
export const FSW = HEAD + LIGHT + `in vec3 v_w; in vec4 v_q; uniform sampler2D u_col,u_dep,u_hm; uniform sampler2DArray u_mat; uniform mat4 u_vp,u_ivp; uniform float u_t,u_half,u_ssr; out vec4 o;
vec3 wpos(vec2 uv,float z){ vec4 q=u_ivp*vec4(vec3(uv,z)*2.-1.,1.); return q.xyz/q.w; }
vec2 wv(vec2 p,float s,vec2 d){ return texture(u_mat,vec3(p*s+d*u_t,17.)).xy*2.-1.; }
void main(){ vec2 uv=v_q.xy/v_q.w*.5+.5; float z0=textureLod(u_dep,uv,0.).r; if(gl_FragCoord.z>z0) discard; vec3 V=v_w-u_eye; float dist=length(V); V/=dist; vec2 p=v_w.xz; vec2 hu=(p+u_half+.5)/(2.*u_half+1.); float bed=hu.x>0.&&hu.x<1.&&hu.y>0.&&hu.y<1.?texture(u_hm,hu).r:-7.; float dp=max(-bed,0.);
 float nf=1./(1.+dist*.010); vec2 g=(wv(p,.045,vec2(.010,.006))*.9+wv(p.yx,.11,vec2(-.014,.011))*.7+wv(p,.31,vec2(.028,-.022))*.5*nf+wv(p.yx,.9,vec2(-.05,.04))*.35*nf*nf)*mix(.35,1.,smoothstep(.1,3.,dp)); vec3 n=normalize(vec3(g.x*.21,1.,g.y*.21)*vec3(mix(.55,1.,nf),1.,mix(.55,1.,nf)));
 vec3 bw=wpos(uv,z0); vec2 ru=uv+n.xz*.045*clamp(length(bw-v_w)*.4,0.,1.)/(1.+dist*.03); float z1=textureLod(u_dep,ru,0.).r; if(z1<gl_FragCoord.z){ ru=uv; z1=z0; } bw=wpos(ru,z1); float th=z1>=.99999?60.:length(bw-v_w); vec3 under=textureLod(u_col,ru,0.).rgb;
 float day=1.-u_night; vec3 ab=exp(-th*vec3(.42,.115,.085)); vec3 sc=(u_sunc*max(u_sun.y,.05)*.30+u_amb*.55)*vec3(.012,.115,.125); vec3 body=under*ab+sc*(1.-ab)*1.15; body=mix(body,under*.92,smoothstep(.10,.0,dp));
 float nv=max(dot(n,-V),0.02),F=.02+.98*pow(1.-nv,5.); F=min(F,.92); vec3 r=reflect(V,n); r.y=abs(r.y)+.004; r=normalize(r); vec3 rf=sky(r,1.2+1.5*(1.-nf));
 if(u_ssr>.5&&F>.05){ float st=.6+dist*.02; vec3 q=v_w; float j=ign(gl_FragCoord.xy); q+=r*st*j; for(int i=0;i<20;i++){ q+=r*st; st*=1.17; vec4 c=u_vp*vec4(q,1.); if(c.w<.1) break; vec3 s=c.xyz/c.w*.5+.5; if(s.x<0.||s.x>1.||s.y<0.||s.y>1.) break; float zz=textureLod(u_dep,s.xy,0.).r; if(zz<s.z&&zz<.99999){ vec3 hw=wpos(s.xy,zz); if(length(hw-q)<st*2.2+1.){ vec2 e=smoothstep(vec2(0.),vec2(.09),s.xy)*smoothstep(vec2(0.),vec2(.09),1.-s.xy); rf=mix(rf,textureLod(u_col,s.xy,0.).rgb,e.x*e.y*.92); } break; } } }
 vec3 h=normalize(u_sun-V); float sh=shadow(v_w,vec3(0,1,0)); float a=mix(.0045,.020,1.-nf); float sp=min(D(max(dot(n,h),0.),a)*.22,90.); vec3 col=mix(body,rf,F)+u_sunc*sp*sh*F*.9; col+=sc*3.*pow(max(dot(V,u_sun),0.),4.)*max(g.x+.2,0.)*day;
 // foam: a lace at the waterline that comes and goes, and caps far out
 float lace=vn(p*1.7+u_t*.12)*.5+vn(p*4.3-u_t*.2)*.3+vn(p*9.)*.2; float web=1.-abs(vn(p*1.5+vec2(u_t*.10,-u_t*.07))*2.-1.),web2=1.-abs(vn(p*3.4-u_t*.08+3.)*2.-1.); float net=web*.6+web2*.4; float ph=fract(dp*1.05+u_t*.11+vn(p*.13)*.9); float crest=smoothstep(0.,.05,ph)*exp(-ph*4.6)*smoothstep(1.7,.35,dp); float fo=smoothstep(.62,.92,net*.62+crest*.62+smoothstep(.35,.0,dp)*.16)*smoothstep(1.9,.3,dp); fo=max(fo,crest*smoothstep(.10,.0,ph-.05)*.9); fo=max(fo,smoothstep(.055,.015,dp-.03*lace)); float cap=smoothstep(.70,.80,vn(p*.11+u_t*.09)*.5+vn(p*.55+vec2(u_t*.3,0.))*.35+lace*.25)*smoothstep(2.5,6.,dp)*.35*nf; fo=max(fo,cap); vec3 fc=(u_sunc*sh*max(u_sun.y,.35)+u_amb)*vec3(.86,.90,.92); col=mix(col,fc,clamp(fo,0.,1.)*.85); col=mix(under,col,max(smoothstep(.0,.13,dp),fo*.8)); o=vec4(haze(col,v_w),1.); }`;

// ---- the lens ------------------------------------------------------------------------------------------------------------
export const FSAO = HEAD + HASH + `uniform sampler2D u_dep; uniform vec4 u_pj; uniform vec2 u_px; in vec2 v_uv; out vec4 o;
float lz(float d){ return u_pj.w/(d*2.-1.+u_pj.z); } vec3 vp(vec2 uv){ float z=lz(textureLod(u_dep,uv,0.).r); return vec3((uv*2.-1.)*u_pj.xy*z,z); }
void main(){ vec3 p=vp(v_uv); if(p.z>160.){ o=vec4(1.,p.z,0.,1.); return; } vec3 r=vp(v_uv+vec2(u_px.x,0.))-p,l=p-vp(v_uv-vec2(u_px.x,0.)),u=vp(v_uv+vec2(0.,u_px.y))-p,d=p-vp(v_uv-vec2(0.,u_px.y)); vec3 dx=abs(r.z)<abs(l.z)?r:l,dy=abs(u.z)<abs(d.z)?u:d; vec3 n=normalize(cross(dy,dx)); float a=ign(gl_FragCoord.xy)*6.2831853,oc=0.; float R=.9; float sr=R/(p.z*u_pj.y)*.5; sr=min(sr,.16); for(int i=0;i<12;i++){ float k=(float(i)+.5)/12.,t=a+float(i)*2.39996; vec2 s=v_uv+vec2(cos(t)*u_px.x/u_px.y,sin(t))*sr*sqrt(k); vec3 q=vp(s)-p; float L=dot(q,q),c=dot(q,n)/sqrt(L+1e-4); oc+=max(c-.09,0.)*smoothstep(R*R*2.2,0.,L); } o=vec4(clamp(1.-oc/12.*2.7,0.,1.),p.z,0.,1.); }`;
export const FSAOB = HEAD + `uniform sampler2D u_a; uniform vec2 u_px; in vec2 v_uv; out vec4 o; void main(){ vec2 c=textureLod(u_a,v_uv,0.).rg; float s=0.,w=0.; for(int y=-2;y<=1;y++) for(int x=-2;x<=1;x++){ vec2 t=textureLod(u_a,v_uv+(vec2(x,y)+.5)*u_px,0.).rg; float k=exp(-abs(t.y-c.y)*5./(1.+c.y*.12)); s+=t.x*k; w+=k; } o=vec4(w>0.?s/w:c.x,c.y,0.,1.); }`;
export const FSDOWN = HEAD + `uniform sampler2D u_a; uniform vec2 u_px; uniform float u_first; in vec2 v_uv; out vec4 o; vec3 g(vec2 e){ vec3 c=min(textureLod(u_a,v_uv+e*u_px,0.).rgb,vec3(40.)); if(u_first>.5){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.75,2.4,l); c/=1.+l*.06; } return c; }
void main(){ vec3 c=g(vec2(0.))*.25+(g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.125+(g(vec2(-2.,0.))+g(vec2(2.,0.))+g(vec2(0.,-2.))+g(vec2(0.,2.)))*.0625; o=vec4(c,1.); }`;
export const FSUP = HEAD + `uniform sampler2D u_a; uniform vec2 u_px; uniform float u_k; in vec2 v_uv; out vec4 o; void main(){ vec3 c=vec3(0.); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) c+=textureLod(u_a,v_uv+vec2(x,y)*u_px,0.).rgb*(x==0?2.:1.)*(y==0?2.:1.); o=vec4(c/16.*u_k,1.); }`;
export const FSRAY = HEAD + HASH + `uniform sampler2D u_dep,u_a; uniform vec2 u_s; in vec2 v_uv; out vec4 o; void main(){ vec2 d=(u_s-v_uv)/28.*.92; vec2 p=v_uv+d*ign(gl_FragCoord.xy); vec3 c=vec3(0.); float w=1.; for(int i=0;i<28;i++){ if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.&&textureLod(u_dep,p,0.).r>.99999) c+=min(textureLod(u_a,p,0.).rgb,vec3(6.))*w*exp(-dot(p-u_s,p-u_s)*5.); w*=.962; p+=d; } o=vec4(c/28.,1.); }`;
export const FSPOST = HEAD + HASH + `uniform sampler2D u_col,u_ao,u_bl,u_ray; uniform vec4 u_k; uniform vec3 u_g; uniform vec2 u_px; uniform float u_t,u_expo,u_flash; in vec2 v_uv; out vec4 o;
/* aces, the fit by stephen hill */
vec3 aces(vec3 c){ c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c; vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.4329510)+.238081; return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.); }
void main(){ vec2 q=v_uv-.5; float r2=dot(q,q); vec2 ca=q*r2*.0045*u_k.w; vec3 c=vec3(textureLod(u_col,v_uv-ca,0.).r,textureLod(u_col,v_uv,0.).g,textureLod(u_col,v_uv+ca,0.).b);
 if(u_k.x>0.){ vec3 b=(textureLod(u_col,v_uv+vec2(u_px.x,0.),0.).rgb+textureLod(u_col,v_uv-vec2(u_px.x,0.),0.).rgb+textureLod(u_col,v_uv+vec2(0.,u_px.y),0.).rgb+textureLod(u_col,v_uv-vec2(0.,u_px.y),0.).rgb)*.25; c=max(c+clamp(c-b,-.25,.25)*.32,0.); float a=textureLod(u_ao,v_uv,0.).r; float l=dot(c,vec3(.3,.6,.1))*u_expo; c*=mix(1.,a,.9-.45*smoothstep(.35,1.6,l)); }
 c+=textureLod(u_bl,v_uv,0.).rgb*u_k.y+textureLod(u_ray,v_uv,0.).rgb*u_k.z; c*=u_expo; c+=u_flash*vec3(1.,.93,.82); c=aces(c*1.32); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,1.10); c=mix(c*vec3(.955,1.0,1.055),c*vec3(1.045,1.005,.94),smoothstep(.06,.62,l)); c*=1.-r2*.62*u_k.w; c=pow(max(c,0.),vec3(1./2.2)); c+=(h12(gl_FragCoord.xy+fract(u_t)*61.)-.5)*.018; o=vec4(c*u_g,1.); }`;
