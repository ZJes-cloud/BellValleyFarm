"""Build the modular fishing pier, mill and bridge in an isolated Blender scene.
Run blender -b --factory-startup --python pond.py or via Blender MCP.
Each collection is exported relative to its own origin. Y is up in game.
"""
import os, math, json, random
import bpy, bmesh
from mathutils import Vector, Quaternion

here = os.path.dirname(os.path.realpath(__file__))
scene = bpy.data.scenes.new('风铃河岸')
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
oak,deck,trim,honey='9B532F','DA8C42','693835','FFBE68'
milk,red,blue,metal='FFF2C7','EB5039','2F9195','54527A'
start('pier',(0,0,0))
for z in (.24,2.06):
    board(oak,-5,.27,z,7.5,.28,.21)
for i in range(14):
    x=-1.51-i*.54
    board(rng.choice(['D88743','EDAC5E','E59A4C','F0B260']),x,.46,1.14,.519,.18,2.34+rng.uniform(-.08,.08),b=.04,n='栈桥踏板')
    for z in (.22,2.04):
        pole(trim,x,.552,z,.032,.015,b=0,n='铆钉')
    for j in range(2):
        board('C88145',x+rng.uniform(-.2,.2),.552,rng.uniform(.5,1.8),.014,.004,rng.uniform(.15,.6),b=0,n='年轮')
for z in (.04,2.26):
    for x in (-1.48,-3.96,-6.6):
        high=1.13 if x<-2 else .81
        pole(oak,x,high/2-.13,z,.139,high+.26,.17,.018)
        pole(honey,x,high,z,.159,.05)
        pole('D58944',x,high+.029,z,.09,.012,b=0)
        for y in (high-.12, high-.2):
            pole('FFD788',x,y,z,.176,.079,b=.014,n='缆绳')
    for i in range(9):
        def cord(t):
            return (-6.6+2.64*t,.94-.24*sin(pi*t),z)
        rail('FFCC75',cord(i/9),cord((i+1)/9),.038)
ring(-3.32,.39,2.36,.28,.138,red,milk,16,'救生圈')
# Tackle under a striped parasol, a hanging lamp and bait pail.
pole(oak,-4.65,1.56,1.22,.051,2.1)
pole('F15E42',-4.65,2.61,1.22,1.34,.64,.098,.024,'伞顶')
pole(honey,-4.65,2.99,1.22,.108,.2,b=.045)
for i in range(12):
    a=(i+.5)*pi/6
    c='F25A3D' if i%2 else 'FFF1C7'
    board(c,-4.65+1.28*cos(a),2.19,1.22+1.28*sin(a),.718,.255,.095,b=.045,n='伞边').rotation_euler.z=-a-pi/2
    rail('FFB36F',(-4.65,2.94,1.22),(-4.65+1.34*cos(i*pi/6),2.3,1.22+1.34*sin(i*pi/6)),.022)
for y in (.86,1.28):
    board(blue,-4.56,y,1.42,1.06,.36,.7,b=.048,n='渔具箱')
    board(milk,-4.56,y+.15,1.42,1.1,.08,.74,b=.03)
    board(honey,-4.56,y+.05,1.806,.16,.18,.04)
pole(blue,-1.86,.769,1.83,.20,.43,.25,.023,'饵桶')
pole(milk,-1.86,.99,1.83,.266,.073)
pole('44AFC1',-1.86,1.026,1.83,.218,.017,b=0)
rail(oak,(-1.98,1,1.84),(-2.15,1.28,1.81),.029)
pole(trim,-3.85,1.46,.1,.045,1.95)
board(oak,-3.54,2.35,.1,.84,.078,.08)
rail(honey,(-3.26,2.36,.1),(-3.26,2.13,.1),.023)
pole('FFCE54',-3.26,1.96,.1,.166,.36,.149,.025,'灯笼')
for y in (1.76,2.15):pole(red,-3.26,y,.1,.14,.072)
start('mill',(4.72,0,-3.9))
for x in (-.98,.98):
    for z in (-.66,.66):pole(oak,x,.27,z,.145,1.14)
board(oak,0,.62,0,2.76,.22,1.88)
board('FFCE83',0,1.54,0,2.21,1.68,1.56,b=.052,n='磨坊')
for x in (-1.08,1.08):board(oak,x,1.54,.8,.135,1.68,.15)
for i in range(9):
    w=2.28-i*.25
    board('FFDE91',0,2.38+i*.12,0,w,.122,1.55,b=0)
for side in (-1,1):
    for i in range(4):
        for j in range(5):
            board(['B23636','DB4233','F25C43','EC7041'][(i+j)%4],side*(.16+i*.389),3.41-i*.334,-.96+j*.48,.6,.16,.49,-side*.712,.048,'琉璃瓦')
    board('FFE69F',side*.772,2.908,1.22,2.16,.17,.17,-side*.712,.046)
board(red,0,3.61,0,.267,.24,2.48,b=.07)
board(oak,.76,3.32,-.54,.39,.92,.4)
board(deck,.76,3.8,-.54,.47,.19,.48)
board(blue,0,1.58,.816,1.45,1.12,.099)
for x in (-.44,.44):
    board('FFEF9B',x,1.6,.879,.47,.83,.046)
    board(oak,x,1.6,.911,.055,.89,.046)
board(oak,0,1.6,.915,1.4,.063,.064)
board(deck,0,1,.892,1.72,.21,.35)
ring(0,2.72,.804,.225,.099,blue,None,16,'圆窗')
start('wheel',(3.17,1,-2.44))
for z in (-.19,.19):
    ring(0,0,z,.99,.14,'A2512A',None,16,'水车轮缘')
    for a in range(4):
        board(deck,0,0,z,1.96,.09,.11,a*pi/4,b=.012)
for i in range(12):
    a=i*pi/6
    board('EB9D49',1.015*cos(a),1.015*sin(a),0,.28,.089,.54,a,.019,'水车叶板')
rail(trim,(0,0,-.9),(0,0,.29),.19)
rail(honey,(0,0,.285),(0,0,.367),.14)
start('bridge',(3.34,0,-3.95))
for i in range(-7,8):
    x=i*.38
    y=.96-.07*x*x
    a=math.atan(-.14*x)
    board('E89345',x,y,0,.403,.23,1.53,a)
    for z in (-.695,.695):
        board(red,x,y+.65,z,.409,.104,.113,a)
        board('AB4231',x,y+.19,z,.412,.08,.1,a)
        if i%2==0:
            pole('CD3A2E',x,y+.394,z,.085,.82)
            pole(honey,x,y+.843,z,.12,.13,b=.04)
            if abs(i)==6:pole(oak,x,y-.61,z,.13,1.34)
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
with open(os.path.join(here,'riverbank.json'),'w',encoding='utf8') as f:
    json.dump(out,f,separators=(',',':'))
# Separate the two banks for editing in the source file. In game they are alternatives.
for obj in scene.collection.children['bridge'].objects:
    obj.location.x-=6.4
    obj.location.y+=.44
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            window=area.spaces.active
            window.shading.color_type='MATERIAL'
            window.shading.show_cavity=True
            window.overlay.show_overlays=False
            window.region_3d.view_distance=14.4
            window.region_3d.view_location=(-1,1,.97)
            window.region_3d.view_rotation=Vector((.24,1,-.6)).to_track_quat('-Z','Y')
            window.region_3d.view_perspective='ORTHO'
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(here,'..','Windbell-River.blend'),compress=True)
