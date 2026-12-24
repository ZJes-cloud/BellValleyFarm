"""Seasonal vignettes for the farm and river. Run in a clean Blender instance via MCP."""
import os, math, json, random
import bpy, bmesh
from mathutils import Vector, Quaternion

here = os.path.dirname(os.path.realpath(__file__))
scene = bpy.data.scenes.new('四季风物')
bpy.context.window.scene = scene
rng = random.Random(72)
pi, sin, cos = math.pi, math.sin, math.cos
palette = {}
parts = {}
def start(label, origin):
    global col, offset
    col = bpy.data.collections.new(label)
    scene.collection.children.link(col)
    offset = v(*origin)
    parts[label] = (col, offset)
def v(x,y,z):
    return Vector((x,-z,y))

def piece(name, color, pos, size, rot=0, bevel=0, ends=None, segments=12):
    if color not in palette:
        mat = bpy.data.materials.new('漆色 '+color)
        mat.use_nodes = True
        node = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        rgb = [int(color[i:i+2],16)/255 for i in (0,2,4)]
        rgba = [(u/12.92 if u<=.04045 else ((u+.055)/1.055)**2.4) for u in rgb]+[1.]
        node.inputs['Base Color'].default_value=rgba
        node.inputs['Roughness'].default_value=.85
        mat.diffuse_color = rgba
        palette[color]=mat
    bm=bmesh.new()
    if ends:
        bmesh.ops.create_cone(bm,cap_ends=True,segments=segments,radius1=ends[0],radius2=ends[1],depth=size[1])
    else:
        if name=='塑形':
            bmesh.ops.create_uvsphere(bm,u_segments=9,v_segments=6,radius=1)
        else:
            bmesh.ops.create_cube(bm,size=1)
        bmesh.ops.scale(bm,vec=Vector((size[0],size[2],size[1])),verts=bm.verts[:])
    if bevel:
        bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bevel,segments=2)
    bm.normal_update()
    mesh=bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    ob=bpy.data.objects.new(name,mesh)
    col.objects.link(ob)
    ob.location=v(*pos)+offset
    if isinstance(rot,Quaternion):
        ob.rotation_mode='QUATERNION'
        ob.rotation_quaternion=rot
    else:
        ob.rotation_euler.y=-rot
    mesh.materials.append(palette[color])
    return ob

def board(c,x,y,z,w,h,d,r=0,b=.02,n='木作'):
    return piece(n,c,(x,y,z),(w,h,d),r,min(b,w*.32,h*.32,d*.32))
def pole(c,x,y,z,r,h,r2=None,b=.01,n='原木',q=0):
    return piece(n,c,(x,y,z),(0,h,0),q,b,(r,r2 or r))
def rail(c,p,t,r,n='绳结'):
    a,b=v(*p),v(*t)
    center=(a+b)*.5
    return pole(c,center.x,center.z,-center.y,r,(a-b).length,b=0,n=n,q=(b-a).to_track_quat('Z','Y'))
def ring(x,y,z,r,thick,c,alt=None,count=16,n='绳圈'):
    for i in range(count):
        a=i*2*pi/count
        board(alt if alt and i%(count//4)==0 else c,x+r*cos(a),y+r*sin(a),z,thick,2*r*math.tan(pi/count)+.018,thick,a,.012,n)

def ball(c,x,y,z,w,h,d,r=0):
    return piece('塑形',c,(x,y,z),(w,h,d),r)

for i in range(2):
    start(['spring','summer'][i],(-3.3+i*2.2,0,0))
    for j in range(3):
        board(['B46538','E3914C','FFBB71'][j],0,.08+j*.122,0,1.42,.117,.58)
    for x in (-.59,.59):
        board('86462F',x,.22,.3,.1,.46,.07)
        ball('FFDD87',x,.32,.345,.037,.037,.02)
    for j in range(5):
        x=(j-2)*.30
        y=[.74,.98,.78,1.08,.69][j]+i*.39
        z=(-1)**j*.15
        rail('30804C',(x,.24,z),(x,y,z),.033)
        for a in (-1,1):
            ball('74BB38' if a==1 else '479A3D',x+.123*a,.51+.11*i,z,.118,.24,.106,-a*.91)
        if i and j%2==0: continue
        count=10 if i else 5
        for k in range(count):
            a=k*2*pi/count+j
            r=.25 if i else .15
            ball('FFB500' if i else ['FA5894','FF9FBC','FFF6E8'][j%3],x+r*cos(a),y+r*sin(a),z,r*.73,r*.53,.1,a)
        ball('964323' if i else 'FFBE26',x,y,z+.072,r*.75,r*.75,.105)

start('autumn',(1.1,0,0))
for j in range(6):
    a=j*.18-.63
    x=.46+j*.07
    y=.84+.11*(j%3)
    rail('D18A24',(.55,.03,-.26),(x,y,-.26),.024)
    ball('FFC733',x,y,-.26,.076,.195,.075,a)
for x,z,r,c in [(-.26,-.13,.55,'F87815'),(.46,.17,.36,'FFAF18'),(-.75,.2,.29,'FAB744')]:
    for j in range(9):
        a=j*pi*2/9
        ball(c,x+cos(a)*r*.59,.75*r,z+sin(a)*r*.59,r*.45,r*.76,r*.45)
    pole('684533',x,r*1.56,z,.068,.32,.05,q=-.26)
    ball('57812A',x+.14,1.41*r,z+.05,.22,.07,.14,-.35)

start('winter',(3.3,0,0))
milk,red='F8FCFF','DD3442'
ball('DBF2FF',.08,.055,0,.87,.155,.62)
for x,y,r in [(0,.52,.54),(0,1.21,.41),(.58,.22,.22),(-.58,.16,.15)]:
    ball(milk,x,y,0,r,r,r)
for a in (-1,1):
    ball('362741',a*.144,1.27,.38,.046,.062,.04)
    rail('814124',(a*.39,.61,0),(a*.73,.92,-.03),.045)
for y in (.43,.68):ball('583140',0,y,.52,.06,.06,.055)
ball('FF701A',.035,1.19,.45,.087,.079,.145)
pole(red,0,.916,0,.455,.156,.404)
board(red,-.214,.72,.466,.16,.46,.104,-.26)
board('FFC357',-.25,.538,.47,.16,.064,.113,-.26)
ball(red,0,1.52,0,.408,.299,.392)
pole('237E89',0,1.478,0,.436,.135)
ball(milk,0,1.839,0,.133,.133,.133)
# Write compact per-part geometry using the farm's axes and linear colours.
bpy.context.view_layer.update()
out={}
for label,(collection,origin) in parts.items():
    points, normals, colors, indices=[],[],[],[]
    for ob in collection.objects:
        m=ob.data
        m.calc_loop_triangles()
        base=len(points)//3
        mat=ob.matrix_world
        rot=mat.to_3x3()
        color=m.materials[0].diffuse_color
        colors.append([len(m.vertices),*[round(c,5) for c in color[:3]]])
        for vert in m.vertices:
            for dest,xyz in ((points,mat@vert.co-origin),(normals,(rot@vert.normal).normalized())):
                dest.extend(round(u*1000) for u in (xyz.x,xyz.z,-xyz.y))
        for tri in m.loop_triangles:
            indices.extend(base+j for j in tri.vertices)
    assert max(indices)<len(points)//3 and len(normals)==len(points)
    out[label]=[points,normals,colors,indices]
    print(label,len(collection.objects),len(indices)//3)
with open(os.path.join(here,'season-models.json'),'w',encoding='utf8') as f:
    json.dump(out,f,separators=(',',':'))
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            window=area.spaces.active
            window.shading.color_type='MATERIAL'
            window.shading.show_cavity=True
            window.overlay.show_overlays=False
            window.region_3d.view_distance=7.5
            window.region_3d.view_location=(0,0,.75)
            window.region_3d.view_rotation=Vector((.24,1,-.6)).to_track_quat('-Z','Y')
            window.region_3d.view_perspective='ORTHO'
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(here,'..','Windbell-Seasons.blend'),compress=True)
