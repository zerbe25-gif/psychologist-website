# Изоляция legacy mobile — рабочий аудит

Дата: 2026-12-18  
База: `main`  
Рабочая ветка: `refactor/isolate-legacy-mobile-styles`  
Связанный исходный план: [REFACTORING-DUPLICATE-CODE-PLAN.md](https://github.com/zerbe25-gif/psychologist-website/blob/refactor/remove-accumulated-duplicates/REFACTORING-DUPLICATE-CODE-PLAN.md)

## Цель

Подготовить явную границу между существующей мобильной компоновкой и будущей мобильной версией. Новая мобильная версия в этом этапе не создаётся. Старые правила пока сохраняются, но получают отдельный scope, чтобы будущая реализация могла их не подключать.

## Проверенная структура

- `index.html` подключает `style.css` и `site-header.js`; корневой элемент имеет классы `home-page`, `legacy-home-mobile` и `legacy-shared-mobile`.
- `articles.html` тоже подключает эти файлы, но содержит собственные inline responsive styles для списка статей, фильтров, карточек и article modal; на `html` стоит `legacy-shared-mobile`, на `body` — `articles-page` и `legacy-articles-mobile`.
- `site-header.js` создаёт общую шапку для обеих страниц. Её адаптивные правила являются общими для двух страниц; текущая legacy mobile-презентация теперь включается через `legacy-shared-mobile`.
- `script.js` использует `matchMedia` для reduced-motion и ширину окна для размещения web color popover. Это не отдельная старая мобильная компоновка.
- Inline JS `articles.html` рассчитывает размер и положение article modal с учётом ширины окна и переставляет открытое окно при resize. Общая геометрия модального окна сохранена; прежние специальные отступы для ширины до 767px теперь применяются только при наличии `legacy-articles-mobile`. На новой странице без этого класса остаётся безопасная базовая геометрия, а новая мобильная компоновка может задавать собственные параметры.
- `drawer-motion.js` использует компактные параметры GSAP-анимации при ширине до 760px только если включён `legacy-shared-mobile`; эта старая мобильная настройка теперь не наследуется новой версией без legacy-класса. Дополнительный компактный режим при фактической высоте области прокрутки до 520px сохранён как защита для коротких окон независимо от устройства. При отдельной переработке мобильной шторки параметры движения следует пересмотреть вместе с ней.
- `script.js` resize/ResizeObserver handlers обновляют прокрутку, геометрию шторки и положение элементов интерфейса. Это обслуживание действующих компонентов, а не отдельная legacy mobile layout; обработчики сохранены.
- `page-transition.js` и ранний inline-код включают page transition только на viewport от 768px. Это существующая desktop-анимация перехода между страницами; она не является мобильной реализацией и не менялась.
- В `style.css` оставшиеся responsive-правила без legacy scope относятся к панели разработчика и её настройкам (`#developer-panel`, `#cost-control-panel`, `.appointment-design-controls`, `.web-color-popover`), а не к пользовательской мобильной компоновке. Они сохранены, чтобы не менять рабочие инструменты владельца сайта.
- Статический проход по 261 responsive rule block (`max-width`) и 321 selector entry в `style.css` не выявил других неограниченных пользовательских мобильных селекторов: исключения выше относятся к developer-only controls; один повторённый `html` selector инертен.
- Обнаружен старый селектор `html.home-page html.home-page html.home-page .hero-gentle-shade-left` внутри mobile media query. Он не может совпасть с DOM (элемент `html` не может быть потомком самого себя), поэтому сейчас инертен. Не исправлял его на предполагаемый рабочий селектор: это активировало бы ранее неработавшее оформление и могло бы изменить внешний вид.
- В `.github/workflows` на `main` есть Site Checks и Lighthouse; workflow публикации в этой папке не обнаружен. Настройки Pages через подключение прочитать не удалось, поэтому источник публикации не считается проверенным и не меняется.
- Visual comparison workflow использует локальные серверы `127.0.0.1` внутри CI; он не публикует ветку. Он сравнивает desktop/tablet/mobile только для подтверждения отсутствия изменений в текущем legacy-представлении, а не для приёмки новой мобильной версии. В PR добавлены viewport 768×1024, 600×900 и 390×844 вместе с двумя desktop viewport; покрываются главная, drawer, список статей и article modal, а также capsule modals.

## Карта областей

| Область | Категория | Решение |
|---|---|---|
| Homepage hero: `.hero-editorial`, `.hero-editorial-copy`, `.hero-visual`, связанные hero layers до 900px | Legacy mobile | Отдельный scope; не переносить в будущую mobile version |
| Homepage container and navigation: `body > .main-content`, `.menu-section`, `.section-menu`, `.menu-item`, `.word-mask` до 900px | Legacy mobile | Отдельный scope; сохранить desktop layout |
| `.hero-nav-divider` (desktop vertical → mobile horizontal) | Legacy mobile presentation | Отдельный scope |
| Общая шапка `.site-header`, `.site-name`, `.nav-button`, `.appointment-button` | Shared component, legacy mobile presentation | Responsive-правила изолированы общим классом на обеих страницах; разметка и JS остаются общими |
| `#sideDrawer`, tabs, requests, format, education, close control | Shared component, legacy mobile presentation | Responsive-правила изолированы; сохранить DOM/JS-жизненный цикл |
| `#costModal`, `#contactsModal`, `#appointmentModal` и scroller-ы | Shared component, legacy mobile presentation | Responsive-правила изолированы; сохранить переключение окон, scroll lock, focus return и прокрутку |
| `.method-dimensions-stage`, `.method-dimensions-field` | Shared component, legacy mobile presentation | Responsive-правила изолированы вместе со шторкой; сам компонент и JS сохранены |
| `articles.html` inline media rules (767/760/600px) | Legacy mobile — articles page | Изолированы классом `legacy-articles-mobile`; будущая mobile page может не подключать этот слой |
| `#developer-panel` и hero/cost/appointment controls | Developer-only | Не смешивать с пользовательской мобильной компоновкой |
| CSS variables, base typography, shared base rules, uncertain dynamic states | Shared / uncertain | Не отключать до отдельной проверки |

## Первый эксперимент

- В `index.html` добавлены root-классы `legacy-home-mobile` и `legacy-shared-mobile`; в `articles.html` добавлен `legacy-shared-mobile`, а на `body` — `legacy-articles-mobile`.
- В `style.css` mobile/tablet правила homepage hero, контейнера основного содержимого и навигации получили scope через `:where(html.home-page.legacy-home-mobile)` или `html.home-page:where(.legacy-home-mobile)`. Responsive rules общей шапки, drawer и capsule modals получили отдельный scope `:where(html.legacy-shared-mobile)`.
- `:where()` добавляет условие scope с нулевой специфичностью; существующая специфичность селекторов сохраняется.
- Текущая мобильная презентация общей шапки, drawer и capsule modals изолирована классом `legacy-shared-mobile`; responsive layout страницы статей — классом `legacy-articles-mobile`. DOM, открытие/закрытие окон, прокрутка, focus management и основные обработчики сохранены. Только специальные legacy mobile параметры (отступы article modal и компактный режим анимации drawer по ширине) теперь включаются соответствующими legacy-классами. Developer panel не включён в эти scopes.
- Для новой мобильной реализации не добавлять классы `legacy-home-mobile`, `legacy-shared-mobile` и `legacy-articles-mobile`: старые homepage layout overrides, старая responsive-презентация общей шапки/drawer/modals и старая сетка статей тогда не будут применяться. Desktop rules остаются вне этих responsive scopes. `:where()` использован, чтобы не увеличивать специфичность исходных селекторов.

## CI и известная инфраструктурная ошибка

Проверки актуального PR #107 на head `8aaa29e`:

- **Jekyll build:** успешно.
- **Visual comparison:** успешно, run [50301053810](https://github.com/zerbe25-gif/psychologist-website/actions/runs/50301053810). Все 35 сравнений прошли: 7 сценариев × 5 viewport (1440×1000, 1024×768, 768×1024, 600×900, 390×844). Проверены главная, открытая шторка, три capsule modal, список статей и открытая статья. В 34 сравнениях разница 0%; в одном — 0,0177%, ниже стандартного порога 0,1%. Для открытой шторки оставлен отдельный порог 0,25% из-за ранее наблюдавшихся небольших различий сглаживания текста; на текущем head все сравнения шторки дали 0%.
- **Lighthouse Desktop:** успешно, run [50301053856](https://github.com/zerbe25-gif/psychologist-website/actions/runs/50301053856).
- **Site Checks:** Jekyll build прошёл, затем Nu Html Checker остановился на SHA-256. Workflow скачивает `releases/download/latest/vnu.jar`, но закреплённая сумма `0082166e...dec13` относится к версии, проверенной 2026-12-12. GitHub Release latest опубликован 2026-12-17 и сообщает digest `f757e39fa53ec0c441e46cdcd10674182d22b83a4da48c93a080909bb72c646c`. Поэтому JS syntax и generated HTML/CSS steps пропущены. Это несовпадение контрольной суммы внешнего инструмента, а не доказанная ошибка сайта.

Visual comparison запускает два локальных preview-сервера на `127.0.0.1`; deployment не выполняется. В проверку добавлено выявление необработанных JavaScript ошибок страницы. Сам workflow Site Checks и его checksum в этом PR не менялись.

## Ограничения

- Не менять `main`, Pages settings, публичную публикацию или PR #105.
- Не выполнять deployment.
- Не переписывать новую мобильную версию.
- Не отключать целые media blocks: внутри смешаны legacy homepage, shared components и developer-only controls.
- Не считать отсутствие визуального отличия в ограниченном наборе сценариев абсолютным доказательством безопасности.


## Повторная проверка и исправление пропущенных scopes — 2026-12-18

При повторном просмотре исходных responsive-блоков обнаружено, что первоначальная оценка изоляции была слишком оптимистичной: несколько ранних мобильных правил в `style.css` оставались без legacy-классов, хотя поздние переопределения уже были ограничены. Такие ранние правила могли продолжать влиять на будущую мобильную страницу.

В отдельном корректирующем коммите они получили явный scope:

- ранние tablet/mobile правила шапки и навигации — `legacy-shared-mobile`;
- ранние tablet/mobile правила главного контейнера, меню, социальных ссылок и элементов первого экрана — `legacy-home-mobile`;
- ранние mobile правила шторки — `legacy-shared-mobile`;
- ранние mobile правила окон стоимости и контактов, включая поздние переопределения размеров и кнопок закрытия — `legacy-shared-mobile`;
- mobile типографика и ширина содержимого внутри шторки — `legacy-shared-mobile`.

Это не удаляет старый вид: текущие страницы по-прежнему подключают legacy-классы, поэтому прежнее оформление сохраняется. Будущая мобильная версия сможет не подключать эти классы.

Оставшиеся responsive-правила без legacy scope при повторной выборочной проверке относятся к инструментам владельца/панели разработчика: `#developer-panel`, `#animation-control-panel`, `.web-color-popover`, `.hero-background-move-controls` и `.hero-transition-controls`. Они не являются публичной мобильной компоновкой страниц и оставлены вне пользовательского legacy scope.

**Статус:** CSS-коррекция внесена в рабочую ветку. Результаты Site Checks, Lighthouse и responsive visual comparison для корректирующего коммита ожидаются; до их завершения полную изоляцию не объявлять принятой.


## Третий проход: оставшиеся responsive-правила и JavaScript — 2026-12-18

После повторной инвентаризации всех CSS media queries и клиентских файлов обнаружены ещё два пропуска.

### Исправлено

1. **Hero на главной:** два оставшихся мобильных переопределения `.hero-visual` и мобильный вариант горизонтального `.hero-nav-divider` теперь ограничены `:where(html.home-page.legacy-home-mobile)`. Ранее они могли применяться к любой будущей разметке главной страницы при узком viewport без явного подключения legacy-слоя.
2. **Анимация информационной шторки:** в `drawer-motion.js` компактный режим анимации теперь включается только при наличии `legacy-shared-mobile`. Ранее проверка короткой высоты viewport могла включить компактный режим даже без legacy-класса. Теперь будущая мобильная версия без legacy-классов не унаследует этот старый режим.
3. **Список статей и окно статьи:** мобильная геометрия модального окна в inline JavaScript уже была ограничена одновременно классом `legacy-articles-mobile` и шириной до 767px; это проверено и оставлено без изменения.

### Что осталось без legacy scope и почему

Повторный поиск показал, что оставшиеся `max-width` блоки в `style.css` обслуживают только панель разработчика и её инструменты: `#developer-panel`, `#animation-control-panel`, `#cost-control-panel`, `#appointment-control-panel`, `.web-color-popover`, `.hero-color-control-panel`, `.hero-background-move-panel` и `.hero-transition-panel`. Это интерфейс настройки сайта владельцем, а не публичная мобильная версия. Он оставлен отдельным от пользовательской legacy-компоновки и не переносится в будущую мобильную реализацию.

Оставшийся JavaScript с `resize`, `innerWidth/innerHeight` и `matchMedia` обслуживает пересчёт геометрии, прокрутку, фокус, системное предпочтение уменьшения анимации или desktop-only переход страницы. Отдельных веток мобильной верстки в `script.js` не обнаружено. `page-transition.js` запускается только при ширине от 768px и не является мобильной логикой.

### Правило для новой мобильной версии

- Не добавлять `legacy-home-mobile`, `legacy-shared-mobile` и `legacy-articles-mobile` в новую мобильную разметку.
- Старые мобильные стили главной страницы и общих компонентов останутся выключенными без этих классов.
- Старые мобильные стили страницы статей останутся выключенными без `legacy-articles-mobile` на её body.
- Старый компактный режим анимации шторки останется выключенным без `legacy-shared-mobile`.
- Общие базовые стили, DOM и функциональные обработчики не удаляются: это не мобильные-only части, и их можно использовать повторно там, где это будет намеренно предусмотрено новой архитектурой.

**Статус этого прохода:** изменения внесены в рабочую ветку. Финальное подтверждение ожидает актуальные Site Checks, desktop/mobile visual comparison и Lighthouse для последнего коммита. Старые правила пока сохранены, а не удалены: это намеренная изоляция, чтобы текущий сайт не потерял существующее оформление до проверки и реализации новой мобильной версии.
