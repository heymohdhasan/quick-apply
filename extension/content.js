(() => {
  if (window.__jobAutofillContentLoaded) return;
  window.__jobAutofillContentLoaded = true;

  const elementsById = new Map();

  function collectRoots(root, out) {
    out.push(root);
    root.querySelectorAll("*").forEach((el) => {
      if (el.shadowRoot) collectRoots(el.shadowRoot, out);
    });
  }

  function deepQueryAll(selector) {
    const roots = [];
    collectRoots(document, roots);
    const results = [];
    roots.forEach((r) => {
      r.querySelectorAll(selector).forEach((el) => results.push(el));
    });
    return results;
  }

  function rootOf(el) {
    return el.getRootNode();
  }

  function isVisible(el) {
    if (el.offsetParent === null && el.tagName !== "BODY") return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function isEligible(el) {
    if (el.disabled || el.readOnly) return false;
    if (el.tagName === "INPUT") {
      const type = (el.type || "text").toLowerCase();
      if (["hidden", "submit", "button", "reset", "image"].includes(type)) return false;
    }
    return isVisible(el);
  }

  function humanize(name) {
    if (!name) return "";
    return name
      .replace(/[_-]+/g, " ")
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }

  function textOf(el) {
    return (el.textContent || "").trim();
  }

  function resolveLabel(el) {
    const root = rootOf(el);

    if (el.id) {
      const forLabel = root.querySelector(`label[for="${cssEscape(el.id)}"]`);
      if (forLabel && textOf(forLabel)) return textOf(forLabel);
    }

    const wrappingLabel = el.closest("label");
    if (wrappingLabel) {
      const clone = wrappingLabel.cloneNode(true);
      clone.querySelectorAll("input, select, textarea").forEach((n) => n.remove());
      const text = textOf(clone);
      if (text) return text;
    }

    const ariaLabel = el.getAttribute("aria-label");
    if (ariaLabel && ariaLabel.trim()) return ariaLabel.trim();

    const ariaLabelledBy = el.getAttribute("aria-labelledby");
    if (ariaLabelledBy) {
      const ref = root.getElementById
        ? root.getElementById(ariaLabelledBy)
        : root.querySelector(`#${cssEscape(ariaLabelledBy)}`);
      if (ref && textOf(ref)) return textOf(ref);
    }

    if (el.placeholder && el.placeholder.trim()) return el.placeholder.trim();

    let ancestor = el.parentElement;
    for (let depth = 0; ancestor && depth < 3; depth++, ancestor = ancestor.parentElement) {
      for (const child of ancestor.childNodes) {
        if (child === el || child.contains?.(el)) break;
        if (child.nodeType === Node.TEXT_NODE && child.textContent.trim()) {
          return child.textContent.trim();
        }
        if (child.nodeType === Node.ELEMENT_NODE && textOf(child)) {
          return textOf(child);
        }
      }
    }

    return humanize(el.name) || humanize(el.id) || "";
  }

  function cssEscape(str) {
    return window.CSS && CSS.escape ? CSS.escape(str) : str.replace(/([^\w-])/g, "\\$1");
  }

  function fieldType(el) {
    if (el.isContentEditable) return "contenteditable";
    if (el.tagName === "TEXTAREA") return "textarea";
    if (el.tagName === "SELECT") return "select";
    if (el.tagName === "INPUT") {
      const type = (el.type || "text").toLowerCase();
      if (["checkbox", "radio", "email", "tel", "number", "date", "file"].includes(type)) return type;
      return "text";
    }
    return "text";
  }

  function optionsFor(el) {
    if (el.tagName === "SELECT") {
      return Array.from(el.options).map((o) => ({ value: o.value, label: textOf(o) || o.value }));
    }
    return [];
  }

  function scanForm() {
    elementsById.clear();
    const fields = [];
    const seenRadioGroups = new Set();

    const candidates = deepQueryAll('input, select, textarea, [contenteditable="true"]');

    candidates.forEach((el, index) => {
      if (!isEligible(el)) return;

      const type = fieldType(el);

      if (type === "radio") {
        const groupName = el.name || `radio-${index}`;
        if (seenRadioGroups.has(groupName)) return;
        seenRadioGroups.add(groupName);

        const radios = Array.from(
          rootOf(el).querySelectorAll(`input[type="radio"][name="${cssEscape(groupName)}"]`)
        ).filter(isEligible);
        if (!radios.length) return;

        const id = `field-${index}`;
        elementsById.set(id, radios);
        fields.push({
          id,
          label: resolveLabel(radios[0]) || humanize(groupName),
          type: "radio",
          options: radios.map((r) => ({ value: r.value, label: resolveLabel(r) || r.value })),
          current_value: radios.find((r) => r.checked)?.value || null,
          required: radios.some((r) => r.required),
          name: groupName,
        });
        return;
      }

      const id = `field-${index}`;
      elementsById.set(id, el);
      fields.push({
        id,
        label: resolveLabel(el),
        type,
        options: optionsFor(el),
        current_value: type === "checkbox" ? String(el.checked) : el.value || textOf(el) || null,
        required: !!el.required,
        name: el.name || null,
        placeholder: el.placeholder || null,
      });
    });

    return fields;
  }

  function normalize(str) {
    return String(str || "")
      .toLowerCase()
      .trim()
      .replace(/[^\w\s]/g, "");
  }

  function findBestOption(options, value) {
    if (!options.length) return null;
    const target = normalize(value);
    if (!target) return null;

    let match = options.find((o) => normalize(o.value) === target || normalize(o.label) === target);
    if (match) return match;

    match = options.find(
      (o) => normalize(o.label).includes(target) || target.includes(normalize(o.label))
    );
    if (match) return match;

    const targetTokens = new Set(target.split(/\s+/));
    let bestScore = 0;
    for (const o of options) {
      const optionTokens = new Set(normalize(o.label).split(/\s+/));
      const overlap = [...targetTokens].filter((t) => optionTokens.has(t)).length;
      if (overlap > bestScore) {
        bestScore = overlap;
        match = o;
      }
    }
    return bestScore > 0 ? match : null;
  }

  function setNativeValue(el, value) {
    const proto = Object.getPrototypeOf(el);
    const setter = Object.getOwnPropertyDescriptor(proto, "value")?.set;
    if (setter) {
      setter.call(el, value);
    } else {
      el.value = value;
    }
  }

  function fillTextLike(el, value) {
    el.focus();
    setNativeValue(el, value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
    el.blur();
    return true;
  }

  function fillSelect(el, value) {
    const options = Array.from(el.options).map((o) => ({ value: o.value, label: textOf(o) || o.value }));
    const match = findBestOption(options, value);
    if (!match) return false;
    el.value = match.value;
    el.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }

  function fillCheckbox(el, value) {
    const truthy = /^(yes|true|1|on)$/i.test(String(value).trim());
    if (el.checked !== truthy) el.click();
    return true;
  }

  function fillRadioGroup(radios, value) {
    const options = radios.map((r) => ({ value: r.value, label: resolveLabel(r) || r.value }));
    const match = findBestOption(options, value);
    if (!match) return false;
    const target = radios.find((r) => r.value === match.value);
    if (!target) return false;
    target.click();
    return true;
  }

  function fillContentEditable(el, value) {
    el.focus();
    document.execCommand("selectAll", false);
    document.execCommand("insertText", false, value);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.blur();
    return true;
  }

  function fillFields(answers) {
    let filled = 0;
    const skipped = [];

    for (const [id, value] of Object.entries(answers)) {
      const target = elementsById.get(id);
      if (!target) {
        skipped.push({ id, reason: "field no longer found on page" });
        continue;
      }

      if (Array.isArray(target)) {
        const ok = fillRadioGroup(target, value);
        if (ok) filled++;
        else skipped.push({ id, reason: "no matching radio option" });
        continue;
      }

      const type = fieldType(target);
      let ok = false;

      if (type === "file") {
        skipped.push({ id, reason: "file inputs can't be filled by script" });
        continue;
      } else if (type === "select") {
        ok = fillSelect(target, value);
        if (!ok) skipped.push({ id, reason: "no matching select option" });
      } else if (type === "checkbox") {
        ok = fillCheckbox(target, value);
      } else if (type === "contenteditable") {
        ok = fillContentEditable(target, value);
      } else {
        ok = fillTextLike(target, value);
      }

      if (ok) filled++;
    }

    return { filled, skipped };
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === "SCAN_FORM") {
      const fields = scanForm();
      console.log("[job-autofill] scanned fields:", fields);
      sendResponse({ fields });
    } else if (message.type === "FILL_FIELDS") {
      const result = fillFields(message.answers);
      console.log("[job-autofill] fill result:", result);
      sendResponse(result);
    }
  });
})();
