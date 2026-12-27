import {MeshoptSimplifier as S} from 'meshoptimizer';import {readFileSync as r,writeFileSync as w} from 'fs';await S.ready;
const f=(n,T)=>{const b=r(n);return new T(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))};
for(const [n,t] of [['staghorn',1150],['table',950],['braincoral',560],['sponge',760],['anemone',1250]]){const P=f(n+'.pos',Float32Array),U=f(n+'.uv',Float32Array),I=f(n+'.full.idx',Uint32Array);
let [J,e]=S.simplifyWithAttributes(I,P,3,U,2,[1,1],null,t*3,1,['Prune']),k='seams kept';if(J.length>t*3.7||J.length<t*1.5){[J,e]=S.simplifyWithAttributes(I,P,3,U,2,[3,3],null,t*3,1,['Permissive']);k='permissive'}
console.log(n,k,J.length/3,e.toFixed(3));w(n+'.mid.idx',Buffer.from(J.buffer,J.byteOffset,J.byteLength))}
