const menuToggle = document.getElementById("menuToggle");
const menuDropdown = document.getElementById("menuDropdown");
const menuWrapper = document.getElementById("menuWrapper");
const navTabs = document.querySelectorAll(".nav-tab");
const tabPanels = document.querySelectorAll(".tab-panel");

const MAX_WORDS = 900;
let menuLocked = false;

function getApiBaseUrl() {
  const base = window.APP_CONFIG?.apiBaseUrl?.trim() || "";
  return base.replace(/\/$/, "");
}

function apiUrl(path) {
  return `${getApiBaseUrl()}${path}`;
}

if (window.Capacitor?.isNativePlatform?.()) {
  document.body.classList.add("capacitor-app");
}

const pipelineBgSlide = document.getElementById("pipelineBgSlide");
const siteMain = document.getElementById("siteMain");

const TAB_SLIDE_OFFSET = {
  home: 0,
  products: -5,
  support: -10,
  preorder: -15,
  preorders: -20,
  about: -25,
  faq: -30,
  contact: -35,
  account: -40,
  cart: -45,
  sales: -50,
};

let pipelineSlidePct = 0;
let pipelineParallaxX = 0;
let pipelineParallaxY = 0;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function updatePipelineTransform() {
  if (!pipelineBgSlide) return;
  pipelineBgSlide.style.transform = `translate3d(calc(${pipelineSlidePct}% + ${pipelineParallaxX}px), ${pipelineParallaxY}px, 0)`;
}

function setPipelineSlide(tabId) {
  pipelineSlidePct = TAB_SLIDE_OFFSET[tabId] ?? 0;
  updatePipelineTransform();
}

if (siteMain && !reduceMotion) {
  siteMain.addEventListener("mousemove", (event) => {
    const rect = siteMain.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    pipelineParallaxX = x * 28;
    pipelineParallaxY = y * 18;
    updatePipelineTransform();
  });
}

function switchTab(tabId) {
  navTabs.forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.tab === tabId);
  });

  document.getElementById("menuPreordersBtn")?.classList.toggle("active", tabId === "preorders");

  document.querySelectorAll(".cart-btn").forEach((btn) => {
    btn.classList.toggle("active", tabId === "cart");
  });

  tabPanels.forEach((panel) => {
    const isActive = panel.id === `panel-${tabId}`;
    panel.classList.toggle("active", isActive);
    panel.hidden = !isActive;
  });

  window.scrollTo({ top: 0, behavior: "smooth" });
  setPipelineSlide(tabId);
  if (tabId === "home") {
    syncHomePipelineSlide();
    startHomeSlideAutoplay();
  } else {
    stopHomeSlideAutoplay();
  }
}

function setMenuOpen(isOpen) {
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuDropdown.hidden = !isOpen;
  menuWrapper.classList.toggle("menu-open", isOpen);
}

navTabs.forEach((tab) => {
  tab.addEventListener("click", () => switchTab(tab.dataset.tab));
});

document.querySelectorAll("[data-tab]").forEach((el) => {
  if (el.classList.contains("nav-tab")) return;
  el.addEventListener("click", (e) => {
    e.preventDefault();
    switchTab(el.dataset.tab);
    if (el.closest(".menu-dropdown")) {
      setMenuOpen(false);
    }
  });
});

menuToggle.addEventListener("click", (e) => {
  e.stopPropagation();
  if (menuLocked) return;
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  setMenuOpen(!isOpen);
});

document.addEventListener("click", () => {
  if (menuLocked) return;
  setMenuOpen(false);
});

menuDropdown.addEventListener("click", (e) => {
  e.stopPropagation();
  if (e.target.tagName === "A" && !e.target.dataset.tab) {
    setMenuOpen(false);
  }
});

// Support form
const supportForm = document.getElementById("supportForm");
const messageField = document.getElementById("message");
const wordCountEl = document.getElementById("wordCount");
const formError = document.getElementById("formError");
const formSuccess = document.getElementById("formSuccess");
const wordCountContainer = wordCountEl.parentElement;

function countWords(text) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

messageField.addEventListener("input", () => {
  const count = countWords(messageField.value);
  wordCountEl.textContent = count;
  wordCountContainer.classList.toggle("over-limit", count > MAX_WORDS);
});

supportForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  formError.hidden = true;
  formSuccess.hidden = true;

  const name = document.getElementById("firstName").value.trim();
  const surname = document.getElementById("lastName").value.trim();
  const message = messageField.value.trim();
  const wordCount = countWords(message);

  if (!name) {
    formError.textContent = "Please enter your name.";
    formError.hidden = false;
    return;
  }

  if (!message) {
    formError.textContent = "Please enter a message.";
    formError.hidden = false;
    return;
  }

  if (wordCount > MAX_WORDS) {
    formError.textContent = `Your message exceeds the ${MAX_WORDS} word limit.`;
    formError.hidden = false;
    return;
  }

  const submitBtn = supportForm.querySelector(".btn-submit");
  submitBtn.disabled = true;
  submitBtn.textContent = "Sending…";

  try {
    const response = await fetch(apiUrl("/api/support"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, surname, message }),
    });

    if (!response.ok) {
      throw new Error("Send failed");
    }

    supportForm.reset();
    wordCountEl.textContent = "0";
    wordCountContainer.classList.remove("over-limit");
    formSuccess.hidden = false;
  } catch {
    formError.textContent = "Could not send your message. Please try again later.";
    formError.hidden = false;
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Submit Message";
  }
});

// Pre-order
let preorderSequence = 1000;
const orders = [];
const confirmPreorderBtn = document.getElementById("confirmPreorder");
const diameterSelect = document.getElementById("diameter");
const areaSelect = document.getElementById("areaCondition");
const preorderError = document.getElementById("preorderError");
const preorderSuccess = document.getElementById("preorderSuccess");
const preorderNumberEl = document.getElementById("preorderNumber");
const preordersBadge = document.getElementById("preordersBadge");
const cartBadge = document.getElementById("cartBadge");
const cartEmpty = document.getElementById("cartEmpty");
const cartActive = document.getElementById("cartActive");
const cartOrdersList = document.getElementById("cartOrdersList");
const menuPreordersBtn = document.getElementById("menuPreordersBtn");
const menuRobotSeat = document.getElementById("menuRobotSeat");
const walkRobot = document.getElementById("walkRobot");
const ordersList = document.getElementById("ordersList");
const ordersEmpty = document.getElementById("ordersEmpty");

function clearPreorderValidation() {
  diameterSelect.classList.remove("invalid");
  areaSelect.classList.remove("invalid");
  preorderError.hidden = true;
}

[diameterSelect, areaSelect].forEach((select) => {
  select.addEventListener("change", clearPreorderValidation);
});

function validatePreorder() {
  clearPreorderValidation();
  let valid = true;

  if (!diameterSelect.value) {
    diameterSelect.classList.add("invalid");
    valid = false;
  }
  if (!areaSelect.value) {
    areaSelect.classList.add("invalid");
    valid = false;
  }

  if (!valid) {
    preorderError.textContent = "Please choose a diameter and an area condition before confirming.";
    preorderError.hidden = false;
  }

  return valid;
}

function buildOrderCard(order, status = "Confirmed") {
  return `
    <article class="order-card">
      <div class="order-card-header">
        <h3>Pre-order ${order.number}</h3>
        <span class="order-status">${status}</span>
      </div>
      <table class="order-specs">
        <tbody>
          <tr><th scope="row">Robot type</th><td>${order.robotType}</td></tr>
          <tr><th scope="row">Diameter</th><td>${order.diameter}</td></tr>
          <tr><th scope="row">Area condition</th><td>${order.areaCondition}</td></tr>
        </tbody>
      </table>
    </article>
  `;
}

function updateOrderBadges() {
  preordersBadge.textContent = orders.length;
  cartBadge.textContent = orders.length;
}

function renderOrders() {
  if (orders.length === 0) {
    ordersEmpty.hidden = false;
    ordersList.hidden = true;
    ordersList.innerHTML = "";
    return;
  }

  ordersEmpty.hidden = true;
  ordersList.hidden = false;
  ordersList.innerHTML = orders
    .slice()
    .reverse()
    .map(buildOrderCard)
    .join("");
}

function renderCart() {
  if (orders.length === 0) {
    cartEmpty.hidden = false;
    cartActive.hidden = true;
    cartOrdersList.innerHTML = "";
    return;
  }

  cartEmpty.hidden = true;
  cartActive.hidden = false;
  cartOrdersList.innerHTML = orders
    .slice()
    .reverse()
    .map((order) => buildOrderCard(order, "Active"))
    .join("");
}

function refreshOrdersUI() {
  updateOrderBadges();
  renderOrders();
  renderCart();
}

function moveRobotTo(x, y, duration) {
  return new Promise((resolve) => {
    walkRobot.style.transition = `left ${duration}ms ease-in-out, top ${duration}ms ease-in-out`;
    walkRobot.style.left = `${x}px`;
    walkRobot.style.top = `${y}px`;
    setTimeout(resolve, duration);
  });
}

function animateRobotToPreorders() {
  return new Promise(async (resolve) => {
    menuLocked = true;
    const panelRect = document.getElementById("panel-preorder").getBoundingClientRect();
    const menuRect = menuToggle.getBoundingClientRect();

    const fromX = panelRect.left + panelRect.width * 0.3;
    const fromY = panelRect.top + panelRect.height * 0.45;

    walkRobot.style.transition = "none";
    walkRobot.style.transform = "scale(1)";
    walkRobot.style.opacity = "1";
    walkRobot.style.left = `${fromX}px`;
    walkRobot.style.top = `${fromY}px`;
    walkRobot.hidden = false;
    walkRobot.classList.add("walking");

    await moveRobotTo(
      menuRect.left + menuRect.width / 2 - 28,
      menuRect.top + menuRect.height / 2 - 20,
      1800
    );

    setMenuOpen(true);
    menuToggle.classList.add("menu-highlight");

    await new Promise((r) => setTimeout(r, 400));

    const preordersRect = menuPreordersBtn.getBoundingClientRect();
    menuPreordersBtn.classList.add("menu-item-highlight");

    await moveRobotTo(
      preordersRect.left + preordersRect.width / 2 - 28,
      preordersRect.top + preordersRect.height / 2 - 20,
      900
    );

    walkRobot.classList.remove("walking");
    walkRobot.style.transition = "transform 0.45s ease, opacity 0.4s ease";
    walkRobot.style.transform = "scale(0.35) translateY(4px)";
    walkRobot.style.opacity = "0";

    await new Promise((r) => setTimeout(r, 450));

    walkRobot.hidden = true;
    walkRobot.style.transition = "none";
    walkRobot.style.transform = "scale(1)";
    walkRobot.style.opacity = "1";
    menuToggle.classList.remove("menu-highlight");
    menuPreordersBtn.classList.remove("menu-item-highlight");
    menuRobotSeat.hidden = false;
    menuWrapper.classList.add("menu-has-robot");

    setMenuOpen(false);
    menuLocked = false;
    switchTab("preorders");
    resolve();
  });
}

confirmPreorderBtn.addEventListener("click", async () => {
  preorderSuccess.hidden = true;

  if (!validatePreorder()) {
    return;
  }

  preorderSequence += 1;
  const orderNumber = `#${preorderSequence}`;
  preorderNumberEl.textContent = orderNumber;
  preorderSuccess.hidden = false;

  orders.push({
    number: orderNumber,
    robotType: "IPR6600",
    diameter: `${diameterSelect.value} mm`,
    areaCondition: areaSelect.options[areaSelect.selectedIndex].text,
  });

  refreshOrdersUI();

  confirmPreorderBtn.disabled = true;
  confirmPreorderBtn.textContent = "Processing…";

  await animateRobotToPreorders();

  confirmPreorderBtn.disabled = false;
  confirmPreorderBtn.textContent = "Confirm Pre-order";
});

refreshOrdersUI();

// Contact Us
const contactForm = document.getElementById("contactForm");
const contactError = document.getElementById("contactError");
const CONTACT_NUMBER = "tel:+905314556152";

contactForm.addEventListener("submit", (e) => {
  e.preventDefault();
  contactError.hidden = true;

  const name = document.getElementById("contactName").value.trim();
  const phone = document.getElementById("contactPhone").value.trim();

  if (!name || !phone) {
    contactError.textContent = "Please enter your name and phone number.";
    contactError.hidden = false;
    return;
  }

  window.location.href = CONTACT_NUMBER;
});

// My Account
const accountForm = document.getElementById("accountForm");
const accountError = document.getElementById("accountError");
const accountSuccess = document.getElementById("accountSuccess");
const accountSubmitBtn = document.getElementById("accountSubmitBtn");

accountForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  accountError.hidden = true;
  accountSuccess.hidden = true;

  const name = document.getElementById("accountName").value.trim();
  const surname = document.getElementById("accountSurname").value.trim();
  const profession = document.getElementById("accountProfession").value.trim();

  if (!name || !surname || !profession) {
    accountError.textContent = "Please fill in name, surname, and profession.";
    accountError.hidden = false;
    return;
  }

  accountSubmitBtn.disabled = true;
  accountSubmitBtn.textContent = "Creating…";

  try {
    const response = await fetch(apiUrl("/api/account"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, surname, profession }),
    });

    if (!response.ok) {
      throw new Error("Registration failed");
    }

    accountForm.reset();
    accountSuccess.textContent = "Account created successfully. You can sign up again anytime.";
    accountSuccess.hidden = false;
  } catch {
    accountError.textContent = "Could not create your account. Please try again later.";
    accountError.hidden = false;
  } finally {
    accountSubmitBtn.disabled = false;
    accountSubmitBtn.textContent = "Create Account";
  }
});

// Home page slides
const homeCarousel = document.getElementById("homeCarousel");
const homeCarouselTrack = document.getElementById("homeCarouselTrack");
const homeSlidePrev = document.getElementById("homeSlidePrev");
const homeSlideNext = document.getElementById("homeSlideNext");
const homeSlideDots = document.getElementById("homeSlideDots");
const homeSlides = homeCarouselTrack ? Array.from(homeCarouselTrack.querySelectorAll(".home-slide")) : [];
const HOME_PIPELINE_OFFSETS = [0, -1.5, -3, -4.5, -6, -7.5];
const HOME_SLIDE_INTERVAL_MS = 3500;

let homeSlideIndex = 0;
let homeSlideTimer = null;
let homeTouchStartX = 0;
let homeTouchDeltaX = 0;

function isHomeTabActive() {
  const panel = document.getElementById("panel-home");
  return panel && !panel.hidden;
}

function buildHomeSlideDots() {
  if (!homeSlideDots) return;

  homeSlideDots.innerHTML = "";
  homeSlides.forEach((_, index) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "home-carousel-dot";
    dot.setAttribute("role", "tab");
    dot.setAttribute("aria-label", `Go to slide ${index + 1}`);
    dot.setAttribute("aria-selected", index === 0 ? "true" : "false");
    dot.addEventListener("click", () => {
      goToHomeSlide(index);
      resetHomeSlideAutoplay();
    });
    homeSlideDots.appendChild(dot);
  });
}

function updateHomeSlideDots() {
  homeSlideDots?.querySelectorAll(".home-carousel-dot").forEach((dot, index) => {
    dot.classList.toggle("active", index === homeSlideIndex);
    dot.setAttribute("aria-selected", index === homeSlideIndex ? "true" : "false");
  });
}

function syncHomePipelineSlide() {
  if (!isHomeTabActive() || homeSlides.length === 0) return;
  pipelineSlidePct = HOME_PIPELINE_OFFSETS[homeSlideIndex] ?? 0;
  updatePipelineTransform();
}

function goToHomeSlide(index) {
  if (!homeCarouselTrack || homeSlides.length === 0) return;

  homeSlideIndex = (index + homeSlides.length) % homeSlides.length;
  homeCarouselTrack.style.transform = `translate3d(-${homeSlideIndex * 100}%, 0, 0)`;

  homeSlides.forEach((slide, slideIndex) => {
    slide.setAttribute("aria-hidden", slideIndex === homeSlideIndex ? "false" : "true");
  });

  updateHomeSlideDots();
  syncHomePipelineSlide();
}

function stepHomeSlide(step) {
  goToHomeSlide(homeSlideIndex + step);
}

function stopHomeSlideAutoplay() {
  if (homeSlideTimer) {
    clearInterval(homeSlideTimer);
    homeSlideTimer = null;
  }
}

function startHomeSlideAutoplay() {
  stopHomeSlideAutoplay();
  if (reduceMotion || !isHomeTabActive() || homeSlides.length === 0) return;

  homeSlideTimer = setInterval(() => {
    if (isHomeTabActive()) {
      stepHomeSlide(1);
    } else {
      stopHomeSlideAutoplay();
    }
  }, HOME_SLIDE_INTERVAL_MS);
}

function resetHomeSlideAutoplay() {
  stopHomeSlideAutoplay();
  startHomeSlideAutoplay();
}

if (homeCarousel && homeSlides.length > 0) {
  buildHomeSlideDots();
  goToHomeSlide(0);
  startHomeSlideAutoplay();

  homeSlidePrev?.addEventListener("click", () => {
    stepHomeSlide(-1);
    resetHomeSlideAutoplay();
  });

  homeSlideNext?.addEventListener("click", () => {
    stepHomeSlide(1);
    resetHomeSlideAutoplay();
  });

  homeCarousel.addEventListener("keydown", (event) => {
    if (!isHomeTabActive()) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      stepHomeSlide(-1);
      resetHomeSlideAutoplay();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      stepHomeSlide(1);
      resetHomeSlideAutoplay();
    }
  });

  homeCarousel.addEventListener(
    "touchstart",
    (event) => {
      homeTouchStartX = event.changedTouches[0].clientX;
      homeTouchDeltaX = 0;
    },
    { passive: true }
  );

  homeCarousel.addEventListener(
    "touchmove",
    (event) => {
      homeTouchDeltaX = event.changedTouches[0].clientX - homeTouchStartX;
    },
    { passive: true }
  );

  homeCarousel.addEventListener(
    "touchend",
    () => {
      if (Math.abs(homeTouchDeltaX) < 40) return;
      stepHomeSlide(homeTouchDeltaX < 0 ? 1 : -1);
      resetHomeSlideAutoplay();
    },
    { passive: true }
  );
}

switchTab("home");
