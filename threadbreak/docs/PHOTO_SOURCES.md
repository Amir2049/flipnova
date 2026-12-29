# Where the photographs come from (12.0)
Everything here is **CC0 1.0** (free to use and change, no credit needed; we name it all the same). Got by `tools/photo_fetch.py`, packed by `tools/photo_pack.py`. No picture in the game was made by an AI.

| In the game | What | Source |
|---|---|---|
| `models/photo/face_a`, `face_d` | eight house fronts: Facade019B, 024B, 025B, 023B, 021B, 002, 019A, 009 | ambientCG, https://ambientcg.com (licence: https://docs.ambientcg.com/license/) |
| `models/photo/ground_a`, `ground_d` | concrete_floor_worn_001, concrete_wall_008, corrugated_iron_02, metal_plate_02, blue_metal_plate, gravel_concrete, denim_fabric_06, fabric_leather_01 | Poly Haven, https://polyhaven.com (licence: https://polyhaven.com/license) |
| `models/photo/sky` | kloofendal_48d_partly_cloudy_puresky (a clear day; until the middle of 12.0 it was an evening, belfast_sunset_puresky) | Poly Haven |
| `models/him.glb`, `sever.glb`, `offcut.glb` | the bodies start from the realistic body of the Human Base Meshes bundle 1.4.1; clothes, hair, masks and tools are made in `tools/blender/people.py` | Blender Studio, https://www.blender.org/download/demo-files/ (CC0) |

What the script changes: warm colours lose their warmth (nothing in this game is brown), dark walls get a little light, sizes come down to 1024 and 512, the sky keeps its upper half and is stored as the square root of the light. What the shader changes by day (`shaders/real.gdshaderinc`, `DAY`): no window is lit, glass shows the sky, roofs are dry.
