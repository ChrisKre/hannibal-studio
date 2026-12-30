# one shot: gate at night -> light on -> the whole country in dots
from calm import *
P=begin(); wd=bpy.context.scene.world.node_tree.nodes['Background']; world(hexc('#9aa0ac'),.16)
sheet(box(-9000,-9000,9000,9000),P['fl'],T(0,0,-.02),th=0)
floor(P,y=34); wall=bpy.data.objects['sw']
wall.scale=(4,1,1); lamps=village_(P,30); g=gate(P); fence(P,x1=7.5); guard(P)
c=country(); d=np.hypot(c[:,0],c[:,1]-6); m=d>11.5; cn=c[m]; dn=d[m]; kn=K_[m]; ln=np.array([p[3] for p in places])[m]; dy=dn[kn]; db=dn[~kn]
ua=dotmesh('a',cn[~kn],0,-1,P['k'],8); ub=dotmesh('b',cn[kn],0,-1,P['y'],14)
su=sun((58,0,-50),.35,(.8,.87,1),1.2); a1=area((-10,-6,9),(0,3,0),1.6,900,hexc('#dfe7ff')); a2=area((9,-9,6),(0,0,0),2,110,(1,.85,.7)); C=cam((1.7,-9.6,3.5),(.1,1.6,1.05),34)
RK=np.random.RandomState(1).permutation(len(dy))/len(dy); RB=np.random.RandomState(2).permutation(len(db))/len(db)
sm=lambda k:(lambda k:k*k*(3-2*k))(min(1,max(0,k))); vs=lambda k:np.clip(k,0,1)**2*(3-2*np.clip(k,0,1)); lerp=lambda a,b,k:a+(b-a)*k
G=((0-RX)*SG+OFF[0]-10,(0-RY)*SG+OFF[1]-120)   # centre of the country
def st(t):
    wall.hide_render=t>8.3
    swing(g,62*(1-sm((t-.6)/2.3))); on=sm((t-6.9)/1.2)
    for i,l in enumerate(lamps): l.data.energy=(30 if t<3.5+((i*7)%10)*.27 or i==4 else 0)*(1-on)
    su.data.energy=lerp(.35,3.3,on); su.data.color=(lerp(.8,1,on),lerp(.87,.95,on),lerp(1,.88,on)); a1.data.energy=900*(1-on); a2.data.energy=110*(1-on); wd.inputs[1].default_value=lerp(.16,.42,on)
    k=sm((t-7.0)/8.8); h=math.exp(lerp(math.log(11.6),math.log(4600),k)); gk=k**5*(1 if k<1 else 1); gk=max(0,(h-60)/(4600-60))
    el=math.radians(lerp(12.5,68,sm((t-7.0)/6.5))); az=math.radians(lerp(-81,-90,sm((t-7)/6))); tg=Vector((lerp(.1,G[0],gk),lerp(1.6,G[1],gk),lerp(1.05,0,gk)))
    C.location=tg+h*Vector((math.cos(el)*math.cos(az),math.cos(el)*math.sin(az),math.sin(el))); C.rotation_euler=(tg-C.location).to_track_quat('-Z','Y').to_euler(); C.data.clip_start=h*.01; C.data.clip_end=h*60
    see=h*lerp(.0021,.00092,sm((math.log(h)-6)/2.4)) # a dot never gets smaller than the eye can follow
    wave=lambda D:vs((t-7.1-np.log10(D/11)*2.6)/.5); y=vs((t-16.7-(dy/2600)*1.5)/.35)
    ua(np.maximum(.42*np.minimum(1,h/14),see*.62*(1+.35*ln[~kn]))*wave(db),h*(.0001+.0004*RB)); ub(np.maximum(.42*np.minimum(1,h/14),see*(.62+1.8*y))*wave(dy),h*(.0006+.0010*RK))
    P['y'].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*[lerp(a,b,min(1,max(0,(t-16.7)/.5))) for a,b in zip(hexc('#0f0d0c'),hexc('#ffcf00'))],1)
if __name__=='__main__':
    import os
    if sys.argv[1]=='seq':
        os.makedirs('seq/t',exist_ok=True)
        for i in range(int(sys.argv[2]),int(sys.argv[3])):
            fn=f'seq/t/{i:04d}.png'
            if not os.path.exists(fn): st(i/10); render('/tmp/w/'+fn,960,540,12,exposure=lerp(.55,.5,sm((i/10-6.9)/1.2)),look='AgX - Medium High Contrast')
    else:
        for t in map(float,sys.argv[1].split(',')): st(t); render(f'o/tk-{t}.png',768,432,12,exposure=lerp(.55,.5,sm((t-6.9)/1.2)),look='AgX - Medium High Contrast')
