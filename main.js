/* عمق الصفحة — CSS transforms بس، مفيش مكتبات ومفيش WebGL.
   كل الحركة بتتكتب في requestAnimationFrame واحد، وبتقف لو المستخدم
   طالب تقليل الحركة. من غير الجافاسكريبت الصفحة بتفضل مسطحة وسليمة. */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  var hero = document.querySelector(".hero");
  if (!hero) return;

  var heroIn = hero.querySelector(".hero-in");
  var layers = [].slice.call(hero.querySelectorAll("[data-ptr]"));
  var drifts = [].slice.call(document.querySelectorAll("[data-drift]"));
  var shots = [].slice.call(document.querySelectorAll(".shot"));
  var frames = shots.map(function (s) { return s.querySelector(".frame"); });

  var vh = window.innerHeight;
  var sy = window.pageYOffset || 0;
  var mx = 0, my = 0;
  var tilt = window.innerWidth < 700 ? 5 : 8;
  var queued = false, running = false;

  layers.forEach(function (el) {
    el._ptr = parseFloat(el.getAttribute("data-ptr")) || 0;
  });
  drifts.forEach(function (el) {
    el._drift = parseFloat(el.getAttribute("data-drift")) || 0;
  });

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function px(n) { return Math.round(n) + "px"; }

  function paint() {
    queued = false;

    // 1) الهيرو بيتأخر شوية عن الصفحة، وكل عنصر فيه بيتحرك بكام بكسل مع الماوس
    if (heroIn) heroIn.style.transform = "translate3d(0," + px(Math.min(sy, 900) * 0.035) + ",0)";
    for (var i = 0; i < layers.length; i++) {
      var el = layers[i];
      el.style.transform = "translate3d(" + px(mx * el._ptr) + "," + px(my * el._ptr) + ",0)";
    }

    // 2) عناوين الأقسام بتزحف عكس المحتوى
    for (var d = 0; d < drifts.length; d++) {
      var el2 = drifts[d];
      var r2 = el2.getBoundingClientRect();
      var t = clamp((r2.top + r2.height / 2 - vh / 2) / vh, -1, 1);
      el2.style.transform = "translate3d(0," + px(t * el2._drift) + ",0)";
    }

    // 3) الكروت: بترجع لورا في المنظور وبتتعدل وهي داخلة الشاشة
    for (var j = 0; j < shots.length; j++) {
      var r = shots[j].getBoundingClientRect();
      var p = clamp((vh - r.top) / (vh * 0.95), 0, 1);
      var e = 1 - p;
      frames[j].style.transform =
        "translate3d(0," + px(e * 26) + "," + px(-e * 90) + ") rotateX(" + (e * tilt).toFixed(2) + "deg)";
    }
  }

  function queue() {
    if (!queued) { queued = true; requestAnimationFrame(paint); }
  }

  function onScroll() { sy = window.pageYOffset || document.documentElement.scrollTop; queue(); }

  function onResize() {
    vh = window.innerHeight;
    tilt = window.innerWidth < 700 ? 5 : 8;
    queue();
  }

  function onPointer(ev) {
    mx = (ev.clientX / window.innerWidth - 0.5) * 2;
    my = (ev.clientY / window.innerHeight - 0.5) * 2;
    queue();
  }

  function onLeave() { mx = 0; my = 0; queue(); }

  function start() {
    if (running) return;
    running = true;
    sy = window.pageYOffset || document.documentElement.scrollTop;
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    if (fine.matches) {
      hero.addEventListener("pointermove", onPointer, { passive: true });
      hero.addEventListener("pointerleave", onLeave, { passive: true });
    }
    document.documentElement.classList.add("has-depth");
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(queue); }
    queue();
  }

  function stop() {
    if (!running) return;
    running = false;
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("resize", onResize);
    hero.removeEventListener("pointermove", onPointer);
    hero.removeEventListener("pointerleave", onLeave);
    document.documentElement.classList.remove("has-depth");
    if (heroIn) heroIn.style.transform = "";
    layers.forEach(function (el) { el.style.transform = ""; });
    drifts.forEach(function (el) { el.style.transform = ""; });
    frames.forEach(function (f) { f.style.transform = ""; });
  }

  function sync() {
    if (reduce.matches) { stop(); return; }
    start();
  }

  sync();
  if (reduce.addEventListener) reduce.addEventListener("change", sync);
})();
