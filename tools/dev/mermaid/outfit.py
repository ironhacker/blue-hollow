exec(open('/tmp/mw/common_sheet.py').read().replace(',m=fin)',',m=None)').replace('m,colr','m or fin,colr')); fin=mat('fin',rough=.32,coat=.3,attr='c',alpha=.99)
exec(open('/tmp/mw/common2.py').read()); gold_=(.86,.44,.10) if WHO=='sun' else (.90,.58,.22); pearl=mat('pearl',(.88,.84,.78),.18,coat=1,sss=.2); gold=mat('gold',(.90,.58,.22),.26,metal=1); NA=241
# neckline height by angle round the body (0 front)
line={**{k:(lambda a:1.232+.012*math.cos(2*a)) for k in('tide','coral')},**{k:(lambda a:1.224+.020*math.cos(2*a)) for k in('sun','moon')},'_c':lambda a:1.232+.012*math.cos(2*a),}[WHO]
o=O['top']; keep(o,lambda c:c.z>.985 and c.z<line(math.atan2(c.x,-c.y))); p=get(o.data.vertices); a=np.arctan2(p[:,0],-p[:,1]); z=p[:,2]
sl={'tide':(150,0),'coral':(95,7),'sun':(150,-26*0-9),'moon':(0,34)}[WHO]; fold=np.sin(z*sl[0]+a*sl[1]+.6*np.sin(a*3)*(WHO!='moon')+(p[:,0]*120 if WHO in('sun','tide') else 0))*.5+.5; nn=np.empty(len(p)*3,np.float32); o.data.vertices.foreach_get('normal',nn); put(o.data.vertices,p+nn.reshape(-1,3)*((fold-.5)*.0035)[:,None])
C0,C1,P0,P1,P2,P3=[np.array(q) for q in {'tide':((.60,.50,.38),(.93,.86,.74),(.02,.20,.26),(.10,.55,.58),(.78,.66,.50),(1.,.95,.86)),'coral':((.42,.075,.055),(.60,.13,.09),(.52,.085,.065),(.93,.32,.23),(.60,.11,.085),(1.,.42,.31)),'sun':((.80,.21,.022),(.96,.36,.05),(.75,.24,.03),(1.,.62,.16),(.02,.22,.24),(.12,.55,.52)),'moon':((.30,.22,.55),(.55,.45,.80),(.40,.29,.74),(.90,.87,.97),(.58,.48,.74),(.96,.93,.97))}[WHO]]
tone=sm(1.05,1.25,z)[:,None]; color(o,'c',np.clip((C0*(1-tone)+C1*tone)*(.72+.38*fold[:,None]),0,1)); setmat(o,mat('silk',rough=.34,attr='c',coat=.2))
B=bvh(['body_nomask','head','top'])
def run(q):      # beads only where they really lie on the body, not across the gap to the arm
    q=np.array(q); return [p for p in q if abs(p[0])<.128]
A=np.linspace(-math.pi,math.pi,150,endpoint=False)
if WHO in('coral','moon'):      # overlapping coral petals from her waist up to a high collar, shoulders bare
    B0=B; B=bvh(['top']); ln=line
    def around(a,z_,lift):
        zq=min(z_,ln(a)-.006); dv=np.array([math.sin(a),-math.cos(a),0]); q=B.ray_cast(Vector(np.array([0,-.02,zq])+dv*.6),Vector(-dv)); r=np.linalg.norm(np.array(q[0])-[0,-.02,zq]) if q[0] else .12; return np.array([0,-.02,z_])+dv*(r+lift)
    hw=lambda z:np.interp(z,[1.215,1.24,1.27,1.30,1.322],[.124 if WHO=='coral' else .112,.110,.078,.056,.047])
    def bib(u,w): z=1.215+.107*w; q=B0.ray_cast(Vector(((2*u-1)*hw(z),-.6,z)),Vector((0,1,0))); return np.array(q[0])+np.array(q[1])*.0045
    sheet('bib',bib,9,7,lambda u,w:(*P0,1))
    for r_,z_ in enumerate((1.080,1.112,1.146,1.180,1.214)):      # from the waist up, every row over the one below
        MB=12 if WHO=='coral' else 9
        for i in range(MB):
            a_=2*math.pi*(i+.5*(r_%2))/MB
            if WHO=='moon' and r_>3 and abs(math.sin(a_))>.86: continue
            petal(f'pb{r_}{i}',a_,.33*12/MB,min(z_,ln(a_)-.002)-.010*math.cos(2*a_),.062,.007,0,(P0,P1),.0045+.0008*r_)
    def leaf(name,x0,z0,wd,L,lift,tw=0):      # a petal lying on her chest
        def fn(u,w): k_=(2*u-1)*math.sin(math.pi*min(1,.34+.66*w))**.8; x=x0+k_*wd+tw*w; z=z0-L*w; q=B0.ray_cast(Vector((x,-.6,z)),Vector((0,1,0))); return np.array(q[0])+np.array(q[1])*(lift+.006*w**1.5+.004*(1-k_*k_)*w)
        def cf(u,w): r_=.5+.5*math.cos((2*u-1)*math.pi*7); e_=abs(2*u-1)**6; return (*np.clip(mixc(P0,P1,w**1.2)*(.74+.30*r_)+e_*.16,0,1),1)
        sheet(name,fn,17,16,cf)
    for r_,(z_,xs) in enumerate(((1.236,(-.026,.026)),(1.250,(-.070,0,.070)),(1.262,(-.043,.043)),(1.292,(-.040,0,.040)),(1.316,(-.021,.021))) if WHO=='moon' else ((1.248,(-.084,-.050,-.017,.017,.050,.084)),(1.272,(-.062,-.031,0,.031,.062)),(1.296,(-.045,-.015,.015,.045)),(1.316,(-.028,0,.028)))):
        for i,x_ in enumerate(xs): leaf(f'pb9{r_}{i}',x_,z_,(.034,.041,.044,.028,.024)[r_] if WHO=='moon' else .024,(.066,.066,.066,.050,.044)[r_] if WHO=='moon' else .052,.0065+.0012*r_,x_*.12)
    nb=bvh(['body_nomask','head'])
    for i in range(9 if WHO=='coral' else 0):      # the collar: petals standing round her neck, open a little at the front
        a0=2*math.pi*(i+.5)/9
        def col_(u,w,a0=a0):
            k_=(2*u-1)*(1-.55*w**2.2); a=a0+k_*.46; z=1.306+.012*math.cos(a)*-1+.040*w*(1-.16*abs(k_)); dv=np.array([math.sin(a),-math.cos(a),0]); c=np.array([0,.012,1.318]); q=nb.ray_cast(Vector(c+dv*.12),Vector(-dv)); r=np.linalg.norm(np.array(q[0])-c) if q[0] else .05; return np.array([0,.012,z])+dv*(min(r,.066)+.005+.010*w+.003*(i%2))
        sheet(f'pt{i}',col_,17,16,lambda u,w:(*np.clip(mixc(P2,P3,w**1.2)*(.78+.26*(.5+.5*math.cos((2*u-1)*math.pi*7)))+abs(2*u-1)**6*.14,0,1),1))
    if WHO=='moon':      # a string of pearls with one large pearl
        B=bvh(['body_nomask','top','bib']+[q for q in O if q.startswith('pb')]); th=np.linspace(-1.5,1.5,23); at=lambda x,z,l:(lambda q:None if q is None else q+[0,-l,0])(onto(x,z,0)); pts=[(at(.060*math.sin(a),1.336-.044*math.cos(a),.005),.0052) for a in th]; PEARLS+=[q for q in pts if q[0] is not None]; PEARLS.append((at(0,1.281,.011),.0115))
        balls('neck0',[q for q,_ in PEARLS],[r for _,r in PEARLS],pearl)
    B=B0
if WHO in('tide','sun'):      # wrapped ivory cloth from her waist up, crossed over her chest and tied round her neck; turquoise leaves, gold beads, a gold band on one arm
    B0=B; IV0,IV1=(np.array([.62,.54,.43]),np.array([.95,.90,.80])) if WHO=='tide' else (np.array([.80,.20,.022]),np.array([1.,.36,.045]))
    cloth=lambda u,w:(*np.clip((IV0+(IV1-IV0)*(.5+.5*math.sin(u*19+1.4*math.sin(w*5)))**.7)*(.90+.10*math.sin(u*47))*(1-.35*abs(2*u-1)**8),0,1),1)
    hw=lambda z:np.interp(z,[1.215,1.24,1.27,1.29],[.130 if WHO=='tide' else .114,.118 if WHO=='tide' else .108,.078,.050])
    def bib(u,w): z=1.215+.065*w; q=B0.ray_cast(Vector(((2*u-1)*hw(z),-.6,z)),Vector((0,1,0))); return np.array(q[0])+np.array(q[1])*.0045
    sheet('bib',bib,9,7,cloth)
    BT=bvh(['body_nomask','top','head']); from scipy.ndimage import gaussian_filter as gf_
    def band(name,g,lift):      # a strip of cloth from one side of her chest, across the middle, up and round to the back of her neck: places as (angle round her, height)
        K=np.array([(-74,1.180),(-46,1.208),(-16,1.240),(16,1.266),(48,1.289),(86,1.308),(135,1.322),(184,1.326)],float); s=np.linspace(0,1,len(K)); W=np.linspace(0,1,49); pa=np.stack([gf_(np.interp(W,s,K[:,k]),2.,mode='nearest') for k in(0,1)],1); wd=np.interp(W,[0,.3,.6,1],[.034,.031,.021,.017]); U_=np.linspace(-1,1,17); G=np.zeros((49,17,2)); R=np.zeros((49,17))
        for i_ in range(49):
            r0=np.interp(pa[i_,1],[1.20,1.27,1.31],[.115,.085,.055]); d=np.gradient(pa,axis=0)[i_]*[math.radians(1)*r0,1]; d/=np.linalg.norm(d)
            for j_,u_ in enumerate(U_):
                a=math.radians(pa[i_,0])-d[1]*u_*wd[i_]/r0; z=pa[i_,1]+d[0]*u_*wd[i_]; G[i_,j_]=a,z; dv=np.array([math.sin(a),-math.cos(a),0]); cy=np.interp(z,[1.22,1.30],[-.02,.012]); q=BT.ray_cast(Vector(np.array([0,cy,z])+dv*np.interp(z,[1.24,1.30],[.30,.10])),Vector(-dv)); R[i_,j_]=min(np.linalg.norm(np.array(q[0])-[0,cy,z]) if q[0] else .06,np.interp(z,[1.24,1.30],[.16,.068]))
        from scipy.ndimage import maximum_filter; R=gf_(maximum_filter(R,(5,5),mode='nearest'),(1.6,1.6),mode='nearest')
        def fn(u,w): i_=int(round(w*48)); j_=int(round(u*16)); a,z=G[i_,j_]; dv=np.array([g*math.sin(a),-math.cos(a),0]); return np.array([0,np.interp(z,[1.22,1.30],[-.02,.012]),z])+dv*(R[i_,j_]+lift+.004*(1-(2*u-1)**2))
        sheet(name,fn,17,49,cloth)
    for g in(1,-1): band(f'pt{g}',g,.0075 if g>0 else .0115)
    def leafat(name,at,ang,wd,L,lift):      # a turquoise leaf lying flat on her, pointing `ang` round from straight up
        dx,dz=math.sin(ang),math.cos(ang)
        def fn(u,w): k_=(2*u-1)*math.sin(math.pi*min(1,.08+.92*w))**.8; x=at[0]+dx*L*w+dz*k_*wd; z=at[1]+dz*L*w-dx*k_*wd; q=B1.ray_cast(Vector((x,-.6,z)),Vector((0,1,0))); y=q[0][1] if q[0] else -.10; return np.array([x,y-lift-.010*w*(1-w)-.004*(1-k_*k_),z])
        def cf(u,w): r_=abs(math.sin((abs(2*u-1)*3.2+w*5)*math.pi))**8; m_=max(0,1-abs(2*u-1)/.10); return (*np.clip(mixc((.012,.20,.21),(.05,.50,.46),w*.8+.2)*(1-.20*r_)+m_*np.array([.40,.30,.10]),0,1),1)
        sheet(name,fn,17,16,cf)
    if WHO=='sun':
        def leafat(name,at,ang,wd,L,lift):      # a small fan of magenta coral
            dx,dz=math.sin(ang),math.cos(ang)
            def fn(u,w): k_=(2*u-1); an=ang+k_*.42; x=at[0]+math.sin(an)*L*w; z=at[1]+math.cos(an)*L*w; q=B1.ray_cast(Vector((x,-.6,z)),Vector((0,1,0))); y=q[0][1] if q[0] else -.10; return np.array([x,y-lift-.008*w,z])
            def cf(u,w): r_=abs(math.sin(u*math.pi*5))**3; return (*np.clip(mixc((.30,.010,.075),(.86,.10,.25),r_*.8+.2*w),0,1),1)
            sheet(name,fn,17,16,cf)
    B1=bvh(['top','bib']+[f'pt{g}' for g in(1,-1)])
    for i,(an,L) in enumerate(((10,.062),(68,.050),(125,.060),(178,.064),(232,.058),(300,.046)) if WHO=='tide' else ((95,.050),(140,.062),(185,.052))): leafat(f'pb{i}',(.016,1.236),math.radians(an),.013,L,.006)
    q=B1.ray_cast(Vector((.016,-.6,1.236)),Vector((0,1,0)))[0]; balls('trim9',[np.array(q)+[0,-.010,0]],.0125,gold)
    TB_=bvh(['top'])
    if WHO=='sun':      # gold beads along the crossed cloth, at her ears and in her hair
        gb=[]; B=B1
        for g in(1,-1):
            for w in np.linspace(.40,.98,12): x_,z_=np.interp(w,[.38,.7,1],[.016,.045,.058]),np.interp(w,[.38,.7,1],[1.236,1.272,1.312]); q=onto(g*x_ if g>0 else -(x_-.03 if w<.5 else x_-.004),z_,.006); gb+=[] if q is None else [(q,.0042)]
        for z_ in(1.216,1.200,1.184): q=onto(.014,z_,.008); gb+=[] if q is None else [(q,.0055)]
        for g in(1,-1): gb+=[(np.array([g*.122,-.022,1.425-.017*k_-.003*k_*k_]),(.0050,.0068,.0085)[k_]) for k_ in range(3)]
        gb+=[(skull(slerp(sph(208,34),sph(214,62),u_),.098+.012*math.sin(u_*3.1)),.0075+.003*(i_%3==1)) for i_,u_ in enumerate(np.linspace(0,1,8))]
        balls('neck1',[q for q,_ in gb],[r for _,r in gb],gold)
    for i,(a_,an) in enumerate(((.55,160),(.72,200),(.40,215),(-.62,165),(-.80,205),(-.45,150)) if WHO=='tide' else ((.62,165),(.80,200),(-.62,165),(-.80,200))):      # leaves hang from her belt at both hips
        dv=np.array([math.sin(a_),-math.cos(a_),0]); sd=np.array([math.cos(a_),math.sin(a_),0]); an=math.radians(an)
        def fn(u,w,dv=dv,sd=sd,an=an): k_=(2*u-1)*math.sin(math.pi*min(1,.08+.92*w))**.8; return np.array([0,-.02,1.030])+dv*(np.array([.112+.026*w,.094+.018*w,0])+.004*(1-k_*k_))+sd*(math.sin(an)*.075*w+math.cos(an)*k_*.016)+np.array([0,0,1])*(math.cos(an)*.080*w-math.sin(an)*k_*.016)
        sheet(f'pb8{i}',fn,17,16,lambda u,w:(0,0,0,1))
    bp=get(O['body_nomask'].data.vertices); cx=[bp[np.abs(bp[:,0]-xa)<.012].mean(0) for xa in(.165,.215)]; d_=(cx[1]-cx[0])/np.linalg.norm(cx[1]-cx[0]); e1=np.cross(d_,[0,1,0]); e1/=np.linalg.norm(e1); e2=np.cross(d_,e1); v=[]      # a gold band high on her left arm
    for s_,lf in((.026,.001),(.028,.005),(.046,.005),(.048,.001)):
        for a in np.linspace(0,2*math.pi,15): dv=e1*math.cos(a)+e2*math.sin(a); c=cx[0]+d_*s_; q=B0.ray_cast(Vector(c),Vector(dv)); v.append(c+dv*((min(q[3],.062) if q[0] else .045)+lf))
    mesh('cufftrim0',v,grid(4,15,False),gold)
if 0:       # wrapped silk rising to one shoulder, gold beads, a shell at the shoulder
    for off,r in((0,.0046),(-.012,.0030)): balls(f'trim{off}',run([around(a,line(a)+off,.006) for a in A]),r,gold)
    for i in range(5): petal(f'sh{i}',.95+.23*i,.22,line(.95+.23*i)+.004,.085,.030,.03,(P2,P3),.010)
    for k_,(z_,dp,r) in enumerate(((1.300,.030,.0050),(1.290,.046,.0036))): nk=[onto((.060+.008*k_)*math.sin(a),z_-dp*math.cos(a)) for a in np.linspace(-1.4,1.4,27+8*k_)]; balls(f'neck{k_}',[q for q in nk if q is not None],r,gold)
if 0:      # two soft layers of sea-foam veil round the shoulders
    frill('f2',1.222,.120,.030,.9,(P0,P1)); frill('f1',1.244,.070,.026,0,(P2,P3)); balls('trim',run([around(a,line(a)+.004,.010) for a in A]),.0042,pearl)
    q=onto(0,1.268,.006); star(q,(0,-1,.25),.013,mat('silver',(.80,.82,.88),.2,metal=1),'pendant'); nk=[onto(.056*math.sin(a),1.300-.030*math.cos(a),.003) for a in np.linspace(-1.35,1.35,41)]; balls('neck',[q for q in nk if q is not None],.0024,pearl)
