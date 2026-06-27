// Exponemos el estado al objeto window para que ui.js y app.js lo vean en tiempo real
window.links = [];
window.categories = [];
window.recents = JSON.parse(localStorage.getItem('fb_launcher_recents')) || [];

window.activeTab = 'home'; 
window.query = '';
window.currentMode = 'mini';
window.keyboardIndex = -1;
window.debounceTimer = null; 
window.pendingDelete = null;

const qi = document.getElementById('q');

window.ICON_LIST = ['bi-folder2', 'bi-shield-check', 'bi-shield-lock', 'bi-windows', 'bi-apple', 'bi-browser-chrome', 'bi-code-slash', 'bi-terminal', 'bi-cpu', 'bi-cloud', 'bi-database', 'bi-envelope', 'bi-gear', 'bi-people', 'bi-airplane-engines', 'bi-bank', 'bi-briefcase', 'bi-calculator', 'bi-clipboard-data', 'bi-headset', 'bi-hdd-network', 'bi-router', 'bi-globe', 'bi-key', 'bi-lock', 'bi-box-seam', 'bi-bug', 'bi-display', 'bi-file-earmark-code'];
window.iconAdd = 'bi-folder2';
window.iconEdit = 'bi-folder2';
window.iconAreaEdit = 'bi-folder2';

function domain(url){ try{return new URL(url).hostname;}catch{return '';} }
function esc(s){ return s ? s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') : ''; }

function parseTags(tagString) {
  if (!tagString.trim()) return [];
  return tagString.split(',').map(t => t.trim()).filter(t => t.length > 0);
}

function getAutoIcon(catName) {
  const icons = { 'microsoft': 'bi-windows', 'seguridad': 'bi-shield-check', 'ciberseguridad': 'bi-shield-lock', 'desarrollo': 'bi-code-slash', 'kiu': 'bi-airplane-engines', 'infraestructura': 'bi-hdd-network', 'redes': 'bi-router', 'soporte': 'bi-headset', 'cloud': 'bi-cloud', 'rrhh': 'bi-people', 'finanzas': 'bi-cash-coin', 'operaciones': 'bi-gear' };
  const lowerCat = catName.toLowerCase();
  for(let key in icons) { if(lowerCat.includes(key)) return icons[key]; }
  return 'bi-folder2';
}

async function save() { 
  if (window.api) await window.api.saveLinks({ links: window.links, categories: window.categories }); 
}

function saveRecent(id) {
  window.recents = window.recents.filter(rid => String(rid) !== String(id));
  window.recents.unshift(id);
  if (window.recents.length > 4) window.recents.pop(); 
  localStorage.setItem('fb_launcher_recents', JSON.stringify(window.recents));
}

async function registerClick(id) {
  const lnk = window.links.find(l => String(l.id) === String(id));
  if (lnk) {
    lnk.clicks = (lnk.clicks || 0) + 1;
    await save();
  }
}