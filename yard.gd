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

# Order fields: part name, required scrap (-1 means any), quantity, payout.
const ORDERS = [
	["Каркас", -1, 8, 25], ["Редуктор", 0, 5, 45], ["Крепления", 1, 7, 60],
	["Проводка", 4, 6, 80], ["Питание", 3, 8, 95], ["Консервы", 2, 10, 120],
	["Процессор", 5, 8, 140], ["Катушки", 4, 10, 180], ["Генератор тунца", -1, 60, 300]
]
const VALUES = [2,3,4,5,9,14]
const NAMES = ["Шестерни","Болты","Банки","Батарейки","Медные катушки","Микросхемы"]
const SAVEPATH = "user://factory.json"
const MILL = Rect2(589,606,268,70)
var aim := tip
var mill := 0
var order := 0
var progress := 0
var buff := 0.0
var cooldown := 0.0
var notice := ""
var notice_time := 0.0
var styles := {}
var tuna_timer := 0.0

func stage():
	return mini(2,order/3)

func request():
	if order < ORDERS.size(): return ORDERS[order]
	return ["Заказ Барона", (order-9)%6, 12, 200]

func save_game():
	var file = FileAccess.open(SAVEPATH,FileAccess.WRITE)
	if file:
		file.store_string(JSON.stringify([cash,level,mill,order,progress]))

func _ready():
	font.base_font = ThemeDB.fallback_font
	font.variation_embolden = 0.65
	if FileAccess.file_exists(SAVEPATH):
		var data = JSON.parse_string(FileAccess.get_file_as_string(SAVEPATH))
		if data is Array and data.size()==5 and data.all(func(n): return n is float and n>=0):
			cash = int(data[0])
			level = mini(5,int(data[1]))
			mill = mini(5,int(data[2]))
			order = int(data[3])
			progress = int(data[4])
	for i in 24:
		pile.append({"p":spawn(i),"kind":0,"angle":randf_range(-1,1),"slot":i})
	stock()

func stock():
	var kinds = range(24)
	kinds.shuffle()
	for i in 24:
		pile[i].kind = kinds[i]%(4+stage())

func spawn(i):
	return Vector2(83+100*(i%8),320+106*floor(i/8.0))+Vector2(randf_range(-22,22),randf_range(-21,21))

func price():
	return 25*(level+1)*(level+1)

func mill_price():
	return 50*(mill+1)*(mill+1)

func message(t):
	notice = t
	notice_time = 2.5

func _input(e):
	if e is InputEventMouseMotion:
		if held and (e.button_mask & MOUSE_BUTTON_MASK_LEFT)==0:
			cancel_drag()
		if held or (e.position.y>=260 and e.position.y<591 and e.position.x<840):
			move_to_cursor(e.position)
		return
	if not (e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT): return
	if e.pressed:
		if SHOP.has_point(e.position) or MILL.has_point(e.position):
			var magnet = SHOP.has_point(e.position)
			var cost = price() if magnet else mill_price()
			if (level if magnet else mill) == 5: return
			if cash < cost:
				message("Не хватает $%d" % (cost-cash))
				return
			cash -= cost
			if magnet: level += 1
			else: mill += 1
			save_game()
			return
		if Rect2(923,163,184,166).has_point(e.position):
			if cooldown<=0:
				buff = 12
				cooldown = 45
				message("Мур-р! Двойная цена лома")
			else: message("Болтик отдыхает ещё %d с" % ceili(cooldown))
			return
		if e.position.y>=591 or e.position.y<255: return
		aim = bounded(e.position)
		held = true
		move_to_cursor(e.position)
	elif held:
		move_to_cursor(e.position)
		held = false
		if aim.x > 845:
			sell()
			aim = Vector2(818,276)
		else: cancel_drag()

func bounded(p):
	return p.clamp(Vector2(54,275),Vector2(1146,553))

func _notification(what):
	if what==NOTIFICATION_APPLICATION_FOCUS_OUT and held: cancel_drag()

func cancel_drag():
	held = false
	for s in loadout: s.p = spawn(s.slot)
	loadout.clear()

# Test the entire cursor segment so fast swipes work even at low frame rates.
func move_to_cursor(p):
	var start = aim
	aim = bounded(p)
	if not held: return
	var candidates := []
	for s in pile:
		if loadout.has(s): continue
		var near = start if start==aim else Geometry2D.get_closest_point_to_segment(s.p,start,aim)
		if near.distance_to(s.p)<=99+12*level: candidates.append(s)
	candidates.sort_custom(func(a,b): return start.distance_squared_to(a.p)<start.distance_squared_to(b.p))
	for s in candidates:
		if loadout.size()>=4+level*2: break
		loadout.append(s)

func sell():
	if loadout.is_empty(): return
	var job = request()
	reward = 0
	for s in loadout:
		reward += (VALUES[s.kind]+mill*2)*(2 if buff>0 else 1)
		if job[1]==-1 or job[1]==s.kind: progress+=1
		s.p = spawn(s.slot)
	if progress>=job[2]:
		reward += job[3]
		order+=1
		progress=0
		stock()
		message("Генератор запущен!" if order==9 else "Заказ выполнен! +$%d" % [job[3]])
	cash += reward
	loadout.clear()
	save_game()
	flash = 1
	sparks.clear()
	for i in 30:
		sparks.append([Vector2(1016,402),Vector2(randf_range(-280,280),randf_range(-470,-160))])

func _process(dt):
	tip = tip.lerp(aim,1-exp(-dt*32))
	if order>=9:
		tuna_timer += dt
		if tuna_timer>=5:
			tuna_timer -= 5
			cash += 25
			save_game()
	buff = maxf(0,buff-dt)
	cooldown = maxf(0,cooldown-dt)
	notice_time -= dt
	time += dt
	flash = maxf(0,flash-dt)
	for s in sparks:
		s[0] += s[1]*dt
		s[1].y += dt*920
	if flash == 0: sparks.clear()
	for i in loadout.size():
		var target = tip+Vector2((i%4-1.5)*31,12+floor(i/4.0)*26)
		var s = loadout[i]
		s.p = s.p.lerp(target,1-exp(-dt*24))
		s.angle += dt*2
	queue_redraw()

func box(x,y,w,h,c,r=0,b=0):
	if not r and not b:
		draw_rect(Rect2(x,y,w,h),c)
		return
	var key = Vector3i(c.to_rgba32(),r,b)
	if styles.has(key):
		draw_style_box(styles[key],Rect2(x,y,w,h))
		return
	var style = StyleBoxFlat.new()
	styles[key] = style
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
		if s.kind==request()[1]:
			dot(p.x,p.y,36,Color("fff5da66"))
			draw_arc(p,36,0,TAU,40,MILK,3,true)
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
		4:
			box(-19,-23,38,46,INK,6)
			for y in range(-17,16,7):
				box(-15,y,30,7,Color("ff8742"),3,1)
				line(-8,y+1,-8,y+5,MILK,3)
		5:
			for i in range(-12,13,8):
				line(i,-25,i,25,INK,5)
				line(-25,i,25,i,INK,5)
			box(-19,-19,38,38,Color("8261bd"),5,3)
			box(-10,-10,20,20,GOLD,3,2)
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
		if buff>0:
			draw_arc(Vector2(31*k,5),8,PI,TAU,12,INK,5,true)
			dot(48*k,13,6,RED)
		else:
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
		gear(900+56*i,380,29,Color("a7c2c6"),time-flash*6*(-1 if i%2 else 1))
	for x in [940,1090]: box(x,314,43,30,MILK,14,4)
	box(896,462,238,64,INK,10)
	label("СБРОСЬ!" if held and aim.x>845 else "ДРОБИЛКА",1015,504,28,GOLD if held else MILK)
	for x in [883,1148]:
		for y in [452,536]: dot(x,y,5,MILK,2)
	for s in sparks: dot(s[0].x,s[0].y,5,GOLD)
	box(895,104,242,48,INK,20)
	if flash>0:
		label("+$%d" % reward,1016,139,31,GOLD)
	elif buff>0:
		label("МУР x2   %d с" % ceili(buff),1016,137,24,GOLD)
	elif cooldown>0:
		label("Отдых  %d с" % ceili(cooldown),1016,137,22,MILK)
	else:
		label("Погладь меня!",1016,137,23,MILK)

func _draw():
	var sky = [Color("92d9dd"),Color("ffac77"),Color("465483")][stage()]
	var building = [Color("69b1bc"),Color("b66063"),Color("313961")][stage()]
	var glass = [Color("88cacf"),GOLD,Color("ceadff")][stage()]
	box(0,0,1200,720,sky)
	if stage()==2:
		for i in 32: dot(i*97%1200,95+i*43%85,2,MILK)
	dot(694,171,53,Color("ffedb3"))
	for i in 8:
		var x = i*174-31
		var y = 150+i%3*22
		box(x,y,130,128,building)
		box(x+15,y-51,25,60,building)
		for j in 4: box(x+10+j*30,y+14,19,24,glass)
		for j in 3: dot(x+30+j*21,y-70-9*j,10+j*4,Color("ffffff69"))
	box(0,238,1200,370,[Color("edc68d"),Color("e5a67a"),Color("9f9eb9")][stage()])
	for i in 38:
		box(i*33,205,33,56,Color("ac7960"),3,2)
		dot(i*33+16,217,2,INK)
	box(0,239,1200,20,Color("865947"),0,3)
	for i in 107:
		box(i*137%1200,268+i*73%304,6+i%15,5,Color("593c4526"),3)
	for i in 12: box(835,271+i*26,6,16,MILK,2)
	for s in pile:
		if not loadout.has(s): scrap(s)
	crusher()
	# Crane rail and electromagnet
	var x=tip.x
	var y=tip.y
	box(0,75,1200,16,INK)
	for dx in [-11,11]:
		if x+dx>895 and x+dx<1137:
			line(x+dx,82,x+dx,104,INK,5)
			line(x+dx,152,x+dx,y-43,INK,5)
		else: line(x+dx,82,x+dx,y-43,INK,5)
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
	box(24,112,539,100,INK,18)
	var job = request()
	var count = "%d/9" % mini(9,order+1)
	label("ГЕНЕРАТОР ТУНЦА   •   "+count if order<9 else "ТУНЕЦ   +$25 КАЖДЫЕ 5 С",293,142,20,GOLD)
	label(job[0]+"   +$%d" % job[3],293,177,27,MILK)
	for i in 9: box(45+i*56,189,49,8,GOLD if i<order else (TEAL if i==order else Color("46556a")),4)
	box(0,0,1200,73,INK)
	gear(47,36,24,GOLD,time*0.4)
	label("SCRAP CATS",212,49,36,MILK)
	label(["Дедушкина свалка","Медный порт","Технопарк"][stage()],498,46,22,GOLD)
	label("ГРУЗ  %d / %d" % [loadout.size(),4+2*level],792,46,24,MILK)
	dot(968,36,19,GOLD,3)
	dot(968,36,12,Color("e29532"))
	label("$",968,44,19,GOLD)
	label("%d" % cash,1080,49,35,GOLD)
	box(0,591,1200,129,INK)
	var part = "Любой лом" if job[1]<0 else NAMES[job[1]]
	var goal = "%s   %d / %d" % [part,progress,job[2]]
	label(notice if notice_time>0 else goal,291,633,26,GOLD if notice_time>0 else MILK)
	box(37,647,510,10,Color("4a5766"),5)
	if progress: box(37,647,510.0*progress/job[2],10,TEAL,5)
	label("Зажми мышь, веди лом к дробилке и отпусти",291,691,19,Color("96d5d1"))
	upgrade(MILL,"Дробилка",mill,mill_price(),"+$2 за предмет")
	upgrade(SHOP,"Магнит",level,price(),"+2 места и радиус")
	label("Scrap Cats  •  v"+ProjectSettings.get_setting("application/config/version"),1024,705,17,MILK)

func upgrade(rect,title,rank,cost,detail):
	var x = rect.get_center().x
	box(rect.position.x,606,rect.size.x,70,GOLD if cash>=cost and rank<5 else Color("adc5ce"),14)
	label(title+("   $%d" % cost if rank<5 else "   MAX"),x,636,23)
	label(detail if rank<5 else "Уровень 5",x,661,17)
