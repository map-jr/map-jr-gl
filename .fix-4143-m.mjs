import {PNG} from 'pngjs'; import fs from 'node:fs';
const [a,b,x0,y0,x1,y1]=process.argv.slice(2);
const st=f=>{const P=PNG.sync.read(fs.readFileSync(f));let sx=0,sy=0,n=0,minx=1e9,maxx=0,miny=1e9,maxy=0;for(let y=+y0;y<+y1;y++)for(let x=+x0;x<+x1;x++){const v=255-P.data[(y*P.width+x)*4+1];if(v>80){sx+=x*v;sy+=y*v;n+=v;minx=Math.min(minx,x);maxx=Math.max(maxx,x);miny=Math.min(miny,y);maxy=Math.max(maxy,y);}}return {cx:(sx/n).toFixed(2),cy:(sy/n).toFixed(2),minx,maxx,miny,maxy};};
console.log('actual',st(a));console.log('expect',st(b));
