/* 만물짱 홈케어 — 공통 스크립트
   헤더 · 진행 바 · 스크롤 등장 · 숫자 카운트업 · 배너 슬라이더
   라이트박스(원문 캡처 · 배너 확대) · 전후 비교 · 영상 극장
*/
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var header = document.getElementById('siteHeader');
  var toggle = document.getElementById('navToggle');
  var nav = document.getElementById('nav');

  /* ---------- 모바일 메뉴 ---------- */
  function closeMenu() {
    if (!header) return;
    header.classList.remove('is-open');
    if (toggle) {
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', '메뉴 열기');
    }
  }

  if (toggle && header) {
    toggle.addEventListener('click', function () {
      var open = header.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    });
  }
  if (nav) {
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeMenu();
    });
  }

  /* ---------- 스크롤 진행 바 · 헤더 그림자 ---------- */
  var bar = document.querySelector('.progress-bar span');
  var ticking = false;
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (header) header.classList.toggle('is-scrolled', y > 8);
    if (bar) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    }
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  onScroll();

  /* ---------- 연도 ---------- */
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- 스크롤 등장 ---------- */
  var revealItems = document.querySelectorAll('[data-reveal]');
  if (revealItems.length) {
    if (reduceMotion || !('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(revealItems, function (el) { el.classList.add('is-in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
      Array.prototype.forEach.call(revealItems, function (el) { io.observe(el); });
    }
  }

  /* ---------- 숫자 카운트업 ---------- */
  function countUp(el) {
    var target = parseFloat(el.getAttribute('data-count')) || 0;
    var deco = el.querySelector('em');
    if (reduceMotion) {
      el.firstChild.nodeValue = String(target);
      return;
    }
    var start = null;
    var dur = 900;
    function frame(t) {
      if (start === null) start = t;
      var p = Math.min(1, (t - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      var value = Math.round(target * eased);
      el.firstChild.nodeValue = String(value);
      if (p < 1) window.requestAnimationFrame(frame);
      else el.firstChild.nodeValue = String(target);
    }
    window.requestAnimationFrame(frame);
  }
  var counters = document.querySelectorAll('[data-count]');
  if (counters.length) {
    if (!('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(counters, countUp);
    } else {
      var cio = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            countUp(entry.target);
            cio.unobserve(entry.target);
          }
        });
      }, { threshold: 0.4 });
      Array.prototype.forEach.call(counters, function (el) { cio.observe(el); });
    }
  }

  /* ---------- 배너 슬라이더 ---------- */
  var banner = document.querySelector('[data-banner]');
  if (banner) {
    (function () {
      var viewport = banner.querySelector('.banner-viewport');
      var track = banner.querySelector('.banner-track');
      var slides = track ? Array.prototype.slice.call(track.children) : [];
      if (!viewport || !track || slides.length < 1) return;

      var dots = Array.prototype.slice.call(banner.querySelectorAll('.banner-dot'));
      var countEl = banner.querySelector('.banner-count b');
      var playBtn = banner.querySelector('.banner-play');
      var DUR = 7000;
      var index = 0;
      var timer = null;
      var paused = false;          // 사용자가 정지 버튼을 눌렀는지
      var holding = false;         // 마우스 호버 · 포커스로 잠시 멈춤
      var inView = true;           // 배너가 화면 안에 있는지
      var pausesForMotion = reduceMotion;

      banner.style.setProperty('--banner-duration', DUR + 'ms');

      function currentImg(at) {
        return slides[at] ? slides[at].querySelector('img') : null;
      }

      var supportsAspect = !!(window.CSS && CSS.supports && CSS.supports('aspect-ratio', '1 / 1'));

      function ratioOf(img) {
        if (img && img.naturalWidth && img.naturalHeight) return img.naturalWidth / img.naturalHeight;
        var sw = img ? parseFloat(img.getAttribute('width')) : 0;
        var sh = img ? parseFloat(img.getAttribute('height')) : 0;
        return (sw && sh) ? sw / sh : 3.318;
      }

      /* 활성 배너의 원본 비율을 그대로 컨테이너에 적용 — 잘림·찌그러짐 없이 폭을 꽉 채웁니다. */
      function fitHeight() {
        var ratio = ratioOf(currentImg(index));
        if (supportsAspect) {
          viewport.style.setProperty('--banner-ar', String(Math.round(ratio * 10000) / 10000));
          viewport.style.height = '';
        } else {
          viewport.style.height = Math.round(viewport.clientWidth / ratio) + 'px';
        }
      }

      function paintDots() {
        dots.forEach(function (dot, i) {
          var on = i === index;
          dot.classList.toggle('is-active', on);
          dot.setAttribute('aria-selected', on ? 'true' : 'false');
          dot.setAttribute('tabindex', on ? '0' : '-1');
        });
        if (countEl) countEl.textContent = String(index + 1);
      }

      function goTo(next, restart) {
        index = (next + slides.length) % slides.length;
        track.style.transform = 'translate3d(-' + (index * 100) + '%, 0, 0)';
        paintDots();
        fitHeight();
        if (restart !== false) cycle();
      }

      function stopTimer() {
        if (timer) { window.clearInterval(timer); timer = null; }
      }

      function cycle() {
        stopTimer();
        if (paused || holding || pausesForMotion || document.hidden || !inView) return;
        timer = window.setInterval(function () { goTo(index + 1, false); }, DUR);
      }

      function setPaused(next) {
        paused = next;
        banner.classList.toggle('is-paused', paused || holding);
        if (playBtn) {
          playBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
          playBtn.setAttribute('aria-label', paused ? '자동 넘김 다시 시작' : '자동 넘김 잠시 멈춤');
          var label = playBtn.querySelector('span');
          if (label) label.textContent = paused ? '재생' : '정지';
        }
        if (paused) stopTimer(); else cycle();
      }

      banner.querySelectorAll('[data-banner-prev]').forEach(function (b) {
        b.addEventListener('click', function () { goTo(index - 1); });
      });
      banner.querySelectorAll('[data-banner-next]').forEach(function (b) {
        b.addEventListener('click', function () { goTo(index + 1); });
      });

      dots.forEach(function (dot, i) {
        dot.addEventListener('click', function () { goTo(i); });
      });

      if (playBtn) {
        playBtn.addEventListener('click', function () { setPaused(!paused); });
      }

      banner.addEventListener('mouseenter', function () {
        holding = true;
        banner.classList.add('is-paused');
        stopTimer();
      });
      banner.addEventListener('mouseleave', function () {
        holding = false;
        if (!paused) banner.classList.remove('is-paused');
        cycle();
      });
      banner.addEventListener('focusin', function () {
        holding = true;
        banner.classList.add('is-paused');
        stopTimer();
      });
      banner.addEventListener('focusout', function () {
        holding = false;
        if (!paused) banner.classList.remove('is-paused');
        cycle();
      });

      banner.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(index - 1); }
        if (e.key === 'ArrowRight') { e.preventDefault(); goTo(index + 1); }
      });

      /* 손가락 · 마우스로 넘기기 */
      var startX = 0, startY = 0, tracking = false;
      viewport.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        tracking = true;
        startX = e.clientX;
        startY = e.clientY;
      });
      viewport.addEventListener('pointerup', function (e) {
        if (!tracking) return;
        tracking = false;
        var dx = e.clientX - startX;
        var dy = e.clientY - startY;
        if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy)) {
          goTo(index + (dx < 0 ? 1 : -1));
        }
      });
      viewport.addEventListener('pointercancel', function () { tracking = false; });

      document.addEventListener('visibilitychange', function () {
        if (document.hidden) stopTimer(); else cycle();
      });

      /* 배너가 화면 밖에 있으면 자동 넘김을 멈춥니다.
         배너마다 원본 비율이 달라 높이가 바뀌므로, 보고 있지 않을 때 페이지가 밀리지 않게 합니다. */
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            inView = entry.isIntersecting;
            if (inView) cycle(); else stopTimer();
          });
        }, { threshold: 0.2 }).observe(banner);
      }

      window.addEventListener('resize', fitHeight);

      Array.prototype.forEach.call(slides, function (slide, i) {
        var img = slide.querySelector('img');
        if (!img) return;
        if (img.complete) {
          if (i === index) fitHeight();
        } else {
          img.addEventListener('load', function () { if (i === index) fitHeight(); });
        }
      });

      paintDots();
      fitHeight();
      cycle();
      if (pausesForMotion) setPaused(true);
    })();
  }

  /* ---------- 모달 (라이트박스 · 전후 비교 · 영상) ---------- */
  var modal = document.getElementById('modal');
  var modalBody = modal ? modal.querySelector('[data-modal-body]') : null;
  var modalClose = modal ? modal.querySelector('.modal-close') : null;
  var lastFocus = null;

  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    var m = Math.floor(sec / 60);
    var s = Math.round(sec % 60);
    if (s === 60) { m += 1; s = 0; }
    return m + ':' + (s < 10 ? '0' + s : s);
  }

  function openModal(build, labelledBy) {
    if (!modal) return;
    lastFocus = document.activeElement;
    modal.querySelector('.modal-panel').classList.remove('modal-panel--bare');
    modalBody.innerHTML = '';
    build(modalBody);
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    if (modalClose) modalClose.focus();
    if (labelledBy) modal.querySelector('.modal-panel').setAttribute('aria-label', labelledBy);
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    var video = modal.querySelector('video');
    if (video) { try { video.pause(); } catch (err) {} }
    modal.hidden = true;
    modalBody.innerHTML = '';
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  if (modal) {
    modal.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if (modal.hidden) return;
      if (e.key === 'Escape') closeModal();
    });
  }

  /* --- 원문 캡처 · 배너 확대 라이트박스 --- */
  var zoomItems = Array.prototype.slice.call(document.querySelectorAll('[data-zoom]'));
  zoomItems.forEach(function (el) {
    el.addEventListener('click', function () {
      var group = el.getAttribute('data-zoom');
      var list = group ? zoomItems.filter(function (x) { return x.getAttribute('data-zoom') === group; }) : [el];
      var at = list.indexOf(el);
      showImage(list, at);
    });
  });

  function showImage(list, at) {
    openModal(function (host) {
      var panel = modal.querySelector('.modal-panel');
      panel.classList.add('modal-panel--bare');
      host.innerHTML =
        '<button class="modal-nav modal-nav--prev" type="button" aria-label="이전 사진"' +
        (list.length > 1 ? '' : ' hidden') + '><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M15 6l-6 6 6 6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
        '<button class="modal-nav modal-nav--next" type="button" aria-label="다음 사진"' +
        (list.length > 1 ? '' : ' hidden') + '><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
        '<figure class="modal-media"><img alt=""></figure>' +
        '<p class="modal-caption"></p>';
      var box = host.querySelector('.modal-media');
      var img = host.querySelector('img');
      var cap = host.querySelector('.modal-caption');
      var i = at;
      function paint() {
        var item = list[i];
        var big = item.getAttribute('data-full') || item.getAttribute('src');
        img.classList.remove('is-zoomed');
        box.classList.remove('is-zoomed');
        img.setAttribute('src', big || '');
        img.setAttribute('alt', item.getAttribute('data-alt') || '');
        cap.textContent = (item.getAttribute('data-caption') || '') + (list.length > 1 ? ' (' + (i + 1) + '/' + list.length + ')' : '') + ' · 사진을 눌러 더 크게';
      }
      paint();
      img.addEventListener('click', function () {
        var on = img.classList.toggle('is-zoomed');
        box.classList.toggle('is-zoomed', on);
      });
      var prev = host.querySelector('.modal-nav--prev');
      var next = host.querySelector('.modal-nav--next');
      if (prev) prev.addEventListener('click', function () { i = (i - 1 + list.length) % list.length; paint(); });
      if (next) next.addEventListener('click', function () { i = (i + 1) % list.length; paint(); });
      host.addEventListener('click', function (e) {
        if (e.target === box) closeModal();
      });
      document.addEventListener('keydown', function onKey(e) {
        if (modal.hidden) { document.removeEventListener('keydown', onKey); return; }
        if (!prev || !next) return;
        if (e.key === 'ArrowLeft') { i = (i - 1 + list.length) % list.length; paint(); }
        if (e.key === 'ArrowRight') { i = (i + 1) % list.length; paint(); }
      });
    }, '사진 크게 보기');
  }

  /* --- 전후 비교 --- */
  document.querySelectorAll('[data-compare]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var before = btn.getAttribute('data-before');
      var after = btn.getAttribute('data-after');
      var title = btn.getAttribute('data-title') || '시공 전후';
      openModal(function (host) {
        host.innerHTML =
          '<div class="compare">' +
          '<div class="compare-head"><h3>' + title + '</h3><span>막대를 움직여 보세요</span></div>' +
          '<div class="compare-stage">' +
          '<img class="before-img" src="' + before + '" alt="' + title + ' 작업 전">' +
          '<img class="after-img" src="' + after + '" alt="' + title + ' 작업 후">' +
          '<span class="compare-tag before">작업 전</span><span class="compare-tag after">작업 후</span>' +
          '<span class="compare-line"></span>' +
          '<span class="compare-knob"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true"><path d="M9 6l-4 6 4 6M15 6l4 6-4 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
          '</div>' +
          '<input type="range" min="0" max="100" value="50" step="1" aria-label="전후 비교 위치">' +
          '<p class="compare-foot">작업 전·후 사진입니다. 같은 자리를 찍은 컷도 있고, 비슷한 부위를 함께 놓은 컷도 있습니다. 집집마다 배관 상태가 달라 실제 작업 범위와 금액은 방문 전 사진 견적으로 안내합니다.</p>' +
          '</div>';
        var range = host.querySelector('input[type="range"]');
        var stage = host.querySelector('.compare-stage');
        var line = host.querySelector('.compare-line');
        var knob = host.querySelector('.compare-knob');
        function apply(v) {
          var p = Math.max(0, Math.min(100, v));
          host.querySelector('.after-img').style.clipPath = 'inset(0 0 0 ' + p + '%)';
          line.style.left = p + '%';
          knob.style.left = p + '%';
        }
        range.addEventListener('input', function () { apply(Number(range.value)); });
        var dragging = false;
        function fromEvent(e) {
          var rect = stage.getBoundingClientRect();
          var x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
          var p = (x / rect.width) * 100;
          range.value = String(Math.round(p));
          apply(p);
        }
        stage.addEventListener('pointerdown', function (e) { dragging = true; fromEvent(e); });
        window.addEventListener('pointermove', function (e) { if (dragging) fromEvent(e); });
        window.addEventListener('pointerup', function () { dragging = false; });
        apply(50);
      }, title);
    });
  });

  /* --- 영상 극장 --- */
  var videoButtons = Array.prototype.slice.call(document.querySelectorAll('[data-video]'));
  videoButtons.forEach(function (btn, order) {
    btn.addEventListener('click', function () { openVideo(order); });
  });

  function openVideo(at) {
    if (!videoButtons.length) return;
    var i = (at + videoButtons.length) % videoButtons.length;
    var src = videoButtons[i].getAttribute('data-video');
    var title = videoButtons[i].getAttribute('data-title') || '';
    var desc = videoButtons[i].getAttribute('data-desc') || '';
    var poster = videoButtons[i].getAttribute('data-poster') || '';

    function build(host) {
      host.innerHTML =
        '<div class="theater">' +
        '<div class="theater-stage"><video controls playsinline preload="metadata" poster="' + poster + '">' +
        '<source src="' + src + '" type="video/mp4">브라우저가 동영상을 지원하지 않습니다.</video></div>' +
        '<div class="theater-body">' +
        '<h3>' + title + '</h3><p>' + desc + '</p>' +
        '<div class="theater-tools">' +
        '<button class="tool-btn" type="button" data-act="mute" aria-pressed="false">소리 끄기</button>' +
        '<button class="tool-btn" type="button" data-act="loop" aria-pressed="false">반복 재생</button>' +
        '<button class="tool-btn" type="button" data-act="speed">재생 속도 1배</button>' +
        '<button class="tool-btn" type="button" data-act="restart">처음부터</button>' +
        '</div>' +
        '<div class="seek-row" data-seek aria-label="구간 이동"></div>' +
        '<div class="theater-nav">' +
        '<button class="btn btn--ghost btn--sm" type="button" data-vprev>← 이전 영상</button>' +
        '<button class="btn btn--ghost btn--sm" type="button" data-vnext>다음 영상 →</button>' +
        '</div>' +
        '</div></div>';

      var video = host.querySelector('video');
      var muteBtn = host.querySelector('[data-act="mute"]');
      var loopBtn = host.querySelector('[data-act="loop"]');
      var speedBtn = host.querySelector('[data-act="speed"]');
      var seekRow = host.querySelector('[data-seek]');
      var speeds = [1, 1.25, 1.5];
      var speedAt = 0;

      muteBtn.addEventListener('click', function () {
        video.muted = !video.muted;
        muteBtn.setAttribute('aria-pressed', video.muted ? 'true' : 'false');
        muteBtn.textContent = video.muted ? '소리 켜기' : '소리 끄기';
      });
      loopBtn.addEventListener('click', function () {
        video.loop = !video.loop;
        loopBtn.setAttribute('aria-pressed', video.loop ? 'true' : 'false');
        loopBtn.textContent = video.loop ? '반복 끄기' : '반복 재생';
      });
      speedBtn.addEventListener('click', function () {
        speedAt = (speedAt + 1) % speeds.length;
        video.playbackRate = speeds[speedAt];
        speedBtn.textContent = '재생 속도 ' + speeds[speedAt] + '배';
      });
      host.querySelector('[data-act="restart"]').addEventListener('click', function () {
        video.currentTime = 0;
        var p = video.play();
        if (p && p.catch) p.catch(function () {});
      });
      function buildSeek() {
        var d = video.duration;
        if (!isFinite(d) || d <= 0) return;
        var marks = [0, d / 3, (d / 3) * 2];
        seekRow.innerHTML = '';
        marks.forEach(function (t, k) {
          var b = document.createElement('button');
          b.type = 'button';
          b.textContent = (k === 0 ? '처음 ' : k === 1 ? '중간 ' : '마무리 ') + formatTime(t);
          b.addEventListener('click', function () {
            video.currentTime = t;
            var p = video.play();
            if (p && p.catch) p.catch(function () {});
          });
          seekRow.appendChild(b);
        });
      }
      video.addEventListener('loadedmetadata', buildSeek);
      if (video.readyState >= 1) buildSeek();

      host.querySelector('[data-vprev]').addEventListener('click', function () {
        closeModal();
        openVideo(i - 1);
      });
      host.querySelector('[data-vnext]').addEventListener('click', function () {
        closeModal();
        openVideo(i + 1);
      });

      modal.querySelector('.modal-panel').classList.remove('modal-panel--bare');
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
    }

    openModal(build, title);
  }

  /* 화면 밖 링크는 새 창 안전장치 */
  document.querySelectorAll('a[target="_blank"]').forEach(function (a) {
    if (!a.getAttribute('rel')) a.setAttribute('rel', 'noopener');
  });
})();
