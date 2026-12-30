extends SceneTree

# Run with a fresh XDG_DATA_HOME to keep the player's save intact.
func _initialize():
	call_deferred("run")

func click_at(pos,down):
	var event = InputEventMouseButton.new()
	event.position = pos
	event.button_index = MOUSE_BUTTON_LEFT
	event.pressed = down
	return event

func run():
	if FileAccess.file_exists("user://factory.json"):
		printerr("Set XDG_DATA_HOME to an empty temporary directory.")
		quit(1)
		return
	var yard = load("res://yard.tscn").instantiate()
	root.add_child(yard)
	var sales = 0
	while yard.order<10 and sales<250:
		var kind = yard.request()[1]
		var item = yard.pile.filter(func(s): return kind==-1 or kind==s.kind)
		if item.is_empty(): break
		var start = item[0].p
		var old = yard.order
		yard._input(click_at(start,true))
		yard._input(click_at(Vector2(1000,380),false))
		sales+=1
		if old!=yard.order: print("Completed ",old+1," in ",sales," total sales")
	var before = yard.cash
	yard._process(5.0)
	var passed = yard.order==10 and yard.cash==before+25
	quit(0 if passed else 1)
