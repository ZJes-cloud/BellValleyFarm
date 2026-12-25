"""Run in an empty Blender 5.3 project. Requires prepared jpgs (prepare.cjs).
This file never writes to the supplied FBX or .fbm folders.
"""
import bpy, pathlib, math, os
from mathutils import Matrix,Vector,Quaternion
base=pathlib.Path(__file__).resolve().parent
tmp=base.parent/'contact'
dest=base/'models'
dest.mkdir(exist_ok=True)
source=pathlib.Path(os.environ.get("BRR_SOURCE","D:/BRRmodel"))
# Prefix of the input FBX, internal name, neck, ankle hinge, sleeve height, sleeve side, and gait
profiles=[
 ('509d87ef','Mugi',.305,.115,.257,.172,'wide'),
 ('7ed0ec45','Letter',.365,.133,.283,.165,'wide'),
 ('ba48e485','Day',.337,.105,.216,.181,'cape'),
 ('4fb6a33e','Justice',.354,.122,.265,.171,'cape'),
 ('2ec9d901','Voyage',.297,.121,.252,.154,'wide'),
 ('7dc3a2d0','Sky',.343,.13,.293,.154,'wide'),
 ('da63e38b','Honey',.339,.115,.210,.177,'cape'),
 ('799ee0d4','Tree',.233,.102,.218,.161,'tree'),
 ('f20cb29e','Stocking',.357,0,.301,.189,'sock'),
 ('36612c28','Wreath',.282,0,0,0,'float'),
 ('639217ec','Santa',.253,.088,.187,.12,'cape'),
 ('eddd08e6','Deer',.302,.113,.196,.171,'cape'),
 ('83719147','Ginger',.327,.118,.235,.144,'wide'),
 ('72980174','Snow',.297,.075,.251,.216,'sit'),
 ('ffdfe31f','Apple',.205,.083,0,0,'sit'),
 ('ed5cef73','Cottage',.207,.073,.243,.316,'sit')]
echo=globals().get('echo',False) or '--echo' in __import__('sys').argv
if echo:
 source=source/'爱意回响'
 tmp=base.parent/'echo'
 profiles.extend([
  ('346a53c8','Cupid',.349,.081,.265,.135,'wing'),
  ('9541f718','Rose',.332,.08,.235,.128,'cape'),
  ('b5c7c5ef','Chocolate',.24,.065,.218,.172,'float'),
  ('d4417b26','Telephone',.351,0,0,0,'sock'),
  ('85205cc9','Crush',.286,.098,.225,.139,'wing'),
  ('aa50a6c6','Together',.359,.105,.218,.167,'sit'),
  ('3ea69ed3','Confession',.315,.081,.21,.164,'float')])
sc=bpy.context.scene
def step(a,b,v):
 t=min(1,max(0,(v-a)/(b-a)))
 return t*t*(3-2*t)
def new_arm(o,name,neck,leg,arm,side):
 ar=bpy.data.armatures.new(name+'.Deform')
 rig=bpy.data.objects.new(name+'.Rig',ar)
 sc.collection.objects.link(rig)
 bpy.context.view_layer.objects.active=rig
 rig.select_set(True)
 bpy.ops.object.mode_set(mode='EDIT')
 def bone(n,x,y,z,length,p=None):
  b=ar.edit_bones.new(n);b.head=(x,y,z);b.tail=(x,y,z+length)
  if p:b.parent=ar.edit_bones[p]
 bone('Body',0,0,.092,.11)
 bone('Head',0,0,neck,.39,'Body')
 if name=='Cupid':bone('Halo',0,0,.86,.08,'Head')
 if name=='Confession':bone('Balloon',-.278,-.08,.41,.25,'Body')
 for q,sg in (('.L',1),('.R',-1)):
  if leg:bone('Foot'+q,sg*.086,-.02,leg,.062,'Body')
  if arm:bone('Sleeve'+q,sg*side,0,arm,.09,'Body')
 bpy.ops.object.mode_set(mode='OBJECT')
 for pb in rig.pose.bones:pb.rotation_mode='XYZ'
 groups={b.name:o.vertex_groups.new(name=b.name) for b in ar.bones}
 for v in o.data.vertices:
  x,y,z=v.co
  q='.L' if x>0 else '.R'
  foot=(1-step(leg*.54,leg*1.22,z))*step(.0,.048,abs(x)) if leg else 0
  sleeve=step(side*.78,side+.044,abs(x))*(1-step(.023,.109,abs(z-arm)))*(1-foot) if arm else 0
  head=step(neck-.052,neck+.083,z)*(1-sleeve-foot)
  accessory=step(.876,.927,z) if name=='Cupid' else (step(.57,.72,z)*step(.18,.33,-x) if name=='Confession' else 0)
  if accessory:groups['Halo' if name=='Cupid' else 'Balloon'].add([v.index],accessory,'REPLACE')
  for n,w in [('Foot'+q,foot),('Sleeve'+q,sleeve),('Head',head),('Body',1-sleeve-head-foot)]:
   w*=1-accessory
   if w>1e-6:groups[n].add([v.index],w,'REPLACE')
 o.parent=rig
 o.modifiers.new('Soft joints','ARMATURE').object=rig
 return rig
def animate(rig,name,style,idx):
 anim=rig.animation_data_create()
 bones=rig.pose.bones
 hops=style in ('sock','float','sit')
 cape=style in ('tree','cape')
 for clip,start,dur in [('Idle',1,72),('Walk',81,24),('Joy',113,36)]:
  act=bpy.data.actions.new(name+'.'+clip)
  anim.action=act
  def pose(n,pitch=0,yaw=0,roll=0,rise=0,dx=0):
   if n not in bones:return
   b=bones[n];b.location=(dx,rise,0)
   b.rotation_euler=(pitch,yaw,roll)
   for prop in ('rotation_euler','location'):b.keyframe_insert(data_path=prop,frame=f,group=n)
  for f in range(0,dur+1,2):
   t=f/dur
   a=t*math.tau
   s,c=math.sin(a),math.cos(a)
   sway=math.sin(a+idx*.7)
   pose('Halo',.04*c,0,.055*s,.015*(1-c))
   pose('Balloon',0,.055*s,.086*math.sin(a+.45),.011*(1-c))
   if clip=='Idle':
    bob=.009*(1-c) if style!='float' else .017*(1-c)
    pose('Body',.012*s,.024*s,.017*sway,bob)
    pose('Head',.031*math.sin(2*a),.068*s,.056*sway)
   elif clip=='Walk':
    bob=(.024 if hops else .012)*(1-math.cos(2*a))
    pose('Body',.028+.028*math.sin(2*a),.08*s,-.068*c,bob,.017*c)
    pose('Head',-.035+.041*math.sin(2*a+.25),-.053*s,.048*c)
   else:
    u=max(0,min(1,(t-.15)/.53))
    jump=4*u*(1-u)
    wave=math.sin(math.pi*t)
    bob=.121*jump-.012*math.sin(a*2)**2
    pose('Body',.077*math.sin(2*a),.155*s,.121*s,bob)
    pose('Head',.161*math.sin(a*2)*wave,-.115*s,.135*s)
   for q,sg in (('.L',1),('.R',-1)):
    if clip=='Idle':
     pose('Foot'+q,rise=-bob*.77)
     pose('Sleeve'+q,.021*s,0,sg*.042*sway)
    elif clip=='Walk':
     pose('Foot'+q,sg*(.15 if hops else .54)*s,0,sg*.064,.027*max(0,sg*c)-bob*(.12 if hops else .71))
     pose('Sleeve'+q,-sg*(.107 if cape else .24)*s,sg*.045*c,.104*s)
    else:
     pose('Foot'+q,sg*.27*jump,0,sg*.147*jump)
     pose('Sleeve'+q,-.087*wave,0,sg*(.14 if cape else .36)*wave*(1+.42*math.sin(3*a)),.011*wave)
    if style=='wing':
     beat=math.sin(a*(2 if clip=='Idle' else 4))
     pose('Sleeve'+q,-.09*beat,sg*.12*beat,sg*(.12+.19*beat),.009*beat)
  # Correct foot contact in the deformed mesh, retaining intentional lift on jumps.
  plush=rig.children[0]
  for f in range(0,dur+1,2):
   sc.frame_set(f)
   posemesh=plush.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
   bottom=min(v.co.z for v in posemesh.vertices)
   body=bones['Body']
   if bottom<0 or (style not in ('sit','sock','float') and clip!='Joy'):
    body.location.y-=bottom
    body.keyframe_insert(data_path='location',frame=f,group='Body')
  slot=anim.action_slot
  anim.action=None
  track=anim.nla_tracks.new(); track.name=clip
  strip=track.strips.new(clip,start,act);strip.action_slot=slot
  strip.extrapolation='NOTHING'
 sc.frame_set(1)
def produce(i):
 pre,name,neck,leg,arm,side,style=profiles[i]
 fs=sorted(source.glob('*.fbx'))
 ix=next(k for k,p in enumerate(fs) if p.stem.endswith(pre) or p.stem.split('_')[-1].startswith(pre))
 bpy.ops.object.select_all(action='DESELECT')
 bpy.ops.wm.fbx_import(filepath=str(fs[ix]),use_anim=False)
 o,=[a for a in bpy.context.selected_objects if a.type=='MESH']
 mat=o.matrix_world.copy()
 o.parent=None;o.vertex_groups.clear();o.modifiers.clear()
 for a in bpy.context.selected_objects:
  if a.type=='ARMATURE':bpy.data.objects.remove(a,do_unlink=True)
 o.name=name+'.Plush';o.data.name=name+'.Surface'
 o.data.transform(mat);o.matrix_world=Matrix.Identity(4)
 vs=[v.co for v in o.data.vertices]
 lo,hi=map(Vector,([op(v[k] for v in vs) for k in range(3)] for op in [min,max]))
 o.data.transform(Matrix.Scale(1/(hi.z-lo.z),4)@Matrix.Translation((-(hi.x+lo.x)*.5,-(hi.y+lo.y)*.5,-lo.z)))
 m=o.active_material;m.name=name+'.Fabric'
 tx=next(n for n in m.node_tree.nodes if n.type=='TEX_IMAGE')
 original=bpy.data.images.load(str(next(fs[ix].with_suffix('.fbm').glob('*.jpg'))),check_existing=True)
 tx.image=bpy.data.images.load(str(tmp/(str(ix)+'.jpg')))
 bs=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
 bs.inputs['Roughness'].default_value=.91
 bs.inputs['Metallic'].default_value=0
 m.node_tree.links.new(tx.outputs[0],bs.inputs['Base Color'])
 rig=new_arm(o,name,neck,leg,arm,side)
 animate(rig,name,style,i)
 bpy.ops.object.select_all(action='DESELECT')
 for a in (o,rig):a.select_set(True)
 bpy.context.view_layer.update()
 bpy.ops.export_scene.gltf(filepath=str(dest/(str(i)+'.glb')),use_selection=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_anim_slide_to_zero=True,export_frame_range=False)
 tx.image=original
 original.pack()
 rig.location=((i%4-1.5)*1.33,0,(1-i//4+4)*1.23) if echo else ((i%4-1.5)*1.23,0,(3-i//4)*1.18)
def run():
 assert not bpy.data.filepath and all(o.name in ['Cube','Light','Camera'] or o.name.startswith(('tripo','Form')) or o.name.endswith(('.Rig','.Plush')) for o in sc.objects), 'Use a fresh factory scene'
 for o in list(sc.objects):bpy.data.objects.remove(o,do_unlink=True)
 bpy.data.orphans_purge(do_recursive=True)
 sc.frame_start=1;sc.frame_end=149;sc.render.fps=24
 for i in (range(16,23) if echo else range(globals().get('count',16))):produce(i)
 sc.timeline_markers.clear()
 for n,i in [('Idle',1),('Walk',81),('Joy',113)]:sc.timeline_markers.new(n,frame=i)
 sc.frame_set(1)
 bpy.ops.object.select_all(action='DESELECT')
 for a in bpy.context.screen.areas:
  if a.type=='VIEW_3D':
   sp=a.spaces.active;sp.overlay.show_overlays=False
   sp.shading.color_type='TEXTURE';sp.shading.light='FLAT'
   r=sp.region_3d;r.view_location=(0,0,1.11 if echo else 2.28);r.view_distance=5.6 if echo else 7.9;r.view_rotation=Quaternion((1,0,0),math.pi/2);r.view_perspective='ORTHO'
 if globals().get('count',16)==16:
  out=pathlib.Path(os.environ.get("BRR_OUTPUT",str(base.parent/('Windbell-Echo.blend' if echo else 'BellValley-Pals.blend'))))
  bpy.ops.wm.save_as_mainfile(filepath=str(out),copy=True,compress=True)
run()
