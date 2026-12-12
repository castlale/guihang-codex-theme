import {readFileSync, writeFileSync, mkdirSync, copyFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {analyzePalette, validateCss} from '../studio/scripts/theme-core.mjs';

const source='studio/themes/diana-porcelain', id='diana-night', dest='studio/themes/'+id;
const light=JSON.parse(readFileSync(source+'/diana-porcelain.json','utf8'));
const palette={accent:'#61B8EE',support:'#D8A936',surface:'#16191B',ink:'#C3CDCB'};
const manifest={
  ...light,id,displayName:'归航 · 夜航',
  design:{...light.design,mode:'dark',palette},
  appearance:{designedFor:'dark',switchPolicy:'prompt',message:'夜航适配深色外观。原生编辑器如仍显示浅色，请将 Codex 外观切换为深色。'},
  quality:analyzePalette('dark',palette),
  background:{...light.background,prompt:'石墨灰舱室与深蓝操作栏，地月轨道以舷窗金标记信号。'},
  copy:{...light.copy,brandTitle:'归航 · 夜航'},
  baseTheme:{...light.baseTheme,mode:'dark',accent:palette.accent,ink:palette.ink,surface:palette.surface,
    semanticColors:{diffAdded:'#204337',diffRemoved:'#4A2833',skill:palette.support}}
};
assert.equal(manifest.quality.score,100);

// Keep sizing, media queries, orbit geometry and timing shared with the day edition.
// Sampled from the PRAGMATA screenshots on PlayStation. Keep links lighter than the jacket-blue dock.
const colors = new Map();
function color(to, from) {
  for(const hex of from.split(' ')){
    assert(!colors.has(hex),hex);
    colors.set(hex,to);
  }
}
color('16191B','FFFCF5 FFFCF6 FFFEFA FCF8F0');
color('0F1012','F3F0E9 F6F3EC F6F3ED F7F5EF 0F294B');
color('0F1012','F1EEE7 EFECE5 F6F4EE');
color('252B2C','FFFEFB FFFDF9 F4F7FB E8EDF3');
color('252B2C','FFFEFD FFF FFFCF4 F8FBFF E8EFFB');
color('252B2C','FCFBF7 FFFEF8 F3EFE6');
color('202526','FAFCFF');
color('C3CDCB','232422 232C3D 20232A 213251 344359');
color('E2E8F0','252C39 112F5C 123888 102F6A');
color('ADBDD0','625F59 565961 485E79 66778F');
color('324046','CAC8C5 D7D3C9 DDD9D0 DCD8CE D4CFC3 D5D1C9 DAD7D0');
color('324046','DEDBD4 DFDBD2 DFDCD4 CCD7E7 D7E1EF BFCEE4 C7D5E5');
color('61B8EE','1746BB 204BB5 1D4CBF 315DAD 2550B5 1947A9 214DCC 7FA6FF');
color('9FB9D8','24456D 536D99 AEBBD1 8495BA');
color('A0C5D8','153D82 193461 133C7C 234168 173C7C 143E84 224986 123466 163B81');
color('2C629F','1F48B8 1D49B4 1B46B4 3D64B3 4667AB 1644AC');
color('478DC7','81ACEB 739EEA 5284D4 5389E1 658AD8');
color('324046','B5B0A5 A9AFB5 CEC8BA C7C2B7 9CB5DF 788FB1 315EB4 9FB6DC');
color('283865','E7EEFA E3ECFF DDEBFF E1EBFB');
color('283865','D3E3FF DFEAFE CEE5FF DEE8F9');
color('283865','E7EFFF F0F5FF E9F1FE');
color('324046','C7D7F0 B8CEE9 ABC0E3 A9BAD4 245CB9 BDCFEE A9BCD7 AEBDDB AFBED5');
color('191F29','EDF3FC E7F0FF DBE7FA');
color('334D8C','1B3E78 132E57');
color('334D8C','315389 A4C7FA');
color('D8A936','955B0D EDAC3F EBAD42 E8A42E FFBF47 F1B13D EDAB2F E9BD5D F5BE4C F2B848 FFCB50');
color('D8A936','FFD36B FFCE54 F8CB65');
color('B0B1A6','513B1E');
color('26251D','FFF4D9');
color('F1978B','9C361B');
color('DFEAF8','143166 FFFDF4 FFFDF6 F9F8EE F4F8FF F7F9FF');
color('ABCFF4','102B74 DBE9FF');
color('08121F','FFFFFF 403212 423513 55442C 292D39 493914 433C2D 292213 3E3424');
color('CFB978','FFFFEF FFFEF5 DCA444');
color('9A7A2B','E49017');

// Ink, mesh, terminator and shaded limb are inside the two embedded SVG plates.
color('5C84AD','2959A1 275398');
color('2C629F','5686BF 4774AE');
color('D8A936','DFA03A');
color('1D2637','F1F7FF');
color('23314F','E3EEF9');
color('2A3C68','C6DDFB');
color('334D8C','9FBEED');
color('3B3B37','FAF4DF');
color('2E2F2D','F0F1EF');
color('232B2E','D6E3F7');
color('1C2224','B8CFED');

const recolor = text => text.replace(/#([a-f\d]{6}|[a-f\d]{3})([a-f\d]{2})?\b/gi,(raw,rgb,a)=>
  colors.has(rgb.toUpperCase())?'#'+colors.get(rgb.toUpperCase())+(a||''):raw);
let count=0;
const css=recolor(readFileSync(source+'/theme.css','utf8'))
 .replace(/data:image\/svg\+xml;base64,([\w+/=]+)/g,(_,raw)=>{
   count++;
   return 'data:image/svg+xml;base64,'+Buffer.from(recolor(Buffer.from(raw,'base64').toString())).toString('base64');
 })
 .replace('color-scheme: light','color-scheme: dark')
 .replace(/rgba\(255, 254, 25[13],/g,'rgba(25, 35, 49,')
 .replace(/rgba\((36, 75, 180|61, 65, 68),/g,'rgba(140, 186, 245,')
 .replace(/(::highlight\(diana-ink-\d\)\{color:rgba\()[\d,]+\./g,(_,prefix)=>prefix+'192,211,238,.')
 .replace(/color:white/g,'color:#0C1625')

 .replace('color:var(--terminal-ink)}','color:var(--cts-ink)}')

 + '\n'+readFileSync('src/night.css','utf8');
assert.equal(count,2);
validateCss(css);
mkdirSync(dest,{recursive:true});
writeFileSync(dest+'/'+id+'.json',JSON.stringify(manifest,null,2)+'\n');
writeFileSync(dest+'/theme.css',css);
copyFileSync(source+'/background.png',dest+'/background.png');
console.log('Night palette and both orbit plates verified.');
