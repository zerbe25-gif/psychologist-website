# Углублённая ревизия повторяющегося CSS и JavaScript

Дата начала: 2026-12-16  
Связанная задача: [Issue #106](https://github.com/zerbe25-gif/psychologist-website/issues/106)  
План: [REFACTORING-DUPLICATE-CODE-PLAN.md](REFACTORING-DUPLICATE-CODE-PLAN.md)

## Статус

Первичная инвентаризация и ограниченная очистка PR #105 завершены. Продолжение аудита ведётся отдельным этапом в ветке `refactor/continue-duplicate-code-audit`; этот документ дополняется новыми проверками. Исторический реестр 253 групп относится к исходному снимку CSS и не должен трактоваться как актуальное число оставшихся кандидатов.

## Методика и важное уточнение

Ранее полученное число 253 — число групп повторяющихся селекторов в одном и том же media-контексте по конкретному сканеру. Это не число ошибок и не число блоков, которые следует удалить.

Дополнительное сравнение точных совпадений CSS-блоков обнаружило 12 групп (27 вхождений) с одинаковым селектором/контекстом/декларациями по эвристическому разбору. Этот результат — только список кандидатов. Комментарии, вложенные at-rules, псевдосостояния, порядок каскада и правила между совпадениями требуют ручной проверки. Нельзя считать совпадение доказательством безопасности удаления.

## Первичные точные кандидаты

| Селектор / группа | Строки (ориентировочно) | Первичная оценка |
|---|---:|---|
| `#sideDrawer .requests-monolith-trigger:hover` | 4037, 4240 | Проверить контекст компонента и последующие состояния; не удалять автоматически |
| `html.home-page .main-content .menu-section .section-menu .word-mask` | 6998, 9154 | Похоже на повторное закрепление layout-деклараций; проверить intervening overrides |
| `html.home-page .main-content .menu-section .section-menu .word-from-bottom,` + `word-from-top` | 7010, 9161 | Проверить, не восстанавливает ли поздний блок значения после промежуточного изменения |
| `html.home-page .hero-visual` — `overflow:visible !important` | 7352, 7372, 7561, 7904, 8300 | Высокий риск: hero layers; требуется проверка полного каскада и визуального результата |
| Homepage PHOTO-2 media-блок с `hero-visual` | 7345, 7899 | Парсер захватил комментарий/заголовок блока; требуется нормализация и ручная проверка |
| `html.home-page .hero-editorial` — `overflow:visible !important` | 7368, 9854 | Проверить все промежуточные правила и media contexts |
| Homepage menu label/section menu stacking | 8022, 9090 | Проверить порядок слоёв и пересечения с другими правилами |
| `html.home-page .hero-nav-divider.divider-glow::after` | 8051, 8075 | Повторное отключение псевдоэлемента; проверить, не является ли позднее правило страховочным |
| `html.home-page .hero-edge-feather-layer` — `z-index:4 !important` | 8234, 8778 | Проверить слои фотографии и последующие z-index |
| `html.home-page .hero-background` — `z-index:5 !important` | 8383, 8779 | Проверить порядок слоёв и связанные pseudo-elements |
| `html.home-page .main-content > .col-divider` в max-width 900px | 9003, 9298 | Проверить адаптивный контекст и поздние overrides |
| `html.home-page .hero-wall-texture-overlay` — `z-index:10 !important` | 9729, 9783 | Проверить порядок слоёв; парсер захватил комментарий перед селектором |

**Важно:** номера строк относятся к прочитанной версии ветки на момент инвентаризации и могут сдвигаться после любых правок. Таблица — предварительный перечень точных совпадений, а не утверждение, что эти правила лишние.

## Области повышенного внимания

### 1. `#sideDrawer`
В файле есть последовательные поколения оформления шторки: вертикальная и горизонтальная навигация, белая шапка, прокручиваемая область, tablet overrides, footer и вкладки. Одни и те же элементы получают правила в разных частях файла. Нужна карта окончательных значений по каждому компоненту и breakpoint; массовое сведение блоков опасно.

### 2. `html.home-page .hero-visual` и hero layers
Найдено несколько одинаковых деклараций `overflow: visible !important`, а также повторные значения z-index для фонового изображения и слоёв. Эти значения участвуют в композиции главного экрана. Проверять вместе с соседними правилами, pseudo-elements, media queries и CSS-переменными; не удалять по одному только совпадению.

### 3. Разделы и форматы работы
Есть повторные правила для word masks, заголовков, разделителей и stacking context. Нужно проверить, относятся ли они к одному визуальному состоянию и не возвращают ли более ранние значения после промежуточных overrides.

## JavaScript — первичный список

- В `script.js` найдено 47 function declarations.
- Имя `apply` встречается в пяти отдельных функциях (ориентировочные строки 559, 586, 1211, 1275, 1374). По контексту это локальные функции разных IIFE/контроллеров, с разным состоянием и CSS-переменными; одно имя не доказывает дублирование.
- Найдено 57 вызовов `.addEventListener(` в `script.js` и 18 в inline scripts `articles.html`. Количество вызовов не является числом дублей.
- `trapModalTab` в `script.js` используется в локальном контексте capsule modal; article modal имеет собственный inline lifecycle. Нужна отдельная проверка реализации в `articles.html`, но автоматически объединять их нельзя.
- Ранее три числовых clamp-helper уже сведены к `siteClampNumber`; color-picker normalization остаётся отдельной.

## Что требуется завершить до любых CSS-изменений

- [ ] Пересчитать все CSS-группы воспроизводимым парсером, не смешивая selector-only, selector + at-rule и точные блоки.
- [ ] Для каждой группы указать все вхождения и контексты (включая media/supports/container/layer, если присутствуют).
- [ ] Сверить CSS-кандидаты с HTML/JS: динамические классы, inline styles, обработчики, CSS custom properties.
- [ ] Присвоить каждой группе решение: удалить / объединить / оставить / browser evidence required.
- [ ] Проверить JS-кандидатов по телам функций, входам/выходам, side effects, scope и lifecycle, а не только по именам.
- [ ] Зафиксировать базовые проверки и подготовить безопасную последовательность небольших изменений.

## Ограничения

До завершения классификации код не менять. Не трогать старую мобильную архитектуру, HTML, дизайн, CMS, Formspree или `main`. Последующие кодовые изменения — в отдельной ветке/PR, отдельно от PR #105. Merge/deploy не выполнять.


## Результат воспроизводимой инвентаризации (этап 1)

Дата проверки: 2026-12-16. Проверена ветка `refactor/remove-accumulated-duplicates`; код не изменялся.

### Состав и метод

- `style.css`: 361,056 символов, 11,226 строк.
- `script.js`: 64,331 символов, 1,516 строк.
- `articles.html`: 1,365 строк; найдено 6 встроенных блоков `<script>`.
- `index.html`: 839 строк.
- CSS разобран посимвольно: комментарии, строки, скобки в значениях и вложенные блоки at-rule учитывались при поиске границ правил. Контекст at-rule сохранён отдельно. Повторено ранее заявленное число **253 повторяющиеся группы «селектор + контекст»**: всего разобрано 1781 CSS-правил и 1249 уникальных групп «селектор + контекст».
- В реестре для каждого вхождения указаны строка, короткий отпечаток тела правила и перечень свойств. Отпечаток нужен для сравнения вариантов; он не доказывает взаимозаменяемость.

### Первые выводы

- **253 группы — не 253 ошибки.** Большинство повторов — последовательные уточнения каскада: часть свойств переопределяется намеренно, часть добавляется позднее, часть работает только при другом размере экрана или состоянии элемента.
- В повторной сверке отпечатков найдено **6 групп** с полностью одинаковым телом правила при одинаковом селекторе и контексте. В них входят повторы для `.word-mask` (7000/9156), `.word-from-bottom/.word-from-top` (7012/9163), desktop `.hero-visual` (7353/7374/7905/8301), desktop `.hero-editorial` (7370/9855), mobile `.col-divider` (9004/9299) и `.hero-wall-texture-overlay` (9732/9785). Даже эти повторы перед удалением нужно проверить по месту, соседним правилам и истории изменений.
- По точному совпадению нормализованного селектора и тела найдено 36 групп с повторяющимися вхождениями, но сюда попадают одинаковые кадры `to` внутри разных `@keyframes`, а также совпадения в разных media-контекстах. Это не список автоматического удаления.
- Самые насыщенные повторами зоны: `#sideDrawer`, включая панели «Запросы», «Формат работы» и «Метод»; `html.home-page .hero-visual` и слои hero; повторные desktop/mobile-настройки главной страницы.
- Пример, почему нельзя объединять по одному селектору: `#sideDrawer .requests-monolith-trigger:hover` встречается в строках 4038, 4132 и 4241. В первом месте задан фон с прозрачностью .035, во втором — .065, в третьем снова .035. Это последовательные визуальные уточнения; последнее правило возвращает значение раннего.
- Пример hero: `html.home-page .hero-visual` получает разные настройки в desktop/mobile-контекстах и в поздних финальных уточнениях. В строках 7353 и 7374 `overflow:visible`, в строке 7569 — то же, но позднее в 9858 задаётся `overflow:hidden` вместе с top/bottom. Удалять ранние блоки без проверки композиции и фактического рендеринга нельзя.
- В desktop/mobile-разделителях одинаковый селектор может намеренно иметь разные декларации; повторное `display:none` в mobile-контексте выглядит кандидатом, но требует проверки точного media-контекста и порядка каскада.

### JavaScript: первичная карта, не решение об объединении

- Простое структурное сканирование `script.js` обнаружило 54 объявлений `function` (включая вложенные функции и анонимные IIFE); это отличается от прежней оценки 47, полученной другим способом подсчёта. Для окончательной классификации нужно учитывать области видимости и места вызова, а не только количество имён.
- В `script.js` найдено 57 вызовов `.addEventListener(` — это карта обработчиков, а не число дубликатов.
- В `articles.html` найдено 6 inline script-блоков и 9 объявлений функций по тому же сканеру. `trapModalTab` и `getFocusableElements` встречаются и в общем скрипте, и в inline-логике статей, но работают в разных жизненных циклах/областях видимости; переносить их в общий код без проверки загрузки и зависимостей нельзя.
- Функции с именем `apply` в `script.js` расположены на строках 559, 586, 1211, 1275 и 1374. Их одинаковое имя не означает одинаковое назначение: они обслуживают разные группы настроек и разные наборы CSS-переменных.

### Решения по текущему этапу

- **Удалить сейчас:** ничего. На этом этапе нет достаточного доказательства, что повтор можно удалить без изменения поведения.
- **Кандидаты на объединение после отдельной проверки:** локальные повторные правила в мобильных/desktop-финальных блоках, точные дубли отдельных декоративных свойств, а также повторные обработчики с совпадающими целями и временем жизни.
- **Оставить:** намеренные переопределения по media-запросам, состояниям, анимациям и отдельным компонентам; повторные функции, если у них разные зависимости или жизненный цикл.
- **Требует браузерной проверки:** hero-слои и обрезка портрета, боковая панель и аккордеоны, мобильные состояния, фокус/клавиатура и reduced-motion.

### Полный реестр 253 групп

Колонки: №; селектор; at-rule-контекст; число вхождений; строки; для каждого вхождения — `строка:отпечаток[список свойств]`. Если контекст пуст, правило находится на верхнем уровне. Отпечатки вычислены из нормализованного тела правила; исходные файлы не форматировались.

| № | Селектор | Контекст | Вхождений | Строки | Варианты (строка:отпечаток[свойства]) |
|---:|---|---|---:|---|---|
| 1 | `:root` | — | 5 | 8, 1941, 6357, 9797, 9807 | 8:088b9f4b[--accent-color,--background-color,--header-color,--panel-color,--paper-bg-color,--text-color,--white]; 1941:a1380f36[--cost-blur,--cost-card-duration,--cost-close-duration,--cost-content-duration,--cost-overlay-opacity]; 6357:219fa424[--capsule-accent,--capsule-card-blur,--capsule-card-glow,--capsule-card-opacity]; 9797:f227e41e[--wall-base-1,--wall-base-2,--wall-base-3]; 9807:3d0b14b0[--hero-photo-left-extension] |
| 2 | `html` | — | 2 | 26, 6438 | 26:ab643dca[scroll-behavior]; 6438:9b681fba[min-height] |
| 3 | `body` | — | 2 | 30, 6442 | 30:f5ef1f77[background,color,font-family,min-height,overflow-x]; 6442:8f9105f4[display,flex-direction,height,min-height,overflow-x,overflow-y] |
| 4 | `.site-header` | — | 5 | 42, 2480, 2751, 5208, 6426 | 42:fa7e6ce0[align-items,background,border-bottom,box-shadow,display,gap,justify-content,margin,min-height,padding,position,transition,width,z-index]; 2480:dd27d8b5[z-index]; 2751:c37eea04[-webkit-backdrop-filter,align-items,backdrop-filter,background,border-bottom,box-sizing,display,flex-flow,gap,height,justify-content,min-height,padding]; 5208:c268102c[background-color]; 6426:e3487ea1[margin-top] |
| 5 | `.menu-section` | — | 2 | 176, 607 | 176:b6a9a824[display,flex-direction,justify-content,min-height,position,z-index]; 607:dc877319[position] |
| 6 | `.site-header` | `@media (max-width: 600px)` | 2 | 422, 2815 | 422:4b2c906b[gap,grid-template-columns,min-height,padding]; 2815:d40b1e7a[gap,min-height,overflow-x,padding] |
| 7 | `.menu-item` | `@media (max-width: 600px)` | 2 | 474, 2828 | 474:65e2835e[font-size,white-space]; 2828:5e557bbc[font-size] |
| 8 | `body` | `@media (min-width: 901px)` | 3 | 508, 6468, 6670 | 508:17fd86cd[height,min-height,overflow]; 6468:28a084af[min-height]; 6670:7a6fb559[height,max-height,min-height,overflow] |
| 9 | `.menu-item` | `@media (min-width: 901px)` | 2 | 555, 2833 | 555:e1fc9e1a[font-size,line-height]; 2833:2d399573[font-size] |
| 10 | `.menu-item-4` | `@media (min-width: 901px)` | 2 | 572, 2834 | 572:96303569[margin-left]; 2834:1511a914[font-size] |
| 11 | `.menu-item-2` | — | 2 | 626, 643 | 626:35595a65[white-space]; 643:75d595d7[opacity] |
| 12 | `.menu-item-4` | — | 2 | 654, 2804 | 654:645f4c4d[font-family,font-size,font-weight]; 2804:8d9af513[font-size] |
| 13 | `#animation-control-panel` | — | 2 | 664, 846 | 664:8d8c69d5[background,border-bottom,box-shadow,font-family,padding,position,width,z-index]; 846:2501659d[background,border,border-radius,box-shadow,margin,max-width,padding,position,right,top,width] |
| 14 | `#developer-panel` | — | 5 | 779, 1876, 2466, 2521, 2917 | 779:e6feccf9[background,border-bottom,box-shadow,box-sizing,font-family,padding,position,width,z-index]; 1876:afd19fea[box-sizing,isolation,left,max-width,pointer-events,position,right,top,width,z-index]; 2466:e81f2f5f[overflow,position,z-index]; 2521:8f3c4f74[isolation,position,z-index]; 2917:b0274584[z-index] |
| 15 | `#developer-panel-content` | — | 4 | 835, 1894, 2471, 2515 | 835:0145a8f7[border-top,margin-top,padding]; 1894:02936d9a[background,box-shadow,color,max-height,overflow-y,overscroll-behavior,position,z-index]; 2471:6c6bec09[overflow,position,z-index]; 2515:e34e1199[position,z-index] |
| 16 | `.drawer-tabs` | — | 2 | 913, 3058 | 913:d9709daa[align-items,border-bottom,display,flex-direction,flex-wrap,gap,margin,padding-bottom]; 3058:8bf006ed[align-items,border,display,flex-wrap,gap,margin,overflow-x,padding,scrollbar-width] |
| 17 | `.drawer-tabs button` | — | 2 | 924, 3059 | 924:693162da[background,border,border-radius,color,cursor,font-family,font-size,padding,transition]; 3059:37b9e995[background,border,border-radius,color,flex,font,letter-spacing,padding,transition,white-space] |
| 18 | `#drawerBackdrop` | — | 7 | 952, 3051, 4859, 4884, 5164, 6394, 10236 | 952:1bcfde1a[-webkit-backdrop-filter,backdrop-filter,background,inset,opacity,pointer-events,position,transition,visibility,z-index]; 3051:c28ab5e4[background,transition]; 4859:6f498e6a[background]; 4884:4ace83ae[-webkit-backdrop-filter,backdrop-filter,background,transition]; 5164:b3f2c75e[-webkit-backdrop-filter,backdrop-filter,background]; 6394:698ae886[-webkit-backdrop-filter,backdrop-filter,background,opacity,pointer-events,transition,visibility]; 10236:d143ce56[-webkit-backdrop-filter,backdrop-filter,will-change] |
| 19 | `#drawerBackdrop.is-open` | — | 5 | 977, 3055, 4890, 6412, 10242 | 977:db88b9df[-webkit-backdrop-filter,backdrop-filter,opacity,pointer-events,transition,visibility]; 3055:654f63bd[-webkit-backdrop-filter,backdrop-filter]; 4890:daebcb67[-webkit-backdrop-filter,backdrop-filter]; 6412:9430fc93[-webkit-backdrop-filter,backdrop-filter,opacity,pointer-events,transition,visibility]; 10242:653dfb77[-webkit-backdrop-filter,backdrop-filter,background] |
| 20 | `#sideDrawer` | — | 10 | 994, 2856, 2917, 3040, 3273, 3427, 3434, 3553, 4868, 6382 | 994:67e01ba0[background,border-right,box-shadow,box-sizing,color,height,inset,overflow-y,overscroll-behavior,pointer-events,position,transform,transition,visibility,z-index]; 2856:1fa38920[background,border-right-color,box-shadow,color]; 2917:00878844[transition]; 3040:8debbe4e[background,border-right,box-shadow,color,height,overflow,transform,transition]; 3273:265b094a[bottom,height,max-height,top]; 3427:daebcb67[-webkit-backdrop-filter,backdrop-filter]; 3434:13abeffd[background,background-color]; 3553:61bfdfff[max-width,width]; 4868:98b9facf[border-right]; 6382:f6a54565[transition] |
| 21 | `#sideDrawer.is-open` | — | 3 | 1026, 3050, 6388 | 1026:09c558ed[pointer-events,transform,visibility]; 3050:83a26ce9[transform]; 6388:791e59c3[transition] |
| 22 | `.drawer-inner` | — | 2 | 1034, 3056 | 1034:781b94ca[box-sizing,min-height,padding,position]; 3056:85a2e53d[display,flex-direction,height,min-height,overflow,padding] |
| 23 | `.drawer-close` | — | 2 | 1043, 3080 | 1043:9e3ffbec[background,border,border-radius,color,cursor,font-size,font-weight,height,line-height,position,right,top,transition,width,z-index]; 3080:fbdb2124[color,right,top,z-index] |
| 24 | `.drawer-close:hover` | — | 2 | 1068, 3081 | 1068:82a3599e[background,transform]; 3081:0df13a47[background,transform] |
| 25 | `#costBackdrop` | — | 6 | 1123, 1614, 1757, 1950, 2235, 2498 | 1123:4750f871[-webkit-backdrop-filter,-webkit-transition,backdrop-filter,background,inset,opacity,pointer-events,position,transition,visibility,z-index]; 1614:619a77b9[-webkit-backdrop-filter,align-items,backdrop-filter,background,display,inset,justify-content,padding,position,z-index]; 1757:0c232b56[-webkit-backdrop-filter,backdrop-filter,background,display,inset,position,z-index]; 1950:66637b3d[-webkit-backdrop-filter,-webkit-transition,backdrop-filter,background,inset,opacity,pointer-events,position,transition,visibility,z-index]; 2235:d5967d00[-webkit-backdrop-filter,backdrop-filter,background,display,inset,opacity,pointer-events,position,transition,visibility,z-index]; 2498:f525dd3f[inset,position,z-index] |
| 26 | `#costBackdrop.is-open` | — | 4 | 1151, 1627, 1767, 2256 | 1151:8830888e[-webkit-backdrop-filter,backdrop-filter,opacity,pointer-events,visibility]; 1627:1db86820[display]; 1767:834d47e8[display]; 2256:f1da4f48[-webkit-backdrop-filter,backdrop-filter,opacity,pointer-events,visibility] |
| 27 | `#costModal` | — | 6 | 1161, 1631, 1771, 2485, 2586, 2643 | 1161:7db091a8[background,border,border-radius,box-shadow,color,left,max-height,opacity,overflow-y,overscroll-behavior,pointer-events,position,top,transform,transition,visibility,width,z-index]; 1631:33e8f46b[background,border-radius,box-shadow,color,max-height,opacity,overflow-y,padding,position,transform,transition,width,z-index]; 1771:bd566dc8[left,max-height,opacity,overflow-y,pointer-events,position,top,transform,transition,visibility,width,z-index]; 2485:56ccc30b[max-height,z-index]; 2586:ff051444[-webkit-overflow-scrolling,overscroll-behavior-y,scrollbar-gutter]; 2643:8025530b[height,max-height,overflow,scrollbar-width] |
| 28 | `.reveal-cost` | — | 2 | 1419, 2098 | 1419:44905789[opacity,transform,transition]; 2098:ab6e7acf[opacity,transform,transition] |
| 29 | `#costModal` | `@media (max-width: 600px)` | 2 | 1463, 1733 | 1463:a7d7b399[border-radius,max-height,width]; 1733:fbed1b4e[padding] |
| 30 | `#cost-control-panel` | — | 4 | 1504, 1519, 1701, 1828 | 1504:4b323ea0[display,flex-direction,gap,padding]; 1519:ba411b4d[align-items,display,gap,grid-template-columns,width]; 1701:01f957f6[align-items,display,gap,grid-template-columns]; 1828:9fe083e0[box-sizing,display,gap,grid-template-columns,max-width,width] |
| 31 | `#cost-control-panel .background-control` | — | 4 | 1511, 1527, 1714, 1837 | 1511:a009c296[margin-bottom]; 1527:cc478c37[align-items,display,flex-direction,gap,min-width]; 1714:fabb81d5[display,flex-direction,font-size,gap,min-width]; 1837:7442cbb2[align-items,box-sizing,display,flex-direction,gap,min-width,width] |
| 32 | `#cost-control-panel .background-control label` | — | 3 | 1535, 1722, 1856 | 1535:e430dce7[font-size,line-height,min-height]; 1722:8f147441[line-height]; 1856:3208e527[font-size,line-height,overflow-wrap] |
| 33 | `#cost-control-panel input[type="range"]` | — | 2 | 1546, 1594 | 1546:4e81866b[margin,max-width,width]; 1594:433f7194[max-width,width] |
| 34 | `#costModal .cost-service` | — | 2 | 1656, 1792 | 1656:8e731c74[border-bottom,padding]; 1792:62dc59db[column-gap,display,grid-template-columns,row-gap] |
| 35 | `#cost-control-panel .background-control input[type="range"]` | — | 2 | 1726, 1847 | 1726:7dce317f[margin,min-width,width]; 1847:f6ce9822[box-sizing,display,margin,max-width,min-width,width] |
| 36 | `#cost-control-panel` | `@media (max-width: 600px)` | 2 | 1750, 1864 | 1750:bbf48053[grid-template-columns]; 1864:ed35e426[gap,grid-template-columns] |
| 37 | `#costModal, #contactsModal` | — | 3 | 1976, 2266, 8113 | 1976:b08fef82[-webkit-backdrop-filter,backdrop-filter,background,border,border-radius,box-shadow,box-sizing,left,max-height,max-width,opacity,overflow-y,overscroll-behavior,pointer-events,position,top,transform,transition,visibility,width,z-index]; 2266:5e603b89[-webkit-backdrop-filter,backdrop-filter,background,border,border-radius,box-shadow,left,max-height,max-width,opacity,overflow-y,overscroll-behavior,pointer-events,position,top,transform,transition,visibility,width,z-index]; 8113:076da4c4[border-radius] |
| 38 | `#costModal.is-open, #contactsModal.is-open` | — | 2 | 2017, 2303 | 2017:2fc6dce3[opacity,pointer-events,transform,transition,visibility]; 2303:df51d293[opacity,pointer-events,transform,transition,visibility] |
| 39 | `#costModal .cost-close, #contactsModal .cost-close` | — | 2 | 2040, 2318 | 2040:f49e2ed8[align-items,background,border,border-radius,color,cursor,display,font-size,font-weight,height,justify-content,position,right,top,transition,width]; 2318:ac069226[align-items,background,border,border-radius,color,cursor,display,font-size,font-weight,height,justify-content,line-height,margin,padding,position,right,top,transition,width,z-index] |
| 40 | `#costModal .cost-close:hover, #contactsModal .cost-close:hover` | — | 2 | 2068, 2352 | 2068:017091b2[background,transform]; 2352:3a9427a5[background,transform] |
| 41 | `#costModal, #contactsModal` | `@media (max-width: 600px)` | 3 | 2205, 2369, 8118 | 2205:715e56ee[border-radius,max-height,width]; 2369:b324762c[border-radius,max-height,width]; 8118:076da4c4[border-radius] |
| 42 | `#appointmentModal` | — | 6 | 2379, 2405, 2424, 2491, 2565, 2702 | 2379:d375570c[color]; 2405:47e5d9ad[-webkit-backdrop-filter,backdrop-filter,background,box-shadow]; 2424:95de4de8[border,border-radius,box-sizing,color,left,max-height,opacity,overflow-y,overscroll-behavior,pointer-events,position,top,transform,transition,visibility,width,z-index]; 2491:16f0122e[max-height,z-index]; 2565:e67caeef[overflow,scrollbar-width]; 2702:64395c69[overflow] |
| 43 | `#appointmentModal .appointment-card-content` | — | 4 | 2380, 2454, 2569, 2705 | 2380:8984d3d4[padding]; 2454:48c3af99[position]; 2569:94ffd5f1[max-height,overflow-y,overscroll-behavior,padding-right,scroll-behavior,scrollbar-color,scrollbar-width]; 2705:5af59177[-ms-overflow-style,overflow-x,overflow-y,overscroll-behavior,scroll-behavior,scrollbar-width] |
| 44 | `#appointmentModal .appointment-submit` | — | 2 | 2390, 6373 | 2390:9c3b2eae[align-self,background,border,border-radius,box-shadow,color,cursor,font,margin-top,min-width,opacity,padding,width]; 6373:c7b315bd[background] |
| 45 | `#appointmentModal .appointment-card-content` | `@media(max-width:600px)` | 2 | 2402, 2579 | 2402:25bc4ad1[padding]; 2579:4ba4857a[max-height,padding-right] |
| 46 | `#appointment-control-panel` | — | 2 | 2459, 2526 | 2459:b7b59b44[padding]; 2526:13d0c239[box-sizing,display,max-width,min-width,position,width] |
| 47 | `#appointment-control-panel .appointment-design-controls` | — | 2 | 2460, 2534 | 2460:ece24ab0[display,gap,grid-template-columns]; 2534:9633af63[box-sizing,width] |
| 48 | `#costModal, #contactsModal, #appointmentModal` | — | 2 | 2503, 6363 | 2503:92e35819[position,z-index]; 6363:a9d68f98[-webkit-backdrop-filter,backdrop-filter,background,box-shadow] |
| 49 | `#costModal::-webkit-scrollbar` | — | 3 | 2591, 2616, 2649 | 2591:ed8ce57c[width]; 2616:d05ea69d[width]; 2649:7d0ab315[display,width] |
| 50 | `#costModal::-webkit-scrollbar-track` | — | 2 | 2592, 2617 | 2592:838f3369[background,margin-block]; 2617:36b36140[background] |
| 51 | `#costModal::-webkit-scrollbar-thumb` | — | 2 | 2596, 2618 | 2596:a5b5ea3b[background,border-radius]; 2618:bfa3dd49[background,border-radius] |
| 52 | `#costModal::-webkit-scrollbar-thumb:hover` | — | 2 | 2606, 2630 | 2606:a74521e6[background]; 2630:4c5c498e[background] |
| 53 | `#sideDrawer .drawer-tabs` | — | 14 | 2838, 2863, 3232, 3248, 3290, 3315, 3363, 3450, 3541, 5341, 5687, 5830, 5965, 8840 | 2838:a239f9be[align-items,flex-direction,gap]; 2863:403c32c6[align-items,border-bottom,display,flex-direction,flex-wrap,gap,justify-content,margin,padding]; 3232:df8fdefc[padding-bottom]; 3248:e54d4fe7[align-items,display,flex,flex-wrap,gap,justify-content,margin,min-width,overflow-x,padding]; 3290:5a6b6532[margin-bottom,padding-bottom]; 3315:0e84325b[align-items,border,box-shadow,display,flex,flex-wrap,gap,justify-content,margin,min-width,overflow-x,padding]; 3363:b63a7ee3[justify-content]; 3450:b271d210[border,flex-wrap,gap,justify-content,margin,padding,width]; 3541:d86a2578[left,position]; 5341:e32ae5c5[align-items,border,display,flex-direction,flex-wrap,gap,justify-content,margin,overflow-x,padding,scrollbar-width,width]; 5687:e50cd024[isolation,padding-bottom,position]; 5830:7089d762[padding-bottom]; 5965:cbcbfa0d[box-sizing,padding-left]; 8840:13a49934[margin-bottom,padding-bottom,transition] |
| 54 | `#sideDrawer .drawer-tabs button, #sideDrawer .drawer-tabs button:not(:first-child)` | — | 2 | 2874, 3459 | 2874:91aaf47d[background,border,border-radius,color,flex,font-size,margin,max-width,padding,white-space,width]; 3459:cd33e14f[background,border,border-radius,color,font-family,font-size,font-weight,letter-spacing,margin,padding,text-transform] |
| 55 | `#sideDrawer .drawer-close` | — | 2 | 2894, 8850 | 2894:600b9114[color]; 8850:782b8191[z-index] |
| 56 | `.drawer-appointment-button` | — | 2 | 3077, 5176 | 3077:58bb3c95[background,border,border-radius,box-shadow,color,cursor,font,padding,transition]; 5176:31a0e649[isolation,position,z-index] |
| 57 | `#sideDrawer .drawer-header` | — | 15 | 3175, 3229, 3238, 3287, 3301, 3358, 3368, 3441, 3491, 3536, 3724, 5289, 5327, 5826, 8813 | 3175:ebd98450[background,border-radius]; 3229:ac6c0548[padding-bottom]; 3238:9ffeb693[align-items,border-radius,box-sizing,display,flex-wrap,gap,justify-content,padding]; 3287:f4c42788[padding-bottom]; 3301:9a9dcda9[align-items,background,border,border-radius,box-shadow,box-sizing,display,flex-wrap,gap,justify-content,margin,padding]; 3358:39eb0f55[background,margin-bottom,margin-top]; 3368:22da94be[background,background-color,background-image,flex-shrink]; 3441:7abb0d06[background,border,border-radius,box-shadow,margin,min-height,padding]; 3491:2e854750[margin-left,margin-right]; 3536:bf2d1bb4[border-radius,margin-left,margin-right]; 3724:d6264e86[background,background-color,isolation,margin-bottom,position,z-index]; 5289:d31c5617[background,background-color,background-image,border-color]; 5327:8777fad3[background,background-color,background-image,border,border-radius,box-shadow,display,isolation,margin,min-height,padding,width]; 5826:f73df40b[padding-bottom,padding-top]; 8813:a6df3af4[-webkit-backdrop-filter,backdrop-filter,background-color,border-bottom,box-shadow,margin-top,padding,position,top,transition,z-index] |
| 58 | `#sideDrawer .drawer-tabs button.is-active` | — | 7 | 3179, 3476, 4614, 5379, 5548, 5623, 5739 | 3179:44286a6d[background,border-color,border-radius,box-shadow,color,font-weight,padding,position]; 3476:8a5f943b[background,border-color,color,font-weight]; 4614:41beb86f[color,font-size,font-weight,transform]; 5379:66584068[border-bottom-color,color,font-weight]; 5548:b10085e3[opacity,transform]; 5623:49cb2c7c[color,filter,opacity,transform]; 5739:19260b95[color,opacity] |
| 59 | `#sideDrawer .drawer-tabs button.is-active::after` | — | 2 | 3189, 5629 | 3189:c59ced59[background,bottom,content,height,left,position,right]; 5629:c27786d7[opacity,transform] |
| 60 | `#sideDrawer .viewport` | — | 8 | 3198, 3212, 3381, 3733, 5399, 5440, 5763, 6351 | 3198:765746d7[background]; 3212:10b939e4[flex,min-height,overflow,position]; 3381:667d1203[flex,min-height,overflow]; 3733:154b70dc[overflow,position,z-index]; 5399:ac30a3e0[background]; 5440:2423677d[background,display,overflow-x,overflow-y,overscroll-behavior-y,scroll-behavior,scrollbar-gutter]; 5763:67cd0da4[background]; 6351:9f897d3d[background] |
| 61 | `#sideDrawer .drawer-inner` | — | 4 | 3206, 3374, 3438, 8810 | 3206:1af310a3[height,min-height,overflow]; 3374:bf275dce[display,flex-direction,height,min-height,overflow]; 3438:dffd5078[background]; 8810:48af40bf[padding-top] |
| 62 | `#sideDrawer .block-section` | — | 3 | 3219, 3386, 5449 | 3219:c0617a98[-webkit-overflow-scrolling,box-sizing,min-height,overscroll-behavior-y,scrollbar-gutter,touch-action]; 3386:0499d06e[-webkit-overflow-scrolling,min-height,overscroll-behavior-y,padding-bottom,scrollbar-gutter]; 5449:3c601f4e[display,filter,flex,height,inset,margin,max-height,min-height,opacity,overflow,pointer-events,position,scroll-margin-top,transform,transition,visibility,width,will-change,z-index] |
| 63 | `#sideDrawer .drawer-tabs button, #sideDrawer .drawer-tabs button.is-active` | — | 5 | 3260, 3335, 4594, 5536, 5593 | 3260:9cbecc5b[flex,font-size,line-height,padding]; 3335:8f9c53ad[flex,font-family,font-size,letter-spacing,line-height,padding]; 4594:413224e4[background,border,border-color,border-radius,box-shadow,color,font-family,font-size,font-weight,line-height,padding,transform,transition]; 5536:4fab5964[opacity,transform,transition,will-change]; 5593:48d12991[color,filter,opacity,position,transform,transition,will-change] |
| 64 | `#sideDrawer .drawer-header` | `@media (max-width: 760px)` | 7 | 3295, 3345, 3483, 3529, 3546, 5385, 5843 | 3295:9011f037[padding-bottom]; 3345:7309f049[margin,padding]; 3483:0424fc4e[margin,padding]; 3529:8d754bc0[margin-left,margin-right]; 3546:b86b9942[margin-left,margin-right]; 5385:67b066f3[margin,padding]; 5843:f73df40b[padding-bottom,padding-top] |
| 65 | `#sideDrawer .drawer-tabs` | `@media (max-width: 760px)` | 5 | 3349, 3484, 5389, 5744, 5847 | 3349:cd72216b[gap,justify-content]; 3484:45c313fa[gap]; 5389:4e922761[gap]; 5744:a11a6c34[padding-bottom]; 5847:7089d762[padding-bottom] |
| 66 | `#sideDrawer .drawer-tabs button, #sideDrawer .drawer-tabs button.is-active` | `@media (max-width: 760px)` | 2 | 3350, 4625 | 3350:b1478ed7[font-size,padding]; 4625:00308e87[font-size,padding] |
| 67 | `#sideDrawer, #sideDrawer .drawer-inner, #sideDrawer .viewport, #sideDrawer .block-section, #sideDrawer .drawer-footer` | — | 2 | 3418, 3557 | 3418:dde4f1df[background,background-color,background-image]; 3557:64b9d2f8[background,background-color,background-image] |
| 68 | `#sideDrawer .drawer-tabs button:hover` | — | 3 | 3473, 4610, 5375 | 3473:d46e83ef[color]; 4610:56e0cbc2[background,color]; 5375:befeadf0[background,color] |
| 69 | `#sideDrawer .drawer-appointment-button` | — | 2 | 3581, 4873 | 3581:2dab34c1[bottom,box-shadow,position,right,z-index]; 4873:be455800[background] |
| 70 | `#sideDrawer .block-section[data-drawer-panel="format"]` | — | 5 | 3596, 5408, 5580, 5788, 6332 | 3596:8da91a1f[background-color,background-image,color,font-family,padding]; 5408:d4609eb5[background,background-color]; 5580:ed999457[background,background-color,background-image]; 5788:c8e1b062[background-color,background-image,background-repeat,background-size]; 6332:adc5571d[background-color,background-image,border-bottom,border-top,box-shadow,outline] |
| 71 | `#sideDrawer .block-section[data-drawer-panel="education"]` | — | 4 | 3613, 5412, 5585, 5799 | 3613:cc5c073c[background-color,background-image,color,font-family,isolation,overflow-x,padding,position]; 5412:f1272885[background,background-color]; 5585:22bbd097[background,background-color,background-image]; 5799:23675dcd[background-color,background-image] |
| 72 | `#sideDrawer .education-editorial-layout` | — | 2 | 3633, 5078 | 3633:45002309[margin,max-width,position,width,z-index]; 5078:a3ea2cc8[margin,max-width,width] |
| 73 | `#sideDrawer .education-editorial-heading` | — | 2 | 3640, 5083 | 3640:876f2e84[margin]; 5083:95809cfa[margin-bottom,max-width] |
| 74 | `#sideDrawer .education-editorial-heading h1` | — | 2 | 3651, 5087 | 3651:8d9e2d2b[color,font,letter-spacing,margin]; 5087:0b9230c8[font-size] |
| 75 | `#sideDrawer .education-monolith-row` | — | 2 | 3666, 5095 | 3666:fdc8dd1a[border-bottom,padding,transition]; 5095:9ab0f8f0[padding] |
| 76 | `#sideDrawer .education-monolith-row h2` | — | 2 | 3675, 5098 | 3675:14130d65[color,font,margin]; 5098:5d27fa01[font-size,line-height,margin-bottom] |
| 77 | `#sideDrawer .education-monolith-row p` | — | 2 | 3680, 5103 | 3680:160c4f3c[color,font,margin]; 5103:d01ac49c[margin-bottom,max-width] |
| 78 | `#sideDrawer .education-monolith-row > span` | — | 2 | 3685, 5107 | 3685:3589c011[color,font]; 5107:a80b428b[font-size,letter-spacing,text-transform] |
| 79 | `#sideDrawer .education-monolith-row` | `@media (max-width: 760px)` | 2 | 3699, 5143 | 3699:73a8aed2[padding]; 5143:bc5cbf97[padding] |
| 80 | `#sideDrawer .education-monolith-row h2` | `@media (max-width: 760px)` | 2 | 3702, 5146 | 3702:8cfbf029[font-size]; 5146:6f78664d[font-size] |
| 81 | `#sideDrawer #drawerClose.drawer-close` | — | 5 | 3718, 5971, 10676, 10816, 10863 | 3718:fb85b699[right,top]; 5971:e545cebc[top]; 10676:457a992d[right]; 10816:cdc8b354[right]; 10863:3c7a999d[top] |
| 82 | `#sideDrawer .block-section[data-drawer-panel="method"]` | — | 7 | 3740, 3748, 5400, 5570, 5766, 5858, 5935 | 3740:3f08f107[background,background-color,background-image,color]; 3748:338ce85a[--method-amber,--method-hover,--method-ink,--method-muted,--method-rule,--method-teal,background,background-color,background-image,color]; 5400:002bf269[background,background-color]; 5570:d465c237[background,background-color,background-image]; 5766:944acf3b[background-color,background-image,background-repeat,background-size]; 5858:5fadd100[margin-bottom]; 5935:34399390[background-color,background-image,margin-bottom,padding-bottom] |
| 83 | `#sideDrawer .method-amber-content` | — | 3 | 3760, 4649, 4746 | 3760:32023caa[animation,color,margin,max-width,padding,width]; 4649:ca7662be[box-sizing,max-width,padding,width]; 4746:ea418d46[padding-left,padding-right] |
| 84 | `#sideDrawer .method-amber-intro` | — | 2 | 3784, 4938 | 3784:1abdf692[color,font,margin,padding-left]; 4938:70f383b9[margin-bottom,margin-top,padding-left] |
| 85 | `#sideDrawer .method-amber-intro::first-letter` | — | 2 | 3787, 4943 | 3787:d8538633[color,float,font,padding]; 4943:7e5d0736[font-size,padding-right] |
| 86 | `#sideDrawer .method-amber-quote` | — | 2 | 3791, 4947 | 3791:567c7142[background,border,border-left,margin,padding,transition]; 4947:ee974758[margin-bottom,margin-top,max-width] |
| 87 | `#sideDrawer .method-amber-quote p` | — | 2 | 3797, 4952 | 3797:fffd20c8[color,font,margin]; 4952:11253336[font-size,line-height] |
| 88 | `#sideDrawer .method-amber-dimensions-heading` | — | 2 | 3806, 4956 | 3806:c18ee0b9[align-items,display,gap,justify-content,padding]; 4956:3f23492b[padding-bottom,padding-top] |
| 89 | `#sideDrawer .method-amber-dimension` | — | 2 | 3816, 4960 | 3816:c9eafbbc[align-items,border-bottom,display,gap,grid-template-columns,padding,transition]; 4960:0d5fbc49[padding-bottom,padding-top] |
| 90 | `#sideDrawer .method-amber-dimension h3` | — | 3 | 3824, 4964, 10347 | 3824:31bb4172[color,font,margin]; 4964:6f4777df[font-size,line-height]; 10347:f3d5cad8[font-size] |
| 91 | `#sideDrawer .block-section[data-drawer-panel="requests"]` | — | 10 | 3867, 3992, 4123, 4232, 4323, 5404, 5575, 5777, 5950, 6315 | 3867:74fba372[--requests-gold,--requests-ink,--requests-line,--requests-muted,--requests-teal,background,background-color,background-image,color,padding]; 3992:9253ef3d[--rq-amber,--rq-gold,--rq-graphite,--rq-line,--rq-muted,--rq-navy,--rq-paper,background,background-color,background-image,color,font-family,padding]; 4123:791c718f[--rq-line]; 4232:4f529996[--rq-line]; 4323:65473ada[--rq-line,--rq-muted]; 5404:effc033d[background,background-color]; 5575:c329b6c7[background,background-color,background-image]; 5777:a776f094[background-color,background-image,background-repeat,background-size]; 5950:d723b64d[background-color,background-image]; 6315:66da25e0[background-color,background-image,border-bottom,border-top,box-shadow,outline] |
| 92 | `#sideDrawer .block-section[data-drawer-panel="requests"]` | `@media (max-width:760px)` | 2 | 3965, 4099 | 3965:bb02de6b[padding]; 4099:d44a5339[padding] |
| 93 | `#sideDrawer .requests-monolith` | — | 6 | 4007, 4655, 4750, 5171, 5861, 5960 | 4007:101e9de1[margin,max-width,width]; 4655:268bdfbe[box-sizing,margin,max-width,padding,width]; 4750:ea418d46[padding-left,padding-right]; 5171:374667b0[padding-bottom]; 5861:0487b193[padding-bottom]; 5960:43a1736f[background] |
| 94 | `#sideDrawer .requests-monolith-heading` | — | 2 | 4008, 4970 | 4008:2ea68d1d[margin]; 4970:aa5c5f59[margin-bottom,max-width] |
| 95 | `#sideDrawer .requests-monolith-heading h1` | — | 2 | 4013, 4974 | 4013:c2a7a90c[color,font,letter-spacing,margin,max-width]; 4974:15d38782[font-size,line-height] |
| 96 | `#sideDrawer .requests-monolith-heading p` | — | 3 | 4018, 4978, 10728 | 4018:47081a0b[color,font,letter-spacing,margin]; 4978:88f30af7[font-size,letter-spacing,margin-top]; 10728:99593664[font-size] |
| 97 | `#sideDrawer .requests-monolith-item:hover` | — | 3 | 4029, 4126, 4235 | 4029:71d26fa4[border-bottom-color]; 4126:8affadc5[border-bottom-color]; 4235:63249262[border-bottom-color] |
| 98 | `#sideDrawer .requests-monolith-trigger` | — | 4 | 4031, 4129, 4238, 4983 | 4031:b42593be[align-items,background,border,border-left,border-radius,color,cursor,display,gap,grid-template-columns,min-height,padding,position,text-align,transition,width]; 4129:bdb259eb[border-radius]; 4238:36b36140[background]; 4983:1117b298[min-height,padding-bottom,padding-top] |
| 99 | `#sideDrawer .requests-monolith-trigger:hover` | — | 4 | 4038, 4132, 4241, 4328 | 4038:7a304827[background]; 4132:43a820d8[background]; 4241:b3c98b59[background]; 4328:c98ea29c[background] |
| 100 | `#sideDrawer .requests-monolith-number` | — | 5 | 4044, 4135, 4244, 4331, 10748 | 4044:a99c1122[color,font,font-variant-numeric,letter-spacing]; 4135:a0a2b889[font-family,font-size,font-weight,letter-spacing]; 4244:48394b80[font-family,font-size,font-weight,letter-spacing]; 4331:ffad99e1[color,font-family,font-size,font-weight,letter-spacing]; 10748:69adf466[font-size] |
| 101 | `#sideDrawer .requests-monolith-title` | — | 4 | 4048, 4141, 4250, 4988 | 4048:946a141a[color,font,letter-spacing]; 4141:b3768503[color,font-family,font-size,font-weight,letter-spacing,line-height]; 4250:edc9ddc5[color,font-family,font-size,font-weight,letter-spacing,line-height]; 4988:c66c9f31[font-size,line-height] |
| 102 | `#sideDrawer .requests-monolith-toggle` | — | 2 | 4052, 10751 | 4052:4106124b[color,height,justify-self,position,width]; 10751:d93776b0[font-size] |
| 103 | `#sideDrawer .requests-monolith-toggle::before, #sideDrawer .requests-monolith-toggle::after` | — | 2 | 4055, 4349 | 4055:319d8409[background,content,height,left,position,top,transition,width]; 4349:858577a9[background] |
| 104 | `#sideDrawer .requests-monolith-item.is-open .requests-monolith-trigger` | — | 4 | 4061, 4149, 4258, 4339 | 4061:a698c332[background,border-left-color,padding-left]; 4149:bf745f69[background,border-left-color,box-shadow,padding-left]; 4258:59f006fa[background,border-left-color,box-shadow,padding-left]; 4339:d83e3b5a[background,border-left-color,box-shadow,padding-left] |
| 105 | `#sideDrawer .requests-monolith-item.is-open .requests-monolith-number` | — | 2 | 4064, 4345 | 4064:2c6b581c[color]; 4345:f9fc4fcb[color] |
| 106 | `#sideDrawer .requests-monolith-item.is-open .requests-monolith-title` | — | 4 | 4065, 4155, 4223, 4264 | 4065:632877ad[color]; 4155:a64780a5[color,font-weight]; 4223:ebd49025[font-weight]; 4264:ae882eeb[color,font-weight] |
| 107 | `#sideDrawer .requests-monolith-item.is-open .requests-monolith-toggle::before, #sideDrawer .requests-monolith-item.is-open .requests-monolith-toggle::after` | — | 2 | 4066, 4353 | 4066:d98757a3[background]; 4353:b0079c6a[background] |
| 108 | `#sideDrawer .requests-monolith-content` | — | 2 | 4069, 4992 | 4069:6068b493[animation,padding]; 4992:388a0a4e[padding-bottom,padding-top] |
| 109 | `#sideDrawer .requests-monolith-content > p` | — | 4 | 4073, 4159, 4268, 4996 | 4073:537b638a[color,font,margin,max-width]; 4159:dc76a0ea[color,font-family,font-size,font-weight,letter-spacing,line-height]; 4268:6eba0517[color,font-family,font-size,font-weight,letter-spacing,line-height]; 4996:6abb51a9[margin-bottom,max-width] |
| 110 | `#sideDrawer .requests-monolith-details` | — | 5 | 4077, 4167, 4276, 4358, 5005 | 4077:26352126[background,border-left,display,gap,margin-top,padding]; 4167:1df7914a[background,border-left-color]; 4276:fb3b8578[background,border-left-color]; 4358:a6c470a5[background,border-left-color]; 5005:3fb3c343[gap,max-width] |
| 111 | `#sideDrawer .requests-monolith-details strong` | — | 4 | 4082, 4171, 4280, 5009 | 4082:9be146b1[color,font]; 4171:9dc35b65[color,font-family,font-size,font-weight,line-height]; 4280:45170182[color,font-family,font-size,font-weight,line-height]; 5009:aad1430d[font-family,font-size,line-height] |
| 112 | `#sideDrawer .requests-monolith-details span` | — | 3 | 4085, 4178, 4287 | 4085:e2967ca4[color,font]; 4178:2553b525[color,font-family,font-size,font-weight,line-height]; 4287:f8324c7d[color,font-family,font-size,font-weight,line-height] |
| 113 | `#sideDrawer .requests-monolith-content > p.requests-monolith-note` | — | 5 | 4088, 4185, 4294, 4363, 5000 | 4088:4ee679ad[background,border,border-left,color,font-size,line-height,margin-top,padding]; 4185:14841583[background,border-color,border-left-color,color,font-family,font-size,font-weight,line-height]; 4294:f2db02f7[background,border-color,border-left-color,color,font-family,font-size,font-weight,line-height]; 4363:42e7b574[background,border-color,border-left-color,color,font-family,font-size,font-weight,line-height]; 5000:b74ee56c[font-size,line-height,max-width] |
| 114 | `#sideDrawer .requests-monolith-note strong` | — | 3 | 4093, 4195, 4304 | 4093:a445bf13[color,font-weight]; 4195:ebc5df1d[color,font-weight]; 4304:3682684a[color,font-weight] |
| 115 | `#sideDrawer .requests-monolith-title` | `@media (max-width:760px)` | 3 | 4104, 4200, 4309 | 4104:59b1c4c8[font-size]; 4200:cb39f7c6[font-size]; 4309:8cfbf029[font-size] |
| 116 | `#sideDrawer .requests-monolith-content > p` | `@media (max-width:760px)` | 3 | 4106, 4203, 4310 | 4106:fc1413e1[font-size,line-height]; 4203:d6f2b1da[font-size]; 4310:b1c46663[font-size] |
| 117 | `#sideDrawer .requests-monolith-title` | `@media (max-width:420px)` | 3 | 4110, 4214, 4315 | 4110:7ee0103f[font-size]; 4214:b1c46663[font-size]; 4315:b60bc57f[font-size] |
| 118 | `#sideDrawer .requests-monolith-details strong` | `@media (max-width:760px)` | 2 | 4206, 4311 | 4206:6bf90b31[font-size]; 4311:d6f2b1da[font-size] |
| 119 | `#sideDrawer .requests-monolith-details span` | `@media (max-width:760px)` | 2 | 4209, 4312 | 4209:89274a10[font-size]; 4312:6bf90b31[font-size] |
| 120 | `#sideDrawer .requests-monolith-content > p` | `@media (max-width:420px)` | 2 | 4217, 4316 | 4217:6bf90b31[font-size]; 4316:d6f2b1da[font-size] |
| 121 | `#sideDrawer .format-work-content` | — | 3 | 4383, 4662, 4754 | 4383:4d308fce[-webkit-font-smoothing,background,color,text-rendering,width]; 4662:3661825c[box-sizing,padding,width]; 4754:ea418d46[padding-left,padding-right] |
| 122 | `#sideDrawer .fw-upper-section` | — | 4 | 4390, 4529, 4667, 4852 | 4390:61dfc5fe[padding]; 4529:3f27d129[padding]; 4667:fcfc302a[padding]; 4852:c0071603[left,margin-bottom,position] |
| 123 | `#sideDrawer .fw-main-heading` | — | 3 | 4391, 4530, 5016 | 4391:21bb2dad[margin]; 4530:bee8a30c[margin]; 5016:aa5c5f59[margin-bottom,max-width] |
| 124 | `#sideDrawer .fw-main-heading h1` | — | 3 | 4392, 4531, 5020 | 4392:6a7c7b02[color,font-family,font-size,font-weight,line-height,margin]; 4531:aa8d4466[font-size]; 5020:0f78e5ca[font-size] |
| 125 | `#sideDrawer .fw-formats-list` | — | 4 | 4401, 4673, 5913, 5976 | 4401:6aac8058[border-top,margin-left]; 4673:ea135143[margin-left]; 5913:1cfa1552[margin-left,width]; 5976:d9657ae9[margin-left,width] |
| 126 | `#sideDrawer .fw-format-entry` | — | 3 | 4405, 4533, 5917 | 4405:3af812df[border-bottom,transition]; 4533:fe3baf72[border-bottom-color]; 5917:0bfb93e6[width] |
| 127 | `#sideDrawer .fw-format-entry:hover` | — | 2 | 4409, 5893 | 4409:86c16170[background]; 5893:80b69706[background] |
| 128 | `#sideDrawer .fw-format-btn` | — | 5 | 4410, 4534, 4676, 5023, 5867 | 4410:2ab693fb[align-items,background,border,border-left,cursor,display,gap,grid-template-columns,padding,text-align,transition,width]; 4534:63b0070c[gap,grid-template-columns,padding]; 4676:35d69dea[padding-left,padding-right]; 5023:49ce5bf4[min-height,padding-bottom,padding-top]; 5867:3f71fbd2[border-left-color,position] |
| 129 | `#sideDrawer .fw-format-num` | — | 2 | 4425, 4539 | 4425:1f771498[color,font]; 4539:892aa7f4[font-weight] |
| 130 | `#sideDrawer .fw-format-title` | — | 3 | 4426, 4540, 5028 | 4426:ebc5d15a[color,font]; 4540:b6d4b360[font-size,font-weight]; 5028:73623931[font-size,line-height] |
| 131 | `#sideDrawer .fw-accordion-body` | — | 3 | 4440, 4541, 5032 | 4440:aad54101[opacity,padding,transform,transition]; 4541:3bfbd2d4[padding,transform]; 5032:4f895863[max-width,padding-bottom,padding-top] |
| 132 | `#sideDrawer .fw-price-meta` | — | 2 | 4447, 5037 | 4447:a0424c50[color,font,margin]; 5037:3a689939[font-size,letter-spacing,line-height] |
| 133 | `#sideDrawer .fw-format-details` | — | 3 | 4448, 4545, 5042 | 4448:14e91027[color,font,margin]; 4545:4c64ef95[font-size,line-height]; 5042:b9f46b3c[max-width] |
| 134 | `#sideDrawer .fw-rhythm-section` | — | 4 | 4449, 4546, 4670, 5045 | 4449:583c7bdb[background,padding]; 4546:e37b686f[padding]; 4670:2abc037e[padding]; 5045:36680f97[margin-top] |
| 135 | `#sideDrawer .fw-rhythm-kicker-wrap` | — | 4 | 4450, 4547, 4682, 4761 | 4450:63748325[display,margin-bottom]; 4547:0ed5dad8[margin-bottom]; 4682:4db60b27[display,margin-bottom,position]; 4761:8b161436[display,margin-bottom,position] |
| 136 | `#sideDrawer .fw-rhythm-kicker` | — | 3 | 4451, 4687, 4766 | 4451:d42e6743[color,font,letter-spacing,padding]; 4687:e9a5937f[color,display,font,letter-spacing,padding,position,z-index]; 4766:589cef6e[display,line-height,padding] |
| 137 | `#sideDrawer .fw-rhythm-kicker span` | — | 2 | 4457, 4696 | 4457:34693e82[color,margin]; 4696:ecaa318d[display] |
| 138 | `#sideDrawer .fw-rhythm-underline` | — | 8 | 4458, 4699, 4771, 5213, 5636, 5806, 5923, 5983 | 4458:2a58e602[animation,background,height,margin-left,transform,transform-origin,width]; 4699:d5cabc31[animation,background,height,left,margin,position,top,transform,transform-origin,width]; 4771:9d04c7dc[animation,background,display,height,margin,position,transform,transform-origin,width]; 5213:6a4b13e8[background]; 5636:9eb769f3[margin-left,transform,transform-origin,width]; 5806:6d7deb61[animation,margin-left,transform,transform-origin,width]; 5923:fc314ab7[animation,transform,transform-origin]; 5983:06edec19[animation,transform] |
| 139 | `#sideDrawer .fw-rhythm-columns` | — | 3 | 4464, 4548, 5048 | 4464:e4190a83[align-items,display,gap,grid-template-columns]; 4548:5adff5c2[gap]; 5048:76f986ad[gap] |
| 140 | `#sideDrawer .fw-rhythm-card` | — | 3 | 4468, 4549, 5051 | 4468:75abd391[cursor,min-width]; 4549:5d88d47b[cursor]; 5051:b020a141[min-width] |
| 141 | `#sideDrawer .fw-rhythm-head-block::after` | — | 2 | 4470, 5216 | 4470:a4145ae0[background,bottom,content,height,left,position,right,transform,transform-origin,transition]; 5216:9d45b51f[background,transition-duration,transition-timing-function] |
| 142 | `#sideDrawer .fw-rhythm-body-reveal` | — | 2 | 4476, 4550 | 4476:0d732bf0[animation,opacity]; 4550:d008e094[-webkit-backface-visibility,animation,backface-visibility,opacity,transform] |
| 143 | `#sideDrawer .fw-rhythm-head-block p` | — | 2 | 4482, 5060 | 4482:cee85fb2[color,font,margin]; 5060:b40c9f0a[font-size,letter-spacing,line-height,margin-top,text-transform] |
| 144 | `#sideDrawer .fw-rhythm-desc-wrap` | — | 2 | 4483, 5067 | 4483:2a0566fe[margin-top,padding-left,position]; 5067:87aa0921[margin-top,padding-left] |
| 145 | `#sideDrawer .fw-rhythm-card[data-has-left-line="true"] .fw-rhythm-desc-wrap::before` | — | 3 | 4484, 5656, 6054 | 4484:aadbfa05[background,bottom,content,left,position,top,transform,transform-origin,transition,width]; 5656:c406a391[transition]; 6054:97412765[transform,transition] |
| 146 | `#sideDrawer .fw-rhythm-card[data-has-left-line="true"]:hover .fw-rhythm-desc-wrap::before` | — | 3 | 4489, 5226, 6058 | 4489:bdfd04b6[background,transform]; 5226:6a4b13e8[background]; 6058:9c1bb65e[background,transform] |
| 147 | `#sideDrawer .fw-rhythm-desc-wrap p` | — | 2 | 4490, 5071 | 4490:db069113[color,font,margin,transition]; 5071:b9c2dd2e[font-size,line-height,max-width] |
| 148 | `#sideDrawer .fw-rhythm-bottom-rule` | — | 2 | 4492, 4557 | 4492:e5438a96[background,height,margin-top,position,width]; 4557:b5112680[margin-top] |
| 149 | `#sideDrawer .fw-rhythm-bottom-rule::after` | — | 2 | 4493, 5229 | 4493:a8f8a603[background,content,height,inset,position,transform,transform-origin,transition]; 5229:24b2c727[background,transition-duration,transition-timing-function] |
| 150 | `#sideDrawer .fw-rhythm-card[data-col="0"] .fw-rhythm-bottom-rule` | — | 2 | 4498, 4558 | 4498:5b558f53[margin-top]; 4558:80618bc6[margin-top] |
| 151 | `#sideDrawer .fw-rhythm-card[data-col="2"] .fw-rhythm-head-block::after, #sideDrawer .fw-rhythm-card[data-col="2"] .fw-rhythm-bottom-rule::after` | — | 5 | 4499, 5234, 5652, 6050, 6062 | 4499:e41c36e1[background,transition-duration]; 5234:77ea2c9c[background,transition-duration,transition-timing-function]; 5652:bb2e78ec[transition-duration]; 6050:a735ceb0[transform-origin]; 6062:9842cd58[background] |
| 152 | `#sideDrawer` | `@media (min-width: 1025px)` | 4 | 4637, 4837, 5157, 10306 | 4637:00bb4a85[max-width,width]; 4837:3591d609[max-width,width]; 5157:3afb39e7[max-width,width]; 10306:0fe5c017[max-width,width] |
| 153 | `#sideDrawer .fw-rhythm-section.is-visible .fw-rhythm-underline` | — | 7 | 4711, 4782, 5243, 5642, 5813, 5987, 6031 | 4711:200d9411[animation]; 4782:8d98a695[animation]; 5243:6f8857ec[animation]; 5642:610758f0[animation]; 5813:de1b2b0f[animation]; 5987:f56f6323[animation,transform]; 6031:bf035b4d[animation,transform-origin] |
| 154 | `#sideDrawer .fw-rhythm-head-block h2, #sideDrawer .fw-rhythm-title` | — | 4 | 4720, 4787, 5054, 10350 | 4720:9df42695[color,font-family,font-size,font-weight,line-height]; 4787:e6cea1f1[color,font-family,font-size,font-weight,line-height]; 5054:6d4d523f[font-size,letter-spacing,line-height]; 10350:3f592752[font-size] |
| 155 | `#sideDrawer .drawer-tabs button, #sideDrawer .drawer-tabs button.is-active` | `@media (prefers-reduced-motion: reduce)` | 2 | 4729, 5553 | 4729:8f52d484[transition-duration]; 5553:3c15d951[opacity,transform,transition,will-change] |
| 156 | `#sideDrawer .fw-rhythm-underline, #sideDrawer .fw-rhythm-section.is-visible .fw-rhythm-underline` | `@media (prefers-reduced-motion: reduce)` | 2 | 4733, 5669 | 4733:b9e89408[animation-delay,animation-duration]; 5669:7807192b[animation-duration] |
| 157 | `#sideDrawer .method-amber-content, #sideDrawer .requests-monolith, #sideDrawer .format-work-content` | — | 2 | 4844, 4901 | 4844:65cef7cf[padding-right,padding-top]; 4901:364db6ce[margin-left,margin-right,max-width] |
| 158 | `#sideDrawer .method-amber-heading h1, #sideDrawer .requests-monolith-heading h1, #sideDrawer .fw-main-heading h1, #sideDrawer .education-editorial-heading h1` | — | 2 | 4909, 10331 | 4909:48bc5cb5[font-family,font-weight,letter-spacing,line-height]; 10331:89df7776[font-size] |
| 159 | `#sideDrawer .method-amber-intro, #sideDrawer .method-amber-dimension p, #sideDrawer .requests-monolith-content > p, #sideDrawer .requests-monolith-details span, #sideDrawer .fw-format-details, #sideDrawer .fw-rhythm-desc-wrap p, #sideDrawer .education-monolith-row p` | — | 2 | 4919, 10357 | 4919:0710060c[font-family,font-size,font-weight,letter-spacing,line-height]; 10357:0eef9f2f[font-size,line-height] |
| 160 | `#sideDrawer .method-amber-intro, #sideDrawer .method-amber-dimension p, #sideDrawer .requests-monolith-content > p, #sideDrawer .requests-monolith-details span, #sideDrawer .fw-format-details, #sideDrawer .fw-rhythm-desc-wrap p, #sideDrawer .education-monolith-row p` | `@media (max-width: 760px)` | 2 | 5120, 10392 | 5120:b722fad9[font-size,line-height]; 10392:3adbb77d[font-size,line-height] |
| 161 | `.drawer-appointment-button::before` | — | 2 | 5181, 5281 | 5181:0bc9855b[background,border-radius,content,filter,inset,opacity,pointer-events,position,transition,z-index]; 5281:ff03854f[filter,inset] |
| 162 | `#sideDrawer::after` | — | 2 | 5263, 5297 | 5263:c3f62e85[background,content,inset,pointer-events,position,width,z-index]; 5297:9424c7ea[background,width] |
| 163 | `#sideDrawer .drawer-tabs button, #sideDrawer .drawer-tabs button:not(:first-child), #sideDrawer .drawer-tabs button.is-active` | — | 3 | 5356, 5716, 5836 | 5356:07ce502e[background,border,border-bottom,border-radius,box-shadow,color,flex,font,letter-spacing,margin,padding,text-transform,transform,transition,width]; 5716:0abc61c4[background,border,border-bottom,box-shadow,color,filter,flex,font-size,font-weight,letter-spacing,line-height,opacity,padding,position,transform,transition,will-change]; 5836:1c3b7503[padding-bottom,padding-top] |
| 164 | `#sideDrawer .drawer-tabs button, #sideDrawer .drawer-tabs button:not(:first-child), #sideDrawer .drawer-tabs button.is-active` | `@media (max-width: 760px)` | 3 | 5390, 5745, 5848 | 5390:fee11964[font-size,padding]; 5745:fa36fee0[font-size,padding]; 5848:1c3b7503[padding-bottom,padding-top] |
| 165 | `#sideDrawer .block-section:not(.is-current)` | — | 2 | 5425, 5503 | 5425:d2b274e3[opacity,pointer-events,visibility]; 5503:f4f22a79[opacity,pointer-events,visibility] |
| 166 | `#sideDrawer .block-section.is-current` | — | 2 | 5430, 5470 | 5430:f4f22a79[opacity,pointer-events,visibility]; 5470:cc1ddab7[filter,opacity,pointer-events,transform,visibility,z-index] |
| 167 | `#sideDrawer .fw-rhythm-head-block::after, #sideDrawer .fw-rhythm-bottom-rule::after` | — | 2 | 5648, 6038 | 5648:c0efcce4[transition]; 6038:848a22f8[opacity,transform,transform-origin,transition,visibility] |
| 168 | `#sideDrawer .drawer-tabs::before` | — | 2 | 5692, 5833 | 5692:9e28fe9b[background,bottom,content,display,height,left,opacity,pointer-events,position,transform,transform-origin,transition,width,z-index]; 5833:2dcee600[bottom] |
| 169 | `#sideDrawer .method-dimensions-field` | — | 2 | 6161, 10828 | 6161:5f044c17[display,flex-direction,gap,margin,padding,position]; 10828:c4556fda[gap] |
| 170 | `#sideDrawer .method-dimensions-node.coord-3` | — | 2 | 6186, 10831 | 6186:a2b1e882[margin-left,margin-top]; 10831:e3487ea1[margin-top] |
| 171 | `#sideDrawer .method-dimensions-field` | `@media (max-width: 919px)` | 2 | 6274, 10835 | 6274:1eeebb1e[gap]; 10835:27d175f6[gap] |
| 172 | `#sideDrawer .method-dimensions-field` | `@media (max-width: 600px)` | 2 | 6283, 10840 | 6283:d03eecb0[gap,padding]; 10840:0778e359[gap] |
| 173 | `body > .main-content` | `@media (min-width: 901px)` | 3 | 6473, 6508, 6718 | 6473:12f07f15[flex-grow,flex-shrink,height,min-height]; 6508:eb03ed38[height,margin-top]; 6718:bca7206b[background,display,height,isolation,left,margin,max-height,min-height,overflow,padding,position,right,top,width] |
| 174 | `body > .site-header` | `@media (min-width: 901px)` | 2 | 6503, 6677 | 6503:a91c6bef[margin,width]; 6677:ab4e1e5f[align-items,box-sizing,display,gap,height,left,min-height,padding,position,right,top,z-index] |
| 175 | `:root` | `@media (min-width: 901px)` | 2 | 6664, 8408 | 6664:cd903c51[--hero-stage-height,--hero-stage-top]; 8408:95222963[--hero-divider-offset-x,--hero-heading-offset-x,--hero-heading-offset-y,--hero-photo-gutter,--hero-shadow-offset,--hero-stage-height,--hero-stage-top] |
| 176 | `html.home-page body` | — | 4 | 6874, 6902, 8140, 8322 | 6874:52f8a4ef[color]; 6902:f8cb3ad1[color]; 8140:4bfb79e2[background,background-attachment,background-color,background-image]; 8322:f35e1a29[background,background-attachment] |
| 177 | `html.home-page` | — | 3 | 6895, 6901, 7384 | 6895:fa233734[--hero-transition-color,--theme-accent,--theme-accent-text,--theme-bg,--theme-left,--theme-left-deep,--theme-line,--theme-muted,--theme-right,--theme-surface,--theme-text]; 6901:1974be81[background,color]; 7384:7d88cdc1[--brand-accent,--brand-accent-hover,--brand-accent-pressed,--nav-dot] |
| 178 | `html.home-page .hero-editorial-kicker` | — | 2 | 6909, 7523 | 6909:91fcebc4[background,color]; 7523:6ed823d4[color] |
| 179 | `html.home-page .hero-editorial-rule` | — | 2 | 6910, 7439 | 6910:57e82939[background,opacity]; 7439:01f9653f[background] |
| 180 | `html.home-page .hero-editorial-secondary:hover` | — | 2 | 6918, 7443 | 6918:e8032e4e[background,border-color,color]; 7443:138dedd3[background,border-color,color] |
| 181 | `html.home-page .main-content .menu-section` | `@media (min-width: 901px)` | 4 | 6927, 7996, 8088, 9016 | 6927:6bdf2146[align-items,display,flex-direction,height,justify-content,left,margin,min-height,padding,position,right,top,transform,width,z-index]; 7996:3f1b9164[background,border-radius]; 8088:34205e4f[background,background-color,box-shadow]; 9016:b2cb0627[background,background-image,border,border-radius,box-shadow,isolation,overflow,position] |
| 182 | `html.home-page .main-content .menu-section > .menu-label` | `@media (min-width: 901px)` | 2 | 6945, 9098 | 6945:a3276adb[color,display,font,letter-spacing,margin,padding,position,text-transform,transform,writing-mode]; 9098:db21c352[color,font-family,font-size,font-weight,letter-spacing,line-height,margin,text-shadow,text-transform] |
| 183 | `html.home-page .main-content .menu-section > .section-menu` | `@media (min-width: 901px)` | 3 | 6958, 8013, 9110 | 6958:041b1a06[align-items,display,flex-direction,gap,justify-content,margin,padding,position,width]; 8013:43a1736f[background]; 9110:a5b34f67[align-items,background,border,border-radius,display,flex-direction,gap,justify-content,margin,padding,width] |
| 184 | `html.home-page .main-content .menu-section .section-menu > .menu-item, html.home-page .main-content .menu-section .section-menu > .menu-item-4` | `@media (min-width: 901px)` | 2 | 6970, 9122 | 6970:328a9d0b[align-self,background,border,border-radius,color,cursor,display,font-family,font-size,font-weight,left,letter-spacing,line-height,margin,min-height,outline-offset,padding,position,right,text-align,text-decoration,text-transform,white-space,width]; 9122:f3d20ef1[align-items,align-self,background,border,border-radius,color,cursor,display,font-family,font-size,font-weight,height,letter-spacing,line-height,margin,min-height,outline-offset,padding,position,text-align,text-decoration,text-transform,transition,white-space,width,z-index] |
| 185 | `html.home-page .main-content .menu-section .section-menu > .menu-item:hover, html.home-page .main-content .menu-section .section-menu > .menu-item:focus-visible` | `@media (min-width: 901px)` | 2 | 6996, 9152 | 6996:862d7ff6[color,filter]; 9152:9ee5d0cb[color,transform] |
| 186 | `html.home-page .main-content .menu-section .section-menu .word-mask` | `@media (min-width: 901px)` | 2 | 7000, 9156 | 7000:3ceac5ed[display,line-height,overflow,vertical-align]; 9156:3ceac5ed[display,line-height,overflow,vertical-align] |
| 187 | `html.home-page .main-content .menu-section .section-menu .word-from-bottom, html.home-page .main-content .menu-section .section-menu .word-from-top` | `@media (min-width: 901px)` | 2 | 7012, 9163 | 7012:bc09679e[display]; 9163:bc09679e[display] |
| 188 | `html.home-page .hero-editorial` | `@media (min-width: 901px)` | 3 | 7114, 7370, 9855 | 7114:269aa90c[isolation,overflow]; 7370:d1aee001[overflow]; 9855:d1aee001[overflow] |
| 189 | `html.home-page .hero-visual` | `@media (min-width: 901px)` | 14 | 7119, 7296, 7333, 7353, 7374, 7465, 7486, 7767, 7905, 8157, 8301, 8344, 9858, 9944 | 7119:2a73c6be[inset,overflow,pointer-events,position,z-index]; 7296:40f892e4[right,transform]; 7333:628db414[bottom,top]; 7353:d1aee001[overflow]; 7374:d1aee001[overflow]; 7465:1ceacb84[bottom,transform]; 7486:5c90cf86[transform]; 7767:13f41ffe[left,overflow,right]; 7905:d1aee001[overflow]; 8157:7a18158c[left,right]; 8301:d1aee001[overflow]; 8344:9b5bda8c[left,overflow,right,width]; 9858:8c82f588[bottom,overflow,top]; 9944:2dcee600[bottom] |
| 190 | `html.home-page .hero-editorial-copy` | `@media (min-width: 901px)` | 9 | 7135, 7257, 7285, 7316, 7984, 8131, 8418, 9313, 9338 | 7135:16db8ab9[left,max-width,pointer-events,position,top,transform,width,z-index]; 7257:f0fd3478[left]; 7285:68320ee7[left]; 7316:fb2026d6[top]; 7984:63876778[left,top]; 8131:411bc815[left]; 8418:d9c4b407[left,top]; 9313:cd4e1668[left]; 9338:d463bd4c[left,max-width,width] |
| 191 | `html.home-page .hero-visual` | `@media (max-width: 900px)` | 7 | 7200, 7302, 7341, 7474, 7493, 7756, 7774 | 7200:34d36cf2[height,inset,overflow,pointer-events,position,width,z-index]; 7302:40f892e4[right,transform]; 7341:671e9aa5[bottom]; 7474:c83a206f[bottom,transform]; 7493:55dce7ae[transform]; 7756:bcc3894b[transform]; 7774:ce8222f2[left,overflow,right] |
| 192 | `html.home-page .hero-editorial-copy` | `@media (max-width: 900px)` | 2 | 7220, 7322 | 7220:077fbd17[inset,margin,max-width,padding,position,transform,width,z-index]; 7322:791fdf7d[margin-top] |
| 193 | `html.home-page .main-content .menu-section > .menu-label` | — | 2 | 7264, 9996 | 7264:b500253a[color,text-shadow]; 9996:7a78934f[font-family,font-size,font-weight,letter-spacing] |
| 194 | `html.home-page .main-content .menu-section .section-menu > .menu-item, html.home-page .main-content .menu-section .section-menu > .menu-item-4` | — | 5 | 7269, 10003, 10435, 10575, 10593 | 7269:19d51663[color,font-weight,letter-spacing]; 10003:c376c4a9[-webkit-text-fill-color,align-items,background,background-image,color,display,filter,font-family,font-size,font-weight,letter-spacing,line-height,max-width,opacity,text-decoration,transition,width]; 10435:c1c75e6f[--nav-accent,--nav-accent-dark,--nav-ease,--nav-hover-fill,--nav-line,--nav-skew,background,color,isolation,overflow,position,transition]; 10575:83198049[align-items,align-self,box-sizing,display,flex,height,margin,max-width,min-height,min-width,padding,width]; 10593:72ccbc80[flex-basis,max-width,width] |
| 195 | `html.home-page body > .site-header` | — | 7 | 7392, 7499, 7529, 8141, 8331, 8940, 9710 | 7392:24255eca[-webkit-backdrop-filter,backdrop-filter,border-bottom,box-shadow,opacity]; 7499:c7500799[box-shadow]; 7529:15391119[box-shadow]; 8141:676c9e19[background,background-color,background-image]; 8331:d76fcfcf[background,background-color,background-image]; 8940:99ebd6ab[align-items,background,background-color,border-bottom,box-shadow,display,flex-wrap,gap,justify-content,padding,position,transition,z-index]; 9710:129b2e1e[-webkit-backdrop-filter,backdrop-filter,background,background-clip,background-color] |
| 196 | `html.home-page body > .site-header .nav-button` | — | 4 | 7534, 8107, 10140, 10197 | 7534:d93776b0[font-size]; 8107:d59dc79c[font-family,font-weight]; 10140:4602c679[background,box-shadow,color,font-family,font-size,font-weight,letter-spacing,text-shadow,transition]; 10197:dd2f2aed[border-radius,overflow] |
| 197 | `html.home-page body > .site-header .nav-button` | `@media (max-width: 600px)` | 2 | 7539, 7558 | 7539:df337a05[font-size]; 7558:3253c663[font-size] |
| 198 | `html.home-page .hero-visual` | — | 10 | 7569, 7583, 7596, 7624, 7752, 7813, 8095, 8142, 8207, 8377 | 7569:d1aee001[overflow]; 7583:788be0a5[isolation,overflow]; 7596:f862bb08[isolation,overflow]; 7624:38c0be8a[isolation,overflow,transform,z-index]; 7752:bcc3894b[transform]; 7813:52960441[right]; 8095:2a8de5e8[isolation,overflow,position]; 8142:a61290e2[background,background-image,isolation]; 8207:88f39d1b[background,isolation]; 8377:854e4880[isolation] |
| 199 | `html.home-page .hero-nav-divider` | — | 2 | 7644, 7818 | 7644:4e684fe3[height,left,margin,pointer-events,position,top,transition,width,z-index]; 7818:349a943e[left] |
| 200 | `.hero-color-control-panel` | — | 2 | 7782, 7823 | 7782:4b6a1591[padding-bottom,padding-top]; 7823:531873a0[align-items,display,flex-flow,gap,justify-content,max-width,min-height,padding,width] |
| 201 | `.hero-color-control-panel .hero-control-panel-title` | — | 2 | 7783, 7834 | 7783:ff9bbadb[font-size,margin-bottom]; 7834:ecaa318d[display] |
| 202 | `.hero-color-controls` | — | 2 | 7784, 7837 | 7784:5f92517f[align-items,display,gap,grid-template-columns]; 7837:b026cc52[align-items,display,flex-flow,gap,justify-content,min-width,width] |
| 203 | `.hero-color-control` | — | 2 | 7785, 7846 | 7785:f8c0da4a[align-items,color,display,font,gap,grid-template-columns,min-width,white-space]; 7846:b3e4d476[display,flex,font-size,gap,grid-template-columns,min-width] |
| 204 | `.hero-color-control input[type="range"]` | — | 2 | 7790, 7854 | 7790:ec06335c[accent-color,height,margin,max-width,min-width,width]; 7854:3799f1a7[height,max-width,min-width,width] |
| 205 | `.hero-color-control output` | — | 2 | 7791, 7860 | 7791:10540f7f[color,font-size,font-variant-numeric,text-align]; 7860:3b0d5184[font-size] |
| 206 | `.hero-color-actions` | — | 2 | 7792, 7863 | 7792:bc3c85de[align-items,display,gap,justify-content,margin-top,min-height]; 7863:2612ef57[align-items,display,flex-flow,gap,justify-content,margin,min-height,width] |
| 207 | `.hero-original-toggle` | — | 2 | 7793, 7877 | 7793:ffadd206[align-items,color,display,font,gap,margin-right,white-space]; 7877:903609c0[flex,font-size,margin] |
| 208 | `.hero-color-actions button` | — | 2 | 7795, 7882 | 7795:b88c4c9d[background,border,border-radius,color,cursor,font,padding]; 7882:534ba288[flex,font-size,padding,white-space] |
| 209 | `.hero-color-control` | `@media (max-width: 900px)` | 2 | 7798, 7896 | 7798:a0688c6e[grid-template-columns]; 7896:311dd142[flex] |
| 210 | `.hero-background-move-panel` | — | 3 | 7912, 8459, 9440 | 7912:9bb27a50[align-items,display,height,max-height,min-height,overflow,padding]; 8459:701a49c0[height,max-height,min-height,overflow,padding]; 9440:94f671dd[height,max-height,min-height,overflow,padding] |
| 211 | `.hero-background-move-controls` | — | 3 | 7921, 8466, 9447 | 7921:b22d0211[align-items,display,gap,grid-template-columns,height,width]; 8466:7f1e84c6[gap,grid-template-columns,height]; 9447:ecebf916[align-items,display,gap,grid-template-columns,height,justify-content,max-width,width] |
| 212 | `.hero-background-move-control` | — | 3 | 7929, 8471, 9457 | 7929:1aec5131[align-items,color,display,font,gap,grid-template-columns,min-width,white-space]; 8471:247b5e48[gap,grid-template-columns]; 9457:c57628b5[display,gap,grid-template-columns,grid-template-rows,min-width,white-space,width] |
| 213 | `.hero-background-move-control input[type="range"]` | — | 2 | 7939, 9470 | 7939:2271cb3c[accent-color,height,margin,min-width,width]; 9470:cfba3d83[grid-column,grid-row,max-width,min-width,width] |
| 214 | `.hero-background-move-control output` | — | 3 | 7946, 8475, 9477 | 7946:cab48398[color,font-size,font-variant-numeric,text-align]; 8475:2a8bcd19[font-size]; 9477:a50dc941[grid-column,grid-row,text-align] |
| 215 | `.hero-background-move-controls` | `@media (max-width: 700px)` | 2 | 7953, 9483 | 7953:a65e1c81[gap]; 9483:f99594bd[gap,grid-template-columns,width] |
| 216 | `.hero-background-move-control` | `@media (max-width: 700px)` | 2 | 7954, 9488 | 7954:a984cdfb[font-size,gap,grid-template-columns]; 9488:c1aaf334[min-width,width] |
| 217 | `.hero-background-move-control output` | `@media (max-width: 700px)` | 2 | 7955, 9489 | 7955:12a59c06[display]; 9489:834d47e8[display] |
| 218 | `html.home-page .main-content .menu-section > .section-menu` | — | 2 | 7962, 8082 | 7962:978f70dc[background,border-radius,gap,padding]; 8082:7d3f1364[background,background-color] |
| 219 | `html.home-page .main-content .menu-section .section-menu > .menu-item` | — | 2 | 7969, 8028 | 7969:8f392e37[font-family,font-size,font-weight,letter-spacing,line-height,text-transform,transition]; 8028:f3d5cad8[font-size] |
| 220 | `html.home-page .hero-nav-divider` | `@media (min-width: 901px)` | 4 | 7990, 8099, 8134, 8423 | 7990:cb622a78[left]; 8099:411bc815[left]; 8134:94dc40fa[left]; 8423:4fb1735b[left] |
| 221 | `html.home-page .hero-background` | — | 7 | 8143, 8211, 8223, 8384, 8449, 8786, 9493 | 8143:4505a02b[-webkit-mask-image,background-blend-mode,background-color,background-image,background-position,background-repeat,background-size,display,filter,inset,mask-image,pointer-events,position,z-index]; 8211:937970e1[background,background-image,filter]; 8223:09d8dbed[z-index]; 8384:fca75c61[z-index]; 8449:7ca13ec9[background-position,background-repeat,background-size,will-change]; 8786:835f9549[filter]; 9493:ffedd0ec[clip-path,transform,transform-origin] |
| 222 | `html.home-page .hero-multi-light-layer` | — | 2 | 8224, 8378 | 8224:e1840c28[overflow,z-index]; 8378:09d8dbed[z-index] |
| 223 | `html.home-page .hero-paper-layer` | — | 3 | 8225, 8379, 9662 | 8225:35341219[-webkit-mask-image,background-image,background-repeat,background-size,mask-image,mix-blend-mode,opacity,z-index]; 8379:e02c5996[background-image,z-index]; 9662:21b5c615[background-image] |
| 224 | `html.home-page .hero-edge-feather-layer` | — | 2 | 8235, 8383 | 8235:2f7d776a[z-index]; 8383:c7457597[z-index] |
| 225 | `html.home-page .hero-gentle-shade-bottom` | — | 2 | 8259, 8316 | 8259:3dd4f33a[background,border-radius,bottom,filter,height,position,right,width]; 8316:1b187501[right] |
| 226 | `html.home-page .hero-multi-light-layer` | `@media (min-width: 901px)` | 3 | 8291, 8302, 8358 | 8291:d7b5fa83[left,right,width]; 8302:b8c4ed05[left,overflow,right,width]; 8358:d1aee001[overflow] |
| 227 | `html.home-page .hero-background` | `@media (min-width: 901px)` | 4 | 8363, 8389, 8428, 9811 | 8363:9a683c47[bottom,left,right,top,width,z-index]; 8389:4463160f[background-image,background-repeat,background-size,bottom,left,right,top,width,z-index]; 8428:703674e9[bottom,left,right,top,width,z-index]; 9811:3ed2e7ab[left] |
| 228 | `html.home-page .hero-background` | `@media (min-width: 601px)` | 3 | 8608, 8780, 9502 | 8608:998cdf1f[-webkit-mask-image,background-position,mask-image]; 8780:527a020d[z-index]; 9502:a90afbbf[-webkit-mask-image,mask-image] |
| 229 | `html.home-page .hero-photo-soft-blur` | `@media (min-width: 601px)` | 2 | 8634, 8781 | 8634:218bdecf[-webkit-mask-image,background-image,background-position,background-repeat,background-size,bottom,filter,left,mask-image,opacity,pointer-events,position,right,top,transform,z-index]; 8781:b4377de0[z-index] |
| 230 | `html.home-page .hero-transition-veil` | `@media (min-width: 601px)` | 2 | 8672, 8776 | 8672:eba00a11[background,inset,opacity,pointer-events,position,z-index]; 8776:34e82281[z-index] |
| 231 | `html.home-page .hero-transition-vertical-feather` | `@media (min-width: 601px)` | 2 | 8688, 8782 | 8688:e03e9eaf[background,inset,opacity,pointer-events,position,z-index]; 8782:bfab9437[z-index] |
| 232 | `html.home-page .hero-edge-feather-layer` | `@media (min-width: 601px)` | 2 | 8779, 9725 | 8779:11291d66[z-index]; 9725:2ddc8ded[-webkit-mask-image,mask-image,z-index] |
| 233 | `html.home-page body > .site-header .site-name` | — | 2 | 8957, 11194 | 8957:84af5f2c[flex,margin-right,min-width]; 11194:3a1e55e7[align-items,display,flex-direction] |
| 234 | `html.home-page body > .site-header .nav-button, html.home-page body > .site-header .appointment-button` | — | 3 | 8962, 10067, 10105 | 8962:e4efef20[flex,position,top,white-space]; 10067:691ab09b[transform,transform-origin,transition]; 10105:bec67907[background-color,box-shadow,transition] |
| 235 | `html.home-page .main-content > .col-divider` | `@media (max-width: 900px)` | 2 | 9004, 9299 | 9004:ecaa318d[display]; 9299:ecaa318d[display] |
| 236 | `html.home-page .main-content .menu-section::after` | `@media (min-width: 901px)` | 2 | 9069, 9174 | 9069:d4014189[background,border,border-radius,bottom,box-shadow,content,filter,left,opacity,pointer-events,position,top,width,z-index]; 9174:76d2dbec[content,display] |
| 237 | `html.home-page .main-content .menu-section > .nav-transition-line` | `@media (min-width: 901px)` | 2 | 9223, 9271 | 9223:88a18315[background,filter,left,opacity,width,z-index]; 9271:1045d970[content,display] |
| 238 | `html.home-page .main-content > .col-divider` | `@media (min-width: 901px)` | 7 | 9245, 9309, 9895, 9927, 10038, 10053, 10214 | 9245:43d589e4[background,border,bottom,box-shadow,display,filter,height,left,margin,min-height,padding,pointer-events,position,top,transition,width,z-index]; 9309:e59ccdfc[left]; 9895:d452f712[background,box-shadow,overflow]; 9927:bdd8a899[width]; 10038:ed5e4455[background]; 10053:728764b2[background]; 10214:af63c783[background,width] |
| 239 | `html.home-page body > .site-header` | `@media (min-width: 901px)` | 3 | 9321, 9948, 10869 | 9321:e463f884[background]; 9948:adbe962b[box-shadow,overflow]; 10869:2fd7e338[border-bottom] |
| 240 | `html.home-page .hero-transition-atmospheric-veil` | `@media (min-width: 601px)` | 3 | 9616, 9771, 9791 | 9616:9b94a33a[background,inset,pointer-events,position,z-index]; 9771:0e90152e[background,opacity]; 9791:254abf75[background-color] |
| 241 | `html.home-page .hero-wall-texture-overlay` | `@media (min-width: 601px)` | 2 | 9732, 9785 | 9732:b92a962b[z-index]; 9785:b92a962b[z-index] |
| 242 | `html.home-page body > .site-header::before` | `@media (min-width: 901px)` | 2 | 9953, 10872 | 9953:48f37fc0[background,bottom,content,filter,height,left,pointer-events,position,right,z-index]; 10872:3e369e86[background,bottom,filter,height] |
| 243 | `html.home-page body > .site-header::after` | `@media (min-width: 901px)` | 2 | 9973, 10885 | 9973:faf34560[background,bottom,content,filter,height,left,pointer-events,position,right,z-index]; 10885:62de3edb[background,bottom,filter,height] |
| 244 | `html.home-page body > .site-header .nav-button:active, html.home-page body > .site-header .appointment-button:active` | — | 2 | 10082, 10133 | 10082:f737752f[transform]; 10133:695fe7a2[box-shadow] |
| 245 | `html.home-page body > .site-header .nav-button:hover, html.home-page body > .site-header .nav-button:focus-visible` | — | 3 | 10116, 10155, 10202 | 10116:1a680e5d[background,box-shadow]; 10155:38b43746[background,box-shadow,color]; 10202:6221e740[background,border-radius,box-shadow] |
| 246 | `html.home-page body > .site-header .appointment-button:hover, html.home-page body > .site-header .appointment-button:focus-visible` | — | 2 | 10124, 10184 | 10124:85cde00a[background,box-shadow,filter]; 10184:d4397654[background,background-color,border-color,box-shadow,color,filter] |
| 247 | `#sideDrawer #drawerViewport > .drawer-header, #sideDrawer #drawerViewport > .drawer-header.is-scrolled` | — | 2 | 10254, 10313 | 10254:353d53ac[padding]; 10313:85604164[-webkit-backdrop-filter,backdrop-filter,background,background-color,background-image,border-bottom,box-shadow] |
| 248 | `#sideDrawer #drawerViewport > .drawer-header .drawer-tabs, #sideDrawer #drawerViewport > .drawer-header.is-scrolled .drawer-tabs` | — | 2 | 10259, 10611 | 10259:d2937236[border,margin,padding]; 10611:83ff7ef2[border-bottom,box-shadow,padding-bottom] |
| 249 | `#sideDrawer #drawerViewport > .drawer-header .drawer-tabs button, #sideDrawer #drawerViewport > .drawer-header.is-scrolled .drawer-tabs button` | — | 2 | 10325, 10630 | 10325:df337a05[font-size]; 10630:50127d7d[background,border,border-radius,box-shadow,color,filter,opacity,padding,position,top,transform,transition,will-change] |
| 250 | `#sideDrawer #drawerViewport > .drawer-header .drawer-tabs button, #sideDrawer #drawerViewport > .drawer-header.is-scrolled .drawer-tabs button` | `@media (max-width: 760px)` | 2 | 10380, 10681 | 10380:df337a05[font-size]; 10681:1cf13235[padding] |
| 251 | `html.home-page .main-content .menu-section .section-menu > .menu-item:hover::after, html.home-page .main-content .menu-section .section-menu > .menu-item:focus-visible::after, html.home-page .main-content .menu-section .section-menu > .menu-item-4:hover::after, html.home-page .main-content .menu-section .section-menu > .menu-item-4:focus-visible::after` | — | 2 | 10531, 10601 | 10531:9a41232e[background-color,border-bottom-color,border-left,border-right,border-top-color,box-shadow,transform]; 10601:d70088c9[background-color,border-right] |
| 252 | `#sideDrawer #drawerClose.drawer-close` | `@media (max-width: 760px)` | 2 | 10685, 10820 | 10685:457a992d[right]; 10820:cdc8b354[right] |
| 253 | `#sideDrawer #drawerViewport .fw-accordion-wrap .fw-accordion-body` | — | 2 | 11153, 11184 | 11153:e8f828b7[background,background-color,background-repeat,border-radius]; 11184:7092482c[background,background-color,border-radius,box-sizing,max-width,width] |


### Ручная проверка приоритетных примеров (этап 2)

**Боковая панель `#sideDrawer`**

- Повтор `#sideDrawer .requests-monolith-trigger:hover` — это не буквальный дубль: строки 4038, 4132, 4241 и 4328 задают соответственно `.035`, `.065`, `.035` и `.025` для фона. Это последовательность уточнений внешнего вида. Решение: **не объединять по одному селектору**; сначала рассмотреть весь блок «Запросы» как единый компонент и определить, какие исторические переопределения реально влияют на итог.
- `#sideDrawer .fw-format-btn` встречается в базовом стиле, двух mobile media-блоках с разным форматированием контекста, а также в нескольких поздних блоках, где меняются отдельные свойства. Решение: **разнести по базовому стилю / breakpoint / состоянию**, не удалять совпадающие части без проверки на 768px и меньших ширинах.
- В `script.js` панель «Запросы» и панель форматов создаются/инициализируются отдельными функциями (`initRequestsMonolith`, `initFormatWorkPanel`). Сходство CSS-селекторов не означает, что эти два контроллера можно объединить.

**Hero и слои главной страницы**

- `html.home-page .hero-visual` имеет множество блоков с разными целями: позиционирование, размеры на desktop/mobile, clipping, изоляция, трансформации и поздние финальные значения. В desktop-контексте встречаются и `overflow:visible`, и `overflow:hidden`; позднее правило в строках 9858–9862 явно возвращает обрезку изображения. Решение: **сохранить до визуальной проверки**; анализировать свойства по отдельности, а не сливать все блоки селектора.
- `html.home-page .hero-editorial` также меняет `overflow` в зависимости от контекста и стадии композиции. Повторные `overflow:visible` не рассматриваются как безопасное удаление без проверки clipping у вложенных слоёв.
- `hero-edge-feather-layer` и `hero-background` получают несколько разных `z-index` и масок. Эти значения формируют порядок наложения света, текстуры, переходной вуали и фотографии. Решение: **не трогать до проверки итогового stacking order**.
- Для `hero-nav-divider.divider-glow::after` значение `display:none` повторяется отдельно для desktop и mobile. Селектор похож, но контексты различаются; оценивать нужно оба breakpoint.
- `hero-wall-texture-overlay` получает одинаковый `z-index:10` в двух соседних поздних блоках одного media-контекста (строки 9732 и 9785). Это **кандидат на локальное удаление одного повторного объявления**, но только после проверки окружающих блоков и результата сравнения скриншотов.
- Два mobile-правила `html.home-page .main-content > .col-divider` (9004 и 9299) одинаковы по селектору, контексту и декларации `display:none`. Это ещё один **сильный кандидат на локальную чистку**, но требуется убедиться, что между ними нет зависимости от порядка/переопределения и что визуальный diff проходит.

**JavaScript: одинаковые имена не равны одинаковой логике**

- Пять локальных функций `apply` (559, 586, 1211, 1275, 1374) обслуживают разные контроллеры: капсулу записи, общую анимацию cost-модальных окон, цветокоррекцию фоновой фотографии, атмосферу стены и позицию фотографии. Их не объединять.
- `getFocusableElements` и `trapModalTab` в `script.js` и `articles.html` похожи по назначению, но в общем скрипте передают modal аргументом, а inline-код статей замыкается на конкретный modal. Это потенциальное общее решение только при подтверждённой общей загрузке и тестировании открытия/закрытия обоих типов окон, восстановления фокуса и клавиатурной навигации. Пока оставить раздельно.
- `siteClampNumber` уже является реально общим числовым helper; новые объединения по одному совпадающему имени/фрагменту не требуются.

**Предварительный статус**

| Участок | Решение на этом этапе | Основание |
|---|---|---|
| Повторные hover/типографические правила «Запросов» | Оставить до целостной ревизии компонента | Значения отличаются и отражают последовательные варианты |
| Форматы работы в drawer | Классифицировать по breakpoint и состоянию | Базовые и поздние правила задают разные свойства |
| Hero visual/editorial и слои | Оставить до браузерной проверки | Важны clipping, порядок слоёв и разные размеры экрана |
| Повторный `z-index` текстуры стены | Кандидат на локальную чистку | Одинаковое объявление в одном контексте |
| Повторный mobile `display:none` для divider | Кандидат на локальную чистку | Одинаковое объявление в одном контексте |
| JS `apply` | Оставить раздельно | Разные данные, CSS-переменные и жизненные циклы |
| Modal focus helpers | Пока оставить раздельно | Разные области видимости и способ получения modal |

Ни один из этих кандидатов пока не удалён. До следующего этапа код остаётся неизменным.

### Ограничения этапа

Этот реестр — инвентаризация, не полный CSS AST-аудит: CSS nesting и нестандартные конструкции нужно отдельно проверить на затронутых фрагментах. Поиск упоминаний классов и ID в HTML/JS предварительный и не доказывает, что элемент создаётся только статически: CMS, шаблоны и динамический JS могут формировать разметку. Следующий шаг — точечно пройти все группы `#sideDrawer`, hero и форматы работы, проверить динамическую разметку и сопоставить с визуальными сценариями. До этого CSS/JS не изменять.


### Этап 3: проверка точных повторов на уровне деклараций (актуализация)

Повторно сверены текущие строки `style.css` непосредственно с исходным файлом. Ниже указаны фактические номера строк на ревизии этой ветки; они могут измениться при последующих правках.

| Кандидат | Точные места | Что повторяется | Предварительная оценка |
|---|---:|---|---|
| Текстура hero | 9732–9734 и 9785 | Один и тот же селектор `html.home-page .hero-wall-texture-overlay`, один контекст `@media (min-width: 601px)`, одна декларация `z-index: 10 !important` | Сильный кандидат на изоляцию одного из двух объявлений. Остальной блок на строках 9665–9677 содержит уникальные свойства и не является кандидатом целиком. |
| Разделитель главной страницы на узком экране | 9004–9006 и 9299–9301 | Один и тот же селектор, одинаковый контекст `@media (max-width: 900px)`, одинаковая декларация `display: none !important` | Сильный кандидат на изоляцию одного из двух повторов. Не удалять другие desktop-правила `.col-divider`: они задают положение, ширину и оформление. |

**Уточнение по принципу последнего правила.** В обоих случаях повторена ровно одна декларация, а не весь блок. Удаление раннего повторного `z-index` или `display` не должно менять итог каскада при текущей структуре, но перед удалением всё равно требуется проверить собранный CSS и визуальное поведение. Для `.col-divider` важно отдельно проверить границу 900/901 px: мобильное правило скрывает линию, а desktop-правила продолжают задавать её вид и геометрию.

**Что не включено в эту первую группу.** Многочисленные блоки `html.home-page .hero-visual` и `html.home-page .hero-editorial` не являются безопасными кандидатами только потому, что повторяют селектор: они изменяют разные свойства, размеры, clipping, transform и stacking context. Их оставляем до отдельного анализа по свойствам и браузерной проверки. Аналогично не трогаем остальные декларации `.col-divider`.

**Проверка ссылок на элементы.** В текущих статических файлах `index.html`, `articles.html` и `script.js` совпадения по названиям `hero-wall-texture-overlay` и `col-divider` не дают оснований считать эти правила динамически управляемыми контроллерами. Это не исключает генерацию/изменение разметки шаблонами и CMS; поэтому проверка в браузере остаётся обязательной.

**Предлагаемый порядок изоляции после подготовки preview:**

1. Первая отдельная проба — убрать только повторное объявление `z-index: 10 !important` в районе строки 9785; проверить главную страницу на ширинах 1440, 1024, 900, 768 и 390 px, включая верхний фон hero и переход к фотографии.
2. Вернуть исходное состояние/зафиксировать результат, затем отдельной пробой убрать только повторное `display: none !important` в районе строки 9299; проверить главную страницу на ширинах 900, 768 и 390 px, убедиться, что мобильная компоновка не показывает вертикальную линию и desktop при 901 px её сохраняет.
3. Не объединять обе пробы в один коммит: если возникнет различие, причина должна быть однозначной.

**Ограничение текущего preview-процесса.** Существующие GitHub Actions собирают обе версии сайта локально внутри workflow и сохраняют изображения сравнения как артефакты; они не публикуют интерактивный публичный preview для ручного просмотра. Поэтому до просьбы пользователя проверить результат нужно отдельно подготовить безопасный доступный preview или понятный способ просмотра снимков. Настройки Pages/хостинга и live deployment не менять без согласования.

Ни один из этих двух повторов на данном этапе не удалён и не изолирован. Это точечные кандидаты для следующего экспериментального этапа, а не уже одобренные изменения.


### Этап 3 (продолжение): дополнительные повторы и перекрытые декларации

При просмотре полного реестра найдены ещё четыре группы. Они также сверены с исходными строками, а не только по отпечатку блока.

| Кандидат | Места в `style.css` | Сопоставление каскада | Предварительная оценка |
|---|---:|---|---|
| Десктопные маски слов в меню | 7000–7005 и 9156–9161 | Одинаковый селектор, одинаковый `@media (min-width: 901px)`, полностью одинаковые четыре важные декларации: `display`, `overflow`, `vertical-align`, `line-height` | Ранний блок 7000–7005 — кандидат на изоляцию; поздний оставить. Проверить анимацию двухстрочного пункта меню. |
| Десктопные анимируемые части слов | 7012–7015 и 9163–9166 | Одинаковая пара селекторов, тот же desktop-контекст, одна и та же декларация `display: inline-block !important` | Раннее объявление 7012–7015 — кандидат на изоляцию; позднее оставить. Проверить появление/переключение слов в меню. |
| Контейнер hero-текста | 7370–7372 и 9855–9857 | Одинаковый селектор и desktop-контекст, оба задают `overflow: visible !important`; более раннее правило на 7114–7117 сначала задаёт `hidden`, а последующие два правила возвращают `visible` | Блок 7370–7372 выглядит избыточным, поскольку более позднее 9855–9857 повторяет его итоговое значение. Кандидат на изоляцию; проверить выход hero-фона под шапку и границы текстового контейнера. |
| Контейнер hero-фотографии | 7353–7355, 7374–7376, 7905–7907, 8301 | Все четыре desktop-правила задают `overflow: visible !important`; более поздний блок 9858–9862 для того же селектора и media-контекста задаёт `overflow: hidden !important` | Четыре ранних объявления `overflow: visible` выглядят полностью перекрытыми финальным `overflow: hidden`. Сильный кандидат на изоляцию как одна группа из четырёх объявлений. Проверить верхнее/нижнее обрезание фото и переходы фоновых слоёв. |

**Почему это более сильные кандидаты.** Для этих групп совпадают селектор, media-контекст и важность деклараций; сравнивается именно одно и то же свойство. Для hero-фотографии дополнительно найдено более позднее противоположное значение `overflow: hidden !important` при тех же условиях каскада. Это прямо соответствует гипотезе о старых значениях, которые были заменены последующим решением. Но перед удалением всё равно проверяются фактические computed styles и браузерные состояния.

**Предлагаемые тестовые группы теперь такие:**

- Группа A — два повтора для слоёв/разделителя: один повторный `z-index` текстуры стены и один повторный mobile `display:none` для `.col-divider`. Их лучше тестировать по отдельности, а не одновременно.
- Группа B — два повторных desktop-блока для анимации слов в меню (`.word-mask` и `.word-from-top/.word-from-bottom`). Тестировать отдельно от hero.
- Группа C — раннее `overflow: visible` для `.hero-editorial` (один блок) и четыре ранних `overflow: visible` для `.hero-visual`. Не отключать всю группу C целиком одним экспериментом: сначала проверить hero-editorial, затем hero-visual, так как они управляют разными областями обрезания.

Важная оговорка: для hero-фотографии визуальная проверка особенно нужна. Позднее `overflow: hidden` действительно побеждает по каскаду, но оно может быть частью намеренной финальной геометрии, а удаление старых правил — это подтверждение чистоты каскада, а не повод менять позднее рабочее правило. Для меню нужно отдельно проверить обычную анимацию, потому что существующий автоматический visual comparison принудительно отключает анимации и использует reduced-motion.

На этом этапе все перечисленные участки остаются только кандидатами. Изоляция и удаление кода не выполнялись.


### Этап 4: повторная сверка JavaScript по всем основным файлам

Проверены `script.js`, inline-код `articles.html`, а также отдельные модули `drawer-motion.js`, `page-transition.js`, `initial-load.js` и `site-header.js`.

Повторяющиеся имена объявленных функций, требующие ручного сравнения:

| Функция | Места | Результат |
|---|---|---|
| `getFocusableElements` | `script.js:399`, `articles.html:1190` | Похожее назначение, но реализации не идентичны; различается способ получения/использования модального окна и детали фильтрации элементов. Пока оставить раздельно. |
| `trapModalTab` | `script.js:418`, `articles.html:1203` | Не идентичны; общая версия работает с переданным modal, inline-версия привязана к модальному окну страницы статей. Пока оставить раздельно. |
| `apply` | `script.js:559`, `script.js:586` | Локальные функции разных контроллеров; разные наборы элементов, состояния и действия. Не объединять. |

В четырёх отдельных JS-модулях совпадающих повторных имён объявленных функций, которые можно было бы безопасно объединить по одному имени, не обнаружено. Это не доказывает отсутствие повторяющихся фрагментов внутри callback/стрелочных функций; такие участки оцениваются по назначению, данным и жизненному циклу, а не только по текстовому сходству.

**Решение по JavaScript на этом этапе:** подтверждённых кандидатов на удаление/изоляцию нет. Три повторяющихся имени выше — не дубли логики, а независимые реализации или локальные функции разных компонентов. JS пока не меняем; приоритет следующего экспериментального этапа — найденные CSS-кандидаты.


### Этап 5: сверка CSS-кандидатов с фактической разметкой главной

Повторно проверен `index.html`. Найдены прямые статические элементы, соответствующие кандидатам:

- `.hero-wall-texture-overlay` — `index.html:256`.
- `.col-divider` — `index.html:275`.
- Шесть элементов `.word-mask` — строки 293, 301, 309, 312, 320 и 327; анимируемые части `.word-from-top` / `.word-from-bottom` — строки 294, 302, 310, 313, 321 и 328.
- `.hero-editorial` и `.hero-visual` — статические части главного экрана; совпадения есть в разметке, отдельные JS-контроллеры с этими именами не найдены.

Это уточняет характер тестирования: найденные CSS-правила обслуживают реально присутствующие элементы главной страницы, а не неиспользуемые селекторы. При этом найденные повторы не являются динамически добавляемыми классами в просмотренных JS-модулях. Для меню нужно смотреть визуальную смену строк/слов и их обрезание; для разделителя — его наличие/отсутствие на ширинах по обе стороны breakpoint; для текстуры — её положение относительно других hero-слоёв.


### Примечание по стабильности автоматического визуального сравнения (PR #105)

На документальном head `68d595538fa5a44eba991cc7061d291971bea6b7` workflow сравнил текущую ветку PR #105 с `main`. Семь из восьми desktop-сценариев дали 0% отличий; один сценарий `articles-modal @ desktop-compact` показал 0.1948% отличающихся пикселей при пороге 0.1%. Два предыдущих запуска на этой же паре baseline/candidate прошли все восемь сценариев с 0% отличий. Повторный запуск не дал результата: GitHub отменил его на шаге сравнения; причина отмены в доступных логах не установлена.

Это не результат CSS-эксперимента: в данном прогоне исходники CSS/JS не менялись относительно проверяемого кода PR, а сравнение всё ещё оценивает совокупные изменения PR #105 против `main`. Нельзя заключать, что сайт сломан или что различие связано с документацией. До дальнейшего использования visual CI как gate нужно выяснить, почему иногда отличается только компактный сценарий модального окна статей. Сохраняем статус проверки как **неустойчивая/требует повторного подтверждения**, не объявляем её безусловно успешной.


### Этап 6: дополнительная классификация повторяющихся групп по отпечаткам

Повторно обработан полный реестр из 253 групп на актуальном CSS ветки. Для каждой строки реестра сопоставлены отпечатки тел правил в пределах одного и того же селектора и at-rule-контекста.

Результат:
- В 6 группах найдены повторные вхождения с одинаковым отпечатком тела правила: `.word-mask`, `.word-from-bottom/.word-from-top`, `.hero-editorial`, `.hero-visual`, мобильный `.col-divider` и `.hero-wall-texture-overlay`. Эти шесть групп уже описаны выше как точечные кандидаты; нового седьмого кандидата проверка не выявила.
- В остальных 247 группах полного совпадения тела правила по отпечатку нет. Это не означает, что в них совсем нет повторных деклараций отдельных свойств; означает лишь, что блоки в целом различаются и не должны объединяться целиком.
- Дополнительно вручную проверен повторный селектор `.reveal-cost` (около строк 1419 и 2098). В обоих блоках совпадают начальные `opacity` и `transform`, но различается easing-функция перехода: ранний вариант использует `cubic-bezier(.2,.7,.2,1)`, поздний — `cubic-bezier(0.16, 1, 0.3, 1)`. Поздний блок также сопровождается правилом раскрытия для `#contactsModal`, тогда как ранний охватывает только `#costModal`. Это разные варианты поведения, не кандидат на удаление/объединение без отдельного доказательства.
- Отпечаток — фильтр для поиска точных совпадений, а не семантический анализ CSS. Он не обнаруживает все случаи, когда отдельные свойства совпадают внутри разных блоков, и не заменяет проверку computed styles, HTML/JS и браузерных состояний.

Решение этапа: новых безопасных кандидатов на удаление не добавлено. Шесть ранее найденных точных групп остаются единственными подтверждёнными кандидатами на уровне полностью одинаковых тел правил; их изоляция всё ещё отложена до появления безопасного preview. Все остальные группы продолжают классифицироваться по отдельным декларациям и назначению компонентов. CSS/JS не изменялись.


### Этап 7: выборочная проверка повторов интерактивных компонентов

Для проверки того, как выглядят «похожие, но не одинаковые» группы, дополнительно просмотрены исходные правила кнопки закрытия шторки и фона модального слоя.

- `.drawer-close:hover` (около строк 1068 и 3081): оба блока поворачивают кнопку на 90 градусов, но цвет фона различается. Ранний вариант — нейтральный чёрный с прозрачностью 0.05, поздний — фирменный бирюзовый с прозрачностью 0.08. Позднее правило выглядит как визуальная настройка нового оформления шторки; не объединять и не удалять как дубль.
- `#drawerBackdrop.is-open` (в частности, около строк 4890 и 6412): ранний блок отключает backdrop blur через `none !important`, поздний задаёт blur 9px и описывает переходы. Это не повтор одного и того же поведения, а разные этапы/варианты оформления слоя. Удаление раннего правила без полного анализа важности и соседних правил может изменить итоговый эффект; оставить до отдельной карты каскада и проверки анимации открытия/закрытия.
- Эти примеры подтверждают, что в зоне шторки совпадение селектора часто отражает последовательную смену визуальной реализации, а не случайное копирование. Особенно важно проверять состояния закрыто/открыто, hover, reduced-motion и момент перехода, а не только статичный снимок.

Решение этапа: оба участка классифицированы как «оставить / требуется анализ полного каскада», новых кандидатов на удаление не добавлено. Код CSS/JS не менялся.


### Этап 8: сверка каскада модальных окон со статической разметкой и JS-контроллером

Проверены участки `style.css` примерно 1123–1185, 1614–1787, 2235–2508 и 2585–2660, разметка `index.html` около 610–776 и контроллер `script.js` около 388–530.

Подтверждена связка компонентов:
- В HTML существует один общий `#costBackdrop` и три отдельные карточки `#costModal`, `#contactsModal`, `#appointmentModal`.
- Общий JS-контроллер управляет активной карточкой через `activeCapsule`, переключает `.is-open` на backdrop и активной карточке, выставляет `aria-hidden`, блокирует прокрутку body и возвращает фокус при закрытии.
- Переход из окна стоимости в окно записи открывает другую карточку через тот же контроллер; следовательно, CSS-состояния должны корректно работать не только при первом открытии, но и при переключении между окнами.

Особо важные каскадные уточнения:
- Для `#costBackdrop` ранние поколения используют opacity/visibility/pointer-events и переход blur; промежуточные блоки задают `display:none` / `display:block` и flex-выравнивание; поздний блок снова строит показ через opacity/visibility/pointer-events, но оставляет `display:block !important`. Это разные стратегии управления видимостью, а не дублирующие блоки.
- В финальном слое `#costBackdrop` имеет высокий z-index, а карточки позднее получают ещё более высокий z-index. Отдельное правило понижает шапку и панель разработчика на время `body.cost-modal-open`. Порядок слоёв функционально важен.
- `#costModal` имеет несколько поколений геометрии и прокрутки. Позднее правило около 2643 задаёт фиксированную высоту, `overflow:hidden` и скрывает нативный scrollbar; прокрутка передана внутреннему `.cost-scroll-viewport`. Поэтому удаление более ранних правил `overflow-y:auto`, высоты или scrollbar-полировки без проверки внутреннего viewport может сломать прокрутку.
- `#appointmentModal` имеет отдельный набор правил геометрии/состояния и собственный `.appointment-card-content` scroller. Не следует механически объединять его с `#costModal`, даже если часть визуальных параметров похожа.

Классификация:
- `#costBackdrop`, `#costModal`, `#contactsModal`, `#appointmentModal`: **оставить текущую последовательность до отдельной карты computed styles и браузерной проверки**; это высокорисковая зона, не кандидат на автоматическое схлопывание.
- Общие JS-функции фокуса и переключения карточек: **оставить**; в проверенном контроллере они связаны с одним жизненным циклом и выполняют отдельные действия.
- Для будущего ручного теста обязательны: открытие каждого окна с разных кнопок; переключение стоимость → запись с сохранением выбранного формата; закрытие крестиком, кнопкой/событием закрытия и backdrop; возврат фокуса; Tab/Shift+Tab; прокрутка длинного содержимого на desktop и mobile; проверка слоёв поверх шапки и панели разработчика; reduced-motion; отсутствие автопоказа при загрузке.

Это уточняет, почему одинаковые ID/селекторы в разных местах файла не означают безопасное удаление: CSS реализует несколько поколений поведения одного общего JS-контроллера. Изоляция не выполнялась. CSS/JS и HTML не менялись; изменён только аудит-документ.


### Этап 9: адаптивные правила панели разработчика и общая логика прокрутки

Проверены CSS-участки примерно 2912–3034, 6442–6510, 6557–6590, 2635–2748; соответствующие элементы HTML и JS.

**Панель разработчика**
- Один и тот же `#developer-panel` проходит несколько заметно разных схем позиционирования на desktop: ранние правила задают высокий z-index; далее появляется sticky-позиционирование; затем отдельный desktop-блок переводит панель в fixed и закрепляет её по верхнему краю; следующий desktop layout меняет модель размещения всей страницы и шапки.
- Это не набор взаимозаменяемых дублей: вместе с правилами для `body`, `.site-header` и `.main-content` они задают вертикальную геометрию всей главной страницы. Удаление раннего/позднего блока может изменить высоту доступной hero-сцены, положение шапки и прокрутку страницы.
- Стили `#developer-panel #cost-control-panel` и `#developer-panel #appointment-control-panel` — не обычная адаптивная стилизация сайта, а компактная сетка внутренних регуляторов. Здесь много `!important`, фиксированных ширин 112px/58px и горизонтальной прокрутки. Изменять только после проверки всех панелей и ширины окна.

**Общие полосы прокрутки модальных окон**
- В `script.js` одна функция `initCustomScrollbar(scrollerId, trackId, thumbId)` вызывается отдельно для `costScrollViewport` и `appointmentModalScroller`. Общая функция уже устраняет дублирование поведения, но каждый экземпляр имеет собственные DOM-элементы, размеры и события.
- CSS для `.cost-scroll-viewport` и `.appointment-card-content` намеренно различается: у первого есть отдельная полоса `.cost-scroll-track`, у второго — `.appointment-scroll-track`; мобильные отступы полос тоже заданы отдельно.
- Следовательно, не копировать функцию JS повторно и не сливать CSS двух scroller-ов только потому, что визуально они похожи. При ручном тесте проверить длинный текст, drag мышью/указателем, клик по дорожке, resize и touch на мобильном.

Классификация:
- Desktop layout `#developer-panel` / `.site-header` / `.main-content`: **высокий риск, оставить до отдельной карты computed styles и desktop-проверки**.
- Внутренние grid-правила cost/appointment controls: **оставить, тестировать только при изменении панели разработчика**.
- `initCustomScrollbar`: **сохранить общую функцию; отдельные вызовы и CSS-области не схлопывать**.

CSS/JS/HTML не изменялись. Обновлён только аудит-документ.


### Этап 10: точечная проверка положения кнопки закрытия шторки

Проверен полный набор CSS-вхождений `#sideDrawer #drawerClose.drawer-close` и фактическая разметка `index.html`.

- В HTML существует одна кнопка `#drawerClose.drawer-close` внутри `#sideDrawer`.
- Ранее её горизонтальное положение менялось последовательно: `right: 61px` → `55px` → `45px`. Это реальные корректировки положения, а не дубли; сохранять итоговое общее правило `right: 45px !important`.
- В конце файла после общего правила около строки 10816 то же самое значение `right: 45px !important` повторено в `@media (max-width: 760px)` около строк 10819–10822. Внутри этого media-блока нет дополнительного свойства или отличающегося значения. Поскольку общее правило уже действует и на ширине до 760px, мобильное повторение не меняет каскад.
- Последующее правило около строки 10863 меняет только `top`, поэтому не создаёт зависимости для мобильного `right`.

Классификация: **подтверждённый кандидат на изоляцию одного повторного объявления** — только `right: 45px !important` внутри `@media (max-width: 760px)`. Не удалять весь media-блок и не трогать общее правило. Перед удалением проверить кнопку закрытия на desktop и mobile, в закрытом/открытом состоянии шторки, а также после прокрутки её заголовка.

Это документальная классификация, не изменение CSS. Изоляция не выполнялась.


**Уточнение каскада для горизонтального положения крестика:** после проверки порядка всех совпадающих селекторов уточняю классификацию выше. Вхождения `right: 61px` около 3720 и `right: 55px` около 10677 и 10686 также перекрыты более поздним общим `right: 45px !important` около 10817 (специфичность совпадает, важность одинакова, правило расположено позже). Поэтому потенциальная изоляция касается только четырёх устаревших деклараций `right` в этих местах, включая мобильный повтор `right:45px` около 10821; сохранить блоки целиком и сохранить финальное общее `right:45px` около 10817. Декларации `top` в тех же правилах независимы и не входят в кандидат. Это более точная область эксперимента, но до появления безопасного интерактивного preview код не менять.


## Этап 2. Первые обратимые CSS-изменения (2026-12-17)

Этот раздел дополняет и актуализирует предварительные решения выше: после ручной сверки каскада разрешены точечные удаления доказанно повторных/перекрытых деклараций. Старые выводы «код не менялся» и «удалить сейчас: ничего» относятся к инвентаризации 2026-12-16 и не описывают текущее состояние.

### Выполнено в рабочей ветке

| Коммит | Изменение | Основание |
|---|---|---|
| [afafcd3](https://github.com/zerbe25-gif/psychologist-website/commit/afafcd30ad1234c2d43dc6166349984f45b8c833) | Удалён один из двух одинаковых блоков `.col-divider { display: none !important; }` в `@media (max-width: 900px)`. | Полностью совпадают селектор, media-контекст и декларация; оставлен второй блок с тем же эффектом. |
| [c07c5d1](https://github.com/zerbe25-gif/psychologist-website/commit/c07c5d16bbcb8f9ee772db061d4c5770d22d30d9) | Удалено позднее повторение `z-index: 10 !important` для `.hero-wall-texture-overlay`. | Ранее в том же `@media (min-width: 601px)` уже установлено то же значение; между блоками нет другого правила этого селектора, которое позднее повторение восстанавливало бы. |
| [e6b9124](https://github.com/zerbe25-gif/psychologist-website/commit/e6b9124305cd064de270cd7d9a1e29e82b2b90c8) | Удалены два устаревших значения `right: 55px !important` у кнопки закрытия drawer. | Позднее общее правило устанавливает `right: 45px !important`, а позднее mobile-правило также задаёт 45px. Эффективное конечное значение не меняется. |
| [dc31255](https://github.com/zerbe25-gif/psychologist-website/commit/dc31255e1c57ac437e9b8fc1ea0b69eb88fd0ac3) | Удалён комментарий, описывавший уже удалённую настройку 55px. | Синхронизация комментария с действующим CSS. |

Изменения сделаны только в `style.css` рабочей ветки `refactor/remove-accumulated-duplicates`. Визуальная проверка этих изменений не заявляется: доступные CI-сценарии не подтверждены как запущенные для этих push-коммитов. `main`, PR #105, настройки Pages/публикации и deploy не менялись.

### Классификация мобильных CSS-блоков по текущему чтению

| Зона | Предварительная категория | Решение |
|---|---|---|
| `@media (max-width: 900px)` для `.hero-editorial`, `.hero-visual`, `.hero-editorial-copy` | Legacy mobile presentation (hero) | Сохранить как отдельную старую мобильную реализацию; не переносить в будущую мобильную версию и не удалять без проверки связанного HTML/JS. |
| `@media (max-width: 900px)` для `.menu-section`, `.section-menu`, `.word-mask` | Legacy mobile presentation (homepage navigation) | Изолировать как legacy mobile; не смешивать с desktop-правилами и будущей реализацией. |
| `@media (max-width: 760px)` для `#sideDrawer` tabs, close control и типографики | Shared component, mobile-sensitive | Оставить в компоненте drawer до проверки его мобильного жизненного цикла и геометрии. |
| `@media (max-width: 919px)` и `(max-width: 600px)` для `.method-dimensions-field` | Shared component, mobile-sensitive | Оставить: это адаптация компонента, а не доказанный остаток старой homepage mobile-версии. |
| `@media (max-width: 900px)` для `.col-divider` | Shared layout responsive rule | Оставить один экземпляр: скрытие разделителя является общим адаптивным поведением, а не самостоятельной мобильной архитектурой. |
| Правила `min-width: 601px` и `min-width: 901px` для hero/wall layers | Desktop/tablet and shared visual layers | Не считать mobile legacy; проверять вместе с соседними слоями и точками переключения. |

Классификация предварительная и относится к конкретным компонентам/блокам, а не ко всем правилам внутри одного media-запроса. Для окончательной изоляции необходимо сверить оставшиеся mobile selectors с HTML-классами, динамическими состояниями JS и диапазонами планшета. Никакой новый mobile-дизайн в этой задаче не создаётся.

### Следующий укрупнённый пакет работ

1. Составить полную карту mobile/desktop/shared/uncertain для всех крупных групп CSS, включая drawer, homepage hero/navigation, modal/capsule и страницы статей.
2. Отдельно разобрать повторные правила menu word-mask и hero overflow: они похожи, но находятся в разных блоках и/или имеют последующие переопределения; пока оставить.
3. Проверить stale overrides и повторные декларации в остальных компонентах; удалять пакетами только доказанные случаи с одинаковым эффективным значением.
4. После каждого логически цельного пакета сверять diff и доступные автоматические проверки; не называть статический анализ визуальным тестированием.
5. Сохранить все mobile legacy-правила до завершения классификации и выбрать механизм изоляции только после проверки реального охвата (scope class, отдельный stylesheet или точечные media rules).



## Этап 11. Возобновление общего аудита после отдельной работы с мобильной версией (2026-12-19)

Этот этап продолжает аудит дублирующегося CSS/JavaScript отдельно от изоляции и удаления старой мобильной презентации. Старая мобильная вёрстка не входит в объём этого пакета; её удаление документируется отдельно в [PR #108](https://github.com/zerbe25-gif/psychologist-website/pull/108).

### Повторная проверка word-mask

Проверены два похожих правила `html.home-page .main-content .menu-section .section-menu .word-mask` (до изменений около строк 7000 и 7094):

- первое находится в desktop-контексте `@media (min-width: 901px)` и задаёт `line-height: 1.3`;
- второе находится в контексте `@media (max-width: 900px)` и задаёт `line-height: 1.35`;
- общие декларации `display: inline-block` и `overflow: visible` не делают блоки дублями: различаются контекст и итоговая типографика.

Решение: **оставить оба правила**. Не объединять и не переносить в общий блок.

### Подтверждённые устаревшие hero-overflow декларации

Проверены повторные правила `html.home-page .hero-visual` в верхней части hero-каскада.

Удалены только три ранних top-level блока (до изменения около строк 7555, 7569 и 7582), которые задавали `overflow: visible !important` и/или `isolation`. Их декларации полностью перекрывались более поздним top-level правилом того же селектора и той же специфичности около строки 7610: оно повторно задаёт `overflow: visible !important` и более поздним `isolation: unset !important` отменяет предыдущее значение. Ни одна уникальная декларация не потеряна.

Также удалено более раннее desktop-правило `html.home-page .hero-editorial { overflow: visible !important; }` (до изменения около строки 7360). Оно находилось в том же `@media (min-width: 901px)` и повторно задавало значение, которое позже сохраняется финальным desktop-правилом около строки 9811. Между этими правилами не обнаружено другого desktop-правила того же селектора, меняющего `overflow`.

Остальные hero-правила не удалялись: в них есть уникальные `position`, `inset`, `z-index`, `transform`, `left/right/top/bottom`, фоновые слои или отдельные media-контексты. В частности, desktop и max-width 900px варианты `right: -1cm`/ `transform: translateX(-1cm)` остаются разными адаптивными контекстами и не считаются дублями.

### Повторная проверка соседних кандидатов

- `.hero-wall-texture-overlay`: в текущем снимке не обнаружено прежней пары повторных правил с одинаковым `z-index`; ранее задокументированное удаление повторного объявления уже отражено в истории PR #105.
- `.main-content > .col-divider`: desktop-правила находятся в отдельных desktop-уточнениях, а адаптивное скрытие в max-width 900px имеет свой контекст. Не объединять по одному совпадающему селектору.
- JavaScript-функции с именем `apply` остаются локальными функциям разных IIFE и работают с разными наборами состояния/CSS custom properties. Общие обработчики событий привязаны к разным компонентам и жизненным циклам. Новых доказанных JS-дублей в этом проходе не установлено.
- `initCustomScrollbar` остаётся одной общей функцией с разными экземплярами для независимых областей прокрутки; не дублировать её реализацию и не сливать CSS разных scroller-ов.

### Решения этапа

- Удалены только четыре доказанно перекрытые декларативные группы: три ранних hero-visual блока и одно раннее desktop hero-editorial overflow-правило.
- `.word-mask`, drawer, modal/capsule, developer-panel, scroll/focus/accessibility logic и JavaScript lifecycle-контексты оставлены.
- Это ограниченная CSS-очистка, а не полное завершение аудита всех повторяющихся деклараций.
- Изменения кода и этот документ находятся в отдельной ветке `refactor/continue-duplicate-code-audit`; PR будет отдельным от PR #105. Merge/deploy не выполняются.

### Что ещё нужно выполнить в аудите

1. Продолжить инвентаризацию CSS не только по полным совпадениям блоков, но и по отдельным декларациям, которые повторяются и могут быть перекрыты позднее.
2. Для каждой группы проверить selector specificity, `!important`, media/supports/container/layer context, порядок правил, псевдосостояния и динамические классы из HTML/JS.
3. Следующим приоритетом разобрать каскад `#sideDrawer`: кнопка закрытия, backdrop, вкладки, заголовок, scroll viewport, footer и состояния открытия/закрытия. Изменять только после проверки интерактивных сценариев и визуального сравнения.
4. Отдельно разобрать CSS capsule modals: `#costBackdrop`, `#costModal`, `#contactsModal`, `#appointmentModal`, их внутренние scroller-ы и z-index. Не объединять компоненты с разными жизненными циклами.
5. Перепроверить оставшиеся hero/photo/transition layers по computed styles и desktop screenshot scenarios; не удалять правила, отвечающие за разные этапы позиционирования/обрезки.
6. Продолжить JS-аудит по AST/телам функций, входам/выходам, побочным эффектам, области видимости и lifecycle. Повторное имя функции или тип события не является доказательством дублирования.
7. После каждого небольшого пакета запускать Site Checks, Nu Html Checker, JS syntax, CSS parser, Lighthouse Desktop и визуальное сравнение desktop до/после.
8. Вести таблицу кандидатов с решениями `remove / merge / keep / browser evidence required`; отдельно фиксировать непокрытые состояния. Не объявлять весь аудит завершённым, пока не классифицированы оставшиеся приоритетные группы.



### Этап 12. Проверка зависимостей боковой шторки (2026-12-19)

Проверены CSS, HTML и JavaScript боковой шторки `#sideDrawer`, включая кнопку `#drawerClose`, backdrop, вкладки, панели и привязанные обработчики.

#### Подтверждённая общая функциональность — сохранить

- В `index.html` одна шторка `#sideDrawer`, один `#drawerBackdrop`, одна кнопка `#drawerClose`, четыре вкладки и четыре панели.
- В `script.js` общий контроллер `openDrawer` / `closeDrawer` открывает и закрывает компонент, меняет классы состояния, `aria-hidden`, сохраняет и возвращает фокус.
- `goToBlock` переключает вкладки/панели и управляет прокруткой общей области.
- Обработчик клавиатуры закрывает шторку по Escape и ограничивает Tab/Shift+Tab внутри открытого диалога.
- CTA внутри шторки закрывает её и передаёт управление модальному окну записи через событие `drawer:open-appointment`, дожидаясь завершения анимации или используя reduced-motion путь.
- Отдельный `syncDrawerBelowDeveloperPanel` использует ResizeObserver, resize и orientationchange для обновления CSS-переменных положения шторки относительно панели разработчика.

Эти функции и обработчики обслуживают общий компонент и его жизненный цикл. Их нельзя удалять как «старый мобильный код». При будущей мобильной адаптации можно менять геометрию и оформление, но сохранить открытие/закрытие, переключение разделов, прокрутку, фокус, ARIA, Escape/Tab и переход в окно записи.

#### Удалённое устаревшее правило

До изменения около строки 3718 было раннее top-level правило `#sideDrawer #drawerClose.drawer-close` с `top: 19px !important` и `right: 61px !important`. Позднее в том же файле тот же селектор с той же специфичностью и `!important` задаёт `right: 45px !important`, а ещё более позднее правило задаёт `top: 5px !important`. Поэтому обе декларации раннего блока полностью перекрыты и блок удалён.

Повтор `right: 45px !important` внутри `@media (max-width: 760px)` оставлен в этом PR: это mobile-context rule, который относится к отдельному этапу удаления прежней мобильной презентации и не смешивается с текущей общей очисткой.

#### Оставлено без изменений

- Последовательные правила `#sideDrawer`, `#drawerBackdrop`, `.drawer-tabs`, `.drawer-header`, `.viewport`, `.block-section` и footer: они задают разные поколения оформления, геометрию, слои и состояния.
- Разные hover/active/focus стили вкладок и кнопки закрытия.
- Backdrop blur и переходы открытия/закрытия.
- Адаптивные drawer-правила и мобильный повтор кнопки закрытия; их дальнейшая судьба рассматривается отдельно в PR #108.
- JS-контроллер и синхронизация с панелью разработчика.

Вывод: шторка — высокорисковая зона. Дальнейшая очистка возможна только по отдельным декларациям после карты computed styles и браузерной проверки открытого/закрытого состояния, вкладок, прокрутки, фокуса и перехода в окно записи.


### Этап 13. Каскад capsule modal: повторные слои и жизненный цикл (2026-12-19)

Проверены `#costBackdrop`, `#costModal`, `#contactsModal`, `#appointmentModal` в `style.css`, соответствующая разметка `index.html` / `articles.html` и контроллеры в `script.js` / inline script страницы статей.

#### Подтверждённые избыточные декларации

- В блоке «Карточки центральных окон» около строк 2485–2492 удалены три ранних `z-index`-значения: `#costModal: 9501`, `#contactsModal: 9501`, `#appointmentModal: 9502` (все с `!important`). Следующее top-level правило с теми же ID-специфичностью и `!important` задаёт для всех трёх окон `z-index: 12010`. Удалены только перекрытые значения; уникальные `max-height` для cost и appointment сохранены.
- Удалён повторный базовый блок `#costBackdrop` около строки 2498 (`position: fixed`, `inset: 0`, `z-index: 12000`, все `!important`). Те же декларации уже заданы выше в том же top-level контексте и с тем же селектором. Состояние `.is-open`, opacity/visibility/pointer-events и переходы не менялись.

#### Почему остальной каскад оставлен

- Старые блоки `#costBackdrop` / `#costModal` около строк 1116, 1607 и 1757 содержат не только повторные свойства: в них есть blur, opacity, visibility, padding, размеры и оформление. Поздние правила перекрывают часть значений, но не весь набор. Массовое удаление блока не доказано.
- Слои `#costModal` и `#contactsModal` объединяются в отдельных правилах, но содержимое, внутренние отступы, крестики и контакты имеют собственные селекторы. Не объединять разметку и не сливать стили по одному совпадающему свойству.
- `#appointmentModal` имеет отдельную форму, собственный внутренний scroller и отдельные правила геометрии/высоты. Общий `costBackdrop` и общий визуальный стиль не означают одинаковый lifecycle карточек.
- На главной странице контроллер капсул находится в `script.js`; на `articles.html` используется отдельный inline-контроллер, поскольку эта страница не подключает `script.js`. В обоих контроллерах есть открытие/закрытие, focus restore, Escape и Tab trap, но они обслуживают разные точки входа и разные страницы. Автоматически объединять их в этом CSS-пакете нельзя.
- Скроллбар стоимости на главной странице имеет pointer-drag и собственное обновление; скрипт статей обновляет thumb и наблюдает за размерами/прокруткой, но не является побайтно или поведенчески идентичной копией. Оставить отдельно до отдельного JS-прохода.
- `appointment-form` отправляется через Formspree в обоих page contexts. Сходство обработчиков отмечено как кандидат для отдельного анализа, но не менялось, чтобы не затронуть отправку формы.

#### Решения этапа

- Удалены только три доказанно перекрытые `z-index`-декларации и один полностью повторный базовый блок `#costBackdrop`.
- Не менялись CSS-состояния открытия/закрытия, анимации, backdrop, focus/ARIA/keyboard logic, скроллеры, Formspree и разметка.
- Требуется отдельная browser-проверка cost / contacts / appointment: открытие каждой карточки, переход cost → appointment с выбранным форматом, закрытие кнопкой/backdrop/Escape, Tab/Shift+Tab, прокрутка длинного содержимого, reduced-motion и обе страницы.
- Статический анализ не подтверждает визуальную эквивалентность модальных окон. До безопасного preview не просить пользователя тестировать публичный GitHub Pages.


### Этап 14. Повторное объявление overflow у окна записи (2026-12-19)

В продолжение проверки внутренних прокруток сравнен базовый блок #appointmentModal с блоком SHARED CUSTOM SCROLLBAR около прежней строки 2694.

- В обоих местах #appointmentModal задавалось overflow: hidden !important в одном и том же top-level контексте, с тем же ID-селектором и без промежуточного изменения слоя/контекста.
- Более позднее повторное объявление не меняло computed value и не добавляло других свойств. Удалено только это повторное объявление; более раннее правило около прежней строки 2557 оставлено.
- Внутренний .appointment-card-content продолжает управлять вертикальной прокруткой, а кастомная полоса .appointment-scroll-track и thumb остаются отдельными элементами. Их геометрия, pointer/touch поведение и синхронизация не менялись.
- Декларации overflow-x, overflow-y, scroll-behavior, scrollbar-width, overscroll-behavior и webkit scrollbar rules не объединялись: часть из них уточняет внутренний scroller и имеет другую специфичность/назначение.

Решение: удалить одно точное повторное объявление. Это статически подтверждённая CSS-очистка, но не замена браузерной проверки прокрутки длинной формы записи, drag/resize custom scrollbar и поведения на разных viewport. Не заявлять визуальную проверку этого изменения до завершения CI.


### Этап 15. Замена прокрутки окна стоимости на общий механизм окна записи (2026-12-19)

По запросу заменена отдельная старая прокрутка #costModal на тот же внутренний контейнер и кастомную полосу, которые применяются в #appointmentModal.

#### Изменения

- В index.html и articles.html контейнер стоимости теперь использует класс appointment-card-content; сохранён уникальный ID costScrollViewport, чтобы не ломать существующую инициализацию и пару элементов полосы.
- Полоса стоимости теперь использует общий класс appointment-scroll-track вместе с прежним cost-scroll-track (второй сохранён для совместимости с page-specific CSS). Сами ID track/thumb не изменены.
- Из style.css удалены старые отдельные native WebKit scrollbar rules для #costModal, старые cost-only track/thumb стили и старые правила .cost-scroll-viewport. Вместо них добавлены общие правила внутреннего контейнера и полосы для cost и appointment.
- Сохранены высота и ограничение внешней карточки стоимости, её содержимое, внутренние отступы/верхнее позиционирование контента, responsive размеры полосы, hidden state при отсутствии прокрутки и touch/pointer стили.
- В script.js контроллер капсул ищет общий .appointment-card-content. Общий initCustomScrollbar продолжает инициализировать оба ID-набора, поэтому на главной странице стоимость и запись используют одинаковую логику обновления thumb, pointer drag, resize и ResizeObserver.
- В inline CSS/JS articles.html cost scroller включён в те же правила momentum scrolling, reduced motion, hover и обновления thumb, что и appointment. Inline-контроллер продолжает использовать прежние пары ID.

#### Что сознательно не менялось

- Не объединялись lifecycle модальных окон, focus trap, Escape/Tab, backdrop, переход cost → appointment и выбор формата.
- Не менялась отправка формы.
- Не удалялись ID costScrollViewport, costScrollTrack, costScrollThumb: они остаются точками подключения для JS.
- Старый native scrollbar скрыт на внешней карточке и заменён внутренним scroller + custom track; не оставлено второго параллельного scroll viewport для стоимости.

#### Проверки и ограничения

Статически проверены разметка обеих страниц, общие CSS-селекторы и точки подключения JS. Автоматические CI, desktop screenshot comparison, Lighthouse и интерактивная browser-проверка длинного содержимого, pointer drag, touch scrolling, resize и reduced-motion ещё должны быть выполнены. Не считать визуальную эквивалентность подтверждённой до этих проверок.


## Этап 16 — повторное позиционирование слоёв Hero и проверка JavaScript (2026-12-19)

### Подтверждённое удаление

В desktop media context `@media (min-width: 901px)` два соседних блока `html.home-page .hero-multi-light-layer` повторяли одни и те же значения `left`, `right` и `width`. Во втором блоке дополнительно задано `overflow: visible !important`. Удалён первый блок целиком; второй оставлен без изменений, поэтому все уникальные декларации и итоговое desktop-поведение по каскаду сохранены.

### Hero / фото / переходные слои: что установлено

- Последовательность `.hero-visual`, `.hero-evening-base`, `.hero-multi-light-layer`, `.hero-paper-layer`, `.hero-edge-feather-layer`, `.hero-background`, `.hero-photo-soft-blur`, transition blur/ambient/veil, `.hero-wall-texture-overlay` содержит несколько исторических слоёв переопределений. Их нельзя свести к одному блоку без учёта разных breakpoint и разных этапов композиции.
- Разные z-index у wall, sharp photo, soft-blur, vertical-feather, atmospheric veil и texture overlay формируют намеренный порядок наложения; похожие значения не считать дублями.
- Повторные `background-image` с обычным URL и последующим `image-set(...)` — fallback + современный источник, не удалять.
- Позиционирование резкой фотографии и transition layers связано с CSS variables, которыми управляет JS. Правила с `--hero-bg-photo-x/y/scale`, `--transition-photo-x`, `--hero-photo-left-extension` и `--transition-blur-radius` оставлены.
- Tablet media context (601–900px), desktop (от 901px) и скрытие части transition layers на узких экранах выполняют разные задачи; не объединять их механически.

### Отложенные кандидаты

В нескольких местах найдены одиночные строки `html.home-page`, повторённые непосредственно перед следующим селектором (районы исходных строк около 8082–8100, 9552–9554 и 9641–9643). В таком виде они могут превратить ожидаемый селектор в цепочку с несколькими элементами `html`, которая не соответствует реальному DOM. Это не обычный дубликат декларации. Исправление может впервые активировать стили теней/атмосферы и изменить картинку, поэтому до browser preview эти строки не исправлялись и блоки не удалялись. Требуется отдельная проверка computed styles и сравнение desktop до/после.

### JavaScript: классификация похожих функций

- Повторяющиеся локальные имена вроде `apply` находятся в разных IIFE/модулях настроек; это разные замкнутые состояния и CSS variables, не общая функция-дубль.
- Обработчики `scroll` и `resize` подключаются к разным объектам и жизненным циклам: drawer viewport, custom scrollbars, developer panel, rhythm reveal и прочим компонентам. Сведение в один глобальный обработчик без маршрутизации по компонентам изменило бы время обновления и зависимости.
- Drawer controller и capsule modal controller имеют разные состояния, DOM, focus restoration и handoff; не объединять.
- Shared custom scrollbar — один общий инициализатор с отдельными экземплярами для cost и appointment. Он не дублирует контроллеры модальных окон.
- Статический проход не выявил основания объединять оставшиеся локальные функции только по совпадению имени или сходству тела. Для JS остаётся ручная проверка реальных сценариев и отдельных inline-контроллеров articles.

### Ограничения проверки

Этот этап — статический анализ исходников. Удалён только доказанный повтор позиционирования. Нельзя считать проверенными визуальную композицию Hero, редкие состояния developer controls, переходы между страницами, keyboard/focus и фактическую работу слоёв при изменении переменных: нужен безопасный browser preview. Автоматические Site Checks, desktop visual comparison и Lighthouse следует оценивать по run, привязанным к новому commit, а не переносить результаты старых commit.


## Этап 17 — модальные окна, CSS-инвентаризация и остаточные слои Hero (2026-12-19)

### 2. Модальные окна — статическая карта

Проверены HTML, inline scripts `articles.html`, общий `script.js` и соответствующие CSS-слои.

**Главная страница:**
- `#costModal`, `#contactsModal`, `#appointmentModal` — три диалога, управляемые общим capsule controller в `script.js`.
- Переключение между капсулами сохраняет исходный `previousFocus`, скрывает предыдущую капсулу через `aria-hidden`, открывает следующую, переносит фокус внутрь и сбрасывает внутренний scroll viewport.
- Закрытие по Escape, backdrop и close controls возвращает фокус к исходному элементу.
- Вкладка Tab/Shift+Tab удерживается внутри активной капсулы.
- Переход из стоимости к записи выбирает соответствующий формат и переключает активную капсулу без закрытия/повторного захвата исходного фокуса.
- Шторка передаёт управление записи через `drawer:open-appointment` после собственного закрытия; это отдельный handoff, не дублирующий модальный lifecycle.
- В HTML все три капсулы имеют `role="dialog"`, `aria-modal="true"`, `aria-labelledby` и начальный `aria-hidden="true"`.

**Страница статей:**
- Три capsule dialogs управляются похожим, но отдельным inline controller в `articles.html`; у него собственный набор DOM-ссылок, focus state и обработчиков.
- Окно статьи `#articleModal` — отдельный компонент с анимацией раскрытия из карточки, собственными `openArticle/closeArticle`, scroll progress, блокировкой body scroll, Escape/Tab trap и возвратом фокуса к исходной карточке.
- У article modal и capsule dialogs разные backdrop, CSS geometry, scroll containers и анимационные состояния. Объединять их контроллеры нельзя.
- Оба HTML-документа содержат одинаковую разметку формы `appointment-form`, но это отдельные документы, и одинаковые ID между страницами не являются дубликатами внутри одного DOM. Проверка подтвердила отсутствие повторяющихся ID внутри каждого HTML-файла.

**Оставшиеся ограничения:**
- Статический анализ подтверждает предусмотренные обработчики и ARIA-атрибуты, но не подтверждает реальное поведение браузера при быстрой смене модалок, кликах по backdrop, отправке формы, клавиатурной навигации и возврате фокуса.
- Capsule controller в `script.js` и близкая по назначению inline-реализация `articles.html` похожи, но не полностью одинаковы: articles controller имеет собственные DOM lifecycle и обновление scrollbar. Это кандидат на будущую архитектурную унификацию, но не безопасный дубль для механического объединения.
- Article modal устанавливает `aria-hidden=false` при открытии и возвращает `true` при закрытии; backdrop остаётся декоративным и aria-hidden. Его focus trap и восстановление фокуса реализованы в отдельном IIFE.
- У окна статьи Escape во время промежуточного состояния анимации не прерывает текущую анимацию: close routine вызывается только когда `isOpen` уже true. Не менять без проверки желаемого UX и reduced-motion сценария.

### 3. Hero и фотографии — уточнение оставшихся кандидатов

- Повторные `html.home-page` в префиксе селектора около старого района строк 8082–8100 создают цепочки descendant selector с несколькими элементами `html`. В обычном документе это не соответствует DOM и соответствующие стили могут быть неактивны. Удаление лишних префиксов активировало бы тени/геометрию, поэтому исправление отложено до desktop browser preview.
- Аналогичная подозрительная последовательность есть около района 9552–9554 перед wall shadow layer; отдельно проверить границы CSS rule/prelude и selector matching.
- В блоке neutral light cast около района 9641 повторяется префикс `html.home-page`; его нормализация также может активировать новый стиль.
- Оставшиеся размеры, object-position/transform, clip/overflow, filters, opacity и z-index в Hero зависят от media context и CSS custom properties. До browser preview не объединять похожие значения.
- Fallback URL + `image-set()`, sharp/soft photo пары, veil/feather/texture и shadow layers являются частями композиции, а не случайными дублями.

### 4. CSS — инвентаризация совпадающих деклараций

Выполнен статический проход по `style.css`: найдено 7,415 разобранных деклараций и 433 группы точных повторов «тот же selector + то же свойство + то же значение» внутри одинакового media context. Это инвентаризационный сигнал, не список из 433 ошибок: часть повторов входит в общие группы селекторов, состояния, намеренные повторные слои каскада или повторные базовые/финальные блоки.
- Повторы backdrop open/closed state и модальных геометрий требуют проверки порядка и `!important`; не удалять по одному совпадающему значению.
- Совпадения в `#costModal` / `#contactsModal` и общих close-button selectors часто являются общими правилами двух разных компонентов.
- Повторы `display:none !important` для `[hidden]`, `position:relative` в developer panel и базовые декларации нескольких независимых компонентов требуют проверки cascade winner.
- Совпадающие значения в разных media queries, псевдосостояниях или разных селекторах не классифицировать как дубли.
- В этом этапе дополнительные CSS-декларации не удалялись: ни одна из оставшихся групп не была признана безопасным удалением без computed-style и desktop comparison.

### Что ещё не выполнено в пунктах 2–4

- Нет браузерного теста переключения cost → appointment → contacts, Escape/backdrop/close, возврата фокуса, длинных форм и окна статьи.
- Нет браузерного теста Article modal во время открытия/закрытия, resize, reduced motion и возврата к карточке.
- Не закрыта визуальная проверка Hero на desktop/tablet и не нормализованы подозрительные повторные `html.home-page` цепочки.
- 433 группы CSS совпадений требуют постепенной классификации; не все из них дубли.


## Этап 18 — удаление неработающих Hero-селекторов (2026-12-19)

- В нескольких Hero-блоках обнаружены случайные повторные префиксы `html.home-page`, образующие невозможную цепочку потомков (элемент `html` внутри другого `html`). Такие селекторы не совпадают с DOM и соответствующие правила не применяются.
- Удалены только неработающие правила для `.hero-gentle-shade-left` (базовое и узкое media-правило), `.hero-wall-shadow-layer` и `.hero-ambient-air-glow`. Их декларации не были активны в текущей версии; префиксы не нормализовались, чтобы случайно не включить ранее неработавшие эффекты и не изменить композицию Hero.
- Соседние валидные правила для `.hero-gentle-shade-bottom`, `.hero-edge-feather-layer`, transition veil, фото-слоёв и других Hero-компонентов сохранены без изменений.
- Это статическая проверка селекторов по CSS/DOM-семантике. Визуальный browser preview и computed-style comparison для Hero остаются непроведёнными; удаление неработающих правил само по себе не подтверждает поведение остальных слоёв.
