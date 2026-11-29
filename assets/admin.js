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
            const k = e.name.slice("noticecraft_options[".length).split("]")[0];
            if (e.name.endsWith("[]")) {
                if (!(k in o)) o[k] = "";
                if (e.checked) o[k] += (o[k] ? "," : "") + e.value;
                return;
            }
            o[k] = e.multiple ? Array.from(e.selectedOptions).map(x=>x.value).join(",") : e.type === "checkbox" ? (e.checked ? 1 : 0) : e.value;
        });
        return o;
    }
    // Keep the native WordPress picker and its swatch synchronized with template changes.
    let colorPickersReady = false;
    let syncingColors = false;
    function setColor(input, value) {
        input.value = value;
        if (colorPickersReady) {
            syncingColors = true;
            try { window.jQuery(input).wpColorPicker('color', value); }
            finally { syncingColors = false; }
        }
    }
    function setValues(data) {
        form.querySelectorAll("[name^=\"noticecraft_options[\"]").forEach(e => {
            const k = e.name.slice("noticecraft_options[".length).split("]")[0];
            if (Object.prototype.hasOwnProperty.call(data, k)) {
                if (e.name.endsWith("[]")) e.checked = String(data[k]).split(",").includes(e.value);
                else if (e.multiple) Array.from(e.options).forEach(x=>x.selected=String(data[k]).split(",").includes(x.value));
                else if (e.type === "checkbox")
                    e.checked = !!Number(data[k]);
                else if (e.classList.contains("noticecraft-color-picker"))
                    setColor(e, data[k]);
                else
                    e.value = data[k];
            }
        });
    }
    // The structured editor imports old newline/pipe messages without losing them.
    const itemField = $("noticecraft-ticker_items");
    const itemList = $("noticecraft-item-list");
    let rows = [], dragged = -1;
    function readItems() {
        try { rows = JSON.parse(itemField.value || "null"); } catch (e) { rows = null; }
        if (!Array.isArray(rows)) rows = $("noticecraft-message").value.split(/\n|\|/).map(text => ({text:text.trim(),url:""})).filter(item=>item.text);
        itemField.value = JSON.stringify(rows);
        drawItems();
    }
    function syncItems() {
        itemField.value = JSON.stringify(rows);
        $("noticecraft-message").value = rows.map(item=>item.text).join("\n");
        renderPreview();
    }
    function moveItem(from,to) {
        if(from<0 || to<0 || from>=rows.length || to>=rows.length || from===to) return;
        rows.splice(to,0,rows.splice(from,1)[0]); drawItems(); syncItems();
    }
    function drawItems() {
        itemList.replaceChildren();
        rows.forEach((item,index)=>{
            const row=document.createElement("div"); row.className="noticecraft-item-row"; row.draggable=true;
            for(const key of ["text","url"]) {
                const input=document.createElement("input"); input.type=key==="url"?"url":"text"; input.value=item[key]||"";
                input.placeholder=key==="url"?"Optional link (https://...)":"Message"; input.setAttribute("aria-label",input.placeholder+" "+(index+1));
                input.addEventListener("input",()=>{item[key]=input.value;syncItems();}); row.append(input);
            }
            for(const [label,action] of [["↑",()=>moveItem(index,index-1)],["↓",()=>moveItem(index,index+1)],["Remove",()=>{rows.splice(index,1);drawItems();syncItems();}]]) {
                const button=document.createElement("button");button.type="button";button.className="button";button.textContent=label;button.setAttribute("aria-label",label==="↑"?"Move message up":label==="↓"?"Move message down":"Remove message");button.addEventListener("click",action);row.append(button);
            }
            row.addEventListener("dragstart",e=>{dragged=index;e.dataTransfer.setData("text/plain",String(index));});
            row.addEventListener("dragover",e=>e.preventDefault());row.addEventListener("drop",e=>{e.preventDefault();moveItem(dragged,index);dragged=-1;});
            itemList.append(row);
        });
    }
    $("noticecraft-add-item").addEventListener("click",()=>{if(rows.length>=100)return;rows.push({text:"",url:""});drawItems();syncItems();});
    readItems();
    function template() {
        return (templates[type] || []).find(t => t.id === chosen) || templates[type][0];
    }
    function syncConditionalFields() {
        $("noticecraft-message").closest(".noticecraft-field").hidden = type === "ticker";
        form.querySelectorAll("[data-noticecraft-only]").forEach(e => {
            e.hidden = !e.dataset.noticecraftOnly.split(",").includes(type);
        });
        $("noticecraft-pause_hover").closest(".noticecraft-field").hidden = type !== "ticker" || $("noticecraft-animation").value === "fade";
        $("noticecraft-separator").closest(".noticecraft-field").hidden = type !== "ticker" || $("noticecraft-animation").value === "fade";
        $("noticecraft-message_align").closest(".noticecraft-field").hidden = type !== "ticker" || $("noticecraft-animation").value !== "fade";
        $("noticecraft-include_ids").closest(".noticecraft-field").hidden = $("noticecraft-target").value !== "selected";
        $("noticecraft-manual-help").hidden = $("noticecraft-target").value !== "shortcode";
        $("noticecraft-dismiss_duration").closest(".noticecraft-field").hidden = !$("noticecraft-dismissible").checked;
        if (type !== "ticker" && activePanel === "animation") form.querySelector('[data-panel="behavior"]').click();
        form.querySelectorAll(".noticecraft-post-picker").forEach(picker => {
            picker.querySelector(".noticecraft-picker-count").textContent = picker.querySelectorAll('input[type="checkbox"]:checked').length + " selected";
        });
    }
    // Enhance the existing selects without changing their saved field names.
    const symbolPickers = [];
    function setupSymbolPicker(kind, legacy) {
        const select = $("noticecraft-" + kind);
        if (!select || typeof window.NOTICECRAFT_SYMBOL !== "function") return;
        const grid = document.createElement("div");
        grid.className = "noticecraft-symbol-picker";
        grid.setAttribute("role", "group");
        grid.setAttribute("aria-label", kind === "icon" ? "Built-in icon" : "Ticker separator");
        select.after(grid);
        const buttons = Array.from(select.options).map(option => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "noticecraft-symbol-choice";
            const picture = window.NOTICECRAFT_SYMBOL(kind, option.value);
            if (picture) button.append(picture);
            else {
                const empty = document.createElement("span");
                empty.className = "noticecraft-symbol-none";
                empty.textContent = "–";
                button.append(empty);
            }
            const label = document.createElement("span");
            label.textContent = option.textContent;
            button.append(label);
            button.addEventListener("click", () => {
                select.value = option.value;
                select.dispatchEvent(new Event("change", {bubbles:true}));
            });
            grid.append(button);
            return {button, value:option.value};
        });
        select.hidden = true;
        select.classList.add("noticecraft-symbol-native");
        symbolPickers.push(() => buttons.forEach(({button,value}) => {
            const selected = select.value === value;
            button.hidden = legacy.includes(value) && !selected;
            button.setAttribute("aria-pressed", String(selected));
        }));
    }
    setupSymbolPicker("icon", ["bolt", "check", "heart"]);
    setupSymbolPicker("separator", ["dash"]);
    function renderPreview() {
        symbolPickers.forEach(sync => sync());
        syncConditionalFields();
        const target = $("noticecraft-live-preview");
        target.replaceChildren();
        target.classList.remove("noticecraft-preview-sticky-top");
        $("noticecraft-preview-site").querySelectorAll(":scope > .noticecraft-notice").forEach(n => n.remove());
        const t = template();
        if (!t)
            return;
        const opts = options();
        opts.noticecraft_live_preview = true;
        opts.noticecraft_respect_motion = NOTICECRAFT_DATA.respect_motion;
        const item = { type, template: t, options: opts };
        const notice = window.NOTICECRAFT_RENDER(item, true);
        if (type === "floating") {
            notice.style.position = "absolute";
            notice.style.removeProperty("top"); notice.style.removeProperty("bottom"); notice.style.removeProperty("left"); notice.style.removeProperty("right");
            notice.style.setProperty("--noticecraft-width", Math.max(220, Math.min(520, Number(opts.width) || 340)) + "px");
            notice.style.width = "min(" + Math.max(220, Math.min(520, Number(opts.width) || 340)) + "px,90%)";
        }
        if (type === "floating") { $("noticecraft-preview-site").append(notice); }
        else if (type !== "floating" && opts.position === "bottom") {
            const site = $("noticecraft-preview-site");
            if (Number(opts.sticky)) notice.classList.add("noticecraft-preview-sticky-bottom");
            site.append(notice);
        }
        else {
            if (Number(opts.sticky)) target.classList.add("noticecraft-preview-sticky-top");
            target.append(notice);
        }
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
                        setColor(e, t[k]);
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
        readItems();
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
    // Search and bulk selection do not discard hidden or previously selected entries.
    form.querySelectorAll(".noticecraft-post-picker").forEach(picker => {
        const search = picker.querySelector(".noticecraft-post-search");
        const filter = picker.querySelector(".noticecraft-post-filter");
        const rows = Array.from(picker.querySelectorAll(".noticecraft-post-row"));
        function filterRows() {
            rows.forEach(row => row.hidden = !row.textContent.toLowerCase().includes(search.value.toLowerCase()) || (filter.value !== "all" && row.dataset.postType !== filter.value));
        }
        search.addEventListener("input", filterRows);
        filter.addEventListener("change", filterRows);
        picker.querySelector(".noticecraft-select-all").addEventListener("click", () => {
            rows.filter(row => !row.hidden).forEach(row => row.querySelector("input").checked = true);
            syncConditionalFields();
        });
        picker.querySelector(".noticecraft-clear-all").addEventListener("click", () => {
            rows.forEach(row => row.querySelector("input").checked = false);
            syncConditionalFields();
        });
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
    // Iris may fire its change callback before updating the input value.
    if (window.jQuery && window.jQuery.fn.wpColorPicker) {
        form.querySelectorAll('.noticecraft-color-picker').forEach(input => window.jQuery(input).wpColorPicker({
            change: function(event, ui) {
                if (syncingColors) return;
                input.value = ui.color.toString();
                renderPreview();
            },
            clear: function() {
                if (syncingColors) return;
                const key = input.id.replace('noticecraft-', '');
                setColor(input, template()[key]);
                renderPreview();
            }
        }));
        colorPickersReady = true;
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
// Filter the existing dashboard rows without changing saved data.
(function(){
    const search=document.getElementById('noticecraft-list-search');
    if(!search)return;
    const type=document.getElementById('noticecraft-list-type'), status=document.getElementById('noticecraft-list-status');
    function filter(){document.querySelectorAll('.noticecraft-table-wrap tbody tr').forEach(row=>{const c=row.cells;if(c.length!==6)return;row.hidden=!c[0].textContent.toLowerCase().includes(search.value.toLowerCase())||(type.value!==''&&c[1].textContent.trim()!==type.value)||(status.value!==''&&c[2].textContent.trim()!==status.value);});}
    search.addEventListener('input',filter);type.addEventListener('change',filter);status.addEventListener('change',filter);
})();

// Advance from the server-provided instant using elapsed time, not the PC clock.
(() => {
    const box = document.querySelector('.noticecraft-schedule-clock');
    if (!box) return;
    const clock = document.getElementById('noticecraft-site-clock');
    const start = document.getElementById('noticecraft-start');
    const end = document.getElementById('noticecraft-end');
    const initial = Number(box.dataset.siteTime) * 1000;
    const elapsedStart = performance.now();
    let formatter;
    try { formatter = new Intl.DateTimeFormat('en-GB', { timeZone: box.dataset.siteZone, dateStyle: 'medium', timeStyle: 'medium' }); } catch (error) { /* Fixed UTC offsets use the fallback. */ }
    function tick() {
        const now = initial + performance.now() - elapsedStart;
        clock.textContent = formatter ? formatter.format(new Date(now)) : new Date(now + Number(box.dataset.siteOffset) * 1000).toISOString().slice(0, 19).replace('T', ' ');
    }
    function validate() {
        end.setCustomValidity(start.value && end.value && end.value < start.value ? 'End date must not be earlier than start date.' : '');
    }
    start.addEventListener('input', validate);
    end.addEventListener('input', validate);
    const form = document.getElementById('noticecraft-editor');
    form.addEventListener('submit', event => {
        validate();
        if (!end.validity.valid) {
            event.preventDefault();
            const tab = form.querySelector('[data-settings-tab="schedule"]');
            if (tab) tab.click();
            alert(end.validationMessage);
        }
    });
    tick();
    setInterval(tick, 1000);
})();

// Copy buttons work on the dashboard and the integration guide.
(() => {
    document.querySelectorAll('.noticecraft-copy-shortcode').forEach(button => {
        button.addEventListener('click', async () => {
            const status = button.parentElement.querySelector('.noticecraft-copy-status');
            try {
                if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error('Clipboard unavailable');
                await navigator.clipboard.writeText(button.dataset.shortcode);
                button.textContent = 'Copied!';
                status.textContent = 'Shortcode copied.';
                setTimeout(() => { button.textContent = 'Copy'; }, 1800);
            } catch (error) {
                const range = document.createRange();
                range.selectNodeContents(button.parentElement.querySelector('code'));
                const selection = window.getSelection();
                selection.removeAllRanges();
                selection.addRange(range);
                status.textContent = 'Shortcode selected. Copy it using your keyboard.';
                button.textContent = 'Selected';
                setTimeout(() => { button.textContent = 'Copy'; }, 2500);
            }
        });
    });
})();

// General settings: descriptive cleanup warning and local diagnostic tools.
(() => {
    const cleanup = document.getElementById('noticecraft_remove_on_uninstall');
    const warning = document.getElementById('noticecraft-cleanup-message');
    if (cleanup && warning) {
        const update = () => {
            warning.classList.toggle('noticecraft-global-warning', cleanup.checked);
            warning.textContent = cleanup.checked ? 'Warning: Deleting the plugin will permanently remove NoticeCraft notices and settings. Deactivation still preserves data. WordPress pages and media are not deleted.' : 'Deactivation always preserves saved notices and settings. WordPress pages, posts and media are not deleted.';
        };
        cleanup.addEventListener('change', update); update();
    }
    const status = document.getElementById('noticecraft-rest-status');
    if (status) fetch(status.dataset.endpoint, {cache:'no-store', credentials:'same-origin'}).then(response => {
        if (!response.ok) throw new Error('REST request failed');
        return response.json();
    }).then(data => { status.textContent = Array.isArray(data) ? 'NoticeCraft endpoint reachable' : 'Unexpected REST response'; }).catch(() => { status.textContent = 'NoticeCraft endpoint could not be verified'; });
    const copy = document.getElementById('noticecraft-copy-system');
    if (copy) copy.addEventListener('click', async () => {
        const details = document.getElementById('noticecraft-system-details');
        const message = document.getElementById('noticecraft-system-copy-status');
        const text = Array.from(details.querySelectorAll('div')).map(row => row.querySelector('dt').textContent + ': ' + row.querySelector('dd').textContent).join('\n');
        try { await navigator.clipboard.writeText(text); message.textContent = 'Copied!'; }
        catch (error) { const range = document.createRange(); range.selectNodeContents(details); const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range); message.textContent = 'Information selected. Copy using your keyboard.'; }
    });
})();
