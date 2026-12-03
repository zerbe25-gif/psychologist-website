

/* =========================================
   ФОРМА ЗАПИСИ
========================================= */

const appointmentForm = document.getElementById("appointment-form");
if (appointmentForm) {
  const appointmentSubmit = appointmentForm.querySelector('button[type="submit"]');
  const appointmentSuccess = document.getElementById("appointment-success");

  appointmentForm.action = "https://formspree.io/f/xppdwdjy";
  appointmentForm.method = "POST";

  appointmentForm.addEventListener("submit", async event => {
    event.preventDefault();
    if (!appointmentForm.reportValidity()) return;

    const originalLabel = appointmentSubmit.textContent;
    appointmentSubmit.disabled = true;
    appointmentSubmit.textContent = "Отправить";
    appointmentForm.setAttribute("aria-busy", "true");

    try {
      const response = await fetch(appointmentForm.action, {
        method: "POST",
        body: new FormData(appointmentForm),
        headers: { Accept: "application/json" }
      });

      if (!response.ok) {
        let details = {};
        try { details = await response.json(); } catch (_) {}
        throw new Error(details.errors?.map(error => error.message).join(" ") || "Не удалось отправить заявку.");
      }

      appointmentForm.hidden = true;
      if (appointmentSuccess) appointmentSuccess.hidden = false;
    } catch (error) {
      let errorNote = document.getElementById("appointment-submit-error");
      if (!errorNote) {
        errorNote = document.createElement("p");
        errorNote.id = "appointment-submit-error";
        errorNote.className = "appointment-form-error";
        errorNote.setAttribute("role", "alert");
        appointmentSubmit.insertAdjacentElement("afterend", errorNote);
      }
      errorNote.textContent = "Не удалось отправить заявку. Проверьте соединение и попробуйте ещё раз.";
      appointmentSubmit.disabled = false;
      appointmentSubmit.textContent = originalLabel;
    } finally {
      appointmentForm.removeAttribute("aria-busy");
    }
  });
}

/* ==========================================
   ПЕРЕКЛЮЧЕНИЕ СТИЛЕЙ АНИМАЦИИ МЕНЮ
   ========================================== */

const animationDescriptions = {
    1: "Градиент + Мягкое смещение вправо + Овальный маркер + Расфокусировка",
    2: "Динамический градиент внутри букв + Лёгкий подъём надписи",
    3: "Глубокая многослойная тень + Эффект тиснения и барельефа",
    4: "Раскрывающаяся линия + Увеличенный трекинг шрифта"
};

function setMenuAnimation(mode) {
    const menu = document.querySelector(".section-menu");
    const description = document.getElementById("animation-description");

    if (!menu || !description) return;

    menu.classList.remove(
        "effect-mode-1",
        "effect-mode-2",
        "effect-mode-3",
        "effect-mode-4"
    );

    menu.classList.add(`effect-mode-${mode}`);

    description.textContent = animationDescriptions[mode];

    document.querySelectorAll(".animation-tab").forEach(button => {
        const isActive = button.dataset.effect === String(mode);

        button.classList.toggle("active", isActive);
    });
}

document.querySelectorAll(".animation-tab").forEach(button => {
    button.addEventListener("click", () => {
        setMenuAnimation(button.dataset.effect);
    });
});

/* Начальный режим */
setMenuAnimation(1);




// ПЕРЕКЛЮЧЕНИЕ РАЗДЕЛОВ ПАНЕЛИ РАЗРАБОТКИ
// =======================================================


// =======================================================
/* =========================================
   ЕДИНАЯ ИНФОРМАЦИОННАЯ ШТОРКА
========================================= */

(function () {
  const drawer=document.getElementById("sideDrawer");
  const backdrop=document.getElementById("drawerBackdrop");
  const closeButton=document.getElementById("drawerClose");
  const viewport=document.getElementById("drawerViewport");
  const tabs=[...document.querySelectorAll("#sideDrawer [data-drawer-tab]")];
  const tabsNav=tabs[0] ? tabs[0].parentElement : null;
  const sections=[...document.querySelectorAll("#sideDrawer .block-section")];
  const currentStep=document.getElementById("currentStep");
  if(!drawer||!backdrop||!closeButton||!viewport||sections.length!==4)return;

  const sectionKeys=["method","requests","format","education"];
  let currentBlock=0,drawerOpen=false,previousFocus=null,framePending=false;

  function updateNavUI(){
    tabs.forEach((tab,index)=>{
      const active=index===currentBlock;
      tab.classList.toggle("is-active",active);
      tab.setAttribute("aria-current",active?"location":"false");
    });

    /* Один независимый индикатор движется к активному пункту.
       CSS интерполирует его координату даже если прокрутка быстро перескочила
       через несколько разделов — активная подпись не меняет размер и не дёргает ряд. */
    const activeTab=tabs[currentBlock];
    if(tabsNav && activeTab){
      tabsNav.style.setProperty("--nav-indicator-x",activeTab.offsetLeft+"px");
      tabsNav.style.setProperty("--nav-indicator-width",activeTab.offsetWidth+"px");
    }
    if(currentStep)currentStep.textContent=String(currentBlock+1);
  }

  function updateReadingPosition(){
    framePending=false;
    const viewportRect=viewport.getBoundingClientRect();
    const viewportHeight=viewport.clientHeight;
    if(!viewportHeight)return;

    /* Transition begins only after the next section has entered the lower
       third. Its progress is tied to geometry, so it reverses naturally. */
    const startY=viewportRect.bottom-viewportHeight*.30;
    const endY=viewportRect.top+viewportHeight*.34;
    const span=Math.max(1,startY-endY);
    let activeFromTransition=null;

    sections.forEach((section,index)=>{
      section.classList.remove("is-entering-from-below");
      section.style.removeProperty("--section-entry-opacity");
      section.style.removeProperty("--section-entry-y");

      if(index===sections.length-1){
        section.classList.remove("is-transition-blurring");
        section.style.removeProperty("--section-transition-blur");
        return;
      }

      const nextRect=sections[index+1].getBoundingClientRect();
      const progress=Math.max(0,Math.min(1,(startY-nextRect.top)/span));
      const blurAmount=1.35*progress;

      if(blurAmount>.005){
        section.style.setProperty("--section-transition-blur",blurAmount.toFixed(3)+"px");
        section.classList.add("is-transition-blurring");
      }else{
        section.style.removeProperty("--section-transition-blur");
        section.classList.remove("is-transition-blurring");
      }

      /* Header changes at the very beginning of the actual blur transition,
         not when a tiny strip of the next section first becomes visible. */
      if(progress>=.08)activeFromTransition=index+1;
      else if(progress>0&&activeFromTransition===null)activeFromTransition=index;
    });

    let nextBlock=activeFromTransition;
    if(nextBlock===null){
      const readingLine=viewportRect.top+viewportHeight*.56;
      nextBlock=0;
      sections.forEach((section,index)=>{
        if(section.getBoundingClientRect().top<=readingLine)nextBlock=index;
      });
    }

    nextBlock=Math.max(0,Math.min(sections.length-1,nextBlock));
    if(nextBlock!==currentBlock){
      currentBlock=nextBlock;
      updateNavUI();
    }
  }

  function scheduleReadingPosition(){
    if(framePending)return;
    framePending=true;
    window.requestAnimationFrame(updateReadingPosition);
  }

  function goToBlock(targetIndex, instant=false){
    if(targetIndex<0||targetIndex>=sections.length)return;
    const target=sections[targetIndex];
    /* Use viewport-relative geometry instead of offsetTop: nested positioned
       sections can otherwise resolve their offset against a different ancestor. */
    const viewportTop=viewport.getBoundingClientRect().top;
    const targetTop=target.getBoundingClientRect().top;
    const destination=Math.max(0,viewport.scrollTop+(targetTop-viewportTop));
    if(instant) viewport.scrollTop=destination;
    else viewport.scrollTo({top:destination,behavior:"smooth"});
    currentBlock=targetIndex;
    updateNavUI();
  }

  function openDrawer(sectionName){
    const index=sectionKeys.indexOf(sectionName);
    if(index<0)return;
    const wasClosed=!drawerOpen;
    if(wasClosed){
      previousFocus=document.activeElement;
      drawerOpen=true;
      backdrop.classList.add("is-open");
      drawer.classList.add("is-open");
      document.body.classList.add("drawer-is-open");
      drawer.setAttribute("aria-hidden","false");
      backdrop.setAttribute("aria-hidden","false");
    }
    goToBlock(index,wasClosed);
    closeButton.focus();
  }

  function closeDrawer(){
    if(!drawerOpen)return;
    drawerOpen=false;
    drawer.classList.remove("is-open");
    backdrop.classList.remove("is-open");
    document.body.classList.remove("drawer-is-open");
    drawer.setAttribute("aria-hidden","true");
    backdrop.setAttribute("aria-hidden","true");
    if(previousFocus&&typeof previousFocus.focus==="function")previousFocus.focus();
  }

  viewport.addEventListener("scroll",scheduleReadingPosition,{passive:true});
  window.addEventListener("resize",()=>{updateNavUI();scheduleReadingPosition();},{passive:true});
  document.querySelectorAll("[data-drawer-open]").forEach(button=>{
    button.addEventListener("click",()=>openDrawer(button.dataset.drawerOpen));
  });
  tabs.forEach((button,index)=>button.addEventListener("click",()=>{goToBlock(index);if(index===0)revealMethodHeading();}));
  closeButton.addEventListener("click",closeDrawer);
  backdrop.addEventListener("click",closeDrawer);
  document.addEventListener("keydown",event=>{
    if(event.key==="Escape"&&drawerOpen)closeDrawer();
  });

  updateNavUI();
  scheduleReadingPosition();
})();

/* ===== FINAL FIX: ОКНА И ПАНЕЛЬ ===== */

window.toggleDevPanelSection = function(section) {
  const sectionIds = {
    animation: "animation-control-panel",
    cost: "cost-control-panel",
    theme: "theme-control-panel",
    spot: "spot-control-panel",
    "hero-mask": "hero-mask-control-panel",
    "hero-light": "hero-light-control-panel",
    "hero-photo": "hero-photo-control-panel",
    "hero-background-move": "hero-background-move-panel",
    "hero-divider": "hero-divider-control-panel",
    "hero-background-color": "hero-background-color-panel",
    "hero-portrait-color": "hero-portrait-color-panel"
  };
  const panelId = sectionIds[section];
  if (panelId) {
    const trigger = document.querySelector(`.developer-panel-tab[data-panel-section="${section}"]`);
    setDeveloperPanel(panelId, trigger);
  }
};


/* Закрытие всей панели разработчика */

window.closeDeveloperPanel = function() {
  const content = document.getElementById("developer-panel-content");

  if (content) {
    content.hidden = true;
    content.style.display = "none";
  }

  document.querySelectorAll(
    "#developer-panel .developer-panel-tab"
  ).forEach(button => {
    button.classList.remove("active");
    button.setAttribute("aria-selected", "false");
  });
};


/* =========================================
   ORGANIC CAPSULE — ОБЩЕЕ УПРАВЛЕНИЕ
========================================= */

(function () {
    const backdrop = document.getElementById("costBackdrop");
    const costModal = document.getElementById("costModal");
    const contactsModal = document.getElementById("contactsModal");
    const appointmentModal = document.getElementById("appointmentModal");

    if (!backdrop) return;

    let activeCapsule = null;
    let previousFocus = null;

    function openCapsule(modal) {
        if (!modal) return;

        if (activeCapsule) {
            activeCapsule.classList.remove("is-open");
            activeCapsule.setAttribute("aria-hidden", "true");
        }

        previousFocus = document.activeElement;
        activeCapsule = modal;

        backdrop.classList.add("is-open");
        modal.classList.add("is-open");

        backdrop.setAttribute("aria-hidden", "false");
        modal.setAttribute("aria-hidden", "false");

        document.body.classList.add("cost-modal-open");

        const modalScroller = modal.querySelector(".cost-scroll-viewport, .appointment-card-content");
        if (modalScroller) modalScroller.scrollTop = 0;
    }

    function closeCapsule() {
        if (!activeCapsule) return;

        activeCapsule.classList.remove("is-open");
        activeCapsule.setAttribute("aria-hidden", "true");

        backdrop.classList.remove("is-open");
        backdrop.setAttribute("aria-hidden", "true");

        document.body.classList.remove("cost-modal-open");

        activeCapsule = null;

        if (previousFocus && typeof previousFocus.focus === "function") {
            previousFocus.focus();
        }
    }

    document.querySelectorAll("[data-cost-open]").forEach(button => {
        if (costModal) button.addEventListener("click", () => openCapsule(costModal));
    });

    document.querySelectorAll("[data-contacts-open]").forEach(button => {
        if (contactsModal) button.addEventListener("click", () => openCapsule(contactsModal));
    });

    // Переход из окна стоимости в запись с выбранным форматом
    const costFormatMap = {
        individual: "Индивидуальная работа",
        couples: "Работа с парой",
        teenagers: "Работа с подростками"
    };

    if (costModal && appointmentModal) {
        costModal.querySelectorAll("[data-cost-method]").forEach(button => {
            button.addEventListener("click", () => {
                const method = button.dataset.costMethod;
                const formatSelect = appointmentModal.querySelector("#appointment-format");
                const desiredFormat = costFormatMap[method];

                if (formatSelect && desiredFormat) {
                    const matchingOption = Array.from(formatSelect.options).find(
                        option => option.textContent.trim() === desiredFormat
                    );
                    if (matchingOption) formatSelect.value = matchingOption.value;
                }

                openCapsule(appointmentModal);
            });
        });
    }

    document.querySelectorAll("[data-appointment-open]").forEach(button => {
        if (appointmentModal) button.addEventListener("click", () => openCapsule(appointmentModal));
    });

    document.querySelectorAll("[data-capsule-close]").forEach(button => {
        button.addEventListener("click", closeCapsule);
    });

    // Сохраняем старый атрибут закрытия окна стоимости
    document.querySelectorAll("[data-cost-close]").forEach(button => {
        button.addEventListener("click", closeCapsule);
    });

    backdrop.addEventListener("click", closeCapsule);

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && activeCapsule) {
            closeCapsule();
        }
    });

})();



/* Настройки внешнего вида Organic Capsule формы записи */
(function () {
  const key = "psychologistAppointmentCapsuleSettings";
  const root = document.documentElement;
  const defaults = { opacity: 88, blur: 28, glow: 12, button: "#7F4628" };
  let s = { ...defaults };
  try { s = { ...defaults, ...JSON.parse(localStorage.getItem(key) || "{}") }; } catch (error) {}
  if (["#39475E", "#A95B32"].includes(String(s.button).toUpperCase())) s.button = defaults.button;
  function apply() {
    root.style.setProperty("--appointment-card-opacity", Number(s.opacity) / 100);
    root.style.setProperty("--appointment-card-blur", Number(s.blur) + "px");
    root.style.setProperty("--appointment-glow", Number(s.glow) / 100);
    root.style.setProperty("--appointment-button", s.button);
    root.style.setProperty("--capsule-card-opacity", Number(s.opacity) / 100);
    root.style.setProperty("--capsule-card-blur", Number(s.blur) + "px");
    root.style.setProperty("--capsule-card-glow", Number(s.glow) / 100);
    root.style.setProperty("--capsule-accent", s.button);
    const fields = [["opacity","appointment-opacity","val-appointment-opacity",v=>v+"%"],["blur","appointment-blur","val-appointment-blur",v=>v+" px"],["glow","appointment-glow","val-appointment-glow",v=>v+"%"],["button","appointment-button-color","val-appointment-button-color",v=>String(v).toUpperCase()]];
    fields.forEach(([name,id,out,fmt])=>{const el=document.getElementById(id), label=document.getElementById(out);if(el)el.value=s[name];if(label)label.textContent=fmt(s[name]);});
  }
  window.updateAppointmentSetting = (type,value) => {
    if (!(type in defaults)) return;
    s[type] = type === "button" ? value : Number(value);
    apply();
    try { localStorage.setItem(key,JSON.stringify(s)); } catch(error) {}
  };
  apply();
})();

/* Настройки общей анимации капсульных окон */
(function () {
  const root=document.documentElement, key="psychologistCostCapsuleSettings";
  const defaults={overlay:48,blur:8,card:.55,content:.4,close:.35};
  let s={...defaults};
  try{s={...defaults,...JSON.parse(localStorage.getItem(key)||"{}")};}catch(error){}
  function apply(){
    root.style.setProperty("--cost-overlay-opacity",s.overlay/100);
    root.style.setProperty("--cost-blur",s.blur+"px");
    root.style.setProperty("--cost-card-duration",s.card+"s");
    root.style.setProperty("--cost-content-duration",s.content+"s");
    root.style.setProperty("--cost-close-duration",s.close+"s");
    [["cost-overlay-input","val-cost-overlay",s.overlay,v=>v+"%"],["cost-blur-input","val-cost-blur",s.blur,v=>v+" px"],["cost-card-input","val-cost-card",s.card,v=>Number(v).toFixed(2)+" сек."],["cost-content-input","val-cost-content",s.content,v=>Number(v).toFixed(2)+" сек."],["cost-close-input","val-cost-close",s.close,v=>Number(v).toFixed(2)+" сек."]].forEach(([id,out,v,fmt])=>{const el=document.getElementById(id),label=document.getElementById(out);if(el)el.value=v;if(label)label.textContent=fmt(v);});
  }
  function set(k,v){s[k]=Number(v);apply();try{localStorage.setItem(key,JSON.stringify(s));}catch(error){}}
  window.updateCostOverlay=v=>set("overlay",v);
  window.updateCostBlur=v=>set("blur",v);
  window.updateCostCardDuration=v=>set("card",v);
  window.updateCostContentDuration=v=>set("content",v);
  window.updateCostCloseDuration=v=>set("close",v);
  apply();
})();



/* SHARED CAPSULE SCROLLBAR — same geometry and drag behavior for Cost and Appointment */
(function () {
  function initCustomScrollbar(scrollerId, trackId, thumbId) {
    const scroller = document.getElementById(scrollerId);
    const track = document.getElementById(trackId);
    const thumb = document.getElementById(thumbId);
    if (!scroller || !track || !thumb) return;

    let dragging = false;
    let dragStartY = 0;
    let dragStartTop = 0;

    function dimensions() {
      const trackHeight = track.clientHeight;
      const maxScroll = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
      const naturalHeight = trackHeight * scroller.clientHeight / Math.max(1, scroller.scrollHeight);
      const thumbHeight = Math.min(trackHeight, Math.max(26, naturalHeight * 0.8));
      return { trackHeight, maxScroll, thumbHeight, travel: Math.max(1, trackHeight - thumbHeight) };
    }

    function update() {
      const d = dimensions();
      if (d.maxScroll <= 1 || d.trackHeight <= 0) {
        track.classList.add("is-hidden");
        return;
      }
      track.classList.remove("is-hidden");
      const progress = scroller.scrollTop / d.maxScroll;
      thumb.style.height = d.thumbHeight + "px";
      thumb.style.transform = "translateY(" + (d.travel * progress) + "px)";
      thumb.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
    }

    function scrollFromPointer(clientY) {
      const rect = track.getBoundingClientRect();
      const d = dimensions();
      const y = Math.max(0, Math.min(d.travel, clientY - rect.top - d.thumbHeight / 2));
      scroller.scrollTop = (y / d.travel) * d.maxScroll;
    }

    track.addEventListener("pointerdown", event => {
      if (event.target !== thumb) {
        scrollFromPointer(event.clientY);
        update();
        return;
      }
      dragging = true;
      dragStartY = event.clientY;
      dragStartTop = scroller.scrollTop;
      track.setPointerCapture(event.pointerId);
      event.preventDefault();
    });
    track.addEventListener("pointermove", event => {
      if (!dragging) return;
      const d = dimensions();
      scroller.scrollTop = dragStartTop + (event.clientY - dragStartY) / d.travel * d.maxScroll;
    });
    track.addEventListener("pointerup", () => { dragging = false; });
    track.addEventListener("pointercancel", () => { dragging = false; });
    scroller.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    if ("ResizeObserver" in window) new ResizeObserver(update).observe(scroller);
    update();
  }

  initCustomScrollbar("costScrollViewport", "costScrollTrack", "costScrollThumb");
  initCustomScrollbar("appointmentModalScroller", "appointmentScrollTrack", "appointmentScrollThumb");
})();


// ЛАБОРАТОРИЯ ФОНА: независимое раскрытие модулей (этапная интеграция)
const DEVELOPER_PANEL_IDS = ['animation-control-panel','cost-control-panel','appointment-control-panel','theme-control-panel','spot-control-panel','hero-mask-control-panel','hero-light-control-panel','hero-photo-control-panel','hero-background-move-panel','hero-divider-control-panel','hero-background-color-panel','hero-portrait-color-panel'];

function setDeveloperPanel(sectionId, button) {
  const content = document.getElementById('developer-panel-content');
  const target = document.getElementById(sectionId);
  if (!content || !target) return;

  const isOpen = !content.hidden && !target.hidden;
  DEVELOPER_PANEL_IDS.forEach(id => {
    const panel = document.getElementById(id);
    if (panel) {
      panel.hidden = true;
      panel.style.display = "";
    }
  });
  document.querySelectorAll('.developer-panel-tab').forEach(tab => {
    tab.classList.remove('active');
    tab.setAttribute('aria-expanded','false');
  });

  if (isOpen) {
    content.hidden = true;
    return;
  }

  content.hidden = false;
  content.style.display = "block";
  target.hidden = false;
  target.style.display = "";
  const activeTab = button || document.querySelector(
    `.developer-panel-tab[data-panel-section="${sectionId.replace('-control-panel','').replace('-panel-content','')}"]`
  );
  if (activeTab) {
    activeTab.classList.add('active');
    activeTab.setAttribute('aria-expanded','true');
  }
}



/* Сдвигаем информационную шторку под фактическую высоту панели управления. */
(function syncDrawerBelowDeveloperPanel() {
  function updateDrawerOffset() {
    const panel = document.getElementById("developer-panel");
    if (!panel) return;
    const rect = panel.getBoundingClientRect();
    const bottom = Math.max(0, Math.ceil(rect.bottom));
    const height = Math.max(0, Math.ceil(panel.offsetHeight));
    const header = document.querySelector("body > .header");
    const headerHeight = header ? Math.max(0, Math.ceil(header.offsetHeight)) : 52;
    document.documentElement.style.setProperty("--developer-panel-bottom", bottom + "px");
    document.documentElement.style.setProperty("--developer-panel-height", height + "px");
    document.documentElement.style.setProperty("--site-header-height", headerHeight + "px");
  }

  function init() {
    const panel = document.getElementById("developer-panel");
    if (!panel) return;
    updateDrawerOffset();

    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(updateDrawerOffset);
      observer.observe(panel);
      const content = document.getElementById("developer-panel-content");
      if (content) observer.observe(content);
    }

    window.addEventListener("resize", updateDrawerOffset, { passive: true });
    window.addEventListener("orientationchange", updateDrawerOffset, { passive: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();


/* РАЗДЕЛ «ЗАПРОСЫ»: монолитный аккордеон с клавиатурной навигацией */
(function initRequestsMonolith() {
  const root = document.querySelector('#sideDrawer [data-drawer-panel="requests"]');
  if (!root) return;
  const items = Array.from(root.querySelectorAll('.requests-monolith-item'));
  if (!items.length) return;

  function setOpen(item, open, moveFocus) {
    const button = item.querySelector('.requests-monolith-trigger');
    const content = item.querySelector('.requests-monolith-content');
    item.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', String(open));
    content.hidden = !open;
    if (moveFocus) button.focus();
  }

  items.forEach((item, index) => {
    const button = item.querySelector('.requests-monolith-trigger');
    button.addEventListener('click', () => {
      const shouldOpen = !item.classList.contains('is-open');
      items.forEach(other => setOpen(other, false, false));
      if (shouldOpen) setOpen(item, true, false);
    });

    button.addEventListener('keydown', event => {
      let next = index;
      if (event.key === 'ArrowDown') next = (index + 1) % items.length;
      else if (event.key === 'ArrowUp') next = (index - 1 + items.length) % items.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = items.length - 1;
      else return;
      event.preventDefault();
      items[next].querySelector('.requests-monolith-trigger').focus();
    });
  });

  const initiallyOpen = items.find(item => item.classList.contains('is-open'));
  items.forEach(item => setOpen(item, item === initiallyOpen, false));
})();


/* ФОРМАТ РАБОТЫ — аккордеон и анимация блоков ритма */
(function initFormatWorkPanel() {
  const root = document.querySelector('#sideDrawer [data-drawer-panel="format"]');
  if (!root) return;
  const data = [
    { num:"01", title:"Бесплатная диагностическая сессия", expandable:false, meta:"", details:"" },
    { num:"02", title:"Индивидуальная терапия", expandable:true, meta:"50 минут · 40–50 € / 4000–5000 ₽", details:"Длительная индивидуальная терапия — это процесс глубокого изучения ваших переживаний; бережно исследуем актуальные запросы, внутренние опоры и повторяющиеся сценарии в спокойном контакте." },
    { num:"03", title:"Работа с подростками", expandable:true, meta:"50 минут · 40–50 € / 4000–5000 ₽", details:"Индивидуальная терапевтическая работа с подростками с учетом их возраста, внутренней динамики, семейной системы и социальной среды." },
    { num:"04", title:"Работа с парами", expandable:true, meta:"60–90 минут · 60–80 € / 6000–8000 ₽", details:"Совместная работа с отношениями, повторяющимися конфликтами, эмоциональной дистанцией и трудностями взаимопонимания в паре." }
  ];
  let openIndex = -1;
  const container = root.querySelector('#fw-formats-container');
  if (!container) return;

  function render() {
    container.innerHTML = data.map((item, index) => {
      const open = item.expandable && openIndex === index;
      const sign = item.expandable ? (open ? "−" : "+") : "";
      return `
        <article class="fw-format-entry">
          <button type="button" data-format-index="${index}" ${item.expandable ? `aria-expanded="${open}" aria-controls="fw-format-content-${index}"` : "disabled"}
            class="fw-format-btn ${item.expandable ? "is-expandable" : ""} ${open ? "is-open" : ""}">
            <span class="fw-format-num">${item.num}</span>
            <span class="fw-format-title">${item.title}</span>
            <span class="fw-format-sign" aria-hidden="true">${sign}</span>
          </button>
          ${item.expandable ? `
            <div class="fw-accordion-wrap ${open ? "is-open" : ""}" id="fw-format-content-${index}">
              <div class="fw-accordion-clip"><div class="fw-accordion-body">
                <p class="fw-price-meta">${item.meta}</p>
                <p class="fw-format-details">${item.details}</p>
              </div></div>
            </div>` : ""}
        </article>`;
    }).join("");
    container.querySelectorAll(".fw-format-btn.is-expandable").forEach(button => {
      button.addEventListener("click", () => {
        const actualIndex = Number(button.dataset.formatIndex);
        openIndex = openIndex === actualIndex ? -1 : actualIndex;
        render();
      });
    });
  }
  render();

  /* Повторяемый reveal: вниз — после полного входа карточки,
     вверх — когда в область просмотра входит не менее трети карточки. */
  const rhythmSection = root.querySelector('#fw-rhythm-section');
  const cards = Array.from(root.querySelectorAll('.fw-rhythm-card'));
  const viewport = root.closest('.viewport') || document.querySelector('#sideDrawer .viewport');
  if (rhythmSection && cards.length && viewport) {
    let framePending = false;

    function updateRhythmReveal() {
      framePending = false;
      const viewportRect = viewport.getBoundingClientRect();
      const viewTop = viewportRect.top;
      const viewBottom = viewportRect.bottom;
      const viewHeight = viewport.clientHeight || viewportRect.height;

      const sectionRect = rhythmSection.getBoundingClientRect();
      const groupOutside = sectionRect.bottom <= viewTop || sectionRect.top >= viewBottom;
      if (groupOutside) rhythmSection.classList.remove('is-visible');

      let anyCardVisible = false;
      cards.forEach(card => {
        const rect = card.getBoundingClientRect();
        const fullyOutside = rect.bottom <= viewTop || rect.top >= viewBottom;
        const visibleHeight = Math.max(0, Math.min(rect.bottom, viewBottom) - Math.max(rect.top, viewTop));
        const visibleRatio = rect.height ? visibleHeight / rect.height : 0;
        /* Не ждём полного размещения карточки во viewport:
           достаточно, чтобы в него вошла треть карточки, при любом направлении прокрутки. */
        const shouldReveal = visibleRatio >= 1 / 3;

        if (fullyOutside) {
          card.classList.remove('is-revealed');
        } else {
          anyCardVisible = true;
          if (shouldReveal && !card.classList.contains('is-revealed')) {
            card.classList.add('is-revealed');
          }
        }
      });

      if (!anyCardVisible) rhythmSection.classList.remove('is-visible');
      else if (cards.some(card => card.classList.contains('is-revealed'))) {
        rhythmSection.classList.add('is-visible');
      }
    }

    function scheduleRhythmReveal() {
      if (framePending) return;
      framePending = true;
      window.requestAnimationFrame(updateRhythmReveal);
    }

    viewport.addEventListener('scroll', scheduleRhythmReveal, { passive: true });
    window.addEventListener('resize', scheduleRhythmReveal, { passive: true });
    scheduleRhythmReveal();
  }
})();

/* Интерактивная композиция «Три измерения целостности». */
(function initMethodDimensionsConstellation() {
  const root = document.querySelector('#sideDrawer [data-drawer-panel="method"] [data-method-dimensions]');
  if (!root) return;

  const dimensions = [
    { num: "01", title: "Психический уровень", en: "PSYCHOLOGY", text: "Внутренние конфликты, бессознательные сценарии, защитные механизмы и история привязанности." },
    { num: "02", title: "Социальный контекст", en: "SOCIAL CONTEXT", text: "Культурная среда, семейная система, профессиональная нагрузка и качество отношений с другими." },
    { num: "03", title: "Биологический ресурс", en: "PHYSIOLOGY", text: "Соматическое здоровье, нейробиология стресса, истощение нервной системы и телесные реакции." }
  ];
  const field = root.querySelector('[data-dimensions-field]');
  const counter = root.querySelector('[data-dimensions-counter]');
  const monograms = Array.from(root.querySelectorAll('[data-monogram]'));
  if (!field || !counter) return;

  let pinnedIndex = -1;
  let hoveredIndex = -1;

  function updateMonogram() {
    const active = hoveredIndex !== -1 ? hoveredIndex : pinnedIndex;
    monograms.forEach((item, index) => item.classList.toggle('is-visible', index === active));
  }

  function render() {
    field.innerHTML = '<div class="method-dimensions-constellation">' +
      dimensions.map((item, index) => {
        const pinned = pinnedIndex === index;
        return '<div class="method-dimensions-node coord-' + (index + 1) + (pinned ? ' is-pinned' : '') + '"' +
          ' data-dimension-index="' + index + '" role="button" tabindex="0" aria-pressed="' + pinned + '"' +
          ' aria-label="' + item.title + '. Нажмите, чтобы закрепить описание">' +
          '<div class="method-dimensions-head">' +
            '<span class="method-dimensions-num">' + item.num + '</span>' +
            '<div class="method-dimensions-title-stack">' +
              '<h2 class="method-dimensions-title">' + item.title + '</h2>' +
              '<span class="method-dimensions-en">' + item.en + '</span>' +
            '</div>' +
            '<span class="method-dimensions-pin" aria-hidden="true"></span>' +
          '</div>' +
          '<div class="method-dimensions-reveal"><p>' + item.text + '</p></div>' +
        '</div>';
      }).join('') + '</div>';

    counter.textContent = pinnedIndex >= 0 ? dimensions[pinnedIndex].num + ' — 03' : '01 — 03';
    updateMonogram();
  }

  field.addEventListener('pointerover', event => {
    const node = event.target.closest('[data-dimension-index]');
    if (!node || !field.contains(node)) return;
    hoveredIndex = Number(node.dataset.dimensionIndex);
    updateMonogram();
  });
  field.addEventListener('pointerout', event => {
    const node = event.target.closest('[data-dimension-index]');
    if (!node || node.contains(event.relatedTarget)) return;
    hoveredIndex = -1;
    updateMonogram();
  });
  field.addEventListener('click', event => {
    const node = event.target.closest('[data-dimension-index]');
    if (!node || !field.contains(node)) return;
    const index = Number(node.dataset.dimensionIndex);
    pinnedIndex = pinnedIndex === index ? -1 : index;
    render();
    const next = field.querySelector('[data-dimension-index="' + index + '"]');
    if (next) next.focus({ preventScroll: true });
  });
  field.addEventListener('keydown', event => {
    const node = event.target.closest('[data-dimension-index]');
    if (!node || !['Enter', ' '].includes(event.key)) return;
    event.preventDefault();
    node.click();
  });

  render();
})();


/* ==========================================
   СОВРЕМЕННАЯ ВЕБ-ПАЛИТРА ЦВЕТА
   Собственный Chromium-style picker вместо системного диалога ОС
========================================== */
(() => {
  const sources = Array.from(document.querySelectorAll('input[type="color"]'));
  if (!sources.length) return;

  const presets = [
    "#263746", "#39475E", "#526B78", "#397A78",
    "#6F8D83", "#A9B9A8", "#D6AD76", "#C18B5B",
    "#A86F62", "#8A6478", "#746B91", "#E8E1D5"
  ];

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const toHex = value => "#" + value.map(v => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase();
  const hsvToRgb = (h, s, v) => {
    const c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c;
    let rgb = h < 60 ? [c,x,0] : h < 120 ? [x,c,0] : h < 180 ? [0,c,x] : h < 240 ? [0,x,c] : h < 300 ? [x,0,c] : [c,0,x];
    return rgb.map(n => (n + m) * 255);
  };
  const rgbToHsv = hex => {
    const raw = hex.replace("#", "");
    const r = parseInt(raw.slice(0,2),16)/255, g = parseInt(raw.slice(2,4),16)/255, b = parseInt(raw.slice(4,6),16)/255;
    const max = Math.max(r,g,b), min = Math.min(r,g,b), d = max-min;
    let h = 0;
    if (d) {
      if (max === r) h = 60 * (((g-b)/d) % 6);
      else if (max === g) h = 60 * ((b-r)/d + 2);
      else h = 60 * ((r-g)/d + 4);
    }
    return { h: (h+360)%360, s: max ? d/max : 0, v: max };
  };

  sources.forEach(source => {
    const wrap = document.createElement("div");
    wrap.className = "web-color-picker";
    wrap.innerHTML = `
      <button class="web-color-trigger" type="button" aria-label="Выбрать цвет" aria-expanded="false">
        <span class="web-color-preview"></span><span class="web-color-trigger-value"></span><span class="web-color-chevron" aria-hidden="true">⌄</span>
      </button>
      <div class="web-color-popover" hidden>
        <div class="web-color-popover-head"><span>Выбор цвета</span><button class="web-color-close" type="button" aria-label="Закрыть">×</button></div>
        <div class="web-color-sv" role="slider" tabindex="0" aria-label="Насыщенность и яркость"><span class="web-color-sv-cursor"></span></div>
        <div class="web-color-hue-row"><span>Оттенок</span><input class="web-color-hue" type="range" min="0" max="360" value="160" aria-label="Оттенок"></div>
        <div class="web-color-hex-row"><label>HEX<input class="web-color-hex" type="text" maxlength="7" spellcheck="false" aria-label="HEX цвет"></label><span class="web-color-current"></span></div>
        <div class="web-color-presets-label">Быстрый выбор</div><div class="web-color-presets"></div>
      </div>`;
    source.insertAdjacentElement("afterend", wrap);
    source.classList.add("web-color-source");
    const trigger = wrap.querySelector(".web-color-trigger");
    const pop = wrap.querySelector(".web-color-popover");
    const preview = wrap.querySelector(".web-color-preview");
    const triggerValue = wrap.querySelector(".web-color-trigger-value");
    const sv = wrap.querySelector(".web-color-sv");
    const cursor = wrap.querySelector(".web-color-sv-cursor");
    const hue = wrap.querySelector(".web-color-hue");
    const hex = wrap.querySelector(".web-color-hex");
    const current = wrap.querySelector(".web-color-current");
    const presetBox = wrap.querySelector(".web-color-presets");
    let state = rgbToHsv(source.value || "#397A78");

    presets.forEach(color => {
      const chip = document.createElement("button");
      chip.type = "button"; chip.className = "web-color-chip";
      chip.style.backgroundColor = color; chip.setAttribute("aria-label", color);
      chip.addEventListener("click", () => applyHex(color));
      presetBox.appendChild(chip);
    });

    function paint() {
      const color = toHex(hsvToRgb(state.h,state.s,state.v));
      source.value = color.toLowerCase();
      preview.style.background = color;
      triggerValue.textContent = color;
      hex.value = color;
      current.textContent = color;
      hue.value = Math.round(state.h);
      sv.style.backgroundColor = `hsl(${state.h}, 100%, 50%)`;
      cursor.style.left = (state.s*100)+"%";
      cursor.style.top = ((1-state.v)*100)+"%";
      source.dispatchEvent(new Event("input", { bubbles: true }));
      source.dispatchEvent(new Event("change", { bubbles: true }));
    }
    function applyHex(value) {
      if (!/^#?[0-9a-f]{6}$/i.test(value)) return;
      const normalized = value.startsWith("#") ? value : "#"+value;
      state = rgbToHsv(normalized);
      paint();
    }
    function open() {
      document.querySelectorAll(".web-color-popover:not([hidden])").forEach(other => {
        if (other !== pop) { other.hidden = true; other.closest(".web-color-picker")?.querySelector(".web-color-trigger")?.setAttribute("aria-expanded","false"); }
      });
      pop.hidden = false; trigger.setAttribute("aria-expanded","true");
      state = rgbToHsv(source.value);
      paint();
      const anchor = trigger.getBoundingClientRect();
      const popHeight = pop.offsetHeight;
      const left = clamp(anchor.left, 10, window.innerWidth - pop.offsetWidth - 10);
      const top = anchor.bottom + popHeight + 12 <= window.innerHeight
        ? anchor.bottom + 9
        : Math.max(10, anchor.top - popHeight - 9);
      pop.style.left = left + "px";
      pop.style.top = top + "px";
    }
    trigger.addEventListener("click", () => pop.hidden ? open() : (pop.hidden=true,trigger.setAttribute("aria-expanded","false")));
    wrap.querySelector(".web-color-close").addEventListener("click", () => { pop.hidden=true; trigger.setAttribute("aria-expanded","false"); });
    hue.addEventListener("input", () => { state.h=Number(hue.value); paint(); });
    hex.addEventListener("change", () => applyHex(hex.value));
    hex.addEventListener("keydown", event => { if(event.key==="Enter"){event.preventDefault();applyHex(hex.value);} });
    const setSV = event => {
      const rect = sv.getBoundingClientRect();
      state.s=clamp((event.clientX-rect.left)/rect.width,0,1);
      state.v=1-clamp((event.clientY-rect.top)/rect.height,0,1);
      paint();
    };
    sv.addEventListener("pointerdown", event => { sv.setPointerCapture(event.pointerId); setSV(event); });
    sv.addEventListener("pointermove", event => { if(event.buttons) setSV(event); });
    sv.addEventListener("keydown", event => {
      const step=event.shiftKey?.1:.02;
      if(event.key==="ArrowLeft") state.s=clamp(state.s-step,0,1);
      else if(event.key==="ArrowRight") state.s=clamp(state.s+step,0,1);
      else if(event.key==="ArrowUp") state.v=clamp(state.v+step,0,1);
      else if(event.key==="ArrowDown") state.v=clamp(state.v-step,0,1);
      else return;
      event.preventDefault();paint();
    });
    document.addEventListener("pointerdown", event => {
      if (!wrap.contains(event.target) && !pop.hidden) { pop.hidden=true; trigger.setAttribute("aria-expanded","false"); }
    });
    document.addEventListener("keydown", event => {
      if(event.key==="Escape" && !pop.hidden) { pop.hidden=true;trigger.setAttribute("aria-expanded","false");trigger.focus(); }
    });
    paint();
  });
})();


/* HERO SPOT — три независимых световых эффекта с отдельным сохранением настроек. */
(function initHeroSpotControls(){
  const firstWrapper=document.querySelector('.hero-spot-wrapper');
  if(!firstWrapper)return;
  const defaults={x:16,y:10,w:520,h:620,arch:190,skew:0,blur:14,top:72,mid:48,rim:55,color:'#A3AD8A',blend:'normal'};
  const key='psychologistHeroSpotSettingsV2';
  const enabledKey='psychologistHeroSpotsEnabled';
  const individualEnabledKey='psychologistHeroSpotsIndividualEnabled';
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,Number(v)));
  let spotsEnabled=true;
  try{const savedEnabled=localStorage.getItem(enabledKey);if(savedEnabled!==null)spotsEnabled=savedEnabled==='true';}catch(e){}
  let saved={};
  try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{};}catch(e){}
  if(!saved[1]){try{saved[1]=JSON.parse(localStorage.getItem('psychologistHeroSpotSettings')||'{}')||{};}catch(e){}}
  const effects=[1,2,3].map(id=>({...defaults,...(saved[id]||{})}));
  let individualEnabled=[true,true,true];
  try{const savedIndividual=JSON.parse(localStorage.getItem(individualEnabledKey)||'null');if(Array.isArray(savedIndividual))individualEnabled=savedIndividual.map(Boolean).slice(0,3).concat([true,true,true]).slice(0,3);}catch(e){}
  const wrappers=[firstWrapper];
  firstWrapper.id='hero-spot-wrapper-1';
  /* Keep spot coordinates in the same visual stage as the room background.
     The wrapper used to be a sibling of .hero-visual, so its percentages were
     measured against the editorial section instead of the image stage. */
  const visual=document.querySelector('html.home-page .hero-visual');
  const portrait=visual&&visual.querySelector('.hero-portrait');
  if(visual){
    if(portrait)visual.insertBefore(firstWrapper,portrait);
    else visual.appendChild(firstWrapper);
  }

  function cloneEffect(source,id){
    const clone=source.cloneNode(true);
    clone.id='hero-spot-wrapper-'+id;
    const idMap=new Map();
    clone.querySelectorAll('[id]').forEach(node=>{
      const oldId=node.id, newId=oldId+'-'+id;
      idMap.set(oldId,newId);
      node.id=newId;
    });
    clone.querySelectorAll('*').forEach(node=>{
      Array.from(node.attributes).forEach(attr=>{
        if(attr.name==='id')return;
        let value=attr.value;
        idMap.forEach((newId,oldId)=>{
          value=value.replaceAll('url(#'+oldId+')','url(#'+newId+')');
          if(value==='#'+oldId)value='#'+newId;
        });
        if(value!==attr.value)node.setAttribute(attr.name,value);
      });
    });
    source.parentNode.insertBefore(clone,source.nextSibling);
    return clone;
  }
  wrappers.push(cloneEffect(firstWrapper,2));
  wrappers.push(cloneEffect(firstWrapper,3));

  let active=1;
  function save(){
    try{localStorage.setItem(key,JSON.stringify(Object.fromEntries(effects.map((v,i)=>[i+1,v]))));}catch(e){}
  }
  function applyEffect(id){
    const state=effects[id-1], wrapper=wrappers[id-1];
    if(!wrapper)return;
    const path=wrapper.querySelector('[id^="heroSpotPath"]');
    const rim=wrapper.querySelector('path[id^="heroSpotRim"]');
    const gradient=wrapper.querySelector('linearGradient[id*="Dissolve"]');
    const rimGradient=wrapper.querySelector('linearGradient[id*="RimGradient"]');
    const blur=wrapper.querySelector('filter[id*="Blur"] feGaussianBlur');
    if(!path||!rim||!gradient||!rimGradient||!blur)return;

    /* Keep every generated spot visibly mounted in the hero image stage. */
    wrapper.style.display='block';
    wrapper.style.position='absolute';
    wrapper.style.zIndex='1';
    wrapper.style.opacity='1';
    const svg=wrapper.querySelector('svg');
    if(svg){svg.style.display='block';svg.style.opacity='1';}
    path.style.opacity='1';

    path.setAttribute('fill','url(#'+gradient.id+')');
    rim.setAttribute('stroke','url(#'+rimGradient.id+')');
    wrapper.style.left=state.x+'%';
    wrapper.style.top=state.y+'%';
    wrapper.style.width='min('+state.w+'px, 100%)';
    wrapper.style.height=clamp(state.h,220,1400)+'px';
    wrapper.style.visibility=(spotsEnabled && individualEnabled[id-1])?'visible':'hidden';
    wrapper.style.mixBlendMode=state.blend;

    const a=clamp(state.arch,60,300),skew=clamp(state.skew,-90,90);
    /* A closed, curved blob: no flat bottom edge or fixed lower anchor.
       The tilt shifts both sides and both curves, so the whole shape deforms. */
    const leftY=300+skew*.35,rightY=300-skew*.35;
    const topY=300-a*1.3,bottomY=300+a*1.3;
    const topControl=300-a*1.05,bottomControl=300+a*1.05;
    const d='M 250,'+topY+
      ' C '+(250+160+skew*.35)+','+topControl+' 485,'+(topControl+45)+' 485,'+rightY+
      ' C 485,'+(bottomControl-45)+' '+(250+160-skew*.35)+','+bottomControl+' 250,'+bottomY+
      ' C '+(250-160-skew*.35)+','+bottomControl+' 15,'+(bottomControl-45)+' 15,'+leftY+
      ' C 15,'+(topControl+45)+' '+(250-160+skew*.35)+','+topControl+' 250,'+topY+' Z';
    path.setAttribute('d',d);
    rim.setAttribute('d','M 15,'+leftY+' C '+(15+skew)+','+topControl+' '+(485+skew)+','+topControl+' 485,'+rightY);
    gradient.querySelectorAll('stop').forEach((stop,i)=>{
      stop.setAttribute('stop-color',state.color);
      stop.setAttribute('stop-opacity',i===0?state.top/100:(i===1?state.mid/100:0));
    });
    blur.setAttribute('stdDeviation',state.blur);
    rimGradient.querySelectorAll('stop').forEach((stop,i)=>{stop.setAttribute('stop-color','#F6F3EC');stop.setAttribute('stop-opacity',i===0?'0.95':'0');});
    rim.setAttribute('opacity',state.rim/100);
  }
  function syncControls(){
    const state=effects[active-1];
    const fields={x:['%',0,100],y:['%',-25,100],w:[' px',260,720],h:[' px',220,1400],arch:['',60,300],skew:['',-90,90],blur:[' px',0,40],top:['%',0,100],mid:['%',0,100],rim:['%',0,100]};
    Object.entries(fields).forEach(([k,[unit,min,max]])=>{
      const input=document.getElementById('spot-'+k),out=document.getElementById('spot-val-'+k);
      if(input)input.value=clamp(state[k],min,max);
      if(out)out.textContent=Math.round(state[k])+unit;
    });
    const color=document.getElementById('spot-color'),colorOut=document.getElementById('spot-val-color'),blend=document.getElementById('spot-blend');
    if(color)color.value=state.color;
    if(colorOut)colorOut.textContent=state.color.toUpperCase();
    if(blend)blend.value=state.blend;
    document.querySelectorAll('[data-spot-effect]').forEach(button=>{
      const selected=Number(button.dataset.spotEffect)===active;
      button.classList.toggle('is-active',selected);
      button.setAttribute('aria-pressed',String(selected));
    });
  }
  function applyAll(){wrappers.forEach((_,i)=>applyEffect(i+1));save();}
  function syncIndividualToggles(){individualEnabled.forEach((enabled,i)=>{const input=document.getElementById('spot-enabled-'+(i+1));if(input)input.checked=enabled;});}
  window.updateHeroSpot=(name,value)=>{
    if(!(name in defaults))return;
    effects[active-1][name]=['color','blend'].includes(name)?value:Number(value);
    applyEffect(active);
    save();
    const out=document.getElementById('spot-val-'+name);
    if(out&&name==='color')out.textContent=value.toUpperCase();
  };
  document.querySelectorAll('[data-spot-effect]').forEach(button=>button.addEventListener('click',()=>{
    active=Number(button.dataset.spotEffect);
    syncControls();
  }));
  [1,2,3].forEach(id=>{const input=document.getElementById('spot-enabled-'+id);if(input)input.addEventListener('change',()=>{individualEnabled[id-1]=input.checked;applyEffect(id);try{localStorage.setItem(individualEnabledKey,JSON.stringify(individualEnabled));}catch(e){}});});
  const toggle=document.getElementById('spot-toggle');
  function syncSpotToggle(){
    if(!toggle)return;
    toggle.textContent=spotsEnabled?'Выключить пятна':'Включить пятна';
    toggle.setAttribute('aria-pressed',String(spotsEnabled));
  }
  if(toggle)toggle.addEventListener('click',()=>{
    spotsEnabled=!spotsEnabled;
    wrappers.forEach((_,i)=>applyEffect(i+1));
    try{localStorage.setItem(enabledKey,String(spotsEnabled));}catch(e){}
    syncSpotToggle();
  });
  const reset=document.getElementById('spot-reset');
  if(reset)reset.addEventListener('click',()=>{
    effects[active-1]={...defaults};
    applyEffect(active);
    syncControls();
    save();
  });
  applyAll();
  syncControls();
  syncSpotToggle();
  syncIndividualToggles();
})();


/* =========================================================
   HOMEPAGE HERO — MASK, LIGHT, PHOTO AND DIVIDER CONTROLS
   One shared alpha mask is applied to both the portrait and
   the room background; the modes never stack or compete.
========================================================= */
(function initHeroVisualControls() {
  const root = document.querySelector('html.home-page');
  const portrait = document.querySelector('html.home-page .hero-portrait');
  const background = document.querySelector('html.home-page .hero-background');
  const visual = document.querySelector('html.home-page .hero-visual');
  if (!root || !portrait || !background || !visual) return;

  const defaults = {
    left: 38, rough: 22, frequency: 34, soft: 15,
    light: 42, grain: 10, grainEnabled: true,
    scale: 100, x: 0, y: 0, bgMoveRight: 0, bgMoveLeft: 0, bgMoveDown: 0, bgMoveUp: 0, mode: 'organic', divider: 'fade',
    bgBrightness: 100, bgContrast: 100, bgSaturation: 100, bgWarmth: 0, bgBlur: 0, bgOriginal: false,
    portraitBrightness: 100, portraitContrast: 100, portraitSaturation: 100, portraitWarmth: 0, portraitOriginal: false
  };
  const storageKey = 'psychologistHeroVisualControlsV1';
  let state = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || '{}');
    if (saved && typeof saved === 'object') state = { ...defaults, ...saved };
  } catch (error) {}

  const inputIds = {
    left: 'hero-mask-left',
    rough: 'hero-mask-rough',
    frequency: 'hero-mask-frequency',
    soft: 'hero-mask-soft',
    light: 'hero-light-strength',
    grain: 'hero-grain-strength',
    scale: 'hero-photo-scale',
    x: 'hero-photo-x',
    y: 'hero-photo-y'
  };
  const outputIds = {
    left: 'hero-mask-left-value',
    rough: 'hero-mask-rough-value',
    frequency: 'hero-mask-frequency-value',
    soft: 'hero-mask-soft-value',
    light: 'hero-light-strength-value',
    grain: 'hero-grain-strength-value',
    scale: 'hero-photo-scale-value',
    x: 'hero-photo-x-value',
    y: 'hero-photo-y-value'
  };
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const smoothstep = (a, b, x) => {
    const t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const hash = (x, y, seed) => {
    const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
    return n - Math.floor(n);
  };
  function noise(x, y, seed) {
    const ix = Math.floor(x), iy = Math.floor(y);
    let fx = x - ix, fy = y - iy;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed);
    const c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed);
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
  }
  function fbm(x, y, seed) {
    return noise(x, y, seed) * .55 +
      noise(x * 2.03, y * 2.03, seed + 7) * .29 +
      noise(x * 4.11, y * 4.11, seed + 19) * .16;
  }

  let maskUrl = '';
  function buildMask() {
    const width = 480, height = 640;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    const pixels = context.createImageData(width, height);
    const data = pixels.data;
    const left = Number(state.left) / 100;
    const organic = state.mode === 'organic';
    const rough = organic ? Number(state.rough) / 100 : 0;
    const frequency = Number(state.frequency) / 100;
    const softness = Number(state.soft) / 1000 + .004;

    for (let y = 0; y < height; y++) {
      const v = y / height;
      for (let x = 0; x < width; x++) {
        const u = x / width;
        const index = (y * width + x) * 4;
        const broad = fbm(u * frequency * 8 + 2, v * frequency * 8 + 4, 17.3) - .5;
        const fine = fbm(u * frequency * 17 + 11, v * frequency * 17 + 3, 50.3) - .5;
        const leftShift = (broad * .78 + fine * .22) * rough * .30;
        const leftAlpha = smoothstep(left + leftShift - softness, left + leftShift + softness, u);
        let alpha = leftAlpha;
        if (u >= .985) alpha = 1;
        data[index] = 255;
        data[index + 1] = 255;
        data[index + 2] = 255;
        data[index + 3] = Math.round(alpha * 255);
      }
    }
    context.putImageData(pixels, 0, 0);
    maskUrl = 'url("' + canvas.toDataURL('image/png') + '")';
    [portrait, background].forEach(element => {
      element.style.setProperty('mask-image', maskUrl, 'important');
      element.style.setProperty('-webkit-mask-image', maskUrl, 'important');
      element.style.setProperty('mask-repeat', 'no-repeat', 'important');
      element.style.setProperty('-webkit-mask-repeat', 'no-repeat', 'important');
      element.style.setProperty('mask-size', '100% 100%', 'important');
      element.style.setProperty('-webkit-mask-size', '100% 100%', 'important');
      element.style.setProperty('mask-mode', 'alpha', 'important');
    });
  }

  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch (error) {}
  }
  function syncInputs() {
    Object.entries(inputIds).forEach(([key, id]) => {
      const input = document.getElementById(id);
      const output = document.getElementById(outputIds[key]);
      if (!input) return;
      input.value = state[key];
      if (!output) return;
      const unit = ['left', 'light', 'grain', 'scale'].includes(key) ? '%' :
        (key === 'x' || key === 'y' ? ' px' : '');
      output.textContent = String(state[key]) + unit;
    });
    const texture = document.getElementById('hero-grain-enabled');
    if (texture) texture.checked = Boolean(state.grainEnabled);
  }
  function applyPhoto() {
    portrait.style.setProperty('--hero-photo-scale', String(Number(state.scale) / 100));
    portrait.style.setProperty('--hero-photo-offset-x', Number(state.x) + 'px');
    portrait.style.setProperty('--hero-photo-offset-y', Number(state.y) + 'px');
  }

  /* Move only the room photograph in the right-hand background layer.
     The left/right and up/down sliders combine into independent X/Y offsets. */
  function applyBackgroundPhotoPosition() {
    const x = Number(state.bgMoveRight) - Number(state.bgMoveLeft);
    const y = Number(state.bgMoveDown) - Number(state.bgMoveUp);
    background.style.setProperty('--hero-bg-photo-x', x + 'px');
    background.style.setProperty('--hero-bg-photo-y', y + 'px');
  }
  function syncBackgroundMoveControls() {
    const controls = [
      ['bgMoveRight', 'hero-bg-move-right', 'hero-bg-move-right-value'],
      ['bgMoveLeft', 'hero-bg-move-left', 'hero-bg-move-left-value'],
      ['bgMoveDown', 'hero-bg-move-down', 'hero-bg-move-down-value'],
      ['bgMoveUp', 'hero-bg-move-up', 'hero-bg-move-up-value']
    ];
    controls.forEach(([key, inputId, outputId]) => {
      const input = document.getElementById(inputId);
      const output = document.getElementById(outputId);
      if (input) input.value = state[key];
      if (output) output.textContent = state[key] + ' px';
    });
  }
  function applyAtmosphere() {
    visual.style.setProperty('--hero-light-strength', String(Number(state.light) / 100));
    visual.style.setProperty('--hero-grain-strength',
      state.grainEnabled ? String(Number(state.grain) / 100) : '0');
  }
  function applyDivider(styleName) {
    const divider = document.querySelector('.hero-nav-divider');
    if (!divider) return;
    const safeStyle = ['fade', 'glow', 'mist'].includes(styleName) ? styleName : 'fade';
    divider.classList.remove('divider-fade', 'divider-glow', 'divider-mist');
    divider.classList.add('divider-' + safeStyle);
    document.querySelectorAll('[data-hero-divider-style]').forEach(button => {
      const active = button.dataset.heroDividerStyle === safeStyle;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    state.divider = safeStyle;
  }
  function setMode(mode) {
    state.mode = mode === 'simple' ? 'simple' : 'organic';
    const organicButton = document.getElementById('hero-mask-organic');
    const simpleButton = document.getElementById('hero-mask-simple');
    if (organicButton) {
      organicButton.classList.toggle('is-active', state.mode === 'organic');
      organicButton.setAttribute('aria-pressed', String(state.mode === 'organic'));
    }
    if (simpleButton) {
      simpleButton.classList.toggle('is-active', state.mode === 'simple');
      simpleButton.setAttribute('aria-pressed', String(state.mode === 'simple'));
    }
    document.querySelectorAll('[data-organic-only]').forEach(row => {
      const disabled = state.mode !== 'organic';
      const slider = row.querySelector('input');
      if (slider) slider.disabled = disabled;
      row.classList.toggle('is-disabled', disabled);
    });
    buildMask();
    save();
  }

  Object.entries(inputIds).forEach(([key, id]) => {
    const input = document.getElementById(id);
    if (!input) return;
    input.addEventListener('input', () => {
      state[key] = Number(input.value);
      syncInputs();
      if (['left', 'rough', 'frequency', 'soft'].includes(key)) buildMask();
      else if (['scale', 'x', 'y'].includes(key)) applyPhoto();
      else if (['light', 'grain'].includes(key)) applyAtmosphere();
      save();
    });
  });


  const colorInputs = {
    bgBrightness: 'hero-bg-brightness', bgContrast: 'hero-bg-contrast',
    bgSaturation: 'hero-bg-saturation', bgWarmth: 'hero-bg-warmth', bgBlur: 'hero-bg-blur',
    portraitBrightness: 'hero-portrait-brightness', portraitContrast: 'hero-portrait-contrast',
    portraitSaturation: 'hero-portrait-saturation', portraitWarmth: 'hero-portrait-warmth'
  };
  const colorOutputs = {
    bgBrightness: 'hero-bg-brightness-value', bgContrast: 'hero-bg-contrast-value',
    bgSaturation: 'hero-bg-saturation-value', bgWarmth: 'hero-bg-warmth-value', bgBlur: 'hero-bg-blur-value',
    portraitBrightness: 'hero-portrait-brightness-value', portraitContrast: 'hero-portrait-contrast-value',
    portraitSaturation: 'hero-portrait-saturation-value', portraitWarmth: 'hero-portrait-warmth-value'
  };
  function colorFilter(prefix, original) {
    if (original) return 'none';
    const brightness = Number(state[prefix + 'Brightness']) / 100;
    const contrast = Number(state[prefix + 'Contrast']) / 100;
    const saturation = Number(state[prefix + 'Saturation']) / 100;
    const warmth = Number(state[prefix + 'Warmth']) / 100;
    const blur = prefix === 'bg' ? Number(state.bgBlur) : 0;
    return 'brightness(' + brightness + ') contrast(' + contrast + ') saturate(' + saturation + ') sepia(' + warmth + ')' + (blur ? ' blur(' + blur + 'px)' : '');
  }
  function applyColorCorrection() {
    background.style.setProperty('filter', colorFilter('bg', state.bgOriginal), 'important');
    portrait.style.setProperty('filter', colorFilter('portrait', state.portraitOriginal), 'important');
  }
  function syncColorControls() {
    Object.entries(colorInputs).forEach(([key, id]) => {
      const input = document.getElementById(id);
      const output = document.getElementById(colorOutputs[key]);
      if (!input) return;
      input.value = state[key];
      if (output) output.textContent = String(state[key]) + (key === 'bgBlur' ? ' px' : '%');
    });
    const bgOriginal = document.getElementById('hero-bg-original');
    const portraitOriginal = document.getElementById('hero-portrait-original');
    if (bgOriginal) bgOriginal.checked = Boolean(state.bgOriginal);
    if (portraitOriginal) portraitOriginal.checked = Boolean(state.portraitOriginal);
  }
  function resetBackgroundColor() {
    Object.assign(state, { bgBrightness: 100, bgContrast: 100, bgSaturation: 100, bgWarmth: 0, bgBlur: 0, bgOriginal: false });
    syncColorControls(); applyColorCorrection(); save();
  }
  function resetPortraitColor() {
    Object.assign(state, { portraitBrightness: 100, portraitContrast: 100, portraitSaturation: 100, portraitWarmth: 0, portraitOriginal: false });
    syncColorControls(); applyColorCorrection(); save();
  }
  Object.entries(colorInputs).forEach(([key, id]) => {
    const input = document.getElementById(id);
    if (!input) return;
    input.addEventListener('input', () => {
      state[key] = Number(input.value);
      if (key.startsWith('bg')) state.bgOriginal = false;
      else state.portraitOriginal = false;
      syncColorControls(); applyColorCorrection(); save();
    });
  });
  document.getElementById('hero-bg-original')?.addEventListener('change', event => {
    state.bgOriginal = event.target.checked; applyColorCorrection(); save();
  });
  document.getElementById('hero-portrait-original')?.addEventListener('change', event => {
    state.portraitOriginal = event.target.checked; applyColorCorrection(); save();
  });
  document.getElementById('hero-bg-reset')?.addEventListener('click', resetBackgroundColor);
  document.getElementById('hero-portrait-reset')?.addEventListener('click', resetPortraitColor);
  document.getElementById('hero-color-original-reset')?.addEventListener('click', () => {
    resetBackgroundColor(); resetPortraitColor();
  });

  const grainToggle = document.getElementById('hero-grain-enabled');
  if (grainToggle) grainToggle.addEventListener('change', () => {
    state.grainEnabled = grainToggle.checked;
    applyAtmosphere();
    save();
  });

  const organicButton = document.getElementById('hero-mask-organic');
  const simpleButton = document.getElementById('hero-mask-simple');
  if (organicButton) organicButton.addEventListener('click', () => setMode('organic'));
  if (simpleButton) simpleButton.addEventListener('click', () => setMode('simple'));

  document.querySelectorAll('[data-hero-divider-style]').forEach(button => {
    button.addEventListener('click', () => {
      applyDivider(button.dataset.heroDividerStyle);
      save();
    });
  });

  syncInputs();
  syncColorControls();
  applyColorCorrection();
  applyPhoto();
  syncBackgroundMoveControls();
  applyBackgroundPhotoPosition();
  applyAtmosphere();
  applyDivider(state.divider);
  setMode(state.mode);
})();


/* Reliable, standalone binding for the four background-photo movement sliders.
   This runs independently of the portrait/mask controls above. */
(function bindHeroBackgroundPhotoMovement() {
  const background = document.querySelector('html.home-page .hero-background');
  if (!background) return;
  const storageKey = 'psychologistHeroVisualControlsV1';
  const controls = [
    ['bgMoveRight', 'hero-bg-move-right', 'hero-bg-move-right-value'],
    ['bgMoveLeft', 'hero-bg-move-left', 'hero-bg-move-left-value'],
    ['bgMoveDown', 'hero-bg-move-down', 'hero-bg-move-down-value'],
    ['bgMoveUp', 'hero-bg-move-up', 'hero-bg-move-up-value']
  ];
  let saved = {};
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) || '{}');
    if (parsed && typeof parsed === 'object') saved = parsed;
  } catch (error) {}
  const values = {};
  controls.forEach(([key, inputId, outputId]) => {
    const input = document.getElementById(inputId);
    const output = document.getElementById(outputId);
    const maxValue = (key === "bgMoveRight" || key === "bgMoveLeft") ? 5000 : 200;
    const value = Math.max(0, Math.min(maxValue, Number(saved[key]) || 0));
    values[key] = value;
    if (input) input.value = String(value);
    if (output) output.textContent = value + ' px';
    if (!input) return;
    input.addEventListener('input', () => {
      values[key] = Number(input.value);
      if (output) output.textContent = values[key] + ' px';
      apply();
      try {
        const current = JSON.parse(localStorage.getItem(storageKey) || '{}');
        current[key] = values[key];
        localStorage.setItem(storageKey, JSON.stringify(current));
      } catch (error) {}
    });
  });
  function apply() {
    const x = values.bgMoveRight - values.bgMoveLeft;
    const y = values.bgMoveDown - values.bgMoveUp;
    background.style.setProperty('--hero-bg-photo-x', x + 'px');
    background.style.setProperty('--hero-bg-photo-y', y + 'px');
  }
  apply();
})();
