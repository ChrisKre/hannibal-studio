import bpy, math, stage
from mathutils import Vector
def area(name, at, to, size, power, col):
    d = bpy.data.lights.new(name, 'AREA'); d.size = size; d.energy = power; d.color = col
    o = bpy.data.objects.new(name, d); bpy.context.collection.objects.link(o); o.location = at
    o.rotation_euler = (Vector(to)-Vector(at)).to_track_quat('-Z', 'Y').to_euler(); return o
def setup(s, M, backdrop=True, look=(1., -.12), eye=700):
    area('key', (-4.2, -4.6, 3.6), (0, -.5, -.2), 2.0, 1000, (1, .80, .58))
    area('fill', (4.5, -4.5, .5), (0, -.5, -.3), 5, 190, (.55, .70, 1))
    area('rim', (3.6, 4.2, 3.2), (0, 0, .2), 1.8, 1900, (1, .62, .36))
    area('rim2', (-4, 3.6, 2.0), (0, 0, 0), 2, 800, (.55, .72, 1))
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; n = w.node_tree.nodes; l = w.node_tree.links
    c = n.new('ShaderNodeTexCoord'); sp = n.new('ShaderNodeSeparateXYZ'); l.new(c.outputs['Generated'], sp.inputs[0])
    r = stage.ramp(n, l, sp.outputs[2], n['Background'].inputs[0], [(0, (1., .50, .24)), (.045, (.95, .47, .30)), (.13, (.45, .34, .47)), (.32, (.10, .16, .34)), (1, (.03, .07, .20))])
    # long clouds lit from below
    mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1.6, 1.6, 13); l.new(c.outputs['Generated'], mp.inputs[0])
    nz = n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 2.1; nz.inputs['Detail'].default_value = 7; l.new(mp.outputs[0], nz.inputs['Vector'])
    mr = n.new('ShaderNodeMapRange'); mr.inputs[1].default_value = .50; mr.inputs[2].default_value = .74; mr.inputs[4].default_value = .85; mr.interpolation_type = 'SMOOTHSTEP'; l.new(nz.outputs[0], mr.inputs[0])
    mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA';
    col = [i for i in mx.inputs if i.type == 'RGBA']; col[1].default_value = (1., .58, .40, 1)
    l.new(mr.outputs[0], mx.inputs[0]); l.new(r.outputs[0], col[0]); l.new([o for o in mx.outputs if o.type == 'RGBA'][0], n['Background'].inputs[0])
    n['Background'].inputs[1].default_value = .62
    cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd); bpy.context.collection.objects.link(cam); s.camera = cam
    cd.lens = 50; cd.clip_end = 5000; cam.location = (-.85, -10.3, -.02); cam.rotation_euler = (math.pi/2, 0, 0)
    cd.dof.use_dof = True; cd.dof.focus_distance = 8.65; cd.dof.aperture_fstop = 1.2
    if backdrop:
        v, f, z = stage.alps(eye=2478+eye, look=look)
        m, n, l, b = stage.material('land', rough=.9)
        import numpy as np
        # snow where it is high and not too steep; distance swallows it in blue air
        g = n.new('ShaderNodeNewGeometry'); s1 = n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Normal'], s1.inputs[0])
        r = stage.ramp(n, l, s1.outputs[2], b.inputs['Base Color'], [(.42, (.10, .10, .13)), (.60, (.86, .90, .97))])
        em = n.new('ShaderNodeEmission'); em.inputs[0].default_value = (.42, .36, .50, 1); em.inputs[1].default_value = .55
        mx = n.new('ShaderNodeMixShader'); cam_ = n.new('ShaderNodeCameraData')
        mr = n.new('ShaderNodeMapRange'); mr.inputs[1].default_value = 0; mr.inputs[2].default_value = 420; mr.inputs[4].default_value = .93
        l.new(cam_.outputs['View Distance'], mr.inputs[0]); l.new(mr.outputs[0], mx.inputs[0]); l.new(b.outputs[0], mx.inputs[1]); l.new(em.outputs[0], mx.inputs[2])
        l.new(mx.outputs[0], n['Material Output'].inputs[0])
        stage.put('land', (v, f), m)
        d = bpy.data.lights.new('sun', 'SUN'); d.energy = 5; d.color = (1, .66, .42); d.angle = .01
        o = bpy.data.objects.new('sun', d); bpy.context.collection.objects.link(o); o.rotation_euler = (math.radians(72), 0, math.radians(100))
