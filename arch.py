"""Bellflower Gate | run with Blender --background --factory-startup --python arch.py

The scene is organised into editable timber, botanical and ornament collections.
Every closed mesh is authored in metres, then stored in Blender's native Z-up.
The final export bakes scene transforms and linear material colour for Three.js.
"""
import bpy
import bmesh
import json
import math
import os
import random
from math import sin, cos, sqrt, pi, tau
from mathutils import Vector as V, Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.name = 'Bellflower Gate'
scene.unit_settings.system = 'METRIC'
scene.view_settings.view_transform = 'Standard'
scene.render.fps = 30
scene.render.image_settings.file_format = 'PNG'
scene.world = bpy.data.worlds.new('Warm daylight')
scene.world.color = (.48,.62,.75)

def layer(name):
    c=bpy.data.collections.new(name)
    scene.collection.children.link(c)
    return c

WOOD=layer('01  Honey oak | posts & arch')
BRASS=layer('02  Brass | bell & wishing stars')
RIBBON=layer('03  Satin ribbon')
VINES=layer('04  Climbing vines')
FLOWERS=layer('05  Blush wild roses & daisies')
materials={}
rng=random.Random(712)

def linear(x):
    x=x/255
    return x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4

def pigment(c):
    if c not in materials:
        m=bpy.data.materials.new('#%06X'%c)
        m.diffuse_color=tuple(linear(c>>s&255) for s in (16,8,0))+(1,)
        m.roughness=.78
        materials[c]=m
    return materials[c]

def native(v):
    return (v[0],-v[2],v[1])

def mesh(layer,name,colour,verts,faces):
    data=bpy.data.meshes.new(name)
    data.from_pydata([native(v) for v in verts],[],faces)
    data.update()
    bm=bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(data)
    bm.free()
    data.update()
    data.materials.append(pigment(colour))
    data.polygons.foreach_set('use_smooth',[True]*len(data.polygons))
    ob=bpy.data.objects.new(name,data)
    layer.objects.link(ob)
    return ob

def loft(layer,name,c,rows,loop=False):
    n=len(rows[0]);m=len(rows)
    faces=[];verts=[v for row in rows for v in row]
    for i in range(m if loop else m-1):
        for j in range(n):
            a,b=i*n,((i+1)%m)*n
            k=(j+1)%n
            faces.append((a+j,a+k,b+k,b+j))
    if not loop:
        faces.extend([list(range(n))[::-1],list(range((m-1)*n,m*n))])
    return mesh(layer,name,c,verts,faces)

X=V((1,0,0));Y=V((0,1,0));Z=V((0,0,1))
def frame(normal):
    n=V(normal).normalized()
    a=(Y if abs(n.y)<.95 else Z).cross(n).normalized()
    return a,n.cross(a).normalized(),n

def ball(layer,name,c,p,r,n=9,m=5,normal=(0,0,1),a=0):
    x,y,z=frame(normal)
    e=x*cos(a)+y*sin(a)
    f=y*cos(a)-x*sin(a)
    rx,ry,rz=(r,r,r) if isinstance(r,(float,int)) else r
    verts=[V(p)-f*ry,V(p)+f*ry]
    faces=[]
    for j in range(1,m):
        t=pi*(j/m-.5)
        for k in range(n):
            u=tau*k/n
            verts.append(V(p)+f*(ry*sin(t))+(e*(rx*cos(u))+z*(rz*sin(u)))*cos(t))
        for k in range(n):
            i=2+(j-1)*n
            s=i+k;v=i+(k+1)%n
            if j==1:faces.append((0,v,s))
            else:faces.append((s-n,v-n,v,s))
            if j==m-1:faces.append((1,s,v))
    return mesh(layer,name,c,verts,faces)

def round_rect(w,h,r):
    pts=[]
    for i,(x,y) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
        for j in range(3):
            a=pi*(i+j/2)/2
            pts.append(((w/2-r)*x+r*cos(a),(h/2-r)*y+r*sin(a)))
    return pts

def beam(name,c,path,w,d,r=.04):
    corners=round_rect(w,d,r)
    rows=[]
    for i,p in enumerate(path):
        tangent=(V(path[min(i+1,len(path)-1)])-V(path[max(i-1,0)])).normalized()
        lateral=Z.cross(tangent).normalized()
        scale=.91 if i==0 or i==len(path)-1 else 1
        rows.append([V(p)+scale*(x*lateral+y*Z) for x,y in corners])
    return loft(WOOD,name,c,rows)

def pillar(name,c,x,y,z,w,h,d,r=.04):
    e=min(h*.23,r*.75)
    beam(name,c,[(x,y+v,z) for v in (0,e,h-e,h)],w,d,r)

def tube(layer,name,c,path,r,n=7,loop=False):
    path=[V(p) for p in path]
    rows=[]
    side=Z
    for i,p in enumerate(path):
        t=(path[(i+1)%len(path) if loop else min(i+1,len(path)-1)]-path[i-1 if i or loop else 0]).normalized()
        u=side.cross(t)
        if u.length<.001:u=X.cross(t)
        u.normalize();side=t.cross(u).normalized()
        radius=r[i] if isinstance(r,(tuple,list)) else r
        rows.append([p+(u*cos(tau*k/n)+side*sin(tau*k/n))*radius for k in range(n)])
    return loft(layer,name,c,rows,loop)

def torus(layer,name,c,center,normal,r,t,n=22):
    x,y,_=frame(normal)
    path=[V(center)+r*(cos(tau*k/n)*x+sin(tau*k/n)*y) for k in range(n)]
    return tube(layer,name,c,path,t,6,True)

def turned(name,c,center,profile,n=28,tilt=0):
    up=Y*cos(tilt)-Z*sin(tilt)
    front=Z*cos(tilt)+Y*sin(tilt)
    rows=[]
    for radius,height in profile:
        pos=V(center)+up*height
        rows.append([pos+radius*(X*cos(tau*k/n)+front*sin(tau*k/n)) for k in range(n)])
    return loft(BRASS,name,c,rows)

OAK=0xC77539;OAK2=0xE59046;OAK3=0xFFBE65;EDGE=0x8D4729;DEEP=0x672F22
HONEY=0xFFA51C;GOLD=0xFFCB34;CREAM=0xFFF0A6;COPPER=0xC95F16
RUBY=0xDC2931;RED=0xFF4038;ROSE=0xFF7257;SHADOW=0xAD1C32
IVY=0x4E842D;MOSS=0x739B27;GREEN=0x8CCA31;LIME=0xB7DB3A
PINK=0xFF7290;BLUSH=0xFFA8A6;WHITE=0xFFF6E0

# Tapered posts with contrasting footings, brass studs and layered crown moulding.
def crown(x):return 2.845-.184*x*x-.017*x**4

for side in (-1,1):
    x=side*1.573
    pillar('Sandstone shoe',0xB98055,x,0,0,.572,.163,.557,.07)
    pillar('Sandstone bevel',0xF3BF81,x,.125,0,.52,.153,.492,.056)
    pillar('Honey oak post',OAK,x,.192,0,.304,2.128,.306,.052)
    pillar('Carved inset',OAK2,x,.278,.143,.186,1.775,.043,.017)
    pillar('Post toe',EDGE,x,.254,0,.398,.193,.372,.046)
    pillar('Toe trim',OAK3,x,.382,0,.421,.067,.4,.024)
    pillar('Column capital',EDGE,x,1.845,0,.412,.236,.41,.05)
    pillar('Gilt neck',OAK3,x,1.867,0,.431,.074,.427,.027)
    pillar('Column collar',OAK2,x,2.043,0,.458,.102,.446,.034)
    for y in (.355,1.992):
        ball(WOOD,'Copper fixing',HONEY,(x,y,.205),(.046,.046,.035))
    brace=[]
    for k in range(9):
        f=k/8
        brace.append((side*(1.556-.704*f*f),1.465+.917*f-.015*f*f,0))
    beam('Curved knee brace',OAK,brace,.139,.187,.026)
    for h in (1.041,1.471):
        a=side*.045
        tube(WOOD,'Amber grain',OAK3,[(x+a,h-.131,.171),(x+a*.75,h-.048,.173),
            (x+a,h+.056,.17),(x+a*.75,h+.141,.168)],[.005,.012,.008,.003],5)

for name,color,half,offset,w,d,r in [
    ('Lower moulding',EDGE,1.867,-.128,.211,.338,.048),
    ('Arch',OAK2,1.94,.004,.244,.375,.047),
    ('Honey edge',OAK3,1.976,.094,.079,.418,.026),
    ('Wooden cap',EDGE,1.999,.161,.115,.453,.031)]:
    path=[]
    for j in range(29):
        x=half*(j-14)/14
        path.append((x,crown(x)+offset,0))
    beam(name,color,path,w,d,r)

# The bell is lathed around a gently tilted axis. The broad lip, dark throat,
# rounded clapper and reflective bands keep its silhouette clear at icon scale.
bell=V((0,2.14,.056));tilt=.12
up=Y*cos(tilt)-Z*sin(tilt)
front=Z*cos(tilt)+Y*sin(tilt)
turned('Bell | cast brass',HONEY,bell,[
    (.35,.008),(.389,.019),(.386,.067),(.329,.131),(.288,.228),
    (.267,.398),(.255,.495),(.221,.555),(.172,.604),(.102,.633),(.024,.639)],32,tilt)
turned('Bell | rounded mouth',GOLD,bell,[
    (.322,-.032),(.379,-.035),(.41,-.008),(.409,.027),(.381,.054),(.35,.054)],32,tilt)
turned('Bell | dark inside',DEEP,bell,[(.316,-.029),(.332,-.026),(.331,-.012)],28,tilt)
turned('Bell | polished panel',GOLD,bell,[
    (.303,.184),(.293,.224),(.27,.399),(.258,.498),(.222,.558),(.167,.61),(.077,.642)],32,tilt)
for radius,height,t,c in [(.374,.042,.014,CREAM),(.321,.151,.018,COPPER),(.309,.174,.015,CREAM),
    (.257,.481,.018,HONEY),(.248,.515,.012,CREAM)]:
    torus(BRASS,'Bell | fluting',c,bell+up*height,up,radius,t,28)
ball(BRASS,'Bell | clapper',HONEY,bell-up*.068,.119,14,8)
ball(BRASS,'Bell | highlight',CREAM,bell+up*.368+front*.24-X*.143,(.043,.096,.021),10,6,(-.469,.138,.87),-.164)
ball(BRASS,'Bell | glint',WHITE,bell+up*.436+front*.208-X*.18,.026)
torus(BRASS,'Bell | shackle',GOLD,(0,2.859,.032),Z,.162,.045)

def star(p,r,a=0):
    rows=[]
    for scale,d in ((.074,-.31),(.72,-.239),(1,-.079),(1,.061),(.796,.21),(.107,.334)):
        row=[]
        for i in range(10):
            t=a+tau*i/10
            radius=(1 if i%2==0 else .516)*scale*r
            row.append(V(p)+V((radius*sin(t),radius*cos(t),d*r)))
        rows.append(row)
    loft(BRASS,'Puffed wishing star',GOLD,rows)
    ball(BRASS,'Starlight',CREAM,V(p)+V((-.145*r,.198*r,.329*r)),(.135*r,.145*r,.047*r),7,4)

for side in (-1,1):
    for x,y,r,z in [(.689,2.141,.178,.093),(1.075,1.838,.128,.043)]:
        x*=side
        y+=side*.051
        tube(BRASS,'Silk cord',HONEY,[(x,crown(x)-.137,z),(x,y+r*.72,z)],.017)
        ball(BRASS,'Bead',GOLD,(x,y+r*1.03,z),.042)
        star((x,y,z),r,-side*.29)

# Soft, pinched bow with deeper burgundy folds and notched tails.
for side in (-1,1):
    rows=[]
    for x,dy,w,d,z in [(.055,0,.069,.038,.254),(.136,.021,.113,.065,.271),
         (.258,.061,.167,.094,.292),(.397,.094,.196,.118,.296),(.487,.095,.195,.103,.29),
         (.538,.084,.155,.074,.274),(.562,.074,.08,.039,.266)]:
        row=[]
        for i in range(12):
            a=tau*i/12
            row.append((x*side,2.966+dy+w*cos(a),z+d*sin(a)-.024*sin(a)**8*(.55-x)))
        rows.append(row)
    loft(RIBBON,'Satin | bow wing',RED,rows)
    tube(RIBBON,'Satin | fold',RUBY,[(side*.084,2.969,.347),(side*.208,2.973,.389),
           (side*.332,2.998,.411),(side*.397,3.014,.415)],[.019,.028,.023,.006])
    tube(RIBBON,'Satin | glint',ROSE,[(side*.236,3.129,.341),(side*.35,3.197,.361),
           (side*.434,3.213,.334),(side*.486,3.198,.324)],[.011,.024,.019,.004])
    rows=[]
    for dx,y,z,w in [(.068,2.932,.23,.075),(.18,2.79,.213,.092),(.306,2.681,.202,.113),
                     (.404,2.581,.229,.121),(.463,2.49,.283,.131),(.482,2.448,.304,.12)]:
        row=[]
        for t,d in ((-1,0),(-.9,.032),(0,.053),(.9,.032),(1,0),(.9,-.021),(0,-.031),(-.9,-.021)):
            notch=.093 if y<2.46 and t==0 else 0
            row.append((side*(dx+t*w-notch*.45),y+t*w*.439+notch,z+d))
        rows.append(row)
    loft(RIBBON,'Satin | ribbon tail',RUBY,rows)
ball(RIBBON,'Bow | knot shadow',SHADOW,(0,2.93,.309),(.17,.166,.13),12,7)
ball(RIBBON,'Bow | knot',RED,(0,2.971,.319),(.154,.166,.139),14,8)
star((0,2.973,.451),.106)

# Foliage is modelled as plump folded leaves with a subtle raised centre.
def leaf(p,direction,width,c,normal=(0,.52,.85)):
    p=V(p);direction=V(direction)
    tangent=direction.normalized()
    side=tangent.cross(V(normal)).normalized()
    up=side.cross(tangent).normalized()
    rows=[]
    for t,scale in ((0,.11),(.36,1),(.675,.835),(1,.038)):
        center=p+direction*t+width*.224*up*sin(pi*t)
        rows.append([center+width*scale*(a*side+b*up) for a,b in
            [(-1,0),(-.58,.283),(0,.471),(.58,.283),(1,0),(0,-.282)]])
    loft(VINES,'Climbing leaf',c,rows)

def rose(p,r,c,normal,a=0,petals=5):
    p=V(p)
    x,y,n=frame(normal)
    for i in range(petals):
        t=tau*i/petals+a
        pos=p+r*.54*(x*cos(t)+y*sin(t))
        ball(FLOWERS,'Flower | petal',c,pos,(r*.523,r*.464,r*.366),8,4,n,t)
    ball(FLOWERS,'Flower | pollen',HONEY if c==WHITE else GOLD,p+n*.308*r,r*.412,7,3)

for side in (-1,1):
    # A climbing spiral on either post, spilling out over the footings.
    path=[]
    for j in range(46):
        t=j/45;a=t*3.36*tau+.81
        p=V((side*(1.573+.192*sin(a)),.14+1.994*t,.203*cos(a)))
        path.append(p)
        if j%2==0:
            dx=side*(.279 if sin(a)>0 else -.221)
            direction=V((dx,.112+.115*sin(j),.082*cos(a)))
            leaf(p,direction,.095+rng.random()*.029,[MOSS,LIME,GREEN,IVY][j//2%4])
    tube(VINES,'Winding vine',IVY,path,.037,6)
    for i in range(9):
        t=pi*i/8
        dx=side*cos(t);dz=sin(t)
        p=V((1.573*side+dx*.145,.149,.15*dz))
        leaf(p,V((dx*.286,.132+.247*rng.random(),dz*.299)),.12,[IVY,MOSS,GREEN,LIME][i%4])
    for i,(x,y,z,r,c) in enumerate([
        (1.78,.339,.241,.127,BLUSH),(1.584,.275,.343,.113,WHITE),(1.393,.291,.272,.084,PINK),
        (1.412,.612,.157,.115,WHITE),(1.804,1.047,.115,.109,PINK),
        (1.727,1.178,.15,.086,WHITE),(1.404,1.55,.174,.119,BLUSH)]):
        rose((x*side,y+.023*side*sin(i),z),r,c,(.25*side,.52,.85),rng.random())
    for i in range(5):
        t=pi*i/5
        x=side*(1.582+.216*cos(t))
        leaf((1.58*side,1.567,.014),(x-1.58*side,.318*sin(t),.221),.095,IVY if i%2 else GREEN)
    # At the crown the vine forks. A front branch curls under the bow.
    path=[]
    for i in range(24):
        x=.392+1.511*i/23
        y=crown(x)+.167+.074*sin(x*10)
        z=.115+.143*sin(x*9)
        p=V((side*x,y,z))
        path.append(p)
        if i<22:
            a=.18+i*2.391
            direction=V((side*(.115+.146*cos(a)),.169*sin(a)+.05,.215*cos(a)))
            leaf(p,direction,.133+rng.random()*.035,[MOSS,LIME,GREEN,IVY][i%4])
    tube(VINES,'Arch vine',IVY,path,.052,6)
    path=[]
    for i in range(16):
        x=.496+i*.089
        y=crown(x)+.029+.061*sin(12*x)
        p=V((side*x,y,.228))
        path.append(p)
        a=.54+i*2.314
        leaf(p,(side*(.113+.165*cos(a)),.177*sin(a)-.027,.083),.103,[IVY,GREEN,MOSS,LIME][i%4])
    tube(VINES,'Trailing vine',MOSS,path,.039,6)
    for i,(x,dy,z,r,c) in enumerate([
        (.618,.11,.305,.121,WHITE),(.721,.282,.166,.156,PINK),
        (.906,.21,.191,.117,BLUSH),(.943,.008,.29,.112,WHITE),
        (1.173,.2,.225,.169,BLUSH),(1.349,.174,.308,.131,WHITE),
        (1.416,.064,.252,.145,PINK),(1.602,.192,.152,.134,WHITE),
        (1.721,.12,.291,.16,BLUSH),(1.804,.024,.29,.102,WHITE),
        (1.853,.097,.048,.157,PINK)]):
        normal=(.264*side,.51+.304*sin(x*10),.864)
        rose((side*x,crown(x)+dy+.024*side*cos(i),z),r,c,normal,rng.random())
    # The screen camera looks down onto the arch. Add a second row of
    # leaves behind the fascia and a little brass trim for that high angle.
    for i in range(18):
        x=.138+i*.1
        y=crown(x)+.2
        d=(side*(.08+.095*sin(i*3.14+.6)),.127+.037*cos(i*2),-.19-.128*sin(i*2.1))
        leaf((side*x,y,-.102),d,.132,[MOSS,IVY,GREEN,LIME][i%4],(0,.816,-.465))
    for i,x in enumerate((.229,.416,1.025,1.568,1.786)):
        rose((x*side,crown(x)+.33,-.19),.088 if i%2==0 else .107,
            (WHITE,BLUSH,PINK,BLUSH,WHITE)[i],(.2*side,.94,-.109),.55,5)
    tube(WOOD,'Brass ridge trim',GOLD,[(side*(x/20),crown(x/20)+.207,-.182) for x in range(3,37,2)],.018,6)
    for x in (1.509,1.821):
        ball(WOOD,'Arch peg',HONEY,(side*x,crown(x)+.196,-.19),.035,7,4)

def fit():
    # Fit the full assembly to the gate socket, then centre each part's own
    # pivot for editing in Blender. Units are X width, Y depth and Z height.
    bpy.context.view_layer.update()
    points=[V(v) for o in scene.objects for v in o.bound_box]
    low=V(tuple(min(v[i] for v in points) for i in range(3)))
    high=V(tuple(max(v[i] for v in points) for i in range(3)))
    centre=(low+high)*.5
    centre.z=low.z
    size=(4.15,1,3.30)
    scale=Matrix.Diagonal([size[i]/(high[i]-low[i]) for i in range(3)]+[1])
    for o in scene.objects:
        pivot=sum([V(p) for p in o.bound_box],V())/8
        o.data.transform(scale@Matrix.Translation(-pivot))
        o.location=scale@(pivot-centre)
        o.data.update()
    bpy.context.view_layer.update()

def export_scene():
    # Geometry remains editable in the .blend. Runtime arrays are indexed by
    # mesh vertex, so no normal seams or repeated per-triangle colours.
    deps=bpy.context.evaluated_depsgraph_get()
    p=[];n=[];c=[];i=[]
    def q(v):
        return round(v,4) or 0
    for obj in scene.objects:
        if obj.type!='MESH':continue
        ob=obj.evaluated_get(deps)
        data=ob.to_mesh()
        mat=ob.matrix_world
        rot=mat.to_3x3().inverted().transposed()
        data.calc_loop_triangles()
        base=len(p)//3
        colour=[q(ch) for ch in data.materials[0].diffuse_color[:3]]
        for v in data.vertices:
            coord=mat@v.co
            norm=(rot@v.normal).normalized()
            p.extend([q(coord.x),q(coord.z),q(-coord.y)])
            n.extend([q(norm.x),q(norm.z),q(-norm.y)])
            c.extend(colour)
        for tri in data.loop_triangles:i.extend(base+j for j in tri.vertices)
        ob.to_mesh_clear()
    for k in range(3):print('XYZ'[k],min(p[k::3]),max(p[k::3]))
    print('Exporting',len(scene.objects),'Blender objects,',len(p)//3,'vertices and',len(i)//3,'triangles')
    assert len(p)==len(n)==len(c)
    assert max(i)<len(p)//3
    assert min(c)>=0 and max(c)<=1
    with open(os.path.join(HERE,'arch.json'),'w',encoding='utf-8') as f:
        json.dump(dict(p=p,n=n,c=c,i=i),f,separators=(',',':'),allow_nan=False)

for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.shading.type='SOLID'
            view.shading.color_type='MATERIAL'
            view.shading.show_cavity=True
            view.region_3d.view_distance=6.8
            view.region_3d.view_location=(0,0,1.6)
            view.region_3d.view_rotation=V((0,1,-.43)).to_track_quat('-Z','Y')
            view.region_3d.view_perspective='ORTHO'
            view.overlay.show_overlays=False
fit()
export_scene()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE,'arch.blend'),compress=True)
