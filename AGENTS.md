# AGENTS.md

- Запуск: `npm run dev` (порт 5173; для превью Claude — `npm run dev -- --port 5180 --strictPort`).
- Сборка: `npm run build` (папка `build/`). Под GitHub Pages: `MSYS_NO_PATHCONV=1 BASE_PATH=/zero-bounce-studio npm run build` в Git Bash.
- Проверки: `npm run check` и `npm run lint`. Тестов нет: переход проверять в браузере на 1440 и 390 px, клик по работе и «Назад».
- Кадры работ: снимки их сайтов, `node art/shoot.mjs <slug> <url>`, затем `python art/convert.py <slug>` (подробно в README, «Работы»). Новые картинки для самой студии — только через ChatGPT (скилл `chatgpt-image`).
- Скриптам `art/*.py` нужен Pillow (`python -m pip install Pillow`), `art/shoot.mjs` — Chrome в `C:/Program Files/Google/Chrome/Application/`.
- Git может не быть в PATH сессии: `C:\Program Files\Git\cmd`.
- Если dev-сервер после удаления и пересоздания файла отдаёт старый компонент — перезапустить его.
- Внутренние ссылки только через `link()`.
- Без разрешения пользователя нельзя: создавать репозиторий на GitHub, пушить в `main` (публикует GitHub Pages), выкладывать на хостинг, добавлять работы, которых пользователь не называл (сейчас разрешены: brobobber, transoff, Novozhilova, ne-son, slavadobro.ru).
- Коммиты от имени пользователя, без упоминаний Claude.
- Репозиторий: github.com/SlavaDobro/ZeroBounceStudio. Пуш в `main` сразу публикует сайт на https://slavadobro.github.io/ZeroBounceStudio/ (GitHub Pages из Actions), поэтому пушить только по просьбе пользователя.
