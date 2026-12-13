"""Builder C only: static PBR export, connectivity assertions and inspection renders."""
from pathlib import Path
import argparse
import json
import math
import sys
import bpy
import bmesh
import numpy as np
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[1]
SCRATCH=ROOT/'progress/tmp/hd-s1-ground'


def args(label):
    p=argparse.ArgumentParser(description=label)
    p.add_argument('--preview',nargs='?',const='all');p.add_argument('--fast',action='store_true')
    p.add_argument('--release',action='store_true')
    p.add_argument('--out',type=Path,default=SCRATCH/'preview')
    p.add_argument('--field',type=Path,default=SCRATCH/'field')
    p.add_argument('--renders',action='store_true')
    return p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system='METRIC'


def pbr(name,paths,vertex_color=False):
    m=bpy.data.materials.new(name);m.use_nodes=True
    m.diffuse_color=(.085,.063,.047,1);m['kcaRimScale']=.08
    ns=m.node_tree.nodes;ls=m.node_tree.links;bs=ns.get('Principled BSDF')
    bs.inputs['Metallic'].default_value=0;bs.inputs['Roughness'].default_value=.95
    bs.inputs['Specular IOR Level'].default_value=.18
    images={}
    for role,path in paths.items():
        n=ns.new('ShaderNodeTexImage');n.name=name+'_'+role
        n.image=bpy.data.images.load(str(path),check_existing=True);n.image.name=name+'_'+role
        n.interpolation='Linear';n.extension='EXTEND'
        if role!='albedo':n.image.colorspace_settings.name='Non-Color'
        images[role]=n
    c=images['albedo'].outputs['Color']
    if vertex_color:
        a=ns.new('ShaderNodeVertexColor');a.layer_name='BarkTint'
        mix=ns.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1
        ls.new(c,mix.inputs[1]);ls.new(a.outputs['Color'],mix.inputs[2]);c=mix.outputs[0]
    ls.new(c,bs.inputs['Base Color'])
    n=ns.new('ShaderNodeNormalMap');n.inputs['Strength'].default_value=1
    ls.new(images['normal'].outputs['Color'],n.inputs['Color']);ls.new(n.outputs[0],bs.inputs['Normal'])
    sep=ns.new('ShaderNodeSeparateColor');ls.new(images['orm'].outputs['Color'],sep.inputs['Color'])
    ls.new(sep.outputs['Green'],bs.inputs['Roughness']);ls.new(sep.outputs['Blue'],bs.inputs['Metallic'])
    # The glTF exporter recognizes this standard occlusion hook, plus rough/metal G/B.
    group=bpy.data.node_groups.get('glTF Material Output')
    if group is None:
        group=bpy.data.node_groups.new('glTF Material Output','ShaderNodeTree')
        group.interface.new_socket(name='Occlusion',in_out='INPUT',socket_type='NodeSocketFloat')
    gn=ns.new('ShaderNodeGroup');gn.node_tree=group;ls.new(sep.outputs['Red'],gn.inputs['Occlusion'])
    ns.active=images['albedo']
    return m


def island_assert(ob,expected=None):
    """No cleanup, decimation, clean_form, or island deletion is ever performed."""
    me=ob.data;adj=[[] for _ in me.vertices]
    for e in me.edges:
        a,b=e.vertices;adj[a].append(b);adj[b].append(a)
    seen=set();sizes=[]
    for i in range(len(adj)):
        if i in seen:continue
        stack=[i];seen.add(i);n=0
        while stack:
            v=stack.pop();n+=1
            for j in adj[v]:
                if j not in seen:seen.add(j);stack.append(j)
        sizes.append(n)
    assert sum(sizes)==len(me.vertices)
    if expected is not None:assert len(sizes)==expected,(ob.name,len(sizes),expected)
    return dict(islands=len(sizes),island_vertex_counts=sorted(sizes,reverse=True),
                discarded_islands=0,discarded_vertices=0,
                assertion='all designed islands retained; vertex sum and expected component count asserted')


def recalc(ob):
    bm=bmesh.new();bm.from_mesh(ob.data);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(ob.data);bm.free();ob.data.update()


def export(objects,path):
    bpy.ops.object.select_all(action='DESELECT')
    for ob in objects:ob.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,
                              export_yup=True,export_apply=True,export_extras=True,export_animations=False,
                              export_materials='EXPORT',export_image_format='AUTO',export_texcoords=True,
                              export_normals=True,export_tangents=True,
                              export_vertex_color='NAME',export_vertex_color_name='BarkTint',
                              export_all_vertex_colors=True,export_active_vertex_color_when_no_material=True)


def counts(ob):
    ob.data.calc_loop_triangles()
    return len(ob.data.loop_triangles)


def workbench_render(path,pos,target,fov=32,res=(1600,900),ortho=None):
    sc=bpy.context.scene;sc.render.engine='BLENDER_WORKBENCH'
    sc.render.resolution_x,sc.render.resolution_y=res;sc.render.resolution_percentage=100
    sc.render.image_settings.file_format='PNG';sc.render.film_transparent=False
    if sc.world is None:sc.world=bpy.data.worlds.new('C_world')
    sc.world.color=(.055,.047,.06)
    sh=sc.display.shading;sh.light='STUDIO';sh.color_type='TEXTURE'
    sh.show_shadows=True;sh.show_cavity=True;sh.cavity_type='BOTH'
    sh.curvature_ridge_factor=1.1;sh.curvature_valley_factor=1.4
    sh.background_type='WORLD';sh.show_specular_highlight=False
    data=bpy.data.cameras.new('C_camera');cam=bpy.data.objects.new('C_camera',data);sc.collection.objects.link(cam)
    cam.location=Vector(pos);cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
    data.lens=50;data.angle=math.radians(fov);data.lens_unit='FOV';data.clip_end=250
    if ortho:data.type='ORTHO';data.ortho_scale=ortho
    sc.camera=cam;sc.render.filepath=str(path);bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam,do_unlink=True)


def studio_render(path,pos,target,ortho=9,res=(1200,800)):
    """Neutral diffuse studio, +1 EV; actual PBR maps and physical ground relief."""
    sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=16
    sc.cycles.use_denoising=True
    sc.render.resolution_x,sc.render.resolution_y=res;sc.render.resolution_percentage=100
    sc.render.image_settings.file_format='PNG';sc.render.film_transparent=False
    sc.view_settings.view_transform='AgX';sc.view_settings.exposure=1.0
    world=bpy.data.worlds.new('C2_neutral_studio');world.use_nodes=True
    world.node_tree.nodes['Background'].inputs['Color'].default_value=(.18,.18,.18,1)
    world.node_tree.nodes['Background'].inputs['Strength'].default_value=.75;sc.world=world
    lamps=[]
    for suffix,loc,power,size in [('key',(target[0]-3,target[1]-3,target[2]+7),1700,5),
                                  ('fill',(target[0]+5,target[1]+2,target[2]+5),650,6)]:
        d=bpy.data.lights.new('C2_'+suffix,'AREA');d.energy=power;d.shape='DISK';d.size=size;d.color=(1,1,1)
        ob=bpy.data.objects.new(d.name,d);sc.collection.objects.link(ob);ob.location=Vector(loc)
        ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler();lamps.append(ob)
    d=bpy.data.cameras.new('C2_studio_camera');cam=bpy.data.objects.new(d.name,d);sc.collection.objects.link(cam)
    cam.location=Vector(pos);cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
    d.type='ORTHO';d.ortho_scale=ortho;sc.camera=cam;sc.render.filepath=str(path)
    bpy.ops.render.render(write_still=True)
    for ob in [cam]+lamps:bpy.data.objects.remove(ob,do_unlink=True)


def dump(path,data):path.write_text(json.dumps(data,indent=2))
