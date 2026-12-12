import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const ink='#2959A1', gold='#DFA03A',blue='#5686BF';
const rad=a=>a*Math.PI/180;
const num=x=>Math.round(x*10)/10;
const pt=(x,y,r,a)=>[num(x+r*Math.cos(rad(a))),num(y+r*Math.sin(rad(a)))];
function arc(x,y,r,a,b){return 'M'+pt(x,y,r,a)+'A'+r+' '+r+' 0 '+(b-a>180?1:0)+' 1 '+pt(x,y,r,b)}
const path=(d,stroke=blue,opacity=.5,w=1,more='')=>'<path d="'+d+'" fill="none" stroke="'+stroke+'" stroke-opacity="'+opacity+'" stroke-width="'+w+'" '+more+'/>';
const circle=(x,y,r,fill,alpha=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" opacity="'+alpha+'"/>';
const ring=(x,y,r,color=blue,opacity=.45,w=1)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="none" stroke="'+color+'" stroke-width="'+w+'" stroke-opacity="'+opacity+'"/>';
function marks(x,y,r,a,b){
 let d='';
 for(let deg=a;deg<=b;deg+=2)d+='M'+pt(x,y,r,deg)+'L'+pt(x,y,r+(deg%10===0?11:4),deg);
 return path(d,ink,.50,1);
}
function tag(x,y,n,title){
 return '<g transform="translate('+x+' '+y+')" font-family="Segoe UI,Arial,sans-serif" fill="'+ink+'">'+
 '<rect width="26" height="17" rx="2" fill="'+ink+'" opacity=".88"/><text x="13" y="12.5" text-anchor="middle" fill="#FFFCF5" font-size="11" font-weight="700">'+n+'</text>'+
 '<text x="35" y="13" font-weight="650" font-size="14" letter-spacing="2.1">'+title+'</text></g>';
}
const defs=`<defs>
<linearGradient id="earth" x1="0" x2="1" y1=".4" y2=".6"><stop stop-color="#F1F7FF"/><stop offset=".55" stop-color="#E3EEF9"/><stop offset=".86" stop-color="#C6DDFB"/><stop offset="1" stop-color="#9FBEED"/></linearGradient>
<linearGradient id="luna" x1=".1" x2=".87" y1=".1" y2=".65"><stop stop-color="#FAF4DF"/><stop offset=".28" stop-color="#F0F1EF"/><stop offset=".76" stop-color="#D6E3F7"/><stop offset="1" stop-color="#B8CFED"/></linearGradient>
<pattern id="dots" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(24)"><circle cx="2" cy="2" r=".92" fill="#275398" opacity=".47"/></pattern>
<pattern id="hatch" width="7" height="7" patternTransform="rotate(32)" patternUnits="userSpaceOnUse"><path d="M0 0V7" stroke="#4774AE" stroke-width="1.2" opacity=".55"/></pattern>
</defs>`;
function globe(){
 const x=-39,y=433,r=294;
 let out=ring(x,y,311,blue,.34)+ring(x,y,356,ink,.36)+path(arc(x,y,449,-77,78),blue,.49,1.2)+marks(x,y,358,-56,23);
 out+=path(arc(x,y,349,-37,-14),ink,.69,3)+path(arc(x,y,350,-13,-9),gold,.92,3);
 out+=circle(x,y,r,'url(#earth)')+ring(x,y,r,ink,.58,1.6);
 // Draw the front hemisphere with a tilt. All meridians converge on the same poles.
 let grid='',ell='';
 for(let l=-75;l<=75;l+=15){
   const p=num(r*Math.sin(rad(l))),h=num(r*Math.cos(rad(l)));
   grid+='M'+(-h)+' '+p+'H'+h;
   if(l>0)ell+='<ellipse rx="'+p+'" ry="'+r+'" fill="none" stroke="'+ink+'" stroke-opacity=".37" stroke-width="1"/>';
 }
 out+='<g transform="translate('+x+' '+y+') rotate(-26)">'+path(grid+'M0 -294V294',ink,.4)+ell+
   '<path d="M0 -294A294 294 0 0 1 0 294A224 294 0 0 0 0 -294" fill="url(#dots)"/>'+
   path('M-294 0H294',ink,.53,1.6)+'</g>';
 out+=path(arc(x,y,300,-24,9),ink,.84,2);
 out+=path('M-5 777C226 687 427 301 407 168S226 155 134 214',ink,.52,1.25);
 out+=path('M-5 783C176 716 343 468 398 268',blue,.34,1);

 const [ex,ey]=pt(x,y,294,49);
 out+=circle(ex,ey,3.3,ink)+path('M'+ex+' '+ey+'l137 162h122',ink,.66)+tag(ex+146,ey+137,'01','EARTH');
 out+=path('M-8 1038Q110 1003 205 810T275 637',blue,.55,1,'stroke-dasharray="4 7"');
 return out;
}
function moon(){
 const x=581,y=474,r=305;
 let out=ring(x,y,342,ink,.38)+ring(x,y,443,blue,.55,1.2)+marks(x,y,445,162,212);
 out+=path(arc(x,y,436,163,184),ink,.70,3)+path(arc(x,y,436,185,189),gold,.95,3);
 out+=circle(x,y,r,'url(#luna)')+ring(x,y,r,ink,.54,1.4);
 out+='<path d="M581 169A305 305 0 0 0 581 779A250 305 0 0 1 581 169" fill="url(#hatch)"/>';
 // A handful of projected crater rims keep the moon distinct from the wire globe.
 for(const [cx,cy,rx,ry,angle] of [[401,377,32,45,27],[441,405,9,12,20],[364,504,14,21,-10],[502,558,49,54,-20],[448,523,11,12,0],[410,600,17,24,-39],[379,568,6,9,-30],[488,275,24,41,58],[422,300,8,14,49],[506,470,13,15,2],[356,438,5,8,10],[479,671,15,27,-61]]){
  out+='<g transform="translate('+cx+' '+cy+') rotate('+angle+') scale('+(rx/ry)+' 1)">'+ring(0,0,ry,blue,.42)+ring(0,0,ry*.84,blue,.21)+path(arc(0,0,ry*.9,87,217),blue,.27,Math.max(2,ry/8))+'</g>';
 }
 out+=path('M548 648C324 697 18 387 67 259Q100 180 364 260',ink,.56,1.3);
 out+=path('M545 656C393 681 210 561 115 432',blue,.37);

 const [mx,my]=pt(x,y,r,229);
 out+=circle(mx,my,3.2,ink)+path('M'+mx+' '+my+'l-115 -124h-126',ink,.66)+tag(mx-125-105,my-150,'02','MOON');
 return out;
}
const svg=(w,h,body)=>'<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+defs+body+'</svg>';
const assets={earth:svg(540,1080,globe()),moon:svg(540,790,moon())};
const uri=img=>'url(data:image/svg+xml;base64,'+Buffer.from(img).toString('base64')+')';
const anchor='html.codex-theme-studio-skin main[data-app-shell-main-surface]:not(.codex-theme-home-shell) [data-request-input-activity-root]';
const file='themes/diana-porcelain/theme.css';
const base=readFileSync('src/base.css','utf8');
let css='\n/* 05.3 / Two edge plates. The main pane owns the breakpoints, not the monitor. */\n';
css+='@media screen and (forced-colors:none) and (min-height:640px) {\n';
css+='  @container app-shell-main-content (min-width:calc(48rem + 530px)) {\n    '+anchor+' {\n'+
 '      --earth-plate:'+uri(assets.earth)+';\n      --moon-plate:'+uri(assets.moon)+';\n'+
 '      --plate-size:220px;\n      background:var(--earth-plate) left 42% / var(--plate-size) auto no-repeat,\n'+
 '        var(--moon-plate) right bottom 72px / var(--plate-size) auto no-repeat,\n'+
 '        linear-gradient(#FFFCF5,transparent) top / 100% 92px no-repeat,var(--lunar-paper);\n    }\n  }\n';
for(const [minWidth,minHeight,size] of [[680,780,285],[790,940,342],[882,1120,396],[1140,1240,515]]){
 css+='  @media (min-height:'+minHeight+'px) {\n    @container app-shell-main-content (min-width:calc(48rem + '+minWidth+'px)) {\n      '+anchor+' {--plate-size:'+size+'px}\n    }\n  }\n';
}
// The parent is the existing, positioned transcript viewport. Its SVGs stay
// static. The only moving textures are two 32px lights, one on each arc.
const orbits=[
  {name:'earth',pseudo:'before',x:-39,y:433,r:449,start:66,end:-59,rest:31,seconds:48,delay:-17},
  {name:'moon',pseudo:'after',x:581,y:474,r:443,start:217,end:141,rest:153,seconds:39,delay:-10}
];
css+='  @container app-shell-main-content (min-width:calc(48rem + 530px)) {\n';
css+=`    ${anchor}::before, ${anchor}::after {
      content:"";
      pointer-events:none;
      position:absolute;
      width:32px;
      height:32px;
      border-radius:50%;
      background:radial-gradient(circle,
        #FFFFEF 0 1.6px,#FFCB50 2px,#E49017 4.4px,
        #FFFEF5 5px 6.5px,#DCA444 7px,#FFC44366 7.8px,#F9AF1800 16px);
    }
`;
for(const o of orbits){
  const earth=o.name==='earth';
  const place=earth
    ? 'left:0;top:calc(42% - 16px + var(--plate-size) * '+(o.y-1080*.42).toFixed(1)+' / 540);'
    : 'right:0;bottom:calc(56px + var(--plate-size) * '+(790-o.y)+' / 540);';
  const dx=earth?'-16px - var(--plate-size) * '+(-o.x):'16px + var(--plate-size) * '+(o.x-540);
  const pose=angle=>'translateX(calc('+dx+' / 540)) rotate('+angle+'deg) translateX(calc(var(--plate-size) * '+o.r+' / 540))';
  css+=`    ${anchor}::${o.pseudo} {
      ${place}
      transform:${pose(o.rest)};
    }
    @keyframes lunar-${o.name} {
      from {transform:${pose(o.start)}}
      to {transform:${pose(o.end)}}
    }
    @media (prefers-reduced-motion:no-preference) {
      ${anchor.replace('html.', 'html[data-diana-paused=false].')}::${o.pseudo} {
        will-change:transform;
        animation:lunar-${o.name} ${o.seconds}s ease-in-out ${o.delay}s infinite alternate;
      }
    }
`;
}
css+=`    [data-request-input-activity-root][data-orbit-scrolling]::before,
    [data-request-input-activity-root][data-orbit-scrolling]::after,
    html.codex-theme-studio-skin[data-diana-paused=false][data-orbit-sleep] [data-request-input-activity-root]::before,
    html.codex-theme-studio-skin[data-diana-paused=false][data-orbit-sleep] [data-request-input-activity-root]::after {
      animation-play-state:paused!important;
    }
  }
`;
css+='}\n';

assert(!/NaN|undefined|<script|<image|href=/.test(assets.earth+assets.moon));
writeFileSync('studio/'+file,base+css);
