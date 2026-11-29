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
    // Fixed, locally authored SVG paths. No user input is interpreted as SVG markup.
    const iconPaths = {"megaphone": "M3 9h5l12-5v16L8 15H3z M8 15l2 6h3l-2-5 M23 9v6", "bell": "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4 M2 7l2-4 M22 7l-2-4", "gift": "M3 9h18v4H3z M5 13v8h14v-8 M12 9v12 M12 9C2 9 4 1 9 4l3 5 M12 9c10 0 8-8 3-5z", "discount": "M12 2l3 3 4 0 0 4 3 3-3 3v4h-4l-3 3-3-3H5v-4l-3-3 3-3V5h4z M8 16l8-8 M8 8h.1 M16 16h.1", "shopping": "M4 7h16l1 14H3z M8 9V6a4 4 0 0 1 8 0v3", "star": "M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z", "flame": "M12 2c2 5 7 7 7 13a7 7 0 0 1-14 0c0-3 2-5 3-7 0 3 2 4 3 3 2-3 1-6 1-9z M12 14c-3 3-3 6 0 7 3-1 3-4 0-7z", "rocket": "M9 15l-4 1 1-4 4-4c4-4 8-5 12-6-1 4-2 8-6 12l-4 4-4 1 1-4z M15 9a2 2 0 1 0 4 0 2 2 0 1 0-4 0 M7 18l-4 3 1-4", "info": "M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20 M12 11v6 M12 7h.01", "truck": "M2 5h13v12H2z M15 9h4l3 4v4h-7 M7 17a2 2 0 1 0 0 4 2 2 0 1 0 0-4 M18 17a2 2 0 1 0 0 4 2 2 0 1 0 0-4", "bolt": "M13 2L4 14h7l-1 8 10-12h-8z", "check": "M4 12l5 5L20 6", "heart": "M12 21 3 12C-2 5 7 0 12 7c5-7 14-2 9 5z"};
    const separatorPaths = {"dot": "M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6", "diamond": "M12 4l8 8-8 8-8-8z", "ring": "M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16", "star": "M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z", "sparkle": "M12 2l3 7 7 3-7 3-3 7-3-7-7-3 7-3z", "line": "M12 3v18", "double-line": "M9 3v18 M15 3v18", "chevron": "M5 6l6 6-6 6 M12 6l6 6-6 6", "arrow": "M3 12h17 M14 6l6 6-6 6", "wave": "M2 12c4-9 6 9 10 0s6-9 10 0", "dash": "M4 12h16"};
    function symbol(kind, key) {
        const paths = kind === "separator" ? separatorPaths : iconPaths;
        if (!Object.prototype.hasOwnProperty.call(paths, key)) return null;
        const ns = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(ns, "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("width", "1em");
        svg.setAttribute("height", "1em");
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("focusable", "false");
        const path = document.createElementNS(ns, "path");
        const filled = kind === "separator" && ["dot", "diamond", "star", "sparkle"].includes(key);
        path.setAttribute("d", paths[key]);
        path.setAttribute("fill", filled ? "currentColor" : "none");
        path.setAttribute("stroke", "currentColor");
        path.setAttribute("stroke-width", "1.8");
        path.setAttribute("stroke-linecap", "round");
        path.setAttribute("stroke-linejoin", "round");
        svg.append(path);
        return svg;
    }
    window.NOTICECRAFT_SYMBOL = symbol;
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
                clone.querySelectorAll("a").forEach(a=>a.tabIndex=-1);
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
        if (type === "ticker" && Number(o.pause_hover)) n.classList.add("noticecraft-pause-hover");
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
        const respectMotion = o.noticecraft_respect_motion !== false;
        if (respectMotion) n.classList.add("noticecraft-respect-motion");
        const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
        const inner = el("div", "noticecraft-inner");
        n.append(inner);
        if (["400","500","600","700"].includes(String(o.font_weight))) n.style.setProperty("--noticecraft-message-weight",o.font_weight);
        if (["0","4","12","99"].includes(String(o.button_radius))) n.style.setProperty("--noticecraft-button-radius",o.button_radius+"px");
        const builtInIcon = symbol("icon", o.icon);
        if (builtInIcon) {
            const icon = el("span", "noticecraft-built-in-icon");
            icon.setAttribute("aria-hidden", "true");
            icon.append(builtInIcon);
            inner.append(icon);
        }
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
            let entries=messages.map(text=>({text,url:""}));
            try { const saved=JSON.parse(o.ticker_items||"null"); if(Array.isArray(saved)) entries=saved.filter(item=>item && typeof item.text==="string" && item.text.trim()); } catch(e) {}
            function messageNode(item) {
                const url=String(item?.url||"");
                const link=/^https?:\/\//i.test(url);
                const node=el(link?"a":"span","noticecraft-ticker-message",item?.text||"");
                if(link){node.href=url;if(preview)node.addEventListener("click",e=>e.preventDefault());}
                return node;
            }
            const viewport = el("div", "noticecraft-viewport");
            if (o.animation === "fade") {
                const fade = el("span", "noticecraft-fader");
                fade.append(messageNode(entries[0]));
                fade.style.textAlign = ["left", "center", "right"].includes(o.message_align) ? o.message_align : "center";
                viewport.append(fade);
                if (respectMotion) {
                    const staticMessages = el("div", "noticecraft-static-messages");
                    entries.forEach(entry => staticMessages.append(messageNode(entry)));
                    viewport.append(staticMessages);
                }
                if (entries.length > 1 && (!preview || o.noticecraft_live_preview)) {
                    let i = 0;
                    const timer = setInterval(() => {
                        if (!n.isConnected) {
                            clearInterval(timer);
                            return;
                        }
                        if ((respectMotion && motionPreference.matches) || fade.contains(document.activeElement)) return;
                        fade.replaceChildren(messageNode(entries[++i % entries.length]));
                        fade.style.animation = "none";
                        void fade.offsetWidth;
                        fade.style.animation = "noticecraft-fade .6s ease";
                    }, Math.max(2, Number(o.speed) || 5) * 1000 / Math.max(entries.length, 1));
                }
            }
            else {
                // Repeat whole message groups, including their trailing spacing.
                const track = el("div", "noticecraft-track");
                const group = el("div", "noticecraft-ticker-group");
                entries.forEach(message => {
                    group.append(messageNode(message));
                    if (o.separator !== "none") {
                        const dot = el("span", "noticecraft-dot");
                        dot.setAttribute("aria-hidden", "true");
                        dot.append(symbol("separator", o.separator) || symbol("separator", "star"));
                        group.append(dot);
                    }
                });
                track.append(group);
                viewport.append(track);
                if (entries.length) prepareTicker(n, viewport, track, group, o.speed);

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
        if (document.getElementById("noticecraft-runtime-css") || document.getElementById("noticecraft-front-css"))
            return;
        const l = document.createElement("link");
        l.id = "noticecraft-runtime-css";
        l.rel = "stylesheet";
        l.href = url;
        document.head.append(l);
    }
    // Elementor may insert or replace widgets after the initial page load.
    let publicItems = [];
    const renderedSlots = new WeakMap();
    function dismissed(item) {
        try { return item.options.dismissible && (Number(localStorage.getItem("noticecraft-dismiss-" + item.id)) > Date.now() || sessionStorage.getItem("noticecraft-dismiss-" + item.id) || sessionStorage.getItem("nc-dismiss-" + item.id)); }
        catch (e) { return false; }
    }
    function renderInline(slot, item, preview = false) {
        const signature = preview ? slot.dataset.noticecraftPreview : String(item.id);
        if (renderedSlots.get(slot) === signature) return;
        renderedSlots.set(slot, signature);
        if (preview) slot.replaceChildren();
        const options = {...item.options, noticecraft_live_preview: preview};
        if (preview) options.devices = "all";
        const notice = createNotice({...item, options}, preview);
        notice.classList.remove("noticecraft-sticky");
        notice.classList.add("noticecraft-inline");
        notice.dataset.noticecraftRuntime = preview ? "preview" : "1";
        notice.dataset.noticecraftItem = String(item.id);
        slot.append(notice);
    }
    function refreshSlots() {
        document.querySelectorAll(".noticecraft-elementor-preview[data-noticecraft-preview]").forEach(slot => {
            try { renderInline(slot, JSON.parse(slot.dataset.noticecraftPreview), true); } catch (e) {}
        });
        if (window.NOTICECRAFT_PUBLIC_CONFIG?.editor) return;
        document.querySelectorAll(".noticecraft-shortcode[data-noticecraft-id]").forEach(slot => {
            const item = publicItems.find(entry => entry.id === Number(slot.dataset.noticecraftId));
            if (!item || dismissed(item)) return;
            document.querySelectorAll('.noticecraft-notice[data-noticecraft-runtime="1"][data-noticecraft-item="'+item.id+'"]').forEach(notice => {
                if (!notice.closest(".noticecraft-shortcode")) notice.remove();
            });
            renderInline(slot, item);
        });
        document.querySelectorAll('.noticecraft-sticky-stack:empty').forEach(stack => stack.remove());
    }
    let slotFrame = 0;
    const slotObserver = new MutationObserver(records => {
        if (records.some(record => Array.from(record.addedNodes).some(node => node.nodeType === 1 && (node.matches(".noticecraft-shortcode") || node.querySelector(".noticecraft-shortcode"))))) {
            if (!slotFrame) slotFrame = requestAnimationFrame(() => { slotFrame = 0; refreshSlots(); });
        }
    });
    slotObserver.observe(document.documentElement, {childList:true, subtree:true});
    function mount(items) {
        document.querySelectorAll(".noticecraft-notice[data-noticecraft-runtime=\"1\"]").forEach(n => n.remove());
        // A single sticky stack per edge keeps notices in priority order without overlap.
        document.querySelectorAll('.noticecraft-sticky-stack[data-noticecraft-runtime="1"]').forEach(stack => stack.remove());
        publicItems = items;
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
                slots.forEach(slot => renderInline(slot, item));
                return;
            }
            if (item.options.target === "shortcode") return;
            const notice = createNotice(item);
            notice.dataset.noticecraftRuntime = "1";
            notice.dataset.noticecraftItem = String(item.id);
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
        refreshSlots();
        const config = window.NOTICECRAFT_PUBLIC_CONFIG;
        if (config?.editor) return;
        if (!config || !config.endpoint)
            return;
        try {
            const url = new URL(config.endpoint);
            url.searchParams.set("page_id", String(config.page_id || 0));
            url.searchParams.set("home", config.home ? "1" : "0");
            ["admin_viewer", "not_found", "search"].forEach(key => url.searchParams.set(key, config[key] ? "1" : "0"));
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
            refreshSlots();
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
