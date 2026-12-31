"""Nan, built and rendered from code. Blender 4.2+:  blender -b --factory-startup -P art/nan.py -- happy|asleep|cross OUT.png [size]"""
import bpy, math, sys, random
from math import sin, cos, pi, radians as rad
from mathutils import Vector as V
mood, out = sys.argv[sys.argv.index('--')+1:][:2]; size = int((sys.argv[sys.argv.index('--')+1:]+['900'])[2]) if len(sys.argv[sys.argv.index('--')+1:]) > 2 else 900
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; random.seed(4)
def rgb(h): c=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return (*[x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c],1)
def mat(name, col, rough=.5, sss=0, **kw):
    m=bpy.data.materials.new(name); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=rgb(col); b.inputs['Roughness'].default_value=rough
    if sss: b.inputs['Subsurface Weight'].default_value=sss; b.inputs['Subsurface Radius'].default_value=(1,.4,.25); b.inputs['Subsurface Scale'].default_value=.12
    for k,v in kw.items(): b.inputs[k.replace('_',' ')].default_value=v
    return m
def nodes(m): t=m.node_tree; return t, t.nodes['Principled BSDF'], (lambda k: t.nodes.new('ShaderNode'+k))
def bump(m, make, strength=.5, dist=.03):
    t,b,n=nodes(m); bp=n('Bump'); bp.inputs['Strength'].default_value=strength; bp.inputs['Distance'].default_value=dist; t.links.new(make(t,n),bp.inputs['Height']); t.links.new(bp.outputs[0],b.inputs['Normal']); return m
def coords(t,n,scale=(1,1,1),rot=(0,0,0)): c=n('TexCoord'); p=n('Mapping'); p.inputs['Scale'].default_value=scale; p.inputs['Rotation'].default_value=rot; t.links.new(c.outputs['Object'],p.inputs[0]); return p.outputs[0]
def knit(t,n):
    a=n('TexWave'); a.inputs['Scale'].default_value=5; a.inputs['Distortion'].default_value=1.2; a.inputs['Detail Scale'].default_value=3; t.links.new(coords(t,n),a.inputs[0]); return a.outputs['Fac']
def fluff(t,n): a=n('TexNoise'); a.inputs['Scale'].default_value=22; a.inputs['Detail'].default_value=6; t.links.new(coords(t,n),a.inputs[0]); return a.outputs[0]
skin=mat('Skin','F6BF9C',.5,.18); blush=mat('Blush','F29384',.6,.2); lip=mat('Lips','D8485E',.35); hair=bump(mat('Hair','D9D4E4',.55,.1),fluff,.45,.05)
roller=mat('Roller','FF6FA0',.35,.1); pin=mat('Pin','FFF3DF',.4); specs=mat('Specs','18A79B',.22,Coat_Weight=1.); white=mat('White','FFFDF8',.25); iris=mat('Iris','3E7CB8',.25); black=mat('Black','1A1014',.2)
cardi=bump(mat('Cardigan','9A6FD0',.85,Sheen_Weight=.3),knit,.55,.05); blouse=mat('Blouse','FFF1DC',.7); pearl=mat('Pearl','FFF8EE',.18,.1,Coat_Weight=1.); skirt=mat('Skirt','3F6E7C',.8); tights=mat('Tights','D9A27C',.55)
slip=bump(mat('Slippers','FF86AE',.9,Sheen_Weight=.6),fluff,1.,.09); brow=mat('Brow','B9B2C8',.7); remote=mat('Remote','25232E',.35); red=mat('Red','FF3F54',.35); grey=mat('Grey','A9A6B8',.4); mug=mat('Mug','FFFDF6',.18,Coat_Weight=1.); tea=mat('Tea','B5682E',.1); gold=mat('Button','F6C95B',.25,Metallic=.6); lace=mat('Lace','FFF6E6',.8); wood=mat('Wood','6B3A22',.4)
glass=mat('Glass','FFFFFF',.02); glass.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=.03
chair=mat('Chair','D9566B',.8,Sheen_Weight=.25)   # with roses on it
t,b,n=nodes(chair); vo=n('TexVoronoi'); vo.inputs['Scale'].default_value=2.3; t.links.new(coords(t,n),vo.inputs['Vector'])
def ramp(a,c0,c1,p0,p1): r=n('ValToRGB'); r.color_ramp.elements[0].position=p0; r.color_ramp.elements[1].position=p1; r.color_ramp.elements[0].color=c0; r.color_ramp.elements[1].color=c1; t.links.new(a,r.inputs[0]); return r.outputs[0]
def mix(f,a,c):
    x=n('Mix'); x.data_type='RGBA'; t.links.new(f,x.inputs[0]); 
    for k,q in ((6,a),(7,c)):
        if isinstance(q,tuple): x.inputs[k].default_value=q
        else: t.links.new(q,x.inputs[k])
    return x.outputs[2]
I,O=(1,1,1,1),(0,0,0,1); d=vo.outputs['Distance']
leaf=mix(ramp(d,I,O,.215,.225),rgb('D9566B'),rgb('4F8A6B')); petal=mix(ramp(d,I,O,.165,.175),leaf,rgb('FFD9D0')); t.links.new(mix(ramp(d,I,O,.05,.06),petal,rgb('F6B24A')),b.inputs['Base Color'])
def done(o,m,smooth=True): o.data.materials.append(m); [setattr(p,'use_smooth',smooth) for p in o.data.polygons]; return o
def ball(p,r,m,rot=(0,0,0)): bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,location=p,rotation=rot); o=bpy.context.object; o.scale=r if isinstance(r,tuple) else (r,)*3; return done(o,m)
def tube(pts,r,m,cyclic=False):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=1; c.bevel_resolution=8; c.use_fill_caps=True; s=c.splines.new('NURBS'); s.points.add(len(pts)-1); s.use_endpoint_u=True; s.use_cyclic_u=cyclic; s.order_u=4
    for i,(q,p) in enumerate(zip(s.points,pts)): q.co=(*p,1); q.radius=r[i] if isinstance(r,(list,tuple)) else r
    o=bpy.data.objects.new('t',c); sc.collection.objects.link(o); c.materials.append(m); return o
def cyl(p,r,h,m,rot=(0,0,0),bev=.03):
    bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=r,depth=h,location=p,rotation=rot); o=bpy.context.object; q=o.modifiers.new('b','BEVEL'); q.width=bev; q.segments=4; q.limit_method='ANGLE'; return done(o,m)
def box(p,s,m,rot=(0,0,0),bev=.2):
    bpy.ops.mesh.primitive_cube_add(size=1,location=p,rotation=rot); o=bpy.context.object; o.scale=s; bpy.ops.object.transform_apply(location=False,rotation=False); q=o.modifiers.new('b','BEVEL'); q.width=bev; q.segments=10; return done(o,m)
# ---------- Armchair ----------
box((0,.95,2.35),(3.9,.8,3.7),chair,(rad(-7),0,0),.38); box((0,-.1,.95),(3.0,2.4,.95),chair,bev=.3)
for s in (-1,1):
    box((s*1.92,-.1,1.05),(.75,2.5,1.75),chair,bev=.34); cyl((s*1.92,-.12,1.85),.46,2.6,chair,(rad(90),0,0),.12); ball((s*1.92,-1.44,1.85),(.2,.05,.2),gold)
    cyl((s*1.75,-1.05,.05),.13,.36,wood)
# ---------- Body ----------
body=ball((0,.0,2.02),(1.12,.88,1.12),cardi); ball((0,-.42,1.32),(1.08,.95,.55),skirt)
tube([(0,-.80,2.62),(0,-.90,2.2),(0,-.93,1.8),(0,-.90,1.55)],.05,blouse)
for z in (2.42,2.1,1.78): ball((.17,-.90 if z<2.4 else -.82,z),(.075,.05,.075),gold)
for s in (-1,1): box((s*.30,-.70,2.80),(.50,.10,.26),blouse,(rad(-35),rad(s*24),rad(s*14)),.05)
for i in range(15): a=rad(-68+136*i/14); ball((.62*sin(a),.02-.80*cos(a),2.80-.24*cos(a)),.078,pearl)
for s in (-1,1):       # legs and slippers
    tube([(s*.42,-1.0,1.25),(s*.45,-1.42,1.2),(s*.46,-1.55,.8),(s*.46,-1.55,.3)],[.30,.29,.23,.19],tights); ball((s*.48,-1.78,.17),(.34,.52,.25),slip); ball((s*.48,-2.05,.36),.17,slip)
# ---------- Head ----------
H=V((0,-.12,3.72)); tilt=dict(happy=0,asleep=.22,cross=-.04)[mood]
head=[]; before=set(bpy.data.objects)
ball(H,(1.0,.92,.95),skin); ball(H+V((0,-.12,-.36)),(.80,.80,.62),skin)
for s in (-1,1): ball(H+V((s*.56,-.68,-.25)),(.22,.12,.17),blush); ball(H+V((s*1.0,.02,-.10)),(.13,.17,.23),skin); ball(H+V((s*1.03,-.08,-.40)),.105,pearl)
ball(H+V((0,-1.0,-.13)),(.17,.16,.15),skin)
EY=-.86
for s in (-1,1):
    e=H+V((s*.40,EY,.12)); R=.36
    if mood=='asleep': tube([e+V((R*.72*q,-.05-.04*(1-q*q),.03-.13*(1-q*q))) for q in (-1,-.5,0,.5,1)],.035,black)
    else:
        ball(e,(.285,.12,.30),white); lk=dict(happy=(.05,-.0),cross=(-.0,-.02))[mood]; ball(e+V((lk[0],-.085,lk[1])),(.145,.06,.155),iris); ball(e+V((lk[0],-.125,lk[1])),(.085,.03,.09),black); ball(e+V((lk[0]+.05,-.15,lk[1]+.07)),.035,white)
        lid=.10 if mood=='happy' else .02; ball(e+V((0,-.0,.17 if mood=='happy' else .12)),(.30,.145,.20),skin,(0,rad(s*(8 if mood=='happy' else 26)),0))
    tube([e+V((R*sin(2*pi*i/24)*1.06,-.17,R*cos(2*pi*i/24))) for i in range(24)],.055,specs,True); g=cyl(e+V((0,-.17,0)),R*.98,.012,glass,(rad(90),0,0),.002)
    tube([e+V((s*.36,-.16,.18)),e+V((s*.50,-.19,.34)),e+V((s*.56,-.12,.42))],[.06,.05,.03],specs); tube([e+V((s*.38,-.14,.08)),e+V((s*.56,.30,.05)),e+V((s*.62,.75,.02))],.04,specs)
    bz=dict(happy=(.52,.10,0),asleep=(.47,.06,0),cross=(.42,.03,.13))[mood]; tube([e+V((s*q*.27,-.02+.05*abs(q),bz[0]+bz[1]*(1-q*q)+bz[2]*q)) for q in (-1,-.4,.3,1)],[.045,.065,.06,.03],brow)
    for k in (0,1): tube([H+V((s*(.80+.03*k),-.56,.02-.10*k)),H+V((s*(.88+.02*k),-.42,.05-.13*k))],.012,blush)
tube([H+V((-.10,-1.05,.16)),H+V((0,-1.09,.20)),H+V((.10,-1.05,.16))],.05,specs)
if mood=='happy':
    tube([H+V((.34*q,-.99+.13*q*q,-.50+.13*q*q)) for q in (-1,-.6,-.2,.2,.6,1)],[.03,.05,.06,.06,.05,.03],lip); 
elif mood=='asleep': ball(H+V((.02,-.93,-.50)),(.13,.06,.11),lip); ball(H+V((.02,-.965,-.50)),(.085,.04,.07),black)
else: tube([H+V((.26*q,-.98+.10*q*q,-.44-.11*q*q)) for q in (-1,-.5,0,.5,1)],[.03,.05,.055,.05,.03],lip)
for i in range(210):   # curls
    z=1-2*(i+.5)/210; a=i*pi*(3-5**.5); r=math.sqrt(1-z*z); p=V((r*cos(a),r*sin(a),z))
    if p.y<-.30 and p.z<.62 or p.z<-.45 or (p.y<.12 and p.z<.30 and True): continue
    ball(H+V((p.x*1.0,p.y*.95+.08,p.z*.98+.06)),random.uniform(.17,.235),hair)
for x,z,yy,rz in ((0,1.10,-.42,0),(-.50,.98,-.36,18),(.50,.98,-.36,-18),(-.26,1.22,.02,8),(.26,1.22,.02,-8)):
    o=H+V((x,yy,z)); cyl(o,.185,.44,roller,(0,rad(90+rz),0),.03)
    for q in (-1,1): cyl(o+V((q*.215*cos(rad(rz)),0,-q*.215*sin(rad(rz)))),.205,.05,roller,(0,rad(90+rz),0),.02)
    tube([o+V((-.17,-.19,.02)),o+V((.17,-.19,-.02))],.022,pin)
e=bpy.data.objects.new('Head',None); e.location=H+V((0,.1,-.7)); sc.collection.objects.link(e); bpy.context.view_layer.update()
for o in set(bpy.data.objects)-before-{e}: o.parent=e; o.matrix_parent_inverse=e.matrix_world.inverted()
e.rotation_euler=(rad(14 if mood=='asleep' else 0),tilt+.07,rad(-6)); 
# ---------- Arms ----------
def hand(p,m=skin): ball(p,(.21,.19,.21),m)
def arm(pts): ball(V(pts[0])+V((0,0,-.04)),.36,cardi); tube(pts,[.30,.31,.27,.22],cardi); ball(pts[-1],.245,cardi)
L_=V((1.38,-1.42,2.42)) if mood!='asleep' else V((1.45,-1.35,2.16)); arm([(.86,.05,2.62),(1.35,-.15,2.0),(1.55,-.85,2.0),L_+V((.03,.22,-.10))]); hand(L_)
up=mood!='asleep'; rr=(rad(-62),0,rad(14)) if up else (rad(-8),0,rad(20)); ax=V((0,0,0)); rp=L_+V((-.05,-.18,.24 if up else .16)); rb=box(rp,(.30,.13,.92),remote,(rad(-18),rad(-14),0) if up else (rad(-86),0,rad(12)),.06); bpy.context.view_layer.update(); mw=rb.matrix_world
for (x,z),mm in {(0,.34):red,(-.07,.18):grey,(.07,.18):grey,(-.07,.05):grey,(.07,.05):grey,(-.07,-.08):grey,(.07,-.08):grey}.items(): ball(mw@V((x,-.068,z)),.042 if mm is grey else .06,mm)
for i in range(4): tube([rp+V((.20,.05,-.24+.11*i)),rp+V((.13,-.12,-.25+.11*i)),rp+V((-.08,-.14,-.27+.11*i))],.062,skin) if up else ball(rp+V((-.12+.1*i,-.05,.09)),.07,skin)
if up: tube([rp+V((-.20,.10,-.24)),rp+V((-.21,-.05,-.10)),rp+V((-.12,-.13,.02))],.068,skin)
R_=V((-1.20,-1.42,2.30)) if mood!='asleep' else V((-1.30,-1.32,2.16)); arm([(-.86,.05,2.62),(-1.35,-.15,2.0),(-1.50,-.85,1.98),R_+V((-.05,.24,-.08))]); hand(R_)
m0=R_+V((.17,-.16,.14)); cyl(m0,.27,.50,mug); cyl(m0+V((0,0,.245)),.225,.02,tea,bev=.004); tube([m0+V((.24,0,.14)),m0+V((.45,0,.14)),m0+V((.45,0,-.14)),m0+V((.24,0,-.14))],.045,mug)
hh=m0+V((0,-.28,0)); ball(hh+V((-.05,.02,.03)),(.07,.03,.07),red); ball(hh+V((.05,.02,.03)),(.07,.03,.07),red); ball(hh+V((0,.015,-.04)),(.075,.03,.085),red)
for i in range(3): tube([m0+V((-.28,.06,.14-.12*i)),m0+V((-.24,-.18,.13-.12*i)),m0+V((-.12,-.28,.12-.12*i))],.06,skin)
# ---------- Light and camera ----------
def light(p,at,pw,col,s): l=bpy.data.lights.new('l','AREA'); l.energy=pw; l.color=col; l.size=s; o=bpy.data.objects.new('l',l); o.location=p; o.rotation_euler=(V(at)-V(p)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(o)
light((-4,-6,7.5),(0,0,2.6),620,(1,.95,.88),3.); light((5,-5,3),(0,0,2.4),190,(.86,.9,1),4.); light((3.5,4,6),(0,0,3),420,(1,.75,.6),2.); light((-4,3,5),(0,0,3),220,(1,.7,.8),2.)
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(1,.9,.85,1); w.node_tree.nodes['Background'].inputs[1].default_value=.38
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam; cam.location=(-1.6,-14.5,4.0); cam.rotation_euler=(V((0,-.2,2.45))-cam.location).to_track_quat('-Z','Y').to_euler(); cam.data.lens=82
r=sc.render; r.engine='CYCLES'; r.resolution_x=r.resolution_y=size; r.film_transparent=True; r.image_settings.color_mode='RGBA'; sc.cycles.samples=48; sc.cycles.use_denoising=True; sc.view_settings.view_transform='Khronos PBR Neutral'; r.filepath=out; bpy.ops.render.render(write_still=True)
