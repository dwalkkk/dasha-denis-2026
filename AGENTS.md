# Даша и Денис · 2026
Локальная браузерная игра без сборщика. Основная ветка `main`. Этап 1 содержит играбельный макет, не готовые последующие главы. Не добавлять удалённый репозиторий и не публиковать без отдельной команды.

## Границы веток
| Задача | Собственные файлы |
|---|---|
| Вступление / `feat/vk-intro` | `vk-intro.js`, `vk-intro.css` |
| Герои и Твикс / `art/heroes-and-twix` | `sprites.js`, новые нейтральные атласы героев |
| Зимняя Пермь | `perm-map.js`, собственные декорации |
| Интерьеры, DDX и задания | `perm-interiors.js`, `perm-minigames.js`, собственные ресурсы помещений |
| Главы и материалы | `data.js`, новые материалы только с разрешения владельца |
| Финал / `feat/finale-proposal-and-epilogue` | `proposal-epilogue.js`, `finale-controls.css` |

`app.js`, `trail.js`, `interiors.js`, `minigames.js`, `index.html`, оболочка, Foley, Rust и проверки принадлежат интеграционной ветке. Не редактировать их ради обычной замены заглушки. Контракты см. в PROJECT_CONTEXT.md.

## Инварианты
Vanilla JS, Canvas 2D и Web Audio с запасным HTML-воспроизведением. Один локальный шрифт MinecraftPixel. Только событийные звуки и шумы, без музыкальной фонограммы. Все ресурсы относительны; ссылки на модули версии `?v=1`. Квадратные пиксели, без сглаживания, тени на юго-восток. Подписи через CrispText поверх кадра, не в запечённых тайлах. Видимая подсказка взаимодействия одна; на телефоне без подсказок клавиатуры, кнопки не меньше 44 CSS px.

## Запуск и проверка
Из корня дважды нажать `start-local.bat` или выполнить:
```text
cargo run --manifest-path tools/Cargo.toml --locked --offline --bin md-game
cargo run --manifest-path tools/Cargo.toml --locked --offline --bin md-pages-check
cargo run --manifest-path tools/Cargo.toml --locked --offline --bin md-audio-catalog -- --check
cargo test --manifest-path tools/Cargo.toml --locked --offline
python -B tests/check_clean.py
python -B tests/playtest_smoke.py
```
PowerShell: `Get-ChildItem -File -Filter *.js | ForEach-Object { node --check $_.FullName; if ($LASTEXITCODE) { throw $_.Name } }`. Для дымового теста нужны Python, пакет Playwright, установленные Chromium и WebKit. Снимки проверки возникают только в исключённом `docs/evidence/`.
