# one shot at night: the gate shuts, the camera climbs, every place in the country is one small light
from night import *
W,H=1920,1080
P=begin(); wd=bpy.context.scene.world.node_tree.nodes['Background']; world(hexc('#4a5a80'),.20)
nt=bpy.context.scene.world.node_tree; lp=nt.nodes.new('ShaderNodeLightPath'); b2=nt.nodes.new('ShaderNodeBackground'); b2.inputs[0].default_value=(*hexc('#0c1120'),1); b2.inputs[1].default_value=.5; mx=nt.nodes.new('ShaderNodeMixShader'); nt.links.new(lp.outputs['Is Camera Ray'],mx.inputs[0]); nt.links.new(wd.outputs[0],mx.inputs[1]); nt.links.new(b2.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],[n for n in nt.nodes if n.type=='OUTPUT_WORLD'][0].inputs[0])
P['fl']=mat('fl2','#59617a',rough=.92,bump=.10,bscale=1.2,spec=.1); far=mat('far','#59617a',rough=.92,bump=.5,bscale=.02,spec=.1); sea=mat('sea','#2b3348',rough=.95)
sheet(box(-60000,-60000,60000,60000),sea,T(0,0,-14),th=0)
shift=T((0-RX)*SG+OFF[0],(0-RY)*SG+OFF[1],0)
land=affinity.scale(germany().simplify(.004),SG,SG,origin=(0,0)); land=affinity.translate(land,shift.translation.x,shift.translation.y); hole=Point(0,6).buffer(60)
sheet(land.difference(hole),far,T(0,0,-6),th=12); sheet(hole.buffer(.5),P['fl'],T(0,0,-.05),th=.09)
lamps=village_(P,30); g=gate(P); fence(P,x1=7.5); guard(P)
c=country(); d=np.hypot(c[:,0],c[:,1]-6); m=d>11.5; cn=np.vstack([c[m],[[0,6]]]); dn=np.append(d[m],1e9); kn=np.append(K_[m],False); ln=np.append(LN[m],1).astype(int); own=len(cn)-1; XYZ=np.c_[cn,np.zeros(len(cn))]
var=np.random.RandomState(2).lognormal(0,.35,len(cn))
a1=area((-10,-6,9),(0,3,0),2.2,900,hexc('#a9bff5')); a2=area((9,-9,6),(0,0,0),2,70,(1,.8,.6)); su=sun((62,0,-52),.0,(.66,.77,1),1.5); C=cam((1.7,-9.6,3.5),(.1,1.6,1.05),34)
sm=lambda k:(lambda k:k*k*(3-2*k))(min(1,max(0,k))); vs=lambda k:np.clip(k,0,1)**2*(3-2*np.clip(k,0,1)); lerp=lambda a,b,k:a+(b-a)*k
G=((0-RX)*SG+OFF[0]-10,(0-RY)*SG+OFF[1]-70)
def st(t):
    swing(g,62*(1-sm((t-.6)/2.3))); k=sm((t-6.6)/9.6); up=sm((t-7.6)/2.5)
    a1.data.energy=900*(1-up); a2.data.energy=70*(1-up); su.data.energy=lerp(0,1.15,up)
    h=math.exp(lerp(math.log(11.6),math.log(4900),k)); gk=max(0,(h-60)/(4900-60))
    el=math.radians(lerp(12.5,66,sm((t-6.8)/7.2))); az=math.radians(lerp(-81,-90,sm((t-7)/6))); tg=Vector((lerp(.1,G[0],gk),lerp(1.6,G[1],gk),lerp(1.05,0,gk)))
    C.location=tg+h*Vector((math.cos(el)*math.cos(az),math.cos(el)*math.sin(az),math.sin(el))); C.rotation_euler=(tg-C.location).to_track_quat('-Z','Y').to_euler(); C.data.clip_start=h*.01; C.data.clip_end=1e5; bpy.context.view_layer.update(); return h
def add(fn,t,out):
    h=st(t); x,y,z,k=project(C,XYZ,W,H); ok=z>h*.02; q=W/1344
    # near: a pool of light on the ground; far: never smaller than the eye can follow
    s=np.maximum(.15*k/np.maximum(z,1e-6),.62*q*(1+.2*ln)); w=vs((t-7.9-np.log10(np.minimum(dn,1e5)/11)*2.4)/.7); w[own]=vs((h-60)/200)
    f=sm((math.log(h)-math.log(150))/(math.log(4000)-math.log(150)))  # the higher, the more places share one spot of the picture
    eo=np.array([lerp(a,b*.85,f) for a,b in zip((.5,.75,1.1,1.5),SZ)])[ln]; fog=np.exp(-np.maximum(z/h-2.2,0)*.55)
    e=eo*var*w*fog*ok; y_=vs((t-15.9-(dn/2600)*1.6)/.45)*kn; y_[~kn]=0; pop=1+.9*np.exp(-((t-16.25-(dn/2600)*1.6)/.35)**2)
    a=lights(x,y,s,e*(1-y_),W,H); b=lights(x,y,s*lerp(1,1.35,1)*np.where(kn,1,0)+.01,1.25*var*y_*pop*ok,W,H)
    im=Image.open(fn).convert('RGB').resize((W,H),3); compose(srgb2lin(np.asarray(im)/255.),[(a,'#cfdaf5' if f<.01 else '#b4c8ee',.75),(b,'#ffa632',1.5)],.55,seed=int(t*30),grain=.010,vig=.45).save(out,quality=95)
key=lambda t:0 if t<=.6 else 2.93 if 2.9<t<6.6 else 16.4 if t>16.2 else t   # nothing moves in between, so one picture is enough
if __name__=='__main__':
    import os
    os.makedirs('seq/nb',exist_ok=True); os.makedirs('seq/n',exist_ok=True); fps=15; mode=sys.argv[1]
    if mode in('base','lights'):
        for i in range(*map(int,sys.argv[2:5])):
            t=i/fps; b=f'/tmp/w/seq/nb/{round(key(t)*100):04d}.png'
            if mode=='base' and not os.path.exists(b): st(key(t)); render(b,960,540,14,exposure=.35,look='AgX - Medium High Contrast')
            if mode=='lights': add(b,t,f'/tmp/w/seq/n/{i:04d}.jpg')
    else:
        for t in mode.split(','): b=f'/tmp/w/o/nb-{t}.png'; st(float(t)); render(b,int(sys.argv[2]),int(sys.argv[2])*9//16,int(sys.argv[3]),exposure=.35,look='AgX - Medium High Contrast'); add(b,float(t),f'/tmp/w/o/nt-{t}.jpg')
    print('done')
