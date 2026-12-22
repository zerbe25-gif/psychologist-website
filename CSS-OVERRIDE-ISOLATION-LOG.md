# Журнал временной изоляции CSS — партия 01

Дата: 2026-12-20  
Рабочая ветка: `test/css-override-isolation-batch-01`  
Исходная ветка: `refactor/continue-duplicate-code-audit`  
Файл: `style.css`  
Исходный blob: `011f02ca2e5ebbe4256e2672174b670ff2d1e277`

## Назначение партии

Первая тематическая партия посвящена аккордеону «Запросы» внутри информационной шторки `#sideDrawer` и его непосредственным стилям `requests-monolith`. В инвентаризации найдено **34 повторяющихся групп**, связанных с этим компонентом. Группа означает повтор одного селектора в одном CSS-контексте; это не означает, что все входящие в неё правила нужно отключить.

## Временно отключённые правила

Отключены только отдельные ранние правила, декларации которых полностью перекрываются более поздним правилом с тем же селектором и тем же контекстом. Исходный CSS сохранён внутри `@media not all` и помечен маркерами партии.

| ID | Селектор | Отключённые вхождения | Исходные строки |
|---|---|---:|---:|
| RQ-01 | `#sideDrawer .requests-monolith-item:hover` | 1 | 3917 |
| RQ-02 | `#sideDrawer .requests-monolith-trigger:hover` | 1 | 3926 |
| RQ-04 | `#sideDrawer .requests-monolith-note strong` | 1 | 3981 |
| RQ-01 | `#sideDrawer .requests-monolith-item:hover` | 2 | 4014 |
| RQ-02 | `#sideDrawer .requests-monolith-trigger:hover` | 2 | 4020 |
| RQ-03 | `#sideDrawer .requests-monolith-details` | 2 | 4055 |
| RQ-04 | `#sideDrawer .requests-monolith-note strong` | 2 | 4083 |
| RQ-02 | `#sideDrawer .requests-monolith-trigger:hover` | 3 | 4129 |
| RQ-03 | `#sideDrawer .requests-monolith-details` | 3 | 4164 |

**Всего временно отключено: 9 CSS-правил в 4 группах.** Остальные повторные группы этой тематической области пока только учтены, но не отключались.

## Полный перечень повторяющихся групп первой тематической партии

- `#sideDrawer .block-section[data-drawer-panel="requests"]` — 10 вхождений
- `#sideDrawer .block-section[data-drawer-panel="requests"]` — 2 вхождений; контекст @media (max-width:760px) 
- `#sideDrawer .requests-monolith` — 6 вхождений
- `#sideDrawer .requests-monolith-heading` — 2 вхождений
- `#sideDrawer .requests-monolith-heading h1` — 2 вхождений
- `#sideDrawer .requests-monolith-heading p` — 3 вхождений
- `#sideDrawer .requests-monolith-item:hover` — 3 вхождений
- `#sideDrawer .requests-monolith-trigger` — 4 вхождений
- `#sideDrawer .requests-monolith-trigger:hover` — 4 вхождений
- `#sideDrawer .requests-monolith-number` — 5 вхождений
- `#sideDrawer .requests-monolith-title` — 4 вхождений
- `#sideDrawer .requests-monolith-toggle` — 2 вхождений
- `#sideDrawer .requests-monolith-toggle::before, #sideDrawer .requests-monolith-toggle::after` — 2 вхождений
- `#sideDrawer .requests-monolith-item.is-open .requests-monolith-trigger` — 4 вхождений
- `#sideDrawer .requests-monolith-item.is-open .requests-monolith-number` — 2 вхождений
- `#sideDrawer .requests-monolith-item.is-open .requests-monolith-title` — 4 вхождений
- `#sideDrawer .requests-monolith-item.is-open .requests-monolith-toggle::before, #sideDrawer .requests-monolith-item.is-open .requests-monolith-toggle::after` — 2 вхождений
- `#sideDrawer .requests-monolith-content` — 2 вхождений
- `#sideDrawer .requests-monolith-content > p` — 4 вхождений
- `#sideDrawer .requests-monolith-details` — 5 вхождений
- `#sideDrawer .requests-monolith-details strong` — 4 вхождений
- `#sideDrawer .requests-monolith-details span` — 3 вхождений
- `#sideDrawer .requests-monolith-content > p.requests-monolith-note` — 5 вхождений
- `#sideDrawer .requests-monolith-note strong` — 3 вхождений
- `#sideDrawer .requests-monolith-title` — 3 вхождений; контекст @media (max-width:760px) 
- `#sideDrawer .requests-monolith-content > p` — 3 вхождений; контекст @media (max-width:760px) 
- `#sideDrawer .requests-monolith-title` — 3 вхождений; контекст @media (max-width:420px) 
- `#sideDrawer .requests-monolith-details strong` — 2 вхождений; контекст @media (max-width:760px) 
- `#sideDrawer .requests-monolith-details span` — 2 вхождений; контекст @media (max-width:760px) 
- `#sideDrawer .requests-monolith-content > p` — 2 вхождений; контекст @media (max-width:420px) 
- `#sideDrawer .method-amber-content, #sideDrawer .requests-monolith, #sideDrawer .format-work-content` — 2 вхождений
- `#sideDrawer .method-amber-heading h1, #sideDrawer .requests-monolith-heading h1, #sideDrawer .fw-main-heading h1, #sideDrawer .education-editorial-heading h1` — 2 вхождений
- `#sideDrawer .method-amber-intro, #sideDrawer .method-amber-dimension p, #sideDrawer .requests-monolith-content > p, #sideDrawer .requests-monolith-details span, #sideDrawer .fw-format-details, #sideDrawer .fw-rhythm-desc-wrap p, #sideDrawer .education-monolith-row p` — 2 вхождений
- `#sideDrawer .method-amber-intro,   #sideDrawer .method-amber-dimension p,   #sideDrawer .requests-monolith-content > p,   #sideDrawer .requests-monolith-details span,   #sideDrawer .fw-format-details,   #sideDrawer .fw-rhythm-desc-wrap p,   #sideDrawer .education-monolith-row p` — 2 вхождений; контекст @media (max-width: 760px) 

## Результат визуальной проверки

Сравнение скриншотов после временной изоляции выполнено для 14 сценариев на двух настольных размерах окна. Различий не обнаружено (0% пикселей, порог 0,1%). Артефакт проверки: https://github.com/zerbe25-gif/psychologist-website/actions/runs/50677925914/artifacts/17386982397.

Отдельный автоматизированный тест взаимодействия аккордеона завершался ошибкой тестового утверждения о видимости уже открытого содержимого. Этот результат не записывается как успешный интерактивный тест; решение по этой партии основано на визуальном сравнении и ранее проведённом ручном осмотре пользователя.

Номера исходных строк в таблице выше относятся к зафиксированному исходному снимку CSS, а не к текущим строкам после последующих изменений.

## Что проверить вручную

1. Открыть информационную шторку.
2. Перейти на вкладку «Запросы».
3. Проверить, что список пунктов отображается без сдвигов и обрезания.
4. Открыть и закрыть несколько пунктов аккордеона; проверить индикатор раскрытия.
5. Проверить фон, границы, заголовки, текст пояснений и примечания.
6. Повторить проверку на среднем и большом мониторе.
7. Дополнительно проверить узкое окно браузера, поскольку соседние mobile media rules не отключались, но должны остаться нетронутыми.

## Правила принятия решения

- Если после автоматических и ручных проверок внешний вид и поведение не изменились, эти 4 группы можно рассмотреть для окончательного удаления только отдельным следующим коммитом.
- Если появилось отличие — восстановить соответствующий блок и исследовать каскад.
- Если результат неоднозначный — оставить временно отключённым до дополнительной проверки.
- Не удалять оставшиеся группы автоматически: часть из них содержит базовую структуру, разные визуальные поколения или состояния.

## Безопасность

- Ничего не удалено из исходного CSS.
- Не менялись стили прокрутки, геометрия окон стоимости/записи, общие обработчики JavaScript или мобильная версия.
- Изолированные исходные декларации сохранены в `@media not all`; активные стили не меняются.
- Слияние этого PR само по себе не удаляет исходный код и не меняет прокрутку окон стоимости/записи.
