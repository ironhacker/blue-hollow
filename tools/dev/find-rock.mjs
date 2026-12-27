// Shows where the baked rock is solid and where it is open, west of the Tide Garden, to plan the hidden caves: # rock, ~ open. Run: node tools/dev/find-rock.mjs
import {gunzipSync} from 'zlib';import {readFileSync} from 'fs';
const b=gunzipSync(readFileSync(new URL('../../assets/cave.dat',import.meta.url))),l=b.readUInt32LE(0),h=JSON.parse(b.subarray(4,4+l));const [nx,ny,nz]=h.sdf.n,D=new Int8Array(b.buffer,b.byteOffset+4+l+h.sdf.at,nx*ny*nz);
const f=(x,y,z)=>D[Math.round(x+24)+Math.round(y+68)*nx+Math.round(z+112)*nx*ny]/12;
const W=await import('../../src/world.js');console.log(W.COVE.pools.map(p=>p.join()).join('  '));
for(const y of [-6,-14,-22,-30,-40,-52]){console.log('y',y,'x -24..24 step 2; rows z 34..100 step 4');for(let z=34;z<=100;z+=4){let s='';for(let x=-24;x<=24;x+=2)s+=f(x,y,z)>0?'~':'#';console.log(String(z).padStart(4),s)}}
// biggest free spheres west and east (rock on every side)
const wet=[];for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)if(D[i+j*nx+k*nx*ny]>0&&(i+j+k)%2==0)wet.push(i-24,j-68,k-112);
for(const [n,x0,x1] of [['west',-22,12],['east',58,108]]){let best=[];for(let x=x0;x<=x1;x+=3)for(let y=-58;y<=-8;y+=4)for(let z=38;z<=94;z+=4){let m=Math.min(x+24,110-x,y+68)**2;for(let i=0;i<wet.length&&m>16;i+=3){const d=(wet[i]-x)**2+(wet[i+1]-y)**2+(wet[i+2]-z)**2;if(d<m)m=d}best.push([Math.sqrt(m).toFixed(1),x,y,z])}best.sort((a,b)=>b[0]-a[0]);console.log(n,best.slice(0,6).join(' | '),'| points >8m clear:',best.filter(q=>q[0]>8).length)}
