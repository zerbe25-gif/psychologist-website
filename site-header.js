/* Единая разметка шапки сайта для index.html и articles.html. */
(() => {
  const script = document.currentScript;
  if (!script || !document.body) return;
  const isArticlesPage = document.body.classList.contains("articles-page");
  const brandHref = isArticlesPage ? "index.html" : "#top";
  const template = document.createElement("template");
  template.innerHTML = `
    <header class="site-header">
      <a href="${brandHref}" class="site-name" aria-label="Сергей Цербе — психотерапевтическое консультирование">
        <span class="site-name-title">Сергей Цербе</span>
        <span class="site-name-subtitle">Психотерапевтическое консультирование</span>
      </a>
      <button type="button" class="nav-button" data-cost-open>Стоимость</button>
      <button type="button" class="nav-button" data-contacts-open>Контактные данные</button>
      <button type="button" class="appointment-button" data-appointment-open>ЗАПИСАТЬСЯ</button>
    </header>
  `;
  script.replaceWith(template.content);
})();
