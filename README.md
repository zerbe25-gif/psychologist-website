# Сайт Сергея Цербе

Статический сайт психотерапевтической практики. Сборка выполняется на Jekyll с совместимыми с GitHub Pages настройками.

## Структура проекта

- `index.html` — главная страница.
- `articles.html` и `_posts/` — раздел статей и публикации в Markdown.
- `style.css` — основная таблица стилей.
- `script.js`, `drawer-motion.js`, `site-header.js`, `page-transition.js`, `initial-load.js` — клиентская логика и общие элементы.
- `admin/config.yml` — конфигурация CMS для редакторских загрузок в `images/uploads`.

## Автоматические проверки

Workflow [Site checks (no deployment)](.github/workflows/site-check.yml) запускается при push в `main`, pull request и вручную. Он:

1. Собирает сайт через Jekyll/GitHub Pages build action.
2. Запускает официальный Nu Html Checker на собранном HTML как **диагностическую, неблокирующую** проверку. Версия checker-а и SHA-256 бинарного файла фиксируются в workflow.
3. Проверяет синтаксис отслеживаемых JavaScript-файлов командой `node --check`.
4. Проверяет сгенерированный HTML: повторяющиеся статические `id`, отсутствующий атрибут `alt` у изображений и несуществующие локальные ссылки/ресурсы.
5. Разбирает внешние и встроенные CSS-правила с помощью `tinycss2`.

Nu Html Checker пока не является обязательным gate: его оставшиеся сообщения включают известное ограничение на официально рекомендованный Decap CMS CDN URL и предупреждение о заголовках шторки, которое требует отдельной проверки accessibility tree.

Workflow выполняет только проверки и **не публикует сайт**. Публикация остаётся отдельной настройкой GitHub Pages.

Для повторного запуска вручную откройте вкладку **Actions**, выберите **Site checks (no deployment)** и нажмите **Run workflow**.

## Техническое обслуживание

- [Постоянный план обслуживания](CODE-MAINTENANCE-PLAN.md)
- [Отчёт CSS/HTML/JavaScript-аудита](CODE-MAINTENANCE-CSS-AUDIT.md)
- [План анимации информационной шторки](DRAWER-MOTION-PLAN.md)

Перед изменениями сверяйтесь с планом обслуживания. Предпочтительны небольшие обратимые правки с проверкой актуального содержимого файлов до и после записи. Статические проверки не заменяют браузерную проверку интерфейса, клавиатурной навигации и доступности.

## Диагностика производительности

Отдельный workflow [Lighthouse diagnostics (no deployment)](.github/workflows/lighthouse.yml) собирает Jekyll-сайт локально и измеряет главную страницу и страницу статей в мобильном и desktop-профиле. Отчёты Performance, Accessibility, Best Practices и SEO сохраняются в GitHub Actions artifacts на 30 дней. Запуск также выполняется еженедельно и вручную через Actions.

Этот workflow не публикует сайт и не меняет настройки GitHub Pages. Первые численные значения появятся после первого завершённого запуска. Lighthouse lab run показывает, в частности, LCP, CLS и TBT; он не измеряет реальный полевой INP. Для INP нужны данные CrUX или RUM. Результаты лабораторного прогона следует сравнивать в одинаковых условиях.
Первый Lighthouse baseline (run №1, 11.12.2026) получен для обеих страниц в mobile и desktop. Mobile Performance: главная 65 (LCP 7,67 с), статьи 68 (LCP 12,16 с); desktop Performance: 86 и 96. Детальный разбор и оговорки зафиксированы в CODE-MAINTENANCE-PLAN.md и CODE-MAINTENANCE-CSS-AUDIT.md. Это лабораторные значения, не полевые Core Web Vitals.
После первой правки загрузки первой обложки статей Lighthouse run №2 подтвердил, что LCP-изображение больше не lazy-loaded и получает fetchpriority=high. Общий mobile LCP пока не улучшился (12,16 с), поскольку render delay составляет около 9,50 с; это зафиксировано как следующая задача, а не как успешное ускорение. [Повторный Lighthouse run](https://github.com/zerbe25-gif/psychologist-website/actions/runs/48857896288).