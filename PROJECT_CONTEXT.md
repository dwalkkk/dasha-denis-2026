# Даша и Денис · 2026 — Технический паспорт (Perm Edition v10)

**Локация:** Зимняя Пермь (`3840x2560`, 6x4 чанков по `640x640`), замёрзшая река Кама на севере и арт-объект «Счастье не за горами».  
**Герои:** Денис (`"denis"`, алиас `"misha"`), Даша (`"dasha"`), полосатый кот/кошка Твикс (`"twix"`, прямоухий).  
**Движок:** полный порт `misha-dasha-2026` с адаптацией под историю 2026 года в Перми (`?v=10`, `localStorage` префикс `dd2026_*`).

## Дневник 2026 (7 шагов)
1. `q-apartment` — Наша пермская квартира (погладить Твикс, проверить дом)
2. `q-zvezda` — Стадион «Звезда» · ФК «Амкар» (мини-игра `zvezda_shot`: удар в девятку)
3. `q-ritual` — Ритуал: «Магнит» -> пекарня «Чудо» -> 5 часов PREMIUM в «АРЕНЕ 24/7» (`cs2_arena`)
4. `q-dance` — Танцы в «10studio» (`dance_10studio`)
5. `q-ddx` — ЦУМ · DDX Fitness (5 тренажёров `GymCanvasGames`: `bar`, `kettlebell`, `true_machine`, `treadmill`, `bench`)
6. `q-evening` — Киновечер: доставка «Вкусно — и точка», фильм на диване и мини-босс КНБ за лоток Твикс (`rps_twix`)
7. `q-finale` — Новогодняя ёлка на Эспланаде -> сцена Предложения (`proposal_1.jpg`, `proposal_2.jpg`, `proposal.mp4`) -> Финальное сердце из фото и салют -> Эпилог «Крепкая семья»

## Контракты модулей
- `window.VKIntro`: `{ show(onDone, opts), isOpen(), close() }`
- `window.TrailWorld`: открытый мир `3840x2560`, `spots[]`, `getObstacles()`, `districtAt()`, `seasonAt()`, `isWaterAt()`, `draw()`, `drawOverlay()`, `drawMinimap()`
- `window.PixelSprites`: процедурные 32x32 8-dir спрайты + 16x16 портреты + 8 3D-зданий Перми + `WARDROBE_CATALOG`
- `window.PixelInteriors` (алиас `window.Interiors`): 7 интерьеров, `interactables.kind`: `exit | calendar | minigame | perm_game | ritual_pickup | room_pose | flavor | npc_chat`
- `window.GymCanvasGames` + `window.PermGames`: `{ open(gameId, opts), close(), isOpen() }`
- `window.Epilogue` (алиас `window.Epilogue2035`): `{ start(onExit, opts), stop(), isOpen() }`
- `window.LOVE_DATA`: 12 месяцев, 51 проверенное фото, `proposal.mp4` + `thumbs/proposal.jpg`, 12 голосовых `voice_01..12.m4a`, `vkIntro`
