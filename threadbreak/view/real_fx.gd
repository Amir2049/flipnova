extends "res://view/plus.gd"
# What moves in a blow, for the real world (view/real.gd): the same brushes of light and moves of the eye as view/plus.gd, without its drawn lines, halo, paper and painted light. Only looks.
func _lines() -> void: pass
func shine(_m: ShaderMaterial) -> void: pass
func setup(main, s: ShaderMaterial, c: Camera3D, grain: Texture2D, ink: Color) -> void: super(main, s, c, grain, ink); halo.visible = false; light = null
func _moment(_dt: float) -> void: halo.visible = false; word.visible = false; if m.art and "sheet" in m.art: m.art.sheet.visible = false
func _great(_e: Dictionary) -> void: pass
