<div align="center">

<img src="src/assets/brand.svg" alt="Brave+ Logo" width="84" height="84" />

# Brave+

**Набор повседневных инструментов для браузеров Chromium в стиле macOS Tahoe (Liquid Glass)**

[![English Version](https://img.shields.io/badge/🇬🇧_English_Version-README.md-007aff?style=for-the-badge)](README.md)

![Version](https://img.shields.io/badge/Version-2.5.0-34c759?style=flat-square)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-007aff?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-6.0_Strict-3178c6?style=flat-square)
![React](https://img.shields.io/badge/React-19-61dafb?style=flat-square&logoColor=000)
![Vite](https://img.shields.io/badge/Vite-8-646cff?style=flat-square)
![Browsers](https://img.shields.io/badge/Chromium-Brave%20%7C%20Chrome%20%7C%20Edge%20%7C%20Opera%20%7C%20Vivaldi-22c55e?style=flat-square)
![Languages](https://img.shields.io/badge/UI-English_%2B_Русский-8b5cf6?style=flat-square)

</div>

---

**Brave+** объединяет инструменты для работы с изображениями, QR-кодами, текстом, видео, вкладками и умным поиском в одном быстром расширении без рекламы и лишнего визуального шума. Все всплывающие элементы изолированы в Shadow DOM, поддерживают **9 визуальных пресетов** (_Liquid Glass_, _iOS 18_, _Modern_, _Retro OS_, _Neon Cyber_, _OLED Noir_ и др.) с автоматической сменой Light / Dark темы и переключением языка **English (по умолчанию) / Русский** в настройках.

## Содержание

- [Возможности](#возможности)
- [9 пресетов дизайна и кастомизация](#9-пресетов-дизайна-и-кастомизация)
- [Быстрая установка](#быстрая-установка)
- [Горячие клавиши и режимы](#горячие-клавиши-и-режимы)
- [Архитектура проекта](#архитектура-проекта)
- [Скрипты разработки](#скрипты-разработки)
- [Ограничения Manifest V3 и браузеров](#ограничения-manifest-v3-и-браузеров)

---

## Возможности

| Модуль                             | Что делает                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| :--------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Image Tools + Hover Zoom + QR**  | Плавающая стеклянная панель при наведении на `<img>`, `<picture>`, `<svg><image>` и CSS `background-image`. Поддерживает **поиск в Google Lens**, **скачивание с автоконвертацией WebP/AVIF → PNG/JPG**, **копирование PNG в буфер**, **Hover Zoom по зажатому `Shift`**, **автоматический QR-сканер** (появляется кнопкой «Сканировать QR» спустя 1 секунду наведения только на картинках с QR-кодом, работает офлайн на macOS и Windows) и **многопроходный офлайн OCR (Tesseract.js)** + кнопку **«✨ Точнее (ИИ)»**. |
| **Ножницы экрана (`Alt+Shift+S`)** | Выделение любой области экрана (кадр видео, PDF, canvas) прямо в браузере с мгновенным выбором: **OCR**, **OCR (ИИ)**, **Спросить ИИ**, **Google Lens**, **Копировать PNG** или **Скачать**.                                                                                                                                                                                                                                                                                                                             |
| **Text Tools + Popover «…»**       | Панель при выделении текста на любых сайтах (включая SPA вроде SoundCloud и встроенные iframe): **Копировать**, **Google**, настраиваемые задержки появления/скрытия (`0–1500 мс`) и меню **«…»** с **мгновенным переводом прямо внутри Popover** (без новых вкладок, со сменой языка и сворачиванием).                                                                                                                                                                                                                  |
| **Встроенный ИИ-ассистент**        | Кнопка **«Спросить ИИ»** отвечает **прямо внутри Popover** поверх страницы с быстрыми действиями (_Объяснить_, _Кратко_, _Простыми словами_, _Ответить_) и полем для собственного вопроса. Поддерживает бесплатный режим без ключа (Chrome Built-in AI / облачный ИИ), **Google Gemini API**, **OpenAI / Groq / OpenRouter / DeepSeek**, локальный **Ollama** или переход в веб-чат (**ChatGPT, Gemini, Claude, DeepSeek, Perplexity, Grok, Le Chat**).                                                                  |
| **Auto-PiP и память скорости**     | Автоматический Picture-in-Picture для **YouTube, Twitch, Kick и Vimeo** (автозакрытие при возврате) + хоткей `Alt + Shift + P` на любом сайте. **Тихая память скорости по сайтам** автоматически запоминает скорость, выбранную вами в штатном плеере сайта (например, YouTube `1.5×`, Twitch `1×`), и применяет её снова — без навязчивых панелей поверх видео.                                                                                                                                                         |
| **Умные исправления (T9)**         | Проверка орфографии через **LanguageTool** во всех `<input>`, `<textarea>` и `contenteditable`. При ПКМ по слову с ошибкой предлагает до 3 вариантов замены (`Исправить на: ✅ ...`) и добавление в личный словарь. Не исправляет текст без клика пользователя; `Shift + ПКМ` открывает меню браузера.                                                                                                                                                                                                                   |
| **Smart Tab Return**               | После закрытия вкладки возвращает на **последнюю активную вкладку** (рекомендуемый режим по умолчанию) или на вкладку-источник, а не на соседнюю. Поддерживает цепочки закрытий и 3 режима работы.                                                                                                                                                                                                                                                                                                                       |
| **Умный поиск и раскладка**        | Работает в 3 местах сразу: **1)** мгновенный автопереход в обычной адресной строке (`пщщпду` + Enter → `google.com` по вашей личной популярности из истории); **2)** режим Omnibox (`b` + `Пробел`) с живыми подсказками и переводом; **3)** плавающая панель на Google, Brave Search, Яндексе, Bing и DuckDuckGo с автопереводом и топом ваших сайтов.                                                                                                                                                                  |
| **Бэкап и перенос (.json)**        | Экспорт всех настроек (и опционально словаря T9 / API-ключа) в `.json` файл или буфер обмена и мгновенный импорт перетаскиванием (Drag & Drop).                                                                                                                                                                                                                                                                                                                                                                          |

---

## 9 пресетов дизайна и кастомизация

Все пресеты синхронно меняют и страницу настроек, и все всплывающие панели на открытых сайтах:

1. **Liquid Glass** — macOS Tahoe 26, воздушное стекло, блики и spring-анимации
2. **iOS 18** — эстетика Apple Control Center с мягкими капсулами
3. **Modern** — строгий минимализм в духе Linear / Raycast
4. **Retro OS** — классические 3D-фаски и чёткость ОС 90-х
5. **Neon Cyber** — глубокий обсидиан и неоновые контуры
6. **Material You** — мягкие пастельные тональные поверхности
7. **Nordic Frost** — холодный скандинавский минимализм (Nord)
8. **Warm Paper** — кремовая журнальная палитра и терракота
9. **OLED Noir** — чисто-чёрный / ультрабелый монохром с высоким контрастом

Дополнительно настраиваются: **язык интерфейса `EN | RU`** (вверху страницы настроек), акцентный цвет, сила размытия `Blur (0–40 px)`, скругление углов, масштаб шрифта (`90–115%`), тема (_Системная / Светлая / Тёмная_), анимации и тост-уведомления. Все параметры синхронизируются через `chrome.storage.sync`.

---

## Быстрая установка

### Требования

- **Node.js >= 20.19** и **npm**
- Любой Chromium-браузер версии **123+**: Brave, Google Chrome, Microsoft Edge, Opera, Vivaldi

### 1. Сборка из исходников

```bash
git clone https://github.com/Teryffy/brave-plus.git
cd brave-plus
npm install
npm run build
```

Готовое расширение будет собрано в папке `dist/`.

### 2. Загрузка в браузер (Load unpacked)

1. Откройте страницу расширений: `brave://extensions` (или `chrome://extensions`).
2. Включите **Режим разработчика (Developer mode)** в правом верхнем углу.
3. Нажмите **Загрузить распакованное (Load unpacked)** и выберите папку `dist/`.
4. После установки автоматически откроется страница настроек **Brave+** (переключить язык на русский можно кнопкой **EN | RU** в правом верхнем углу).

> **Почему `Load unpacked`, а не локальный `.crx`?** Chromium и Brave по политике безопасности автоматически отключают самоподписанные `.crx`-файлы, установленные не из Chrome Web Store. Установка из папки `dist/` работает стабильно и не отключается после перезапуска браузера.

---

## Горячие клавиши и режимы

| Действие                                         | Сочетание / триггер                                                |
| :----------------------------------------------- | :----------------------------------------------------------------- |
| Picture-in-Picture на любом сайте                | `Alt + Shift + P` (настраивается в `brave://extensions/shortcuts`) |
| Ножницы экрана (OCR / ИИ / скриншот области)     | `Alt + Shift + S` (настраивается в `brave://extensions/shortcuts`) |
| Hover Zoom (просмотр оригинала картинки)         | Зажать `Shift` при наведении на изображение                        |
| Сканер QR-кодов при наведении                    | Задержать курсор на картинке с QR-кодом на `1 секунду`             |
| Умный поиск с подсказками и переводом            | В адресной строке: `b` + `Пробел` → запрос                         |
| Быстрый переход с исправлением раскладки         | В обычной адресной строке: `пщщпду` / `нщгегиу` / `мл` + `Enter`   |
| Стандартное контекстное меню при ПКМ по опечатке | `Shift + ПКМ`                                                      |
| Закрыть Popover / окно OCR / меню T9             | `Esc`                                                              |

---

## Архитектура проекта

```mermaid
flowchart LR
  CS["Content Script (Shadow DOM)\nImage Tools · Hover QR · Text Tools · Auto-PiP · Speed Memory · T9 · Search Helper"]
  OPT["React Options Page\nEN/RU Switcher · 9 Presets · Live Preview · JSON Backup"]
  SW["MV3 Service Worker\nMessage Router · Smart Tab Return · Omnibox · Address Bar Fix · AI/Translate/LT"]
  OFF["Offscreen Document\nTesseract.js OCR Worker · Offline QR Scanner · Clipboard Fallback"]
  LENS["Lens Uploader Page\nMultipart blob/data upload"]

  CS <-->|"Typed Messages"| SW
  OPT <-->|"chrome.storage.sync + Messages"| SW
  SW <-->|"Offscreen Messages"| OFF
  SW -->|"Session Image"| LENS
```

```text
public/
  manifest.json              # Manifest V3 конфигурация
  icons/                     # PNG-иконки 16, 32, 48, 128 px
scripts/
  generate-icons.mjs         # Генерация PNG-иконок (SDF-рендерер)
  watch.mjs                  # Watch-сборка всех 3 бандлов
  zip.mjs                    # Упаковка dist/ в release/brave-plus-<ver>.zip
  pack-crx.mjs               # Подпись CRX3 (для внутреннего тестирования)
src/
  assets/                    # brand.svg и токены 9 пресетов (tahoe.css)
  background/                # MV3 Service Worker
    ai/promptInjector.ts     # Автовставка промпта для Gemini / DeepSeek
    handlers/                # Обработчики изображений, QR, текста, ИИ и поиска
    pip/pipCommand.ts        # Горячая клавиша Alt+Shift+P
    search/                  # Omnibox (`b `) и авторедирект адресной строки
    tabs/                    # Smart Tab Return + история в storage.local
  components/                # Переиспользуемые React UI-компоненты (CSS Modules)
  content/                   # Content Script (изолированный Shadow DOM)
    imageTools/              # Детектор изображений, панель, PNG-копирование, Hover Zoom, OCR и QR HUD
    textTools/               # Панель выделения, Popover перевода и встроенного ИИ
    pip/                     # Auto Picture-in-Picture (YouTube, Twitch, Kick, Vimeo)
    video/                   # Тихая память скорости видео по сайтам
    search/                  # Плавающая панель умного поиска на поисковых страницах
    snip/                    # Ножницы области экрана (Alt+Shift+S)
    spell/                   # T9-исправление орфографии по ПКМ
    ui/                      # TahoeHost, Shadow CSS (9 пресетов), Lucide SVG
  hooks/                     # useSettings, useDictionary
  lens/                      # Загрузчик blob/data картинок в Google Lens
  offscreen/                 # Offscreen Web Worker для Tesseract.js, QR-сканер (BarcodeDetector + jsQR), clipboard
  options/                   # React-страница настроек (переключатель EN/RU + 9 секций)
  services/                  # inlineAi, visionOcr, providers, fetchImage, siteIndex, smartSearch, languageTool, translator
  shared/messages.ts         # Типизированный протокол сообщений
  storage/                   # Схема, 9 пресетов, sync/local хранилище, скорости видео, экспорт/импорт бэкапа
  utils/                     # i18n, dataUrl, filename, keyboardLayout, language, object, timing
```

---

## Скрипты разработки

```bash
npm run build         # Проверка типов + сборка pages, background и content в dist/
npm run watch         # Автоматическая пересборка при изменении файлов
npm run typecheck     # TypeScript strict проверка (src + node scripts)
npm run lint          # ESLint 10 (strictTypeChecked + react-hooks)
npm run format        # Форматирование Prettier
npm run format:check  # Проверка форматирования
npm run zip           # Сборка release/brave-plus-<version>.zip
npm run icons         # Перегенерация PNG-иконок в public/icons/
```

---

## Ограничения Manifest V3 и браузеров

- **Системные страницы браузера:** Chromium блокирует запуск content-скриптов на `chrome://`, `brave://`, `edge://`, `chrome-extension://`, Chrome Web Store и во встроенном PDF-просмотрщике.
- **Auto Picture-in-Picture:** Chromium требует разрешение сайта _«Автоматическая картинка в картинке»_ (MediaSession `enterpictureinpicture`) для автозапуска без клика. Для гарантированного включения на любом сайте предусмотрена горячая клавиша `Alt + Shift + P`.
- **Копирование изображений на HTTP:** `navigator.clipboard.write(ClipboardItem)` работает только в безопасных контекстах (`https://`, `localhost`). Для текста есть fallback через offscreen-документ.
- **Офлайн OCR (Tesseract.js) и QR-сканер:** воркер, WASM-ядра и языковые модели **English (`eng`) + Русский (`rus`)** полностью вшиты локально в `dist/vendor/tesseract/` — распознавание работает офлайн и без зависаний, включая WebP/AVIF изображения. Дополнительные языки подгружаются по требованию и кэшируются в IndexedDB. QR-сканер использует нативный `BarcodeDetector` на macOS и автоматический офлайн fallback `jsQR` на Windows/Linux.
- **Бесплатные API (ИИ / LanguageTool):** бесплатный облачный ИИ имеет паузу ~45 сек между запросами — для мгновенных ответов без задержек подключите бесплатный ключ **Google Gemini API**, **Groq** или локальный **Ollama** в разделе **ИИ**. Сервер LanguageTool также можно переключить на свой self-hosted инстанс в разделе **Исправление (T9)**.
