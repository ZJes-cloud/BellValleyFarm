"""Build the standalone editable landscape from export.cjs output in a new Blender process."""
import bpy, json, math, os, sys
import numpy as np
from pathlib import Path
from mathutils import Matrix, Vector

ROOT=Path(__file__).resolve().parent
DIR=ROOT/'soundcheck'/'farm'
src=json.loads((DIR/'scene.json').read_text(encoding='utf-8'))
raw=(DIR/'geometry.bin').read_bytes()
assert bpy.app.background, 'Use a separate background Blender process for this build.'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.name='孢绒绒 · 风铃谷农场'
is_preview='--preview' in sys.argv
entries={item['group']:[d['info'] for d in src['nodes'] if d['group']==item['group'] and 'info' in d]
         for item in src['nodes'] if item.get('info')}
assert len(entries['角色库'])==16 and len(entries['伙伴'])==3
series_names=list(dict.fromkeys(d['seriesName'] for d in entries['角色库']))
assert sorted(sum(e['seriesName']==n for e in entries['角色库']) for n in series_names)==[7,9]

def collection(name,parent=None,hidden=False):
    c=bpy.data.collections.new(name)
    (parent or scene.collection).children.link(c)
    if hidden:
        c.hide_render=True
        c.hide_viewport=True
    return c

lighting=collection('01  镜头与光线')
land=collection('02  山谷与溪流')
assets=collection('06  备选模型')
groups={
    '地形':collection('草地、路面与浅溪',land),
    '花草':collection('花丛与河岸',land),
    '林木':collection('春日树林',land),
    '围栏':collection('木栅与彩旗',land),
    '建筑':collection('03  小镇建筑'),
    '田地':collection('04  十二块农田'),
    '伙伴':collection('05  驻场孢绒绒',None),
    '角色库':collection('孢绒绒 · 16 款',assets),
    '作物库':collection('12 种成熟作物',assets),
    '装饰库':collection('8 种庭院装饰',assets)
}
series_folders={n:collection(n,groups['角色库']) for n in series_names}

def read(key,dtype='<f4'):
    offset,count=key
    return np.frombuffer(raw,dtype=dtype,count=count,offset=offset)

def convert(values):
    p=values.reshape(-1,3)
    return np.column_stack((p[:,0],-p[:,2],p[:,1])).astype(np.float32,copy=False)

def rgb(s):
    a=[int(s[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in a)+(1.,)

def ground(tree,node):
    tex=tree.nodes.new('ShaderNodeTexImage')
    tex.location=(-460,255)
    img=bpy.data.images.load(str(DIR/'草地与道路.png'))
    img.name='日照草地与村路'
    img.pack()
    img.filepath='//草地与道路.png'
    tex.image=img
    tree.links.new(tex.outputs['Color'],node.inputs['Base Color'])
    tree.nodes.active=tex

def water(tree,node):
    uv=tree.nodes.new('ShaderNodeTexCoord')
    uv.location=(-1320,140)
    vec=tree.nodes.new('ShaderNodeVectorMath');vec.operation='MULTIPLY'
    vec.location=(-1110,140);vec.inputs[1].default_value=(18,48,1)
    tree.links.new(uv.outputs['UV'],vec.inputs[0])
    noise=tree.nodes.new('ShaderNodeTexNoise')
    noise.location=(-880,140)
    noise.inputs['Scale'].default_value=1.5
    noise.inputs['Detail'].default_value=2.0
    noise.inputs['Roughness'].default_value=.42
    tree.links.new(vec.outputs[0],noise.inputs['Vector'])
    ramp=tree.nodes.new('ShaderNodeValToRGB');ramp.location=(-570,260)
    ramp.color_ramp.elements[0].position=.25
    ramp.color_ramp.elements[0].color=rgb('29aebf')
    ramp.color_ramp.elements[1].position=.77
    ramp.color_ramp.elements[1].color=rgb('83e9d9')
    tree.links.new(noise.outputs['Fac'],ramp.inputs[0])
    tree.links.new(ramp.outputs[0],node.inputs['Base Color'])
    bump=tree.nodes.new('ShaderNodeBump')
    bump.location=(-490,-85)
    bump.inputs['Strength'].default_value=.18
    bump.inputs['Distance'].default_value=.045
    tree.links.new(noise.outputs['Fac'],bump.inputs['Height'])
    tree.links.new(bump.outputs[0],node.inputs['Normal'])

palette={}
def material(hexcode,mode):
    if mode=='ground':hexcode='a9cd54'
    if mode=='water':hexcode='38c7c9'
    if (hexcode,mode) in palette: return palette[hexcode,mode]
    name={'ground':'静谧田园','water':'浅溪','glass':'玻璃眼','shine':'星光','paint':'彩漆'}[mode]
    m=bpy.data.materials.new(name+' · '+hexcode.upper())
    m.diffuse_color=rgb(hexcode)
    m.use_nodes=True
    tree=m.node_tree
    node=next(n for n in tree.nodes if n.type=='BSDF_PRINCIPLED')
    node.inputs['Base Color'].default_value=m.diffuse_color
    node.inputs['Roughness'].default_value={'water':.31,'ground':.96,'glass':.24}.get(mode,.74)
    node.inputs['Specular IOR Level'].default_value=.19 if mode=='paint' else .3
    if hexcode=='ffdf68' or mode=='shine':
        node.inputs['Emission Color'].default_value=m.diffuse_color
        node.inputs['Emission Strength'].default_value=.43 if mode=='paint' else .75
    if mode=='ground':ground(tree,node)
    if mode=='water':water(tree,node)
    palette[hexcode,mode]=m
    return m

meshes={}
def geometry(idx,name):
    if idx in meshes:return meshes[idx]
    src_geo=src['shapes'][idx]
    p=convert(read(src_geo['p']))
    n=convert(read(src_geo['n']))
    tris=read(src_geo['i'],'<i4').reshape(-1,3)
    assert np.isfinite(p).all() and np.isfinite(n).all()
    assert tris.max()<len(p) and tris.min()>=0
    # Cull degenerate pole faces and triangulation remnants.
    a,b,c=(p[tris[:,i]] for i in range(3))
    keep=np.sum(np.cross(b-a,c-a)**2,axis=1)>1e-20
    tris=np.ascontiguousarray(tris[keep])
    # The game paints solid colours per geometric component. Turn them
    # into named Blender material slots for easy face selection and edits.
    col=read(src_geo['c']).reshape(-1,3)[tris[:,0]]
    arr=np.clip(col,0,1)
    srgb=np.rint(255*np.where(arr<=.0031308,arr*12.92,1.055*arr**(1/2.4)-.055)).astype(np.uint32)
    colors=(srgb[:,0]<<16)+(srgb[:,1]<<8)+srgb[:,2]
    unique,ids=np.unique(colors,return_inverse=True)
    me=bpy.data.meshes.new(name)
    me.vertices.add(len(p))
    me.vertices.foreach_set('co',p.ravel())
    me.loops.add(tris.size)
    me.loops.foreach_set('vertex_index',tris.ravel())
    me.polygons.add(len(tris))
    me.polygons.foreach_set('loop_start',np.arange(0,tris.size,3,dtype=np.int32))
    for code in unique: me.materials.append(material(f'{code:06x}',src_geo['mode']))
    me.polygons.foreach_set('material_index',ids.astype(np.int32))
    me.polygons.foreach_set('use_smooth',np.ones(len(tris),dtype=np.bool_))
    me.update(calc_edges=True)
    if 'uv' in src_geo:
        layer=me.uv_layers.new(name='UVMap')
        uv=read(src_geo['uv']).reshape(-1,2)
        layer.data.foreach_set('uv',uv[tris.ravel()].ravel())
    me.normals_split_custom_set_from_vertices(n)
    meshes[idx]=me
    return me

R=Matrix.Rotation(math.pi/2,4,'X')
inv=R.inverted()
objects=[]
destinations=[]
library=[]
for item in src['nodes']:
    name=item['name']
    me=None if item['mesh']<0 else geometry(item['mesh'],name)
    ob=bpy.data.objects.new(name,me)
    destination=groups[item['group']]
    if item['parent']>=0:destination=destinations[item['parent']]
    if 'info' in item:
        info=item['info']
        ob['识别码']=info['id']
        if 'model' in info:
            ob['模型编号']=info['model']
            ob['盲盒系列']=info['seriesName']
            ob['收藏类别']='隐藏款' if info['rare'] else '常规款'
            ob['同行特长']=info['skillName']
            ob['心爱礼物']=info['giftName']
            ob['日常问候']=info['say']
            ob['伙伴故事']=info['story']
            if item['group']=='角色库':destination=series_folders[info['seriesName']]
        if item['group'].endswith('库'):
            destination=collection(info['name'],destination)
            library.append((destination,info,ob))
    destinations.append(destination)
    destination.objects.link(ob)
    if me is None:ob.empty_display_size=.19
    if item['parent']>=0:ob.parent=objects[item['parent']]
    mat=Matrix(np.array(item['matrix']).reshape(4,4).T.copy().tolist())
    ob.matrix_basis=R@mat@inv
    objects.append(ob)
    if name=='风车转轴':
        ob.rotation_mode='XYZ'
        ob.rotation_euler=(0,-.65,0)
        ob.keyframe_insert('rotation_euler',index=1,frame=1)
        ob.rotation_euler.y=-.65-math.tau
        ob.keyframe_insert('rotation_euler',index=1,frame=289)
        act=ob.animation_data.action
        act.name='风车 · 十二秒一周'
        for layer in act.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    for fc in bag.fcurves:
                        for key in fc.keyframe_points:key.interpolation='LINEAR'
for c,info,ob in library:
    c.instance_offset=ob.location
    c.asset_mark()
    c.asset_data.description=info.get('story','孢绒绒 · 风铃谷农场 / '+info['name'])
    c.asset_data.tags.new('风铃谷')
    c.asset_data.tags.new('伙伴' if 'model' in info else ('作物' if 'time' in info else '庭院装饰'))
    if 'model' in info:
        for tag in ('孢绒绒',info['seriesName'],'隐藏款' if info['rare'] else '常规款'):
            c.asset_data.tags.new(tag)
    preview=ROOT/'art'/(info['img']+'.webp')
    assert preview.is_file() or is_preview, 'Missing asset preview '+str(preview)
    if preview.is_file():
        with bpy.context.temp_override(id=c):
            result=bpy.ops.ed.lib_id_load_custom_preview(filepath=str(preview))
            assert 'FINISHED' in result
bpy.context.view_layer.layer_collection.children[assets.name].exclude=True

scene.frame_start=1
scene.frame_end=288
scene.frame_set(1)
scene.render.fps=24
scene.render.engine='CYCLES'
scene.cycles.samples=48
scene.cycles.use_denoising=True
scene.cycles.preview_samples=16
scene.cycles.max_bounces=4
scene.cycles.diffuse_bounces=2
scene.cycles.glossy_bounces=2
scene.cycles.sample_clamp_indirect=2.5
scene.render.resolution_x=2560
scene.render.resolution_y=1440
scene.render.resolution_percentage=100
scene.render.film_transparent=False
scene.render.image_settings.file_format='PNG'
scene.render.filepath='//渲染/孢绒绒风铃谷_'
scene.view_settings.view_transform='Khronos PBR Neutral'
scene.view_settings.exposure=-.04
scene.view_settings.gamma=1
scene.world=bpy.data.worlds.new('高空散射光')
scene.world.use_nodes=True
bg=next(n for n in scene.world.node_tree.nodes if n.type=='BACKGROUND')
bg.inputs['Color'].default_value=(.735,.857,1.,1.)
bg.inputs['Strength'].default_value=.68
def point_at(obj,x=0,y=0,z=0):
    obj.rotation_euler=(Vector((x,y,z))-obj.location).to_track_quat('-Z','Y').to_euler()
def light(name,typ,position,energy,tint,size):
    l=bpy.data.lights.new(name,typ)
    l.energy=energy;l.color=tint
    if typ=='AREA':l.shape='DISK';l.size=size
    else:l.angle=size
    ob=bpy.data.objects.new(name,l)
    lighting.objects.link(ob);ob.location=position;point_at(ob)
light('晨曦 · 主光','SUN',(-7,-4.6,10),2.96,(1.,.89,.708),.167)
light('天窗 · 面光','AREA',(7,-10,11),655,(.731,.89,1.),11)
light('林间 · 轮廓光','AREA',(1,7.5,10),620,(1.,.833,.602),9)
camera=bpy.data.cameras.new('农场全景')
camera.type='ORTHO'
camera.ortho_scale=26
camera.shift_y=.0365
camera.clip_start=.1;camera.clip_end=120
camera.passepartout_alpha=1
cam=bpy.data.objects.new('固定俯视镜头',camera)
lighting.objects.link(cam)
cam.location=(0,-22,20)
point_at(cam)
scene.camera=cam
scene['场景说明']='首帧是农场全景。按空格可播放风车动画。'
info=bpy.data.texts.new('阅读指南 · 孢绒绒风铃谷')
info.write("""孢绒绒 · 风铃谷农场

农场全景
小屋前的「安全的地方」、市集旁的「圣诞许愿星」和拱门下的「远航的故事」在田边等你。

按数字键盘 0 可回到固定俯视镜头。F12 渲染当前画面。
时间线共 288 帧，24 帧每秒。按空格播放风车叶片的循环动画。

移动小屋、农田或角色时，在大纲视图选择对应的父对象。
头部和身体有独立控制点，可直接设置关键帧。「风带来的甜梦」系列的双脚也能单独调整。
场景中的同款模型共享网格。要单独修改其中一个，先让它的网格数据成为单用户副本。
每张网格的材质槽按颜色划分，名称中带有颜色代码。草地道路贴图已打包。

资产浏览器
选择「当前文件」，将需要的模型从缩略图拖入场景。第 06 组位于主场景北面，
包含 16 款孢绒绒、12 种成熟作物和 8 件装饰。可以按系列名或「隐藏款」筛选。
「风带来的甜梦」收录 6 款常规款与隐藏款「甜香的美梦」。
「等礼物的那天」收录 8 款常规款与隐藏款「心愿糖果屋」。

编辑与扩展
要编辑备选模型，勾选大纲视图中该组的复选框，选择模型后按数字键盘小数点聚焦。
伙伴父对象的自定义属性保存了识别码、模型编号、所属系列、同行特长、心爱礼物和伙伴故事。
本场景的 3D 造型依据提供的两张系列全款图制作。独立 HTML 游戏负责存档、经营与收集。
修改此文件只会影响 Blender 工程，游戏端的角色与图鉴需要在对应的源码中更新。
""")
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.camera=cam
            view.overlay.show_overlays=False
            view.shading.type='SOLID'
            view.shading.color_type='TEXTURE'
            view.shading.light='STUDIO'
            view.shading.studio_light='paint.sl'
            view.shading.show_cavity=True
            view.shading.cavity_type='BOTH'
            view.shading.curvature_ridge_factor=.36
            view.shading.curvature_valley_factor=.61
            view.shading.show_shadows=True
            view.shading.shadow_intensity=.31
            view.region_3d.view_distance=18
            view.region_3d.view_location=(0,0,0)
            view.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
            view.region_3d.view_perspective='CAMERA'
            view.region_3d.view_camera_zoom=21
        elif area.type=='TEXT_EDITOR':area.spaces.active.text=info
bpy.context.view_layer.update()
print('FARM',len(objects),'objects',len(meshes),'editable meshes',len(palette),'colours',src['gate'],'gate',flush=True)
assert len(groups['角色库'].all_objects)>90 and len(library)==36
assert bpy.data.images.get('日照草地与村路').packed_file
if is_preview:
    scene.cycles.samples=3
    scene.render.resolution_percentage=40
    scene.render.filepath=str(DIR/'测试.png')
    bpy.ops.render.render(write_still=True)
else:
    assert src['gate'], 'A complete deliverable requires arch.json'
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'孢绒绒风铃谷.blend'),compress=True)
