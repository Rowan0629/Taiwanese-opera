/* 圖片與影片的「預留圖」切換：
   - <figure class="media" data-image="檔名" data-alt="替代文字">：檔案存在就換成真圖，否則維持預留圖
   - <div class="video-slot" data-youtube="影片代號" data-start="開始秒數（可省略）">：沒有代號顯示預留框；有代號則顯示「播放」按鈕，
     按了才載入 YouTube（一次只會有一支）
   - <section id="intro">：首頁片頭動畫，intro.mp4 存在才顯示 */
(function () {
  'use strict';
  var O = window.OPERA;

  /* ---------- 圖片 ---------- */
  function mountImage(fig, file, alt) {
    var ph = fig.querySelector('.ph');
    if (!file || !ph) return;
    var img = new Image();
    img.className = 'media-img';
    img.alt = alt || '';
    var pos = fig.getAttribute('data-pos');
    if (pos) img.style.objectPosition = pos; /* 方格裡裁切時，人物的位置（例如 36% 50%） */
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.onload = function () {
      var cap = fig.querySelector('figcaption');
      img.setAttribute('aria-label', '放大照片' + (cap && cap.textContent ? '：' + cap.textContent.trim() : ''));
      if (ph.parentNode) ph.parentNode.replaceChild(img, ph);
    };
    /* 方格裡先放中等大小的縮圖（載入快、一樣清楚），點開放大時才載入原圖 */
    var full = 'assets/images/' + file;
    var inGrid = fig.closest && fig.closest('.card-body') && !fig.classList.contains('media-solo');
    img.setAttribute('data-full', full);
    img.src = inGrid ? 'assets/images/thumb/' + file : full;
  }
  O.media = { mountImage: mountImage };

  var figs = document.querySelectorAll('figure.media[data-image]');
  for (var i = 0; i < figs.length; i++) {
    mountImage(figs[i], figs[i].getAttribute('data-image'), figs[i].getAttribute('data-alt'));
  }

  /* ---------- 相簿排版：卡片裡的照片（一張也一樣）自動排成整齊的一排三個，點一下可放大；加上 media-solo 的照片維持單張大圖 ---------- */
  function groupPhotos() {
    var bodies = document.querySelectorAll('.card-body');
    for (var b = 0; b < bodies.length; b++) {
      var kids = Array.prototype.slice.call(bodies[b].children);
      var run = [];
      var flush = function () {
        if (run.length >= 1) {
          var g = O.el('div', { class: 'gallery' });
          run[0].parentNode.insertBefore(g, run[0]);
          run.forEach(function (f) { g.appendChild(f); });
        }
        run = [];
      };
      kids.forEach(function (k) {
        if (k.matches && k.matches('figure.media[data-image]:not(.media-solo)')) run.push(k);
        else flush();
      });
      flush();
    }
  }
  groupPhotos();

  var lb = null;
  var lbItems = [];
  var lbIndex = 0;
  var lbOpener = null;

  function lbBuild() {
    var box = O.el('div', { class: 'lightbox', role: 'dialog', 'aria-modal': 'true', 'aria-label': '照片放大檢視' });
    box.hidden = true;
    var close = O.el('button', { type: 'button', class: 'lb-btn lb-close', 'aria-label': '關閉' }, '✕');
    var prev = O.el('button', { type: 'button', class: 'lb-btn lb-prev', 'aria-label': '上一張' }, '‹');
    var next = O.el('button', { type: 'button', class: 'lb-btn lb-next', 'aria-label': '下一張' }, '›');
    var fig = O.el('figure', { class: 'lb-fig' });
    var img = O.el('img', { class: 'lb-img', alt: '' });
    var cap = O.el('figcaption', { class: 'lb-cap' });
    fig.appendChild(img);
    fig.appendChild(cap);
    [fig, close, prev, next].forEach(function (n) { box.appendChild(n); });
    box.addEventListener('click', function (e) {
      if (e.target === box || e.target === fig) lbClose();
    });
    close.addEventListener('click', lbClose);
    prev.addEventListener('click', function () { lbShow(lbIndex - 1); });
    next.addEventListener('click', function () { lbShow(lbIndex + 1); });
    document.body.appendChild(box);
    return { box: box, img: img, cap: cap, prev: prev, next: next, close: close };
  }

  function lbShow(i) {
    var n = lbItems.length;
    lbIndex = (i + n) % n;
    var it = lbItems[lbIndex];
    lb.img.src = it.src;
    lb.img.alt = it.alt;
    lb.cap.textContent = (it.caption ? it.caption + '　' : '') + (n > 1 ? (lbIndex + 1) + ' / ' + n : '');
    lb.prev.hidden = lb.next.hidden = n < 2;
  }

  function lbOpen(img) {
    if (!lb) lb = lbBuild();
    var group = img.closest('.gallery, .photo-row');
    var imgs = group ? group.querySelectorAll('.media-img') : [img];
    lbItems = Array.prototype.map.call(imgs, function (el) {
      var cap = el.parentNode.querySelector('figcaption');
      return { el: el, src: el.getAttribute('data-full') || el.currentSrc || el.src, alt: el.alt, caption: cap ? cap.textContent.trim() : '' };
    });
    var start = 0;
    lbItems.forEach(function (it, k) { if (it.el === img) start = k; });
    lbOpener = img;
    lb.box.hidden = false;
    document.body.classList.add('lb-open');
    lbShow(start);
    lb.close.focus();
  }

  function lbClose() {
    if (!lb || lb.box.hidden) return;
    lb.box.hidden = true;
    document.body.classList.remove('lb-open');
    if (lbOpener && lbOpener.focus) lbOpener.focus();
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t && t.classList && t.classList.contains('media-img')) lbOpen(t);
  });
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (lb && !lb.box.hidden) {
      if (e.key === 'Escape') lbClose();
      else if (e.key === 'ArrowLeft') lbShow(lbIndex - 1);
      else if (e.key === 'ArrowRight') lbShow(lbIndex + 1);
      else if (e.key === 'Tab') {
        /* 焦點留在放大視窗裡 */
        var btns = Array.prototype.filter.call(lb.box.querySelectorAll('button'), function (x) { return !x.hidden; });
        var first = btns[0], last = btns[btns.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    } else if ((e.key === 'Enter' || e.key === ' ') && t && t.classList && t.classList.contains('media-img')) {
      e.preventDefault();
      lbOpen(t);
    }
  });

  /* ---------- YouTube ---------- */
  var ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;
  var slots = [];

  function resetSlot(slot) {
    var id = slot.getAttribute('data-youtube');
    var title = slot.getAttribute('data-title') || '影片';
    slot.textContent = '';
    var poster = slot.getAttribute('data-poster');
    var btn = O.el('button', { type: 'button', class: 'video-play' });
    if (poster) {
      /* 直式影片的封面：完整顯示在深色框中間；圖載入失敗就退回純色按鈕 */
      var img = O.el('img', { class: 'video-poster', src: poster, alt: '' });
      img.addEventListener('error', function () {
        btn.classList.remove('has-poster');
        if (img.parentNode) img.parentNode.removeChild(img);
      });
      btn.classList.add('has-poster');
      btn.appendChild(img);
    }
    btn.appendChild(O.el('span', { class: 'play-icon', 'aria-hidden': 'true' }, '▶'));
    btn.appendChild(O.el('span', { class: 'video-play-label' }, '播放：' + title));
    btn.addEventListener('click', function () {
      slots.forEach(function (s) {
        if (s !== slot && s.querySelector('iframe')) resetSlot(s);
      });
      load(slot, id, title);
    });
    slot.appendChild(btn);
  }

  function load(slot, id, title) {
    slot.textContent = '';
    /* data-start：從影片的第幾秒開始播（只接受整數） */
    var start = parseInt(slot.getAttribute('data-start'), 10);
    var startQ = start > 0 ? '&start=' + start : '';
    var frame = O.el('iframe', {
      class: 'video-frame',
      src: 'https://www.youtube-nocookie.com/embed/' + id + '?rel=0&autoplay=1' + startQ,
      title: title,
      loading: 'lazy',
      allow: 'accelerometer; autoplay; encrypted-media; picture-in-picture',
      referrerpolicy: 'strict-origin-when-cross-origin',
      allowfullscreen: ''
    });
    slot.appendChild(frame);
    var p = O.el('p', { class: 'video-fallback' });
    p.appendChild(document.createTextNode('影片無法播放？ '));
    p.appendChild(O.el('a', {
      href: 'https://www.youtube.com/watch?v=' + id + (start > 0 ? '&t=' + start + 's' : ''),
      target: '_blank',
      rel: 'noopener noreferrer'
    }, '到 YouTube 觀看'));
    slot.appendChild(p);
  }

  var vs = document.querySelectorAll('.video-slot');
  for (var j = 0; j < vs.length; j++) {
    var slot = vs[j];
    var vid = (slot.getAttribute('data-youtube') || '').trim();
    if (ID_PATTERN.test(vid)) {
      slot.setAttribute('data-youtube', vid);
      slots.push(slot);
      resetSlot(slot);
    }
    /* 沒有代號：保留 HTML 裡寫好的「影片準備中」預留框 */
  }

  /* ---------- 首頁片頭動畫 ---------- */
  var intro = document.getElementById('intro');
  if (intro) {
    var frame = document.getElementById('intro-frame');
    var controls = document.getElementById('intro-controls');
    var playBtn = document.getElementById('intro-play');
    var ph = frame.querySelector('.ph');

    var v = document.createElement('video');
    v.className = 'intro-video';
    v.muted = true; /* 片頭沒有聲音 */
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.preload = 'metadata';
    v.poster = 'assets/video/intro-poster.jpg';
    v.setAttribute('aria-label', '歌仔戲片頭動畫');

    function renderButtons() {
      playBtn.textContent = v.paused ? '播放' : '暫停';
    }

    v.addEventListener('loadedmetadata', function () {
      if (ph && ph.parentNode) frame.replaceChild(v, ph);
      controls.hidden = false;
      renderButtons();
      /* 使用者設定了「減少動態效果」時，不自動播放，只顯示封面 */
      if (!O.reducedMotion()) {
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      }
    });
    ['play', 'pause', 'ended'].forEach(function (ev) {
      v.addEventListener(ev, renderButtons);
    });
    /* 載入失敗：維持預留框，不顯示控制按鈕 */
    v.addEventListener('error', function () {
      controls.hidden = true;
    });

    playBtn.addEventListener('click', function () {
      if (v.paused) {
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      } else {
        v.pause();
      }
    });

    v.src = 'assets/video/intro.mp4';
  }
})();
