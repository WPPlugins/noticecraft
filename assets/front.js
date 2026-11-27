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
                viewport.append(fade);
                if (!preview && messages.length > 1) {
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
                const track = el("div", "noticecraft-track");
                const sequence = messages.length ? messages : [""];
                for (let j = 0; j < 2; j++)
                    sequence.forEach(m => {
                        track.append(el("span", "", m));
                        track.append(el("span", "noticecraft-dot", "\u2726"));
                    });
                viewport.append(track);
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
                        sessionStorage.setItem("noticecraft-dismiss-" + item.id, "1");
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
        items.forEach(item => {
            try {
                if ((sessionStorage.getItem("noticecraft-dismiss-" + item.id) || sessionStorage.getItem("nc-dismiss-" + item.id)))
                    return;
            }
            catch (e) {
            }
            const notice = createNotice(item);
            notice.dataset.noticecraftRuntime = "1";
            if (item.type === "floating" || (item.options.position || "top") === "bottom")
                document.body.append(notice);
            else
                document.body.insertBefore(notice, document.body.firstChild);
        });
    }
    async function boot() {
        const config = window.NOTICECRAFT_PUBLIC_CONFIG;
        if (!config || !config.endpoint)
            return;
        try {
            const url = new URL(config.endpoint);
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
