(() => {
  const clock = document.querySelector("time");
  const london = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London", hour: "2-digit", minute: "2-digit", timeZoneName: "short"
  });
  function showTime() {
    const now = new Date();
    clock.hidden = false;
    clock.dateTime = now.toISOString();
    clock.textContent = london.format(now);
    setTimeout(showTime, 60000 - now.getTime() % 60000);
  }
  showTime();

  const canvas = document.querySelector("canvas");
  let animateTerrain;
  const work = document.querySelector("#work");
  const projects = work.querySelector(".projects");
  const logos = [...work.querySelectorAll(".logos button")];
  const slides = logos.map(logo => document.getElementById(logo.getAttribute("aria-controls")));
  // Allow extra reading time for longer client descriptions.
  const durations = slides.map(slide => Math.max(8500, 1000 + 350 * slide.textContent.trim().split(/\s+/).length));
  const motion = document.querySelector("#motion");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let playing = !reduced.matches;
  let current = 0;
  let timer;
  let terrainVisible = true;
  let workVisible = false;

  // All four articles share one grid cell to keep the rest of the page in place.
  function select(index, reveal = false) {
    const direction = Math.sign(index - current);
    current = (index + slides.length) % slides.length;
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
      rotate();
    }
    if (direction && playing && !reduced.matches) {
      slides[current].animate([
        { opacity: 0, transform: `translateX(${direction * 12}px)` },
        { opacity: 1, transform: "translateX(0)" }
      ], { duration: 360, easing: "ease-out" });
    }
  }

  function rotate() {
    clearTimeout(timer);
    const reading = work.matches(":focus-within, :hover") && !motion.matches(":focus, :hover");
    const canRotate = playing && workVisible && !document.hidden && !reading;
    projects.setAttribute("aria-live", canRotate ? "off" : "polite");
    if (canRotate) timer = setTimeout(() => {
      select(current + 1);
      rotate();
    }, durations[current]);
  }

  function updateMotion() {
    animateTerrain?.(playing && terrainVisible && !document.hidden);
    motion.title = playing ? "Pause motion" : "Play motion";
    motion.querySelector("span").textContent = motion.title;
    motion.querySelector("path").setAttribute("d", playing ? "M1 0h3v12H1zm7 0h3v12H8z" : "M2 0l10 6-10 6z");
    rotate();
  }

  logos.forEach((logo, i) => {
    logo.disabled = false;
    logo.addEventListener("click", () => select(i, true));
  });
  work.querySelector(".logos").addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    const direction = event.key === "ArrowLeft" ? -1 : 1;
    select(current + direction, true);
    logos[current].focus();
  });

  let start;
  work.addEventListener("touchstart", event => {
    start = event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });
  work.addEventListener("touchend", event => {
    if (!start) return;
    const dx = start.clientX - event.changedTouches[0].clientX;
    const dy = start.clientY - event.changedTouches[0].clientY;
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      select(current + Math.sign(dx), true);
    }
    start = null;
  });

  motion.addEventListener("click", () => {
    playing = !playing;
    updateMotion();
  });
  reduced.addEventListener("change", () => {
    playing = !reduced.matches;
    updateMotion();
  });
  for (const event of ["focusin", "focusout", "pointerenter", "pointerleave"]) {
    work.addEventListener(event, rotate);
  }
  document.addEventListener("visibilitychange", updateMotion);

  projects.classList.add("carousel");
  projects.setAttribute("aria-atomic", "true");
  motion.hidden = false;
  select(0);
  updateMotion();
  // On phones the illustration comes first. Let the copy come into view before timing it.
  const readable = 0.75;
  const visibility = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.target === canvas) terrainVisible = entry.isIntersecting;
      if (entry.target === projects) workVisible = entry.intersectionRatio >= readable;
    }
    updateMotion();
  }, { threshold: [0, readable] });
  visibility.observe(canvas);
  visibility.observe(projects);

  // The carousel works even if the separate landscape script is slow or unavailable.
  document.addEventListener("DOMContentLoaded", () => {
    if (typeof initLandscape !== "function") return;
    animateTerrain = initLandscape(canvas);
    updateMotion();
  });
})();
