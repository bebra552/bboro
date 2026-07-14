(async function () {
  "use strict";
  if (document.getElementById("ysp-panel")) return;

  // ── Инжектим стили напрямую, минуя CSP ────────────────────
  const style = document.createElement("style");
  style.textContent = `
    #ysp-panel {
      position: fixed !important;
      bottom: 24px !important;
      right: 24px !important;
      z-index: 2147483647 !important;
      width: 330px;
      background: #1a1a1a;
      border: 1px solid #333;
      border-radius: 10px;
      padding: 14px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;
      font-size: 13px;
      color: #e0e0e0;
      box-shadow: 0 8px 32px rgba(0,0,0,0.6);
      user-select: none;
    }
    #ysp-panel h2 {
      font-size: 13px; font-weight: 600; color: #fff;
      margin: 0 0 10px;
      display: flex; justify-content: space-between; align-items: center;
      cursor: move;
    }
    #ysp-panel h2 span { font-size: 12px; color: #777; font-weight: 400; cursor: pointer; }
    #ysp-panel h2 span:hover { color: #aaa; }
    #ysp-status {
      background: #111; border: 1px solid #2a2a2a; border-radius: 6px;
      padding: 7px 9px; min-height: 38px; font-size: 12px; color: #999;
      margin-bottom: 9px; line-height: 1.5; word-break: break-word;
    }
    #ysp-status.warn  { color: #f0a500; border-color: #5a3a00; }
    #ysp-status.error { color: #e05555; border-color: #5a1a1a; }
    #ysp-status.ok    { color: #4caf7d; border-color: #1a4a2a; }
    #ysp-progress-wrap { height: 4px; background: #2a2a2a; border-radius: 2px; margin-bottom: 4px; display: none; }
    #ysp-progress-bar  { height: 100%; background: #4a90d9; width: 0%; border-radius: 2px; transition: width 0.3s; }
    #ysp-progress-label { font-size: 11px; color: #777; text-align: right; margin-bottom: 9px; display: none; }
    .ysp-row { display: grid; align-items: center; gap: 6px; margin-bottom: 8px; color: #999; font-size: 11px; }
    .ysp-row-2 { grid-template-columns: 1fr 80px; }
    .ysp-row-3 { grid-template-columns: 1fr 54px auto 54px; }
    .ysp-row-full { grid-template-columns: 1fr; }
    .ysp-row input[type=number], .ysp-row input[type=text] {
      width: 100%; box-sizing: border-box;
      background: #111; border: 1px solid #333; border-radius: 5px;
      color: #e0e0e0; padding: 5px 4px; font: inherit; text-align: center;
    }
    .ysp-row input[type=file] { color: #999; font-size: 11px; width: 100%; }
    .ysp-row label { display: flex; align-items: center; gap: 7px; }
    #ysp-mode-row { display: flex; gap: 10px; margin-bottom: 8px; font-size: 11px; color: #999; }
    #ysp-mode-row label { display: flex; align-items: center; gap: 4px; cursor: pointer; }
    #ysp-btn-row { display: flex; gap: 7px; margin-top: 4px; }
    #ysp-panel button {
      flex: 1; padding: 7px 0; border: none; border-radius: 5px;
      font-size: 12px; font-weight: 500; cursor: pointer; font-family: inherit;
    }
    #ysp-panel button:disabled { opacity: 0.35; cursor: default; }
    #ysp-btn-start  { background: #4a90d9; color: #fff; }
    #ysp-btn-stop   { background: #333; color: #bbb; }
    #ysp-btn-captcha {
      width: 100%; margin-top: 8px; background: #b87200; color: #fff;
      padding: 8px 0; border: none; border-radius: 5px;
      font-size: 12px; font-weight: 600; cursor: pointer; font-family: inherit; display: none;
    }
    #ysp-btn-reset {
      background: #5a2222; color: #e05555; font-size: 11px; padding: 5px 0;
      flex: 0 0 auto; width: 80px; margin-top: 6px;
    }
    #ysp-btn-reset:hover { background: #6a2a2a; }
    #ysp-format-row { display: flex; gap: 10px; margin-bottom: 8px; font-size: 11px; color: #999; }
    #ysp-format-row label { display: flex; align-items: center; gap: 4px; cursor: pointer; }
    #ysp-excludes {
      width: 100%; box-sizing: border-box; min-height: 48px; max-height: 90px;
      background: #111; border: 1px solid #333; border-radius: 5px;
      color: #e0e0e0; padding: 5px 6px; font: inherit; font-size: 11px;
      resize: vertical; line-height: 1.4;
    }
    #ysp-excludes::placeholder { color: #555; }
  `;
  (document.head || document.documentElement).appendChild(style);

  // ── Panel ──────────────────────────────────────────────────
  const panel = document.createElement("div");
  panel.id = "ysp-panel";
  panel.innerHTML = `
    <h2 id="ysp-handle">Yandex Parser <span id="ysp-min">-</span></h2>
    <div id="ysp-body">
      <div id="ysp-status">Готов к работе.</div>
      <div id="ysp-progress-wrap"><div id="ysp-progress-bar"></div></div>
      <div id="ysp-progress-label"></div>

      <div id="ysp-mode-row">
        <label><input type="radio" name="ysp-mode" value="current" checked> Текущая страница</label>
        <label><input type="radio" name="ysp-mode" value="cities"> По городам</label>
      </div>

      <div class="ysp-row ysp-row-full" id="ysp-cities-row" style="display:none">
        <label>CSV с городами (id,name_en,name_ru)</label>
        <input type="file" id="ysp-cities-file" accept=".csv">
      </div>

      <div class="ysp-row ysp-row-full">
        <label>
          <input type="checkbox" id="ysp-all-pages">
          Собирать все страницы (пока есть пагинация)
        </label>
      </div>

      <div class="ysp-row ysp-row-2" id="ysp-pages-row">
        <label>Страниц</label>
        <input id="ysp-pages" type="number" min="1" value="5">
      </div>

      <div class="ysp-row ysp-row-3">
        <label>Задержка, сек</label>
        <input id="ysp-dmin" type="number" min="0" step="0.5" value="2">
        <span>—</span>
        <input id="ysp-dmax" type="number" min="0" step="0.5" value="4">
      </div>

      <div class="ysp-row ysp-row-full">
        <label style="font-size:11px">Исключения доменов (по одному на строку)</label>
        <textarea id="ysp-excludes" rows="2" placeholder="market.yandex\nozon\nwildberries"></textarea>
      </div>

      <div id="ysp-format-row">
        <label><input type="radio" name="ysp-format" value="csv" checked> CSV</label>
        <label><input type="radio" name="ysp-format" value="xlsx"> Excel</label>
      </div>

      <div id="ysp-btn-row">
        <button id="ysp-btn-start">Запустить</button>
        <button id="ysp-btn-stop" disabled>Стоп</button>
      </div>
      <button id="ysp-btn-captcha">Капча пройдена — продолжить</button>
      <button id="ysp-btn-reset">Сброс</button>
    </div>`;
  document.body.appendChild(panel);

  const $ = (id) => document.getElementById(id);
  const statusEl = $("ysp-status");
  const progWrap = $("ysp-progress-wrap");
  const progBar = $("ysp-progress-bar");
  const progLabel = $("ysp-progress-label");
  const btnStart = $("ysp-btn-start");
  const btnStop = $("ysp-btn-stop");
  const btnCaptcha = $("ysp-btn-captcha");
  const dminEl = $("ysp-dmin");
  const dmaxEl = $("ysp-dmax");
  const pagesEl = $("ysp-pages");
  const allPagesEl = $("ysp-all-pages");
  const pagesRow = $("ysp-pages-row");
  const citiesFile = $("ysp-cities-file");
  const citiesRow = $("ysp-cities-row");
  const body = $("ysp-body");
  const minBtn = $("ysp-min");
  const excludesEl = $("ysp-excludes");
  const btnReset = $("ysp-btn-reset");

  const STATE_KEY = "ysp-state-v1";
  const SETTINGS_KEY = "ysp-settings-v1";
  const EXCLUDES_KEY = "ysp-excludes-v1";

  // ── Minimize / drag ────────────────────────────────────────
  let minimized = false;
  minBtn.addEventListener("click", () => {
    minimized = !minimized;
    body.style.display = minimized ? "none" : "";
    minBtn.textContent = minimized ? "+" : "-";
  });
  let dragging = false,
    ox = 0,
    oy = 0;
  $("ysp-handle").addEventListener("mousedown", (e) => {
    if (e.target === minBtn) return;
    dragging = true;
    ox = e.clientX - panel.getBoundingClientRect().left;
    oy = e.clientY - panel.getBoundingClientRect().top;
    e.preventDefault();
  });
  document.addEventListener("mousemove", (e) => {
    if (!dragging) return;
    panel.style.right = panel.style.bottom = "auto";
    panel.style.left = `${e.clientX - ox}px`;
    panel.style.top = `${e.clientY - oy}px`;
  });
  document.addEventListener("mouseup", () => {
    dragging = false;
  });

  // ── Mode toggles ───────────────────────────────────────────
  document.querySelectorAll('input[name="ysp-mode"]').forEach((r) => {
    r.addEventListener("change", () => {
      citiesRow.style.display = r.value === "cities" && r.checked ? "" : "none";
    });
  });
  allPagesEl.addEventListener("change", () => {
    pagesRow.style.display = allPagesEl.checked ? "none" : "";
  });

  // ── State ──────────────────────────────────────────────────
  let aborted = false,
    running = false,
    resolveCaptcha = null;

  function setStatus(msg, cls = "") {
    statusEl.textContent = msg;
    statusEl.className = cls;
  }
  function setProgress(cur, tot) {
    const pct = tot ? Math.round((cur / tot) * 100) : 0;
    progWrap.style.display = progLabel.style.display = "block";
    progBar.style.width = pct + "%";
    progLabel.textContent = tot
      ? `${cur} / ${tot} (${pct}%)`
      : `Собрано: ${cur}`;
  }
  function resetProgress() {
    progWrap.style.display = progLabel.style.display = "none";
    progBar.style.width = "0%";
  }
  function setRunning(v) {
    running = v;
    btnStart.disabled = v;
    btnStop.disabled = !v;
  }

  // ── Settings ───────────────────────────────────────────────
  function readSettings() {
    const dmin = Math.max(0, parseFloat(dminEl.value) || 2);
    const dmax = Math.max(dmin, parseFloat(dmaxEl.value) || 4);
    return {
      dmin,
      dmax,
      pages: parseInt(pagesEl.value) || 5,
      allPages: allPagesEl.checked,
    };
  }
  function getExcludeDomains() {
    return excludesEl.value
      .split("\n")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
  }
  function shouldExcludeUrl(url, excludes) {
    if (!excludes.length) return false;
    const u = url.toLowerCase();
    return excludes.some((word) => u.includes(word));
  }
  function stripExcludedWords(text, excludes) {
    if (!excludes.length) return text;
    let result = text;
    for (const word of excludes) {
      const re = new RegExp(word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
      result = result.replace(re, "");
    }
    return result.replace(/\s{2,}/g, " ").trim();
  }
  function randomDelay() {
    const { dmin, dmax } = readSettings();
    return (dmin + Math.random() * (dmax - dmin)) * 1000;
  }
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function saveSettings() {
    await chrome.storage.local.set({
      [SETTINGS_KEY]: readSettings(),
      [EXCLUDES_KEY]: excludesEl.value,
    });
  }
  async function loadSettings() {
    const { [SETTINGS_KEY]: s, [EXCLUDES_KEY]: excl } =
      await chrome.storage.local.get([SETTINGS_KEY, EXCLUDES_KEY]);
    if (s) {
      dminEl.value = s.dmin ?? 2;
      dmaxEl.value = s.dmax ?? 4;
      pagesEl.value = s.pages ?? 5;
      allPagesEl.checked = !!s.allPages;
      pagesRow.style.display = allPagesEl.checked ? "none" : "";
    }
    if (excl !== undefined) excludesEl.value = excl;
  }

  // ── Captcha ────────────────────────────────────────────────
  const CAPTCHA_SELECTORS = [
    ".CheckboxCaptcha",
    ".AdvancedCaptcha",
    'form[action*="showcaptcha"]',
    'form[action*="/captcha"]',
    'input[name="rep"]',
    'input[name="captcha_answer"]',
    '[data-testid*="captcha" i]',
  ].join(", ");

  function isCaptchaUrl(url) {
    try {
      const { hostname, pathname, search } = new URL(url, location.href);
      return (
        /(^|\.)captcha\.yandex\./i.test(hostname) ||
        /(^|\.)smartcaptcha\.yandex\./i.test(hostname) ||
        /\/(showcaptcha|captcha)(\/|$)/i.test(pathname) ||
        /[?&](captcha|showcaptcha)=/i.test(search)
      );
    } catch (_) {
      return /\/showcaptcha(?:[/?#]|$)/i.test(String(url));
    }
  }

  function isCaptchaDocument(
    doc = document,
    docUrl = doc.location?.href || location.href,
  ) {
    if (isCaptchaUrl(docUrl)) return true;
    if (doc.querySelector(CAPTCHA_SELECTORS)) return true;

    const title = doc.title || "";
    const bodyText = doc.body?.innerText?.slice(0, 2500) || "";
    return /(?:подтвердите|докажите),?\s+что\s+вы\s+не\s+робот/i.test(
      `${title}\n${bodyText}`,
    );
  }

  function htmlLooksLikeCaptcha(html, responseUrl = "") {
    if (isCaptchaUrl(responseUrl)) return true;
    const doc = new DOMParser().parseFromString(html, "text/html");
    return isCaptchaDocument(doc, responseUrl);
  }

  async function waitForCaptcha() {
    const { [STATE_KEY]: state } = await chrome.storage.local.get(STATE_KEY);
    if (state)
      await chrome.storage.local.set({
        [STATE_KEY]: { ...state, waitingCaptcha: true },
      });
    setStatus("Обнаружена капча. Пройдите проверку и нажмите кнопку.", "warn");
    btnCaptcha.style.display = "block";
    await new Promise((r) => {
      resolveCaptcha = r;
    });
    btnCaptcha.style.display = "none";
    if (state)
      await chrome.storage.local.set({
        [STATE_KEY]: { ...state, waitingCaptcha: false },
      });
    setStatus("Продолжаем...", "");
    await sleep(1500);
  }

  btnCaptcha.addEventListener("click", () => {
    btnCaptcha.style.display = "none";
    if (resolveCaptcha) {
      resolveCaptcha();
      resolveCaptcha = null;
    }
  });

  // ── CSV / Excel ─────────────────────────────────────────────
  const HEADERS = [
    "city",
    "title",
    "url",
    "green_url",
    "green_url_clean",
    "description",
    "phone",
    "rating",
    "reviews",
    "working_hours",
    "note",
    "sitelinks",
    "page",
    "parsed_date",
  ];
  const RU_HEADERS = [
    "Город",
    "Заголовок",
    "URL",
    "Отображаемый адрес",
    "Домен",
    "Описание",
    "Телефон",
    "Рейтинг",
    "Отзывы",
    "Часы работы",
    "Примечание",
    "Ссылки",
    "Страница",
    "Дата парсинга",
  ];
  const toCsvVal = (v) =>
    `"${String(v ?? "")
      .replace(/\r?\n/g, " ")
      .replace(/"/g, '""')}"`;
  function toCSV(rows) {
    return [
      HEADERS.map(toCsvVal).join(","),
      ...rows.map((r) => HEADERS.map((h) => toCsvVal(r[h])).join(",")),
    ].join("\r\n");
  }
  function escapeXml(v) {
    return String(v ?? "")
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, " ")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }
  function columnName(index) {
    let name = "";
    while (index > 0) {
      index--;
      name = String.fromCharCode(65 + (index % 26)) + name;
      index = Math.floor(index / 26);
    }
    return name;
  }
  function createXlsxBlob(rows) {
    const sheetRows = [
      RU_HEADERS,
      ...rows.map((row) => HEADERS.map((header) => row[header] ?? "")),
    ];
    const lastCell = `${columnName(HEADERS.length)}${sheetRows.length}`;
    const sheetData = sheetRows
      .map((row, rowIdx) => {
        const rowNumber = rowIdx + 1;
        const cells = row
          .map((value, colIdx) => {
            const cellRef = `${columnName(colIdx + 1)}${rowNumber}`;
            const style = rowIdx === 0 ? ' s="1"' : "";
            return `<c r="${cellRef}" t="inlineStr"${style}><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
          })
          .join("");
        return `<row r="${rowNumber}">${cells}</row>`;
      })
      .join("");

    const files = {
      "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`,
      "_rels/.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`,
      "xl/workbook.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<sheets><sheet name="Data" sheetId="1" r:id="rId1"/></sheets>
</workbook>`,
      "xl/_rels/workbook.xml.rels": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`,
      "xl/styles.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF4A90D9"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFCCCCCC"/></left><right style="thin"><color rgb="FFCCCCCC"/></right><top style="thin"><color rgb="FFCCCCCC"/></top><bottom style="thin"><color rgb="FFCCCCCC"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`,
      "xl/worksheets/sheet1.xml": `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<dimension ref="A1:${lastCell}"/>
<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<cols>${HEADERS.map((_, i) => `<col min="${i + 1}" max="${i + 1}" width="22" customWidth="1"/>`).join("")}</cols>
<sheetData>${sheetData}</sheetData>
</worksheet>`,
    };

    return zipFiles(
      Object.entries(files).map(([name, content]) => ({ name, content })),
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
  }

  const CRC32_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[i] = c >>> 0;
    }
    return table;
  })();
  function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes)
      crc = CRC32_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }
  function pushUint16(bytes, value) {
    bytes.push(value & 0xff, (value >>> 8) & 0xff);
  }
  function pushUint32(bytes, value) {
    bytes.push(
      value & 0xff,
      (value >>> 8) & 0xff,
      (value >>> 16) & 0xff,
      (value >>> 24) & 0xff,
    );
  }
  function concatBytes(parts) {
    const length = parts.reduce((sum, part) => sum + part.length, 0);
    const result = new Uint8Array(length);
    let offset = 0;
    for (const part of parts) {
      result.set(part, offset);
      offset += part.length;
    }
    return result;
  }
  function zipFiles(files, type) {
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;
    const now = new Date();
    const dosTime =
      (now.getHours() << 11) |
      (now.getMinutes() << 5) |
      Math.floor(now.getSeconds() / 2);
    const dosDate =
      ((now.getFullYear() - 1980) << 9) |
      ((now.getMonth() + 1) << 5) |
      now.getDate();

    for (const file of files) {
      const name = encoder.encode(file.name);
      const data =
        typeof file.content === "string"
          ? encoder.encode(file.content)
          : file.content;
      const crc = crc32(data);
      const local = [];
      pushUint32(local, 0x04034b50);
      pushUint16(local, 20);
      pushUint16(local, 0x0800);
      pushUint16(local, 0);
      pushUint16(local, dosTime);
      pushUint16(local, dosDate);
      pushUint32(local, crc);
      pushUint32(local, data.length);
      pushUint32(local, data.length);
      pushUint16(local, name.length);
      pushUint16(local, 0);
      const localHeader = new Uint8Array(local);
      localParts.push(localHeader, name, data);

      const central = [];
      pushUint32(central, 0x02014b50);
      pushUint16(central, 20);
      pushUint16(central, 20);
      pushUint16(central, 0x0800);
      pushUint16(central, 0);
      pushUint16(central, dosTime);
      pushUint16(central, dosDate);
      pushUint32(central, crc);
      pushUint32(central, data.length);
      pushUint32(central, data.length);
      pushUint16(central, name.length);
      pushUint16(central, 0);
      pushUint16(central, 0);
      pushUint16(central, 0);
      pushUint16(central, 0);
      pushUint32(central, 0);
      pushUint32(central, offset);
      centralParts.push(new Uint8Array(central), name);

      offset += localHeader.length + name.length + data.length;
    }

    const centralStart = offset;
    const centralDirectory = concatBytes(centralParts);
    const end = [];
    pushUint32(end, 0x06054b50);
    pushUint16(end, 0);
    pushUint16(end, 0);
    pushUint16(end, files.length);
    pushUint16(end, files.length);
    pushUint32(end, centralDirectory.length);
    pushUint32(end, centralStart);
    pushUint16(end, 0);

    return new Blob([...localParts, centralDirectory, new Uint8Array(end)], {
      type,
    });
  }
  function getSelectedFormat() {
    return (
      document.querySelector('input[name="ysp-format"]:checked')?.value || "csv"
    );
  }
  function downloadFile(rows, filenameBase) {
    const fmt = getSelectedFormat();
    if (fmt === "xlsx") {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(createXlsxBlob(rows));
      a.download = filenameBase + ".xlsx";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } else {
      downloadCSV(rows, filenameBase + ".csv");
    }
  }
  function downloadCSV(rows, filename) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\ufeff" + toCSV(rows)], { type: "text/csv;charset=utf-8" }),
    );
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // ── Parse ──────────────────────────────────────────────────
  function parsePhone(el) {
    const span = el.querySelector("span.CoveredPhone[data-vnl]");
    if (span) {
      try {
        const decoded = JSON.parse(
          span.dataset.vnl.replace(/&quot;/g, '"').replace(/&amp;/g, "&"),
        );
        if (decoded.fullText) return decoded.fullText;
      } catch {}
    }
    const phoneRe =
      /(?:\+7|8|7)[\s\-]?\(?\d{3}\)?[\s\-]?\d{3}[\s\-]?\d{2}[\s\-]?\d{2}/g;
    const descEl = el.querySelector(
      "div.OrganicText, div.organic__snippet, span.OrganicTextContentSpan",
    );
    if (descEl) {
      const text = descEl.innerText || "";
      const match = text.match(phoneRe);
      if (match) return match[0].trim();
    }
    const fullText = el.innerText || "";
    const matchFull = fullText.match(phoneRe);
    if (matchFull) return matchFull[0].trim();
    return "";
  }

  function cleanGreenUrl(value) {
    const text = String(value || "")
      .replace(/\s+/g, " ")
      .replace(/\s*›\s*/g, "›")
      .trim();
    if (!text) return "";

    const firstPart = text.split("›").find(Boolean)?.trim() || text;
    const withoutProtocol = firstPart.replace(/^[a-z][a-z\d+.-]*:\/\//i, "");
    const withoutWww = withoutProtocol.replace(/^www\./i, "");
    return withoutWww.split(/[/?#\s]/)[0].trim();
  }

  function parseWorkingHours(el) {
    const item = [...el.querySelectorAll(".Meta-Item")].find(
      (metaItem) =>
        metaItem
          .querySelector(".A11yHidden")
          ?.innerText?.trim()
          .toLowerCase() === "время работы",
    );
    if (!item) return "";
    const clone = item.cloneNode(true);
    clone.querySelectorAll(".A11yHidden").forEach((hidden) => hidden.remove());
    return clone.innerText?.trim() || "";
  }

  function parseItems(doc, pageNum, cityName, date) {
    const excludes = getExcludeDomains();
    return [...doc.querySelectorAll("li.serp-item, div.organic, div.serp-item")]
      .map((el) => {
        const greenUrl =
          el
            .querySelector("a.organic__greenurl, div.Path, div.Organic-Path")
            ?.innerText?.trim() || "";
        const resultUrl =
          el.querySelector("h2 a, a.OrganicTitle-Link")?.href || "";
        const cleanGreen = cleanGreenUrl(greenUrl || resultUrl);
        return {
          city: cityName,
          title: el.querySelector("h2")?.innerText?.trim() || "",
          url: resultUrl,
          green_url: stripExcludedWords(greenUrl, excludes),
          green_url_clean: stripExcludedWords(cleanGreen, excludes),
          description:
            el
              .querySelector(
                "div.OrganicText, div.organic__snippet, span.OrganicTextContentSpan",
              )
              ?.innerText?.trim() || "",
          phone: parsePhone(el),
          rating: (() => {
            const label = el.querySelector(".EReviewsLabel, .RatingOneStar");
            if (!label) return "";
            const bold = label.querySelector(
              ".EReviewsLabel-Rating, .Line-AddonContent",
            );
            if (bold?.innerText?.trim()) return bold.innerText.trim();
            const hidden = label.querySelector(".A11yHidden");
            if (hidden?.innerText?.trim()) {
              const m = hidden.innerText.match(/[\d,\.]+/);
              return m ? m[0].replace(",", ".") : hidden.innerText.trim();
            }
            return "";
          })(),
          reviews: (() => {
            const revEl = el.querySelector(
              ".EReviewsLabel .EReviews, .EReviews, .OrganicUgcReviews-Text",
            );
            return revEl?.innerText?.trim() || "";
          })(),
          working_hours: parseWorkingHours(el),
          note:
            el
              .querySelector(".InfoSection-Text, .PromoOffer .InfoSection-Text")
              ?.innerText?.trim() || "",
          sitelinks: [...el.querySelectorAll(".Sitelinks-Title")]
            .map((a) => a.innerText?.trim())
            .filter(Boolean)
            .join(" | "),
          page: pageNum,
          parsed_date: date,
        };
      })
      .filter((r) => r.title && r.url && !shouldExcludeUrl(r.url, excludes));
  }

  function hasNextPage(doc) {
    return !!doc.querySelector(
      'a.Pager-Item_type_next, a[aria-label="Следующая страница"], a.pager__item_kind_next',
    );
  }

  async function fetchPage(url) {
    for (;;) {
      if (aborted) return null;
      let res;
      try {
        res = await fetch(url, { credentials: "include" });
      } catch (e) {
        setStatus(`Сетевая ошибка: ${e.message}`, "warn");
        await sleep(randomDelay());
        continue;
      }
      if (res.status === 429 || res.status === 403) {
        await waitForCaptcha();
        continue;
      }
      const html = await res.text();
      if (htmlLooksLikeCaptcha(html, res.url || url)) {
        await waitForCaptcha();
        continue;
      }
      return new DOMParser().parseFromString(html, "text/html");
    }
  }

  async function scrapeQuery(
    baseUrl,
    cityName,
    collected,
    totalCities,
    cityIdx,
  ) {
    const { pages, allPages } = readSettings();
    const date = new Date().toISOString().slice(0, 10);
    const rows = [];
    let p = 0;
    for (;;) {
      if (aborted) break;
      const url = p === 0 ? baseUrl : baseUrl + `&p=${p}`;
      const label =
        totalCities > 1
          ? `Город ${cityIdx + 1}/${totalCities} [${cityName}], стр.${p + 1}`
          : `Страница ${p + 1}`;
      setStatus(`${label} — загружаю...`);
      const doc = await fetchPage(url);
      if (!doc || aborted) break;
      if (isCaptchaDocument(doc, url)) {
        await waitForCaptcha();
        continue;
      }
      const items = parseItems(doc, p + 1, cityName, date);
      if (!items.length) {
        setStatus(`${label} — результатов нет, стоп.`);
        break;
      }
      rows.push(...items);
      collected.push(...items);
      setProgress(collected.length, null);
      setStatus(
        `${label} — найдено ${items.length} (итого: ${collected.length})`,
      );
      const more = allPages ? hasNextPage(doc) : p + 1 < pages;
      if (!more) break;
      p++;
      await sleep(randomDelay());
    }
    return rows;
  }

  function readCitiesFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const cities = e.target.result
          .replace(/\r/g, "")
          .split("\n")
          .filter(Boolean)
          .map((line) =>
            line.split(",").map((s) => s.replace(/^"|"$/g, "").trim()),
          )
          .filter((p) => p.length >= 3 && p[0].toLowerCase() !== "id")
          .map((p) => ({ id: p[0], name_en: p[1], name_ru: p[2] }));
        resolve(cities);
      };
      reader.onerror = reject;
      reader.readAsText(file, "utf-8");
    });
  }

  async function runParser() {
    aborted = false;
    await saveSettings();
    const mode = document.querySelector(
      'input[name="ysp-mode"]:checked',
    )?.value;
    const query = new URLSearchParams(location.search).get("text") || "";
    if (!query) {
      setStatus("Не найден поисковый запрос в URL.", "error");
      setRunning(false);
      return;
    }
    const encoded = encodeURIComponent(query);
    const collected = [];
    const safe = query.replace(/[^\wа-яёА-ЯЁ]/gi, "_").slice(0, 40);
    await chrome.storage.local.set({ [STATE_KEY]: { waitingCaptcha: false } });

    if (mode === "cities") {
      const file = citiesFile.files[0];
      if (!file) {
        setStatus("Выберите файл с городами.", "error");
        setRunning(false);
        return;
      }
      let cities;
      try {
        cities = await readCitiesFile(file);
      } catch {
        setStatus("Ошибка чтения файла.", "error");
        setRunning(false);
        return;
      }
      if (!cities.length) {
        setStatus("Файл городов пуст или неверный формат.", "error");
        setRunning(false);
        return;
      }
      setStatus(`Загружено городов: ${cities.length}`);
      const allRows = [];
      for (let i = 0; i < cities.length; i++) {
        if (aborted) break;
        const rows = await scrapeQuery(
          `https://yandex.ru/search/?text=${encoded}&lr=${cities[i].id}`,
          cities[i].name_ru,
          collected,
          cities.length,
          i,
        );
        allRows.push(...rows);
        if (!aborted && i < cities.length - 1) await sleep(randomDelay());
      }
      if (!aborted && allRows.length) {
        downloadFile(allRows, `yandex_${safe}_cities_${Date.now()}`);
        setStatus(`Готово. Скачано строк: ${allRows.length}.`, "ok");
      }
    } else {
      const lr = new URLSearchParams(location.search).get("lr") || "";
      const rows = await scrapeQuery(
        `https://yandex.ru/search/?text=${encoded}${lr ? "&lr=" + lr : ""}`,
        lr || "Текущий",
        collected,
        1,
        0,
      );
      if (!aborted && rows.length) {
        downloadFile(rows, `yandex_${safe}_${Date.now()}`);
        setStatus(`Готово. Скачано строк: ${rows.length}.`, "ok");
      }
    }

    if (aborted) setStatus("Остановлено.", "warn");
    resetProgress();
    await chrome.storage.local.remove(STATE_KEY);
    setRunning(false);
  }

  btnStart.addEventListener("click", () => {
    setRunning(true);
    runParser();
  });
  btnStop.addEventListener("click", () => {
    aborted = true;
    if (resolveCaptcha) {
      resolveCaptcha();
      resolveCaptcha = null;
    }
    btnCaptcha.style.display = "none";
    setRunning(false);
  });
  btnReset.addEventListener("click", async () => {
    if (running) {
      aborted = true;
      if (resolveCaptcha) {
        resolveCaptcha();
        resolveCaptcha = null;
      }
      btnCaptcha.style.display = "none";
      setRunning(false);
    }
    resetProgress();
    await chrome.storage.local.remove(STATE_KEY);
    setStatus("Сброшено.", "ok");
  });

  await loadSettings();

  const { [STATE_KEY]: saved } = await chrome.storage.local.get(STATE_KEY);
  if (saved?.waitingCaptcha) {
    if (isCaptchaDocument()) {
      setStatus(
        "Страница перезагружена. Пройдите капчу и нажмите продолжить.",
        "warn",
      );
      btnCaptcha.style.display = "block";
    } else {
      await chrome.storage.local.set({
        [STATE_KEY]: { ...saved, waitingCaptcha: false },
      });
      btnCaptcha.style.display = "none";
      setStatus("Капча не обнаружена. Можно запускать сбор.");
    }
  }
})();
