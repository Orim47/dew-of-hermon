/**
 * Coverflow Carousel Engine
 * Smooth native touch-scrolling + continuous optical depth & active zoom,
 * dynamic edge-centering, desktop hover caption overlay, desktop mouse drag,
 * keyboard navigation, and lazy-window loading.
 */
(function () {
  "use strict";

  class CoverflowCarousel {
    constructor(rootEl, options) {
      this.root = rootEl;
      this.photos = options.photos || [];
      this.chapterTitle = options.chapterTitle || "";
      this.onOpenLightbox = options.onOpenLightbox || null;
      this.onActiveChange = options.onActiveChange || null;

      this.activeIndex = 0;
      this.isNearViewport = Boolean(options.eager);
      this.rafId = 0;
      this.dragState = null;
      this.suppressNextClick = false;

      this.buildDOM();
      this.bindEvents();
      this.syncPadding();
      this.updateLayoutMetrics();

      if (this.isNearViewport) {
        this.preloadAround(0);
      }
    }

    buildDOM() {
      this.root.classList.add("coverflow");
      this.root.innerHTML = `
        <div class="coverflow__stage">
          <div class="coverflow__track" tabindex="0" role="region" aria-roledescription="carousel" aria-label="${this.escapeAttr(this.chapterTitle)} photographs"></div>
        </div>
        <div class="coverflow__bar">
          <div class="coverflow__caption-wrap">
            <span class="coverflow__tag"></span>
            <p class="coverflow__caption"></p>
          </div>
          <div class="coverflow__controls">
            <button type="button" class="coverflow__btn coverflow__btn--prev" aria-label="Previous photograph">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                <path d="M11.25 4.5L6.75 9L11.25 13.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
            <span class="coverflow__counter" aria-live="polite">1 / ${this.photos.length}</span>
            <button type="button" class="coverflow__btn coverflow__btn--next" aria-label="Next photograph">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
                <path d="M6.75 4.5L11.25 9L6.75 13.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
          </div>
        </div>
        <div class="coverflow__dots" role="tablist" aria-label="Choose photograph"></div>
      `;

      this.track = this.root.querySelector(".coverflow__track");
      this.tagEl = this.root.querySelector(".coverflow__tag");
      this.captionEl = this.root.querySelector(".coverflow__caption");
      this.counterEl = this.root.querySelector(".coverflow__counter");
      this.prevBtn = this.root.querySelector(".coverflow__btn--prev");
      this.nextBtn = this.root.querySelector(".coverflow__btn--next");
      this.dotsEl = this.root.querySelector(".coverflow__dots");

      this.renderSlides();
    }

    renderSlides() {
      this.track.innerHTML = "";
      this.dotsEl.innerHTML = "";
      this.slides = [];
      this.dots = [];

      const fragment = document.createDocumentFragment();
      const dotsFragment = document.createDocumentFragment();

      this.photos.forEach((photo, idx) => {
        const slide = document.createElement("figure");
        slide.className = "coverflow__slide" + (idx === 0 ? " is-active" : "");
        slide.dataset.index = String(idx);

        const ratio = (photo.w / photo.h).toFixed(4);
        const frame = document.createElement("div");
        frame.className = "coverflow__frame is-loading";
        frame.style.setProperty("--ratio", ratio);

        const img = document.createElement("img");
        img.className = "coverflow__img";
        img.alt = photo.caption || `${this.chapterTitle} photograph ${idx + 1}`;
        img.width = photo.w;
        img.height = photo.h;
        img.decoding = "async";
        img.draggable = false;
        img.style.setProperty("--focal", photo.focal || "center 22%");
        if (photo.cropScale) {
          img.style.setProperty("--base-scale", String(photo.cropScale));
        }
        img.dataset.src = encodeURI(photo.src);

        img.addEventListener("load", () => {
          img.classList.add("is-loaded");
          frame.classList.remove("is-loading");
        });
        img.addEventListener("error", () => {
          frame.classList.remove("is-loading");
        });

        const hoverCaption = document.createElement("div");
        hoverCaption.className = "coverflow__hover-caption";
        hoverCaption.textContent = photo.caption || "";

        const expandBtn = document.createElement("button");
        expandBtn.type = "button";
        expandBtn.className = "coverflow__expand-btn";
        expandBtn.setAttribute("aria-label", `Enlarge photograph ${idx + 1} of ${this.photos.length}`);
        expandBtn.innerHTML = `
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <path d="M10 2.5H13.5V6M6 13.5H2.5V10M13.5 2.5L9.25 6.75M2.5 13.5L6.75 9.25" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        `;
        expandBtn.addEventListener("click", (event) => {
          event.stopPropagation();
          if (this.onOpenLightbox) {
            this.onOpenLightbox(this.photos, idx, this.chapterTitle);
          }
        });

        frame.appendChild(img);
        frame.appendChild(hoverCaption);
        frame.appendChild(expandBtn);
        slide.appendChild(frame);

        slide.addEventListener("click", () => {
          if (this.suppressNextClick) return;
          if (idx !== this.activeIndex) {
            this.goTo(idx);
          } else if (this.onOpenLightbox) {
            this.onOpenLightbox(this.photos, idx, this.chapterTitle);
          }
        });

        fragment.appendChild(slide);
        this.slides.push(slide);

        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "coverflow__dot" + (idx === 0 ? " is-active" : "");
        dot.setAttribute("role", "tab");
        dot.setAttribute("aria-selected", idx === 0 ? "true" : "false");
        dot.setAttribute("aria-label", `Show photograph ${idx + 1}`);
        dot.addEventListener("click", () => this.goTo(idx));
        dotsFragment.appendChild(dot);
        this.dots.push(dot);
      });

      this.track.appendChild(fragment);
      this.dotsEl.appendChild(dotsFragment);
      this.dotsEl.style.display = this.photos.length > 1 ? "flex" : "none";

      this.activeIndex = 0;
      this.updateMetadata(0);
    }

    setPhotos(newPhotos, newTitle) {
      this.photos = newPhotos || [];
      if (newTitle) this.chapterTitle = newTitle;
      this.renderSlides();
      this.track.scrollLeft = 0;
      requestAnimationFrame(() => {
        this.syncPadding();
        this.track.scrollLeft = 0;
        this.updateLayoutMetrics();
        if (this.isNearViewport) {
          this.preloadAround(0);
        }
      });
    }

    bindEvents() {
      this.track.addEventListener(
        "scroll",
        () => {
          if (!this.rafId) {
            this.rafId = requestAnimationFrame(() => {
              this.rafId = 0;
              this.updateLayoutMetrics();
            });
          }
        },
        { passive: true }
      );

      this.prevBtn.addEventListener("click", () => this.goTo(this.activeIndex - 1));
      this.nextBtn.addEventListener("click", () => this.goTo(this.activeIndex + 1));

      this.track.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          this.goTo(this.activeIndex - 1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          this.goTo(this.activeIndex + 1);
        }
      });

      // Desktop mouse drag support (touch uses native scroll-snap + momentum)
      this.track.addEventListener("mousedown", (event) => {
        if (event.button !== 0 || event.target.closest("button")) return;
        this.dragState = {
          startX: event.clientX,
          startScrollLeft: this.track.scrollLeft,
          moved: false
        };
        this.track.classList.add("is-dragging");
      });

      window.addEventListener("mousemove", (event) => {
        if (!this.dragState) return;
        const dx = event.clientX - this.dragState.startX;
        if (Math.abs(dx) > 5) {
          this.dragState.moved = true;
        }
        this.track.scrollLeft = this.dragState.startScrollLeft - dx;
      });

      window.addEventListener("mouseup", () => {
        if (!this.dragState) return;
        const wasMoved = this.dragState.moved;
        this.dragState = null;
        this.track.classList.remove("is-dragging");
        if (wasMoved) {
          this.suppressNextClick = true;
          setTimeout(() => {
            this.suppressNextClick = false;
          }, 80);
          this.goTo(this.activeIndex);
        }
      });

      if (typeof ResizeObserver !== "undefined") {
        this.resizeObserver = new ResizeObserver(() => {
          this.syncPadding();
          this.updateLayoutMetrics();
        });
        this.resizeObserver.observe(this.track);
      } else {
        window.addEventListener("resize", () => {
          this.syncPadding();
          this.updateLayoutMetrics();
        });
      }
    }

    syncPadding() {
      if (!this.slides.length) return;
      const trackWidth = this.track.clientWidth;
      if (!trackWidth) return;

      const firstWidth = this.slides[0].offsetWidth;
      const lastWidth = this.slides[this.slides.length - 1].offsetWidth;

      const leftPad = Math.max(16, Math.round((trackWidth - firstWidth) / 2));
      const rightPad = Math.max(16, Math.round((trackWidth - lastWidth) / 2));

      this.track.style.paddingLeft = `${leftPad}px`;
      this.track.style.paddingRight = `${rightPad}px`;
    }

    updateLayoutMetrics() {
      if (!this.slides.length) return;
      const trackRect = this.track.getBoundingClientRect();
      if (!trackRect.width) return;

      const centerX = trackRect.left + trackRect.width / 2;
      let closestIdx = 0;
      let minAbsDist = Infinity;

      const firstWidth = this.slides[0].offsetWidth || 240;
      const stepBasis = Math.max(200, firstWidth * 0.86);

      for (let i = 0; i < this.slides.length; i++) {
        const slide = this.slides[i];
        const rect = slide.getBoundingClientRect();
        const slideCenter = rect.left + rect.width / 2;
        const rawDist = (slideCenter - centerX) / stepBasis;
        const clampedDist = Math.max(-1.6, Math.min(1.6, rawDist));
        const absDist = Math.min(1.25, Math.abs(clampedDist));

        slide.style.setProperty("--dist", clampedDist.toFixed(3));
        slide.style.setProperty("--abs-dist", absDist.toFixed(3));
        slide.style.zIndex = String(Math.max(1, Math.round(20 - absDist * 10)));

        if (Math.abs(slideCenter - centerX) < minAbsDist) {
          minAbsDist = Math.abs(slideCenter - centerX);
          closestIdx = i;
        }
      }

      if (closestIdx !== this.activeIndex || !this.slides[closestIdx].classList.contains("is-active")) {
        this.setActiveIndex(closestIdx);
      }
    }

    setActiveIndex(index) {
      const bounded = Math.max(0, Math.min(this.photos.length - 1, index));
      this.activeIndex = bounded;

      this.slides.forEach((slide, i) => {
        slide.classList.toggle("is-active", i === bounded);
      });

      this.dots.forEach((dot, i) => {
        const isCurrent = i === bounded;
        dot.classList.toggle("is-active", isCurrent);
        dot.setAttribute("aria-selected", isCurrent ? "true" : "false");
      });

      this.updateMetadata(bounded);

      if (this.isNearViewport) {
        this.preloadAround(bounded);
      }

      if (this.onActiveChange) {
        this.onActiveChange(bounded, this.photos[bounded]);
      }
    }

    updateMetadata(index) {
      const photo = this.photos[index];
      if (!photo) return;
      this.tagEl.textContent = photo.tag || "";
      this.captionEl.textContent = photo.caption || "";
      this.counterEl.textContent = `${index + 1} / ${this.photos.length}`;
      this.prevBtn.disabled = index <= 0;
      this.nextBtn.disabled = index >= this.photos.length - 1;
    }

    goTo(index) {
      if (!this.slides.length) return;
      const targetIdx = Math.max(0, Math.min(this.slides.length - 1, index));
      const slide = this.slides[targetIdx];
      const trackWidth = this.track.clientWidth;
      const targetLeft = slide.offsetLeft - (trackWidth - slide.offsetWidth) / 2;

      this.track.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: "smooth"
      });

      this.preloadAround(targetIdx);
    }

    activateLazyLoading() {
      if (this.isNearViewport) return;
      this.isNearViewport = true;
      this.preloadAround(this.activeIndex);
    }

    preloadAround(centerIdx) {
      const start = Math.max(0, centerIdx - 2);
      const end = Math.min(this.slides.length - 1, centerIdx + 2);
      for (let i = start; i <= end; i++) {
        const img = this.slides[i]?.querySelector("img");
        if (img && img.dataset.src && !img.getAttribute("src")) {
          img.setAttribute("src", img.dataset.src);
        }
      }
    }

    escapeAttr(str) {
      return String(str).replace(/"/g, "&quot;");
    }
  }

  window.CoverflowCarousel = CoverflowCarousel;
})();
