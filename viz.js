/* Shared body figure + radar for the form and the dashboard */
(function(){
const fx=(n,d=2)=>n==null||!isFinite(n)?'–':Number(n).toLocaleString('mn-MN',{minimumFractionDigits:d,maximumFractionDigits:d});
const BLUE='#2f80ed',ORG='#ff4f00',GRN='#3b7a2a';let FIGC=BLUE;
const ell=(cx,cy,rx,ry)=>`M${cx-rx},${cy} a${rx},${ry} 0 1,0 ${2*rx},0 a${rx},${ry} 0 1,0 ${-2*rx},0`;
function ring(cx,cy,rx,ry,dur,col){
  const p=ell(cx,cy,rx,ry);
  return `<path d="M${cx-rx},${cy} a${rx},${ry} 0 0,1 ${2*rx},0" fill="none" stroke="${col}" stroke-width="1.5" stroke-dasharray="3 3" opacity=".45"/>
  <path d="M${cx-rx},${cy} a${rx},${ry} 0 0,0 ${2*rx},0" fill="none" stroke="${col}" stroke-width="2.5"/>
  <circle r="4" fill="#fff" stroke="${FIGC}" stroke-width="2"><animateMotion dur="${dur}s" repeatCount="indefinite" path="${p}"/></circle>`;
}
// silhouette images (m.png / f.png) and their body landmarks in the 300×350 viewBox
const FIG={
  m:{src:'m.png',x:99.1,y:16,w:101.9,h:300,c:'#174a9c',nk:[150,55,10,3],wa:[150,128,24,6.5]},
  f:{src:'f.png',x:99.7,y:16,w:96,h:300,c:'#b02a6b',nk:[149,56,9,3],wa:[148,125,21,6],hp:[148,171,33,8]}};
function drawFig(body,ovl,sex,v){
  const F=sex==='f',S=FIG[F?'f':'m'];
  FIGC=S.c;
  body.innerHTML=`<image href="${S.src}" x="${S.x}" y="${S.y}" width="${S.w}" height="${S.h}" preserveAspectRatio="none"/>`;
  const [nx,ny,nr,nry]=S.nk,[wx,wy,wr,wry]=S.wa;
  let o=`<ellipse cx="150" cy="165" rx="128" ry="152" fill="none" stroke="${GRN}" stroke-width="1" stroke-dasharray="2 5" opacity=".6"/>
   <path d="M150,13 A128,152 0 0,1 278,165" fill="none" stroke="${GRN}" stroke-width="3" stroke-linecap="round" stroke-dasharray="60 400"><animate attributeName="stroke-dashoffset" from="0" to="-460" dur="5s" repeatCount="indefinite"/></path>
   <g><polygon points="0,-6 10,0 0,6" fill="${GRN}"/><animateMotion dur="5s" repeatCount="indefinite" rotate="auto" path="M150,13 A128,152 0 1,1 149.9,13"/></g>
   ${ring(nx,ny,nr,nry,2.2,'#fff')}${ring(wx,wy,wr,wry,2.8,'#fff')}`;
  if(F)o+=ring(S.hp[0],S.hp[1],S.hp[2],S.hp[3],3.2,'#fff');
  const lab=(x1,y1,x2,y2,t,val,anchor)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${FIGC}" stroke-width="1.2"/><text x="${x2+(anchor==='end'?-4:4)}" y="${y2-3}" text-anchor="${anchor}">${t}</text><text class="v" x="${x2+(anchor==='end'?-4:4)}" y="${y2+12}" text-anchor="${anchor}" fill="${FIGC}">${val}</text>`;
  o+=lab(nx+nr,ny,236,70,'Хүзүү',v.nk!=null?fx(v.nk,1)+' см':'–','start');
  o+=lab(wx-wr,wy,62,wy-14,'Бүсэлхий',fx(v.c1,1)+' см','end');
  if(F)o+=lab(S.hp[0]+S.hp[2],S.hp[1],240,S.hp[1]+16,'Ташаа',v.hp!=null?fx(v.hp,1)+' см':'–','start');
  o+=`<text x="150" y="326" text-anchor="middle">Жин</text><text class="v" x="150" y="340" text-anchor="middle" fill="${FIGC}">${fx(v.w1,1)} кг</text>
   <text x="42" y="40" text-anchor="middle">Биеийн өөх</text><text class="v" x="42" y="55" text-anchor="middle" fill="${GRN}">${fx(v.f1,1)}%</text>`;
  ovl.innerHTML=o;
}
function ideal(sex,age,h){
  const F=sex==='f',m=h/100;
  const bf=F?(age<40?26.5:age<60?28:29.5):(age<40?13.5:age<60?16:18.5);
  const W=0.5*h, k=495/(bf+450);
  const r={w:22*m*m,bmi:22,bf,c:W};
  if(F){r.nk=0.205*h;r.hp=Math.pow(10,(1.29579+0.221*Math.log10(h)-k)/0.35004)-W+r.nk}
  else r.nk=W-Math.pow(10,(1.0324+0.15456*Math.log10(h)-k)/0.19077);
  return r;
}
function drawRadar(svg,sex,v,st,emptyMsg){
  const F=sex==='f';
  if(v.ht==null||v.age==null){svg.innerHTML=`<text x="210" y="170" text-anchor="middle">${emptyMsg||'Нас, өндөр оруулаагүй байна'}</text>`;return ''}
  const I=ideal(sex,v.age,v.ht),m=v.ht/100;
  const ax=[
    {n:'Жин',u:'кг',a:v.w1,s:st.w0,i:I.w},
    {n:'BMI',u:'',a:v.w1/(m*m),s:st.w0/(m*m),i:I.bmi},
    {n:'Өөх',u:'%',a:v.f1,s:st.f0,i:I.bf},
    {n:'Бүсэлхий',u:'см',a:v.c1,s:st.c0,i:I.c},
    {n:'Хүзүү',u:'см',a:v.nk,s:null,i:I.nk}];
  if(F)ax.push({n:'Ташаа',u:'см',a:v.hp,s:null,i:I.hp});
  const cx=210,cy=172,R=100,N=ax.length;
  ax.forEach(d=>d.max=Math.max(d.a??0,d.s??0,d.i)*1.2);
  const pt=(k,val)=>{const t=-Math.PI/2+k*2*Math.PI/N,r=Math.max(0,Math.min(1,val/ax[k].max))*R;return [cx+r*Math.cos(t),cy+r*Math.sin(t)]};
  const poly=key=>ax.map((d,k)=>pt(k,d[key]??d.i).join(',')).join(' ');
  let g='';
  for(const f of [.25,.5,.75,1])g+=`<polygon points="${ax.map((d,k)=>pt(k,d.max*f).join(',')).join(' ')}" fill="none" stroke="var(--line)"/>`;
  ax.forEach((d,k)=>{const [x,y]=pt(k,d.max);g+=`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="var(--line)"/>`});
  g+=`<polygon points="${poly('i')}" fill="rgba(255,79,0,.18)" stroke="${ORG}" stroke-width="2"/>`;
  g+=`<polygon points="${poly('s')}" fill="none" stroke="${BLUE}" stroke-width="1.5" stroke-dasharray="4 3" opacity=".7"/>`;
  g+=`<polygon points="${poly('a')}" fill="rgba(47,128,237,.42)" stroke="${BLUE}" stroke-width="2"/>`;
  ax.forEach((d,k)=>{const [x,y]=pt(k,d.a??d.i);g+=`<circle cx="${x}" cy="${y}" r="3.5" fill="${BLUE}"/>`;
    const [ix,iy]=pt(k,d.i);g+=`<circle cx="${ix}" cy="${iy}" r="3" fill="${ORG}"/>`;
    const t=-Math.PI/2+k*2*Math.PI/N,lx=cx+(R+22)*Math.cos(t),ly=cy+(R+18)*Math.sin(t),an=Math.abs(Math.cos(t))<.2?'middle':Math.cos(t)>0?'start':'end';
    g+=`<text class="ax" x="${lx}" y="${ly-6}" text-anchor="${an}">${d.n}</text><text x="${lx}" y="${ly+8}" text-anchor="${an}"><tspan fill="${BLUE}" font-weight="700">${d.a==null?'–':fx(d.a,1)}</tspan> / <tspan fill="${ORG}">${fx(d.i,1)}</tspan>${d.u?' '+d.u:''}</text>`});
  svg.innerHTML=g;
  return `Жишиг (ойролцоо): жин — BMI 22; өөх — ${F?'эмэгтэй':'эрэгтэй'} ${v.age} насны эрүүл мужийн дунд (${fx(I.bf,1)}%); бүсэлхий — өндрийн 50%; хүзүү${F?', ташаа':''} — эдгээрт тохирох US Navy утга. Тасархай цэнхэр шугам — эхний хэмжээс.`;
}
window.WLViz={drawFig,drawRadar,ideal,fx};
})();
