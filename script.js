

/* =========================================
   ФОРМА ЗАПИСИ
========================================= */

/* Shared numeric clamp for the homepage visual controls. */
const siteClampNumber = (value, min, max) => Math.min(max, Math.max(min, Number(value) || 0));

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

/* Навигационные анимации отключены; обработчики информационных шторок сохранены. */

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

  function clearTransitionBlur(){
    sections.forEach(section=>{
      section.classList.remove("is-transition-blurring");
      section.style.removeProperty("--section-transition-blur");
      section.style.removeProperty("filter");
    });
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

      if(index===sections.length-1)return;

      const nextRect=sections[index+1].getBoundingClientRect();
      const progress=Math.max(0,Math.min(1,(startY-nextRect.top)/span));

      /* Blur is assigned once below, only to the outgoing panel whose
         following panel boundary is crossing the threshold. */

      /* Header changes at the very beginning of the actual blur transition,
         not when a tiny strip of the next section first becomes visible. */
      if(progress>=.08)activeFromTransition=index+1;
      else if(progress>0&&activeFromTransition===null)activeFromTransition=index;
    });

    /* Reset every panel first. The blur must never persist from an earlier
       frame, from a closed drawer, or on a panel that is not leaving. */
    sections.forEach(section=>{
      section.classList.remove("is-transition-blurring");
      section.style.removeProperty("--section-transition-blur");
      section.style.removeProperty("filter");
    });

    if(drawerOpen && !window.matchMedia("(prefers-reduced-motion: reduce)").matches){
      const stickyHeader=viewport.querySelector(":scope > .drawer-header");
      const headerBottom=stickyHeader
        ? Math.min(viewportRect.bottom,stickyHeader.getBoundingClientRect().bottom)
        : viewportRect.top;
      const contentHeight=Math.max(1,viewportRect.bottom-headerBottom);
      const blurStartY=headerBottom+contentHeight*.25;

      /* A section is outgoing only when the boundary to its next sibling
         enters the band between the 25% threshold and the sticky header.
         This excludes the currently resting section and all incoming panels. */
      for(let index=0;index<sections.length-1;index++){
        const boundaryY=sections[index+1].getBoundingClientRect().top;
        if(boundaryY<=blurStartY && boundaryY>headerBottom){
          const progress=Math.max(0,Math.min(1,
            (blurStartY-boundaryY)/Math.max(1,blurStartY-headerBottom)
          ));
          /* Keep a subtle, visible blur from the exact 25% threshold,
             then strengthen it smoothly as the outgoing panel approaches the header. */
          const blurValue=(0.8+3.4*progress).toFixed(3)+"px";
          const outgoing=sections[index];
          outgoing.style.setProperty("--section-transition-blur",blurValue);
          outgoing.style.setProperty("filter","blur("+blurValue+")","important");
          outgoing.classList.add("is-transition-blurring");
          break;
        }
      }
    }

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
    const reduceMotion=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if(instant || reduceMotion) viewport.scrollTop=destination;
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
    if(wasClosed){
      /*
       * The drawer may still be completing its opening/layout pass when the
       * homepage navigation is clicked. Defer the initial jump until the
       * shared viewport has a measurable scroll range; otherwise the browser
       * can clamp scrollTop to zero while the active tab already changes.
       */
      let layoutAttempts=0;
      const navigateWhenReady=()=>{
        if(!drawerOpen)return;
        const viewportReady=viewport.clientHeight>0 &&
          viewport.scrollHeight>viewport.clientHeight+1;
        if(!viewportReady && layoutAttempts++<120){
          window.requestAnimationFrame(navigateWhenReady);
          return;
        }
        goToBlock(index,true);
        scheduleReadingPosition();
      };
      window.requestAnimationFrame(()=>window.requestAnimationFrame(navigateWhenReady));
    }else{
      goToBlock(index,false);
    }
    closeButton.focus();
  }

  function closeDrawer(){
    if(!drawerOpen)return;
    drawerOpen=false;
    clearTransitionBlur();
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
  tabs.forEach((button,index)=>button.addEventListener("click",()=>goToBlock(index)));
  closeButton.addEventListener("click",closeDrawer);
  backdrop.addEventListener("click",closeDrawer);

  /* Handoff from the drawer CTA to the appointment capsule.
     Let the drawer finish its own transform/visibility transition first;
     the capsule controller then opens the appointment dialog above the page. */
  const drawerAppointmentButton=drawer.querySelector("[data-appointment-open]");
  if(drawerAppointmentButton){
    drawerAppointmentButton.addEventListener("click",event=>{
      event.preventDefault();
      event.stopImmediatePropagation();
      if(!drawerOpen)return;

      closeDrawer();

      let handoffDone=false;
      const finishHandoff=()=>{
        if(handoffDone)return;
        handoffDone=true;
        drawer.removeEventListener("transitionend",onDrawerTransitionEnd);
        document.dispatchEvent(new CustomEvent("drawer:open-appointment"));
      };
      const onDrawerTransitionEnd=event=>{
        if(event.target===drawer && event.propertyName==="transform")finishHandoff();
      };

      if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){
        finishHandoff();
      }else{
        drawer.addEventListener("transitionend",onDrawerTransitionEnd);
        window.setTimeout(finishHandoff,1350);
      }
    });
  }
  document.addEventListener("keydown",event=>{
    if(!drawerOpen)return;
    if(event.key==="Escape"){
      event.preventDefault();
      closeDrawer();
      return;
    }
    if(event.key!=="Tab")return;

    const focusable=Array.from(drawer.querySelectorAll(
      'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'
    )).filter(element=>!element.hidden && element.getAttribute("aria-hidden")!=="true" && element.getClientRects().length>0);

    if(!focusable.length){
      event.preventDefault();
      closeButton.focus();
      return;
    }

    const first=focusable[0];
    const last=focusable[focusable.length-1];
    const focusIsInside=drawer.contains(document.activeElement);
    if(event.shiftKey && (!focusIsInside || document.activeElement===first)){
      event.preventDefault();
      last.focus();
    }else if(!event.shiftKey && (!focusIsInside || document.activeElement===last)){
      event.preventDefault();
      first.focus();
    }
  });

  updateNavUI();
  scheduleReadingPosition();
})();

/* ===== FINAL FIX: ОКНА И ПАНЕЛЬ ===== */

window.toggleDevPanelSection = function(section) {
  const sectionIds = {
    animation: "animation-control-panel",
    cost: "cost-control-panel",

    "hero-background-move": "hero-background-move-panel",
    "hero-transition": "hero-transition-panel",
    "hero-transition-v2": "hero-transition-v2-panel",
    "hero-divider": "hero-divider-control-panel",
    "hero-background-color": "hero-background-color-panel",
    "hero-wall-atmosphere": "hero-wall-atmosphere-panel",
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

    function getFocusableElements(modal) {
        return Array.from(modal.querySelectorAll(
            'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'
        )).filter(element => {
            const style = window.getComputedStyle(element);
            return !element.hidden &&
                element.getAttribute("aria-hidden") !== "true" &&
                !element.closest("[hidden]") &&
                style.visibility !== "hidden" &&
                style.display !== "none" &&
                element.getClientRects().length > 0;
        });
    }

    function focusModal(modal) {
        const focusable = getFocusableElements(modal);
        if (focusable.length) focusable[0].focus({ preventScroll: true });
    }

    function trapModalTab(event, modal) {
        if (event.key !== "Tab") return;
        const focusable = getFocusableElements(modal);
        if (!focusable.length) {
            event.preventDefault();
            return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const focusIsInside = modal.contains(document.activeElement);
        if (event.shiftKey && (!focusIsInside || document.activeElement === first)) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && (!focusIsInside || document.activeElement === last)) {
            event.preventDefault();
            first.focus();
        }
    }

    function openCapsule(modal) {
        if (!modal) return;

        if (activeCapsule) {
            activeCapsule.classList.remove("is-open");
            activeCapsule.setAttribute("aria-hidden", "true");
        } else {
            previousFocus = document.activeElement;
        }

        activeCapsule = modal;

        backdrop.classList.add("is-open");
        modal.classList.add("is-open");

        backdrop.setAttribute("aria-hidden", "false");
        modal.setAttribute("aria-hidden", "false");

        document.body.classList.add("cost-modal-open");

        const modalScroller = modal.querySelector(".cost-scroll-viewport, .appointment-card-content");
        if (modalScroller) modalScroller.scrollTop = 0;
        window.requestAnimationFrame(() => {
            if (activeCapsule === modal) focusModal(modal);
        });
    }

    function closeCapsule() {
        if (!activeCapsule) return;

        activeCapsule.classList.remove("is-open");
        activeCapsule.setAttribute("aria-hidden", "true");

        backdrop.classList.remove("is-open");
        backdrop.setAttribute("aria-hidden", "true");

        document.body.classList.remove("cost-modal-open");

        activeCapsule = null;
        const focusTarget = previousFocus;
        previousFocus = null;
        if (focusTarget && focusTarget.isConnected && typeof focusTarget.focus === "function") {
            focusTarget.focus();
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
        if (appointmentModal && !button.closest("#sideDrawer")) {
            button.addEventListener("click", () => openCapsule(appointmentModal));
        }
    });

    document.addEventListener("drawer:open-appointment", () => {
        if (appointmentModal) openCapsule(appointmentModal);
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
        if (!activeCapsule) return;
        if (event.key === "Escape") {
            closeCapsule();
            return;
        }
        trapModalTab(event, activeCapsule);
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
const DEVELOPER_PANEL_IDS = ['animation-control-panel','cost-control-panel','appointment-control-panel','hero-background-move-panel','hero-transition-panel','hero-transition-v2-panel','hero-divider-control-panel','hero-background-color-panel','hero-wall-atmosphere-panel'];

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

  function setContentState(content, open) {
    const motion = window.drawerMotion;
    const gsap = motion && motion.gsap;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!gsap || reducedMotion) {
      content.hidden = !open;
      return;
    }

    gsap.killTweensOf(content);
    if (open) {
      content.hidden = false;
      gsap.fromTo(content, {
        height: 0,
        opacity: 0,
        y: -7,
        overflow: 'hidden'
      }, {
        height: 'auto',
        opacity: 1,
        y: 0,
        duration: 0.68,
        ease: 'power3.out',
        onComplete: () => {
          gsap.set(content, { clearProps: 'height,opacity,transform,overflow' });
          motion.scheduleRefresh();
        }
      });
    } else {
      gsap.to(content, {
        height: 0,
        opacity: 0,
        y: -5,
        overflow: 'hidden',
        duration: 0.42,
        ease: 'power2.in',
        onComplete: () => {
          content.hidden = true;
          gsap.set(content, { clearProps: 'height,opacity,transform,overflow' });
          motion.scheduleRefresh();
        }
      });
    }
  }

  function setOpen(item, open, moveFocus) {
    const button = item.querySelector('.requests-monolith-trigger');
    const content = item.querySelector('.requests-monolith-content');
    item.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', String(open));
    setContentState(content, open);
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

  /* Разметка создаётся один раз. При переключении меняются только
     классы и ARIA-состояния: DOM и фокус кнопки остаются стабильными,
     а CSS grid-template-rows успевает проиграть плавное раскрытие. */
  container.innerHTML = data.map((item, index) => `
    <article class="fw-format-entry">
      <button type="button" data-format-index="${index}" ${item.expandable ? `aria-expanded="false" aria-controls="fw-format-content-${index}"` : "disabled"}
        class="fw-format-btn ${item.expandable ? "is-expandable" : ""}">
        <span class="fw-format-num">${item.num}</span>
        <span class="fw-format-title">${item.title}</span>
        <span class="fw-format-sign" aria-hidden="true">${item.expandable ? "+" : ""}</span>
      </button>
      ${item.expandable ? `
        <div class="fw-accordion-wrap" id="fw-format-content-${index}">
          <div class="fw-accordion-clip"><div class="fw-accordion-body">
            <p class="fw-price-meta">${item.meta}</p>
            <p class="fw-format-details">${item.details}</p>
          </div></div>
        </div>` : ""}
    </article>`
  ).join("");

  const formatButtons = Array.from(container.querySelectorAll(".fw-format-btn.is-expandable"));

  function syncFormatAccordion() {
    formatButtons.forEach(button => {
      const actualIndex = Number(button.dataset.formatIndex);
      const open = openIndex === actualIndex;
      const wrap = container.querySelector(`#fw-format-content-${actualIndex}`);

      button.classList.toggle("is-open", open);
      button.setAttribute("aria-expanded", String(open));
      const sign = button.querySelector(".fw-format-sign");
      if (sign) sign.textContent = open ? "−" : "+";
      if (wrap) wrap.classList.toggle("is-open", open);
    });
  }

  formatButtons.forEach(button => {
    button.addEventListener("click", () => {
      const actualIndex = Number(button.dataset.formatIndex);
      openIndex = openIndex === actualIndex ? -1 : actualIndex;
      syncFormatAccordion();
    });
  });
  syncFormatAccordion();

  /* Reveal блока длительности — один раз за посещение раздела.
     Изменение высоты аккордеона может увести карточки за край viewport,
     но само по себе не должно сбрасывать их анимационное состояние. */
  const rhythmSection = root.querySelector('#fw-rhythm-section');
  const cards = Array.from(root.querySelectorAll('.fw-rhythm-card'));
  const viewport = root.closest('.viewport') || document.querySelector('#sideDrawer .viewport');
  if (rhythmSection && cards.length && viewport) {
    let framePending = false;
    let formatVisitActive = false;

    function updateRhythmReveal() {
      framePending = false;
      const viewportRect = viewport.getBoundingClientRect();
      const viewTop = viewportRect.top;
      const viewBottom = viewportRect.bottom;
      const formatRect = root.getBoundingClientRect();
      const formatOutside = formatRect.bottom <= viewTop || formatRect.top >= viewBottom;

      /* Сбрасываем одноразовые флаги только после полного ухода со страницы
         «Формат работы». Повторное появление из-за аккордеона их не сбрасывает. */
      if (formatOutside) {
        if (formatVisitActive) {
          formatVisitActive = false;
          rhythmSection.classList.remove('is-visible');
          cards.forEach(card => card.classList.remove('is-revealed'));
        }
        return;
      }

      formatVisitActive = true;
      /* Не снимаем is-visible при временном выходе группы за viewport:
         изменение высоты аккордеона не является новым посещением раздела.
         Состояние сбрасывается выше — только когда весь format root ушёл из viewport. */

      cards.forEach(card => {
        if (card.classList.contains('is-revealed')) return;

        const rect = card.getBoundingClientRect();
        const visibleHeight = Math.max(0, Math.min(rect.bottom, viewBottom) - Math.max(rect.top, viewTop));
        const visibleRatio = rect.height ? visibleHeight / rect.height : 0;
        /* Первое появление — когда в viewport входит не менее трети карточки. */
        if (visibleRatio >= 1 / 3) {
          card.classList.add('is-revealed');
        }
      });

      if (cards.some(card => card.classList.contains('is-revealed'))) {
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


/* Remove persisted settings for the retired light-spot feature. */
(function clearRetiredHeroSpotSettings() {
  ['psychologistHeroSpotSettingsV2','psychologistHeroSpotSettings',
   'psychologistHeroSpotsEnabledV2','psychologistHeroSpotsIndividualEnabledV2']
    .forEach(key => { try { localStorage.removeItem(key); } catch (e) {} });
})();

/* Live photo color correction: apply the existing controls to both photo layers. */
(function initHeroPhotoColorControls() {
  const root = document.documentElement;
  const storageKey = 'psychologistHeroPhotoColorV1';
  const defaults = { bgBrightness:100, bgContrast:100, bgSaturation:100, bgWarmth:0, bgBlur:0, bgOriginal:false };
  const controls = {
    bgBrightness:['hero-bg-brightness','hero-bg-brightness-value','%'],
    bgContrast:['hero-bg-contrast','hero-bg-contrast-value','%'],
    bgSaturation:['hero-bg-saturation','hero-bg-saturation-value','%'],
    bgWarmth:['hero-bg-warmth','hero-bg-warmth-value','%'],
    bgBlur:['hero-bg-blur','hero-bg-blur-value',' px']
  };
  let state = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (saved && typeof saved === 'object') {
      state = { ...state, ...saved };
      // Migrate the previous default so the revised transition applies to existing visitors.
      if (Number(saved.start) === 28) state.start = 25;
    }
  } catch (error) {}

  function apply() {
    Object.entries(controls).forEach(([key, ids]) => {
      const input = document.getElementById(ids[0]);
      const output = document.getElementById(ids[1]);
      const min = Number(input?.min ?? 0);
      const max = Number(input?.max ?? 100);
      state[key] = siteClampNumber(state[key], min, max);
      if (input) input.value = String(state[key]);
      if (output) output.textContent = state[key] + ids[2];
    });
    const original = document.getElementById('hero-bg-original');
    if (original) original.checked = Boolean(state.bgOriginal);
    root.classList.toggle('hero-photo-original-colors', Boolean(state.bgOriginal));
    root.style.setProperty('--hero-photo-brightness', (state.bgBrightness / 100).toFixed(2));
    root.style.setProperty('--hero-photo-contrast', (state.bgContrast / 100).toFixed(2));
    root.style.setProperty('--hero-photo-saturation', (state.bgSaturation / 100).toFixed(2));
    root.style.setProperty('--hero-photo-warmth', (state.bgWarmth / 100).toFixed(2));
    root.style.setProperty('--hero-photo-blur', state.bgBlur + 'px');
    try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch (error) {}
  }

  Object.entries(controls).forEach(([key, ids]) => {
    const input = document.getElementById(ids[0]);
    if (input) input.addEventListener('input', () => {
      state[key] = Number(input.value);
      apply();
    });
  });
  document.getElementById('hero-bg-original')?.addEventListener('change', event => {
    state.bgOriginal = event.target.checked;
    apply();
  });
  document.getElementById('hero-bg-reset')?.addEventListener('click', () => {
    state = { ...defaults };
    apply();
  });
  apply();
})();

/* Wall atmosphere: connect the existing panel to the evening background layers. */
(function initHeroWallAtmosphereControls() {
  const root = document.documentElement;
  const storageKey = 'psychologistWallAtmosphereV1';
  const defaults = { paper:22, tile:180, edge:95, halo:0, air:45, shade:11, blur:56 };
  const controls = {
    paper:{input:'wall-paper',output:'wall-paper-value',unit:'%'},
    tile:{input:'wall-tile',output:'wall-tile-value',unit:'px'},
    edge:{input:'wall-edge',output:'wall-edge-value',unit:'px'},
    halo:{input:'wall-halo',output:'wall-halo-value',unit:'%'},
    air:{input:'wall-air',output:'wall-air-value',unit:'%'},
    shade:{input:'wall-shade',output:'wall-shade-value',unit:'%'},
    blur:{input:'wall-blur',output:'wall-blur-value',unit:'px'}
  };
  let state = {...defaults};
  try {
    const saved=JSON.parse(localStorage.getItem(storageKey)||'null');
    if(saved && typeof saved==='object') {
      Object.keys(defaults).forEach(key => {
        if (Number.isFinite(Number(saved[key]))) state[key]=Number(saved[key]);
      });
    }
  } catch(error) {}
  // Lamp halo is temporarily locked off; saved values cannot reactivate it.
  state.halo = 0;
  function apply() {
    Object.entries(controls).forEach(([key,config])=>{
      const input=document.getElementById(config.input);
      const output=document.getElementById(config.output);
      const value=siteClampNumber(state[key],Number(input?.min??0),Number(input?.max??100));
      state[key]=value;
      if(input) { input.value=String(value); if(key==='halo') input.disabled=true; }
      if(output) output.textContent=key==='halo' ? 'отключён' : value+config.unit;
    });
    root.style.setProperty('--wall-base-1','#F5F2EA');
    root.style.setProperty('--wall-base-2','#EEEAE1');
    root.style.setProperty('--wall-base-3','#E6E0D5');
    root.style.setProperty('--wall-paper-opacity',(state.paper/100).toFixed(2));
    root.style.setProperty('--wall-paper-tile',state.tile+'px');
    root.style.setProperty('--wall-edge-feather',state.edge+'px');
    root.style.setProperty('--wall-halo-opacity','0');
    root.style.setProperty('--wall-core-opacity','0');
    root.style.setProperty('--wall-air-opacity',(state.air/100).toFixed(2));
    root.style.setProperty('--wall-shade-opacity',(state.shade/100).toFixed(2));
    root.style.setProperty('--wall-light-blur',state.blur+'px');
    try { localStorage.setItem(storageKey,JSON.stringify(state)); } catch(error) {}
  }
  Object.entries(controls).forEach(([key,config])=>{
    document.getElementById(config.input)?.addEventListener('input',event=>{
      state[key]=Number(event.currentTarget.value);
      apply();
    });
  });
  const upload=document.getElementById('wall-texture-input');
  const status=document.getElementById('wall-texture-status');
  function setTexture(dataUrl,name,save=true) {
    root.style.setProperty('--wall-paper-texture','url("'+dataUrl+'")');
    if(status) status.textContent=name ? 'Загружена: '+name : 'Текстура не загружена';
    if(save) {
      try { localStorage.setItem('psychologistWallTextureV1',JSON.stringify({dataUrl,name})); }
      catch(error) { if(status) status.textContent='Текстура применена до закрытия страницы'; }
    }
  }
  // Repository PNG is the default texture for every visitor; a locally uploaded PNG overrides it.
  setTexture('images/photos/PNG-Фон-1.png','PNG-Фон-1.png',false);
  try {
    const savedTexture=JSON.parse(localStorage.getItem('psychologistWallTextureV1')||'null');
    if(savedTexture?.dataUrl?.startsWith('data:image/')) setTexture(savedTexture.dataUrl,savedTexture.name||'PNG',false);
  } catch(error) {}
  upload?.addEventListener('change',()=>{
    const file=upload.files?.[0];
    if(!file) return;
    if(file.type!=='image/png') { if(status) status.textContent='Выберите файл PNG'; upload.value=''; return; }
    const reader=new FileReader();
    reader.onload=()=>setTexture(String(reader.result),file.name,true);
    reader.onerror=()=>{ if(status) status.textContent='Не удалось прочитать файл'; };
    reader.readAsDataURL(file);
  });
  apply();
})();

/* Two-axis controller for the room photograph. The horizontal axis is signed,
   so one slider can move the photo either direction across the full frame. */
(function bindHeroBackgroundPhotoMovement() {
  const background = document.querySelector('html.home-page .hero-background');
  if (!background) return;

  const storageKey = 'psychologistHeroPhotoPositionV2';
  const controls = [
    { key: 'x', inputId: 'hero-bg-move-horizontal', outputId: 'hero-bg-move-horizontal-value', min: -300, max: 300, unit: ' px' },
    { key: 'y', inputId: 'hero-bg-move-vertical', outputId: 'hero-bg-move-vertical-value', min: -180, max: 180, unit: ' px' },
    { key: 'scale', inputId: 'hero-bg-move-scale', outputId: 'hero-bg-move-scale-value', min: 50, max: 180, unit: '%' }
  ];

  let saved = {};
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) || '{}');
    if (parsed && typeof parsed === 'object') saved = parsed;
  } catch (error) {}

  const values = { x: 0, y: 0, scale: 100 };
  controls.forEach((control) => {
    const input = document.getElementById(control.inputId);
    const output = document.getElementById(control.outputId);
    const raw = Number(saved[control.key]);
    const value = Number.isFinite(raw)
      ? Math.max(control.min, Math.min(control.max, raw))
      : 0;

    values[control.key] = value;
    if (input) input.value = String(value);
    if (output) output.textContent = value + (control.unit || ' px');
    if (!input) return;

    input.addEventListener('input', () => {
      values[control.key] = Number(input.value);
      if (output) output.textContent = values[control.key] + (control.unit || ' px');
      apply();
      try {
        localStorage.setItem(storageKey, JSON.stringify(values));
      } catch (error) {}
    });
  });

  function apply() {
    // Slider values are reference pixels at 1440×900; express them in viewport units
    // so the same adjustment remains proportional on different monitor/tablet sizes.
    const root = document.documentElement;
    root.style.setProperty('--hero-bg-photo-x', (values.x / 1440 * 100) + 'vw');
    root.style.setProperty('--hero-bg-photo-y', (values.y / 900 * 100) + 'vh');
    root.style.setProperty('--hero-bg-photo-scale', String(values.scale / 100));
  }

  apply();
})();


/* ПЕРЕХОД 1 — controls and curve calculation from the supplied prototype. */
(function initStretchedTransitionV2() {
  const root = document.documentElement;
  const storageKey = 'psychologistStretchedTransitionV2';
  const defaults = { start: 25, end: 74, blur: 18, veil: 94 };
  const controls = {
    start: { input: 'transition-v2-start', output: 'transition-v2-start-value', unit: '%' },
    end: { input: 'transition-v2-end', output: 'transition-v2-end-value', unit: '%' },
    blur: { input: 'transition-v2-blur', output: 'transition-v2-blur-value', unit: 'px' },
    veil: { input: 'transition-v2-veil', output: 'transition-v2-veil-value', unit: '%' }
  };
  let state = { ...defaults };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
    if (saved && typeof saved === 'object') state = { ...state, ...saved };
  } catch (error) {}

  const clamp = (value, min, max) => Math.min(max, Math.max(min, Number(value) || 0));

  function recalculateStretchedCurve() {
    const startInput = document.getElementById(controls.start.input);
    const endInput = document.getElementById(controls.end.input);
    let startVal = siteClampNumber(state.start, Number(startInput?.min ?? 15), Number(startInput?.max ?? 50));
    let endVal = siteClampNumber(state.end, Number(endInput?.min ?? 55), Number(endInput?.max ?? 90));

    // Keep the prototype's minimum 16% transition width.
    if (endVal - startVal < 16) {
      endVal = Math.min(92, startVal + 16);
      endVal = siteClampNumber(endVal, Number(endInput?.min ?? 55), Number(endInput?.max ?? 90));
    }
    state.start = startVal;
    state.end = endVal;

    const span = endVal - startVal;
    // Six gradual stages across the transition, with five evenly spaced inner points.
    const p1 = Number((startVal + span * (1 / 6)).toFixed(1));
    const p2 = Number((startVal + span * (2 / 6)).toFixed(1));
    const p3 = Number((startVal + span * (3 / 6)).toFixed(1));
    const p4 = Number((startVal + span * (4 / 6)).toFixed(1));
    const p5 = Number((startVal + span * (5 / 6)).toFixed(1));
    const blurPx = siteClampNumber(state.blur, 0, 36);
    const veilPct = siteClampNumber(state.veil, 40, 100);
    state.blur = blurPx;
    state.veil = veilPct;

    const set = (name, value) => root.style.setProperty(name, value);
    set('--transition-start', startVal + '%');
    set('--transition-p1', p1 + '%');
    set('--transition-p2', p2 + '%');
    set('--transition-p3', p3 + '%');
    set('--transition-p4', p4 + '%');
    set('--transition-p5', p5 + '%');
    set('--transition-end', endVal + '%');
    set('--transition-blur-radius', blurPx + 'px');
    set('--transition-blur-opacity', '0.92');
    set('--transition-veil-strength', (veilPct / 100).toFixed(2));

    // Map the transition onto the photograph's own coordinate system.
    // This prevents early stages from collapsing together when the global
    // start/end values fall to the left of the photo boundary.
    const toPhotoPercent = value => Math.max(0, Math.min(100, ((value - 45) / 55) * 100));
    const photoStart = toPhotoPercent(startVal);
    const photoEnd = toPhotoPercent(endVal);
    const photoSpan = Math.max(0, photoEnd - photoStart);
    const photoPoints = [1, 2, 3, 4, 5].map(part =>
      photoStart + photoSpan * (part / 6)
    );
    const fadeSpan = Math.min(33, 100 - photoEnd);
    const fadePoints = [1, 2, 3, 4].map(part =>
      photoEnd + fadeSpan * (part / 5)
    );
    set('--transition-local-start', photoStart + '%');
    photoPoints.forEach((point, index) =>
      set('--transition-local-p' + (index + 1), point.toFixed(2) + '%')
    );
    set('--transition-local-end', photoEnd + '%');

    // Blur fades out over at most one third of the photo width. The fade
    // has its own intermediate stops, independent of the global veil curve.
    set('--transition-blur-local-start', photoStart + '%');
    fadePoints.forEach((point, index) =>
      set('--transition-blur-fade-' + (index + 1), point.toFixed(2) + '%')
    );
    set('--transition-blur-local-end', (photoEnd + fadeSpan) + '%');
    set('--transition-ambient-local-start', photoStart + '%');
    set('--transition-ambient-local-p1', photoStart + photoSpan * 0.12 + '%');
    set('--transition-ambient-local-end', (photoEnd + fadeSpan) + '%');

    Object.entries(controls).forEach(([key, config]) => {
      const input = document.getElementById(config.input);
      const output = document.getElementById(config.output);
      if (input) input.value = String(state[key]);
      if (output) output.textContent = state[key] + config.unit;
    });
    try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch (error) {}
  }

  Object.entries(controls).forEach(([key, config]) => {
    const input = document.getElementById(config.input);
    if (!input) return;
    input.addEventListener('input', () => {
      state[key] = Number(input.value);
      recalculateStretchedCurve();
    });
  });

  document.getElementById('transition-v2-reset')?.addEventListener('click', () => {
    state = { ...defaults };
    recalculateStretchedCurve();
  });

  recalculateStretchedCurve();
})();


/* Состояние липкой навигационной шапки внутри информационной шторки. */
(function initDrawerStickyHeader() {
  const drawer = document.getElementById("sideDrawer");
  const viewport = document.getElementById("drawerViewport");
  const header = viewport && viewport.querySelector(".drawer-header");
  if (!drawer || !viewport || !header) return;

  const update = () => {
    header.classList.toggle("is-scrolled", viewport.scrollTop > 24);
  };

  viewport.addEventListener("scroll", update, { passive: true });
  update();
})();

