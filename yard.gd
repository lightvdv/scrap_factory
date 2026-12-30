extends Node2D

const INK = Color("202d40")
const GOLD = Color("ffca49")
const MILK = Color("fff5da")
const RED = Color("f05b43")
const TEAL = Color("369e99")
const SHOP = Rect2(876,606,296,70)
var cash := 0
var level := 0
var tip := Vector2(390,270)
var held := false
var pile := []
var loadout := []
var sparks := []
var time := 0.0
var flash := 0.0
var reward := 0
var font := FontVariation.new()

func _ready():
	font.base_font = ThemeDB.fallback_font
	font.variation_embolden = 0.65
	for i in 24:
		pile.append({"p":spawn(i),"kind":i%4,"angle":randf_range(-1,1),"slot":i})

func spawn(i):
	return Vector2(83+100*(i%8),320+106*floor(i/8.0))+Vector2(randf_range(-22,22),randf_range(-21,21))

func price():
	return 25*(level+1)

func _input(e):
	if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT:
		if e.pressed and SHOP.has_point(e.position):
			if cash >= price() and level < 5:
				cash -= price()
				level += 1
			return
		held = e.pressed
	elif not (held and e is InputEventMouseMotion):
		return
	tip = e.position.clamp(Vector2(45,210),Vector2(1150,553))
	if not held:
		if tip.x > 855:
			sell()
		else:
			for s in loadout:
				s.p = s.p.clamp(Vector2(35,266),Vector2(814,558))
			loadout.clear()

func sell():
	if loadout.is_empty(): return
	tip = Vector2(825,210)
	reward = 0
	for s in loadout:
		reward += [2,3,4,5][s.kind]
		s.p = spawn(s.slot)
	cash += reward
	loadout.clear()
	flash = 1
	for i in 30:
		sparks.append([Vector2(1016,402),Vector2(randf_range(-280,280),randf_range(-470,-160))])

func _process(dt):
	time += dt
	flash = maxf(0,flash-dt)
	for s in sparks:
		s[0] += s[1]*dt
		s[1].y += dt*920
	if flash == 0: sparks.clear()
	if held:
		for s in pile:
			if loadout.size() >= 4+level*2: break
			if not loadout.has(s) and tip.distance_to(s.p)<99+level*12:
				loadout.append(s)
		for i in loadout.size():
			var target = tip+Vector2((i%4-1.5)*31,12+floor(i/4.0)*26)
			var s = loadout[i]
			s.p = s.p.lerp(target,1-exp(-dt*18))
			s.angle += dt*2
	queue_redraw()

func box(x,y,w,h,c,r=0,b=0):
	var style = StyleBoxFlat.new()
	style.bg_color = c
	style.set_corner_radius_all(r)
	style.set_border_width_all(b)
	style.border_color = INK
	draw_style_box(style,Rect2(x,y,w,h))

func dot(x,y,r,c,b=0):
	if b: draw_circle(Vector2(x,y),r+b,INK,true,-1,true)
	draw_circle(Vector2(x,y),r,c,true,-1,true)

func line(x,y,u,v,c,w):
	draw_line(Vector2(x,y),Vector2(u,v),c,w,true)

func label(t,x,y,size,c=INK):
	draw_string(font,Vector2(x-font.get_string_size(t,0,-1,size).x/2,y),t,0,-1,size,c)

func gear(x,y,r,color,angle):
	draw_set_transform(Vector2(x,y),angle,Vector2.ONE*r/24)
	for i in 4:
		var p=Vector2.from_angle(i*PI/4)*23
		draw_line(-p,p,INK,15,true)
		draw_line(-p,p,color,9,true)
	dot(0,0,17,color,3)
	dot(0,0,8,INK)
	draw_set_transform(Vector2.ZERO)

func scrap(s):
	var p = s.p
	if not loadout.has(s):
		box(p.x-24,p.y+13,55,13,Color("442d382f"),7)
	if s.kind==0:
		gear(p.x,p.y,24,Color("95b4bd"),s.angle)
		return
	draw_set_transform(p,s.angle)
	match s.kind:
		1:
			box(-9,-22,18,45,Color("9bb9c7"),4,3)
			for y in range(0,18,6): line(-6,y,6,y-3,INK,2)
			box(-18,-22,36,16,Color("c5e0e4"),4,3)
		2:
			box(-17,-22,34,44,RED,6,3)
			box(-14,-9,28,18,MILK)
			dot(0,0,6,RED)
			for y in [-23,17]: box(-19,y,38,7,Color("bed1cd"),3,2)
		3:
			box(-10,-25,20,10,INK,3)
			box(-17,-19,34,43,TEAL,5,3)
			box(-14,-16,28,10,GOLD,2)
			label("+",0,16,22,MILK)
	draw_set_transform(Vector2.ZERO)

func cat():
	var orange = Color("f79138")
	draw_set_transform(Vector2(1015,284+sin(time*3)*4))
	for k in [-1,1]:
		for j in [0,1]:
			var w = 82-j*5
			draw_colored_polygon(PackedVector2Array([Vector2(k*w,-84+j*10),Vector2(k*w,0),Vector2(k*22,-31)]),INK if j==0 else orange)
	box(-85,-52,170,124,orange,55,6)
	for k in [-1,1]:
		dot(31*k,2,8,INK)
		dot(29*k,-1,2,MILK)
		for y in [12,24]: line(65*k,y,99*k,y+(y-18),INK,4)
		dot(13*k,24,17,MILK)
		draw_arc(Vector2(9*k,20),9,0,PI,14,INK,3,true)
	dot(0,16,6,INK)
	box(-65,-113,130,67,GOLD,32,5)
	box(-12,-118,24,56,GOLD,7,4)
	box(-80,-68,160,21,GOLD,9,5)
	draw_set_transform(Vector2.ZERO)

func crusher():
	box(865,366,309,211,Color("247579"),22,6)
	box(866,420,300,134,TEAL,17,4)
	cat()
	box(851,326,329,111,GOLD,17,6)
	box(866,339,298,83,INK,10)
	for i in 5:
		gear(900+56*i,380,29,Color("a7c2c6"),time*(1+flash*9)*(-1 if i%2 else 1))
	for x in [940,1090]: box(x,314,43,30,MILK,14,4)
	box(896,462,238,64,INK,10)
	label("СБРОСЬ!" if held and tip.x>855 else "ДРОБИЛКА",1015,504,28,GOLD if held else MILK)
	for x in [883,1148]:
		for y in [452,536]: dot(x,y,5,MILK,2)
	for s in sparks: dot(s[0].x,s[0].y,5,GOLD)
	if flash>0:
		label("+%d" % reward,1016,155-45*(1-flash),42)

func _draw():
	box(0,0,1200,720,Color("92d9dd"))
	dot(694,171,53,Color("ffedb3"))
	for i in 8:
		var x = i*174-31
		var y = 150+i%3*22
		box(x,y,130,128,Color("69b1bc"))
		box(x+15,y-51,25,60,Color("69b1bc"))
		for j in 4: box(x+10+j*30,y+14,19,24,Color("88cacf"))
		for j in 3: dot(x+30+j*21,y-70-9*j,10+j*4,Color("ffffff69"))
	box(0,238,1200,370,Color("edc68d"))
	for i in 38:
		box(i*33,205,33,56,Color("ac7960"),3,2)
		dot(i*33+16,217,2,INK)
	box(0,239,1200,20,Color("865947"),0,3)
	for i in 107:
		box(i*137%1200,268+i*73%304,6+i%15,5,Color("d9ad73"),3)
	for i in 12: box(835,271+i*26,6,16,MILK,2)
	for s in pile:
		if not loadout.has(s): scrap(s)
	crusher()
	# Crane rail and electromagnet
	var x=tip.x
	var y=tip.y
	box(0,75,1200,16,INK)
	for dx in [-11,11]: line(x+dx,82,x+dx,y-43,INK,5)
	box(x-41,70,82,34,GOLD,7,5)
	for dx in [-23,23]: dot(x+dx,87,6,INK)
	if held:
		draw_circle(tip,99+12*level,Color("fff9c84d"))
		draw_arc(tip,99+12*level,0,TAU,72,MILK,3,true)
	for s in loadout: scrap(s)
	box(x-33,y-59,66,40,RED,8,5)
	box(x-52,y-34,104,32,INK,7)
	for i in 5: line(x-43+i*18,y-8,x-32+i*18,y-28,GOLD,9)
	box(x-48,y-8,96,10,Color("c9e0df"),3,3)
	box(0,0,1200,73,INK)
	gear(47,36,24,GOLD,time*0.4)
	label("SCRAP CATS",212,49,36,MILK)
	label("ГРУЗ   %d / %d" % [loadout.size(),4+2*level],636,46,26,MILK)
	dot(968,36,19,GOLD,3)
	dot(968,36,12,Color("e29532"))
	label("$",968,44,19,GOLD)
	label("%d" % cash,1080,49,35,GOLD)
	box(0,591,1200,129,INK)
	label("Собери лом и отпусти над дробилкой",435,641,32,MILK)
	label("Зажми кнопку мыши или веди пальцем",435,681,22,Color("96d5d1"))
	box(876,606,296,70,GOLD if cash>=price() else Color("adc5ce"),14)
	label("Магнит +   $%d" % price() if level<5 else "Магнит  MAX",1024,651,27)
	label("Scrap Cats  •  v"+ProjectSettings.get_setting("application/config/version"),1024,705,17,MILK)
