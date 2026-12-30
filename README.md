# Scrap Cats

![Свалка Болтика](screenshot.png)

Зажмите левую кнопку мыши, проведите магнитом по металлолому и отпустите над дробилкой справа. За первые 25 монет можно увеличить радиус и вместимость магнита.

## Запуск

В корне проекта выполните `python3 -m http.server 8080 --directory docs` и откройте http://localhost:8080/. Готовая сборка работает без установки Godot.

Для разработки откройте project.godot в Godot 4.7.2. С установленными шаблонами экспорта обновите веб-сборку командой `godot --headless --export-release Web docs/index.html`.

## GitHub Pages

В [Settings → Pages](https://github.com/lightvdv/scrap_factory/settings/pages) выберите Deploy from a branch → main → /docs → Save. После успешного развёртывания игра будет доступна на https://lightvdv.github.io/scrap_factory/.

Версия игры — 0.1.0.
