// 전자문제집 CBT 교사용 PDF를 문항별 그림으로 자르고 정답 표시를 지운다. 모두 이 기기 안에서 처리한다
const base=new URL('.',import.meta.url).href,HOL='①②③④',SOL='❶❷❸❹',Z=2.2;
let lib;
const load=async()=>{if(!lib){lib=await import(base+'pdf.min.mjs');lib.GlobalWorkerOptions.workerSrc=base+'pdf.worker.min.mjs'}return lib};
export const dateOf=s=>{const m=String(s).match(/(20\d\d)\s*(?:년|[.\-_])?\s*(\d\d)\s*(?:월|[.\-_])?\s*(\d\d)/);return m?m[1]+m[2]+m[3]:''};
// 파일 날짜로 회차를 정한다
export const roundOf=d=>{const y=d.slice(0,4),m=+d.slice(4,6);if(y=='2027'&&m>0&&m<13)return'm'+m;if(y=='2022')return m<=3?'2022-1':m<=5?'2022-2':'';if(y=='2021')return m<=3?'2021-1':m<=6?'2021-2':m<=8?'2021-3':'';return''};
const mul=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
export async function convert(data,progress=()=>{}){const L=await load(),task=L.getDocument({data}),doc=await task.promise;try{
const lines=[],images=[],pages=[];let title='';
for(let pn=0;pn<doc.numPages;pn++){const g=await doc.getPage(pn+1),{width:W,height:H}=g.getViewport({scale:1}),c=await g.getTextContent();pages.push({g,W,H,marks:[]});
const it=c.items.filter(i=>i.str?.trim()).map(i=>({s:i.str,x:i.transform[4],y:H-i.transform[5],h:i.height||9,w:i.width}));
if(!pn)title=it.filter(i=>i.y<H*.07).sort((a,b)=>a.x-b.x).map(i=>i.s).join('');
const body=it.filter(i=>i.y-i.h>=H*.065&&i.y<=H*.968).sort((a,b)=>(a.x>W/2-2)-(b.x>W/2-2)||a.y-b.y||a.x-b.x),rows=[];
for(const i of body){const col=+(i.x>W/2-2);for(const ch of i.s)if((HOL+SOL).includes(ch)){const k=[...i.s].indexOf(ch);pages[pn].marks.push({n:(HOL.indexOf(ch)+1)||(SOL.indexOf(ch)+1),x:i.x+(i.s.length>1?i.w*k/i.s.length:0),y:i.y,h:i.h,col})}
const r=rows[rows.length-1];if(r&&r.col==col&&Math.abs(r.y-i.y)<4){r.i.push(i);if(i.h>r.h){r.h=i.h;r.y=i.y}}else rows.push({pn,col,y:i.y,h:i.h,i:[i]})}
for(const r of rows){r.i.sort((a,b)=>a.x-b.x);let t='',e=null;for(const i of r.i){t+=(e!=null&&i.x-e>1.5?' ':'')+i.s;e=i.x+i.w}r.t=t.trim();r.x=r.i[0].x;r.top=r.y-r.h*.95;lines.push(r)}
const o=await g.getOperatorList(),O=L.OPS,st=[];let m=[1,0,0,1,0,0];o.fnArray.forEach((f,k)=>{const a=o.argsArray[k];if(f==O.save)st.push(m);else if(f==O.restore)m=st.pop()||m;else if(f==O.transform)m=mul(m,a);else if(f==O.paintFormXObjectBegin){st.push(m);if(a[0])m=mul(m,a[0])}else if(f==O.paintFormXObjectEnd)m=st.pop()||m;else if(f==O.paintImageXObject||f==O.paintInlineImageXObject||f==O.paintImageMaskXObject){const X=[m[4],m[4]+m[0],m[4]+m[2]],Y=[m[5],m[5]+m[1],m[5]+m[3]];images.push({pn,x:Math.min(...X),top:H-Math.max(...Y),bot:H-Math.min(...Y)})}})}
const cut=lines.findIndex(r=>/전자문제집\s*CBT\s*(홈페이지|란)/.test(r.t)),all=cut<0?lines:lines.slice(0,cut),tail=cut<0?[]:lines.slice(cut);
const B=[];let n=1;all.forEach((r,i)=>{const m=r.t.match(/^(\d{1,3})\s*\.(?!\d)/);if(m&&+m[1]==n&&n<=100&&(!n||r.i[0].x-(r.col?pages[r.pn].W/2:0)<40)){B.push([n,i]);n++}else if(/^\d과목\s*:/.test(r.t))B.push([0,i])});
if(n!=101)throw Error(`100문항 가운데 ${n-1}문항까지만 찾았습니다`);
const digits=tail.map(r=>r.t).join('').match(/[①②③④]/g)||[],table=digits.slice(-100).map(c=>HOL.indexOf(c)+1);
const start=i=>{const r=i<all.length?all[i]:tail[0]||{pn:pages.length-1,col:1,top:pages.at(-1).H*.96,y:0};let t=r.top-1.5;for(const m of images)if(m.pn==r.pn&&+(m.x>pages[r.pn].W/2-2)==r.col&&m.top<r.top&&m.bot>r.top+4&&m.bot-m.top<60)t=Math.min(t,m.top-1);return{pn:r.pn,col:r.col,y:t}};
// 쪽마다 한 번 그리고, 보기 번호를 모두 같은 모양으로 다시 그린다
const paint=async pn=>{const p=pages[pn];if(p.c)return p.c;const v=p.g.getViewport({scale:Z}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);await p.g.render({canvasContext:x,viewport:v,background:'#fff'}).promise;
for(const m of p.marks){if(tail.some(r=>r.pn==pn&&r.col==m.col&&r.y<=m.y+1))continue;const s=m.h*Z,cx=m.x*Z+s*.5,cy=m.y*Z-s*.37;x.fillStyle='#fff';x.fillRect(m.x*Z-1,cy-s*.56,s+2,s*1.12);x.strokeStyle=x.fillStyle='#111';x.lineWidth=1.3;x.beginPath();x.arc(cx,cy,s*.42,0,7);x.stroke();x.font=`${s*.66}px sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(m.n,cx,cy+s*.04)}
return p.c=c};
const crop=async(a,b)=>{const seg=[];for(let pn=a.pn,col=a.col;pn<b.pn||(pn==b.pn&&col<=b.col);col?(pn++,col=0):col=1){const {W,H}=pages[pn],y0=pn==a.pn&&col==a.col?a.y:H*.073,y1=pn==b.pn&&col==b.col?b.y:H*.963;if(y1-y0<4)continue;const c=await paint(pn),x0=Math.floor((col?.504:.03)*W*Z),w=Math.floor((col?.471:.464)*W*Z),Y=Math.floor(y0*Z),h=Math.floor((y1-y0)*Z),d=c.getContext('2d').getImageData(x0,Y,w,h).data;let s=-1,e=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+1]<190){if(s<0)s=y;e=y;break}if(s>=0)seg.push([c,x0,Y+Math.max(0,s-4),w,Math.min(h,e+6)-Math.max(0,s-4)])}
if(!seg.length)return'';const c=document.createElement('canvas');c.width=Math.max(...seg.map(s=>s[3]));c.height=seg.reduce((t,s)=>t+s[4]+6,0);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);let y=0;for(const s of seg){x.drawImage(s[0],s[1],s[2],s[3],s[4],0,y,s[3],s[4]);y+=s[4]+6}return c.toDataURL('image/webp',.86).split(',')[1]};
const out=[];for(let k=0;k<B.length;k++){const[num,i]=B[k];if(!num)continue;const j=k+1<B.length?B[k+1][1]:all.length;let ex=-1;for(let q=i+1;q<j;q++)if(/^[<\[]?\s*(문제\s*해설|해설\s*작성자)/.test(all[q].t)){ex=q;break}
const end=ex<0?j:ex,text=all.slice(i,end).map(r=>r.t).join('\n'),sol=[...text].filter(c=>SOL.includes(c)).map(c=>SOL.indexOf(c)+1),a=table.length==100?table[num-1]:sol[0];
if(!a)throw Error('정답이 없습니다. 교사용 PDF가 필요합니다');if(sol.length&&!sol.includes(a))throw Error(`${num}번 정답 표시가 정답표와 다릅니다`);
const A=start(i),E=start(end);if(end==j&&(k+1==B.length||!B[k+1][0]))E.y-=6;const o={n:num,a,t:text.replace(/[❶❷❸❹]/g,c=>HOL[SOL.indexOf(c)]).replace(/\s+/g,' '),i:await crop(A,E),f:'webp'};
if(ex>=0){const F=start(j);if(k+1==B.length||!B[k+1][0])F.y-=6;o.e=await crop(start(ex),F)}out.push(o);
for(let q=0;q<A.pn;q++)if(pages[q].c){pages[q].c.width=0;pages[q].c=null}if(num%10==0){progress(num);await new Promise(r=>setTimeout(r))}}
return{date:dateOf(title),q:out}}finally{task.destroy()}}
