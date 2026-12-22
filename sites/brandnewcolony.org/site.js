(() => {
  const canvas = document.querySelector(".landscape canvas");
  let animateTerrain;
  const work = document.querySelector("#work");
  const projects = work.querySelector(".projects");
  const logoGroup = work.querySelector(".logos");
  const logos = [...logoGroup.querySelectorAll("button")];
  const slides = logos.map(logo => document.getElementById(logo.getAttribute("aria-controls")));
  // Allow extra reading time for longer client descriptions.
  const durations = slides.map(slide => Math.max(8500, 1000 + 350 * slide.textContent.trim().split(/\s+/).length));
  const motion = document.querySelector("#motion");
  // Use the ring as the slide timer so the two always pause and resume together.
  const countdown = motion.querySelector(".progress").animate({ strokeDashoffset: [100, 0] }, durations[0]);
  countdown.onfinish = () => select(current + 1);
  const hover = matchMedia("(hover: hover)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const research = document.querySelector(".institutions");
  const researchMotion = document.querySelector("#research-motion");
  let researchVisible = false;
  const servicePlot = document.querySelector(".service-plot");
  let plot;
  let plotVisible = false;

  function setupResearch() {
    // Keep a single static list for reduced motion and assistive technology.
    const list = research.querySelector("ul");
    if (reduced.matches) {
      research.querySelector("[aria-hidden]")?.remove();
    } else if (research.children.length === 1) {
      const copy = list.cloneNode(true);
      copy.setAttribute("aria-hidden", "true");
      research.append(copy);
    }
    research.classList.toggle("ticker", !reduced.matches);
    researchMotion.hidden = reduced.matches;
  }

  let playing = !reduced.matches;
  let current = 0;
  let terrainVisible = true;
  let workVisible = false;

  // All four articles share one grid cell to keep the rest of the page in place.
  function select(index, reveal = false) {
    const direction = Math.sign(index - current);
    current = (index + slides.length) % slides.length;
    countdown.currentTime = 0;
    countdown.effect.updateTiming({ duration: durations[current] });
    slides.forEach((slide, i) => {
      logos[i].setAttribute("aria-pressed", i === current);
      slide.setAttribute("aria-hidden", i !== current);
    });
    // Never scroll the page during autoplay. A tap near the fold reveals the project.
    if (reveal) {
      const rect = projects.getBoundingClientRect();
      if (rect.bottom > innerHeight && rect.height < innerHeight) {
        projects.scrollIntoView({ block: "nearest" });
      }
      updateCountdown();
    }
    if (direction && playing && !reduced.matches) {
      slides[current].animate([
        { opacity: 0, transform: `translateX(${direction * 12}px)` },
        { opacity: 1, transform: "translateX(0)" }
      ], { duration: 360, easing: "ease-out" });
    }
  }

  function updateCountdown() {
    const reading = (hover.matches && projects.matches(":hover")) || logoGroup.querySelector(":focus-visible");
    const canRotate = playing && workVisible && !document.hidden && !reading;
    projects.setAttribute("aria-live", canRotate ? "off" : "polite");
    if (canRotate) countdown.play();
    else countdown.pause();
  }

  function updateMotion() {
    animateTerrain?.(playing && terrainVisible && !document.hidden);
    plot?.setPlaying(playing && plotVisible && !document.hidden && !reduced.matches);
    research.classList.toggle("running", playing && researchVisible && !document.hidden);
    motion.classList.toggle("paused", !playing);
    for (const button of [motion, researchMotion]) {
      const target = button === motion ? "client carousel and page animations" : "motion";
      button.title = (playing ? "Pause " : "Play ") + target;
      button.querySelector("span").textContent = button.title;
      button.querySelector("path").setAttribute("d", playing ? "M1 0h3v12H1zm7 0h3v12H8z" : "M2 0l10 6-10 6z");
    }
    updateCountdown();
  }

  logos.forEach((logo, i) => {
    logo.disabled = false;
    logo.addEventListener("click", () => select(i, true));
  });
  logoGroup.addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    const direction = event.key === "ArrowLeft" ? -1 : 1;
    // After autoplay, the focused logo may differ from the selected client.
    select(logos.indexOf(event.target) + direction, true);
    logos[current].focus();
  });

  function onSwipe(element, change) {
    let start;
    element.addEventListener("touchstart", event => {
      start = event.touches.length === 1 ? event.touches[0] : null;
    }, { passive: true });
    element.addEventListener("touchcancel", () => { start = null; });
    element.addEventListener("touchend", event => {
      if (!start) return;
      const dx = start.clientX - event.changedTouches[0].clientX;
      const dy = start.clientY - event.changedTouches[0].clientY;
      start = null;
      if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.5) change(Math.sign(dx));
    });
  }
  onSwipe(work, step => select(current + step, true));

  for (const control of [motion, researchMotion]) {
    control.addEventListener("click", () => {
      playing = !playing;
      updateMotion();
    });
  }
  reduced.addEventListener("change", () => {
    setupResearch();
    playing = !reduced.matches;
    updateMotion();
  });
  projects.addEventListener("pointerenter", updateCountdown);
  projects.addEventListener("pointerleave", updateCountdown);
  logoGroup.addEventListener("focusin", updateCountdown);
  logoGroup.addEventListener("focusout", updateCountdown);
  document.addEventListener("visibilitychange", updateMotion);

  projects.classList.add("carousel");
  projects.setAttribute("aria-atomic", "true");
  setupResearch();
  motion.hidden = false;
  select(0);
  updateMotion();
  // The controls and logos can be in view before the client description.
  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.target === research) researchVisible = entry.isIntersecting;
      if (entry.target === canvas) terrainVisible = entry.isIntersecting;
      if (entry.target === work) workVisible = entry.isIntersecting;
      if (entry.target === servicePlot) plotVisible = entry.isIntersecting;
    }
    updateMotion();
  });
  visibility.observe(research);
  visibility.observe(canvas);
  visibility.observe(work);
  visibility.observe(servicePlot);

  // Services move only on request, independently of the client slideshow.
  const services = document.querySelector("#services");
  const pages = services.querySelector(".service-pages");
  const cards = [...pages.children];
  const menu = services.querySelector(".service-index");
  const picker = services.querySelector("select");
  const choice = services.querySelector(".service-choice");
  const counter = services.querySelector(".service-controls span");
  const [previous, next] = services.querySelectorAll(".service-controls button");
  const number = n => String(n).padStart(2, "0");
  let active = 0;

  function showService(position) {
    active = (position + cards.length) % cards.length;
    cards.forEach((card, i) => {
      card.setAttribute("aria-hidden", i !== active);
      menu.children[i].setAttribute("aria-pressed", i === active);
      menu.children[i].tabIndex = i === active ? 0 : -1;
      choice.children[i].classList.toggle("selected", i === active);
    });
    picker.selectedIndex = active;
    counter.textContent = number(active + 1) + " / " + number(cards.length);
    plot?.show(cards[active].id);
  }

  cards.forEach((card, i) => {
    const name = card.querySelector(".service-name").textContent;
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-controls", card.id);
    const prefix = document.createElement("span");
    prefix.className = "mono";
    prefix.setAttribute("aria-hidden", "true");
    prefix.textContent = number(i + 1);
    button.append(prefix, name);
    button.addEventListener("click", () => showService(i));
    menu.append(button);
    picker.add(new Option(name));
    const label = document.createElement("span");
    label.textContent = name;
    choice.append(label);
  });

  picker.addEventListener("change", () => showService(picker.selectedIndex));
  previous.addEventListener("click", () => showService(active - 1));
  next.addEventListener("click", () => showService(active + 1));
  services.addEventListener("keydown", event => {
    if (event.target === picker || event.altKey || event.metaKey || event.ctrlKey) return;
    const keys = {
      ArrowLeft: active - 1, ArrowRight: active + 1,
      ArrowUp: active - 1, ArrowDown: active + 1,
      Home: 0, End: cards.length - 1
    };
    if (!(event.key in keys)) return;
    event.preventDefault();
    showService(keys[event.key]);
    if (menu.contains(event.target)) menu.children[active].focus();
  });
  onSwipe(services.querySelector(".service-display"), step => showService(active + step));
  showService(0);
  services.setAttribute("aria-roledescription", "carousel");
  pages.setAttribute("aria-live", "polite");
  pages.setAttribute("aria-atomic", "true");
  document.documentElement.classList.add("has-services");

  // The index and text also work if the illustration script fails to load.
  document.addEventListener("DOMContentLoaded", () => {
    if (typeof initServicePlots !== "function") return;
    plot = initServicePlots(servicePlot);
    plot?.show(cards[active].id);
    updateMotion();
  });

  // The carousel works even if the separate landscape script is slow or unavailable.
  document.addEventListener("DOMContentLoaded", () => {
    if (typeof initLandscape !== "function") return;
    animateTerrain = initLandscape(canvas);
    updateMotion();
  });
})();
