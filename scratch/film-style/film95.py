# the first 95 seconds of the place names film, as a paper world at night. One function per shot: it builds the set and returns st(t), which moves it.
#   python film95.py still 2,10.5,15.6 [width samples]      python film95.py draw PART OF     python film95.py finish PART OF
from night import *
import os
sm=lambda t,a,b:(lambda k:k*k*(3-2*k))(min(1,max(0,(t-a)/(b-a)))); lerp=lambda a,b,k:a+(b-a)*k; FPS=12
def P_(room=False):
    P=begin(); wd=world(hexc('#6a5138' if room else '#4a5a80'),.10 if room else .20); nt=bpy.context.scene.world.node_tree; bg=nt.nodes['Background']
    lp=nt.nodes.new('ShaderNodeLightPath'); b2=nt.nodes.new('ShaderNodeBackground'); b2.inputs[0].default_value=(*hexc('#120c08' if room else '#0c1120'),1); b2.inputs[1].default_value=.5; mx=nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(lp.outputs['Is Camera Ray'],mx.inputs[0]); nt.links.new(bg.outputs[0],mx.inputs[1]); nt.links.new(b2.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],[n for n in nt.nodes if n.type=='OUTPUT_WORLD'][0].inputs[0])
    P['fl']=mat('g','#4a392b' if room else '#59617a',rough=.92,bump=.10,bscale=1.2,spec=.1); P['am']=mat('am','#ffa11e',rough=.7,bump=.05); P['old']=mat('old','#e9b21c',rough=.6,bump=.05); return P
def ground(P,s=400): return sheet(box(-s,-s,s,s),P['fl'],T(0,0,-.02),th=0)
def look_(C,loc,tg,roll=0): C.location=loc; C.rotation_euler=((Vector(tg)-Vector(loc)).to_track_quat('-Z','Y').to_matrix()@Matrix.Rotation(roll,3,'Z')).to_euler()
def path(C,a,b,k): look_(C,[lerp(x,y,k) for x,y in zip(a[0],b[0])],[lerp(x,y,k) for x,y in zip(a[1],b[1])])
def kin(o,M,parent=None): o.matrix_world=M
def moon(p=900,tg=(0,3,0)): return area((-10,-6,9),tg,2.2,p,hexc('#b3c3ea')),area((9,-9,6),(0,0,0),2,70*p/900,(1,.8,.6))
def spot(loc,tg,power,deg=30,col=(1,.93,.8),blend=.5,r=.05):
    l=bpy.data.lights.new('sp','SPOT'); l.energy=power; l.color=col; l.spot_size=math.radians(deg); l.spot_blend=blend; l.shadow_soft_size=r; o=bpy.data.objects.new('sp',l); bpy.context.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(tg)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
H_=2.15; RW=5
# ---- 1 the gate falls shut, one window after the other goes dark
def tor():
    P=P_(); ground(P); lamps=village_(P,30); g=gate(P,h=H_+.1,rows=RW); fence(P,x1=15,h=H_,rows=RW); guard(P,x=-.9,y=-2.9); moon(); C=cam((1,-11,3),(0,1,1),34)
    def st(t):
        k=min(1,max(0,(t-.5)/4.0)); k=k*k*(1.9-.9*k); back=2.2*math.exp(-5*(t-4.5))*abs(math.sin(17*(t-4.5))) if t>4.5 else 0; swing(g,72*(1-k)+back)
        for i,l in enumerate(lamps): l.data.energy=30*(1-sm(t,*(lambda a:(a,a+.12))(5.2+((i*7)%10)*.27))) if i!=4 else 30
        s=.05*math.exp(-6*(t-4.5))*math.sin(62*(t-4.5)) if t>4.5 else 0; path(C,((2.6,-13.2,3.9),(.1,1.6,1.3)),((.5,-9.6,2.9),(.05,1.6,1.35)),sm(t,-1.5,9.5)); C.location.z+=s
    return st
# ---- 2 from above: a light for each of the 150 people, then the fence closes around them
RING=[(12.6*math.cos(a)*(1+.06*math.sin(3*a)),8.35+8.9*math.sin(a)*(1+.05*math.cos(2*a))) for a in np.linspace(-math.pi/2+.18,1.5*math.pi-.18,43)]
def menschen():
    P=P_(); ground(P); village_(P,16); segs=[]; C=cam((0,-14,18),(0,5,0),34); wat=mat('wat','#2a4270',rough=.25,spec=.6,bump=.25,bscale=.35); wv=mat('wv','#7f98cc',rough=.8)
    riv=LineString([(-80,34),(-44,20),(-22,19.5),(0,22),(18,20.5),(36,12),(52,-10),(70,-24)]).buffer(1); riv=LineString(smooth([(-90,42),(-46,25),(-22,23.5),(0,25),(18,23.5),(36,15),(52,-7),(80,-34)],8,False)).buffer(4.6); sheet(riv,wat,T(0,0,.0),th=.02)
    r=random.Random(4); line=LineString(smooth([(-90,42),(-46,25),(-22,23.5),(0,25),(18,23.5),(36,15),(52,-7),(80,-34)],8,False)); strips=[]
    for i in range(70):
        d=r.uniform(20,150); o=r.uniform(-3.8,3.8); L=r.uniform(1.2,3.4); a=line.interpolate(d); b=line.interpolate(d+.1); an=math.atan2(b.y-a.y,b.x-a.x); strips.append((sheet(box(-L/2,-.045,L/2,.045),wv,th=.01),a.x-math.sin(an)*o,a.y+math.cos(an)*o,an,r.random()))
    for (x0,y0),(x1,y1) in zip(RING,RING[1:]):
        L=math.hypot(x1-x0,y1-y0); a=math.atan2(y1-y0,x1-x0); e=empty(); base_=T(x0,y0,0)@Matrix.Rotation(a,4,'Z')
        for k in range(RW): sheet(box(0,-.075,L,.075),P['w'],T(0,-.04,.22+k*(H_-.32)/(RW-1))@UP,th=.012,parent=e)
        sheet(box(-.05,0,.05,H_+.15),P['k'],UP.copy(),th=.07,parent=e); segs.append((e,base_))
    e=gate(P,h=H_+.1,rows=RW); swing(e,0)
    for s in(-1,1):
        x0=1.7*s; x1,y1=(RING[0] if s>0 else RING[-1]); 
        for k in range(RW): sheet(box(min(x0,x1),-.075,max(x0,x1),.075),P['w'],T(0,-.04,.22+k*(H_-.32)/(RW-1))@UP,th=.012)
    moon(1500,(0,5,0)); sun((50,0,-52),.7,(.66,.77,1),1.5); pts=[]
    while len(pts)<150:
        a=r.uniform(0,2*math.pi); d=math.sqrt(r.random()); x,y=10.4*d*math.cos(a),8.2+6.7*d*math.sin(a)
        if all(math.hypot(x-u,y-v)>1.45 for u,v,_ in POS) and all(math.hypot(x-u,y-v)>.42 for u,v in pts): pts.append((x,y))
    pts=np.array(pts); order=np.argsort(np.random.RandomState(3).rand(150))/150
    def st(t):
        path(C,((-3,-13,12.5),(0,6.4,0)),((3,-14.5,20),(0,8.4,0)),sm(t,7.6,14.6))
        for i,(e,b) in enumerate(segs):
            q=i if i<21 else 41-i; f=sm(t,11.5+q*.085,11.5+q*.085+.34); e.matrix_world=T(0,0,9*(1-f)**1.6 if f<1 else 0)@b; [setattr(c,'hide_render',f<=0) for c in e.children]
        for o,x,y,an,ph in strips: k=((t*.35+ph)%1); o.matrix_world=T(x+math.cos(an)*k*2.2,y+math.sin(an)*k*2.2,.03)@Matrix.Rotation(an,4,'Z')@Matrix.Diagonal((max(.02,math.sin(math.pi*k)),1,1,1))
    def lit_(t,C,W,H):
        x,y,z,k=project(C,np.c_[pts,np.full(150,.35)],W,H); a=np.clip((t-9.0-order*2.2)/.35,0,1); return [(lights(x,y,np.full(150,.085)*k/z,1.5*a*(1+.8*np.exp(-((t-9.2-order*2.2)/.2)**2)),W,H),'#ffd9a0',1.4)]
    st.lights=lit_; st.words=[('Szenen gezeichnet, nicht nach Fotos',9.4,13.4,.040,.945,.024,(190,202,226),'l')]; return st
# ---- 3 at the shut gate: a torch on an identity card, then into our eyes
def ausweis():
    P=P_(); ground(P); village_(P,22); g=gate(P,h=H_+.1,rows=RW); swing(g,0); fence(P,x1=15,h=H_,rows=RW); moon(520)
    of=person('officer',3); sheet(affinity.scale(of,1.12,1.12,origin=(0,0)),P['k'],T(-1.25,-1.6,0)@R('Z',24)@UP,th=.03); arm=lambda x0,y0,x1,y1,w=.055:LineString([(x0,y0),(x1,y1)]).buffer(w)
    sheet(arm(.1,1.42,.62,1.33,.06),P['k'],T(-1.25,-1.64,0)@R('Z',24)@UP,th=.03); hand=(-.62,-1.42,1.36); cubeobj((.2,.07,.07),T(*hand),P['k'])
    sheet(unary_union([person('jacket',4),arm(-.2,1.25,-.56,1.2)]),P['w'],T(.95,-1.5,0)@R('Z',-20)@UP,th=.03); card=sheet(box(-.16,-.11,.16,.11),P['sheet'],T(.36,-1.42,1.27)@R('Z',-14)@UP,th=.008); cr=mat('dk','#4b4a48'); P['sheet'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=.06
    for i,(a,b,c,d) in enumerate([(-.135,-.07,-.05,.075),(-.02,.045,.13,.06),(-.02,.005,.10,.02),(-.02,-.035,.12,-.02)]): sheet(box(a,b,c,d),cr,T(.36,-1.432,1.27)@R('Z',-14)@UP,th=.002)
    s=spot((-.52,-1.44,1.36),(.5,-1.5,1.28),170,46,blend=.7); C=cam((.2,-7,1.7),(0,0,1.3),50)
    def st(t):
        path(C,((-.4,-6.6,1.75),(-.05,-1.4,1.22)),((.35,-5.0,1.55),(.02,-1.4,1.27)),sm(t,13.6,18)); u=sm(t,16.25,16.75); a=Vector((.5,-1.5,1.28)).lerp(Vector(C.location),u)+Vector((0,0,.03*math.sin(t*5)*(1-u))); s.rotation_euler=(a-s.location).to_track_quat('-Z','Y').to_euler(); s.data.energy=170*sm(t,14.25,14.5)
    def lit_(t,C,W,H):
        u=sm(t,16.3,16.8); f=sm(t,16.75,17.45); x,y,z,k=project(C,np.array([[-.5,-1.46,1.36]]),W,H); L=lights(x,y,np.array([4+16*u])*W/1344,np.array([.5+2.6*u])*sm(t,14.2,14.4),W,H)
        if f>0: yy,xx=np.mgrid[0:H,0:W]; L=L+1.1*f*np.exp(-np.hypot(xx-x[0],yy-y[0])/(W*(.05+.16*f)))
        return [(L,'#fff0d2',2.2)]
    st.lights=lit_; return st
# ---- 4 the date, letter by letter, then people on their way to a lit door
def datum():
    P=P_(); ground(P); s='8. November 1989'; f=IF.truetype(F+'elite.ttf',100); x=-f.getlength(s)/200; ob=[]
    P['w'].node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=0
    for i,c in enumerate(s):
        L=f.getlength(c)/100
        if c!=' ': ob.append((i,text(c,'elite',1.0,P['w'],T(x+L/2,0,0)@UP,ext=.035)))
        x+=L
    area((-6,-6,6),(0,0,.3),1.2,560,hexc('#b9ccff')); area((3,-5,3),(1,0,.3),.5,130,(1,.84,.62)); C=cam((0,-9,1.6),(0,0,.4),34)
    def st(t):
        n=(t-18.0)/1.5*len(s)
        for i,o in ob: o.hide_render=n<i; k=min(1,max(0,(n-i)/1.4)); o.matrix_world=T(o.matrix_world.translation.x,0,0)@R('X',90-70*(1-k)**2)
        path(C,((-.5,-10.4,1.9),(0,0,.42)),((.1,-9.4,1.6),(0,0,.42)),sm(t,17.4,20.4))
    return st
def tuer():
    P=P_(); ground(P); r=random.Random(9); W_=mat('wall','#b9b3a6',rough=.9,trans=.05,bump=.12,bscale=5); wl=box(1.6,0,14,3.4).difference(box(3.1,0,4.3,2.15)); wins=[box(x,1.0,x+.8,2.0) for x in(6.2,8.2,10.2)]
    sheet(wl.difference(unary_union([w.difference(unary_union([box(w.bounds[0]+.37,1,w.bounds[0]+.43,2),box(w.bounds[0],1.5,w.bounds[2],1.55)])) for w in wins])),W_,UP.copy(),th=.05); sheet(box(0,0,6,3.4),W_,T(1.6,0,0)@R('Z',90)@UP,th=.05); sheet(box(1.2,-.4,14.4,3.6),P['w2'],T(0,0,3.35)@R('X',38),th=.04)
    wa=mat('warm','#ffcf8c',emit=(1,.62,.28),est=1.1); sheet(box(1.7,0,14,3.4),wa,T(0,3.2,0)@UP,th=0); point((3.7,1.5,1.7),420,(1,.72,.4),.18); point((8.6,1.5,1.9),120,(1,.72,.4),.18); moon(700,(0,-2,0)); ps=[]
    for i in range(14):
        kd=r.choice(['man','woman','jacket']); ps.append((sheet(person(kd,i*3+1 if kd!='woman' else i),P['k'] if False else (P['w'] if i%2 else P['w2']),th=.03),i,r.uniform(-.35,.35),r.random()))
    C=cam((1.5,-9.5,2.3),(1.2,0,1.2),34)
    def st(t):
        s=t-19.6
        for o,i,dy,ph in ps:
            d=s*1.32+1.6-i*.72+ph*.3; x=-1.6+d*.92 if d<5.3 else 3.28+(d-5.3)*.3; y=-1.75+dy-max(0,d-3.9)*.35 if False else -1.7+dy+max(0,d-3.4)*.78; hop=abs(math.sin((s*2.1+ph*3)*math.pi)); o.hide_render=y>.9; o.matrix_world=T(x,min(y,1.2),.05*hop)@R('Z',28*sm(d,3.0,5))@R('Y',5*math.sin((s*2.1+ph*3)*math.pi))@UP
        path(C,((-.4,-10.2,2.5),(.6,0,1.25)),((2.4,-7.8,2.0),(2.5,0,1.25)),sm(t,18.8,26.6))
    return st
# ---- 5 to 8 the room: ninety people, two officers, a sheet of paper, one man with a name
def saal(who):
    P=P_(True); ground(P); wl=mat('wl','#54402f',rough=.95,bump=.12,bscale=1.5); sheet(box(-30,0,30,12),wl,T(0,7.2,0)@UP,th=0); r=random.Random(5); lamp=(0,2.7,4.15); objs=[]; n=0
    paper_=P['sheet']; paper_.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value=.55
    for row in range(6):
        for i in range(15):
            n+=1; x=(i-7)*.84+(row%2)*.42-.2+r.uniform(-.07,.07); y=-2.9+row*.86; kd=r.choice(['man','woman','jacket','woman']); s=r.uniform(.96,1.06)
            if n==90 : continue
            objs.append((sheet(person(kd,n*3+1 if kd!='woman' else n),P['w'] if n%2 else P['w2'],th=.02),x,y,-.42+r.uniform(-.05,.05),r.uniform(-9,9),r.random()*6.3))
    LP=point(lamp,520,(1,.76,.5),.12); sh=sheet(Point(0,0).buffer(.62,40),mat('shade','#1c130c'),T(0,2.7,4.45),th=.03); bu=sheet(Point(0,0).buffer(.40,32),mat('bulb','#ffe9c0',emit=(1,.8,.5),est=5),T(0,2.7,4.41),th=.01); bpy.data.objects[bu.name].visible_shadow=False; cubeobj((.03,.03,5),T(0,2.7,7),P['k']); fill=area((-4,-8,5),(0,1,1),2,45,(.75,.85,1)); C=cam((0,-7,2.5),(0,3,1.4),38)
    of=[sheet(affinity.scale(person('officer',k+2),1.42,1.42,origin=(0,0)),P['k'],T(0,0,-50)@UP,th=.04) for k in(0,1)] if who!='saal' else []
    man=None
    if who=='mann': man=sheet(affinity.scale(unary_union([person('jacket',4),Polygon([(.18,1.36),(.62,1.62),(.68,1.52),(.27,1.1)]).buffer(.03)]),1.14,1.14,origin=(0,0)),P['am'],T(-.15,3.0,.25)@UP,th=.03)
    bl=sheet(box(-.30,-.42,.30,.42),paper_,T(0,0,-50),th=.008); lines=[sheet(box(-.22,.27-.075*j,(.22 if j%3 else .1),.285-.075*j),mat('ln%d'%j,'#6d6250'),T(0,0,-50),th=.002) for j in range(8)]
    arms=[(sheet(LineString([(0,-.5),(.03,.28)]).buffer(.052),P['w'] if j%2 else P['w2'],T(0,0,-50),th=.02),x) for j,x in enumerate((1.75,.58,-.58,-1.75))] if who=='blatt' else []
    def put(M):
        bl.matrix_world=M
        for l in lines: l.matrix_world=M@T(0,0,.007)
    def st(t):
        for o,x,y,z,a,ph in objs: o.matrix_world=T(x,y,z+.012*math.sin(t*1.7+ph))@R('Z',a+2.2*math.sin(t*.9+ph*2))@R('Y',1.1*math.sin(t*1.1+ph))@UP
        sw=.22*math.sin((t-25.7)*1.15)*math.exp(-.06*(t-25.7)); LP.location.x=sw; sh.location.x=bu.location.x=sw
        if who=='saal': path(C,((-2.6,-10.2,3.3),(0,2.4,1.9)),((-.6,-8.6,2.7),(0,2.8,1.95)),sm(t,25,30))
        if who=='offizier':
            a=sm(t,28.9,29.9); b=sm(t,32.3,33.3); of[0].matrix_world=T(lerp(-7,-1.55,a),-3.9,-.35)@R('Z',8)@R('Y',3*math.sin(9*a)*(1-a))@UP; of[1].matrix_world=T(lerp(7,1.75,b),-4.3,-.35)@R('Z',-8)@R('Y',3*math.sin(9*b)*(1-b))@UP; path(C,((-.9,-9.2,1.35),(-.2,2,1.72)),((.5,-8.3,1.25),(.15,2,1.75)),sm(t,28.6,36.6))
        if who=='blatt':
            k=(t-36.2)/2.5; x=lerp(1.75,-1.75,sm(t,36.3,38.6)); hop=abs(math.sin(k*3*math.pi)); [o.__setattr__('matrix_world',T(ax,-1.04,lerp(.55,1.20,max(0,1-abs(x-ax)/.62)**.6))@R('Y',(x-ax)*32)@UP) for o,ax in arms]; put(T(x,-1.0,1.70+.20*hop)@R('Z',6)@UP@R('Z',12*math.sin(k*3*math.pi))); path(C,((.9,-5.2,2.15),(.6,.4,1.62)),((-.5,-4.7,2.05),(-.5,.4,1.62)),sm(t,35.8,39))
            for q,s in((0,-1),(1,1)): of[q].matrix_world=T(0,0,-50)
        if who=='mann':
            put(T(.60,2.9,2.13+.02*math.sin(t*2))@UP@R('Z',-7+1.5*math.sin(t*1.6))); 
            for q,x in((0,-3.1),(1,3.1)): of[q].matrix_world=T(x,3.6,0)@UP
            path(C,((-1.4,-6.4,2.5),(.05,3,1.55)),((-.35,-3.6,2.0),(.12,3,1.72)),sm(t,38.2,46.2))
    if who=='mann': st.words=[('Hans Rasenberger',39.2,44.4,.050,.885,.050,(255,255,255),'l')]
    return st
# ---- 9 a calendar page that has not been torn off yet: the 8th was a Wednesday
def kalender():
    P=P_(True); sheet(box(-12,-8,12,8),mat('wl','#54402f',rough=.95,bump=.12,bscale=1.5),T(0,.08,0)@UP,th=0); sheet(box(-1.12,-1.45,1.12,1.45),mat('bd','#33241a',rough=.8),T(0,.03,0)@UP,th=.05); sheet(box(-1.02,1.12,1.02,1.38),mat('rd','#8b2f24',rough=.8),T(0,-.02,0)@UP,th=.04); ink=mat('ink','#241f1a')
    from PIL import ImageDraw
    def page(n,d):
        im=Image.new('RGB',(1000,1200),(238,228,206)); D_=ImageDraw.Draw(im); f=lambda s:IF.truetype(F+'barlow.ttf',s); D_.text((500,150),'November',font=f(125),fill=(38,33,28),anchor='mm'); D_.text((500,600),n,font=f(720),fill=(38,33,28),anchor='mm'); D_.text((500,1080),d,font=f(108),fill=(38,33,28),anchor='mm'); fn=f'/tmp/w/f/kal{n}.png'; im.save(fn); return mat('p'+n,img=fn,rough=.85)
    p9,p8=page('9','Donnerstag'),page('8','Mittwoch'); quadmesh('p9',[[(-1,-.03,-1.33),(1,-.03,-1.33),(1,-.03,1.12),(-1,-.03,1.12)]],[[(0,0),(1,0),(1,1),(0,1)]],p9); N=40; q=[[(-1,-.05,0)]*4]*N
    o=quadmesh('p8',[[(-1,-.05,i),(1,-.05,i),(1,-.05,i+1),(-1,-.05,i+1)] for i in range(N)],[[(0,1-(i+0)/N),(1,1-(i+0)/N),(1,1-(i+1)/N),(0,1-(i+1)/N)] for i in range(N)],p8)
    area((-3.4,-3.6,3.6),(0,0,.1),.5,210,(1,.80,.55)); area((3,-5,1),(0,0,0),2,16,(.7,.8,1)); C=cam((0,-6,0),(0,0,0),50)
    def st(t):
        lift=sm(t,50.25,51.95); flut=.06+.05*math.sin(t*4.2)*sm(t,45,46); L=2.45; cur=0; y,z=-.05,1.12; pr=[(y,z)]
        for i in range(N):   # the page bends away from the wall, from its lower end upwards
            u=(i+.5)/N; cur=(flut*u**3+lift*2.7*max(0,min(1,(u-1+1.6*lift)/.8)))*1.0; y-=math.sin(cur)*L/N; z-=math.cos(cur)*L/N; pr.append((y,z))
        for i in range(N):
            for j,(s,k) in enumerate(((-1,i),(1,i),(1,i+1),(-1,i+1))): o.data.vertices[4*i+j].co=(s,pr[k][0],pr[k][1])
        o.data.update(); path(C,((.9,-7.6,.35),(0,0,-.08)),((.2,-5.4,.1),(0,0,-.08)),sm(t,44.6,52.4))
    return st
# ---- 10 headlights find the sign
def fahrt():
    P=P_(); ground(P); road=mat('rd2','#3a4157',rough=.9,bump=.1,bscale=2); sheet(box(-2.3,-90,2.3,60),road,T(0,0,.0),th=.02)
    for i in range(26): sheet(box(-.06,0,.06,1.5),P['w'],T(-.05,-84+i*4.2,.02),th=.01)
    r=random.Random(3); tr=mat('tr','#3d4a63',rough=.95); 
    for i in range(24):
        s=1 if i%2 else -1; y=-80+i*4.4; h=r.uniform(3.8,5.6); x=s*r.uniform(4.6,6.6)
        if s>0 and y>-9: x+=5
        sheet(unary_union([box(-.09,0,.09,h*.5),affinity.scale(Point(0,h*.66).buffer(1),h*.21,h*.36,origin=(0,h*.66))]),tr,T(x,y,0)@R('Z',r.uniform(-14,14))@UP,th=.03)
    for i,(x,y,a) in enumerate(POS): house(P,T(x*1.5-3.0,y*1.3+14,0)@R('Z',a),*village(16,5)[i],i,22)
    sign(P,'Rüterberg',T(3.4,0,0)@R('Z',6),h=.62,pole=1.55); moon(260,(0,0,0)); sun((60,0,-50),.12,(.66,.77,1)); hl=[spot((0,0,0),(0,1,0),2600,38,(1,.92,.76),.8,.08) for _ in(0,1)]; C=cam((1,-70,1.5),(1,0,1.4),40)
    def st(t):
        s=min(1,max(0,(t-51.6)/8.2)); k=1-(1-s)**2.3; y=lerp(-74,-5.0,k); a=sm(t,55.5,59.8); C.location=(lerp(1.0,1.9,a),y,lerp(1.35,1.6,a)+.015*math.sin(t*9)*(1-a)); tg=Vector((lerp(1.3,3.35,a),y+20 if a<=0 else lerp(y+20,0,a),lerp(1.25,1.82,a))); C.rotation_euler=(tg-C.location).to_track_quat('-Z','Y').to_euler()
        for q,l in zip((-.7,.7),hl): l.location=(C.location.x+q,y-.6,.8); l.rotation_euler=(Vector((lerp(1.0,2.6,a)+q*.5,y+24 if a<.5 else y+15,lerp(.5,1.6,a)))-l.location).to_track_quat('-Z','Y').to_euler(); l.data.energy=lerp(2600,420,a)
    return st
# ---- 11 behind the name an older one, whose letters fall out
def darunter():
    P=P_(); w,h=3.5,.92; sh=box(-w/2+.09,-h/2+.09,w/2-.09,h/2-.09).buffer(.09); rim=sh.buffer(-.05).difference(sh.buffer(-.085)); f=IF.truetype(F+'barlow.ttf',100); bk=mat('bk','#c3b89f',rough=1)
    sheet(box(-400,-400,400,400),P['fl'],T(0,0,-2.3),th=0)
    for i,(x,y,a) in enumerate(POS): house(P,T(x*1.7+1,y*1.3+8,-2.3)@R('Z',a),*village(16,5)[i],i,22)
    cubeobj((.09,.09,2.6),T(0,.12,-1.05),P['k'])
    e=empty(); sheet(sh,P['old'],UP.copy(),th=.02,parent=e); sheet(rim,P['k'],T(0,-.012,0)@UP,th=.002,parent=e); text('Rüterberg','barlow',.66,P['k'],T(0,-.013,-.22)@UP,ext=.001,parent=e)
    # the older plate: every letter is a hole with its own paper letter in it
    s='Wendisch Wehningen'; sz=.47; AD=.80; tot=f.getlength(s)/100*sz*AD; x=-tot/2; import bmesh; let=[]; hol=[]
    pl=sheet(sh,P['w2'],T(0,.05,0)@UP,th=.02); sheet(rim,P['k'],T(0,.038,0)@UP,th=.002); r=random.Random(2)
    for c in s:
        L=f.getlength(c)/100*sz*AD
        if c!=' ': let.append((text(c,'barlow',sz,P['k'],ext=.004),x+L/2,r.random(),r.uniform(-1,1))); hol.append(text(c,'barlow',sz,bk,T(x+L/2,.0385,-.15)@UP,ext=.0005))
        x+=L
    area((-3.4,-4.2,3.2),(0,0,0),.6,190,(1,.86,.62)); area((3,-4,-.5),(0,0,0),2,24,hexc('#b3c3ea')); moon(200); C=cam((0,-5,0),(0,0,0),45)
    def st(t):
        op=sm(t,64.9,65.9)*(1-sm(t,71.2,72.2)); wob=3*math.sin((t-65.9)*7)*math.exp(-2.5*(t-65.9)) if t>65.9 else 0; e.matrix_world=T(0,0,-h/2)@R('X',(168*op+(wob if op>.99 else 0)))@T(0,0,h/2)
        for (o,x,q,v),hh in zip(let,hol):
            d=max(0,t-68.75-q*1.1); hh.hide_render=d<=0; z=max(-2.27,-.15-.5*6.5*d*d); o.hide_render=False; o.matrix_world=T(x+v*.25*d,.036-.8*min(d,.35),z)@R('X',90+60*v*d)@R('Z',90*v*d)
        path(C,((-.75,-5.6,.05),(0,0,-.06)),((.5,-4.5,.28),(0,0,-.14)),sm(t,58.6,73.6))
    return st
# ---- 12 thousands of names in the dark, and they go out
NAMED=['Dobristroh','Byhleguhre','Bluno','Nowawes','Wendischluppa','Saultitz','Wiesa','Güntheritz','Rackwitz','Horka','Goyatz','Zschorno']
def tausende():
    P=P_(); ground(P,900); r=random.Random(8); sg=[]; rs=np.random.RandomState(6); outf=lambda o:75.4+8.6*(1-(1-o)**1.7); spots=[(-1.7,1.2),(1.9,2.6),(-3.6,4.2),(4.6,5.0),(.4,5.6),(-6.6,7.4),(2.9,8.4),(-2.6,9.0),(7.6,9.6),(.6,11.6),(-5.6,12.4),(5.0,13.0)]
    for i,(n,(x,y)) in enumerate(zip(NAMED,spots)):
        L=IF.truetype(F+'barlow.ttf',100).getlength(n)/100*.42*.72+.3; m=mat('y%d'%i,'#f0b41a',rough=.65,emit=(1,.55,.07),est=.10); s_=box(-L/2+.05,.05,L/2-.05,.37).buffer(.05); M=T(x,y,0)@R('Z',r.uniform(-12,12)); sheet(s_,m,M@T(0,0,1.0)@UP,th=.02); sheet(s_.buffer(-.025).difference(s_.buffer(-.042)),P['k'],M@T(0,-.012,1.0)@UP,th=.002); text(n,'barlow',.30,P['k'],M@T(0,-.013,1.113)@UP,ext=.001); cubeobj((.05,.05,1.2),M@T(0,.04,.6),P['k'])
        sg.append((m,outf(.06+.78*(((i*5)%12)/12)),point(M@Vector((0,-.5,1.35)),9,(1,.7,.3),.1),M@Vector((0,-.1,1.2)),L))
    moon(300,(0,5,0)); C=cam((0,-6,2),(0,6,1),34); N=2600; Q=np.c_[rs.uniform(-1,1,N),rs.rand(N)]; Y=6+190*Q[:,1]**1.5; X=Q[:,0]*(9+Y*.72); keep=np.array([min(math.hypot(a-x,b-y) for x,y in spots)>1.5 for a,b in zip(X,Y)]); XY=np.c_[X,Y,np.full(N,.9)][keep]; tO=np.array([outf(.1+.9*math.sqrt(a)) for a in rs.rand(len(XY))]); va=rs.lognormal(0,.3,len(XY))
    fl=lambda t,o:1 if t<o else ([.2,.9,.4,.05][int((t-o)/.07)] if t<o+.28 else 0)
    def st(t):
        for m,o,l,_,_w in sg: a=fl(t,o); b=m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Strength'].default_value=.10*a; l.data.energy=4.5*a; b.inputs['Base Color'].default_value=(*[lerp(u,v,a) for u,v in zip(hexc('#39415a'),hexc('#f0b41a'))],1)
        path(C,((-.3,-3.6,1.5),(0,8,1.2)),((.6,-11.5,7.4),(0,16,0)),sm(t,72.4,83.5))
    def lit_(t,C,W,H):
        x,y,z,k=project(C,XY,W,H); a=np.array([fl(t,o) for o in tO]); s=np.maximum(.045*k/np.maximum(z,.1),.62*W/1344); far=np.clip(22/np.maximum(z,1),.22,1); hid=np.ones(len(x))
        for *_,v,wd in sg:   # a light behind a sign stays behind it
            X_,Y_,Z_,_k=project(C,np.array([v[:]]),W,H); u=k/Z_[0]; hid[(z>Z_[0])&(np.abs(x-X_[0])<u*(wd/2+.06))&(np.abs(y-Y_[0])<u*.27)]=0
        L=lights(x,y,s,(z>.5)*1.3*a*va*far*hid,W,H); return [(L,'#ffa632',1.5)]
    st.lights=lit_; return st
# ---- 13 one sign alone, the question, silence, the title
def frage():
    P=P_(); ground(P); m=mat('ya','#f0b41a',rough=.65,emit=(1,.55,.07),est=.16); s_=box(-1.15,-.3,1.15,.3).buffer(.07); sheet(s_,m,T(0,0,1.9)@UP,th=.03); sheet(s_.buffer(-.035).difference(s_.buffer(-.06)),P['k'],T(0,-.017,1.9)@UP,th=.002); cubeobj((.07,.07,1.9),T(0,.05,.95),P['k']); l=point((0,-1.0,2.3),46,(1,.7,.3),.15); moon(260); C=cam((0,-8,1.8),(0,0,1.7),40)
    def st(t):
        a=[.3,.9,.5][int((t-85.4)*9)] if 0<=t-85.4<.33 else 1; a*=1 if t<90.1 else [.2,.9,.1,.6,0][min(4,int((t-90.1)*9))]; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Emission Strength'].default_value=.16*a; b.inputs['Base Color'].default_value=(*[lerp(u,v,a) for u,v in zip(hexc('#39415a'),hexc('#f0b41a'))],1); l.data.energy=20*a
        path(C,((-.8,-9.2,1.7),(0,0,1.62)),((0,-6.2,1.8),(0,0,1.75)),sm(t,84.6,91))
    st.words=[('Warum heißt dein Ort so?',91.0,96,.5,.5,.125,(255,180,60),'glow')]; return st
CUTS=[(0,tor),(8.5,menschen),(14.15,ausweis),(17.6,datum),(19.64,tuer),(25.75,lambda:saal('saal')),(28.95,lambda:saal('offizier')),(36.1,lambda:saal('blatt')),(38.7,lambda:saal('mann')),(45.3,kalender),(51.85,fahrt),(59.6,darunter),(72.95,tausende),(85.4,frage),(95.6,None)]
def finish(fn,t,st,C,out,W=1920,H=1080):
    B=load(fn); 
    if B.shape[1]!=W: B=srgb2lin(np.asarray(Image.open(fn).convert('RGB').resize((W,H),3))/255.)
    lu=B.mean(2,keepdims=True)*.5+B.max(2,keepdims=True)*.5; hi=B*np.maximum(lu-.40,0)/np.maximum(lu,1e-4); q=W/960; hs=np.stack([gf(hi[::4,::4,c],7*q/4)*.5+gf(hi[::4,::4,c],26*q/4)*.5 for c in range(3)],2); B=B+.55*np.asarray([np.asarray(Image.fromarray(hs[...,c].astype('float32')).resize((W,H),2)) for c in range(3)]).transpose(1,2,0)
    lay=st.lights(t,C,W,H) if hasattr(st,'lights') else []
    for s,a,b,x,y,sz,col,al in getattr(st,'words',[]):
        k=sm(t,a,a+.5)*(1-sm(t,b,b+.4)); 
        if k<=0: continue
        from PIL import ImageDraw
        g=Image.new('L',(W,H)); ImageDraw.Draw(g).text((x*W,y*H),s,font=IF.truetype(F+'barlow.ttf',int(sz*H*(1+(t-a)*.008 if al=='glow' else 1))),fill=255,anchor='mm' if al=='glow' else 'ls'); L=np.asarray(g)/255.*k
        if al=='glow': lay=lay+[(L*1.6,'#ffb23c',1.5)]
        else: B=B*(1-L[...,None])+L[...,None]*srgb2lin(np.array(col)/255.)
    cut=min(abs(t-c) for c,_ in CUTS); compose(B,[(l,c,cap) for l,c,cap in lay],.55,seed=int(t*24),grain=.010,vig=.42).save(out,quality=95)
def shot(t): i=max(j for j,(c,_) in enumerate(CUTS) if c<=t+1e-6); return i
ROOM=(5,6,7,8,9); QU=os.environ.get('QU','BALANCED'); TH=int(os.environ.get('TH','4'))
def go(fn,i,w=960,spp=8):
    c=bpy.context.scene.cycles; c.denoising_prefilter='FAST'; c.denoising_quality=QU; c.light_sampling_threshold=.03
    bpy.context.scene.render.threads_mode='FIXED'; bpy.context.scene.render.threads=TH
    render(fn,w,w*9//16,spp,exposure=.45 if i in ROOM else .4,look='AgX - Medium High Contrast')
if __name__=='__main__':
    m=sys.argv[1]; os.makedirs('/tmp/w/seq/fb',exist_ok=True); os.makedirs('/tmp/w/seq/f',exist_ok=True)
    if m=='still':
        cur=None; w,s=(int(sys.argv[3]),int(sys.argv[4])) if len(sys.argv)>4 else (960,10)
        for t in map(float,sys.argv[2].split(',')):
            i=shot(t)
            if i!=cur: st=CUTS[i][1](); cur=i
            st(t); C=bpy.context.scene.camera; bpy.context.view_layer.update(); go(f'/tmp/w/o/fb-{t}.png',i,w,s); finish(f'/tmp/w/o/fb-{t}.png',t,st,C,f'/tmp/w/o/fs-{t}.jpg')
    if m=='draw':
        a,of=int(sys.argv[2]),int(sys.argv[3]); cur=None
        for n in [int(x) for x in open('order.txt').read().split()][a::of]:
            t=n/FPS; fn=f'/tmp/w/seq/fb/{n:04d}.png'; i=shot(t)
            if os.path.exists(fn): continue
            if i!=cur: st=CUTS[i][1](); cur=i
            st(t); go(fn,i)
    if m=='finish':
        a,of=int(sys.argv[2]),int(sys.argv[3]); cur=None
        for n in range(a,1147,of):
            t=n/FPS; b=f'/tmp/w/seq/fb/{min(n,1092):04d}.png'; o=f'/tmp/w/seq/f/{n:04d}.jpg'; i=shot(t)
            if os.path.exists(o) or not os.path.exists(b): continue
            if i!=cur: st=CUTS[i][1](); cur=i
            st(min(t,91)); bpy.context.view_layer.update(); finish(b,t,st,bpy.context.scene.camera,o)
    print('done')
