exec(open('/tmp/mw/common_sheet.py').read().replace(',m=fin)',',m=None)').replace('m,colr','m or fin,colr')); fin=mat('fin',rough=.32,coat=.3,attr='c',alpha=.99)
exec(open('/tmp/mw/common2.py').read()); pearl=mat('pearl',(.88,.84,.78),.18,coat=1,sss=.2); gold=mat('gold',(.90,.58,.22),.26,metal=1); NA=241
# neckline height by angle round the body (0 front)
line={'tide':lambda a:1.236+.030*math.sin(a),'coral':lambda a:1.232+.012*math.cos(2*a),'sun':lambda a:1.232+.034*math.sin(a),'moon':lambda a:1.240+.004*math.cos(2*a)}[WHO]
o=O['top']; keep(o,lambda c:c.z>.985 and c.z<line(math.atan2(c.x,-c.y))); p=get(o.data.vertices); a=np.arctan2(p[:,0],-p[:,1]); z=p[:,2]
sl={'tide':(150,0),'coral':(95,7),'sun':(150,-26*0-9),'moon':(0,34)}[WHO]; fold=np.sin(z*sl[0]+a*sl[1]+.6*np.sin(a*3)*(WHO!='moon')+(p[:,0]*120 if WHO in('sun','tide') else 0))*.5+.5; nn=np.empty(len(p)*3,np.float32); o.data.vertices.foreach_get('normal',nn); put(o.data.vertices,p+nn.reshape(-1,3)*((fold-.5)*.0035)[:,None])
C0,C1,P0,P1,P2,P3=[np.array(q) for q in {'tide':((.60,.50,.38),(.93,.86,.74),(.02,.20,.26),(.10,.55,.58),(.78,.66,.50),(1.,.95,.86)),'coral':((.42,.075,.055),(.60,.13,.09),(.52,.085,.065),(.93,.32,.23),(.60,.11,.085),(1.,.42,.31)),'sun':((.62,.17,.02),(.95,.48,.06),(.75,.24,.03),(1.,.62,.16),(.02,.22,.24),(.12,.55,.52)),'moon':((.20,.12,.34),(.50,.38,.66),(.34,.24,.52),(.82,.74,.92),(.58,.48,.74),(.96,.93,.97))}[WHO]]
tone=sm(1.05,1.25,z)[:,None]; color(o,'c',np.clip((C0*(1-tone)+C1*tone)*(.72+.38*fold[:,None]),0,1)); setmat(o,mat('silk',rough=.34,attr='c',coat=.2))
B=bvh(['body_nomask','head','top'])
def run(q):      # beads only where they really lie on the body, not across the gap to the arm
    q=np.array(q); return [p for p in q if abs(p[0])<.128]
A=np.linspace(-math.pi,math.pi,150,endpoint=False)
if WHO=='coral':      # overlapping coral petals from her waist up to a high collar, shoulders bare
    B0=B; B=bvh(['top']); ln=line
    def around(a,z_,lift):
        zq=min(z_,ln(a)-.006); dv=np.array([math.sin(a),-math.cos(a),0]); q=B.ray_cast(Vector(np.array([0,-.02,zq])+dv*.6),Vector(-dv)); r=np.linalg.norm(np.array(q[0])-[0,-.02,zq]) if q[0] else .12; return np.array([0,-.02,z_])+dv*(r+lift)
    hw=lambda z:np.interp(z,[1.215,1.24,1.27,1.30,1.322],[.124,.110,.078,.056,.047])
    def bib(u,w): z=1.215+.107*w; q=B0.ray_cast(Vector(((2*u-1)*hw(z),-.6,z)),Vector((0,1,0))); return np.array(q[0])+np.array(q[1])*.0045
    sheet('bib',bib,9,7,lambda u,w:(*P0,1))
    for r_,z_ in enumerate((1.080,1.112,1.146,1.180,1.214)):      # from the waist up, every row over the one below
        for i in range(12): a_=2*math.pi*(i+.5*(r_%2))/12; petal(f'pb{r_}{i}',a_,.33,min(z_,ln(a_)-.002)-.010*math.cos(2*a_),.062,.007,0,(P0,P1),.0045+.0008*r_)
    def leaf(name,x0,z0,wd,L,lift,tw=0):      # a petal lying on her chest
        def fn(u,w): k_=(2*u-1)*math.sin(math.pi*min(1,.34+.66*w))**.8; x=x0+k_*wd+tw*w; z=z0-L*w; q=B0.ray_cast(Vector((x,-.6,z)),Vector((0,1,0))); return np.array(q[0])+np.array(q[1])*(lift+.006*w**1.5+.004*(1-k_*k_)*w)
        def cf(u,w): r_=.5+.5*math.cos((2*u-1)*math.pi*7); e_=abs(2*u-1)**6; return (*np.clip(mixc(P0,P1,w**1.2)*(.74+.30*r_)+e_*.16,0,1),1)
        sheet(name,fn,17,16,cf)
    for r_,(z_,xs) in enumerate(((1.248,(-.084,-.050,-.017,.017,.050,.084)),(1.272,(-.062,-.031,0,.031,.062)),(1.296,(-.045,-.015,.015,.045)),(1.316,(-.028,0,.028)))):
        for i,x_ in enumerate(xs): leaf(f'pb9{r_}{i}',x_,z_,.024,.052,.0065+.0012*r_,x_*.12)
    nb=bvh(['body_nomask','head'])
    for i in range(9):      # the collar: petals standing round her neck, open a little at the front
        a0=2*math.pi*(i+.5)/9
        def col_(u,w,a0=a0):
            k_=(2*u-1)*(1-.55*w**2.2); a=a0+k_*.46; z=1.306+.012*math.cos(a)*-1+.040*w*(1-.16*abs(k_)); dv=np.array([math.sin(a),-math.cos(a),0]); c=np.array([0,.012,1.318]); q=nb.ray_cast(Vector(c+dv*.12),Vector(-dv)); r=np.linalg.norm(np.array(q[0])-c) if q[0] else .05; return np.array([0,.012,z])+dv*(min(r,.066)+.005+.010*w+.003*(i%2))
        sheet(f'pt{i}',col_,17,16,lambda u,w:(*np.clip(mixc(P2,P3,w**1.2)*(.78+.26*(.5+.5*math.cos((2*u-1)*math.pi*7)))+abs(2*u-1)**6*.14,0,1),1))
    B=B0
if WHO=='tide':      # wrapped ivory silk rising to one shoulder, a turquoise sash of leaves, gold beads
    B0=B; B=bvh(['top']); ln=line
    def around(a,z_,lift):
        zq=min(z_,ln(a)-.006); dv=np.array([math.sin(a),-math.cos(a),0]); q=B.ray_cast(Vector(np.array([0,-.02,zq])+dv*.6),Vector(-dv)); r=np.linalg.norm(np.array(q[0])-[0,-.02,zq]) if q[0] else .12; return np.array([0,-.02,z_])+dv*(r+lift)
    TB=bvh(['top','body_nomask'])
    for i in range(12): a_=2*math.pi*i/12; petal(f'pb{i}',a_,.34,ln(a_)-.012-.010*math.cos(2*a_),.070,.010,.16,(P0,P1),.007)
    for off,r in((.004,.0046),(-.010,.0028)): balls(f'trim{off}',[q for q in [around(a,ln(a)+off,.0125) for a in np.linspace(-math.pi,math.pi,170 if off>0 else 220,endpoint=False)] if TB.find_nearest(Vector(q))[3]<.0165],r,gold)
    bp=get(O['body_nomask'].data.vertices); cx=[]
    for xa in(.165,.215): w_=np.abs(bp[:,0]+xa)<.012; cx.append(bp[w_].mean(0))      # a gold bangle high on the bare arm
    for g in(-1,1):
        m_=np.array([g*-1,1,1]); c0=cx[0]*m_; d_=(cx[1]-cx[0])*m_; d_/=np.linalg.norm(d_); e1=np.cross(d_,[0,1,0]); e1/=np.linalg.norm(e1); e2=np.cross(d_,e1)
        def ring(a,s_,lift): dv=e1*math.cos(a)+e2*math.sin(a); c=c0+d_*s_; q=B0.ray_cast(Vector(c),Vector(dv)); return c+dv*((min(q[3],.062) if q[0] else .045)+lift)
        for k_ in range(3 if g<0 else 0): balls(f'cufftrim{g}{k_}',[ring(a,.030+.009*k_,.003) for a in np.linspace(0,2*math.pi,44,endpoint=False)],.0036 if k_!=1 else .0048,gold)
    B=B0
    for k_,(z_,dp,r) in enumerate(((1.300,.028,.0040),(1.288,.046,.0032))): nk=[onto((.058+.009*k_)*math.sin(a),z_-dp*math.cos(a)) for a in np.linspace(-1.4,1.4,33+8*k_)]; balls(f'neck{k_}',[q for q in nk if q is not None],r,gold if k_ else pearl)
if WHO=='sun':       # wrapped silk rising to one shoulder, gold beads, a shell at the shoulder
    for off,r in((0,.0046),(-.012,.0030)): balls(f'trim{off}',run([around(a,line(a)+off,.006) for a in A]),r,gold)
    for i in range(5): petal(f'sh{i}',.95+.23*i,.22,line(.95+.23*i)+.004,.085,.030,.03,(P2,P3),.010)
    for k_,(z_,dp,r) in enumerate(((1.300,.030,.0050),(1.290,.046,.0036))): nk=[onto((.060+.008*k_)*math.sin(a),z_-dp*math.cos(a)) for a in np.linspace(-1.4,1.4,27+8*k_)]; balls(f'neck{k_}',[q for q in nk if q is not None],r,gold)
if WHO=='moon':      # two soft layers of sea-foam veil round the shoulders
    frill('f2',1.222,.120,.030,.9,(P0,P1)); frill('f1',1.244,.070,.026,0,(P2,P3)); balls('trim',run([around(a,line(a)+.004,.010) for a in A]),.0042,pearl)
    q=onto(0,1.268,.006); star(q,(0,-1,.25),.013,mat('silver',(.80,.82,.88),.2,metal=1),'pendant'); nk=[onto(.056*math.sin(a),1.300-.030*math.cos(a),.003) for a in np.linspace(-1.35,1.35,41)]; balls('neck',[q for q in nk if q is not None],.0024,pearl)
