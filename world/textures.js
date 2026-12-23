/* textures.js: what everything is made of. nothing is downloaded: the graphics card draws
   nineteen tileable surfaces once at the start (bump, tone, roughness), and a 2d canvas
   draws the leaves. ids are shared with shaders.js. */
export const MAT = { paint: 0, plaster: 1, wood: 2, planks: 3, stone: 4, concrete: 5, metal: 6, brick: 7, fabric: 8, asphalt: 9, turf: 10, sand: 11, rock: 12, soil: 13, bark: 14, card: 15, tiles: 16, water: 17, siding: 18, gloss: 19, glass: 20, skin: 21, rubber: 22, flat: 23, stucco: 24, terrazzo: 25 };
export const LAYERS = 19, TEX = 512;

const NOISE = `
float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*1.13); }
vec2 h22(vec2 p){ return vec2(h1(p),h1(p+71.7)); }
vec2 gr(vec2 i,float P){ float a=h1(mod(i,P))*6.2831853; return vec2(cos(a),sin(a)); }
float gn(vec2 p,float P){ vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(dot(gr(i,P),f),dot(gr(i+vec2(1,0),P),f-vec2(1,0)),u.x),mix(dot(gr(i+vec2(0,1),P),f-vec2(0,1)),dot(gr(i+1.,P),f-1.),u.x),u.y)*1.5; }
float gn2(vec2 p,vec2 P){ vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f); float a=h1(mod(i,P)),b=h1(mod(i+vec2(1,0),P)),c=h1(mod(i+vec2(0,1),P)),d=h1(mod(i+1.,P)); return mix(mix(a,b,u.x),mix(c,d,u.x),u.y)*2.-1.; }
float fbm(vec2 uv,float P,int o){ float s=0.,a=.5; for(int i=0;i<o;i++){ s+=a*gn(uv*P,P); P*=2.; a*=.5; uv+=.37; } return s; }
float rdg(vec2 uv,float P,int o){ float s=0.,a=.5; for(int i=0;i<o;i++){ float n=1.-abs(gn(uv*P,P))*1.6; s+=a*n*n; P*=2.; a*=.5; } return s; }
vec3 vor(vec2 uv,float P){ vec2 p=uv*P,i=floor(p),f=fract(p); float a=9.,b=9.,id=0.; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y),c=mod(i+g,P),r=g+h22(c)*.86+.07-f; float d=dot(r,r); if(d<a){ b=a; a=d; id=h1(c+3.3); } else if(d<b) b=d; } return vec3(sqrt(a),sqrt(b)-sqrt(a),id); }
`;
/* s(uv) gives height, tone (.5 is neutral) and roughness for one layer */
export const FS_MAT = `#version 300 es
precision highp float; uniform int u_l; uniform float u_px; in vec2 v_uv; out vec4 o;
${NOISE}
float grain(vec2 uv,float seed){ vec2 q=uv+vec2(0.,seed); float w=gn2(q*vec2(3.,9.),vec2(3.,9.))*.045; float k=gn2(q*vec2(2.,5.)+7.,vec2(2.,5.)); float r=sin((q.y+w+k*.02)*6.2831853*14.)*.5+.5; float f=gn2(q*vec2(6.,170.),vec2(6.,170.))*.5+.5; float g=gn2(q*vec2(14.,320.),vec2(14.,320.))*.5+.5; return r*.34+f*.4+g*.26; }
vec3 s(vec2 uv){
 if(u_l==0){ float n=fbm(uv,6.,4),f=fbm(uv+.5,64.,2); return vec3(n*.10+f*.10,.5+n*.10,.42+n*.12); }
 if(u_l==1){ float n=fbm(uv,4.,5),f=fbm(uv,42.,3),t=rdg(uv,3.,4); float c=smoothstep(.80,.86,t)*.0; return vec3(n*.28+f*.42-c,.5+n*.20+f*.10,.86+f*.08); }
 if(u_l==2){ float g=grain(uv,0.); return vec3(g*.42,.28+g*.46,.55+.22*(1.-g)); }
 if(u_l==3){ float n=6.,b=floor(uv.y*n),v=fract(uv.y*n),r=h1(vec2(b,3.)); vec2 q=vec2(uv.x+r,(uv.y*n)/n+r*.7); float g=grain(q,r); float seam=smoothstep(0.,.035,v)*smoothstep(0.,.035,1.-v); float ex=fract(uv.x+r*.77); float butt=smoothstep(0.,.005,abs(ex-.5)); float nail=smoothstep(.0035,.0020,length(vec2(abs(ex-.5)-.018,(v-.22)/n)))+smoothstep(.0035,.0020,length(vec2(abs(ex-.5)-.018,(v-.78)/n))); float k=seam*butt; return vec3(k*(.75+r*.12)+g*.20-nail*.3,(.24+g*.40+(r-.5)*.26)*mix(.28,1.,k)*(1.-nail*.5),.62+.2*(1.-g)); }
 if(u_l==4){ float n=fbm(uv,4.,6),c=rdg(uv+.2,5.,5),p=vor(uv,30.).x; float f=fbm(uv+.7,40.,3); return vec3(n*.62-smoothstep(.72,.98,c)*.22+f*.20+p*.02,.5+n*.36+f*.12-smoothstep(.70,.98,c)*.16,.86-n*.1); }
 if(u_l==5){ float n=fbm(uv,3.,6),f=fbm(uv,60.,3); vec3 v=vor(uv,44.); float pit=smoothstep(.16,.05,v.x)*step(.78,v.z); float st=smoothstep(.1,.5,fbm(uv+.6,2.,4)); return vec3(n*.12+f*.20-pit*.55,.52+n*.20+f*.14-st*.10-pit*.15,.82-st*.14); }
 if(u_l==6){ float a=gn2(uv*vec2(4.,240.),vec2(4.,240.)),b=gn2(uv*vec2(200.,5.)+3.,vec2(200.,5.)),n=fbm(uv,4.,4); float sc=smoothstep(.62,.9,a)*smoothstep(0.,.4,n+.1); return vec3(n*.10+a*.03+sc*.05,.5+a*.05+n*.14,.40+a*.07+b*.04+n*.22); }
 if(u_l==7){ vec2 g=vec2(4.,12.),q=uv*g; float row=floor(q.y); q.x+=mod(row,2.)*.5; vec2 c=mod(floor(q),g),f=fract(q); float id=h1(c+5.); vec2 e=min(f,1.-f)/g; float wob=fbm(uv,18.,3)*.0035; float d=min(e.x,e.y)+wob; float m=smoothstep(.0055,.0125,d); float n=fbm(uv,28.,4); return vec3(m*(.62+id*.12)+n*(.12+.16*m),mix(.80+n*.2,.30+id*.34+n*.24,m),mix(.95,.80+n*.1,m)); }
 if(u_l==8){ vec2 q=uv*96.; float a=sin(q.x*6.2831853)*.5+.5,b=sin(q.y*6.2831853)*.5+.5,ch=step(.5,fract((floor(q.x)+floor(q.y))*.5)); float w=mix(a,b,ch),n=fbm(uv,3.,4),f=fbm(uv,70.,2); return vec3(w*.24+n*.7,.44+w*.10+n*.10+f*.10,.92); }
 if(u_l==9){ vec3 v=vor(uv,72.),w=vor(uv+.3,36.); float n=fbm(uv,4.,5),cr=rdg(uv+vec2(fbm(uv,6.,3)*.05),2.,5); float c=smoothstep(.90,.97,cr); float ag=(1.-v.x)*.5+(1.-w.x)*.3; return vec3(ag*.62-c*.9+n*.1,.36+v.z*.20+n*.24+(1.-w.x)*.10-c*.22,.86-v.z*.12); }
 if(u_l==10){ float a=fbm(uv,7.,5),b=0.; for(int i=0;i<3;i++){ float t=float(i)*1.1+.4; vec2 d=vec2(cos(t),sin(t)); vec2 k=i==0?vec2(18.,130.):i==1?vec2(120.,30.):vec2(64.,90.); b=max(b,gn2(uv.yx*k+float(i)*9.,k)*.5+.5); } return vec3(a*.4+b*.55,.30+b*.34+a*.30,.93); }
 if(u_l==11){ float w=fbm(uv,3.,3); float r=sin((uv.y*11.+w*1.3)*6.2831853)*.5+.5; r=pow(r,1.6); float f=fbm(uv,90.,2),g=h1(floor(uv*512.)); return vec3(r*.22+f*.16+w*.2,.48+r*.05+f*.12+(g-.5)*.10,.94-step(.985,g)*.5); }
 if(u_l==12){ float w=fbm(uv,3.,5); float st=gn2(vec2(uv.x*3.,uv.y*13.+w*2.2),vec2(3.,13.)),r=rdg(uv+vec2(w*.05),4.,6),c=vor(uv+w*.03,7.).y; float cr=smoothstep(.09,.0,c); return vec3(r*.75+st*.34+w*.5-cr*.5,.42+w*.34+st*.12+r*.14-cr*.18,.90-r*.08); }
 if(u_l==13){ vec3 v=vor(uv,18.),w=vor(uv+.4,46.); float n=fbm(uv,5.,5),p=smoothstep(.42,.12,v.x)*step(.66,v.z); return vec3(n*.5+p*.55+(1.-w.x)*.2,.40+n*.32+p*.24*v.z+w.z*.08,.95-p*.2); }
 if(u_l==14){ float w=fbm(uv,4.,4); vec2 q=vec2(uv.x*9.+w*1.5,uv.y*3.+w*.8); float r=abs(gn2(q,vec2(9.,3.))),f=fbm(uv,26.,3); float c=smoothstep(0.,.42,r); return vec3(c*.95+f*.22,.22+c*.36+f*.18,.94); }
 if(u_l==15){ float n=fbm(uv,4.,5),f=fbm(uv,80.,2),k=sin(uv.x*6.2831853*58.)*.5+.5; float cr=smoothstep(.93,.985,rdg(uv+.1,2.,2)); return vec3(k*.045+n*.24+f*.05-cr*.16,.5+n*.11+f*.10+k*.018-cr*.06,.88); }
 if(u_l==16){ vec2 g=vec2(8.,6.),q=uv*g; float row=floor(q.y),v=fract(q.y),x=fract(q.x)-.5,id=h1(mod(floor(q),g)); float bar=sqrt(max(0.,1.-pow(x*2.05,2.))); float n=fbm(uv,24.,4); float lap=smoothstep(0.,.10,v); return vec3(bar*.95+(1.-v)*.42*lap+n*.1,(.30+id*.30+n*.22)*mix(.45,1.,smoothstep(.0,.34,bar))*mix(.5,1.,lap),.80); }
 if(u_l==17){ float n=fbm(uv,5.,6),r=rdg(uv+.4,6.,4); return vec3(n*.9+r*.45,.5,.05); }
 float n=7.,v=fract(uv.y*n),b=floor(uv.y*n),r=h1(vec2(b,9.)),g=grain(uv+vec2(r,r),r); float lap=smoothstep(1.,.955,v)*(1.-v*.0); float und=smoothstep(.0,.07,v); return vec3((1.-v)*.62*lap+g*.10,(.42+g*.14+(r-.5)*.06)*mix(.42,1.,und),.62);
}
void main(){ vec2 uv=v_uv; float e=1./u_px; vec3 a=s(uv); float dx=s(uv+vec2(e,0.)).x-a.x,dy=s(uv+vec2(0.,e)).x-a.x; vec3 n=normalize(vec3(-dx*22.,-dy*22.,1.)); o=vec4(n.xy*.5+.5,a.y,a.z); }`;

/* the 3d noise the clouds are carved from: r shape, g and b detail */
export const FS_NOISE3 = `#version 300 es
precision highp float; uniform float u_z; in vec2 v_uv; out vec4 o;
vec3 h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float wo(vec3 p,float P){ p*=P; vec3 i=floor(p),f=fract(p); float d=1.; for(int z=-1;z<=1;z++) for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec3 g=vec3(x,y,z),r=g+h3(mod(i+g,P))-f; d=min(d,dot(r,r)); } return 1.-sqrt(d); }
float g3(vec3 i,vec3 f,float P){ return dot(h3(mod(i,P))*2.-1.,f); }
float pe(vec3 p,float P){ p*=P; vec3 i=floor(p),f=fract(p),u=f*f*(3.-2.*f); vec2 e=vec2(0,1); return mix(mix(mix(g3(i,f,P),g3(i+e.yxx,f-e.yxx,P),u.x),mix(g3(i+e.xyx,f-e.xyx,P),g3(i+e.yyx,f-e.yyx,P),u.x),u.y),mix(mix(g3(i+e.xxy,f-e.xxy,P),g3(i+e.yxy,f-e.yxy,P),u.x),mix(g3(i+e.xyy,f-e.xyy,P),g3(i+1.,f-1.,P),u.x),u.y),u.z); }
void main(){ vec3 p=vec3(v_uv,u_z); float a=pe(p,4.)*.6+pe(p,8.)*.3+pe(p,16.)*.15; float w=wo(p,4.)*.6+wo(p,8.)*.28+wo(p,16.)*.12; float b=mix(w,1.,clamp(a*.5+.38,0.,1.)*.62); o=vec4(clamp(b*1.25-.28,0.,1.),wo(p,8.)*.6+wo(p,16.)*.4,wo(p,16.)*.6+wo(p,32.)*.4,1.); }`;

// ---- leaves: red says "use the plant's own colour", green is light and shade, alpha is the outline ---
export const LEAFT = { broad: 0, fir: 1, palm: 2, fern: 3, flower: 4, reed: 5, blossom: 6 }, LEAFN = 7;
export function leafSheets(S = 512) {
  let seed = 7; const R = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; }, rr = (a, b) => a + (b - a) * R(), out = [];
  const sheet = (fn) => { const cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'); c.scale(S / 512, S / 512); c.lineCap = 'round'; fn(c); out.push(cv); }, col = (m, g) => `rgb(${m * 255 | 0},${Math.max(0, Math.min(1, g)) * 255 | 0},0)`;
  const leaf = (c, x, y, a, l, w, g) => { c.save(); c.translate(x, y); c.rotate(a); const G = c.createLinearGradient(-w, 0, w, 0); G.addColorStop(0, col(1, g * .82)); G.addColorStop(.49, col(1, g)); G.addColorStop(.51, col(1, g * 1.16)); G.addColorStop(1, col(1, g * .98)); c.fillStyle = G; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(w * 1.2, -l * .25, w * .9, -l * .75, 0, -l); c.bezierCurveTo(-w * .9, -l * .75, -w * 1.2, -l * .25, 0, 0); c.fill(); c.strokeStyle = col(1, g * 1.35); c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -l * .92); c.stroke(); c.restore(); };
  const stem = (c, p, w, g = .3) => { c.strokeStyle = col(0, g); c.lineWidth = w; c.beginPath(); c.moveTo(...p[0]); c.quadraticCurveTo(...p[1], ...p[2]); c.stroke(); };
  /* broad: a dozen twigs with leaves in pairs. the gaps are what makes a crown look like a crown */
  sheet((c) => { const T = []; for (let b = 0; b < 15; b++) { const a = b / 15 * 6.283 + rr(-.2, .2), l = rr(120, 222), k = rr(-.5, .5); T.push([a, l, k]); stem(c, [[256, 256], [256 + Math.sin(a + k) * l * .5, 256 - Math.cos(a + k) * l * .5], [256 + Math.sin(a) * l, 256 - Math.cos(a) * l]], 3.5); } for (let p = 0; p < 2; p++) for (const [a, l, k] of T) for (let i = 1; i < 7; i++) { const t = i / 6.4, u = 1 - t, X = 2 * u * t * Math.sin(a + k) * l * .5 + t * t * Math.sin(a) * l, Y = 2 * u * t * Math.cos(a + k) * l * .5 + t * t * Math.cos(a) * l, g = .5 + p * .22 + rr(-.12, .14); for (const s of [-1, 1]) if (R() < .82) leaf(c, 256 + X, 256 - Y, a + s * rr(.5, 1.25), rr(27, 42), rr(8, 12.5), g); } });
  sheet((c) => { stem(c, [[256, 512], [262, 260], [256, 10]], 9); const needles = (x0, y0, x1, y1, n, len) => { const a = Math.atan2(x1 - x0, y0 - y1); for (let i = 0; i < n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; for (const s of [-1, 1]) { const b = a + s * rr(.5, .95), l = len * rr(.7, 1.1) * (1 - t * .45), g = rr(.4, .95); c.strokeStyle = col(1, g); c.lineWidth = rr(2.4, 4); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.sin(b) * l * .6, y - Math.cos(b) * l * .6, x + Math.sin(b * .9) * l, y - Math.cos(b * .9) * l + 3); c.stroke(); } } }; for (let i = 0; i < 12; i++) { const t = i / 12, y = 500 - t * 450, l = 235 * (1 - t * .78) * rr(.85, 1); for (const s of [-1, 1]) { const x = 256 + s * l, ye = y - l * .42; stem(c, [[256, y], [256 + s * l * .5, y - l * .3], [x, ye]], 4); needles(256, y, x, ye, 24, 40); } } needles(256, 470, 256, 20, 44, 46); });
  sheet((c) => { const N = 34; for (let i = 0; i < N; i++) { const t = i / N, y = 496 - t * 470, l = 252 * Math.sin(Math.min(1, t * 1.02 + .2) * Math.PI) ** .5; for (const s of [-1, 1]) { const g = rr(.5, .95), up = l * (.34 + t * .5), w = 5.6 - t * 1.5, x1 = 256 + s * l, y1 = y - up * .55 + 26; c.fillStyle = col(1, g); c.beginPath(); c.moveTo(256, y + w); c.quadraticCurveTo(256 + s * l * .55, y - up * .62 + w, x1, y1); c.quadraticCurveTo(256 + s * l * .5, y - up * .62 - w * 1.2, 256, y - w); c.fill(); } } c.strokeStyle = col(.5, .85); c.lineWidth = 8; c.beginPath(); c.moveTo(256, 512); c.lineTo(256, 20); c.stroke(); });
  sheet((c) => { for (let i = 0; i < 60; i++) { const x = rr(170, 342), a = (x - 256) / 86 * .75 + rr(-.25, .25), l = rr(200, 480), g = rr(.38, .95), ex = x + Math.sin(a) * l, ey = 512 - Math.cos(a) * l; c.fillStyle = col(1, g); c.beginPath(); c.moveTo(x - 7, 512); c.quadraticCurveTo(x + Math.sin(a) * l * .4 - 6, 512 - l * .62, ex, ey); c.quadraticCurveTo(x + Math.sin(a) * l * .4 + 7, 512 - l * .56, x + 7, 512); c.fill(); } });
  const petal = (c, x, y, r, n, g0 = .85) => { const o = rr(0, 6); for (let i = 0; i < n; i++) { const a = o + i / n * 6.283, G = c.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, col(1, g0 * .62)); G.addColorStop(.6, col(1, g0)); G.addColorStop(1, col(1, g0 * 1.12)); c.fillStyle = G; c.beginPath(); c.ellipse(x + Math.sin(a) * r * .55, y - Math.cos(a) * r * .55, r * .36, r * .52, a, 0, 7); c.fill(); } c.fillStyle = col(.35, .95); c.beginPath(); c.arc(x, y, r * .2, 0, 7); c.fill(); };
  sheet((c) => { const F = []; for (let i = 0; i < 9; i++) { const x = rr(190, 322), ex = 256 + (i - 4) * 46 + rr(-14, 14), ey = rr(70, 250); stem(c, [[x, 512], [x, 340], [ex, ey]], 5, .55); F.push([ex, ey]); } for (let i = 0; i < 26; i++) { const x = rr(170, 342), a = (x - 256) / 86 * .8 + rr(-.3, .3), l = rr(110, 270); c.fillStyle = col(0, rr(.4, .75)); c.beginPath(); c.moveTo(x - 7, 512); c.quadraticCurveTo(x + Math.sin(a) * l * .4, 512 - l * .6, x + Math.sin(a) * l, 512 - Math.cos(a) * l); c.quadraticCurveTo(x + Math.sin(a) * l * .4 + 9, 512 - l * .5, x + 7, 512); c.fill(); } for (const [x, y] of F) petal(c, x, y, rr(34, 48), 6 + (R() * 3 | 0)); });
  sheet((c) => { for (let i = 0; i < 16; i++) { const x = 130 + i * 17 + rr(-8, 8), ex = x + rr(-60, 60), l = rr(300, 490); c.strokeStyle = col(1, rr(.5, .95)); c.lineWidth = rr(5, 9); c.beginPath(); c.moveTo(x, 512); c.quadraticCurveTo(x, 512 - l * .6, ex, 512 - l); c.stroke(); if (i % 3 === 0) { c.strokeStyle = col(0, .32); c.lineWidth = 20; c.beginPath(); c.moveTo(ex - (ex - x) * .06, 512 - l * .9); c.lineTo(ex, 512 - l); c.stroke(); } } });
  sheet((c) => { for (let b = 0; b < 8; b++) { const a = b / 8 * 6.283, l = rr(140, 210); stem(c, [[256, 256], [256 + Math.sin(a + .3) * l * .5, 256 - Math.cos(a + .3) * l * .5], [256 + Math.sin(a) * l, 256 - Math.cos(a) * l]], 5); } for (let i = 0; i < 30; i++) { const a = rr(0, 6.283), d = Math.sqrt(R()) * 200; c.save(); c.translate(256 + Math.sin(a) * d, 256 - Math.cos(a) * d); c.rotate(rr(0, 6)); c.fillStyle = col(0, rr(.4, .7)); c.beginPath(); c.ellipse(0, -16, 9, 20, 0, 0, 7); c.fill(); c.restore(); } for (let i = 0; i < 74; i++) { const a = rr(0, 6.283), d = Math.sqrt(R()) * 216; petal(c, 256 + Math.sin(a) * d, 256 - Math.cos(a) * d, rr(15, 23), 5, rr(.55, .95)); } });
  return out;
}

// ---- which material a plain colour most likely means ------------------------------------------------
const NAMED = { '#cf9f68': 'card', '#b98750': 'card', '#cf9458': 'card', '#d9a066': 'card', '#e3c594': 'flat', '#4d4946': 'rubber', '#3f3c39': 'rubber', '#7d939e': 'glass', '#8fa9b5': 'glass', '#cfe0e6': 'glass' };
export function guess(hexs, r, g, b, w, h, d, shape) {
  const k = NAMED[hexs]; if (k) return k; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), c = mx - mn, l = (mx + mn) / 2, s = c < .001 ? 0 : c / (1 - Math.abs(2 * l - 1)), hue = c < .001 ? 0 : mx === r ? ((g - b) / c + 6) % 6 * 60 : mx === g ? ((b - r) / c + 2) * 60 : ((r - g) / c + 4) * 60;
  const D = [w, h, d].sort((p, q) => q - p), big = D[0] * D[1], tall = h > 1.4 && Math.max(w, d) > 1.4;
  if (shape === 'prism' || shape === 'pyr') return hue < 60 || hue > 330 || s < .14 ? 'tiles' : 'paint';
  if (hue > 8 && hue < 46 && c > .13 && l < .74 && r > b * 1.18) { if (hue < 23 && s > .2 && l > .45) return tall ? 'brick' : big > 2.2 ? 'tiles' : 'paint'; return big > 1.6 && D[1] > .7 ? 'planks' : 'wood'; }
  if (c < .1) { if (l < .5) return 'metal'; if (l < .82) return big > .5 ? D[2] > .5 ? 'stone' : 'concrete' : 'concrete'; return tall ? 'plaster' : big > 1.2 ? 'concrete' : 'paint'; }
  if (tall && D[2] < 14) return hue > 60 && hue < 330 ? 'siding' : 'plaster'; return D[0] > .9 && D[2] > .1 ? 'paint' : 'paint';
}
