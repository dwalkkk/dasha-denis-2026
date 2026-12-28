# Даша и Денис · 2026 (Пермь)

Интерактивная 16-битная браузерная игра-подарок на движке `misha-dasha-2026` (Vanilla JS, HTML5 Canvas 2D, Web Audio + CC0 foley/nature mixer, локальный шрифт `MinecraftPixel`). Без сборщиков и внешних CDN.

## Архитектура файлов
| Модуль | Назначение |
|---|---|
| `index.html`, `manifest.json` | Оболочка PWA (`?v=10`), стартовый экран, HUD, календарь, полярoид-модалка, финал, гардероб, настройки |
| `app.js` | Главный движок (16-бит камера, `CrispText`, RPG-диалоги с 16x16 портретами, CC0 звук, календарь с ходящей парой, плеер голосовых, сердце из фото с салютом, 7-шаговый дневник Перми, touch-джойстик) |
| `data.js` | `window.LOVE_DATA` — 12 глав 2026 года, 51 фото + `proposal_1/2.jpg`, `proposal.mp4`, 12 голосовых, переписка ВКонтакте (`photo_1`), новогоднее письмо |
| `vk-intro.js`, `vk-intro.css` | `window.VKIntro` — сплит-скрин двух вечерних комнат (Денис и Даша) и интерактивная переписка ВКонтакте с кнопкой Пропустить |
| `trail.js` | `window.TrailWorld` — зимняя Пермь 3840x2560 (6x4 чанков, Кама, «Счастье не за горами», 7 зданий, 12 сундуков, Твикс во дворе, лавочки, снежные ангелы) |
| `sprites.js` | `window.PixelSprites` — процедурные 32x32 8-dir спрайты и 16x16 моргающие портреты Дениса, Даши, Твикс, 4 сезонных образа, 8 3D-ориентиров Перми |
| `interiors.js` | `window.PixelInteriors` — 7 прогулочных интерьеров (Квартира, Стадион «Звезда», Магнит, Пекарня «Чудо», АРЕНА 24/7, 10studio, ЦУМ · DDX Fitness) |
| `minigames.js` | `window.GymCanvasGames` (5 тренажёров DDX Fitness) + `window.PermGames` (`rps_twix`, `zvezda_shot`, `cs2_arena`, `dance_10studio`) |
| `epilogue.js` | `window.Epilogue` — предложение руки и сердца (реальные фото и видео) + 3-сценный эпилог «Крепкая семья» 448x252 |

## Инварианты
- Префикс `localStorage`: `dd2026_*`.
- Ноль эмодзи в рендерящемся игровом тексте (`MinecraftPixel`).
- Целочисленный pixel-art без сглаживания (`imageSmoothingEnabled = false`).
- Текст мира строго 1:1 в device pixels через `CrispText`.
- Все пути относительные, версия ресурсов `?v=10`.
- Кнопки и тач-контролы на iPhone `844x390` >= 44x44 CSS px, без подсказок `[E]` на сенсорных устройствах.

## Быстрая проверка
```powershell
Get-ChildItem -File -Filter *.js | ForEach-Object { node --check $_.FullName; if ($LASTEXITCODE) { throw $_.Name } }
```
