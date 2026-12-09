// Landing page: Odin's ravens drawn as ASCII on a WebGL2 grid (ported from the v9 mockup).
// ?t=SECONDS freezes the flight at that moment; ?a=SECONDS freezes the intro.
(()=>{
// The links are rendered by the page (so they work without JavaScript); the canvas draws them
// and these anchors sit invisibly on top to take clicks, focus and screen readers.
const nav=document.getElementById('raven-nav');
const anchors=[...nav.querySelectorAll('a')];
const LINKS=anchors.map(a=>({label:(a.dataset.label||a.textContent).trim().toUpperCase(),href:a.href}));

const canvas=document.getElementById('raven-canvas');
const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,premultipliedAlpha:false});
if(!gl)return;
document.documentElement.classList.add('live');
const qs=new URLSearchParams(location.search),frozen=qs.has('t');
const reduced=frozen||matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- the only shader: draw one crisp glyph per cell, plus a soft glow ----------
const VERT=`#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`;
const NOISE=`
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+vec2(17.1,9.2);a*=.5;}return v;}`;
// Mist pass: one value per cell. Domain-warped noise drifts slowly sideways; it is thin
// across the page and thickens around the ravens (glow.a = how close a raven is).
const MIST=`#version 300 es
precision highp float;
uniform sampler2D glow;uniform vec2 grid;uniform float time,aspect;uniform vec3 trail[24];
out vec4 o;${NOISE}
void main(){
  vec2 c=gl_FragCoord.xy,uv=c/grid;
  float prox=texture(glow,vec2(uv.x,1.-uv.y)).a;
  vec2 p=vec2(c.x,c.y*aspect)*.026;
  float w=fbm(p*1.7+vec2(time*.05,-time*.03));
  float f=fbm(p+vec2(w*1.5,w*.7)-vec2(time*.07,time*.015));
  float d=smoothstep(.44,.86,f)*(.07+.8*prox);
  // cursor wake: the newest trail point pushes the mist aside; every recent point kindles runes
  float kindle=0.;
  for(int i=0;i<24;i++){vec3 t=trail[i];if(t.z>1.4)continue;
    vec2 dd=(c-t.xy)*vec2(1.,aspect);kindle=max(kindle,exp(-dot(dd,dd)/6.)*(1.-t.z/1.4));}
  if(trail[0].z<2.5){vec2 dd=(c-trail[0].xy)*vec2(1.,aspect);d*=1.-.9*exp(-dot(dd,dd)/90.)*(1.-trail[0].z/2.5);}
  // aurora: a wavering curtain near the top of the sky, sharp along its lower hem, with
  // vertical rays fading upward
  float yt=1.-c.y/grid.y,x=c.x/grid.x;
  float base=.17+.05*sin(x*4.+time*.12)+.035*sin(x*9.-time*.19)+(fbm(vec2(x*2.5,time*.04))-.5)*.12;
  float dy=yt-base,band=dy>0.?exp(-dy*dy/.0012):exp(-dy*dy/.03);
  float rays=(.35+.65*noise(vec2(c.x*.22,time*.5)))*(.5+.5*noise(vec2(c.x*.04-time*.08,2.)));
  float aur=1.7*band*rays*smoothstep(.18,.55,fbm(vec2(x*1.8-time*.02,7.)));
  o=vec4(clamp(d,0.,1.),fbm(p*.6+vec2(5.,time*.02)),clamp(aur,0.,1.),clamp(kindle,0.,1.));
}`;
const SHOW=`#version 300 es
precision highp float;precision highp int;
uniform sampler2D cells,glow,atlas,atlas2,labels,mist;uniform ivec2 cellPx,grid;uniform float time;
out vec4 o;${NOISE}
const vec3 BG=vec3(.039,.043,.058);
vec3 auroraCol(float yt){return mix(vec3(.30,.72,.52),vec3(.52,.38,.80),smoothstep(.16,.03,yt));}
vec3 mistCol(float h){return mix(vec3(.44,.38,.58),vec3(.33,.50,.44),smoothstep(.35,.65,h));}
void main(){
  ivec2 fc=ivec2(gl_FragCoord.xy),cell=fc/cellPx;
  if(cell.x>=grid.x||cell.y>=grid.y){o=vec4(BG,1);return;}
  ivec2 in_=fc-cell*cellPx,px=ivec2(in_.x,cellPx.y-1-in_.y);
  vec4 s=texelFetch(cells,ivec2(cell.x,grid.y-1-cell.y),0),lab=texelFetch(labels,cell,0),m=texelFetch(mist,cell,0);
  int code=int(lab.r*255.+.5),style=int(lab.g*255.+.5),big=int(lab.a*255.+.5);float halo=lab.b;
  int ch=32;vec3 col=vec3(0);bool large=false;
  int sc=int(s.r*255.+.5);
  vec3 mc=mistCol(m.g);
  if(code>0&&style!=4&&style!=6){                       // nav: drawn on top, double size
    ch=code;large=big>0;
    col=style==1?vec3(.87,.88,.90):style==2?vec3(.40,.40,.48):style==3?vec3(.70,.80,.76):style==7?vec3(.66,.56,.92):vec3(.60,.60,.68);
  }else if(sc>0){                             // ravens, softly veiled where the mist is thick
    ch=sc;col=mix(s.gba,mc*.55,clamp(m.r-.15,0.,1.)*.55)*(1.-.55*halo);
  }else if(code>0){                           // the name: solid letters, a dark tone behind everything
    ch=code;
    if(style==6){large=big>0;col=vec3(.40,.35,.52)*(1.-.45*clamp(m.r,0.,1.));}
    else col=vec3(.25,.24,.32)*(.75+.35*lab.a)*(1.-.45*clamp(m.r,0.,1.));
  }else{                                      // mist drawn in characters, plus a few stars
    // mist as scattered particles: thicker mist = more of them, and heavier characters
    vec2 cj=vec2(cell);float d=m.r,keep=smoothstep(.1,.6,d);
    ch=hash(cj*.91+7.3+floor(time*.7))>keep*.85?32:d<.22?46:d<.32?58:d<.45?126:(hash(cj*1.7)<.8?126:42);
    col=mc*(.2+.7*d)*(1.-.9*halo);
    vec2 c=vec2(cell.x,grid.y-1-cell.y);float tw=hash(c*1.37+3.1);
    // runes drift upward through the mist: each column slides at its own pace; a rune only
    // shows where the mist is thick (near the ravens), so they fade in and out as they rise
    float sp=.5+.9*hash(vec2(c.x,3.1)),hk=floor(time*sp);
    vec2 key=vec2(c.x,c.y+hk);float hr=hash(key*1.13+.7);
    float vis=smoothstep(.14,.34,m.r);
    if(hr>.972&&vis>0.){
      ch=127+int(hash(key+11.3)*24.);
      float fl=.75+.25*sin(time*3.+hr*80.);
      col=mix(vec3(.80,.68,1.),vec3(.66,.98,.84),smoothstep(.35,.65,m.g))*vis*fl*(1.-.9*halo);
    }
    // aurora rays in the gaps the mist leaves
    float au=m.b;
    if(ch==32&&au>.12&&hash(cj*2.3+floor(time*.6))<.55*smoothstep(.12,.8,au)){
      ch=au<.28?46:au<.42?39:au<.58?58:124;
      col=auroraCol(1.-(float(cell.y)+.5)/float(grid.y))*(.16+.42*au)*(1.-.8*halo);
    }
    // runes kindled by the cursor
    if(m.a>.12&&hash(cj*1.9+floor(time*5.))>.45){
      ch=127+int(hash(cj+floor(time*2.5))*24.);
      col=mix(vec3(.80,.68,1.),vec3(.66,.98,.84),hash(cj+3.))*min(1.,m.a*1.3)*(1.-.9*halo);
    }
    if(ch==32&&tw>.9965){ch=tw>.9985?42:43;col=vec3(.42,.40,.52)*(.45+.55*sin(time*1.7+tw*90.))*(1.-.9*halo);}
  }
  vec2 uv=vec2(gl_FragCoord.x/float(grid.x*cellPx.x),1.-gl_FragCoord.y/float(grid.y*cellPx.y));
  vec3 g=texture(glow,uv).rgb;
  vec4 mv=texture(mist,gl_FragCoord.xy/vec2(grid*cellPx));     // smooth veil between the characters
  float a=0.;
  if(ch!=32){
    if(large){int sub=big-1;a=texelFetch(atlas2,ivec2((ch-32)*2*cellPx.x+(sub%2)*cellPx.x+px.x,(sub/2)*cellPx.y+px.y),0).a;}
    else a=texelFetch(atlas,ivec2((ch-32)*cellPx.x+px.x,px.y),0).a;
  }
  o=vec4(BG+g*(1.-.7*halo)+mistCol(mv.g)*mv.r*.16*(1.-.8*halo)+auroraCol(uv.y)*mv.b*.11+col*a,1.);
}`;
function program(fs){
  const p=gl.createProgram();
  for(const [type,src] of [[gl.VERTEX_SHADER,VERT],[gl.FRAGMENT_SHADER,fs]]){
    const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p,s);
  }
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);
  for(let i=0;i<n;i++){const name=gl.getActiveUniform(p,i).name;u[name]=gl.getUniformLocation(p,name);}
  return {p,u};
}
const show=program(SHOW),mistPass=program(MIST),mistTrail=gl.getUniformLocation(mistPass.p,'trail');
const tex=f=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,f||gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t;};
const cellTex=tex(),glowTex=tex(gl.LINEAR),atlasTex=tex(),atlas2Tex=tex(),labelTex=tex(),mistTex=tex(gl.LINEAR),mistFbo=gl.createFramebuffer();
gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);

// ---------- Elder Futhark runes ----------
// Each rune is straight strokes in a unit box (x right, y down). They're drawn into the glyph
// atlas after the 95 ASCII characters, as codes 127..150, so every device shows them.
const RUNES={
  f:[[.3,0,.3,1],[.3,.3,.75,.08],[.3,.58,.75,.36]],                 // ᚠ fehu
  u:[[.25,1,.25,0],[.25,0,.75,.38],[.75,.38,.75,1]],                // ᚢ uruz
  th:[[.3,0,.3,1],[.3,.25,.72,.5],[.72,.5,.3,.75]],                 // ᚦ thurisaz
  a:[[.3,0,.3,1],[.3,.05,.72,.3],[.3,.33,.72,.58]],                 // ᚨ ansuz
  r:[[.3,0,.3,1],[.3,0,.72,.25],[.72,.25,.3,.5],[.3,.5,.72,1]],     // ᚱ raido
  k:[[.7,.2,.3,.5],[.3,.5,.7,.8]],                                  // ᚲ kaunan
  g:[[.2,.05,.8,.95],[.8,.05,.2,.95]],                              // ᚷ gebo
  w:[[.3,0,.3,1],[.3,0,.72,.25],[.72,.25,.3,.5]],                   // ᚹ wunjo
  h:[[.25,0,.25,1],[.75,0,.75,1],[.25,.3,.75,.62]],                 // ᚺ hagalaz
  n:[[.5,0,.5,1],[.25,.35,.75,.62]],                                // ᚾ naudiz
  i:[[.5,0,.5,1]],                                                  // ᛁ isaz
  j:[[.45,.1,.18,.35],[.18,.35,.45,.6],[.55,.4,.82,.65],[.82,.65,.55,.9]], // ᛃ jera
  ei:[[.5,0,.5,1],[.5,0,.78,.2],[.5,1,.22,.8]],                     // ᛇ eihwaz
  p:[[.3,0,.3,1],[.3,.05,.62,.3],[.62,.3,.8,.1],[.3,.95,.62,.7],[.62,.7,.8,.9]], // ᛈ perth
  z:[[.5,0,.5,1],[.5,.42,.2,.08],[.5,.42,.8,.08]],                  // ᛉ algiz
  s:[[.68,0,.3,.38],[.3,.38,.7,.62],[.7,.62,.32,1]],                // ᛊ sowilo
  t:[[.5,0,.5,1],[.5,0,.2,.3],[.5,0,.8,.3]],                        // ᛏ tiwaz
  b:[[.3,0,.3,1],[.3,0,.7,.25],[.7,.25,.3,.5],[.3,.5,.7,.75],[.7,.75,.3,1]], // ᛒ berkanan
  e:[[.22,0,.22,1],[.78,0,.78,1],[.22,0,.5,.3],[.5,.3,.78,0]],      // ᛖ ehwaz
  m:[[.22,0,.22,1],[.78,0,.78,1],[.22,0,.78,.45],[.78,0,.22,.45]],  // ᛗ mannaz
  l:[[.35,0,.35,1],[.35,0,.72,.3]],                                 // ᛚ laguz
  ng:[[.5,.2,.8,.5],[.8,.5,.5,.8],[.5,.8,.2,.5],[.2,.5,.5,.2]],     // ᛜ ingwaz
  d:[[.2,0,.2,1],[.8,0,.8,1],[.2,0,.8,1],[.8,0,.2,1]],              // ᛞ dagaz
  o:[[.5,0,.8,.35],[.8,.35,.2,1],[.5,0,.2,.35],[.2,.35,.8,1]],      // ᛟ othala
};
const RUNE_KEYS=Object.keys(RUNES),RUNE0=127,ATL=95+RUNE_KEYS.length;
const rune=k=>RUNE0+RUNE_KEYS.indexOf(k);
function drawRunes(g,w,h){
  g.strokeStyle='#fff';g.lineCap='round';g.lineJoin='round';g.lineWidth=Math.max(1.2,w*.17);
  RUNE_KEYS.forEach((k,i)=>{const x0=(95+i)*w+w*.12,y0=h*.16,bw=w*.76,bh=h*.68;
    g.beginPath();for(const [a,b,c,d] of RUNES[k]){g.moveTo(x0+a*bw,y0+b*bh);g.lineTo(x0+c*bw,y0+d*bh);}g.stroke();});
}
// the name in Elder Futhark: S-A-M-U-E-L  S-W-E-D-B-E-R-G
const NAME_RUNES=[['s','a','m','u','e','l'],['s','w','e','d','b','e','r','g']];

// ---------- layout ----------
let W,H,cssW,cssH,dpr,cw,ch,cols,rows,labels,narrow,entries=[],active=null;
let Z,CH,CR,CG,CB,ID,CH2,CR2,CG2,CB2,GA,GB2,PX,PY,cellData,glowData;
function put(c,r,code,style,a){if(c<0||r<0||c>=cols||r>=rows)return;const k=((rows-1-r)*cols+c)*4;labels[k]=code;labels[k+1]=style;labels[k+3]=a||0;}
// nav text is double size: each character covers a 2x2 block of cells, still on the one grid
// With decode on, each nav character first appears as a flickering rune and resolves into its
// letter a moment later, one by one, as the ravens finish forming. Leaving reverses it.
let NAVI=0;
const runeAt=k=>RUNE0+Math.floor(hash(k*7+1,Math.floor(age*12))*24);
function textBig(c,r,str,style,decode){for(let i=0;i<str.length;i++){let code=str.charCodeAt(i),st=style;if(code===32)continue;
  if(decode){const k=NAVI++,hA=hash(k,3),hR=hash(k,7);
    if(leaveAt!==null){if(age-leaveAt>hR*.45){code=runeAt(k);st=7;}}
    else if(age<.5+hA*.9)continue;
    else if(age<1.8+k*.025+hR*.6){code=runeAt(k);st=7;}}
  for(let sy=0;sy<2;sy++)for(let sx=0;sx<2;sx++)put(c+2*i+sx,r+sy,code,st,1+sx+2*sy);}}
// The name: real letters rasterised from a heavy font onto the grid. Each cell gets a character
// by how much of it the letter covers: dense characters inside, lighter ones at the soft edges.
let NAME=[],NAME_POS=[0,0,0];
function buildName(){
  NAME=[];
  const lines=['SAMUEL','SWEDBERG'];
  const font=px=>`800 ${px}px "Segoe UI","Helvetica Neue",Arial,sans-serif`;
  const cv=document.createElement('canvas'),g=cv.getContext('2d',{willReadFrequently:true});
  g.font=font(100);
  const widest=Math.max(...lines.map(l=>g.measureText(l).width));
  const m=narrow?2:Math.max(4,Math.round(cols*.04));
  const px=Math.min(100*((narrow?cols-2*m:cols*.42)*cssW)/widest,rows*cssH*(narrow?.11:.14));
  g.font=font(px);const asc=g.measureText('S').actualBoundingBoxAscent||px*.72,lh=asc*1.32;
  const S=2,wCss=Math.ceil(widest*px/100)+4,hCss=Math.ceil(lh*(lines.length-1)+asc)+4;
  cv.width=Math.ceil(wCss*S);cv.height=Math.ceil(hCss*S);
  g.scale(S,S);g.font=font(px);g.fillStyle='#fff';g.textBaseline='alphabetic';
  lines.forEach((l,i)=>g.fillText(l,0,2+asc+i*lh));
  const img=g.getImageData(0,0,cv.width,cv.height).data;
  const nc=Math.ceil(wCss/cssW),nr=Math.ceil(hCss/cssH),r0=narrow?2:Math.max(2,Math.round(rows*.06));
  for(let cy=0;cy<nr;cy++)for(let cx=0;cx<nc;cx++){
    const x0=Math.floor(cx*cssW*S),x1=Math.min(cv.width,Math.floor((cx+1)*cssW*S)),y0=Math.floor(cy*cssH*S),y1=Math.min(cv.height,Math.floor((cy+1)*cssH*S));
    let s=0,n=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){s+=img[(y*cv.width+x)*4+3];n++;}
    const cov=n?s/(n*255):0;if(cov<.14)continue;
    const k=Math.max(0,Math.min(NR-1,Math.floor((.55+.45*cov)*(NR-1)+(hash(cx*7+1,cy*13+5)-.5)*3)));
    NAME.push([m+cx,r0+cy,RC[k],Math.round(cov*255)]);
  }
  // where the runic line goes: under the letters, left-aligned with them
  let last=r0;for(const n of NAME)last=Math.max(last,n[1]);NAME_POS=[m,last+2,nc];
}
function layout(){
  labels=new Uint8Array(cols*rows*4);entries=[];NAVI=0;
  const m=narrow?2:Math.max(4,Math.round(cols*.04));
  for(const [c,r,code,cov] of NAME)put(c,r,code,4,cov);
  // the name again in runes, double size, separated by a runic word mark (:)
  {let c=NAME_POS[0];const r=NAME_POS[1];
   NAME_RUNES.forEach((word,wi)=>{if(wi){textBig(c,r,':',6);c+=3;}
     for(const k of word){const code=rune(k);for(let sy=0;sy<2;sy++)for(let sx=0;sx<2;sx++)put(c+sx,r+sy,code,6,1+sx+2*sy);c+=3;}
     c+=1;});}
  const navW=2*19,navCol=narrow?m:cols-m-navW, navRow=narrow?Math.round(rows*.66):Math.round(rows*.5)-6;
  textBig(navCol,navRow-4,'// INDEX',2,true);
  LINKS.forEach((l,i)=>{
    const r=navRow+i*3,on=active===i;
    textBig(navCol,r,'0'+(i+1),on?3:2,true);
    if(on)textBig(navCol+6,r,'>',3,true);
    textBig(navCol+10,r,l.label,on?3:i===1?3:i===3?5:1,true);
    entries.push({col:navCol,row:r,len:10+2*l.label.length});
  });
  const halo=new Float32Array(cols*rows);
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const k=((rows-1-r)*cols+c)*4;
    if(!labels[k]||labels[k+1]===4||labels[k+1]===6)continue;      // the name sits behind; only the nav clears space
    for(let dy=-1;dy<=1;dy++)for(let dx=-2;dx<=2;dx++){
      const x=c+dx,y=r+dy;if(x<0||y<0||x>=cols||y>=rows)continue;
      const v=1-(Math.abs(dx)/3+Math.abs(dy)/2)*.5,i=y*cols+x;if(v>halo[i])halo[i]=v;
    }
  }
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)labels[((rows-1-r)*cols+c)*4+2]=Math.round(halo[r*cols+c]*255);
  gl.bindTexture(gl.TEXTURE_2D,labelTex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,cols,rows,0,gl.RGBA,gl.UNSIGNED_BYTE,labels);
  entries.forEach((e,i)=>Object.assign(anchors[i].style,{left:e.col*cssW+'px',top:e.row*cssH+'px',width:e.len*cssW+'px',height:2*cssH+'px'}));
}
function resize(){
  W=innerWidth;H=innerHeight;narrow=W<760;dpr=Math.min(devicePixelRatio||1,3);
  cssW=+qs.get("cell")||(narrow?4.4:6);cssH=cssW*(narrow?2:1.8);
  cw=Math.max(4,Math.round(cssW*dpr));ch=Math.max(6,Math.round(cssH*dpr));
  cssW=cw/dpr;cssH=ch/dpr;
  cols=Math.ceil(W/cssW);rows=Math.ceil(H/cssH);
  canvas.width=cols*cw;canvas.height=rows*ch;
  canvas.style.width=cols*cssW+'px';canvas.style.height=rows*cssH+'px';
  const a=document.createElement('canvas');a.width=ATL*cw;a.height=ch;
  const x=a.getContext('2d');x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';
  x.font=`600 ${Math.round(ch*.76)}px "Cascadia Mono","JetBrains Mono",Consolas,"SF Mono",Menlo,"DejaVu Sans Mono",monospace`;
  for(let i=0;i<95;i++)x.fillText(String.fromCharCode(32+i),(i+.5)*cw,ch*.54);
  drawRunes(x,cw,ch);
  sortRamp(x);
  gl.bindTexture(gl.TEXTURE_2D,atlasTex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,a);
  // second atlas at twice the cell size, for the nav
  const a2=document.createElement('canvas');a2.width=ATL*2*cw;a2.height=2*ch;
  const x2=a2.getContext('2d');x2.fillStyle='#fff';x2.textAlign='center';x2.textBaseline='middle';
  x2.font=`600 ${Math.round(2*ch*.72)}px "Cascadia Mono","JetBrains Mono",Consolas,"SF Mono",Menlo,"DejaVu Sans Mono",monospace`;
  for(let i=0;i<95;i++)x2.fillText(String.fromCharCode(32+i),(i+.5)*2*cw,2*ch*.54);
  drawRunes(x2,2*cw,2*ch);
  gl.bindTexture(gl.TEXTURE_2D,atlas2Tex);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,a2);
  gl.bindTexture(gl.TEXTURE_2D,mistTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,cols,rows,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,mistFbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,mistTex,0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  buildName();
  const n=cols*rows;
  PX=new Float32Array(n);PY=new Float32Array(n);
  Z=new Float32Array(n);CH=new Uint8Array(n);ID=new Uint8Array(n);CH2=new Uint8Array(n);CR2=new Float32Array(n);CG2=new Float32Array(n);CB2=new Float32Array(n);CR=new Float32Array(n);CG=new Float32Array(n);CB=new Float32Array(n);
  GA=new Float32Array(n*3);GB2=new Float32Array(n*3);cellData=new Uint8Array(n*4);glowData=new Uint8Array(n*4);
  gl.bindTexture(gl.TEXTURE_2D,cellTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,cols,rows,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.bindTexture(gl.TEXTURE_2D,glowTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,cols,rows,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  layout();
}

// ---------- camera + raster ----------
const RO=[0,3.4,5.8],TANF=Math.tan(21*Math.PI/180);
const nrm=a=>{const l=Math.hypot(...a);return a.map(v=>v/l);};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const FW=nrm(RO.map(v=>-v)),RT=nrm(cross(FW,[0,1,0])),UP=cross(RT,FW);
const L=nrm([-.45,.75,.55]);
let kx,ky;
const P=[0,0,0];
function proj(x,y,z){const dx=x-RO[0],dy=y-RO[1],dz=z-RO[2];const d=dx*FW[0]+dy*FW[1]+dz*FW[2],iz=1/d;
  P[0]=cols*.5+(dx*RT[0]+dy*RT[1]+dz*RT[2])*iz*kx;P[1]=rows*.5-(dx*UP[0]+dy*UP[1]+dz*UP[2])*iz*ky;P[2]=d;}
let PID=-1; // id written with each cell; sparks and the flare use 0 so the outline pass leaves them alone
function plot(x,y,z,code,r,g,b){
  if(x<0||y<0||x>=cols||y>=rows)return;
  const i=(y|0)*cols+(x|0);
  if(z<Z[i]){Z[i]=z;ID[i]=PID<0?B.id:PID;CH[i]=code;CR[i]=r;CG[i]=g;CB[i]=b;}
}
// long brightness ramp, sparse to dense; slashes and bars are kept for strands
// ramp candidates; resize() sorts them by how much ink each glyph really has in this font
const RAMP=".,:;'-~^\"il!1rtjfcvzxnuoeasyk*+=hdbpqwmZXO0QG8&%$B#@W";
let RC=[...RAMP].map(c=>c.charCodeAt(0)),NR=RC.length;
function sortRamp(atlasCtx){
  const img=atlasCtx.getImageData(0,0,ATL*cw,ch).data;
  const ink=c=>{let s=0;const x0=(c-32)*cw;for(let y=0;y<ch;y++)for(let x=0;x<cw;x++)s+=img[(y*ATL*cw+x0+x)*4+3];return s;};
  RC=[...RAMP].map(c=>c.charCodeAt(0)).map(c=>[c,ink(c)]).sort((a,b)=>a[1]-b[1]).map(a=>a[0]);NR=RC.length;
}
const hash=(a,b)=>{let h=Math.imul(a|0,374761393)^Math.imul(b|0,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;};

// ---------- the raven, as math: surfaces (u,v) and strands (curves) ----------
// local space: x = right wing, y = up, z = forward (beak)
let B; // current bird: pos, axes, scale, wing trig, colors
const WP=[0,0,0],WN=[0,0,0],LP=[0,0,0],LN=[0,0,0];
function toWorld(l,out){const s=B.s;
  out[0]=B.p[0]+s*(l[0]*B.R[0]+l[1]*B.U[0]+l[2]*B.F[0]);
  out[1]=B.p[1]+s*(l[0]*B.R[1]+l[1]*B.U[1]+l[2]*B.F[1]);
  out[2]=B.p[2]+s*(l[0]*B.R[2]+l[1]*B.U[2]+l[2]*B.F[2]);}
function dirWorld(l,out){
  out[0]=l[0]*B.R[0]+l[1]*B.U[0]+l[2]*B.F[0];
  out[1]=l[0]*B.R[1]+l[1]*B.U[1]+l[2]*B.F[1];
  out[2]=l[0]*B.R[2]+l[1]*B.U[2]+l[2]*B.F[2];}
// light a point; returns -1 when a closed surface faces away
let s2=0,SPEC=0,RIM=0;
function shade(p,n,twoSided){
  let vx=p[0]-RO[0],vy=p[1]-RO[1],vz=p[2]-RO[2];const vl=Math.sqrt(vx*vx+vy*vy+vz*vz);vx/=vl;vy/=vl;vz/=vl;
  let nx=n[0],ny=n[1],nz=n[2],nv=nx*vx+ny*vy+nz*vz;
  if(nv>0){if(!twoSided)return -1;nx=-nx;ny=-ny;nz=-nz;nv=-nv;}
  // key light wrapped softly round the form, a dim cool bounce from below,
  // a rim on the silhouette and a tight sheen (a raven's glossy feathers)
  const ndl=nx*L[0]+ny*L[1]+nz*L[2],key=Math.max(0,(ndl+.15)/1.15),bounce=Math.max(0,-ny)*.12;
  const rx=2*ndl*nx-L[0],ry=2*ndl*ny-L[1],rz=2*ndl*nz-L[2];
  const spec=(s2=Math.max(0,-(rx*vx+ry*vy+rz*vz)),s2*=s2,s2*=s2,s2*=s2,s2*s2*s2),rim=Math.pow(1+nv,3);
  SPEC=spec;RIM=rim;
  return Math.min(1,.02+.78*key*key+bounce+.3*rim+.55*spec);
}
// sample a parametric surface; every sample carries its own textured ramp character
// While a raven is forming (B.build < 1) each sample arrives at its own moment. Until then it
// is hidden, except for a few that travel as visible sparks, spiralling in from a wide cloud.
function surface(nu,nv,fn,seed,twoSided,tone){
  const bld=B.build;
  for(let i=0;i<=nu;i++)for(let j=0;j<=nv;j++){
    fn(i/nu,j/nv);toWorld(LP,WP);dirWorld(LN,WN);
    if(bld<1){
      const h=hash(seed*31+i,j*7+3),p=Math.min(1,Math.max(0,(bld-h*.55)/.45));
      if(p<1){
        if(hash(seed+i*3,j+17)>.04)continue;
        const q=(1-p)*(1-p)*(1-p),R=1.5*B.s*q,a=h*6.283+q*2.4,el=(hash(i,j+seed)-.5)*1.6;
        proj(WP[0]+Math.cos(a)*R,WP[1]+el*R*.6,WP[2]+Math.sin(a)*R);
        const tw=hash(i*13+seed,j)*(.6+.4*Math.sin(time*9+h*40)),br=(.4+.6*tw)*B.dim*Math.min(1,bld*6);
        PID=0;plot(P[0],P[1],P[2],tw>.75?42:tw>.4?43:46,.88*br,.84*br,br);PID=-1;
        continue;
      }
    }
    const lum=shade(WP,WN,twoSided);if(lum<0)continue;
    proj(WP[0],WP[1],WP[2]);
    const k=Math.max(0,Math.min(NR-1,Math.floor(lum*tone*(NR-1)+(hash(seed+(i>>1),j>>1)-.5)*2.2)));
    const t=lum*tone,d=B.dim,ir=Math.min(1,SPEC*1.5+RIM*.35)*B.ir;
    let r=B.c0[0]+(B.c1[0]-B.c0[0])*t,g=B.c0[1]+(B.c1[1]-B.c0[1])*t,b=B.c0[2]+(B.c1[2]-B.c0[2])*t;
    r+=(B.gr[0]*t-r)*ir;g+=(B.gr[1]*t-g)*ir;b+=(B.gr[2]*t-b)*ir;            // iridescent green sheen
    plot(P[0],P[1],P[2],RC[k],r*d,g*d,b*d);
  }
}
// a strand is a curve drawn with / \ | _ - following its direction on screen
const SA=[0,0,0],SB=[0,0,0];
function strand(pts,n,bright){ // pts: local [x,y,z,...]; n: local normal for lighting
  const grow=B.build>=1?1:Math.max(0,Math.min(1,(B.build-.5)/.5));if(grow<=0)return;
  const lim=grow*(pts.length/3-1);
  LN[0]=n[0];LN[1]=n[1];LN[2]=n[2];dirWorld(LN,WN);
  for(let k=0;k+5<pts.length;k+=3){
    const seg=k/3;if(seg>=lim)break;const part=Math.min(1,lim-seg);
    LP[0]=pts[k];LP[1]=pts[k+1];LP[2]=pts[k+2];toWorld(LP,WP);
    const lum=Math.max(0,shade(WP,WN,true));
    proj(WP[0],WP[1],WP[2]);const ax=P[0],ay=P[1],az=P[2];
    LP[0]=pts[k+3];LP[1]=pts[k+4];LP[2]=pts[k+5];toWorld(LP,WP);
    proj(WP[0],WP[1],WP[2]);const bx=P[0],by=P[1],bz=P[2];
    const dc=bx-ax,dr=by-ay,steps=Math.ceil(Math.max(Math.abs(dc),Math.abs(dr))*2)+1;
    const ang=(Math.atan2(-dr*cssH,dc*cssW)*180/Math.PI+180)%180;
    const t=Math.min(1,.35+.65*lum)*bright,d=B.dim,bias=.05*B.s;
    const ir=Math.min(1,SPEC*1.2+RIM*.3)*B.ir*.8;
    let r=B.s0[0]+(B.s1[0]-B.s0[0])*t,g=B.s0[1]+(B.s1[1]-B.s0[1])*t,b=B.s0[2]+(B.s1[2]-B.s0[2])*t;
    r=(r+(B.gr[0]*t-r)*ir)*d;g=(g+(B.gr[1]*t-g)*ir)*d;b=(b+(B.gr[2]*t-b)*ir)*d;
    for(let s=0;s<steps*part;s++){
      const f=s/steps,x=ax+dc*f,y=ay+dr*f;
      const c=(ang<22.5||ang>=157.5)?(y-Math.floor(y)>.62?95:45):ang<67.5?47:ang<112.5?124:92;
      plot(x,y,az+(bz-az)*f-bias,c,r,g,b);
    }
  }
}
// wing transform: hand rotates at the wrist (fold), whole wing at the shoulder (flap)
function wingPt(side,hand,x,z,out,o){
  let px=x,py=0;
  if(hand){const nx=B.cfo*px-B.sfo*py,ny=B.sfo*px+B.cfo*py;px=nx+.86;py=ny;}
  const nx=B.cfl*px-B.sfl*py,ny=B.sfl*px+B.cfl*py;
  out[o]=side*(nx+.1);out[o+1]=ny+.07;out[o+2]=z+.1;
}
const ARM=[0,.18,.86,.16,.86,-.44,0,-.6],HAND=[0,.16,.52,.06,.48,-.3,0,-.44];
const qx=(Q,u,v)=>{const a=Q[0]+(Q[2]-Q[0])*u,b=Q[6]+(Q[4]-Q[6])*u;return a+(b-a)*v;};
const qz=(Q,u,v)=>{const a=Q[1]+(Q[3]-Q[1])*u,b=Q[7]+(Q[5]-Q[7])*u;return a+(b-a)*v;};
const buf=new Float32Array(3*40);
function curve(n,fn){const a=[];for(let i=0;i<=n;i++){fn(i/n);a.push(LP[0],LP[1],LP[2]);}return a;}
function wingNormal(side,hand){const a=B.flap+(hand?B.fold:0);return[-side*Math.sin(a),Math.cos(a),0];}

let D=1;const N=len=>Math.max(4,Math.ceil(len*D*1.6));
function ellipsoid(cx,cy,cz,rx,ry,rz,seed,tone){
  surface(N(Math.PI*Math.max(rx,rz)),N(2*Math.PI*Math.max(rx,ry)),(u,v)=>{const a=u*Math.PI,b=v*2*Math.PI,sa=Math.sin(a);
    const ex=sa*Math.cos(b),ey=sa*Math.sin(b),ez=Math.cos(a);
    LP[0]=cx+rx*ex;LP[1]=cy+ry*ey;LP[2]=cz+rz*ez;
    const nx=ex/rx,ny=ey/ry,nz=ez/rz,l=Math.sqrt(nx*nx+ny*ny+nz*nz)||1;LN[0]=nx/l;LN[1]=ny/l;LN[2]=nz/l;},seed,false,tone);
}
// a row of small arcs: the scalloped tips of overlapping feathers
// a wing is curved front to back, and each feather is a slight ridge: tilt the normal for both
function camber(n,u,v,ribs){const f=(.45-v)*.8,r=Math.sin(u*ribs*Math.PI*2)*.22*Math.min(1,v*2);
  const tx=n[0]+r,ty=n[1],tz=n[2]+f,l=Math.sqrt(tx*tx+ty*ty+tz*tz);LN[0]=tx/l;LN[1]=ty/l;LN[2]=tz/l;}
function scallops(side,hand,Q,v0,n,depth,nrm,b){
  for(let k=0;k<n;k++){const u0=k/n,u1=(k+1)/n;
    strand(curve(5,t=>{const u=u0+(u1-u0)*t,v=v0+depth*Math.sin(Math.PI*t);wingPt(side,hand,qx(Q,u,v),qz(Q,u,v),LP,0);}),nrm,b);}
}
function flare(){
  // a four-pointed star where the raven will form: it swells, then fades as the raven arrives
  const env=Math.sin(Math.min(1,B.build/.6)*Math.PI);if(B.build>=.6||env<.03)return;
  proj(B.p[0],B.p[1],B.p[2]);
  const cx=P[0],cy=P[1],z=P[2]-5*B.s,Lx=Math.round(22*env*B.s),Ly=Math.round(8*env*B.s),br=env*B.dim;
  const dot=(x,y,c,f)=>{PID=0;plot(x,y,z,c,.95*f,.9*f,f);PID=-1;};
  dot(cx,cy,42,br);
  for(let d=1;d<=Lx;d++){const f=br*(1-d/(Lx+1));dot(cx+d,cy,45,f);dot(cx-d,cy,45,f);}
  for(let d=1;d<=Ly;d++){const f=br*(1-d/(Ly+1));dot(cx,cy+d,124,f);dot(cx,cy-d,124,f);}
  for(let d=1;d<=Ly*.5;d++){const f=br*.6*(1-d/(Ly*.5+1));dot(cx+2*d,cy-d,47,f);dot(cx-2*d,cy+d,47,f);dot(cx+2*d,cy+d,92,f);dot(cx-2*d,cy-d,92,f);}
}
function drawBird(){
  if(B.build<=0)return;
  flare();
  // sample density follows on-screen size, so near birds never show gaps
  proj(B.p[0],B.p[1],B.p[2]);D=B.s*kx/P[2];
  // body, neck and head as blended ellipsoids
  ellipsoid(0,0,-.02,.19,.18,.55,11,.85);
  ellipsoid(0,.05,.36,.14,.14,.22,17,.85);
  ellipsoid(0,.1,.58,.13,.135,.165,23,.9);
  // heavy beak: a tapering, slightly hooked cone
  surface(N(.36),N(.55),(u,v)=>{const b=v*2*Math.PI,r=.08+(.01-.08)*u;
    LN[0]=Math.cos(b);LN[1]=Math.sin(b);LN[2]=.3;
    LP[0]=r*LN[0];LP[1]=.09-.05*u-.04*u*u+r*LN[1]*.85;LP[2]=.68+.33*u;},37,false,1);
  strand(curve(8,u=>{LP[0]=0;LP[1]=.18-.07*u-.07*u*u;LP[2]=.64+.37*u;}),[0,1,.3],1.1);            // culmen
  for(const side of [1,-1])strand(curve(6,u=>{LP[0]=side*.06*(1-u);LP[1]=.06-.04*u;LP[2]=.7+.28*u;}),[side,0,.2],.8); // gape line
  // shaggy throat hackles
  for(let k=0;k<7;k++){const a=(k-3)*.07;
    strand(curve(5,u=>{LP[0]=a+.02*Math.sin(u*6+k);LP[1]=-.02-.1*u;LP[2]=.6-.12*u-.015*(k%3);}),[0,-1,.3],.7);}
  // feather tracts and scalloped scapulars along the back
  for(let k=-2;k<=2;k++){const b=Math.PI/2+k*.3;
    strand(curve(12,u=>{const a=.4+u*2.3,sa=Math.sin(a);LP[0]=.2*sa*Math.cos(b);LP[1]=.185*sa*Math.sin(b);LP[2]=-.02+.56*Math.cos(a);}),[Math.cos(b),Math.sin(b),0],.7);}
  for(let row=0;row<4;row++){const z=.25-row*.17;
    for(let k=-2;k<2;k++){const b0=Math.PI/2+k*.3,b1=b0+.3;
      strand(curve(5,t=>{const b=b0+(b1-b0)*t,zz=z-.05*Math.sin(Math.PI*t),a=Math.acos(Math.max(-1,Math.min(1,(zz+.02)/.56))),sa=Math.sin(a);
        LP[0]=.2*sa*Math.cos(b);LP[1]=.188*sa*Math.sin(b);LP[2]=zz;}),[0,1,0],.6);}}
  // tail: a wedge filled with texture, then fanned feathers
  const tailEdge=(a,out)=>{const s=Math.abs(a);out[0]=Math.sign(a)*.2*s;out[1]=-.6+.22*s;};
  const te=[0,0];
  surface(N(.45),N(.65),(a,r)=>{tailEdge(a*2-1,te);LP[0]=te[0]*r;LP[1]=-.01;LP[2]=-.4+(te[1]-.1)*r;LN[0]=0;LN[1]=1;LN[2]=0;},51,true,.8);
  for(let k=0;k<11;k++){tailEdge(k/5-1,te);
    strand(curve(6,r=>{r=.25+r*.8;LP[0]=te[0]*r;LP[1]=-.01;LP[2]=-.4+(te[1]-.1)*r;}),[0,1,0],.8);}
  // wings
  for(const side of [1,-1]){
    const nA=wingNormal(side,0),nH=wingNormal(side,1);
    surface(N(.9),N(.8),(u,v)=>{wingPt(side,0,qx(ARM,u,v),qz(ARM,u,v),LP,0);camber(nA,u,v,7);},side*61,true,.8);
    surface(N(.56),N(.55),(u,v)=>{wingPt(side,1,qx(HAND,u,v),qz(HAND,u,v),LP,0);camber(nH,u,v,3);},side*67,true,.8);
    // coverts: rows of scalloped feather tips
    scallops(side,0,ARM,.14,7,.07,nA,.75);
    scallops(side,0,ARM,.34,8,.08,nA,.7);
    scallops(side,1,HAND,.22,4,.08,nH,.7);
    // secondaries: long feathers running back across the arm, from the coverts to the trailing edge
    for(let k=0;k<7;k++){const u=(k+.5)/7;
      strand(curve(6,v=>{v=.42+v*.66;const w=Math.min(1,u+.02*Math.sin(Math.PI*v));wingPt(side,0,qx(ARM,w,v),qz(ARM,w,v),LP,0);}),nA,.85);}
    // primaries: inner hand feathers and six spread "fingers"
    for(let k=0;k<3;k++){const u=(k+.5)/3;
      strand(curve(5,v=>{v=.3+v*.75;wingPt(side,1,qx(HAND,u,v),qz(HAND,u,v),LP,0);}),nH,.85);}
    for(let f=0;f<6;f++){
      const ax=.34,az=.05-.075*f,bx=1.2-.08*f,bz=-.16*f;
      strand(curve(8,t=>wingPt(side,1,ax+(bx-ax)*t,az+(bz-az)*t-.045*Math.sin(Math.PI*t),LP,0)),nH,1);}
    // leading edge, shoulder to wingtip
    strand(curve(8,u=>wingPt(side,0,qx(ARM,u,0),qz(ARM,u,0),LP,0)),nA,1.1);
    strand(curve(6,u=>u<.7?wingPt(side,1,qx(HAND,u/.7,0),qz(HAND,u/.7,0),LP,0):wingPt(side,1,.52+.68*(u-.7)/.3,.06-.06*(u-.7)/.3,LP,0)),nH,1.1);
  }
  // eye glint
  if(B.build>.92)for(const side of [1,-1]){LP[0]=side*.118;LP[1]=.14;LP[2]=.63;toWorld(LP,WP);
    LN[0]=side;LN[1]=.3;LN[2]=.4;dirWorld(LN,WN);
    if(shade(WP,WN,false)>=0){proj(WP[0],WP[1],WP[2]);plot(P[0],P[1],P[2]-.08*B.s,111,.82*B.dim,.93*B.dim,.9*B.dim);}}
}

// ---------- flight ----------
let center=null;
function flight(t,dt){
  const aspect=cols*cssW/(rows*cssH),halfH=7*TANF,halfW=halfH*aspect;
  const S=narrow?halfW/1.9:Math.min(1.15,halfW/4.1);
  let goal=narrow?[0,halfH*.12,0]:[-halfW*.12,-.45,0];
  if(active!==null){
    const e=entries[active];
    const lx=((e.col*cssW)/W*2-1)*halfW,ly=(1-(e.row+.5)*cssH/H*2)*halfH;
    goal=narrow?[goal[0],goal[1]*.5+ly*.5,0]:[goal[0]*.4+(lx-2.2)*.6,goal[1]*.4+ly*.6,0];
  }
  if(!center||dt===0)center=goal.slice();
  else center=center.map((v,i)=>v+(goal[i]-v)*(1-Math.exp(-dt*2.5)));
  const birds=[];
  for(let i=0;i<2;i++){
    const R=(narrow?(i?.6:.35):(i?1.75:1.2))*S,u=t*.28+(i?2.5:0);
    const at=k=>[center[0]+Math.cos(k)*R,center[1]+Math.sin(2*k)*.2*S+(i?.45*S:0),Math.sin(k)*R*.25];
    const p=at(u),f=nrm(at(u+.01).map((v,k)=>v-p[k]));
    const r=nrm(cross([0,1,0],f)),up=cross(f,r);
    const toC=center.map((v,k)=>v-p[k]),bk=.45*Math.sign(r[0]*toC[0]+r[2]*toC[2]);
    const cb=Math.cos(bk),sb=Math.sin(bk);
    const glide=.5+.5*Math.sin(t*.45+i*2.1),amp=.12+.5*glide,beat=t*6+i*1.3;
    const flap=amp*Math.sin(beat)+.1,fold=.55*amp*Math.sin(beat-1);
    birds.push({p,R:r.map((v,k)=>v*cb-up[k]*sb),U:up.map((v,k)=>v*cb+r[k]*sb),F:f,
      s:(i?.7:1)*S,flap,fold,cfl:Math.cos(flap),sfl:Math.sin(flap),cfo:Math.cos(fold),sfo:Math.sin(fold),
      // violet-black ravens with a green sheen; the rear one deeper and dimmer
      id:i+1,dim:i?.6:1,ir:i?.55:.8,build:Math.min(Math.max(0,Math.min(1,(age-(i?1.1:.3))/2.4)),leaveAt===null?1:Math.max(0,1-(age-leaveAt-(i?0:.12))/.8)),
      c0:i?[.08,.05,.13]:[.11,.08,.16],c1:i?[.50,.40,.66]:[.68,.60,.80],
      s0:i?[.20,.15,.30]:[.27,.22,.36],s1:i?[.62,.52,.82]:[.86,.80,.94],
      o:i?[.62,.52,.86]:[.90,.86,.97],gr:i?[.44,.68,.60]:[.58,.86,.72]});
  }
  return birds;
}

// ---------- glow: blur the lit cells and lay it underneath ----------
function blur(src,dst,rx,ry){
  // horizontal into dst, then vertical back into src
  for(let y=0;y<rows;y++)for(let c=0;c<3;c++){let acc=0;const row=y*cols;
    for(let x=-rx;x<cols+rx;x++){if(x+rx<cols)acc+=src[(row+x+rx)*3+c];if(x-rx-1>=0)acc-=src[(row+x-rx-1)*3+c];if(x>=0&&x<cols)dst[(row+x)*3+c]=acc/(2*rx+1);}}
  for(let x=0;x<cols;x++)for(let c=0;c<3;c++){let acc=0;
    for(let y=-ry;y<rows+ry;y++){if(y+ry<rows)acc+=dst[((y+ry)*cols+x)*3+c];if(y-ry-1>=0)acc-=dst[((y-ry-1)*cols+x)*3+c];if(y>=0&&y<rows)src[(y*cols+x)*3+c]=acc/(2*ry+1);}}
}

function blur1(src,dst,rx,ry){
  for(let y=0;y<rows;y++){let acc=0;const row=y*cols;
    for(let x=-rx;x<cols+rx;x++){if(x+rx<cols)acc+=src[row+x+rx];if(x-rx-1>=0)acc-=src[row+x-rx-1];if(x>=0&&x<cols)dst[row+x]=acc/(2*rx+1);}}
  for(let x=0;x<cols;x++){let acc=0;
    for(let y=-ry;y<rows+ry;y++){if(y+ry<rows)acc+=dst[(y+ry)*cols+x];if(y-ry-1>=0)acc-=dst[(y-ry-1)*cols+x];if(y>=0&&y<rows)src[y*cols+x]=acc/(2*ry+1);}}
}

// ---------- outline + separation, like the rim lines on the jellyfish ----------
// A cell belongs to "its surface" if a neighbour is the same bird and not much farther away.
// Cells on the edge of that surface become / \ | _ - following the silhouette; cells of a
// farther bird touching a nearer one are cleared, leaving a dark gap between the ravens.
const NB=new Float32Array(9);
function outline(birds){
  CH2.set(CH);CR2.set(CR);CG2.set(CG);CB2.set(CB);
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    const i=y*cols+x,id=ID[i];if(!id)continue;
    const z=Z[i],bd=birds[id-1],thr=.22*bd.s;let gap=false,k=0;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++,k++){
      const xx=x+dx,yy=y+dy;
      if(xx<0||yy<0||xx>=cols||yy>=rows){NB[k]=0;continue;}
      const j=yy*cols+xx,nid=ID[j];
      NB[k]=nid===id&&Z[j]-z<thr?1:0;
    }
    for(let dy=-1;dy<=1&&!gap;dy++)for(let dx=-2;dx<=2;dx++){const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=cols||yy>=rows)continue;
      const j=yy*cols+xx,nid=ID[j];if(nid&&nid!==id&&Z[j]<z){gap=true;break;}}
    if(gap){CH2[i]=0;continue;}
    if(NB[1]&&NB[3]&&NB[5]&&NB[7])continue;           // interior cell
    const gx=(NB[2]+2*NB[5]+NB[8])-(NB[0]+2*NB[3]+NB[6]);
    const gy=(NB[6]+2*NB[7]+NB[8])-(NB[0]+2*NB[1]+NB[2]); // +: the bird lies below
    if(gx*gx+gy*gy<4)continue;                       // thin strand: keep its own glyph
    const edge=((Math.atan2(-gy/cssH,gx/cssW)*180/Math.PI+90)%180+180)%180;
    CH2[i]=(edge<22.5||edge>=157.5)?(gy>0?45:95):edge<67.5?47:edge<112.5?124:92;
    const d=bd.dim;CR2[i]=bd.o[0]*d;CG2[i]=bd.o[1]*d;CB2[i]=bd.o[2]*d;
  }
  CH.set(CH2);CR.set(CR2);CG.set(CG2);CB.set(CB2);
}

// ---------- frame ----------
let time=frozen?+qs.get('t'):3,last=performance.now(),cost=0;
// intro clock: ?a=1.2 freezes the intro at that moment; a frozen frame or reduced motion skips it
const introFrozen=qs.has('a');let age=introFrozen?+qs.get('a'):reduced?99:0,leaveAt=null;
// recent pointer positions, in cells (y from the bottom), newest first
const TRAIL=[],trailBuf=new Float32Array(72);
function render(dt){
  const t0=performance.now();
  const aspect=cols*cssW/(rows*cssH);kx=cols/(2*TANF*aspect);ky=rows/(2*TANF);
  if(age<4||leaveAt!==null)layout();           // the nav is still decoding (or re-encoding)
  Z.fill(1e9);CH.fill(0);ID.fill(0);
  const birds=flight(time,dt);for(const b of birds){B=b;drawBird();}
  outline(birds);
  const n=cols*rows;
  for(let i=0;i<n;i++){
    const on=CH[i]>0,k=i*4;
    cellData[k]=CH[i];cellData[k+1]=on?CR[i]*255:0;cellData[k+2]=on?CG[i]*255:0;cellData[k+3]=on?CB[i]*255:0;
    GA[i*3]=on?CR[i]:0;GA[i*3+1]=on?CG[i]:0;GA[i*3+2]=on?CB[i]:0;
  }
  blur(GA,GB2,7,4);
  for(let i=0;i<n;i++)PX[i]=GA[i*3]+GA[i*3+1]+GA[i*3+2];
  blur1(PX,PY,18,9);
  for(let i=0;i<n;i++){const k=i*4;glowData[k]=Math.min(255,GA[i*3]*95);glowData[k+1]=Math.min(255,GA[i*3+1]*95);glowData[k+2]=Math.min(255,GA[i*3+2]*95);glowData[k+3]=Math.min(255,PX[i]*700);}
  gl.bindTexture(gl.TEXTURE_2D,cellTex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,cols,rows,gl.RGBA,gl.UNSIGNED_BYTE,cellData);
  gl.bindTexture(gl.TEXTURE_2D,glowTex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,cols,rows,gl.RGBA,gl.UNSIGNED_BYTE,glowData);
  // mist, one value per cell, into its own texture
  gl.bindFramebuffer(gl.FRAMEBUFFER,mistFbo);gl.viewport(0,0,cols,rows);
  gl.useProgram(mistPass.p);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,glowTex);gl.uniform1i(mistPass.u.glow,0);
  gl.uniform2f(mistPass.u.grid,cols,rows);gl.uniform1f(mistPass.u.time,time);gl.uniform1f(mistPass.u.aspect,cssH/cssW);
  for(let k=0;k<24;k++){const p=TRAIL[k];trailBuf[k*3]=p?p.x:-99;trailBuf[k*3+1]=p?p.y:-99;trailBuf[k*3+2]=p?time-p.t:99;}
  gl.uniform3fv(mistTrail,trailBuf);
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.viewport(0,0,canvas.width,canvas.height);
  gl.useProgram(show.p);const v=show.u;
  [[cellTex,'cells'],[glowTex,'glow'],[atlasTex,'atlas'],[atlas2Tex,'atlas2'],[labelTex,'labels'],[mistTex,'mist']].forEach(([t,nm],i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(v[nm],i);});
  gl.uniform2i(v.cellPx,cw,ch);gl.uniform2i(v.grid,cols,rows);gl.uniform1f(v.time,time);
  gl.drawArrays(gl.TRIANGLES,0,3);
  cost=cost*.9+(performance.now()-t0)*.1;
}
function frame(now){
  const dt=Math.min((now-last)/1000,.05);last=now;
  if(!document.hidden){time+=dt;if(!introFrozen)age+=dt;render(dt);}
  requestAnimationFrame(frame);
}
anchors.forEach((a,i)=>{
  const on=()=>{active=i;layout();if(reduced)render(0);},off=()=>{if(active===i){active=null;layout();if(reduced)render(0);}};
  a.addEventListener('pointerenter',on);a.addEventListener('pointerleave',off);a.addEventListener('focus',on);a.addEventListener('blur',off);
});
anchors.forEach(a=>a.addEventListener('click',e=>{
  if(reduced||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;   // new-tab clicks go straight through
  e.preventDefault();if(leaveAt!==null)return;
  leaveAt=age;setTimeout(()=>{location.href=a.href;},950);
}));
addEventListener('pageshow',e=>{if(e.persisted){leaveAt=null;layout();}});      // coming back with the back button
addEventListener('pointermove',e=>{
  const x=e.clientX/cssW,y=rows-e.clientY/cssH,l=TRAIL[0];
  if(l&&Math.hypot(x-l.x,(y-l.y)*cssH/cssW)<1.5&&time-l.t<.3)return;
  TRAIL.unshift({x,y,t:time});if(TRAIL.length>24)TRAIL.pop();
},{passive:true});
addEventListener('resize',()=>{resize();render(0);});
resize();render(0);
if(!reduced)requestAnimationFrame(frame);
if(import.meta.env.DEV){
window.previewState=()=>({cols,rows,cw,ch,dpr,ms:+cost.toFixed(2)});
window.redraw=()=>render(0);
window.setA=a=>{age=a;layout();render(0);};
window.getAge=()=>age;
window.dbgMist=()=>{render(0);gl.bindFramebuffer(gl.FRAMEBUFFER,mistFbo);const b=new Uint8Array(cols*rows*4);gl.readPixels(0,0,cols,rows,gl.RGBA,gl.UNSIGNED_BYTE,b);gl.bindFramebuffer(gl.FRAMEBUFFER,null);const prof=[];for(let y=0;y<rows;y+=6){let m=0,mb=0;for(let x=0;x<cols;x++){m+=b[(y*cols+x)*4+2];mb=Math.max(mb,b[(y*cols+x)*4+2]);}prof.push(y+':'+(m/cols|0)+'/'+mb);}return prof.join(' ');};
window.leave=()=>{leaveAt=age;};
window.fakeTrail=pts=>{TRAIL.length=0;for(const [x,y,ago] of pts)TRAIL.push({x,y:rows-y,t:time-ago});render(0);};
window.setT=t=>{time=t;render(0);let n=0;for(let i=0;i<cols*rows;i++)if(ID[i]===2&&CH[i]===0)n++;return n;};
}
})();
