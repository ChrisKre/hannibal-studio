"""Puts the sculpted Hannibal on a Blender stage: materials, eyes, crest, light, the real Alps."""
import bpy, addon_utils, math, os
import numpy as np
import sculpt
from mathutils import Matrix, Vector, Euler, noise
DEM = os.environ.get('LAB_DEM', '/tmp/dem')

def start(w, h, samples):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    addon_utils.enable('cycles', default_set=True)
    s = bpy.context.scene; s.render.engine = 'CYCLES'
    c = s.cycles; c.samples = samples; c.use_adaptive_sampling = True; c.adaptive_threshold = .03
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 5; c.diffuse_bounces = 2
    c.glossy_bounces = 3; c.transmission_bounces = 2; c.transparent_max_bounces = 6
    c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 3; c.seed = 1
    s.render.use_persistent_data = True
    s.render.resolution_x, s.render.resolution_y = w, h
    s.view_settings.view_transform = 'AgX'
    try: s.view_settings.look = 'AgX - Medium High Contrast'
    except TypeError: pass
    return s

def put(name, vf, mat=None, col=None, parent=None):
    """Makes the mesh, or gives the object of that name a new one."""
    v, f = vf
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(v)); me.vertices.foreach_set('co', np.asarray(v, np.float32).ravel())
    me.loops.add(len(f)*3); me.loops.foreach_set('vertex_index', f.ravel())
    me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, len(f)*3, 3, dtype=np.int32))
    me.update(calc_edges=True); me.shade_smooth()
    if col is not None:
        a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        a.data.foreach_set('color', np.c_[col, np.ones(len(col))].astype(np.float32).ravel())
    ob = bpy.data.objects.get(name)
    if ob:
        old = ob.data; m = old.materials[0] if old.materials else None
        if m: me.materials.append(m)
        ob.data = me; bpy.data.meshes.remove(old)
    else:
        ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
        if mat: me.materials.append(mat)
        ob.parent = parent
    return ob

def empty(name, parent=None, at=(0, 0, 0)):
    o = bpy.data.objects.new(name, None); bpy.context.collection.objects.link(o); o.parent = parent; o.location = at; return o

def material(name, color=(.8, .8, .8), rough=.5, metal=0, **kw):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for k, v in kw.items(): b.inputs[k.replace('_', ' ')].default_value = v
    return m, n, l, b
def noise_bump(n, l, b, scale, strength, dist=.02, detail=4, stretch=None):
    t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = detail
    c = n.new('ShaderNodeTexCoord')
    if stretch:
        mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = stretch; l.new(c.outputs['Object'], mp.inputs[0]); l.new(mp.outputs[0], t.inputs['Vector'])
    else: l.new(c.outputs['Object'], t.inputs['Vector'])
    u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = strength; u.inputs['Distance'].default_value = dist
    l.new(t.outputs[0], u.inputs['Height']); l.new(u.outputs[0], b.inputs['Normal'])
    return t
def ramp(n, l, src, dst, stops):
    r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for i, (p, c) in enumerate(stops): e[i].position = p; e[i].color = (*c, 1)
    l.new(src, r.inputs[0]); l.new(r.outputs[0], dst); return r

def materials():
    M = {}
    m, n, l, b = material('skin', rough=.42, Subsurface_Weight=.24, Subsurface_Scale=.07, Specular_IOR_Level=.45)
    b.inputs['Subsurface Radius'].default_value = (1, .33, .16)
    a = n.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; l.new(a.outputs[0], b.inputs['Base Color'])
    noise_bump(n, l, b, 34, .10, .012, 3); M['skin'] = m
    for k, col in (('beard', (.030, .016, .010)), ('hair', (.022, .012, .008))):
        m, n, l, b = material(k, col, .55, Specular_IOR_Level=.28)
        noise_bump(n, l, b, 26, .35, .02, 5, (1, 1, .22)); M[k] = m
    m, n, l, b = material('bronze', (.55, .33, .10), .30, 1)
    t = noise_bump(n, l, b, 3.4, .16, .05, 6)
    ramp(n, l, t.outputs[0], b.inputs['Base Color'], [(.34, (.10, .115, .06)), (.46, (.40, .22, .075)), (.66, (.80, .50, .19))])
    ramp(n, l, t.outputs[0], b.inputs['Roughness'], [(.36, (.62,)*3), (.62, (.24,)*3)]); M['bronze'] = m
    m, n, l, b = material('cloth', (.005, .040, .018), .85, Sheen_Weight=.35, Sheen_Roughness=.45)
    b.inputs['Sheen Tint'].default_value = (.35, .75, .45, 1); noise_bump(n, l, b, 70, .28, .02, 2); M['cloth'] = m
    M['teeth'] = material('teeth', (.80, .74, .62), .25, Subsurface_Weight=.2, Subsurface_Scale=.05)[0]
    M['tongue'] = material('tongue', (.45, .10, .09), .35, Subsurface_Weight=.3, Subsurface_Scale=.05)[0]
    M['snow'] = material('snow', (.93, .95, .98), .6, Subsurface_Weight=.4, Subsurface_Scale=.05, Emission_Strength=.0)[0]
    # an eye: white ball, brown iris, pupil, dark ring; the ball looks along its own -y
    m, n, l, b = material('eye', rough=.06, Specular_IOR_Level=.6, Coat_Weight=1., Coat_Roughness=.02)
    c = n.new('ShaderNodeTexCoord'); s = n.new('ShaderNodeSeparateXYZ'); l.new(c.outputs['Object'], s.inputs[0])
    ac = n.new('ShaderNodeMath'); ac.operation = 'MULTIPLY'; ac.inputs[1].default_value = -1/sculpt.ER; l.new(s.outputs[1], ac.inputs[0])
    co = n.new('ShaderNodeMath'); co.operation = 'ARCCOSINE'; l.new(ac.outputs[0], co.inputs[0])
    ramp(n, l, co.outputs[0], b.inputs['Base Color'], [(0, (.004,)*3), (.205, (.004,)*3), (.225, (.36, .16, .045)), (.40, (.115, .045, .014)), (.455, (.02, .010, .006)), (.50, (.83, .80, .76)), (1, (.72, .55, .48))])
    M['eye'] = m
    m, n, l, b = material('crest', (.010, .085, .035), .42, Sheen_Weight=.3); M['crest'] = m
    return M

def crest_roots(seed=3, count=5200):
    r = np.random.default_rng(seed); th = r.uniform(-.98, 1.70, count); x = r.uniform(-.066, .066, count)
    root = np.c_[x, .10+1.15*np.sin(th), .32+1.15*np.cos(th)]
    out = np.c_[x*1.6+r.normal(0, .05, count), np.sin(th)+r.normal(0, .06, count), np.cos(th)+r.normal(0, .03, count)]
    length = (.50+.10*np.sin(th*1.2+.6)+.42*np.clip(th-.9, 0, 1))*r.uniform(.86, 1.06, count)
    return th, root, out, length, r.uniform(0, 1, count)
def crest_shape(data, swing, wind=0., t=0., n=9):
    """Hairs of the crest: stiff at the root, the tip lags behind by `swing` (x, y, z in head units)."""
    th, root, out, L, rnd = data
    s = np.linspace(0, 1, n)[None, :, None]
    sw = np.asarray(swing)[None, None, :]
    d = out[:, None, :]*s
    fall = np.zeros((1, 1, 3)); fall[..., 1] = .42; fall[..., 2] = -.24
    w = np.stack([.05*np.sin(t*5+th*2.2+rnd), .05*np.sin(t*6.3+th*3)+0*th, .02*np.sin(t*7+th*4)], 1)[:, None, :]*wind
    clump = .05*np.stack([np.sin(th*31), np.sin(th*23+1), 0*th], 1)[:, None, :]
    lag = s**1.7
    return root[:, None, :]+L[:, None, None]*(d+(fall+sw+w+clump)*lag*s)
def put_curves(name, pts, radius, mat=None, parent=None):
    N, K, _ = pts.shape
    old = bpy.data.objects.get(name)
    if not old:
        cu = bpy.data.hair_curves.new(name); cu.add_curves([K]*N)
        ob = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(ob); ob.parent = parent
        if mat: cu.materials.append(mat)
        rad = np.tile(radius*np.linspace(1, .25, K), N).astype(np.float32)
        a = cu.attributes.get('radius') or cu.attributes.new('radius', 'FLOAT', 'POINT'); a.data.foreach_set('value', rad)
    else: ob = old; cu = ob.data
    cu.position_data.foreach_set('vector', pts.astype(np.float32).ravel()); cu.update_tag()
    return ob

class Hannibal:
    def __init__(s, M, helmet=True, bodyh=.035):
        s.root = empty('root'); s.neck = empty('neck', s.root, (0, .15, -1.15)); s.head = empty('head', s.neck, (0, -.15, 1.15))
        s.helm = empty('helm', s.head); s.M = M
        s.eyes = []
        for sg, nm in ((1, 'eyeL'), (-1, 'eyeR')):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=sculpt.ER)
            o = bpy.context.object; o.name = nm; bpy.ops.object.shade_smooth(); o.data.materials.append(M['eye']); o.parent = s.head
            o.location = (sg*sculpt.EYE[0], sculpt.EYE[1], sculpt.EYE[2]); s.eyes.append(o)
        for k, vf in sculpt.body(h=bodyh).items():
            put(k, vf, M['cloth' if k == 'cloak' else 'bronze'], parent=s.root)
        if helmet:
            H = sculpt.helmet(); s.guards = []
            put('helm_m', H['helm'], M['bronze'], parent=s.helm); put('holder', H['holder'], M['bronze'], parent=s.helm)
            for sg in (1, -1):
                h = empty('hinge%d' % sg, s.helm, (sg*.955, -.20, .17)); h.scale = (sg, 1, 1); h.rotation_euler = (0, 0, -sg*.62)
                v, f = H['guard']; put('guard%d' % sg, (v, f), M['bronze'], parent=h); s.guards.append(h)
            s.cd = crest_roots(); put_curves('crest', crest_shape(s.cd, (0, 0, 0)), .0085, M['crest'], s.helm)
    def pose(s, P, gaze=((0, 0), (0, 0)), h=.022):
        f = sculpt.face(P, h)
        put('skin', f['skin'], s.M['skin'], f['skin_col'], s.head); put('beard', f['beard'], s.M['beard'], None, s.head); put('hair', f['hair'], s.M['hair'], None, s.head)
        for k in ('teeth', 'tongue'):
            if k in f: put(k, f[k], s.M[k], None, s.head).hide_render = False
            elif k in bpy.data.objects: bpy.data.objects[k].hide_render = True
        for o, (yaw, pitch) in zip(s.eyes, gaze): o.rotation_euler = (pitch, 0, yaw)

def alps(at=(-21750., 5360.), look=(1., -.12), M=None, eye=2478+60, scale=1/140., rng=70000, near=5200):
    """The real land beyond the pass, from the Copernicus heights, turned so that `look` lies behind Hannibal (+y)."""
    import tifffile
    a = np.concatenate([tifffile.imread(f'{DEM}/006.tif'), tifffile.imread(f'{DEM}/007.tif')], 1)
    lat0, lon0 = 45.1674, 6.9233               # about the saddle of the Col Clapier
    kx = 111320*math.cos(math.radians(lat0)); ky = 111132
    look = np.array(look)/np.hypot(*look); right = np.array([look[1], -look[0]])
    # rows get wider apart with distance: fine near, coarse far
    r = np.geomspace(near, rng, 1000); ang = np.linspace(-.5, .5, 1500)
    R, A = np.meshgrid(r, ang, indexing='ij'); X = np.sin(A)*R; Y = np.cos(A)*R
    E = X*right[0]+Y*look[0]; N = X*right[1]+Y*look[1]
    col = (lon0+E/kx-6)*3600; row = (46-(lat0+N/ky))*3600
    row = np.clip(row, 0, 3598.9); col = np.clip(col, 0, 7198.9)
    i, j = row.astype(int), col.astype(int); fr, fc = row-i, col-j
    z = (a[i, j]*(1-fr)+a[i+1, j]*fr)*(1-fc)+(a[i, j+1]*(1-fr)+a[i+1, j+1]*fr)*fc
    z = z-(R**2)/(2*6371000*1.15)
    v = np.stack([X, Y, z-eye], -1).reshape(-1, 3)*scale
    n0, n1 = R.shape; g = np.arange(n0*n1).reshape(n0, n1)
    q = np.stack([g[:-1, :-1], g[:-1, 1:], g[1:, 1:], g[1:, :-1]], -1).reshape(-1, 4)
    f = np.r_[q[:, [0, 1, 2]], q[:, [0, 2, 3]]].astype(np.int32)
    return v, f, z.reshape(-1)
