# Gets the photographed CC0 sources of the realistic world into an empty folder of your choice: python3 -I tools/photo_fetch.py DIR. Then tools/photo_pack.py packs them.
# Where each comes from, and its licence: docs/PHOTO_SOURCES.md. Only pictures, 3D props and one Blender file; nothing in them is run.
import json,urllib.request,os,sys,concurrent.futures as c,zipfile,io
out=sys.argv[1]
def rd(u): return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'curl'}),timeout=120).read()
def amb(a):
    n,res=a; d=out+"/"+n; os.makedirs(d,exist_ok=True)
    if os.path.exists(d+"/a.jpg"): return n+" had"
    z=zipfile.ZipFile(io.BytesIO(rd("https://ambientcg.com/get?file=%s_%s-JPG.zip"%(n,res)))); got=[]
    for i in z.namelist():
        for k,t in (("_Color","a"),("_NormalGL","n"),("_Roughness","r"),("_Metalness","m"),("_Emission","e"),("_AmbientOcclusion","o")):
            if k in i and i.endswith(".jpg"): open(d+"/"+t+".jpg","wb").write(z.read(i)); got.append(t)
    return n+" "+"".join(got)
def hav(a):
    n,res=a; d=out+"/"+n; os.makedirs(d,exist_ok=True); 
    if os.path.exists(d+"/a.jpg"): return n+" had"
    f=json.loads(rd("https://api.polyhaven.com/files/"+n)); got=[]
    for k,t in (("Diffuse","a"),("nor_gl","n"),("Rough","r"),("Metal","m"),("AO","o")):
        if k in f and res in f[k] and "jpg" in f[k][res]: open(d+"/"+t+".jpg","wb").write(rd(f[k][res]["jpg"]["url"])); got.append(t)
    return n+" "+"".join(got)
def mod(n):
    d=out+"/M_"+n; f=json.loads(rd("https://api.polyhaven.com/files/"+n))["gltf"]["1k"]["gltf"]; os.makedirs(d,exist_ok=True); open(d+"/"+os.path.basename(f["url"]),"wb").write(rd(f["url"]))
    for p,q in f.get("include",{}).items():
        assert ".." not in p and not p.startswith("/"); os.makedirs(os.path.dirname(d+"/"+p),exist_ok=True); open(d+"/"+p,"wb").write(rd(q["url"]))
    return "model "+n+" "+str(len(f.get("include",{})))
def sky(a): n,res=a; open(out+"/%s_%s.hdr"%a,"wb").write(rd("https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/%s/%s_%s.hdr"%(res,n,res))); return "sky "+n
def t(j):
    try: return j[0](j[1])
    except Exception as e: return "ERR %s %s"%(j[1],e)
A=[(amb,(x,"1K")) for x in "Facade002 Facade019A Facade019B Facade021B Facade023B Facade024B Facade025B Facade007 Facade009".split()]
P=[(hav,(x,"1k")) for x in "concrete_wall_008 concrete_layers_02 brushed_concrete_03 worn_asphalt asphalt_04 corrugated_iron_02 metal_plate_02 concrete_floor_worn_001 blue_metal_plate concrete_panels anti_slip_concrete rubber_tiles gravel_concrete denim_fabric_06 fabric_leather_01".split()]
M=[(mod,x) for x in "exterior_aircon_unit modular_airduct_rectangular_01 modular_airduct_circular_01 modular_fire_escape modular_industrial_pipes_01 utility_box_01 utility_box_02 modular_chainlink_fence security_light concrete_road_barrier flood_lights modular_pipes".split()]
K=[(sky,("kloofendal_48d_partly_cloudy_puresky","4k"))]
with c.ThreadPoolExecutor(8) as p: 
    for r in p.map(t,A+P+M+K): print(r)
