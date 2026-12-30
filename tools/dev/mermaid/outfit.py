exec(open('/tmp/mw/common_sheet.py').read().replace(',m=fin)',',m=None)').replace('m,colr','m or fin,colr')); fin=mat('fin',rough=.32,coat=.3,attr='c',alpha=.99)
exec(open('/tmp/mw/common2.py').read()); pearl=mat('pearl',(.88,.84,.78),.18,coat=1,sss=.2); gold=mat('gold',(.90,.58,.22),.26,metal=1); NA=241
# neckline height by angle round the body (0 front)
line={'tide':lambda a:1.236+.030*math.sin(a),'coral':lambda a:1.232+.012*math.cos(2*a),'sun':lambda a:1.232+.034*math.sin(a),'moon':lambda a:1.240+.004*math.cos(2*a)}[WHO]
o=O['top']; keep(o,lambda c:c.z>.985 and c.z<line(math.atan2(c.x,-c.y))); p=get(o.data.vertices); a=np.arctan2(p[:,0],-p[:,1]); z=p[:,2]
sl={'tide':(150,0),'coral':(95,7),'sun':(150,-26*0-9),'moon':(0,34)}[WHO]; fold=np.sin(z*sl[0]+a*sl[1]+.6*np.sin(a*3)*(WHO!='moon')+(p[:,0]*120 if WHO in('sun','tide') else 0))*.5+.5; nn=np.empty(len(p)*3,np.float32); o.data.vertices.foreach_get('normal',nn); put(o.data.vertices,p+nn.reshape(-1,3)*((fold-.5)*.0035)[:,None])
C0,C1,P0,P1,P2,P3=[np.array(q) for q in {'tide':((.60,.50,.38),(.93,.86,.74),(.02,.20,.26),(.10,.55,.58),(.78,.66,.50),(1.,.95,.86)),'coral':((.02,.045,.17),(.06,.10,.30),(.55,.10,.07),(.95,.38,.22),(.90,.36,.24),(1.,.80,.62)),'sun':((.62,.17,.02),(.95,.48,.06),(.75,.24,.03),(1.,.62,.16),(.02,.22,.24),(.12,.55,.52)),'moon':((.20,.12,.34),(.50,.38,.66),(.34,.24,.52),(.82,.74,.92),(.58,.48,.74),(.96,.93,.97))}[WHO]]
tone=sm(1.05,1.25,z)[:,None]; color(o,'c',np.clip((C0*(1-tone)+C1*tone)*(.72+.38*fold[:,None]),0,1)); setmat(o,mat('silk',rough=.34,attr='c',coat=.2))
B=bvh(['body_nomask','head','top'])
def run(q):      # beads only where they really lie on the body, not across the gap to the arm
    q=np.array(q); return [p for p in q if abs(p[0])<.128]
A=np.linspace(-math.pi,math.pi,150,endpoint=False)
if WHO=='coral':
    B0=B; B=bvh(['top']); ln=line['coral'] if isinstance(line,dict) else line       # wrap the body alone; the arms get their own petals
    pts=get(O['top'].data.vertices); at_=np.arctan2(pts[:,0],-pts[:,1]-.02)
    def around(a,z_,lift):
        zq=min(z_,ln(a)-.006); dv=np.array([math.sin(a),-math.cos(a),0]); q=B.ray_cast(Vector(np.array([0,-.02,zq])+dv*.6),Vector(-dv)); r=np.linalg.norm(np.array(q[0])-[0,-.02,zq]) if q[0] else .12; return np.array([0,-.02,z_])+dv*(r+lift)
    n1,n2=13,13
    for i in range(n1): petal(f'pb{i}',2*math.pi*(i+.5)/n1,.30,1.216,.125,.018,.06,(P0,P1))
    for i in range(n2): petal(f'pt{i}',2*math.pi*i/n2,.29,1.240,.085,.022,.06,(P2,P3),.011)
    balls('trim',[around(a,ln(a)+.009,.0165) for a in np.linspace(-math.pi,math.pi,170,endpoint=False)],.0042,pearl)
    bp=get(O['body_nomask'].data.vertices)
    for g in(1,-1):          # a cuff of petals on each upper arm
        cx=[]
        for xa in(.165,.215): w_=np.abs(bp[:,0]*g-xa)<.012; cx.append(bp[w_].mean(0))
        c0=cx[0]; d_=cx[1]-cx[0]; d_/=np.linalg.norm(d_); e1=np.cross(d_,[0,1,0]); e1/=np.linalg.norm(e1); e2=np.cross(d_,e1)
        def ring(a,s_,lift,c0=c0,d_=d_,e1=e1,e2=e2):
            dv=e1*math.cos(a)+e2*math.sin(a); c=c0+d_*s_; q=B0.ray_cast(Vector(c),Vector(dv)); r=min(q[3],.062) if q[0] else .045; return c+dv*(r+lift)
        for tier,(m_,L_,fl,cs_) in enumerate(((9,.080,.016,(P0,P1)),(9,.055,.020,(P2,P3)))):
            for i in range(m_):
                a0=2*math.pi*(i+.5*tier)/m_
                def fn(u,w,a0=a0): k_=(2*u-1)*math.sin(math.pi*min(1,.30+.70*w))**.75 if w<1 else 0; return ring(a0+k_*.44,L_*w,.005+.004*tier+fl*w**1.6)
                def cf(u,w): r_=.5+.5*math.cos((2*u-1)*math.pi*7); return (*np.clip(mixc(cs_[0],cs_[1],w**1.2)*(.74+.30*r_)+abs(2*u-1)**6*.16,0,1),1-.22*w)
                sheet(f'cuff{g}{tier}{i}',fn,13,12,cf)
        balls(f'cufftrim{g}',[ring(a,-.002,.010) for a in np.linspace(0,2*math.pi,44,endpoint=False)],.0040,pearl)
    B=B0
    nk=[onto(.060*math.sin(a),1.292-.034*math.cos(a)) for a in np.linspace(-1.4,1.4,29)]; nk=[q for q in nk if q is not None]; balls('neck',nk,[.0044+.0016*math.cos(a) for a in np.linspace(-1.4,1.4,len(nk))],pearl)
    star(onto(0,1.256,.013)+[0,-.004,-.012],(0,-1,.15),.014,gold,'pendant')
    H_=bvh(['locks']); q=H_.ray_cast(Vector((.40,-.42,1.60)),Vector((-.72,.70,-.13)).normalized()); nrm=np.array([.62,-.76,.15]); c=np.array(q[0])+nrm*.004      # a sea flower with a pearl heart, pinned in her hair
    for k_,(r_,cc_) in enumerate(((.034,(.93,.70,.50)),(.024,(.98,.90,.78)))): star(c+nrm*.004*k_,nrm,r_,mat(f'flower{k_}',cc_,.5,sss=.1),f'flower{k_}',.6*k_)
    balls('flowerpearl',[c+nrm*.014],.0062,pearl,16)
if WHO=='tide':      # wrapped ivory silk rising to one shoulder, a turquoise sash of leaves, gold beads
    B0=B; B=bvh(['top']); ln=line
    def around(a,z_,lift):
        zq=min(z_,ln(a)-.006); dv=np.array([math.sin(a),-math.cos(a),0]); q=B.ray_cast(Vector(np.array([0,-.02,zq])+dv*.6),Vector(-dv)); r=np.linalg.norm(np.array(q[0])-[0,-.02,zq]) if q[0] else .12; return np.array([0,-.02,z_])+dv*(r+lift)
    for i in range(12): a_=2*math.pi*i/12; petal(f'pb{i}',a_,.34,ln(a_)-.012-.010*math.cos(2*a_),.070,.010,.16,(P0,P1),.007)
    for off,r in((.004,.0046),(-.010,.0028)): balls(f'trim{off}',[around(a,ln(a)+off,.0125) for a in np.linspace(-math.pi,math.pi,170 if off>0 else 220,endpoint=False) if math.sin(a)<.80],r,gold)
    bp=get(O['body_nomask'].data.vertices); cx=[]
    for xa in(.165,.215): w_=np.abs(bp[:,0]+xa)<.012; cx.append(bp[w_].mean(0))      # a gold bangle high on the bare arm
    for g in(-1,1):
        m_=np.array([g*-1,1,1]); c0=cx[0]*m_; d_=(cx[1]-cx[0])*m_; d_/=np.linalg.norm(d_); e1=np.cross(d_,[0,1,0]); e1/=np.linalg.norm(e1); e2=np.cross(d_,e1)
        def ring(a,s_,lift): dv=e1*math.cos(a)+e2*math.sin(a); c=c0+d_*s_; q=B0.ray_cast(Vector(c),Vector(dv)); return c+dv*((min(q[3],.062) if q[0] else .045)+lift)
        for k_ in range(3 if g<0 else 0): balls(f'cufftrim{g}{k_}',[ring(a,.030+.009*k_,.003) for a in np.linspace(0,2*math.pi,44,endpoint=False)],.0036 if k_!=1 else .0048,gold)
        if g>0:
            for tier in(0,1):
                for i in range(9):
                    a0=2*math.pi*(i+.5*tier)/9; L_=(.075,.050)[tier]; cs_=((P0,P1),(P2,P3))[tier]
                    def fn(u,w,a0=a0): k_=(2*u-1)*math.sin(math.pi*min(1,.30+.70*w))**.75 if w<1 else 0; return ring(a0+k_*.44,L_*w,.005+.004*tier+(.014+.004*tier)*w**1.6)
                    def cf(u,w): r_=.5+.5*math.cos((2*u-1)*math.pi*7); return (*np.clip(mixc(cs_[0],cs_[1],w**1.2)*(.74+.30*r_)+abs(2*u-1)**6*.16,0,1),1-.22*w)
                    sheet(f'cuff{g}{tier}{i}',fn,13,12,cf)
            balls('cufftrim9',[ring(a,-.002,.010) for a in np.linspace(0,2*math.pi,44,endpoint=False)],.0038,gold)
    B=B0
    for k_,(z_,dp,r) in enumerate(((1.300,.028,.0040),(1.288,.046,.0032))): nk=[onto((.058+.009*k_)*math.sin(a),z_-dp*math.cos(a)) for a in np.linspace(-1.4,1.4,33+8*k_)]; balls(f'neck{k_}',[q for q in nk if q is not None],r,gold if k_ else pearl)
if WHO=='sun':       # wrapped silk rising to one shoulder, gold beads, a shell at the shoulder
    for off,r in((0,.0046),(-.012,.0030)): balls(f'trim{off}',run([around(a,line(a)+off,.006) for a in A]),r,gold)
    for i in range(5): petal(f'sh{i}',.95+.23*i,.22,line(.95+.23*i)+.004,.085,.030,.03,(P2,P3),.010)
    for k_,(z_,dp,r) in enumerate(((1.300,.030,.0050),(1.290,.046,.0036))): nk=[onto((.060+.008*k_)*math.sin(a),z_-dp*math.cos(a)) for a in np.linspace(-1.4,1.4,27+8*k_)]; balls(f'neck{k_}',[q for q in nk if q is not None],r,gold)
if WHO=='moon':      # two soft layers of sea-foam veil round the shoulders
    frill('f2',1.222,.120,.030,.9,(P0,P1)); frill('f1',1.244,.070,.026,0,(P2,P3)); balls('trim',run([around(a,line(a)+.004,.010) for a in A]),.0042,pearl)
    q=onto(0,1.268,.006); star(q,(0,-1,.25),.013,mat('silver',(.80,.82,.88),.2,metal=1),'pendant'); nk=[onto(.056*math.sin(a),1.300-.030*math.cos(a),.003) for a in np.linspace(-1.35,1.35,41)]; balls('neck',[q for q in nk if q is not None],.0024,pearl)
