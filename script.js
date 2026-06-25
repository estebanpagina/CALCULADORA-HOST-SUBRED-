/**
 * Sistemas de Davinson — Calculadora
 * Calculadora de subredes IP — Clase C (material SENA GFPI-F-135)
 */

(function () {
  'use strict';

  const CLASS_C_PREFIX = 24;
  const HOST_BITS_MAX = 8;
  const CLASS_C_FIRST_MIN = 192;
  const CLASS_C_FIRST_MAX = 223;
  const TABLE_PAGE_SIZE = 128;

  const els = {
    modeRadios: document.querySelectorAll('input[name="mode"]'),
    mainInput: document.getElementById('mainInput'),
    mainLabel: document.getElementById('mainLabel'),
    baseNetwork: document.getElementById('baseNetwork'),
    errorBox: document.getElementById('errorBox'),
    errorText: document.getElementById('errorText'),
    btnCalculate: document.getElementById('btnCalculate'),
    btnClear: document.getElementById('btnClear'),
    btnTheme: document.getElementById('btnTheme'),
    resultsEmpty: document.getElementById('resultsEmpty'),
    resultsPanel: document.getElementById('resultsPanel'),
    formulaBox: document.getElementById('formulaBox'),
    formulaHeader: document.getElementById('formulaHeader'),
    formulaText: document.getElementById('formulaText'),
    resBitsHost: document.getElementById('resBitsHost'),
    resBitsSubnet: document.getElementById('resBitsSubnet'),
    resSubnets: document.getElementById('resSubnets'),
    resHostsPerSubnet: document.getElementById('resHostsPerSubnet'),
    resMask: document.getElementById('resMask'),
    resCidr: document.getElementById('resCidr'),
    resSaltos: document.getElementById('resSaltos'),
    subnetTableSection: document.getElementById('subnetTableSection'),
    subnetTableBody: document.getElementById('subnetTableBody'),
    tableCount: document.getElementById('tableCount'),
    tablePagination: document.getElementById('tablePagination'),
    btnPageFirst: document.getElementById('btnPageFirst'),
    btnPagePrev: document.getElementById('btnPagePrev'),
    btnPageNext: document.getElementById('btnPageNext'),
    btnPageLast: document.getElementById('btnPageLast'),
    pageInfo: document.getElementById('pageInfo'),
    pageJump: document.getElementById('pageJump'),
    resultsBadge: document.getElementById('resultsBadge'),
  };

  let currentMode = 'hosts';
  let tableState = null;

  function init() {
    const saved = localStorage.getItem('sistemas-davinson-theme');
    const theme = saved === 'light' || saved === 'dark' ? saved : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    bindEvents();
    updateModeUI();
  }

  function bindEvents() {
    els.modeRadios.forEach((radio) => {
      radio.addEventListener('change', onModeChange);
    });

    els.btnCalculate.addEventListener('click', onCalculate);
    els.btnClear.addEventListener('click', onClear);
    els.btnTheme.addEventListener('click', toggleTheme);

    els.mainInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') onCalculate();
    });

    els.mainInput.addEventListener('input', hideError);
    els.baseNetwork.addEventListener('input', hideError);

    els.btnPageFirst.addEventListener('click', () => goToPage(1));
    els.btnPagePrev.addEventListener('click', () => {
      if (tableState) goToPage(tableState.currentPage - 1);
    });
    els.btnPageNext.addEventListener('click', () => {
      if (tableState) goToPage(tableState.currentPage + 1);
    });
    els.btnPageLast.addEventListener('click', () => {
      if (tableState) goToPage(getTotalPages());
    });

    els.pageJump.addEventListener('change', onPageJump);
    els.pageJump.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') onPageJump();
    });
  }

  function toggleTheme() {
    const html = document.documentElement;
    const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    localStorage.setItem('sistemas-davinson-theme', next);
  }

  function onModeChange(e) {
    currentMode = e.target.value;
    updateModeUI();
    hideError();
    els.mainInput.value = '';
    els.mainInput.focus();
  }

  function updateModeUI() {
    const isHosts = currentMode === 'hosts';
    els.mainLabel.textContent = isHosts
      ? 'Cuántos hosts (equipos) necesitas'
      : 'Cuántas subredes necesitas';
    els.mainInput.placeholder = isHosts ? 'Ej: 24' : 'Ej: 8';
    els.mainInput.min = '1';
    els.mainInput.max = isHosts ? '254' : '256';
  }

  function getSelectedMode() {
    const checked = document.querySelector('input[name="mode"]:checked');
    return checked ? checked.value : 'hosts';
  }

  function ceilLog2(value) {
    if (value <= 1) return 0;
    return Math.ceil(Math.log2(value));
  }

  function validateInput(value, mode) {
    if (value === '' || value === null || value === undefined) {
      return 'Escribe un número.';
    }

    const num = Number(value);

    if (!Number.isFinite(num) || !Number.isInteger(num)) {
      return 'Tiene que ser un número entero.';
    }

    if (num <= 0) {
      return 'El número debe ser mayor que 0.';
    }

    if (mode === 'hosts') {
      if (num > 254) {
        return 'En Clase C el máximo es 254 hosts por subred.';
      }
      if (num + 2 > 256) {
        return 'Son demasiados hosts para una red Clase C.';
      }
    }

    if (mode === 'subnets') {
      const bitsSubnet = ceilLog2(num);
      if (bitsSubnet > HOST_BITS_MAX) {
        return 'Son demasiadas subredes (máximo 256 en el último octeto).';
      }
    }

    return null;
  }

  function validateBaseNetwork(ip) {
    const trimmed = ip.trim();
    const parts = trimmed.split('.');

    if (parts.length !== 4) {
      return 'La red debe tener 4 números, por ejemplo 192.168.1.0';
    }

    for (let i = 0; i < 4; i++) {
      const octet = parseInt(parts[i], 10);
      if (isNaN(octet) || octet < 0 || octet > 255) {
        return 'Cada número debe ir de 0 a 255.';
      }
    }

    const first = parseInt(parts[0], 10);
    if (first < CLASS_C_FIRST_MIN || first > CLASS_C_FIRST_MAX) {
      return `En Clase C el primer número va de ${CLASS_C_FIRST_MIN} a ${CLASS_C_FIRST_MAX} (ej. 192.168.1.0).`;
    }

    return { octets: parts.map((p) => parseInt(p, 10)) };
  }

  function calculateBySubnets(subnetsRequested) {
    const bitsSubnet = ceilLog2(subnetsRequested);
    const subnets = Math.pow(2, bitsSubnet);
    const bitsHost = HOST_BITS_MAX - bitsSubnet;
    const hostsPerSubnet = Math.pow(2, bitsHost) - 2;
    const saltos = Math.pow(2, bitsHost);
    const maskLastOctet = 256 - Math.pow(2, bitsHost);
    const cidr = CLASS_C_PREFIX + bitsSubnet;

    const paso1 =
      subnetsRequested === subnets
        ? `Paso 1: 2^${bitsSubnet} = ${subnets}  →  n = ${bitsSubnet}`
        : `Paso 1: 2^${bitsSubnet} = ${subnets} (para ${subnetsRequested} subredes)  →  n = ${bitsSubnet}`;

    return {
      mode: 'subnets',
      input: subnetsRequested,
      bitsHost,
      bitsSubnet,
      subnets,
      hostsPerSubnet,
      saltos,
      mask: `255.255.255.${maskLastOctet}`,
      cidr: `/${cidr}`,
      procedureTitle: 'Cuando sabes cuántas subredes quieres',
      formula: [
        'Cuando sabes cuántas subredes quieres',
        paso1,
        `Paso 2: prefijo = 24 + n = 24 + ${bitsSubnet} = ${cidr}`,
        `Paso 3: bits de host = 8 - n = 8 - ${bitsSubnet} = ${bitsHost}`,
        `Paso 4: hosts por subred = 2^${bitsHost} - 2 = ${hostsPerSubnet}`,
        `Máscara: ${cidr} = 255.255.255.${maskLastOctet}`,
      ].join('\n'),
    };
  }

  function calculateByHosts(hosts) {
    const totalNeeded = hosts + 2;
    const bitsHost = ceilLog2(totalNeeded);
    const saltos = Math.pow(2, bitsHost);
    const bitsSubnet = HOST_BITS_MAX - bitsHost;
    const subnets = Math.pow(2, bitsSubnet);
    const hostsPerSubnet = Math.pow(2, bitsHost) - 2;
    const maskLastOctet = 256 - saltos;
    const cidr = CLASS_C_PREFIX + bitsSubnet;

    return {
      mode: 'hosts',
      input: hosts,
      bitsHost,
      bitsSubnet,
      subnets,
      hostsPerSubnet,
      saltos,
      mask: `255.255.255.${maskLastOctet}`,
      cidr: `/${cidr}`,
      procedureTitle: 'Cuando sabes cuántos hosts necesitas',
      formula: [
        'Cuando sabes cuántos hosts necesitas',
        `Paso 1: hosts + 2 (red y broadcast) = ${hosts} + 2 = ${totalNeeded}`,
        `Paso 2: potencia de 2 ≥ ${totalNeeded} → 2^${bitsHost} = ${saltos}`,
        `Paso 3: bits de host = ${bitsHost}`,
        `Paso 4: bits de subred = 8 - ${bitsHost} = ${bitsSubnet}`,
        `Paso 5: subredes = 2^${bitsSubnet} = ${subnets}`,
        `Paso 6: máscara /${CLASS_C_PREFIX} + ${bitsSubnet} = ${cidr} = 255.255.255.${maskLastOctet}`,
      ].join('\n'),
    };
  }

  function buildSubnetRow(base, i, saltos, bitsSubnet) {
    const networkLast = i * saltos;
    const broadcastLast = networkLast + saltos - 1;
    const firstUsable = networkLast + 1;
    const lastUsable = broadcastLast - 1;

    const networkIP = `${base[0]}.${base[1]}.${base[2]}.${networkLast}`;
    const broadcastIP = `${base[0]}.${base[1]}.${base[2]}.${broadcastLast}`;
    const firstIP = `${base[0]}.${base[1]}.${base[2]}.${firstUsable}`;
    const lastIP = `${base[0]}.${base[1]}.${base[2]}.${lastUsable}`;
    const subnetId = `${base[0]}.${base[1]}.${base[2]}.${networkLast}/${CLASS_C_PREFIX + bitsSubnet}`;

    return {
      index: i + 1,
      subnetId,
      networkIP,
      firstIP,
      lastIP,
      broadcastIP,
    };
  }

  function getTotalPages() {
    if (!tableState) return 1;
    return Math.max(1, Math.ceil(tableState.total / TABLE_PAGE_SIZE));
  }

  function goToPage(page) {
    if (!tableState) return;
    const totalPages = getTotalPages();
    const next = Math.min(Math.max(1, page), totalPages);
    if (next === tableState.currentPage) return;
    tableState.currentPage = next;
    renderSubnetTablePage();
  }

  function onPageJump() {
    if (!tableState) return;
    const parsed = parseInt(els.pageJump.value, 10);
    if (!Number.isFinite(parsed)) return;
    goToPage(parsed);
  }

  function renderSubnetTablePage() {
    if (!tableState) return;

    const { baseOctets, result, total, currentPage } = tableState;
    const base = [...baseOctets];
    base[3] = 0;

    const totalPages = getTotalPages();
    const startIndex = (currentPage - 1) * TABLE_PAGE_SIZE;
    const endIndex = Math.min(startIndex + TABLE_PAGE_SIZE, total);
    const rows = [];

    for (let i = startIndex; i < endIndex; i++) {
      rows.push(
        buildSubnetRow(base, i, result.saltos, result.bitsSubnet)
      );
    }

    els.subnetTableBody.innerHTML = rows
      .map(
        (row) => `
      <tr>
        <td>${row.index}</td>
        <td>${row.subnetId}</td>
        <td>${row.networkIP}</td>
        <td>${row.firstIP}</td>
        <td>${row.lastIP}</td>
        <td>${row.broadcastIP}</td>
      </tr>
    `
      )
      .join('');

    const showingFrom = total === 0 ? 0 : startIndex + 1;
    const showingTo = endIndex;
    els.tableCount.textContent = `${showingFrom}–${showingTo} de ${total} subredes`;
    els.pageInfo.textContent = `Página ${currentPage} de ${totalPages}`;
    els.pageJump.value = String(currentPage);
    els.pageJump.max = String(totalPages);

    const atStart = currentPage <= 1;
    const atEnd = currentPage >= totalPages;
    els.btnPageFirst.disabled = atStart;
    els.btnPagePrev.disabled = atStart;
    els.btnPageNext.disabled = atEnd;
    els.btnPageLast.disabled = atEnd;

    els.tablePagination.hidden = totalPages <= 1;
    els.subnetTableSection.hidden = false;
  }

  function initSubnetTable(baseOctets, result) {
    tableState = {
      baseOctets,
      result,
      total: result.subnets,
      currentPage: 1,
    };
    renderSubnetTablePage();
  }

  function clearSubnetTable() {
    tableState = null;
    els.subnetTableBody.innerHTML = '';
    els.tablePagination.hidden = true;
    els.subnetTableSection.hidden = true;
  }

  function showError(message) {
    els.errorText.textContent = message;
    els.errorBox.hidden = false;
  }

  function hideError() {
    els.errorBox.hidden = true;
  }

  function showResults(result) {
    els.resultsEmpty.hidden = true;
    els.resultsPanel.hidden = false;
    els.formulaBox.hidden = false;
    if (els.resultsBadge) els.resultsBadge.hidden = false;

    if (els.formulaHeader && result.procedureTitle) {
      els.formulaHeader.textContent = result.procedureTitle;
    }

    els.resBitsHost.textContent = result.bitsHost;
    els.resBitsSubnet.textContent = result.bitsSubnet;
    els.resSubnets.textContent = result.subnets;
    els.resHostsPerSubnet.textContent = result.hostsPerSubnet;
    els.resMask.textContent = result.mask;
    els.resCidr.textContent = result.cidr;
    els.resSaltos.textContent = `${result.saltos} saltos`;
    els.formulaText.textContent = result.formula;

    els.resultsPanel.style.animation = 'none';
    els.resultsPanel.offsetHeight;
    els.resultsPanel.style.animation = '';
  }

  function hideResults() {
    els.resultsEmpty.hidden = false;
    els.resultsPanel.hidden = true;
    els.formulaBox.hidden = true;
    if (els.resultsBadge) els.resultsBadge.hidden = true;
    clearSubnetTable();
  }

  function onCalculate() {
    hideError();
    currentMode = getSelectedMode();

    const inputError = validateInput(els.mainInput.value, currentMode);
    if (inputError) {
      showError(inputError);
      return;
    }

    const networkValidation = validateBaseNetwork(els.baseNetwork.value);
    if (typeof networkValidation === 'string') {
      showError(networkValidation);
      return;
    }

    const value = parseInt(els.mainInput.value, 10);
    const result =
      currentMode === 'hosts' ? calculateByHosts(value) : calculateBySubnets(value);

    showResults(result);
    initSubnetTable(networkValidation.octets, result);
  }

  function onClear() {
    els.mainInput.value = '';
    els.baseNetwork.value = '192.168.1.0';
    hideError();
    hideResults();
    els.mainInput.focus();
  }

  init();
})();
