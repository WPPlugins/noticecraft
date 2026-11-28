/* NoticeCraft editable source. No build step required. */
(() => {
    "use strict";
    function el(tag, cls, text) {
        const e = document.createElement(tag);
        if (cls)
            e.className = cls;
        if (text !== undefined)
            e.textContent = text;
        return e;
    }
    // Measure the real rendered group; two equal blocks guarantee an invisible loop seam.
    const tickerJobs = new Map();
    let tickerFrame = 0;
    const tickerObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(scheduleTickers) : null;
    function scheduleTickers() {
        if (!tickerFrame) tickerFrame = requestAnimationFrame(updateTickers);
    }
    function updateTickers() {
        tickerFrame = 0;
        tickerJobs.forEach((job, notice) => {
            if (!notice.isConnected) {
                tickerObserver?.unobserve(job.viewport);
                tickerObserver?.unobserve(job.group);
                tickerJobs.delete(notice);
                return;
            }
            const { viewport, track, group, speed } = job;
            const width = group.getBoundingClientRect().width;
            const available = viewport.clientWidth;
            if (!width || !available) return;
            const copies = Math.max(1, Math.ceil(available / width));
            if (job.width === width && job.copies === copies) return;
            // The original group stays accessible; visual repeats are hidden from assistive technology.
            while (track.children.length > 1) track.lastElementChild.remove();
            for (let i = 1; i < copies * 2; i++) {
                const clone = group.cloneNode(true);
                clone.setAttribute("aria-hidden", "true");
                track.append(clone);
            }
            const distance = width * copies;
            track.style.setProperty("--noticecraft-distance", distance + "px");
            // Preserve the previous duration as the time for one original message sequence.
            track.style.setProperty("--noticecraft-loop-duration", speed * copies + "s");
            track.classList.add("noticecraft-track-ready");
            job.width = width;
            job.copies = copies;
        });
    }
    function prepareTicker(notice, viewport, track, group, speed) {
        tickerJobs.set(notice, { viewport, track, group, speed: Math.max(5, Number(speed) || 22) });
        tickerObserver?.observe(viewport);
        tickerObserver?.observe(group);
        scheduleTickers();
    }
    window.addEventListener("resize", scheduleTickers);
    // Late fonts and lazy-loaded styles can change the actual rendered width.
    if (document.fonts) document.fonts.ready.then(scheduleTickers);
    const tickerCleanup = new MutationObserver(() => {
        if (tickerJobs.size) scheduleTickers();
    });
    tickerCleanup.observe(document.documentElement, { childList: true, subtree: true });
    function createNotice(item, preview = false) {
        const { type, template: t, options: o } = item;
        const n = el("div", `noticecraft-notice noticecraft-${type} noticecraft-layout-${t.layout} noticecraft-shape-${t.shape} noticecraft-font-${t.font} ${t.pattern ? "noticecraft-pattern" : ""} ${t.border ? "noticecraft-bordered" : ""} ${t.shadow ? "noticecraft-shadow" : ""} noticecraft-pos-${o.position || "top"} noticecraft-device-${o.devices || "all"}`);
        n.style.setProperty("--noticecraft-bg", o.background || t.background);
        n.style.setProperty("--noticecraft-text", o.text || t.text);
        n.style.setProperty("--noticecraft-accent", o.accent || t.accent);
        n.style.setProperty("--noticecraft-size", (o.font_size || 15) + "px");
        n.style.setProperty("--noticecraft-padding", (o.padding || 14) + "px");
        n.style.setProperty("--noticecraft-radius", (o.radius ?? 12) + "px");
        n.style.setProperty("--noticecraft-width", (o.width || 340) + "px");
        n.style.setProperty("--noticecraft-speed", (o.speed || 22) + "s");
        n.style.setProperty("--noticecraft-x", Math.min(200, Math.max(0, Number(o.offset_x ?? 20))) + "px");
        n.style.setProperty("--noticecraft-y", Math.min(200, Math.max(0, Number(o.offset_y ?? 20))) + "px");
        if (type !== "floating" && Number(o.sticky)) n.classList.add("noticecraft-sticky");
        if (preview) {
            n.style.position = "relative";
            n.style.left = "auto";
            n.style.right = "auto";
            n.style.top = "auto";
            n.style.bottom = "auto";
            n.style.width = type === "floating" ? "min(340px,90%)" : "100%";
            n.style.zIndex = "1";
        }
        const inner = el("div", "noticecraft-inner");
        n.append(inner);
        if (o.logo) {
            const img = el("img", "noticecraft-logo");
            img.src = o.logo;
            img.alt = "";
            inner.append(img);
        }
        if (o.show_label && o.label)
            inner.append(el("span", "noticecraft-label", o.label));
        const messages = String(o.message || "").split(/\n|\|/).map(x => x.trim()).filter(Boolean);
        if (type === "ticker") {
            const viewport = el("div", "noticecraft-viewport");
            if (o.animation === "fade") {
                const fade = el("span", "noticecraft-fader", messages[0] || "");
                fade.style.textAlign = ["left", "center", "right"].includes(o.message_align) ? o.message_align : "center";
                viewport.append(fade);
                if (messages.length > 1 && (!preview || o.noticecraft_live_preview)) {
                    let i = 0;
                    const timer = setInterval(() => {
                        if (!n.isConnected) {
                            clearInterval(timer);
                            return;
                        }
                        fade.textContent = messages[++i % messages.length];
                        fade.style.animation = "none";
                        void fade.offsetWidth;
                        fade.style.animation = "noticecraft-fade .6s ease";
                    }, Math.max(2, Number(o.speed) || 5) * 1000 / Math.max(messages.length, 1));
                }
            }
            else {
                // Repeat whole message groups, including their trailing spacing.
                const track = el("div", "noticecraft-track");
                const group = el("div", "noticecraft-ticker-group");
                messages.forEach(message => {
                    group.append(el("span", "", message));
                    const dot = el("span", "noticecraft-dot", "✦");
                    dot.setAttribute("aria-hidden", "true");
                    group.append(dot);
                });
                track.append(group);
                viewport.append(track);
                if (messages.length) prepareTicker(n, viewport, track, group, o.speed);

            }
            inner.append(viewport);
        }
        else
            inner.append(el("span", "noticecraft-message", messages[0] || ""));
        if (o.show_button && o.button) {
            const a = el("a", "noticecraft-button", o.button);
            a.href = o.url || "#";
            if (preview)
                a.addEventListener("click", e => e.preventDefault());
            else if (!o.url)
                a.addEventListener("click", e => e.preventDefault());
            inner.append(a);
        }
        if (o.dismissible) {
            const b = el("button", "noticecraft-close", "\u00D7");
            b.type = "button";
            b.setAttribute("aria-label", "Dismiss notice");
            b.addEventListener("click", () => {
                n.remove();
                if (!preview) {
                    try {
                        const seconds = Number(o.dismiss_duration);
                        if (seconds > 0) localStorage.setItem("noticecraft-dismiss-" + item.id, String(Date.now() + seconds * 1000));
                        else sessionStorage.setItem("noticecraft-dismiss-" + item.id, "1");
                    }
                    catch (e) {
                    }
                }
            });
            n.append(b);
        }
        return n;
    }
    function loadStyle(url) {
        if (document.getElementById("noticecraft-runtime-css"))
            return;
        const l = document.createElement("link");
        l.id = "noticecraft-runtime-css";
        l.rel = "stylesheet";
        l.href = url;
        document.head.append(l);
    }
    function mount(items) {
        document.querySelectorAll(".noticecraft-notice[data-noticecraft-runtime=\"1\"]").forEach(n => n.remove());
        // A single sticky stack per edge keeps notices in priority order without overlap.
        document.querySelectorAll('.noticecraft-sticky-stack[data-noticecraft-runtime="1"]').forEach(stack => stack.remove());
        const stacks = {};
        items.forEach(item => {
            try {
                if (item.options.dismissible && (Number(localStorage.getItem("noticecraft-dismiss-" + item.id)) > Date.now() || sessionStorage.getItem("noticecraft-dismiss-" + item.id) || sessionStorage.getItem("nc-dismiss-" + item.id)))
                    return;
            }
            catch (e) {
            }
            const slots = Array.from(document.querySelectorAll(".noticecraft-shortcode")).filter(slot => Number(slot.dataset.noticecraftId) === item.id);
            if (slots.length) {
                slots.forEach(slot => { const inline = createNotice(item); inline.classList.remove("noticecraft-sticky"); inline.style.position = "relative"; inline.style.inset = "auto"; inline.dataset.noticecraftRuntime = "1"; slot.append(inline); });
                return;
            }
            if (item.options.target === "shortcode") return;
            const notice = createNotice(item);
            notice.dataset.noticecraftRuntime = "1";
            if (notice.classList.contains("noticecraft-sticky")) {
                const edge = item.options.position === "bottom" ? "bottom" : "top";
                if (!stacks[edge]) {
                    const stack = el("div", "noticecraft-sticky-stack noticecraft-stack-" + edge);
                    stack.dataset.noticecraftRuntime = "1";
                    stacks[edge] = stack;
                    if (edge === "top") document.body.prepend(stack);
                    else document.body.append(stack);
                }
                stacks[edge].append(notice);
                return;
            }
            if (item.type === "floating" || (item.options.position || "top") === "bottom")
                document.body.append(notice);
            else
                {
                const previous = document.querySelectorAll('body > .noticecraft-notice[data-noticecraft-runtime="1"].noticecraft-pos-top');
                if (previous.length) previous[previous.length-1].after(notice);
                else if (stacks.top) stacks.top.after(notice);
                else document.body.insertBefore(notice, document.body.firstChild);
            }
        });
        // Keep the sticky stacks at the outer edges of the document.
        if (stacks.top) document.body.prepend(stacks.top);
        if (stacks.bottom) document.body.append(stacks.bottom);
    }
    async function boot() {
        const config = window.NOTICECRAFT_PUBLIC_CONFIG;
        if (!config || !config.endpoint)
            return;
        try {
            const url = new URL(config.endpoint);
            url.searchParams.set("page_id", String(config.page_id || 0));
            url.searchParams.set("home", config.home ? "1" : "0");
            url.searchParams.set("_noticecraft_t", String(Date.now()));
            const res = await fetch(url.toString(), { cache: "no-store", credentials: "same-origin", headers: { "Cache-Control": "no-cache" } });
            if (!res.ok)
                return;
            const items = await res.json();
            if (!Array.isArray(items))
                return;
            if (items.length)
                loadStyle(config.css);
            mount(items);
        }
        catch (e) {
        }
    }
    if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", boot);
    else
        boot();
    window.NOTICECRAFT_RENDER = createNotice;
})();
