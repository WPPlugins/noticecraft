/* NoticeCraft editable source. No build step required. */
(() => {
    "use strict";
    const form = document.getElementById("noticecraft-editor");
    if (!form)
        return;
    const $ = id => document.getElementById(id);
    const templates = NOTICECRAFT_DATA.templates;
    const defaults = NOTICECRAFT_DATA.defaults;
    let type = $("noticecraft-type").value, chosen = $("noticecraft-template").value;
    let activePanel = "content";
    function options() {
        const o = {};
        form.querySelectorAll("[name^=\"noticecraft_options[\"]").forEach(e => {
            const k = e.name.slice("noticecraft_options[".length, -1);
            o[k] = e.type === "checkbox" ? (e.checked ? 1 : 0) : e.value;
        });
        return o;
    }
    function setValues(data) {
        form.querySelectorAll("[name^=\"noticecraft_options[\"]").forEach(e => {
            const k = e.name.slice("noticecraft_options[".length, -1);
            if (Object.prototype.hasOwnProperty.call(data, k)) {
                if (e.type === "checkbox")
                    e.checked = !!Number(data[k]);
                else
                    e.value = data[k];
            }
        });
    }
    function template() {
        return (templates[type] || []).find(t => t.id === chosen) || templates[type][0];
    }
    function renderPreview() {
        const target = $("noticecraft-live-preview");
        target.replaceChildren();
        $("noticecraft-preview-site").querySelectorAll(":scope > .noticecraft-notice").forEach(n => n.remove());
        const t = template();
        if (!t)
            return;
        const opts = options();
        const item = { type, template: t, options: opts };
        const notice = window.NOTICECRAFT_RENDER(item, true);
        if (type === "floating") {
            notice.style.position = "absolute";
            notice.style.width = "min(" + Math.max(220, Math.min(520, Number(opts.width) || 340)) + "px,90%)";
        }
        if (type !== "floating" && opts.position === "bottom") {
            const site = $("noticecraft-preview-site");
            site.append(notice);
        }
        else
            target.append(notice);
    }
    function gallery() {
        const grid = $("noticecraft-template-grid");
        grid.replaceChildren();
        const query = $("noticecraft-search").value.toLowerCase(), category = $("noticecraft-category").value;
        templates[type].filter(t => (category === "all" || t.category === category) && t.name.toLowerCase().includes(query)).forEach(t => {
            const card = document.createElement("button");
            card.type = "button";
            card.className = "noticecraft-template-card" + (t.id === chosen ? " active" : "");
            const preview = document.createElement("div");
            preview.className = "noticecraft-card-preview";
            const o = { ...defaults[type], message: type === "ticker" ? "New arrivals|Free shipping|Special offers" : type === "floating" ? "Your next favorite offer is here" : "Special offer \u2014 save today!", background: t.background, text: t.text, accent: t.accent };
            preview.append(window.NOTICECRAFT_RENDER({ type, template: t, options: o }, true));
            const meta = document.createElement("div");
            meta.className = "noticecraft-card-meta";
            const name = document.createElement("strong");
            name.textContent = t.name;
            const cat = document.createElement("small");
            cat.textContent = t.category;
            meta.append(name, cat);
            card.append(preview, meta);
            card.addEventListener("click", () => {
                chosen = t.id;
                $("noticecraft-template").value = chosen;
                ["background", "text", "accent"].forEach(k => {
                    const e = $("noticecraft-" + k);
                    if (e)
                        e.value = t[k];
                });
                gallery();
                renderPreview();
            });
            grid.append(card);
        });
    }
    function selectType(next) {
        if (next === type)
            return;
        type = next;
        $("noticecraft-type").value = type;
        chosen = templates[type][0].id;
        $("noticecraft-template").value = chosen;
        setValues({ ...defaults[type], background: templates[type][0].background, text: templates[type][0].text, accent: templates[type][0].accent });
        form.querySelectorAll(".noticecraft-type-tab").forEach(b => b.classList.toggle("active", b.dataset.type === type));
        const pos = $("noticecraft-position");
        pos.replaceChildren();
        const choices = type === "floating" ? { "bottom-right": "Bottom right", "bottom-left": "Bottom left", "top-right": "Top right", "top-left": "Top left" } : { top: "Top", bottom: "Bottom" };
        Object.entries(choices).forEach(([v, label]) => {
            const option = document.createElement("option");
            option.value = v;
            option.textContent = label;
            pos.append(option);
        });
        pos.value = defaults[type].position;
        const speed = $("noticecraft-speed")?.closest(".noticecraft-field"), anim = $("noticecraft-animation")?.closest(".noticecraft-field"), width = $("noticecraft-width")?.closest(".noticecraft-field");
        if (speed)
            speed.hidden = type !== "ticker";
        if (anim)
            anim.hidden = type !== "ticker";
        if (width)
            width.hidden = type !== "floating";
        $("noticecraft-search").value = "";
        $("noticecraft-category").value = "all";
        gallery();
        renderPreview();
    }
    form.querySelectorAll(".noticecraft-type-tab").forEach(b => b.addEventListener("click", () => selectType(b.dataset.type)));
    form.querySelectorAll(".noticecraft-settings-nav button").forEach(b => b.addEventListener("click", () => {
        activePanel = b.dataset.panel;
        form.querySelectorAll(".noticecraft-settings-nav button").forEach(x => x.classList.toggle("active", x === b));
        form.querySelectorAll("[data-settings-panel]").forEach(x => x.hidden = x.dataset.settingsPanel !== activePanel);
    }));
    form.querySelectorAll("[data-preview-theme]").forEach(b => b.addEventListener("click", () => {
        form.querySelectorAll("[data-preview-theme]").forEach(x => x.classList.toggle("active", x === b));
        $("noticecraft-preview-browser").classList.toggle("noticecraft-dark", b.dataset.previewTheme === "dark");
    }));
    form.querySelectorAll(".noticecraft-device-controls button").forEach(b => b.addEventListener("click", () => {
        form.querySelectorAll(".noticecraft-device-controls button").forEach(x => x.classList.toggle("active", x === b));
        const dark = $("noticecraft-preview-browser").classList.contains("noticecraft-dark");
        $("noticecraft-preview-browser").className = "noticecraft-preview-browser" + (b.dataset.device === "desktop" ? "" : " noticecraft-" + b.dataset.device) + (dark ? " noticecraft-dark" : "");
    }));
    form.querySelectorAll("[name^=\"noticecraft_options[\"]").forEach(e => {
        e.addEventListener("input", renderPreview);
        e.addEventListener("change", renderPreview);
    });
    $("noticecraft-search").addEventListener("input", gallery);
    $("noticecraft-category").addEventListener("change", gallery);
    $("noticecraft-media-pick").addEventListener("click", () => {
        if (!window.wp?.media)
            return;
        const frame = wp.media({ title: "Choose logo or icon", button: { text: "Use this image" }, multiple: false });
        frame.on("select", () => {
            const selection = frame.state().get("selection").first().toJSON();
            $("noticecraft-logo").value = selection.url;
            renderPreview();
        });
        frame.open();
    });
    const original = template();
    if (original) {
        const opts = options();
        if (!$("noticecraft-background").value)
            $("noticecraft-background").value = original.background;
        if (!$("noticecraft-text").value)
            $("noticecraft-text").value = original.text;
        if (!$("noticecraft-accent").value)
            $("noticecraft-accent").value = original.accent;
    }
    {
        const speed = $("noticecraft-speed")?.closest(".noticecraft-field"), anim = $("noticecraft-animation")?.closest(".noticecraft-field"), width = $("noticecraft-width")?.closest(".noticecraft-field");
        if (speed)
            speed.hidden = type !== "ticker";
        if (anim)
            anim.hidden = type !== "ticker";
        if (width)
            width.hidden = type !== "floating";
        gallery();
        renderPreview();
    }
})();
(function () {
    function sync() {
        var t = document.getElementById("noticecraft-type");
        if (!t)
            return;
        document.querySelectorAll("[data-noticecraft-only]").forEach(function (el) {
            el.hidden = el.getAttribute("data-noticecraft-only") !== t.value;
        });
    }
    document.addEventListener("click", function (e) {
        if (e.target.closest(".noticecraft-type-tab"))
            window.requestAnimationFrame(sync);
    });
    document.addEventListener("DOMContentLoaded", sync);
})();
