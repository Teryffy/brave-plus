# Brave+

Production-ready расширение для Chromium-браузеров (**Brave, Chrome, Edge, Opera, Vivaldi**), спроектированное в эстетике **macOS Tahoe (macOS 26) Liquid Glass** и Apple Human Interface Guidelines.

## Возможности

1. **Image Tools** — при наведении на любое изображение (`<img>`, `<picture>`, `<svg><image>`, CSS `background-image`) размером от `100×100 px` появляется полупрозрачная стеклянная панель с плавной spring-анимацией, не мешающая клику по картинке:
   - **Поиск (Google Lens)** — мгновенный визуальный поиск, включая `data:` и `blob:` изображения через встроенный загрузчик.
   - **Скачать** — загрузка файла напрямую через `chrome.downloads` без открытия новых вкладок.
   - **OCR (Tesseract.js)** — локальное распознавание текста с изображения в Offscreen Web Worker с прогресс-баром, редактируемым результатом и кнопкой «Копировать текст».
   - **Копировать изображение** — копирование в буфер обмена в формате `image/png` даже для cross-origin изображений (JPEG/WebP/AVIF/SVG автоматически конвертируются в PNG).
   - Гибкая настройка: включение каждой кнопки, размер панели, прозрачность (`40–100%`), угол расположения и языки OCR.

2. **Text Tools и Popover «…»** — при выделении текста на странице появляется компактная стеклянная панель:
   - **Копировать** — копирование с надёжным fallback на HTTP-страницах.
   - **Google** — поиск в новой вкладке рядом с текущей.
   - **Меню «…» (macOS Popover)**:
     - **Перевести** — перевод происходит **прямо внутри этого же Popover** без новых вкладок и переходов (Google GTX + MyMemory fallback), с выбором языка, сворачиванием и копированием.
     - **Спросить ИИ** — открывает выбранного ассистента (**ChatGPT, Gemini, Claude, DeepSeek, Perplexity, Grok, Le Chat**) и передаёт выделенный текст по шаблону. Нового провайдера можно добавить одной строкой в `src/services/ai/providers.ts`.

3. **Auto Picture-in-Picture** — автоматическое включение PiP для **YouTube, Twitch, Kick и Vimeo** при переключении вкладки и автоматическое закрытие мини-плеера при возврате, плюс универсальная горячая клавиша `Alt + Shift + P`.

4. **Умные исправления текста (T9 Suggestions)** — проверка орфографии через **LanguageTool** во всех `<input>`, `<textarea>` и `contenteditable` полях:
   - При ПКМ по слову с ошибкой открывается стеклянное меню с 3 вариантами замены (`Исправить на: ✅ ...`) и кнопкой добавления слова в пользовательский словарь.
   - Никогда не исправляет текст без подтверждения пользователя; `Shift + ПКМ` всегда открывает стандартное меню браузера.

5. **Smart Tab Return** — умный возврат на вкладку-источник после закрытия текущей вкладки (поддерживает цепочки закрытий и три режима: вкладка-источник, последняя активная вкладка, стандартное поведение браузера).

6. **Умный поиск с исправлением раскладки и переводом** — в режиме Omnibox (`b` + `Пробел`) и в обычной адресной строке (с опциональным разрешением `webNavigation`):
   - Исправляет раскладку ЙЦУКЕН ⇄ QWERTY (`пщщпду` → `google.com`).
   - Ранжирует сайты по **вашей личной популярности посещений** (с опциональным разрешением `history` + локальный буст переходов).
   - Автоматически предлагает перевод запроса при вводе на русском/других языках.

7. **Дизайн macOS Tahoe (macOS 26)** — Shadow DOM для полной изоляции стилей на любых сайтах, `backdrop-filter: blur(...) saturate(...)`, внутренние блики, тонкие иконки Lucide (`18–20px`), spring-анимации, автоматическое переключение Light / Dark по системной теме и страница настроек в стиле macOS System Settings.

---

## Стек

- **Manifest V3**
- **TypeScript 6** (`strict: true`, ES2023)
- **React 19** + **CSS Modules** + единые токены Liquid Glass (`src/assets/tahoe.css`)
- **Vite 8** (трёхпроходная сборка: `pages`, `background` ES module, `content` IIFE)
- **Tesseract.js 7** (локально поставляемые worker и WASM-ядра)
- **Lucide / Lucide React**
- **ESLint 10** (`strictTypeChecked`) + **Prettier**

---

## Архитектура проекта

```text
public/
  manifest.json              # Manifest V3 конфигурация
  icons/                     # PNG-иконки 16, 32, 48, 128 px
scripts/
  generate-icons.mjs         # Генерация иконок
  watch.mjs                  # Сборка всех 3 бандлов в watch-режиме
  zip.mjs                    # Упаковка dist/ в release/brave-plus-<ver>.zip
src/
  assets/                    # brand.svg и общие токены macOS Tahoe (tahoe.css)
  background/                # MV3 Service Worker
    ai/promptInjector.ts     # Автовставка промпта для Gemini / DeepSeek
    handlers/                # Обработчики сообщений изображений и текста
    pip/pipCommand.ts        # Горячая клавиша Alt+Shift+P для PiP
    search/                  # Omnibox (`b `) и авторедирект адресной строки
    tabs/                    # Smart Tab Return + персистентная история в storage.local
    index.ts, offscreen.ts, router.ts
  components/                # Переиспользуемые Liquid Glass UI-компоненты (CSS Modules)
  content/                   # Content Script (изолированный Shadow DOM)
    imageTools/              # Детектор изображений, панель, копирование PNG, OCR HUD
    textTools/               # Панель выделения и macOS Popover с переводом
    pip/                     # Auto Picture-in-Picture (YouTube, Twitch, Kick, Vimeo)
    spell/                   # T9-исправление орфографии по ПКМ + замена текста
    ui/                      # TahoeHost, Shadow CSS, Lucide SVG, позиционирование
    index.ts
  hooks/                     # React-хуки: useSettings, useDictionary, useOptionalPermissions
  lens/                      # Страница multipart-загрузки blob/data картинок в Google Lens
  offscreen/                 # Offscreen-документ для Tesseract OCR и clipboard fallback
  options/                   # React-страница настроек с модульными секциями
  services/                  # Клиенты API: AI providers, fetchImage, siteIndex, smartSearch, LanguageTool, translator
  shared/messages.ts         # Типизированный протокол обмена сообщениями
  storage/                   # Схема, синхронизация chrome.storage.sync и словарь в storage.local
  utils/                     # dataUrl, filename, keyboardLayout, language, object, timing
```

---

## Сборка и установка

Требуется **Node.js >= 20.19**.

### 1. Установка зависимостей и сборка

```bash
npm install
npm run build
```

Готовое расширение собирается в каталог `dist/`.

### 2. Установка в браузер (Load unpacked)

1. Откройте страницу расширений:
   - Brave: `brave://extensions`
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Opera: `opera://extensions`
   - Vivaldi: `vivaldi://extensions`
2. Включите **Режим разработчика (Developer mode)** в правом верхнем углу.
3. Нажмите **Загрузить распакованное расширение (Load unpacked)** и выберите папку `dist/`.
4. После установки автоматически откроется страница настроек **Brave+**.

### Полезные команды разработки

```bash
npm run watch         # Пересборка при изменении файлов
npm run typecheck     # Проверка типов TypeScript (app + node scripts)
npm run lint          # Проверка ESLint (strictTypeChecked)
npm run format:check  # Проверка форматирования Prettier
npm run zip           # Сборка release-архива для публикации
```

---

## Ограничения Manifest V3 и браузеров Chromium

Brave+ честно учитывает архитектурные ограничения Chromium и применяет наиболее корректные технические решения:

1. **Автоматический Picture-in-Picture (`Auto PiP`)**
   - _Ограничение:_ Chromium запрещает страницам вызывать `video.requestPictureInPicture()` из `visibilitychange` без жеста пользователя, если сайту не выдано право на Automatic PiP.
   - _Решение:_ Brave+ регистрирует официальный обработчик `navigator.mediaSession.setActionHandler('enterpictureinpicture', ...)` (Chromium 120+) в связке с `visibilitychange` (для автоматического выхода при возврате на вкладку) и предоставляет системную горячую клавишу `Alt + Shift + P` (настоящий user gesture, работает на любом сайте). Для надёжного автозапуска на YouTube/Twitch/Kick/Vimeo разрешите «Автоматическая картинка в картинке» в настройках сайта в адресной строке.

2. **Подсказки в стандартной адресной строке (`пщщпду → google.com`)**
   - _Ограничение:_ API расширений не позволяет модифицировать выпадающий список подсказок стандартной адресной строки браузера без ключевого слова.
   - _Решение:_ реализовано сразу два режима:
     - **Omnibox (`b` + `Пробел`)** — мгновенная выдача сайтов с исправлением раскладки по вашей личной популярности + встроенный перевод запроса.
     - **Автопереход в обычной адресной строке** (опциональное разрешение `webNavigation`) — отслеживает поисковый запрос из адресной строки и при точном совпадении с сайтом по раскладке (`пщщпду`) мгновенно перенаправляет на `google.com`.

3. **Системные страницы браузера и магазины расширений**
   - _Ограничение:_ Chromium блокирует запуск content-скриптов на `chrome://`, `brave://`, `edge://`, Chrome Web Store и встроенном просмотрщике PDF. Панели изображений/текста и T9 там технически недоступны.

4. **Копирование изображений на HTTP-сайтах**
   - _Ограничение:_ `navigator.clipboard.write(ClipboardItem)` доступен только в безопасных контекстах (`https://`, `localhost`).
   - _Решение:_ для текста есть fallback через `document.execCommand('copy')` и offscreen-документ; для cross-origin картинок на HTTPS-сайтах загрузка идёт через Service Worker (в обход CORS) с конвертацией в PNG.

5. **OCR (Tesseract.js) и CSP Manifest V3**
   - _Ограничение:_ MV3 запрещает удалённый исполняемый JS и Web Workers внутри Service Worker.
   - _Решение:_ `worker.min.js` и WASM-ядра `tesseract.js-core` копируются локально в `dist/vendor/tesseract/` при сборке и запускаются внутри Offscreen-документа (`workerBlobURL: false`, CSP `'wasm-unsafe-eval'`). При первом запуске для выбранного языка загружаются только файлы данных `*.traineddata.gz` и кэшируются локально в IndexedDB.

6. **ИИ-сервисы без поддержки URL-параметра `?q=` (Gemini, DeepSeek)**
   - _Ограничение:_ не все ИИ-чаты принимают промпт через query-параметр, а их DOM-структура может меняться со временем.
   - _Решение:_ для ChatGPT, Claude, Perplexity, Grok и Le Chat используется прямой URL (`?q=`), а для Gemini и DeepSeek Service Worker ожидает загрузку вкладки и аккуратно вставляет текст через `chrome.scripting.executeScript` (с хранением очереди в `chrome.storage.session`).

7. **Публичный API LanguageTool (T9)**
   - _Ограничение:_ бесплатный публичный сервер `api.languagetool.org` имеет лимит запросов (~20 запросов/мин с IP) и отправляет проверяемый фрагмент текста на внешний сервер.
   - _Решение:_ в коде предусмотрено кэширование и debounce, парольные поля всегда исключены, а в настройках можно указать адрес собственного локального (self-hosted) сервера LanguageTool.
