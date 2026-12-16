/**
 * Main Application Controller
 * Builds the 8 distinct editorial chapters, interactive co-curricular syllabus,
 * closing community thank-you section, vertical scroll tracking, staggered reveal
 * transitions, lazy image windowing, and photo lightbox.
 */
(function () {
  "use strict";

  const data = window.TERM_DATA;
  if (!data || !Array.isArray(data.chapters)) return;

  const chaptersContainer = document.getElementById("chaptersContainer");
  const scheduleStrip = document.getElementById("scheduleStrip");
  const drawerList = document.getElementById("drawerChapterList");
  const sideRailList = document.getElementById("sideRailList");
  const progressBar = document.getElementById("scrollProgressBar");
  const activeChapterIndexEl = document.getElementById("activeChapterIndex");
  const activeChapterTitleEl = document.getElementById("activeChapterTitle");

  // Drawer elements
  const drawer = document.getElementById("chapterDrawer");
  const drawerBackdrop = document.getElementById("drawerBackdrop");
  const drawerToggle = document.getElementById("chapterDrawerToggle");
  const drawerClose = document.getElementById("chapterDrawerClose");

  // Lightbox elements
  const lightbox = document.getElementById("lightbox");
  const lightboxBackdrop = document.getElementById("lightboxBackdrop");
  const lightboxClose = document.getElementById("lightboxClose");
  const lightboxPrev = document.getElementById("lightboxPrev");
  const lightboxNext = document.getElementById("lightboxNext");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxChapter = document.getElementById("lightboxChapter");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const lightboxCounter = document.getElementById("lightboxCounter");

  let lightboxState = { photos: [], index: 0, title: "", lastFocus: null };
  const carousels = [];

  /* ========================================================================
     1. BUILD NAVIGATION & SCHEDULE OVERVIEW
     ======================================================================== */

  function buildNavigation() {
    const scheduleFrag = document.createDocumentFragment();
    const drawerFrag = document.createDocumentFragment();
    const railFrag = document.createDocumentFragment();

    data.chapters.forEach((chapter) => {
      // Schedule Overview Ribbon item
      const pill = document.createElement("a");
      pill.href = `#${chapter.id}`;
      pill.className = "schedule-pill";
      pill.setAttribute("role", "listitem");
      pill.innerHTML = `
        <div class="schedule-pill__top">
          <span class="schedule-pill__num">${chapter.index}</span>
          <span class="schedule-pill__date">${escapeHTML(chapter.date)}</span>
        </div>
        <span class="schedule-pill__title">${escapeHTML(chapter.shortTitle)}</span>
        <span class="schedule-pill__focus">${escapeHTML(chapter.focusArea)}</span>
      `;
      scheduleFrag.appendChild(pill);

      // Contents Drawer item
      const drawerLi = document.createElement("li");
      drawerLi.innerHTML = `
        <a href="#${chapter.id}" class="drawer-link" data-chapter-link="${chapter.id}">
          <span class="drawer-link__num">${chapter.index}</span>
          <span>
            <span class="drawer-link__title">${escapeHTML(chapter.title)}</span>
            <span class="drawer-link__date">${escapeHTML(chapter.date)} &middot; ${escapeHTML(chapter.focusArea)}</span>
          </span>
        </a>
      `;
      drawerLi.querySelector("a").addEventListener("click", () => closeDrawer());
      drawerFrag.appendChild(drawerLi);

      // Desktop Side Rail dot
      const railLi = document.createElement("li");
      railLi.innerHTML = `
        <a href="#${chapter.id}" class="side-rail__dot" data-rail-link="${chapter.id}" title="${escapeHTML(chapter.shortTitle)} (${escapeHTML(chapter.date)})" aria-label="Jump to ${escapeHTML(chapter.shortTitle)}">
          ${chapter.index}
        </a>
      `;
      railFrag.appendChild(railLi);
    });

    scheduleStrip.appendChild(scheduleFrag);
    drawerList.appendChild(drawerFrag);
    sideRailList.appendChild(railFrag);

    document.querySelectorAll("[data-drawer-anchor]").forEach((anchor) => {
      anchor.addEventListener("click", () => closeDrawer());
    });
  }

  /* ========================================================================
     2. BUILD EIGHT CHAPTER SECTIONS WITH DISTINCT EDITORIAL COMPOSITIONS
     ======================================================================== */

  function buildChapters() {
    const frag = document.createDocumentFragment();

    data.chapters.forEach((chapter, idx) => {
      const section = document.createElement("section");
      section.id = chapter.id;
      section.className = `chapter chapter--${chapter.theme} chapter--layout-${chapter.layout}`;
      section.dataset.chapterIndex = chapter.index;
      section.dataset.chapterTitle = chapter.shortTitle;

      if (chapter.layout === "split") {
        buildSplitChapter(section, chapter, idx === 0);
      } else if (chapter.layout === "clubs") {
        buildClubsChapter(section, chapter);
      } else {
        buildStandardChapter(section, chapter, idx === 0);
      }

      frag.appendChild(section);
    });

    chaptersContainer.appendChild(frag);
  }

  function buildStandardChapter(section, chapter, eager) {
    const container = document.createElement("div");
    container.className = "container";

    const header = document.createElement("header");
    header.className = "chapter__header reveal";

    if (chapter.layout === "duet") {
      header.innerHTML = `
        <div class="chapter__numeral reveal-stagger" style="--stagger:0ms" aria-hidden="true">${chapter.index}</div>
        <div class="chapter__header-grid">
          <div class="reveal-stagger" style="--stagger:70ms">
            <div class="chapter__meta-row">
              <span class="chapter__date">${escapeHTML(chapter.date)}</span>
              <span class="chapter__focus">${escapeHTML(chapter.focusArea)}</span>
            </div>
            <h2 class="chapter__title">${escapeHTML(chapter.title)}</h2>
          </div>
          <p class="chapter__desc reveal-stagger" style="--stagger:140ms">${escapeHTML(chapter.description)}</p>
        </div>
      `;
    } else if (chapter.layout === "index") {
      header.innerHTML = `
        <div class="chapter__numeral reveal-stagger" style="--stagger:0ms" aria-hidden="true">${chapter.index}</div>
        <div class="reveal-stagger" style="--stagger:80ms">
          <div class="chapter__meta-row">
            <span class="chapter__date">${escapeHTML(chapter.date)}</span>
            <span class="chapter__focus">${escapeHTML(chapter.focusArea)}</span>
          </div>
          <h2 class="chapter__title">${escapeHTML(chapter.title)}</h2>
          <p class="chapter__desc">${escapeHTML(chapter.description)}</p>
        </div>
      `;
    } else if (chapter.layout === "spotlight") {
      header.innerHTML = `
        <div class="chapter__numeral reveal-stagger" style="--stagger:0ms" aria-hidden="true">${chapter.index}</div>
        <div class="chapter__meta-row reveal-stagger" style="--stagger:60ms">
          <span class="chapter__date">${escapeHTML(chapter.date)}</span>
          <span class="chapter__focus">${escapeHTML(chapter.focusArea)}</span>
        </div>
        <h2 class="chapter__title reveal-stagger" style="--stagger:110ms">${escapeHTML(chapter.title)}</h2>
        <p class="chapter__desc reveal-stagger" style="--stagger:160ms">${escapeHTML(chapter.description)}</p>
        <div class="spotlight-ribbon reveal-stagger" style="--stagger:210ms" aria-hidden="true">
          <span class="spotlight-swatch spotlight-swatch--green"></span>
          <span class="spotlight-swatch spotlight-swatch--orange"></span>
          <span class="spotlight-swatch spotlight-swatch--gold"></span>
        </div>
      `;
    } else if (chapter.layout === "widescreen") {
      header.innerHTML = `
        <div class="chapter__numeral reveal-stagger" style="--stagger:0ms" aria-hidden="true">${chapter.index}</div>
        <div class="chapter__widescreen-bar">
          <div class="reveal-stagger" style="--stagger:70ms">
            <div class="chapter__meta-row">
              <span class="chapter__date">${escapeHTML(chapter.date)}</span>
              <span class="chapter__focus">${escapeHTML(chapter.focusArea)}</span>
            </div>
            <h2 class="chapter__title">${escapeHTML(chapter.title)}</h2>
          </div>
          <p class="chapter__desc reveal-stagger" style="--stagger:140ms">${escapeHTML(chapter.description)}</p>
        </div>
      `;
    } else {
      // folio layout
      header.innerHTML = `
        <div class="chapter__numeral reveal-stagger" style="--stagger:0ms" aria-hidden="true">${chapter.index}</div>
        <div class="chapter__meta-row reveal-stagger" style="--stagger:60ms">
          <span class="chapter__date">${escapeHTML(chapter.date)}</span>
          <span class="chapter__focus">${escapeHTML(chapter.focusArea)}</span>
        </div>
        <h2 class="chapter__title reveal-stagger" style="--stagger:110ms">${escapeHTML(chapter.title)}</h2>
        <p class="chapter__desc reveal-stagger" style="--stagger:160ms">${escapeHTML(chapter.description)}</p>
        <div class="chapter__rule reveal-stagger" style="--stagger:210ms" aria-hidden="true"></div>
      `;
    }

    container.appendChild(header);
    section.appendChild(container);

    const carouselRoot = document.createElement("div");
    carouselRoot.className = "reveal";
    section.appendChild(carouselRoot);

    const instance = new window.CoverflowCarousel(carouselRoot, {
      photos: chapter.photos,
      chapterTitle: chapter.title,
      eager,
      onOpenLightbox: openLightbox
    });
    carousels.push({ section, instance });
  }

  function buildSplitChapter(section, chapter, eager) {
    const container = document.createElement("div");
    container.className = "container";

    const grid = document.createElement("div");
    grid.className = "split-grid";

    const textCol = document.createElement("header");
    textCol.className = "chapter__header reveal";
    textCol.innerHTML = `
      <div class="chapter__numeral reveal-stagger" style="--stagger:0ms" aria-hidden="true">${chapter.index}</div>
      <div class="chapter__meta-row reveal-stagger" style="--stagger:60ms">
        <span class="chapter__date">${escapeHTML(chapter.badgeNote || chapter.date)}</span>
        <span class="chapter__focus">${escapeHTML(chapter.focusArea)}</span>
      </div>
      <h2 class="chapter__title reveal-stagger" style="--stagger:110ms">${escapeHTML(chapter.title)}</h2>
      <p class="chapter__desc reveal-stagger" style="--stagger:160ms">${escapeHTML(chapter.description)}</p>
      ${chapter.callout ? `<blockquote class="split-callout reveal-stagger" style="--stagger:210ms">${escapeHTML(chapter.callout)}</blockquote>` : ""}
    `;

    const mediaCol = document.createElement("div");
    mediaCol.className = "reveal";

    grid.appendChild(textCol);
    grid.appendChild(mediaCol);
    container.appendChild(grid);
    section.appendChild(container);

    const instance = new window.CoverflowCarousel(mediaCol, {
      photos: chapter.photos,
      chapterTitle: chapter.title,
      eager,
      onOpenLightbox: openLightbox
    });
    carousels.push({ section, instance });
  }

  function buildClubsChapter(section, chapter) {
    const container = document.createElement("div");
    container.className = "container";

    const header = document.createElement("header");
    header.className = "chapter__header reveal";
    header.innerHTML = `
      <div class="chapter__numeral reveal-stagger" style="--stagger:0ms" aria-hidden="true">${chapter.index}</div>
      <div class="chapter__meta-row reveal-stagger" style="--stagger:60ms">
        <span class="chapter__date">${escapeHTML(chapter.date)}</span>
        <span class="chapter__focus">${escapeHTML(chapter.badgeNote || chapter.focusArea)}</span>
      </div>
      <h2 class="chapter__title reveal-stagger" style="--stagger:110ms">${escapeHTML(chapter.title)}</h2>
      <p class="chapter__desc reveal-stagger" style="--stagger:160ms">${escapeHTML(chapter.description)}</p>
    `;

    const allClubPhotos = [];
    chapter.clubs.forEach((club) => {
      club.photos.forEach((p) => {
        allClubPhotos.push(Object.assign({}, p, { clubId: club.id }));
      });
    });

    const clubsPanel = document.createElement("div");
    clubsPanel.className = "clubs-panel reveal";

    const tabsRow = document.createElement("div");
    tabsRow.className = "clubs-tabs";
    tabsRow.setAttribute("role", "tablist");
    tabsRow.setAttribute("aria-label", "Filter photographs by co-curricular club");

    const allTab = document.createElement("button");
    allTab.type = "button";
    allTab.className = "club-tab is-active";
    allTab.dataset.clubFilter = "all";
    allTab.setAttribute("role", "tab");
    allTab.setAttribute("aria-selected", "true");
    allTab.innerHTML = `All Clubs <span class="club-tab__count">${allClubPhotos.length}</span>`;
    tabsRow.appendChild(allTab);

    const syllabusGrid = document.createElement("div");
    syllabusGrid.className = "clubs-syllabus";

    chapter.clubs.forEach((club, i) => {
      const tab = document.createElement("button");
      tab.type = "button";
      tab.className = "club-tab";
      tab.dataset.clubFilter = club.id;
      tab.setAttribute("role", "tab");
      tab.setAttribute("aria-selected", "false");
      tab.innerHTML = `${escapeHTML(club.name)} <span class="club-tab__count">${club.photos.length}</span>`;
      tabsRow.appendChild(tab);

      const row = document.createElement("button");
      row.type = "button";
      row.className = "club-row";
      row.dataset.clubRow = club.id;
      row.innerHTML = `
        <span class="club-row__num">0${i + 1}</span>
        <span class="club-row__body">
          <span class="club-row__name">${escapeHTML(club.name)}</span>
          <p class="club-row__desc">${escapeHTML(club.description)}</p>
        </span>
        <span class="club-row__badge">${club.photos.length} ${club.photos.length === 1 ? "photo" : "photos"}</span>
      `;
      syllabusGrid.appendChild(row);
    });

    clubsPanel.appendChild(tabsRow);
    clubsPanel.appendChild(syllabusGrid);
    container.appendChild(header);
    container.appendChild(clubsPanel);
    section.appendChild(container);

    const carouselRoot = document.createElement("div");
    carouselRoot.className = "reveal";
    section.appendChild(carouselRoot);

    let currentFilter = "all";
    const highlightClubRow = (clubId) => {
      syllabusGrid.querySelectorAll(".club-row").forEach((r) => {
        r.classList.toggle("is-highlighted", r.dataset.clubRow === clubId);
      });
    };

    const instance = new window.CoverflowCarousel(carouselRoot, {
      photos: allClubPhotos,
      chapterTitle: chapter.title,
      eager: false,
      onOpenLightbox: openLightbox,
      onActiveChange: (_idx, photo) => {
        if (photo && photo.clubId) {
          highlightClubRow(photo.clubId);
        }
      }
    });
    carousels.push({ section, instance });

    const selectClubFilter = (filterId) => {
      currentFilter = filterId;
      tabsRow.querySelectorAll(".club-tab").forEach((t) => {
        const active = t.dataset.clubFilter === filterId;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
      });

      if (filterId === "all") {
        instance.setPhotos(allClubPhotos, chapter.title);
        highlightClubRow(allClubPhotos[0]?.clubId || "swimming");
      } else {
        const club = chapter.clubs.find((c) => c.id === filterId);
        if (club) {
          instance.setPhotos(
            club.photos.map((p) => Object.assign({}, p, { clubId: club.id })),
            `${chapter.title} — ${club.name}`
          );
          highlightClubRow(club.id);
        }
      }
    };

    tabsRow.addEventListener("click", (event) => {
      const tab = event.target.closest(".club-tab");
      if (!tab) return;
      selectClubFilter(tab.dataset.clubFilter);
    });

    syllabusGrid.addEventListener("click", (event) => {
      const row = event.target.closest(".club-row");
      if (!row) return;
      const targetId = row.dataset.clubRow;
      if (currentFilter === targetId) {
        selectClubFilter("all");
      } else {
        selectClubFilter(targetId);
      }
      carouselRoot.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });

    highlightClubRow("swimming");
  }

  /* ========================================================================
     3. POPULATE CLOSING EXPERIENCE
     ======================================================================== */

  function buildClosing() {
    if (!data.closing) return;
    const eyebrowEl = document.getElementById("closingEyebrow");
    const titleEl = document.getElementById("closingTitle");
    const msgEl = document.getElementById("closingMessage");
    const tributesEl = document.getElementById("closingTributes");
    const imgEl = document.getElementById("closingImg");

    if (eyebrowEl) eyebrowEl.textContent = data.closing.eyebrow;
    if (titleEl) titleEl.textContent = data.closing.title;
    if (msgEl) msgEl.textContent = data.closing.message;
    if (imgEl && data.closing.photo) {
      imgEl.src = encodeURI(data.closing.photo.src);
      imgEl.alt = data.closing.photo.alt;
    }
    if (tributesEl && Array.isArray(data.closing.appreciations)) {
      const frag = document.createDocumentFragment();
      data.closing.appreciations.forEach((item) => {
        const wrap = document.createElement("div");
        wrap.className = "closing__tribute";
        wrap.innerHTML = `
          <dt>${escapeHTML(item.group)}</dt>
          <dd>${escapeHTML(item.note)}</dd>
        `;
        frag.appendChild(wrap);
      });
      tributesEl.appendChild(frag);
    }
  }


  /* ========================================================================
     3B. CHRISTMAS CELEBRATION EXPERIENCE
     ======================================================================== */

 function initCelebration() {
  const section = document.getElementById("celebration");
  if (!section) return;

  const eyebrow = section.querySelector(".celebration__eyebrow");
  const title = section.querySelector(".celebration__title");
  const confetti = section.querySelector(".celebration__confetti");
  const thankyou = section.querySelector(".celebration__thankyou");
  const languages = section.querySelector(".celebration__languages");
  const words = Array.from(section.querySelectorAll(".celebration__word"));
  const finalMessage = section.querySelector(".celebration__final");

  if (!eyebrow || !title || !confetti || !thankyou ||
      !languages || !finalMessage || !words.length) return;

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  let hasPlayed = false;
  let timers = [];
  let fireworksTimer = null;

  const hide = (element) => {
    element.style.animation = "none";
    element.style.transition = "none";
    element.style.opacity = "0";
    element.style.transform = "translateY(20px)";
  };

  const show = (element) => {
    element.style.transition = reducedMotion
      ? "none"
      : "opacity 700ms ease, transform 700ms ease";

    requestAnimationFrame(() => {
      element.style.opacity = "1";
      element.style.transform = "translateY(0)";
    });
  };

  function schedule(callback, delay) {
    timers.push(setTimeout(callback, delay));
  }

  // Create a continuous shower of confetti.
  function createConfetti() {
    if (reducedMotion) return;

    const colours = [
      "#6AC335",
      "#3B7D19",
      "#F48000",
      "#FDC800",
      "#C86400",
      "#E8A5A5"
    ];

    const fragment = document.createDocumentFragment();

    for (let i = 0; i < 65; i++) {
      const piece = document.createElement("span");

      piece.className = "celebration__confetti-piece";
      piece.style.left = `${Math.random() * 100}%`;
      piece.style.backgroundColor =
        colours[Math.floor(Math.random() * colours.length)];
      piece.style.animationDuration = `${4 + Math.random() * 4}s`;
      piece.style.animationDelay = `${Math.random() * 6}s`;
      piece.style.width = `${5 + Math.random() * 7}px`;
      piece.style.height = `${8 + Math.random() * 9}px`;

      fragment.appendChild(piece);
    }

    confetti.replaceChildren(fragment);
  }

  // Launch one firework into the sky.
  function launchFirework() {
    if (reducedMotion) return;

    const rocket = document.createElement("span");
    rocket.className = "celebration__firework-rocket";

    const left = 10 + Math.random() * 80;
    const rise = 30 + Math.random() * 35;

    rocket.style.left = `${left}%`;
    rocket.style.setProperty("--rise", `${rise}vh`);

    confetti.appendChild(rocket);

    rocket.addEventListener("animationend", () => {
      const burst = document.createElement("span");
      burst.className = "celebration__firework-burst";
      burst.style.left = `${left}%`;
      burst.style.top = `${100 - rise}%`;

      const colours = [
        "#FDC800",
        "#F48000",
        "#6AC335",
        "#FFFFFF",
        "#E8A5A5"
      ];

      const colour = colours[
        Math.floor(Math.random() * colours.length)
      ];

      for (let i = 0; i < 24; i++) {
        const spark = document.createElement("span");
        const angle = (Math.PI * 2 * i) / 24;
        const distance = 45 + Math.random() * 45;

        spark.className = "celebration__firework-spark";
        spark.style.setProperty("--spark-x", `${Math.cos(angle) * distance}px`);
        spark.style.setProperty("--spark-y", `${Math.sin(angle) * distance}px`);
        spark.style.backgroundColor = colour;

        burst.appendChild(spark);
      }

      confetti.appendChild(burst);
      rocket.remove();

      setTimeout(() => burst.remove(), 1600);
    }, { once: true });
  }

  function startFireworks() {
    if (reducedMotion || fireworksTimer) return;

    launchFirework();

    // Keep launching fireworks at intervals.
    fireworksTimer = setInterval(launchFirework, 1800);
  }

  function playCelebration() {
    if (hasPlayed) return;
    hasPlayed = true;

    [eyebrow, title, thankyou, languages, finalMessage].forEach(hide);

    words.forEach((word) => {
      word.style.display = "none";
      hide(word);
    });

    schedule(() => show(eyebrow), 200);
    schedule(() => show(title), 450);
    schedule(createConfetti, 900);
    schedule(startFireworks, 1200);
    schedule(() => show(thankyou), 1700);

    let delay = 2700;

    words.forEach((word) => {
      schedule(() => {
        words.forEach((item) => {
          item.style.display = "none";
        });

        word.style.display = "inline-block";
        show(word);
      }, delay);

      delay += 1400;
    });

    // The final greeting stays visible.
    schedule(() => show(finalMessage), delay + 200);
  }

  [eyebrow, title, thankyou, languages, finalMessage].forEach(hide);
  words.forEach((word) => {
    word.style.display = "none";
    hide(word);
  });

  // Start the celebration when visitors reach this section.
  if ("IntersectionObserver" in window) {
    const celebrationObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !hasPlayed) {
            playCelebration();
            celebrationObserver.disconnect();
          }
        });
      },
      { threshold: 0.25 }
    );

    celebrationObserver.observe(section);
  } else {
    playCelebration();
  }
}


  /* ========================================================================
     4. DRAWER CONTROLS
     ======================================================================== */

  function openDrawer() {
    drawer.hidden = false;
    drawerBackdrop.hidden = false;
    drawerToggle.setAttribute("aria-expanded", "true");
    drawerClose.focus();
  }

  function closeDrawer() {
    drawer.hidden = true;
    drawerBackdrop.hidden = true;
    drawerToggle.setAttribute("aria-expanded", "false");
  }

  drawerToggle.addEventListener("click", openDrawer);
  drawerClose.addEventListener("click", closeDrawer);
  drawerBackdrop.addEventListener("click", closeDrawer);

  /* ========================================================================
     5. LIGHTBOX MODAL
     ======================================================================== */

  function openLightbox(photos, index, title) {
    lightboxState = {
      photos,
      index,
      title,
      lastFocus: document.activeElement
    };
    renderLightbox();
    lightbox.hidden = false;
    document.body.style.overflow = "hidden";
    lightboxClose.focus();
  }

  function closeLightbox() {
    lightbox.hidden = true;
    document.body.style.overflow = "";
    if (lightboxState.lastFocus && typeof lightboxState.lastFocus.focus === "function") {
      lightboxState.lastFocus.focus();
    }
  }

  function renderLightbox() {
    const { photos, index, title } = lightboxState;
    const photo = photos[index];
    if (!photo) return;
    lightboxImg.src = encodeURI(photo.src);
    lightboxImg.alt = photo.caption || title;
    lightboxChapter.textContent = `${title}${photo.tag ? " · " + photo.tag : ""}`;
    lightboxCaption.textContent = photo.caption || "";
    lightboxCounter.textContent = `${index + 1} / ${photos.length}`;
    lightboxPrev.disabled = index <= 0;
    lightboxNext.disabled = index >= photos.length - 1;
  }

  lightboxClose.addEventListener("click", closeLightbox);
  lightboxBackdrop.addEventListener("click", closeLightbox);
  lightboxPrev.addEventListener("click", () => {
    if (lightboxState.index > 0) {
      lightboxState.index -= 1;
      renderLightbox();
    }
  });
  lightboxNext.addEventListener("click", () => {
    if (lightboxState.index < lightboxState.photos.length - 1) {
      lightboxState.index += 1;
      renderLightbox();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (!lightbox.hidden) closeLightbox();
      if (!drawer.hidden) closeDrawer();
    } else if (!lightbox.hidden) {
      if (event.key === "ArrowLeft" && lightboxState.index > 0) {
        lightboxState.index -= 1;
        renderLightbox();
      } else if (event.key === "ArrowRight" && lightboxState.index < lightboxState.photos.length - 1) {
        lightboxState.index += 1;
        renderLightbox();
      }
    }
  });

  /* ========================================================================
     6. SCROLL PROGRESS, REVEAL EFFECTS & LAZY IMAGE WINDOWING
     ======================================================================== */

  function initObservers() {
    const revealEls = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window) {
      const revealObserver = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
      );
      revealEls.forEach((el) => revealObserver.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add("is-visible"));
    }

    if ("IntersectionObserver" in window) {
      const lazyObserver = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const found = carousels.find((c) => c.section === entry.target);
              if (found) {
                found.instance.activateLazyLoading();
              }
              obs.unobserve(entry.target);
            }
          });
        },
        { rootMargin: "650px 0px" }
      );
      carousels.forEach((c) => lazyObserver.observe(c.section));
    } else {
      carousels.forEach((c) => c.instance.activateLazyLoading());
    }

    const trackedSections = document.querySelectorAll("#hero, .chapter, #closing");
    const updateActiveChapter = (section) => {
      const idx = section.dataset.chapterIndex || "00";
      const title = section.dataset.chapterTitle || "Term Chronicle";
      activeChapterIndexEl.textContent = idx;
      activeChapterTitleEl.textContent = title;

      document.querySelectorAll("[data-rail-link]").forEach((el) => {
        el.classList.toggle("is-current", el.dataset.railLink === section.id);
      });
      document.querySelectorAll("[data-chapter-link]").forEach((el) => {
        el.classList.toggle("is-current", el.dataset.chapterLink === section.id);
      });
    };

    if ("IntersectionObserver" in window) {
      const chapterObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              updateActiveChapter(entry.target);
            }
          });
        },
        { rootMargin: "-35% 0px -50% 0px", threshold: 0.01 }
      );
      trackedSections.forEach((sec) => chapterObserver.observe(sec));
    }

    let progressRaf = 0;
    const updateProgress = () => {
      progressRaf = 0;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, window.scrollY / docHeight)) : 0;
      progressBar.style.width = `${(ratio * 100).toFixed(2)}%`;
    };

    window.addEventListener(
      "scroll",
      () => {
        if (!progressRaf) {
          progressRaf = requestAnimationFrame(updateProgress);
        }
      },
      { passive: true }
    );
    updateProgress();
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  buildNavigation();
  buildChapters();
  buildClosing();
  initCelebration();
  initObservers();
})();