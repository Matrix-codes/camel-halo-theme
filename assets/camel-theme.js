/* Vanilla JS for Camel Dark Luxury Storefront */
(function () {
  'use strict';

  function formatINR(amount) {
    return '₹' + Number(amount || 0).toLocaleString('en-IN');
  }

  function initHeaderMenu() {
    var toggle = document.querySelector('[data-camel-menu-toggle]');
    var drawer = document.querySelector('[data-camel-mobile-drawer]');
    if (!toggle || !drawer) return;

    function closeMenu() {
      toggle.setAttribute('aria-expanded', 'false');
      drawer.classList.remove('is-open');
    }

    toggle.addEventListener('click', function () {
      var expanded = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!expanded));
      drawer.classList.toggle('is-open', !expanded);
    });

    drawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });
  }

  function initBottleExplode() {
    var triggers = document.querySelectorAll('[data-explode-trigger]');
    triggers.forEach(function (btn) {
      var container = btn.closest('[data-bottle-explode]');
      if (!container) return;

      btn.addEventListener('click', function (e) {
        var useCard = btn.closest('.camel-use-card');
        if (useCard && window.matchMedia('(hover: none)').matches && !container.classList.contains('is-exploded')) {
          e.preventDefault();
        }
        var next = !container.classList.contains('is-exploded');
        container.classList.toggle('is-exploded', next);
        btn.setAttribute('aria-expanded', String(next));
      });
    });

    document.addEventListener('click', function (e) {
      document.querySelectorAll('[data-bottle-explode].is-exploded').forEach(function (el) {
        if (!el.contains(e.target)) {
          el.classList.remove('is-exploded');
          var btn = el.querySelector('[data-explode-trigger]');
          if (btn) btn.setAttribute('aria-expanded', 'false');
        }
      });
    });
  }

  function initHeroScrollSequence() {
    var containers = document.querySelectorAll('[data-seq-explode]');
    if (!containers.length) return;

    var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var headerEl = document.querySelector('.camel-header');

    containers.forEach(function (container) {
      var track = container.closest('[data-hero-scroll-track]');
      var canvas = container.querySelector('[data-seq-canvas]');
      if (!canvas) return;

      var ctx = canvas.getContext('2d');
      var totalFrames = parseInt(container.getAttribute('data-total-frames') || '241', 10);
      var cols = parseInt(container.getAttribute('data-cols') || '10', 10);
      var rows = parseInt(container.getAttribute('data-rows') || '5', 10);
      var frameW = parseInt(container.getAttribute('data-frame-w') || '360', 10);
      var frameH = parseInt(container.getAttribute('data-frame-h') || '640', 10);
      var perSheet = cols * rows;

      var spriteUrls = [];
      try {
        spriteUrls = JSON.parse(container.getAttribute('data-sprites') || '[]');
      } catch (e) {
        spriteUrls = [];
      }
      if (!spriteUrls.length) return;

      var sprites = new Array(spriteUrls.length);
      var currentProgress = 0;
      var targetProgress = 0;
      var lastDrawnFrame = -1;
      var rafId = null;

      function drawFrame(frameIdx) {
        if (!ctx) return;
        var clamped = Math.max(0, Math.min(totalFrames - 1, frameIdx));
        var sheetIdx = Math.floor(clamped / perSheet);
        var inSheet = clamped % perSheet;
        var col = inSheet % cols;
        var row = Math.floor(inSheet / cols);
        var img = sprites[sheetIdx];

        if (img && img.complete && img.naturalWidth > 0) {
          ctx.drawImage(
            img,
            col * frameW,
            row * frameH,
            frameW,
            frameH,
            0,
            0,
            canvas.width,
            canvas.height
          );
          if (!canvas.classList.contains('is-ready')) {
            canvas.classList.add('is-ready');
          }
          lastDrawnFrame = clamped;
        }
      }

      function updateUI(progress) {
        container.style.setProperty('--scroll-progress', progress.toFixed(4));
        container.classList.toggle('is-exploded', progress >= 0.78);
      }

      function computeTargetFromScroll() {
        if (!track) return 0;
        var headerOffset = headerEl ? headerEl.offsetHeight : 72;
        var rect = track.getBoundingClientRect();
        var scrollable = Math.max(1, track.offsetHeight - (window.innerHeight - headerOffset));
        var raw = (headerOffset - rect.top) / scrollable;
        return Math.max(0, Math.min(1, raw));
      }

      function tick() {
        var diff = targetProgress - currentProgress;
        if (reducedMotion || Math.abs(diff) < 0.0008) {
          currentProgress = targetProgress;
          rafId = null;
        } else {
          currentProgress += diff * 0.18;
          rafId = requestAnimationFrame(tick);
        }

        var frameIdx = Math.round(currentProgress * (totalFrames - 1));
        if (frameIdx !== lastDrawnFrame) {
          drawFrame(frameIdx);
        }
        updateUI(currentProgress);
      }

      function onScroll() {
        targetProgress = computeTargetFromScroll();
        if (rafId === null) {
          rafId = requestAnimationFrame(tick);
        }
      }

      spriteUrls.forEach(function (url, idx) {
        var img = new Image();
        img.decoding = 'async';
        img.onload = function () {
          var desired = Math.round(currentProgress * (totalFrames - 1));
          if (Math.floor(desired / perSheet) === idx) {
            drawFrame(desired);
          }
        };
        img.src = url;
        sprites[idx] = img;
      });

      targetProgress = computeTargetFromScroll();
      currentProgress = targetProgress;
      updateUI(currentProgress);
      drawFrame(Math.round(currentProgress * (totalFrames - 1)));
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll, { passive: true });
      window.addEventListener('load', onScroll, { once: true });
    });
  }

  function initManifestoScrollFill() {
    var nodes = document.querySelectorAll('[data-manifesto-text]');
    if (!nodes.length) return;
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    nodes.forEach(function (el) {
      var words = (el.textContent || '').trim().split(/\s+/);
      if (!words.length) return;
      el.textContent = '';

      var spans = words.map(function (word, idx) {
        var span = document.createElement('span');
        span.className = 'camel-manifesto__word' + (reduced ? ' is-lit' : '');
        span.textContent = word + (idx < words.length - 1 ? ' ' : '');
        el.appendChild(span);
        return span;
      });

      if (reduced) return;

      function updateFill() {
        var rect = el.getBoundingClientRect();
        var vh = window.innerHeight || 900;
        var start = vh * 0.88;
        var end = vh * 0.28;
        var progress = (start - rect.top) / Math.max(1, start - end);
        progress = Math.max(0, Math.min(1, progress));
        var litCount = Math.round(progress * spans.length);
        spans.forEach(function (s, idx) {
          s.classList.toggle('is-lit', idx < litCount);
        });
      }

      updateFill();
      window.addEventListener('scroll', updateFill, { passive: true });
      window.addEventListener('resize', updateFill, { passive: true });
    });
  }

  function initManifestoInteractiveLab() {
    var sections = document.querySelectorAll('[data-manifesto]');
    if (!sections.length) return;

    sections.forEach(function (sec) {
      if (sec.dataset.labBound === 'true') return;
      sec.dataset.labBound = 'true';

      // Subtle cursor spotlight across the dark/light manifesto canvas
      sec.addEventListener('pointermove', function (e) {
        if (e.pointerType !== 'mouse') return;
        var rect = sec.getBoundingClientRect();
        var x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100;
        var y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100;
        sec.style.setProperty('--spot-x', x.toFixed(1) + '%');
        sec.style.setProperty('--spot-y', y.toFixed(1) + '%');
      }, { passive: true });

      var lab = sec.querySelector('[data-manifesto-lab]');
      if (!lab) return;

      // 1. 6-Layer Cutaway Explorer
      var tabs = Array.prototype.slice.call(lab.querySelectorAll('[data-lab-tab]'));
      var zones = Array.prototype.slice.call(lab.querySelectorAll('.camel-lab__zone'));
      var codeEl = lab.querySelector('[data-lab-code]');
      var titleEl = lab.querySelector('[data-lab-title]');
      var metricEl = lab.querySelector('[data-lab-metric]');
      var descEl = lab.querySelector('[data-lab-desc]');
      var prevBtn = lab.querySelector('[data-lab-prev]');
      var nextBtn = lab.querySelector('[data-lab-next]');
      var activeIdx = 0;

      function setLayer(index) {
        if (!tabs.length) return;
        activeIdx = (index + tabs.length) % tabs.length;
        var tab = tabs[activeIdx];
        var zoneName = tab.dataset.zone || '';

        tabs.forEach(function (t, i) {
          var isOn = i === activeIdx;
          t.classList.toggle('is-active', isOn);
          t.setAttribute('aria-selected', isOn ? 'true' : 'false');
        });

        zones.forEach(function (z) {
          z.classList.toggle('is-active', z.dataset.zone === zoneName);
        });

        if (codeEl) codeEl.textContent = 'LAYER ' + (tab.dataset.code || ('0' + (activeIdx + 1)));
        if (titleEl) titleEl.textContent = tab.dataset.title || '';
        if (metricEl) metricEl.textContent = tab.dataset.metric || '';
        if (descEl) descEl.textContent = tab.dataset.desc || '';
      }

      tabs.forEach(function (tab, idx) {
        tab.addEventListener('click', function () {
          setLayer(idx);
        });
      });

      if (prevBtn) {
        prevBtn.addEventListener('click', function () {
          setLayer(activeIdx - 1);
        });
      }
      if (nextBtn) {
        nextBtn.addEventListener('click', function () {
          setLayer(activeIdx + 1);
        });
      }
      setLayer(0);

      // 2. Live 24-Hour Thermal Hold Simulator
      var modeBtns = Array.prototype.slice.call(lab.querySelectorAll('[data-thermal-mode]'));
      var slider = lab.querySelector('[data-thermal-slider]');
      var ticks = Array.prototype.slice.call(lab.querySelectorAll('[data-thermal-jump]'));
      var tempEl = lab.querySelector('[data-thermal-temp]');
      var hourEl = lab.querySelector('[data-thermal-hour]');
      var retEl = lab.querySelector('[data-thermal-retention]');
      var barEl = lab.querySelector('[data-thermal-bar]');
      var statusEl = lab.querySelector('[data-thermal-status]');

      var coldStart = parseFloat(lab.dataset.coldStart || '2');
      var hotStart = parseFloat(lab.dataset.hotStart || '92');
      var ambient = parseFloat(lab.dataset.ambientTemp || '24');
      var mode = 'cold';

      function updateThermal() {
        var hours = slider ? parseInt(slider.value || '12', 10) : 12;
        var frac = Math.max(0, Math.min(1, hours / 24));
        var temp;
        var retention;
        var status;

        if (mode === 'cold') {
          // 24h ice-cold curve: gradual rise from coldStart toward ~6.5°C
          var coldGain = 4.6 * Math.pow(frac, 1.15);
          temp = coldStart + coldGain;
          retention = Math.round(100 - (coldGain / Math.max(1, ambient - coldStart)) * 100);
          if (hours === 0) status = 'Sealed at ' + coldStart + '°C. Double-wall vacuum engaged.';
          else if (hours <= 12) status = 'Zero exterior condensation. Still crisp below 5°C.';
          else status = 'Refreshingly cold after ' + hours + 'h — condensation-free exterior.';
        } else {
          // 24h piping-hot curve: holds >= 66°C past 12h, ~54°C by 24h
          var hotDrop = 38 * Math.pow(frac, 1.08);
          temp = hotStart - hotDrop;
          retention = Math.round(100 - (hotDrop / Math.max(1, hotStart - ambient)) * 100);
          if (hours === 0) status = 'Freshly poured at ' + hotStart + '°C. Copper core reflecting heat.';
          else if (hours <= 12) status = 'Steaming hot coffee/tea above 68°C for 12+ hours.';
          else status = 'Warm sip-ready even past midnight (' + Math.round(temp) + '°C).';
        }

        if (tempEl) tempEl.textContent = (mode === 'cold' ? temp.toFixed(1) : Math.round(temp)) + '°C';
        if (hourEl) hourEl.textContent = hours + (hours === 1 ? ' hr' : ' hrs');
        if (retEl) retEl.textContent = Math.max(40, retention) + '% retained';
        if (barEl) {
          barEl.style.width = Math.max(40, retention) + '%';
          barEl.classList.toggle('is-hot', mode === 'hot');
        }
        if (statusEl) statusEl.textContent = status;

        ticks.forEach(function (tick) {
          tick.classList.toggle('is-active', parseInt(tick.dataset.thermalJump || '-1', 10) === hours);
        });
      }

      modeBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          mode = btn.dataset.thermalMode === 'hot' ? 'hot' : 'cold';
          modeBtns.forEach(function (b) {
            var active = b === btn;
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-pressed', active ? 'true' : 'false');
          });
          updateThermal();
        });
      });

      if (slider) {
        slider.addEventListener('input', updateThermal);
      }

      ticks.forEach(function (tick) {
        tick.addEventListener('click', function () {
          if (slider) slider.value = tick.dataset.thermalJump || '0';
          updateThermal();
        });
      });

      updateThermal();
    });
  }

  function initSectionReveals() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      return;
    }

    var targets = document.querySelectorAll('.camel-section-head, .camel-switcher__panel, .camel-proof__card, .camel-review-card');
    if (!targets.length) return;

    var observer = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.remove('is-pending');
            entry.target.classList.add('is-revealed');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    targets.forEach(function (el) {
      var rect = el.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.92) {
        el.classList.add('camel-reveal', 'is-pending');
        observer.observe(el);
      }
    });
  }

  function initBottleCatalog() {
    var sections = document.querySelectorAll('[data-bottle-catalog]');
    if (!sections.length) return;

    sections.forEach(function (section) {
      var catalogUrl = section.getAttribute('data-catalog-url');
      var grid = section.querySelector('[data-catalog-grid]');
      var tabsWrap = section.querySelector('[data-catalog-tabs]');
      var countEl = section.querySelector('[data-catalog-count]');
      var searchInput = section.querySelector('[data-catalog-search]');
      var footerEl = section.querySelector('[data-catalog-footer]');
      var moreBtn = section.querySelector('[data-catalog-more]');
      var allBtn = section.querySelector('[data-catalog-all]');
      var pageSize = parseInt(section.getAttribute('data-page-size') || '24', 10);
      var linkBase = section.getAttribute('data-link-base') || 'modal';

      if (!catalogUrl || !grid || grid.children.length > 0) return;

      var allBottles = [];
      var activeCategory = 'All';
      var query = '';
      var visibleLimit = pageSize;

      function createCard(item) {
        var priceVal = Number(item.price || 899);
        var card = document.createElement('article');
        card.className = 'camel-bottle-card';

        var media = document.createElement('div');
        media.className = 'camel-bottle-card__media';

        var img = document.createElement('img');
        img.className = 'camel-bottle-card__img';
        img.src = item.image;
        img.alt = item.title;
        img.width = 560;
        img.height = 560;
        img.loading = 'lazy';
        img.decoding = 'async';
        media.appendChild(img);

        var body = document.createElement('div');
        body.className = 'camel-bottle-card__body';

        var top = document.createElement('div');
        var cat = document.createElement('span');
        cat.className = 'camel-bottle-card__cat';
        cat.textContent = item.category;

        var title = document.createElement('h3');
        title.className = 'camel-bottle-card__title';
        title.textContent = item.title;

        top.appendChild(cat);
        top.appendChild(title);

        var foot = document.createElement('div');
        foot.className = 'camel-bottle-card__foot';

        var price = document.createElement('span');
        price.className = 'camel-bottle-card__price';
        price.textContent = formatINR(priceVal);

        var link = document.createElement('a');
        link.className = 'camel-bottle-card__link';
        link.href = linkBase === 'store' ? '/products/' + item.handle : '#bottle-' + item.handle;
        if (linkBase !== 'store') {
          link.setAttribute('data-bottle-open', '');
          link.setAttribute('data-bottle-title', item.title);
          link.setAttribute('data-bottle-category', item.category);
          link.setAttribute('data-bottle-desc', '304 Stainless Steel · Vacuum Insulated · ' + item.category);
          link.setAttribute('data-bottle-image', item.image);
          link.setAttribute('data-bottle-price', String(priceVal));
        }
        var linkText = document.createElement('span');
        linkText.textContent = 'View bottle →';
        link.appendChild(linkText);

        foot.appendChild(price);
        foot.appendChild(link);

        body.appendChild(top);
        body.appendChild(foot);

        card.appendChild(media);
        card.appendChild(body);
        return card;
      }

      function render() {
        var filtered = allBottles.filter(function (item) {
          var catMatch = activeCategory === 'All' || item.category === activeCategory;
          if (!catMatch) return false;
          if (!query) return true;
          return (
            item.title.toLowerCase().indexOf(query) !== -1 ||
            item.handle.toLowerCase().indexOf(query) !== -1
          );
        });

        var shown = filtered.slice(0, visibleLimit);
        grid.innerHTML = '';

        if (!shown.length) {
          var empty = document.createElement('div');
          empty.className = 'camel-catalog__empty';
          empty.textContent = 'No bottles matched "' + query + '".';
          grid.appendChild(empty);
        } else {
          var frag = document.createDocumentFragment();
          shown.forEach(function (item) {
            frag.appendChild(createCard(item));
          });
          grid.appendChild(frag);
        }

        if (countEl) {
          countEl.textContent = 'Showing ' + shown.length + ' of ' + filtered.length + ' bottles';
        }

        if (footerEl) {
          footerEl.hidden = shown.length >= filtered.length;
        }
      }

      function updateTabCounts() {
        if (!tabsWrap) return;
        var counts = { All: allBottles.length };
        allBottles.forEach(function (b) {
          counts[b.category] = (counts[b.category] || 0) + 1;
        });
        tabsWrap.querySelectorAll('[data-category]').forEach(function (btn) {
          var cat = btn.getAttribute('data-category');
          var baseLabel = cat === 'All' ? 'All Bottles' : cat;
          btn.textContent = baseLabel + ' (' + (counts[cat] || 0) + ')';
        });
      }

      if (tabsWrap) {
        tabsWrap.addEventListener('click', function (e) {
          var btn = e.target.closest('[data-category]');
          if (!btn) return;
          activeCategory = btn.getAttribute('data-category') || 'All';
          visibleLimit = pageSize;
          tabsWrap.querySelectorAll('[data-category]').forEach(function (t) {
            var active = t === btn;
            t.classList.toggle('is-active', active);
            t.setAttribute('aria-selected', String(active));
          });
          render();
        });
      }

      if (searchInput) {
        searchInput.addEventListener('input', function () {
          query = searchInput.value.trim().toLowerCase();
          visibleLimit = pageSize;
          render();
        });
      }

      if (moreBtn) {
        moreBtn.addEventListener('click', function () {
          visibleLimit += pageSize;
          render();
        });
      }

      if (allBtn) {
        allBtn.addEventListener('click', function () {
          visibleLimit = allBottles.length || 999;
          render();
        });
      }

      fetch(catalogUrl)
        .then(function (r) { return r.json(); })
        .then(function (data) {
          if (Array.isArray(data)) {
            allBottles = data;
            updateTabCounts();
            render();
          }
        })
        .catch(function (err) {
          console.error('Failed to load Camel bottle catalog:', err);
        });
    });
  }

  var LIGHT_SWITCHER_BGS = ['#F6F1E7', '#ECE9E2', '#EAEFEA', '#EEEBF2'];

  function syncColorSwitcherBackground() {
    var isLight = document.documentElement.dataset.theme === 'light';
    document.querySelectorAll('[data-color-switcher]').forEach(function (section) {
      var activeSwatch = section.querySelector('.camel-swatch.is-active') || section.querySelector('[data-swatch-index]');
      if (!activeSwatch) return;
      var idx = parseInt(activeSwatch.getAttribute('data-swatch-index') || '0', 10);
      var darkBg = activeSwatch.getAttribute('data-bg-color') || '#11100D';
      var bg = isLight ? (LIGHT_SWITCHER_BGS[idx] || '#F6F1E7') : darkBg;
      section.style.setProperty('--switcher-bg', bg);
    });
  }

  function initThemeToggle() {
    var buttons = document.querySelectorAll('[data-theme-toggle]');
    if (!buttons.length) return;

    function applyMode(mode) {
      document.documentElement.dataset.theme = mode;
      buttons.forEach(function (btn) {
        btn.setAttribute('aria-pressed', String(mode === 'light'));
      });
      try {
        localStorage.setItem('camel_theme_mode', mode);
      } catch (e) {}
      syncColorSwitcherBackground();
    }

    var current = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
    applyMode(current);

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
        applyMode(next);
      });
    });
  }

  function initColorSwitcher() {
    var sections = document.querySelectorAll('[data-color-switcher]');
    sections.forEach(function (section) {
      var swatches = section.querySelectorAll('[data-swatch-index]');
      var frames = section.querySelectorAll('[data-color-frame]');
      var nameEl = section.querySelector('[data-color-name]');
      var noteEl = section.querySelector('[data-color-note]');
      var linkEl = section.querySelector('[data-color-link]');

      swatches.forEach(function (swatch) {
        swatch.addEventListener('click', function () {
          var idx = parseInt(swatch.getAttribute('data-swatch-index') || '0', 10);
          var darkBg = swatch.getAttribute('data-bg-color');
          var isLight = document.documentElement.dataset.theme === 'light';
          var bg = isLight ? (LIGHT_SWITCHER_BGS[idx] || '#F6F1E7') : darkBg;
          var name = swatch.getAttribute('data-color-label') || '';
          var note = swatch.getAttribute('data-color-desc') || '';
          var url = swatch.getAttribute('data-color-url') || '';
          var imgUrl = swatch.getAttribute('data-color-image') || '';

          if (bg) section.style.setProperty('--switcher-bg', bg);

          swatches.forEach(function (s) {
            var match = s === swatch;
            s.classList.toggle('is-active', match);
            s.setAttribute('aria-pressed', String(match));
          });

          frames.forEach(function (frame) {
            frame.classList.toggle('is-active', frame.getAttribute('data-color-frame') === String(idx));
          });

          if (nameEl) nameEl.textContent = name;
          if (noteEl) noteEl.textContent = note;
          if (linkEl) {
            linkEl.setAttribute('href', url || '#camel-bottles');
            linkEl.setAttribute('data-bottle-title', name);
            linkEl.setAttribute('data-bottle-desc', note);
            linkEl.setAttribute('data-bottle-image', imgUrl);
            linkEl.setAttribute('data-bottle-price', '949');
            linkEl.hidden = false;
          }
        });
      });
    });
  }

  function initBottleQuickViewAndCart() {
    var modal = document.querySelector('[data-bottle-modal]');
    var drawer = document.querySelector('[data-cart-drawer]');
    var checkoutModal = document.querySelector('[data-checkout-modal]');
    if (!modal || !drawer || !checkoutModal) return;

    var modalImg = modal.querySelector('[data-modal-img]');
    var modalCat = modal.querySelector('[data-modal-category]');
    var modalTitle = modal.querySelector('[data-modal-title]');
    var modalPrice = modal.querySelector('[data-modal-price]');
    var modalDesc = modal.querySelector('[data-modal-desc]');
    var modalQtyVal = modal.querySelector('[data-modal-qty-val]');
    var modalAddBtn = modal.querySelector('[data-modal-add]');
    var modalBuyBtn = modal.querySelector('[data-modal-buy]');
    var sizeBtns = modal.querySelectorAll('[data-size]');

    var cartItemsEl = drawer.querySelector('[data-cart-items]');
    var cartDrawerCountEl = drawer.querySelector('[data-cart-drawer-count]');
    var cartSubtotalEl = drawer.querySelector('[data-cart-subtotal]');
    var cartShippingEl = drawer.querySelector('[data-cart-shipping]');
    var cartShipTextEl = drawer.querySelector('[data-cart-ship-text]');
    var cartShipFillEl = drawer.querySelector('[data-cart-ship-fill]');
    var cartBuyBtn = drawer.querySelector('[data-cart-buy]');

    var checkoutFormView = checkoutModal.querySelector('[data-checkout-form-view]');
    var checkoutSuccessView = checkoutModal.querySelector('[data-checkout-success-view]');
    var checkoutForm = checkoutModal.querySelector('[data-checkout-form]');
    var checkoutItemsEl = checkoutModal.querySelector('[data-checkout-items]');
    var checkoutSubtotalEl = checkoutModal.querySelector('[data-checkout-subtotal]');
    var checkoutShippingEl = checkoutModal.querySelector('[data-checkout-shipping]');
    var checkoutTotalEl = checkoutModal.querySelector('[data-checkout-total]');
    var orderCustomerEl = checkoutModal.querySelector('[data-order-customer]');
    var orderIdEl = checkoutModal.querySelector('[data-order-id]');
    var orderPaymentEl = checkoutModal.querySelector('[data-order-payment]');
    var orderSummaryCopyEl = checkoutModal.querySelector('[data-order-summary-copy]');

    var FREE_SHIP_THRESHOLD = 999;
    var SHIPPING_FEE = 79;
    var STORAGE_KEY = 'camel_cart_v2';
    var cart = [];

    try {
      cart = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      if (!Array.isArray(cart)) cart = [];
    } catch (e) {
      cart = [];
    }

    var activeItem = { title: '', category: '', desc: '', image: '', basePrice: 949 };
    var modalQty = 1;
    var activeSize = '500 ml';
    var activeDelta = 0;
    var checkoutSource = 'cart'; // 'cart' | 'direct'
    var checkoutItems = [];

    function saveCart() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
      } catch (e) {}
    }

    function currentUnitPrice() {
      return Math.max(199, Number(activeItem.basePrice || 949) + Number(activeDelta || 0));
    }

    function totalCount() {
      return cart.reduce(function (sum, item) {
        return sum + (item.qty || 1);
      }, 0);
    }

    function calcSubtotal(list) {
      return list.reduce(function (sum, item) {
        return sum + Number(item.price || 949) * (item.qty || 1);
      }, 0);
    }

    function syncModalPrice() {
      if (modalPrice) modalPrice.textContent = formatINR(currentUnitPrice());
    }

    function syncCartUI() {
      var count = totalCount();
      var subtotal = calcSubtotal(cart);
      var shipping = subtotal === 0 || subtotal >= FREE_SHIP_THRESHOLD ? 0 : SHIPPING_FEE;

      document.querySelectorAll('[data-cart-count]').forEach(function (el) {
        el.textContent = String(count);
      });
      if (cartDrawerCountEl) cartDrawerCountEl.textContent = String(count);
      if (cartSubtotalEl) cartSubtotalEl.textContent = formatINR(subtotal);
      if (cartShippingEl) {
        cartShippingEl.textContent = subtotal === 0 ? '—' : (shipping === 0 ? 'Free' : formatINR(shipping));
      }
      if (cartBuyBtn) cartBuyBtn.disabled = cart.length === 0;

      if (cartShipTextEl && cartShipFillEl) {
        var pct = Math.min(100, Math.round((subtotal / FREE_SHIP_THRESHOLD) * 100));
        cartShipFillEl.style.width = pct + '%';
        if (subtotal >= FREE_SHIP_THRESHOLD) {
          cartShipTextEl.textContent = 'Unlocked Free Express Shipping across India';
        } else {
          cartShipTextEl.textContent = 'Add ' + formatINR(FREE_SHIP_THRESHOLD - subtotal) + ' more for Free Express Shipping';
        }
      }

      if (!cartItemsEl) return;
      cartItemsEl.innerHTML = '';

      if (!cart.length) {
        var empty = document.createElement('div');
        empty.className = 'camel-drawer__empty';
        empty.textContent = 'Your Camel cart is empty. Select any flask to add it.';
        cartItemsEl.appendChild(empty);
        return;
      }

      cart.forEach(function (item, idx) {
        var row = document.createElement('div');
        row.className = 'camel-cart-item';

        var img = document.createElement('img');
        img.className = 'camel-cart-item__img';
        img.src = item.image || '';
        img.alt = item.title;
        img.width = 64;
        img.height = 64;

        var meta = document.createElement('div');
        meta.className = 'camel-cart-item__meta';

        var top = document.createElement('div');
        top.className = 'camel-cart-item__top';

        var leftInfo = document.createElement('div');
        var title = document.createElement('div');
        title.className = 'camel-cart-item__title';
        title.textContent = item.title;

        var sizeEl = document.createElement('div');
        sizeEl.className = 'camel-cart-item__size';
        sizeEl.textContent = item.size || '500 ml';

        leftInfo.appendChild(title);
        leftInfo.appendChild(sizeEl);

        var linePrice = document.createElement('span');
        linePrice.className = 'camel-cart-item__price';
        linePrice.textContent = formatINR(Number(item.price || 949) * (item.qty || 1));

        top.appendChild(leftInfo);
        top.appendChild(linePrice);

        var controls = document.createElement('div');
        controls.className = 'camel-cart-item__row';

        var stepper = document.createElement('div');
        stepper.className = 'camel-qty-stepper';

        var dec = document.createElement('button');
        dec.type = 'button';
        dec.className = 'camel-qty-stepper__btn';
        dec.textContent = '-';
        dec.setAttribute('aria-label', 'Decrease quantity');
        dec.addEventListener('click', function () {
          if (cart[idx].qty > 1) cart[idx].qty -= 1;
          else cart.splice(idx, 1);
          saveCart();
          syncCartUI();
        });

        var val = document.createElement('span');
        val.className = 'camel-qty-stepper__val';
        val.textContent = String(item.qty);

        var inc = document.createElement('button');
        inc.type = 'button';
        inc.className = 'camel-qty-stepper__btn';
        inc.textContent = '+';
        inc.setAttribute('aria-label', 'Increase quantity');
        inc.addEventListener('click', function () {
          cart[idx].qty += 1;
          saveCart();
          syncCartUI();
        });

        stepper.appendChild(dec);
        stepper.appendChild(val);
        stepper.appendChild(inc);

        var rm = document.createElement('button');
        rm.type = 'button';
        rm.className = 'camel-cart-item__remove';
        rm.textContent = 'Remove';
        rm.addEventListener('click', function () {
          cart.splice(idx, 1);
          saveCart();
          syncCartUI();
        });

        controls.appendChild(stepper);
        controls.appendChild(rm);

        meta.appendChild(top);
        meta.appendChild(controls);

        row.appendChild(img);
        row.appendChild(meta);
        cartItemsEl.appendChild(row);
      });
    }

    function syncBodyLock() {
      var anyOpen = !modal.hidden || !drawer.hidden || !checkoutModal.hidden;
      document.body.style.overflow = anyOpen ? 'hidden' : '';
    }

    function openModal(data) {
      activeItem = data;
      modalQty = 1;
      activeSize = '500 ml';
      activeDelta = 0;

      sizeBtns.forEach(function (b, idx) {
        b.classList.toggle('is-active', idx === 0);
      });

      if (modalQtyVal) modalQtyVal.textContent = '1';
      if (modalImg && data.image) {
        modalImg.src = data.image;
        modalImg.alt = data.title;
      }
      if (modalCat) modalCat.textContent = data.category || 'Vacuum Flask';
      if (modalTitle) modalTitle.textContent = data.title || 'Camel Flask';
      if (modalDesc) {
        modalDesc.textContent = data.desc || '304 Food-Grade Stainless Steel · Double-Wall Vacuum Insulated';
      }
      syncModalPrice();
      modal.hidden = false;
      syncBodyLock();
    }

    function closeModal() {
      modal.hidden = true;
      syncBodyLock();
    }

    function openDrawer() {
      syncCartUI();
      drawer.hidden = false;
      syncBodyLock();
    }

    function closeDrawer() {
      drawer.hidden = true;
      syncBodyLock();
    }

    function openCheckout(items, source) {
      if (!items.length) return;
      checkoutSource = source;
      checkoutItems = items;

      if (checkoutFormView) checkoutFormView.hidden = false;
      if (checkoutSuccessView) checkoutSuccessView.hidden = true;

      var subtotal = calcSubtotal(items);
      var shipping = subtotal >= FREE_SHIP_THRESHOLD ? 0 : SHIPPING_FEE;
      var total = subtotal + shipping;

      if (checkoutItemsEl) {
        checkoutItemsEl.innerHTML = '';
        items.forEach(function (it) {
          var line = document.createElement('div');
          line.className = 'camel-checkout__item';
          var name = document.createElement('span');
          name.textContent = it.title + ' (' + (it.size || '500 ml') + ') × ' + (it.qty || 1);
          var amt = document.createElement('span');
          amt.textContent = formatINR(Number(it.price || 949) * (it.qty || 1));
          line.appendChild(name);
          line.appendChild(amt);
          checkoutItemsEl.appendChild(line);
        });
      }

      if (checkoutSubtotalEl) checkoutSubtotalEl.textContent = formatINR(subtotal);
      if (checkoutShippingEl) checkoutShippingEl.textContent = shipping === 0 ? 'Free' : formatINR(shipping);
      if (checkoutTotalEl) checkoutTotalEl.textContent = formatINR(total);

      modal.hidden = true;
      drawer.hidden = true;
      checkoutModal.hidden = false;
      syncBodyLock();
    }

    function closeCheckout() {
      checkoutModal.hidden = true;
      syncBodyLock();
    }

    document.addEventListener('click', function (e) {
      var bottleBtn = e.target.closest('[data-bottle-open]');
      if (bottleBtn) {
        e.preventDefault();
        openModal({
          title: bottleBtn.getAttribute('data-bottle-title') || 'Camel Flask',
          category: bottleBtn.getAttribute('data-bottle-category') || 'Vacuum Flask',
          desc: bottleBtn.getAttribute('data-bottle-desc') || '',
          image: bottleBtn.getAttribute('data-bottle-image') || '',
          basePrice: parseInt(bottleBtn.getAttribute('data-bottle-price') || '949', 10)
        });
        return;
      }

      var cartBtn = e.target.closest('[data-cart-open]');
      if (cartBtn) {
        e.preventDefault();
        openDrawer();
      }
    });

    sizeBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        sizeBtns.forEach(function (b) { b.classList.remove('is-active'); });
        btn.classList.add('is-active');
        activeSize = btn.getAttribute('data-size') || '500 ml';
        activeDelta = parseInt(btn.getAttribute('data-delta') || '0', 10);
        syncModalPrice();
      });
    });

    modal.querySelectorAll('[data-modal-close]').forEach(function (el) {
      el.addEventListener('click', closeModal);
    });

    var qtyDec = modal.querySelector('[data-modal-qty-dec]');
    var qtyInc = modal.querySelector('[data-modal-qty-inc]');
    if (qtyDec) {
      qtyDec.addEventListener('click', function () {
        if (modalQty > 1) modalQty -= 1;
        if (modalQtyVal) modalQtyVal.textContent = String(modalQty);
      });
    }
    if (qtyInc) {
      qtyInc.addEventListener('click', function () {
        if (modalQty < 99) modalQty += 1;
        if (modalQtyVal) modalQtyVal.textContent = String(modalQty);
      });
    }

    if (modalAddBtn) {
      modalAddBtn.addEventListener('click', function () {
        var unitPrice = currentUnitPrice();
        var existing = cart.find(function (c) {
          return c.title === activeItem.title && c.size === activeSize;
        });
        if (existing) {
          existing.qty += modalQty;
        } else {
          cart.push({
            title: activeItem.title,
            category: activeItem.category,
            image: activeItem.image,
            size: activeSize,
            price: unitPrice,
            qty: modalQty
          });
        }
        saveCart();
        syncCartUI();
        closeModal();
        openDrawer();
      });
    }

    if (modalBuyBtn) {
      modalBuyBtn.addEventListener('click', function () {
        openCheckout(
          [{
            title: activeItem.title,
            category: activeItem.category,
            image: activeItem.image,
            size: activeSize,
            price: currentUnitPrice(),
            qty: modalQty
          }],
          'direct'
        );
      });
    }

    if (cartBuyBtn) {
      cartBuyBtn.addEventListener('click', function () {
        if (cart.length) openCheckout(cart.slice(), 'cart');
      });
    }

    drawer.querySelectorAll('[data-cart-close]').forEach(function (el) {
      el.addEventListener('click', closeDrawer);
    });

    var clearBtn = drawer.querySelector('[data-cart-clear]');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        cart = [];
        saveCart();
        syncCartUI();
      });
    }

    checkoutModal.querySelectorAll('[data-checkout-close], [data-checkout-done]').forEach(function (el) {
      el.addEventListener('click', closeCheckout);
    });

    if (checkoutForm) {
      checkoutForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var fd = new FormData(checkoutForm);
        var customerName = String(fd.get('name') || 'Customer');
        var paymentMethod = String(fd.get('payment') || 'UPI / QR');
        var subtotal = calcSubtotal(checkoutItems);
        var shipping = subtotal >= FREE_SHIP_THRESHOLD ? 0 : SHIPPING_FEE;
        var total = subtotal + shipping;
        var orderCode = '#CML-' + Math.floor(10000 + Math.random() * 89999);

        if (orderCustomerEl) orderCustomerEl.textContent = customerName;
        if (orderIdEl) orderIdEl.textContent = orderCode;
        if (orderPaymentEl) orderPaymentEl.textContent = paymentMethod;
        if (orderSummaryCopyEl) {
          orderSummaryCopyEl.textContent =
            checkoutItems.length + ' item(s) · Total ' + formatINR(total) + ' · Delivering to ' + String(fd.get('city') || '') + ' ' + String(fd.get('pin') || '');
        }

        if (checkoutSource === 'cart') {
          cart = [];
          saveCart();
          syncCartUI();
        }

        if (checkoutFormView) checkoutFormView.hidden = true;
        if (checkoutSuccessView) checkoutSuccessView.hidden = false;
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (!checkoutModal.hidden) closeCheckout();
        else if (!modal.hidden) closeModal();
        else if (!drawer.hidden) closeDrawer();
      }
    });

    syncCartUI();
  }

  function initHotProof() {
    var proofs = document.querySelectorAll('[data-hot-proof]');
    if (!proofs.length) return;

    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      proofs.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.25 }
    );

    proofs.forEach(function (el) { observer.observe(el); });
  }

  function initHeroVideoMobileGuard() {
    var videos = document.querySelectorAll('.camel-hero__video');
    if (!videos.length) return;
    var isDesktop = window.matchMedia('(min-width: 750px)').matches;
    videos.forEach(function (video) {
      if (!isDesktop) {
        video.pause();
        video.removeAttribute('autoplay');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initHeaderMenu();
    initThemeToggle();
    initBottleExplode();
    initHeroScrollSequence();
    initManifestoScrollFill();
    initManifestoInteractiveLab();
    initSectionReveals();
    initBottleCatalog();
    initColorSwitcher();
    initBottleQuickViewAndCart();
    initHotProof();
    initHeroVideoMobileGuard();
  });

  document.addEventListener('shopify:section:load', function () {
    initManifestoScrollFill();
    initManifestoInteractiveLab();
  });
})();
