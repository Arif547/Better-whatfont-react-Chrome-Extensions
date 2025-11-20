// content.js – Fixed Better WhatFont content script
(() => {
  const TOGGLE_KEY = 'bwf_enabled';
  let tooltip = null;
  let enabled = false;
  let selectedElement = null;
  let isInitialized = false;
  let mouseMoveHandler = null;
  let clickHandler = null;

  const injectStyles = () => {
    if (document.getElementById('bwf-tooltip-style')) return;
    const style = document.createElement('style');
    style.id = 'bwf-tooltip-style';
    style.textContent = `
      #bwf-tooltip { 
        position: fixed; 
        background: rgba(17, 24, 39, 0.98); 
        color: #f8fafc; 
        padding: 14px 16px; 
        border-radius: 12px; 
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; 
        font-size: 13px; 
        line-height: 1.5; 
        pointer-events: auto; 
        z-index: 2147483647; 
        max-width: 380px; 
        box-shadow: 0 10px 40px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.1); 
        backdrop-filter: blur(12px);
        transition: opacity 0.15s ease;
      }
      #bwf-tooltip .bwf-header { 
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 10px;
        padding-bottom: 10px;
        border-bottom: 1px solid rgba(255,255,255,0.1);
      }
      #bwf-tooltip .bwf-font-name { 
        font-size: 16px; 
        font-weight: 700; 
        color: #60a5fa;
        letter-spacing: -0.02em;
        flex: 1;
      }
      #bwf-tooltip .bwf-quick-actions {
        display: flex;
        gap: 6px;
      }
      #bwf-tooltip .bwf-icon-btn {
        width: 28px;
        height: 28px;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(255,255,255,0.08);
        border-radius: 6px;
        cursor: pointer;
        transition: all 0.2s ease;
        border: 1px solid rgba(255,255,255,0.1);
        font-size: 14px;
      }
      #bwf-tooltip .bwf-icon-btn:hover {
        background: rgba(96, 165, 250, 0.2);
        border-color: rgba(96, 165, 250, 0.4);
        transform: translateY(-1px);
      }
      #bwf-tooltip .bwf-close-btn {
        background: rgba(239, 68, 68, 0.15);
        border-color: rgba(239, 68, 68, 0.3);
      }
      #bwf-tooltip .bwf-close-btn:hover {
        background: rgba(239, 68, 68, 0.25);
        border-color: rgba(239, 68, 68, 0.5);
      }
      #bwf-tooltip .bwf-section {
        margin: 8px 0;
      }
      #bwf-tooltip .bwf-section-title {
        font-size: 11px;
        font-weight: 700;
        color: #94a3b8;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        margin-bottom: 6px;
      }
      #bwf-tooltip .bwf-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 8px;
      }
      #bwf-tooltip .bwf-item {
        background: rgba(255,255,255,0.04);
        padding: 8px 10px;
        border-radius: 6px;
        border: 1px solid rgba(255,255,255,0.06);
        cursor: pointer;
        transition: all 0.15s ease;
      }
      #bwf-tooltip .bwf-item:hover {
        background: rgba(96, 165, 250, 0.12);
        border-color: rgba(96, 165, 250, 0.3);
        transform: translateX(2px);
      }
      #bwf-tooltip .bwf-item-label {
        font-size: 10px;
        color: #94a3b8;
        margin-bottom: 2px;
        text-transform: uppercase;
        letter-spacing: 0.03em;
      }
      #bwf-tooltip .bwf-item-value {
        font-size: 16px;
        color: #f8fafc;
        font-weight: 600;
        font-family: 'SF Mono', 'Monaco', 'Courier New', monospace;
      }
      #bwf-tooltip .bwf-item-units {
        font-size: 14px;
        color: #94a3b8;
        margin-top: 4px;
        font-family: 'SF Mono', 'Monaco', 'Courier New', monospace;
        line-height: 1.4;
      }
      #bwf-tooltip .bwf-item-units span {
        cursor: pointer;
        padding: 2px 4px;
        border-radius: 3px;
        transition: all 0.15s ease;
      }
      #bwf-tooltip .bwf-item-units span:hover {
        background: rgba(96, 165, 250, 0.2);
        color: #60a5fa;
      }
      #bwf-tooltip .bwf-color-item {
        grid-column: 1 / -1;
        display: flex;
        align-items: center;
        gap: 10px;
      }
      #bwf-tooltip .bwf-color-swatch {
        width: 32px;
        height: 32px;
        border-radius: 6px;
        border: 2px solid rgba(255,255,255,0.2);
        flex-shrink: 0;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      }
      #bwf-tooltip .bwf-color-values {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      #bwf-tooltip .bwf-color-format {
        font-size: 11px;
        color: #94a3b8;
        font-family: 'SF Mono', 'Monaco', 'Courier New', monospace;
      }
      #bwf-tooltip .bwf-copy-btn {
        margin-top: 10px;
        padding: 8px 12px;
        background: rgba(96, 165, 250, 0.15);
        color: #60a5fa;
        border-radius: 6px;
        text-align: center;
        font-weight: 600;
        font-size: 12px;
        cursor: pointer;
        border: 1px solid rgba(96, 165, 250, 0.3);
        transition: all 0.2s ease;
      }
      #bwf-tooltip .bwf-copy-btn:hover {
        background: rgba(96, 165, 250, 0.25);
        transform: translateY(-1px);
      }
      .bwf-tooltip-hint {
        position: fixed;
        background: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 4px 8px;
        border-radius: 4px;
        font-size: 11px;
        pointer-events: none;
        z-index: 2147483648;
        white-space: nowrap;
      }
      .bwf-highlight {
        outline: 2px solid #60a5fa !important;
        outline-offset: 2px !important;
        cursor: crosshair !important;
      }
      .bwf-activation-hint {
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(17, 24, 39, 0.95);
        color: #f8fafc;
        padding: 12px 20px;
        border-radius: 8px;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 14px;
        font-weight: 600;
        z-index: 2147483646;
        box-shadow: 0 10px 40px rgba(0,0,0,0.5);
        border: 1px solid rgba(96, 165, 250, 0.3);
        pointer-events: none;
        animation: slideDown 0.3s ease;
      }
      @keyframes slideDown {
        from { opacity: 0; transform: translateX(-50%) translateY(-10px); }
        to { opacity: 1; transform: translateX(-50%) translateY(0); }
      }
    `;
    document.head.appendChild(style);
  };

  const createTooltip = () => {
    if (tooltip) return tooltip;
    tooltip = document.createElement('div');
    tooltip.id = 'bwf-tooltip';
    tooltip.style.display = 'none';
    document.body.appendChild(tooltip);
    return tooltip;
  };

  const showActivationHint = () => {
    const existing = document.querySelector('.bwf-activation-hint');
    if (existing) existing.remove();

    const hint = document.createElement('div');
    hint.className = 'bwf-activation-hint';
    hint.textContent = '🎯 Click on any text to inspect typography';
    document.body.appendChild(hint);

    setTimeout(() => {
      hint.style.transition = 'opacity 0.3s ease';
      hint.style.opacity = '0';
      setTimeout(() => hint.remove(), 300);
    }, 3000);
  };

  const pxToRem = (px) => {
    const rootFontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
    return (parseFloat(px) / rootFontSize).toFixed(3) + 'rem';
  };

  const pxToEm = (px, parentSize) => {
    return (parseFloat(px) / parseFloat(parentSize)).toFixed(3) + 'em';
  };

  const getOriginalValue = (el, property) => {
    // Try to get the actual CSS value (not computed)
    try {
      const styles = el.style[property];
      if (styles && styles !== '') return styles;

      // Check inline styles
      const inlineStyle = el.getAttribute('style');
      if (inlineStyle && inlineStyle.includes(property)) {
        const match = inlineStyle.match(new RegExp(property + ':\\s*([^;]+)'));
        if (match) return match[1].trim();
      }

      // Get from computed styles
      const computed = window.getComputedStyle(el)[property];
      return computed;
    } catch (e) {
      return null;
    }
  };

  const rgbToHex = (rgb) => {
    try {
      const m = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
      if (!m) return rgb;
      const r = parseInt(m[1]).toString(16).padStart(2, '0');
      const g = parseInt(m[2]).toString(16).padStart(2, '0');
      const b = parseInt(m[3]).toString(16).padStart(2, '0');
      return `#${r}${g}${b}`.toUpperCase();
    } catch (e) {
      return rgb;
    }
  };

  const rgbToHsl = (rgb) => {
    try {
      const m = rgb.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
      if (!m) return rgb;
      let r = parseInt(m[1]) / 255;
      let g = parseInt(m[2]) / 255;
      let b = parseInt(m[3]) / 255;

      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      let h, s, l = (max + min) / 2;

      if (max === min) {
        h = s = 0;
      } else {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        switch (max) {
          case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
          case g: h = ((b - r) / d + 2) / 6; break;
          case b: h = ((r - g) / d + 4) / 6; break;
        }
      }

      return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
    } catch (e) {
      return rgb;
    }
  };

  const getLineHeightValue = (lh, fontSize) => {
    if (lh === 'normal') return '~1.2';
    const px = parseFloat(lh);
    const fsPx = parseFloat(fontSize);
    if (!isNaN(px) && !isNaN(fsPx)) {
      return (px / fsPx).toFixed(2);
    }
    return lh;
  };

  const copyToClipboard = (text, element) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => {
        showCopyHint(element, '✓ Copied!');
      }).catch(() => {
        showCopyHint(element, '✗ Failed');
      });
    }
  };

  const showCopyHint = (element, text) => {
    const hint = document.createElement('div');
    hint.className = 'bwf-tooltip-hint';
    hint.textContent = text;
    document.body.appendChild(hint);

    const rect = element.getBoundingClientRect();
    hint.style.top = (rect.top - 30) + 'px';
    hint.style.left = (rect.left + rect.width / 2 - hint.offsetWidth / 2) + 'px';

    setTimeout(() => hint.remove(), 1000);
  };

  const readTypography = (el) => {
    if (!el || !(el instanceof Element)) return null;
    const st = window.getComputedStyle(el);
    const parentSize = el.parentElement ? window.getComputedStyle(el.parentElement).fontSize : '16px';

    // Get letter spacing in different units
    const letterSpacingPx = st.letterSpacing === 'normal' ? '0px' : st.letterSpacing;
    const letterSpacingOriginal = getOriginalValue(el, 'letterSpacing') || letterSpacingPx;
    const letterSpacingEm = pxToEm(letterSpacingPx, st.fontSize);
    const letterSpacingRem = pxToRem(letterSpacingPx);

    // Get word spacing in different units
    const wordSpacingPx = st.wordSpacing === 'normal' ? '0px' : st.wordSpacing;
    const wordSpacingOriginal = getOriginalValue(el, 'wordSpacing') || wordSpacingPx;
    const wordSpacingEm = pxToEm(wordSpacingPx, st.fontSize);
    const wordSpacingRem = pxToRem(wordSpacingPx);

    return {
      fontFamily: st.fontFamily.split(',')[0].replace(/["']/g, ''),
      fontSize: st.fontSize,
      fontSizeRem: pxToRem(st.fontSize),
      fontSizeEm: pxToEm(st.fontSize, parentSize),
      fontWeight: st.fontWeight,
      fontStyle: st.fontStyle,
      letterSpacing: letterSpacingPx,
      letterSpacingOriginal: letterSpacingOriginal,
      letterSpacingEm: letterSpacingEm,
      letterSpacingRem: letterSpacingRem,
      wordSpacing: wordSpacingPx,
      wordSpacingOriginal: wordSpacingOriginal,
      wordSpacingEm: wordSpacingEm,
      wordSpacingRem: wordSpacingRem,
      lineHeight: st.lineHeight,
      lineHeightRatio: getLineHeightValue(st.lineHeight, st.fontSize),
      color: st.color,
      colorHex: rgbToHex(st.color),
      colorHsl: rgbToHsl(st.color),
      textTransform: st.textTransform || 'none',
      textDecoration: st.textDecorationLine || st.textDecoration || 'none',
      textAlign: st.textAlign || 'left',
      fontVariant: st.fontVariant || 'normal'
    };
  };

  const showTooltipFor = (el, x, y) => {
    const info = readTypography(el);
    if (!info) {
      console.log('BWF: Could not read typography info');
      return;
    }

    console.log('BWF: Typography info:', info);

    tooltip.innerHTML = `
      <div class="bwf-header">
        <div class="bwf-font-name">${info.fontFamily}</div>
        <div class="bwf-quick-actions">
          <div class="bwf-icon-btn" data-copy="${info.fontFamily}" title="Copy font name">📋</div>
          <div class="bwf-icon-btn" data-copy-css="all" title="Copy all CSS">✨</div>
          <div class="bwf-icon-btn bwf-close-btn" id="bwf-close-tooltip" title="Close & Keep Inspecting">✕</div>
        </div>
      </div>

      <div class="bwf-section">
        <div class="bwf-section-title">Size & Weight</div>
        <div class="bwf-grid">
          <div class="bwf-item" data-copy="${info.fontSize}">
            <div class="bwf-item-label">Size (px)</div>
            <div class="bwf-item-value">${info.fontSize}</div>
          </div>
          <div class="bwf-item" data-copy="${info.fontSizeRem}">
            <div class="bwf-item-label">Size (rem)</div>
            <div class="bwf-item-value">${info.fontSizeRem}</div>
          </div>
          <div class="bwf-item" data-copy="${info.fontSizeEm}">
            <div class="bwf-item-label">Size (em)</div>
            <div class="bwf-item-value">${info.fontSizeEm}</div>
          </div>
          <div class="bwf-item" data-copy="${info.fontWeight}">
            <div class="bwf-item-label">Weight</div>
            <div class="bwf-item-value">${info.fontWeight}</div>
          </div>
        </div>
      </div>

      <div class="bwf-section">
        <div class="bwf-section-title">Spacing</div>
        <div class="bwf-grid">
          <div class="bwf-item bwf-full-width" data-copy="${info.letterSpacingOriginal}">
            <div class="bwf-item-label">Letter-spacing</div>
            <div class="bwf-item-value">${info.letterSpacingOriginal}</div>
            <div class="bwf-item-units">
              <span data-copy="${info.letterSpacing}">px: ${info.letterSpacing}</span> • 
              <span data-copy="${info.letterSpacingEm}">em: ${info.letterSpacingEm}</span> • 
              <span data-copy="${info.letterSpacingRem}">rem: ${info.letterSpacingRem}</span>
            </div>
          </div>
          <div class="bwf-item bwf-full-width" data-copy="${info.wordSpacingOriginal}">
            <div class="bwf-item-label">Word-spacing</div>
            <div class="bwf-item-value">${info.wordSpacingOriginal}</div>
            <div class="bwf-item-units">
              <span data-copy="${info.wordSpacing}">px: ${info.wordSpacing}</span> • 
              <span data-copy="${info.wordSpacingEm}">em: ${info.wordSpacingEm}</span> • 
              <span data-copy="${info.wordSpacingRem}">rem: ${info.wordSpacingRem}</span>
            </div>
          </div>
          <div class="bwf-item" data-copy="${info.lineHeight}">
            <div class="bwf-item-label">Line-height</div>
            <div class="bwf-item-value">${info.lineHeight}</div>
          </div>
          <div class="bwf-item" data-copy="${info.lineHeightRatio}">
            <div class="bwf-item-label">LH Ratio</div>
            <div class="bwf-item-value">${info.lineHeightRatio}</div>
          </div>
        </div>
      </div>

      <div class="bwf-section">
        <div class="bwf-section-title">Color</div>
        <div class="bwf-grid">
          <div class="bwf-item bwf-color-item" data-copy="${info.colorHex}">
            <div class="bwf-color-swatch" style="background:${info.colorHex}"></div>
            <div class="bwf-color-values">
              <div class="bwf-color-format">HEX: ${info.colorHex}</div>
              <div class="bwf-color-format">RGB: ${info.color}</div>
              <div class="bwf-color-format">HSL: ${info.colorHsl}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="bwf-section">
        <div class="bwf-section-title">Other</div>
        <div class="bwf-grid">
          <div class="bwf-item" data-copy="${info.textAlign}">
            <div class="bwf-item-label">Align</div>
            <div class="bwf-item-value">${info.textAlign}</div>
          </div>
          <div class="bwf-item" data-copy="${info.textTransform}">
            <div class="bwf-item-label">Transform</div>
            <div class="bwf-item-value">${info.textTransform}</div>
          </div>
        </div>
      </div>

      <div class="bwf-copy-btn" data-copy-css="all">📋 Copy All CSS</div>
    `;

    tooltip.style.display = 'block';

    // Improved positioning
    const pad = 16;
    const rect = tooltip.getBoundingClientRect();
    let top = y + 20;
    let left = x + 20;

    // Keep within viewport
    if (left + rect.width + pad > window.innerWidth) {
      left = x - rect.width - 20;
    }
    if (top + rect.height + pad > window.innerHeight) {
      top = y - rect.height - 20;
    }

    // Ensure not off-screen
    left = Math.max(pad, Math.min(left, window.innerWidth - rect.width - pad));
    top = Math.max(pad, Math.min(top, window.innerHeight - rect.height - pad));

    tooltip.style.top = top + 'px';
    tooltip.style.left = left + 'px';

    // Add click handlers
    tooltip.querySelectorAll('[data-copy]').forEach(el => {
      el.onclick = (e) => {
        e.stopPropagation();
        const text = el.getAttribute('data-copy');
        copyToClipboard(text, el);
      };
    });

    tooltip.querySelectorAll('[data-copy-css]').forEach(el => {
      el.onclick = (e) => {
        e.stopPropagation();
        const css = `font-family: ${info.fontFamily};
font-size: ${info.fontSize};
font-weight: ${info.fontWeight};
font-style: ${info.fontStyle};
letter-spacing: ${info.letterSpacing};
word-spacing: ${info.wordSpacing};
line-height: ${info.lineHeight};
color: ${info.colorHex};
text-align: ${info.textAlign};
text-transform: ${info.textTransform};`;
        copyToClipboard(css, el);
      };
    });

    // Close button
    const closeBtn = document.getElementById('bwf-close-tooltip');
    if (closeBtn) {
      closeBtn.onclick = (e) => {
        e.stopPropagation();
        tooltip.style.display = 'none';
        selectedElement = null;

        // Re-enable hover highlights
        if (!mouseMoveHandler && enabled) {
          mouseMoveHandler = (e) => {
            if (selectedElement) return;
            if (e.target.closest('#bwf-tooltip') ||
              e.target.closest('.bwf-tooltip-hint') ||
              e.target.closest('.bwf-activation-hint')) return;

            removeHighlight();

            const el = document.elementFromPoint(e.clientX, e.clientY);
            if (el && isTextElement(el)) {
              el.classList.add('bwf-highlight');
            }
          };
          document.addEventListener('mousemove', mouseMoveHandler, { passive: true });
        }
      };
    }

    // Click outside tooltip to close and re-enable hover
    const closeOnOutsideClick = (e) => {
      if (!e.target.closest('#bwf-tooltip') && tooltip.style.display !== 'none') {
        tooltip.style.display = 'none';
        selectedElement = null;

        // Re-enable hover highlights
        if (!mouseMoveHandler && enabled) {
          mouseMoveHandler = (e) => {
            if (selectedElement) return;
            if (e.target.closest('#bwf-tooltip') ||
              e.target.closest('.bwf-tooltip-hint') ||
              e.target.closest('.bwf-activation-hint')) return;

            removeHighlight();

            const el = document.elementFromPoint(e.clientX, e.clientY);
            if (el && isTextElement(el)) {
              el.classList.add('bwf-highlight');
            }
          };
          document.addEventListener('mousemove', mouseMoveHandler, { passive: true });
        }
      }
    };

    // Remove old listener if exists
    document.removeEventListener('click', window.bwfOutsideClickHandler, true);
    window.bwfOutsideClickHandler = closeOnOutsideClick;
    document.addEventListener('click', closeOnOutsideClick, true);
  };

  const removeHighlight = () => {
    document.querySelectorAll('.bwf-highlight').forEach(el => {
      el.classList.remove('bwf-highlight');
    });
  };

  const isTextElement = (el) => {
    if (!el) return false;
    const tag = el.tagName ? el.tagName.toLowerCase() : '';
    const hasText = (el.textContent || '').trim().length > 0;
    const textTags = ['p', 'span', 'a', 'li', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
      'button', 'label', 'strong', 'em', 'i', 'b', 'div', 'td', 'th',
      'blockquote', 'code', 'pre', 'figcaption', 'caption', 'small',
      'mark', 'del', 'ins', 'sub', 'sup', 'time'];
    return textTags.includes(tag) && hasText;
  };

  const enable = () => {
    if (clickHandler) return; // Already enabled

    if (!isInitialized) {
      injectStyles();
      createTooltip();
      isInitialized = true;
    }

    enabled = true;
    selectedElement = null;

    // Save to storage
    if (chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({ [TOGGLE_KEY]: true });
    }

    showActivationHint();

    // Mouse move handler - always active when inspector is on
    mouseMoveHandler = (e) => {
      if (e.target.closest('#bwf-tooltip') ||
        e.target.closest('.bwf-tooltip-hint') ||
        e.target.closest('.bwf-activation-hint')) return;

      removeHighlight();

      const el = document.elementFromPoint(e.clientX, e.clientY);
      if (el && isTextElement(el)) {
        el.classList.add('bwf-highlight');
      }
    };

    // Click handler - allows clicking multiple elements
    clickHandler = (e) => {
      // Allow clicks on tooltip for copy functionality
      if (e.target.closest('#bwf-tooltip')) {
        return; // Let tooltip handle its own clicks
      }

      const el = document.elementFromPoint(e.clientX, e.clientY);

      if (el && isTextElement(el)) {
        e.preventDefault();
        e.stopPropagation();

        // Just show new tooltip, don't change selectedElement
        removeHighlight();
        showTooltipFor(el, e.clientX, e.clientY);

        console.log('BWF: Element clicked and tooltip shown');
      }
    };

    document.addEventListener('mousemove', mouseMoveHandler, { passive: true });
    document.addEventListener('click', clickHandler, true);

    console.log('BWF: Inspector enabled and event listeners attached');
  };

  const disable = () => {
    enabled = false;
    selectedElement = null;

    if (clickHandler) {
      document.removeEventListener('click', clickHandler, true);
      clickHandler = null;
    }

    if (mouseMoveHandler) {
      document.removeEventListener('mousemove', mouseMoveHandler);
      mouseMoveHandler = null;
    }

    removeHighlight();

    if (tooltip) tooltip.style.display = 'none';

    // Update storage
    if (chrome.storage && chrome.storage.local) {
      chrome.storage.local.set({ [TOGGLE_KEY]: false });
    }

    console.log('BWF: Inspector disabled');
  };

  // Listen for messages from popup
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'toggle') {
      if (request.enabled) {
        enable();
        sendResponse({ success: true, enabled: true });
      } else {
        disable();
        sendResponse({ success: true, enabled: false });
      }
    } else if (request.action === 'getStatus') {
      sendResponse({ enabled: enabled });
    }
    return true;
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    // ESC to disable
    if (e.key === 'Escape' && enabled) {
      e.preventDefault();
      disable();
    }

    // Alt+F to toggle on/off
    if (e.altKey && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      if (enabled) {
        disable();
      } else {
        enable();
      }
    }
  });

  // Initialize - check storage first and add debug logging
  console.log('BWF: Content script loaded');

  if (chrome.storage && chrome.storage.local) {
    chrome.storage.local.get([TOGGLE_KEY], (result) => {
      console.log('BWF: Storage check:', result);
      if (result[TOGGLE_KEY] === true) {
        console.log('BWF: Auto-enabling from storage');
        enable();
      }
    });
  }
})();