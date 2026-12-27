import sys,asyncio,json,os,subprocess; sys.path.insert(0,'tripo-sdk')
import aiohttp
_S=aiohttp.ClientSession
aiohttp.ClientSession=lambda *a,**k:_S(*a,**{**k,"trust_env":True})
from tripo3d._http import create_http_backend
async def one(n):
    i=open(f'mers/{n}.id').read().strip()
    for _ in range(9):
        d=json.loads(subprocess.run(['curl','-sS','-m','20','https://api.tripo3d.ai/v2/openapi/task/'+i],capture_output=True,text=True).stdout)['data']
        if d['status'] not in('queued','running'): break
        await asyncio.sleep(9)
    print(n,d['status'],d.get('progress'),d.get('consumed_credit'),flush=True)
    if d['status']=='success':
        h=create_http_backend('proxy-injected','https://openapi.tripo3d.ai',verify_ssl=True); await h.download_file(d['output']['pbr_model'],f'mers/{n}.glb')
async def m(): await asyncio.gather(*[one(n) for n in sys.argv[1:] if not os.path.exists(f'mers/{n}.glb')])
asyncio.run(m())
