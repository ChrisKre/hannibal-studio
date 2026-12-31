import bpy, math, random, json, sys, time
import numpy as np
from mathutils import Matrix, Vector, Euler
from mathutils.geometry import tessellate_polygon
from shapely.geometry import Polygon, MultiPolygon, box, LineString, Point
from shapely.ops import unary_union
from shapely import affinity
import os
F='/tmp/w/f/'; MB=int(os.environ.get('MB','3'))
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True
    s.view_settings.view_transform='AgX'
    return s
def world(col,st=1.0):
    n=bpy.context.scene.world.node_tree.nodes['Background']; n.inputs[0].default_value=(*col,1); n.inputs[1].default_value=st
def hexc(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)
_m={}
def mat(name,col=None,rough=.6,metal=0,img=None,emit=None,est=1,trans=0,bump=0,bscale=40,var=0,spec=.5):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']
    if isinstance(col,str): col=hexc(col)
    if col: b.inputs['Base Color'].default_value=(*col,1)
    b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    b.inputs['Specular IOR Level'].default_value=spec
    out=None
    if img:
        t=nt.nodes.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(img,check_existing=True); t.extension='REPEAT'
        out=t.outputs[0]; nt.links.new(out,b.inputs['Base Color'])
    if emit:
        if isinstance(emit,str): emit=hexc(emit)
        b.inputs['Emission Color'].default_value=(*emit,1); b.inputs['Emission Strength'].default_value=est
    if bump:
        n=nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=bscale; n.inputs['Detail'].default_value=8
        c=nt.nodes.new('ShaderNodeTexCoord'); nt.links.new(c.outputs['Object'],n.inputs['Vector'])
        bp=nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.02
        nt.links.new(n.outputs[0],bp.inputs['Height']); nt.links.new(bp.outputs[0],b.inputs['Normal'])
    if trans:
        # thin paper: part of the light goes through
        tr=nt.nodes.new('ShaderNodeBsdfTranslucent'); mx=nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value=trans
        if out: nt.links.new(out,tr.inputs[0])
        elif col: tr.inputs[0].default_value=(*col,1)
        o=nt.nodes['Material Output']; nt.links.new(b.outputs[0],mx.inputs[1]); nt.links.new(tr.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],o.inputs[0])
    return m
def polys(g): return [g] if g.geom_type=='Polygon' else [p for p in getattr(g,'geoms',[]) if p.geom_type=='Polygon']
def sheet(geom,m,M=Matrix(),th=.015,uv=6,uvo=(0,0),col=None,parent=None,curl=0,bevel=0,name='sheet'):
    """flat shapely shape -> solid sheet. local x,y in plane, extruded in z"""
    vs=[];fs=[]
    for p in polys(geom):
        rings=[list(p.exterior.coords)[:-1]]+[list(r.coords)[:-1] for r in p.interiors]
        off=len(vs); flat=[Vector((*c[:2],0)) for r in rings for c in r]
        tr=tessellate_polygon([[Vector((*c[:2],0)) for c in r] for r in rings])
        vs+=flat; fs+=[tuple(off+i for i in t) for t in tr]
    me=bpy.data.meshes.new(name); me.from_pydata([v[:] for v in vs],[],fs); me.update()
    u=me.uv_layers.new()
    for l in me.loops:
        v=me.vertices[l.vertex_index].co; u.data[l.index].uv=(v.x/uv+uvo[0],v.y/uv/1.414+uvo[1])
    # consistent normals
    import bmesh; bm=bmesh.new(); bm.from_mesh(me)
    for f in bm.faces:
        if f.normal.z<0: f.normal_flip()
    bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new(name,me); me.materials.append(m); bpy.context.collection.objects.link(o)
    if th:
        s=o.modifiers.new('s','SOLIDIFY'); s.thickness=th; s.offset=0
    if bevel:
        b=o.modifiers.new('b','BEVEL'); b.width=bevel; b.segments=2; b.limit_method='ANGLE'
    o.matrix_world=M
    if parent: o.parent=parent
    return o
def T(x=0,y=0,z=0): return Matrix.Translation((x,y,z))
def R(ax,deg): return Matrix.Rotation(math.radians(deg),4,ax)
UP=R('X',90)      # sheet's y becomes world z, faces -y
def empty(M=Matrix()):
    e=bpy.data.objects.new('e',None); bpy.context.collection.objects.link(e); e.matrix_world=M; return e
def area(loc,target,size,power,col=(1,1,1),spread=180):
    l=bpy.data.lights.new('a','AREA'); l.size=size; l.energy=power; l.color=col; l.spread=math.radians(spread)
    o=bpy.data.objects.new('a',l); bpy.context.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def sun(rot,power,col=(1,1,1),angle=1):
    l=bpy.data.lights.new('s','SUN'); l.energy=power; l.color=col; l.angle=math.radians(angle)
    o=bpy.data.objects.new('s',l); bpy.context.collection.objects.link(o); o.rotation_euler=[math.radians(r) for r in rot]; return o
def point(loc,power,col=(1,.6,.25),r=.08):
    l=bpy.data.lights.new('p','POINT'); l.energy=power; l.color=col; l.shadow_soft_size=r
    o=bpy.data.objects.new('p',l); bpy.context.collection.objects.link(o); o.location=loc; return o
def cam(loc,target,lens=35,fstop=None,focus=None,roll=0):
    c=bpy.data.cameras.new('c'); c.lens=lens; o=bpy.data.objects.new('c',c); bpy.context.collection.objects.link(o)
    o.location=loc; q=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y'); o.rotation_euler=(q.to_matrix()@Matrix.Rotation(math.radians(roll),3,'Z')).to_euler()
    if fstop: c.dof.use_dof=True; c.dof.aperture_fstop=fstop; c.dof.focus_distance=(Vector(focus or target)-Vector(loc)).length
    c.clip_end=1000; bpy.context.scene.camera=o; return o
def text(s,font,size,m,M=Matrix(),ext=.02,align='CENTER',bevel=0,parent=None,spacing=1):
    c=bpy.data.curves.new('t','FONT'); c.body=s; c.font=bpy.data.fonts.load(F+font+'.ttf',check_existing=True); c.size=size; c.extrude=ext; c.align_x=align; c.bevel_depth=bevel; c.space_character=spacing
    o=bpy.data.objects.new('t',c); c.materials.append(m); bpy.context.collection.objects.link(o); o.matrix_world=M
    if parent:o.parent=parent
    return o
def cubeobj(sz,M,m):
    x,y,z=[a/2 for a in sz]
    me=bpy.data.meshes.new('c'); me.from_pydata([(i*x,j*y,k*z) for i in(-1,1) for j in(-1,1) for k in(-1,1)],[],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)])
    o=bpy.data.objects.new('c',me); me.materials.append(m); bpy.context.collection.objects.link(o); o.matrix_world=M; return o
def smooth(pts,n=8,closed=True):
    P=[np.array(p,float) for p in pts]; out=[]; N=len(P)
    for i in range(N if closed else N-1):
        a,b,c,d=P[(i-1)%N],P[i],P[(i+1)%N],P[(i+2)%N]
        for k in range(n):
            t=k/n; out.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return out
def mirror(pts): return Polygon(smooth(pts+[(-x,y) for x,y in reversed(pts)],6)).buffer(0)
# front silhouettes, 1.75 high, feet at 0
def person(kind='man',seed=0):
    r=random.Random(seed); w=r.uniform(.92,1.12)
    head=affinity.translate(affinity.scale(Point(0,0).buffer(.1,32),.92,1.18),0,1.6)
    ears=unary_union([Point(sx*.095,1.59).buffer(.022) for sx in(-1,1)])
    neck=box(-.05,1.4,.05,1.55)
    if kind=='woman':
        body=mirror([(0,1.45),(.06,1.44),(.19,1.38),(.235,1.2),(.25,.95),(.24,.78),(.27,.45),(.25,.42),(0,.41)])
        legs=unary_union([box(sx*.09-.045,0,sx*.09+.045,.5) for sx in(-1,1)]+[Polygon([(sx*.03,0),(sx*.2,0),(sx*.14,.07),(sx*.04,.07)]) for sx in(-1,1)])
        hair=unary_union([affinity.translate(affinity.scale(Point(0,0).buffer(.125,32),1,1.05),0,1.64),Point(0,1.78).buffer(.055)]) if seed%2 else affinity.translate(affinity.scale(Point(0,0).buffer(.14,32),1,1.15),0,1.58)
        g=[head,neck,body,legs,hair]
    else:
        coat=.5 if kind!='jacket' else .82
        body=mirror([(0,1.46),(.07,1.45),(.23,1.39),(.29,1.25),(.31,.95),(.3,.8),(.26,.78),(.25,coat+.02),(.24,coat),(0,coat)])
        legs=unary_union([box(sx*.115-.075,0,sx*.115+.075,.9) for sx in(-1,1)]+[Polygon([(sx*.04,0),(sx*.25,0),(sx*.18,.08),(sx*.05,.08)]) for sx in(-1,1)])
        g=[head,ears,neck,body,legs]
        if kind=='officer':
            g+=[Polygon([(-.17,1.79),(-.12,1.87),(0,1.9),(.12,1.87),(.17,1.79),(.115,1.74),(-.115,1.74)]),box(-.112,1.66,.112,1.75),Polygon([(-.13,1.68),(.13,1.68),(.09,1.645),(-.09,1.645)]),Polygon([(-.31,1.38),(-.1,1.47),(.1,1.47),(.31,1.38),(.3,1.34),(-.3,1.34)])]
        elif seed%3==0: g+=[Polygon([(-.13,1.69),(.15,1.68),(.13,1.75),(.03,1.8),(-.1,1.77)])]
        elif seed%3==1: g+=[affinity.translate(affinity.scale(Point(0,0).buffer(.108,32),1,1),0,1.65)]
    return affinity.scale(unary_union(g).buffer(.006),w,1,origin=(0,0))
def bust(kind='man',seed=0):
    p=person(kind,seed); return p.intersection(box(-1,.95,1,3))
def village(n=9,seed=3):
    r=random.Random(seed); out=[]
    for i in range(n):
        out.append((r.uniform(1.5,2.1),r.uniform(1.6,2.4),r.uniform(.9,1.25),r.uniform(.8,1.2)))
    return out
def render(path,w=1920,h=1080,spp=48,exposure=0,look=None):
    s=bpy.context.scene; s.render.resolution_x=w; s.render.resolution_y=h; s.cycles.samples=spp; s.cycles.use_adaptive_sampling=True; s.cycles.adaptive_threshold=.03 if spp>20 else .12
    s.cycles.use_denoising=True; s.cycles.max_bounces=MB; s.cycles.diffuse_bounces=min(3,MB-1); s.cycles.glossy_bounces=2; s.cycles.caustics_reflective=False; s.cycles.caustics_refractive=False; s.render.use_persistent_data=True
    s.view_settings.exposure=exposure
    if look: s.view_settings.look=look
    s.render.filepath=path; s.render.image_settings.file_format='PNG' if path.endswith('png') else 'JPEG'; s.render.image_settings.quality=94
    t=time.time(); bpy.ops.render.render(write_still=True); print('SEC',path,round(time.time()-t,1),flush=True)
D=json.load(open('/home/user/hannibal-studio/scratch/data-clips/.cache/names.json'))
def proj(lon,lat):  # equal area, km-like, centre of Germany 0,0 ; unit = 100 km
    a,b=math.radians(lon-10.4),math.radians(lat); b0=math.radians(51.2)
    k=math.sqrt(2/(1+math.sin(b0)*math.sin(b)+math.cos(b0)*math.cos(b)*math.cos(a)))
    return 63.71*k*math.cos(b)*math.sin(a),63.71*k*(math.cos(b0)*math.sin(b)-math.sin(b0)*math.cos(b)*math.cos(a))
def germany():
    g=D['germany']; return unary_union([Polygon([proj(*c) for c in p[0]],[[proj(*c) for c in r] for r in p[1:]]).buffer(0) for p in g['coordinates']])
places=[(p[0],*proj(p[1],p[2]),p[3],p[4]) for p in D['places']]
def quadmesh(name,quads,uvs,m):
    me=bpy.data.meshes.new(name); n=len(quads); me.from_pydata([v for q in quads for v in q],[],[(4*i,4*i+1,4*i+2,4*i+3) for i in range(n)])
    u=me.uv_layers.new()
    for i,q in enumerate(uvs):
        for j,c in enumerate(q): u.data[4*i+j].uv=c
    me.materials.append(m); o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); return o
lit=[p for p in places if p[4] in(1,2)]
def flags(m,w=.13,h=.043,lift=0,seed=2,z0=0,post=None,scale=lambda p:1,face=None):
    r=random.Random(seed); q=[];u=[];pq=[]
    for i,p in enumerate(lit):
        s=scale(p); a=r.gauss(0,.12) if face is None else face(p)+r.gauss(0,.05); c,sn=math.cos(a)*w*s/2,math.sin(a)*w*s/2; x,y=p[1],p[2]; ln=r.gauss(0,.006)
        z=z0+lift*s; q.append([(x-c,y-sn,z),(x+c,y+sn,z),(x+c,y+sn+ln,z+h*s),(x-c,y-sn+ln,z+h*s)])
        a0,b0=(i%32)/32,1-(i//32+1)/97; u.append([(a0,b0),(a0+1/32,b0),(a0+1/32,b0+1/97),(a0,b0+1/97)])
        if post: t=.0035*s; pq.append([(x-t,y+.004,z0),(x+t,y+.004,z0),(x+t,y+.004,z+h*s*.9),(x-t,y+.004,z+h*s*.9)])
    o=quadmesh('flags',q,u,m)
    if post: quadmesh('posts',pq,[[(0,0)]*4]*len(pq),post)
    return o
def base(img,rough=.85,metal=0,size=9.6,**k):
    m=mat('base',img=img,rough=rough,metal=metal,**k)
    return quadmesh('base',[[(-size/2,-size/2,0),(size/2,-size/2,0),(size/2,size/2,0),(-size/2,size/2,0)]],[[(0,0),(1,0),(1,1),(0,1)]],m)
def basis(x,y,o):
    x=Vector(x).normalized(); y=Vector(y).normalized(); z=x.cross(y); M=Matrix((x,y,z)).transposed().to_4x4(); M.translation=o; return M
