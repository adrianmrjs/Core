// FIX FONDO GRIS LAUNCHER MINI: Limpiamos el contenedor nativo en modo foco
const cmdStyle = document.createElement('style');
cmdStyle.textContent = `
  .command-focus-mode .hd,
  .command-focus-mode .app-container,
  .command-focus-mode #mini-results {
    display: none !important;
  }
  /* FIX VISTA MINI: Obligamos a que el fondo gris estirado del launcher mini desaparezca */
  .command-focus-mode, 
  body.mini-results-mode .command-focus-mode,
  body.mini-mode .command-focus-mode {
    background: transparent !important;
    border: none !important;
    box-shadow: none !important;
  }
  /* Apaga la capa oscura (::after) que se pone sobre el launcher al abrir un modal */
  .command-focus-mode::after {
    display: none !important;
  }
  /* Apaga la sombra oscura native de Chrome/Electron en los modales */
  dialog#commandRunModal::backdrop,
  dialog#commandResultModal::backdrop {
    background: transparent !important;
    backdrop-filter: none !important;
  }
`;
document.head.appendChild(cmdStyle);

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

window.hideTimeout = null;
window.isClosing = false; 

function closeLauncher() {
  if (!window.api || window.isClosing) return;
  window.isClosing = true;
  
  document.body.style.transition = 'none';
  document.body.style.opacity = '0';
  document.body.style.visibility = 'hidden';

  const box = document.getElementById('lbox');
  if (box) {
    box.style.transition = 'none';
    box.classList.remove('animate-in');
  }

  document.querySelectorAll('dialog').forEach(d => { if(d.open) d.close(); });
  if (box) {
    box.classList.remove('has-modal');
    box.classList.remove('command-focus-mode'); 
  }
  
  const qInput = document.getElementById('q');
  if (qInput) qInput.value = '';
  window.query = '';
  window.keyboardIndex = -1;
  
  window.activeTab = 'home';
  document.querySelectorAll('.sb-item').forEach(b => b.classList.remove('active'));
  const homeBtn = document.querySelector(`[data-tab="home"]`);
  if (homeBtn) homeBtn.classList.add('active');

  setAppMode(window.recents && window.recents.length > 0 ? 'mini-results' : 'mini');
  renderMini();

  if (window.hideTimeout) clearTimeout(window.hideTimeout);

  window.hideTimeout = setTimeout(() => {
    if (window.isClosing) {
      window.api.hideWindow(); 
      window.isClosing = false; 
    }
  }, 100); 
}

function setAppMode(mode) {
  if (window.currentMode === mode) return; 
  window.currentMode = mode; 
  document.body.className = mode === 'full' ? '' : (mode === 'mini-results' ? 'mini-results-mode' : 'mini-mode');
  window.keyboardIndex = -1;
}

function openModal(modalId) { 
  document.getElementById('lbox').classList.add('has-modal'); 
  document.getElementById(modalId).showModal(); 
}

function closeModal(modalId) { 
  document.getElementById(modalId).close(); 
  
  if (modalId === 'commandRunModal' || modalId === 'commandResultModal') {
    setTimeout(() => {
      if (!document.getElementById('commandRunModal').open && !document.getElementById('commandResultModal').open) {
        document.getElementById('lbox').classList.remove('command-focus-mode');
      }
    }, 10);
  }
}

function askConfirm(text, callback) {
  document.getElementById('confirmText').textContent = text;
  window.pendingDelete = callback;
  openModal('confirmModal');
}

// FUNCIONES DEL CONSTRUCTOR VISUAL DE COMANDOS
window.addCmdBlock = function(containerId, type, val = '') {
  const container = document.getElementById(containerId);
  const div = document.createElement('div');
  div.style.display = 'flex';
  div.style.gap = '0.5rem';
  div.className = 'cmd-block';
  div.dataset.type = type;

  const icon = type === 'text' ? '<i class="bi bi-fonts" style="color:var(--txt-sec);"></i>' : '<i class="bi bi-input-cursor-text" style="color:#10b981;"></i>';
  const placeholder = type === 'text' ? 'Texto fijo (Ej: PC o /)' : 'Nombre de variable (Ej: Nro Vuelo)';

  div.innerHTML = `
      <div style="display:flex; align-items:center; justify-content:center; width:30px; background:var(--bg-main); border-radius:4px; border: 1px solid var(--card-border);">${icon}</div>
      <input type="text" class="form-control cmd-block-val" placeholder="${placeholder}" value="${esc(val)}" style="flex:1; margin-bottom:0;" required>
      <button type="button" class="btn-submit" style="width:auto; padding:0 0.8rem; background:var(--card-border); color:var(--txt-sec);" onclick="this.parentElement.remove()"><i class="bi bi-trash"></i></button>
  `;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

window.buildCmdTemplate = function(containerId) {
  let template = '';
  document.querySelectorAll(`#${containerId} .cmd-block`).forEach(block => {
      const val = block.querySelector('.cmd-block-val').value.trim();
      if (block.dataset.type === 'var') template += `{${val}}`;
      else template += val;
  });
  return template;
}

window.loadCmdBlocks = function(template, containerId) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';
  
  if (!template) return;

  const regex = /([^{]+)|(\{([^}]+)\})/g;
  let match;
  while ((match = regex.exec(template)) !== null) {
      if (match[3]) {
        window.addCmdBlock(containerId, 'var', match[3]); 
      } else if (match[1]) {
        window.addCmdBlock(containerId, 'text', match[1]); 
      }
  }
}

function setupTypeToggle(radiosName, urlGroupId, cmdGroupId, labelId, inputId, btnId) {
  const radios = document.querySelectorAll(`input[name="${radiosName}"]`);
  const urlGroup = document.getElementById(urlGroupId);
  const cmdGroup = document.getElementById(cmdGroupId);
  const lbl = document.getElementById(labelId);
  const inp = document.getElementById(inputId);
  const btn = document.getElementById(btnId);

  radios.forEach(radio => {
    radio.addEventListener('change', (e) => {
      if(e.target.value === 'local') { 
        urlGroup.style.display = 'block'; cmdGroup.style.display = 'none';
        lbl.textContent = 'Ruta del archivo (.exe, .bat)'; inp.placeholder = 'C:\\...'; 
        inp.required = true; btn.style.display = 'block'; 
      } 
      else if(e.target.value === 'web') { 
        urlGroup.style.display = 'block'; cmdGroup.style.display = 'none';
        lbl.textContent = 'URL del sitio web'; inp.placeholder = 'https://...'; 
        inp.required = true; btn.style.display = 'none'; 
      }
      else if(e.target.value === 'command') {
        urlGroup.style.display = 'none'; cmdGroup.style.display = 'block';
        inp.required = false; btn.style.display = 'none'; 
      }
    });
  });
  btn.addEventListener('click', async () => { if (window.api) { const path = await window.api.selectFile(); if (path) inp.value = path; } });
}

function renderIconPicker(containerId, selectedVal, setGlobalFunc) {
  const container = document.getElementById(containerId); container.innerHTML = '';
  window.ICON_LIST.forEach(ico => {
    const div = document.createElement('div'); div.className = `icon-pick ${selectedVal === ico ? 'active' : ''}`; div.innerHTML = `<i class="bi ${ico}"></i>`;
    div.addEventListener('click', () => { setGlobalFunc(ico); renderIconPicker(containerId, ico, setGlobalFunc); });
    container.appendChild(div);
  });
}

function setAddIcon(ico) { window.iconAdd = ico; } function setEditIcon(ico) { window.iconEdit = ico; } function setAreaEditIcon(ico) { window.iconAreaEdit = ico; }

function updateFolderDatalist(catInput, dataListId) {
  const catName = catInput.value.trim().toLowerCase(); const dl = document.getElementById(dataListId); dl.innerHTML = ''; if(!catName) return;
  const folders = [...new Set(window.links.filter(l => l && l.cat.toLowerCase() === catName && l.folder && l.folder.trim() !== "").map(l => l.folder))].sort();
  folders.forEach(f => { const opt = document.createElement('option'); opt.value = f; dl.appendChild(opt); });
}

function updateKeyboardFocus(elements) {
  elements.forEach(el => el.classList.remove('keyboard-focus'));
  if (window.keyboardIndex >= 0 && window.keyboardIndex < elements.length) {
    elements[window.keyboardIndex].classList.add('keyboard-focus');
    if (window.currentMode === 'full') elements[window.keyboardIndex].scrollIntoView({ block: 'nearest' });
  }
}

const observer = new IntersectionObserver((entries, obs) => {
  entries.forEach(entry => {
    if(entry.isIntersecting){
      const img = entry.target; img.src = img.dataset.src;
      img.onload = () => img.classList.add('loaded');
      img.onerror = function() { this.replaceWith(document.createTextNode('🔗')); };
      obs.unobserve(img);
    }
  });
});

window.navigateTab = function(tabName) {
  document.querySelectorAll('.sb-item').forEach(b => b.classList.remove('active'));
  const targetBtn = document.querySelector(`[data-tab="${tabName}"]`);
  if(targetBtn) targetBtn.classList.add('active');
  window.activeTab = tabName; window.query = ''; 
  const qInput = document.getElementById('q');
  if (qInput) qInput.value = ''; 
  renderFull();
}

function buildSidebar(){
  const catsContainer = document.getElementById('sb-cats');
  const catList = document.getElementById('catList');
  const catListEdit = document.getElementById('catListEdit');
  catsContainer.innerHTML = ''; catList.innerHTML = ''; catListEdit.innerHTML = '';
  
  window.categories.sort((a,b) => a.name.localeCompare(b.name)).forEach(cat => {
    const item = document.createElement('div');
    item.className = `sb-item ${window.activeTab === cat.name ? 'active' : ''}`;
    item.dataset.tab = cat.name;
    
    item.innerHTML = `
      <i class="bi ${cat.icon}"></i> 
      <span style="flex:1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(cat.name)}</span> 
      <div class="sb-actions">
        <i class="bi bi-pencil edit-area-btn" data-id="${cat.id}" title="Editar Área"></i>
        <i class="bi bi-trash del-cat-btn" data-id="${cat.id}" title="Eliminar Área"></i>
      </div>
    `;
    item.addEventListener('click', (e) => { if (e.target.closest('.sb-actions')) return; navigateTab(cat.name); });
    catsContainer.appendChild(item);
    const opt1 = document.createElement('option'); opt1.value = cat.name; catList.appendChild(opt1);
    const opt2 = document.createElement('option'); opt2.value = cat.name; catListEdit.appendChild(opt2);
  });
  
  document.querySelectorAll('.edit-area-btn').forEach(btn => { btn.addEventListener('click', (e) => openAreaEditModal(e.target.dataset.id)); });
  document.querySelectorAll('.del-cat-btn').forEach(btn => { btn.addEventListener('click', (e) => deleteCategory(e.target.dataset.id)); });
}

function deleteCategory(id) {
  requirePin(() => {
    const cat = window.categories.find(c => String(c.id) === String(id));
    askConfirm(`¿Estás seguro de eliminar permanentemente el área "${cat.name}"?\n¡OJO! Se eliminarán de forma definitiva todos los accesos guardados allí.`, async () => {
      window.links = window.links.filter(l => l.cat !== cat.name); window.categories = window.categories.filter(c => String(c.id) !== String(id));
      if (window.activeTab === cat.name) window.activeTab = 'home';
      await save(); buildSidebar(); renderFull(); showToast(`Área "${cat.name}" eliminada`);
    });
  });
}

function openAreaEditModal(id) {
  requirePin(() => {
    const cat = window.categories.find(c => String(c.id) === String(id)); 
    document.getElementById('areaEditId').value = cat.id; document.getElementById('areaEditOriginalName').value = cat.name;
    const input = document.getElementById('areaInputName'); input.value = cat.name;
    setAreaEditIcon(cat.icon); renderIconPicker('iconPickerArea', window.iconAreaEdit, setAreaEditIcon);
    openModal('editAreaModal');
    setTimeout(() => { input.focus(); input.classList.remove('glow-pulse'); void input.offsetWidth; input.classList.add('glow-pulse'); }, 50);
  });
}

function openEditForm(lnk) {
  requirePin(() => {
    document.getElementById('editId').value = lnk.id; 
    document.getElementById('editName').value = lnk.name; 
    
    if (lnk.type === 'command') {
        document.querySelector(`input[name="editType"][value="command"]`).click();
        document.getElementById('editCmdPrefix').value = lnk.prefix || '';
        document.getElementById('editUrl').value = '';
        window.loadCmdBlocks(lnk.template, 'editCmdBuilder'); 
    } else {
        const isLocal = lnk.type === 'local'; 
        document.querySelector(`input[name="editType"][value="${isLocal ? 'local' : 'web'}"]`).click();
        document.getElementById('editUrl').value = lnk.url;
        document.getElementById('editCmdPrefix').value = '';
        document.getElementById('editCmdBuilder').innerHTML = '';
    }

    document.getElementById('editTags').value = lnk.tags ? lnk.tags.join(', ') : '';
    const catInput = document.getElementById('editCat'); catInput.value = lnk.cat; updateFolderDatalist(catInput, 'folderListEdit'); 
    const existing = window.categories.find(c => c.name.toLowerCase() === lnk.cat.toLowerCase());
    setEditIcon(existing ? existing.icon : 'bi-folder2'); renderIconPicker('iconPickerEdit', window.iconEdit, setEditIcon);
    document.getElementById('editFolder').value = lnk.folder || ""; openModal('editModal');
  });
}

function createCard(lnk, showPath = false){
  const a = document.createElement('a'); a.href = '#'; a.className = 'card'; a.tabIndex = -1;
  
  a.addEventListener('click', async (e) => { 
    e.preventDefault(); saveRecent(lnk.id); await registerClick(lnk.id);
    if (lnk.type === 'command') {
        openCommandRunner(lnk);
    } else if (window.api) { 
        if (lnk.type === 'local') await window.api.openPath(lnk.url); else await window.api.openExternal(lnk.url); 
        closeLauncher(); 
    }
  }); 
  
  a.addEventListener('contextmenu', (e) => {
    e.preventDefault(); e.stopPropagation(); if(window.api) window.api.showContextMenu(lnk.id);
  });

  const fb = document.createElement('div'); fb.className = 'fav-box';
  let displayUrl = '';

  if (lnk.type === 'command') { 
      fb.style.background = 'rgba(16, 185, 129, 0.1)'; fb.style.border = 'none'; fb.innerHTML = `<i class="bi bi-terminal-fill" style="color:#10b981; font-size:1.1rem;"></i>`; 
      displayUrl = lnk.prefix ? `Comando: c.${lnk.prefix}` : 'Comando Dinámico';
  } else if (lnk.type === 'local') { 
      fb.style.background = 'rgba(128,128,128,0.1)'; fb.style.border = 'none'; fb.innerHTML = `<i class="bi bi-pc-display" style="color:var(--txt-sec); font-size:1.1rem;"></i>`; 
      displayUrl = lnk.url.length > 35 ? '...' + lnk.url.slice(-32) : domain(lnk.url);
  } else { 
      const img = document.createElement('img'); img.dataset.src = `https://www.google.com/s2/favicons?domain=${domain(lnk.url)}&sz=64`; observer.observe(img); fb.appendChild(img); 
      displayUrl = domain(lnk.url);
  }

  const domainText = showPath ? `${esc(lnk.cat)} > ${esc(lnk.folder || 'Principal')}` : esc(displayUrl);
  const favStar = lnk.fav ? ` <i class="bi bi-star-fill" style="color:var(--sb-active); font-size:0.75rem; margin-left:2px;"></i>` : '';
  
  let tagsHtml = '';
  if (lnk.tags && lnk.tags.length > 0) { tagsHtml = `<div class="tag-container">${lnk.tags.map(t => `<span class="tag-badge">${esc(t)}</span>`).join('')}</div>`; }
  
  const bd = document.createElement('div'); bd.className = 'card-body';
  bd.innerHTML = `<div class="card-name">${esc(lnk.name)}${favStar}</div><div class="card-domain">${domainText}</div>${tagsHtml}`;

  a.appendChild(fb); a.appendChild(bd); return a;
}

function createFolderCard(folderName, folderLinks) {
  const div = document.createElement('div'); div.className = 'folder-card'; div.tabIndex = -1;
  div.innerHTML = `<i class="bi bi-folder-fill folder-icon"></i><div class="card-body"><div class="card-name">${esc(folderName)}</div><div class="card-domain folder-meta">${folderLinks.length} accesos</div></div>`;
  div.addEventListener('click', () => {
    document.getElementById('vf-title').innerHTML = `<i class="bi bi-folder2-open" style="color:#d97706;"></i> ${esc(folderName)}`;
    const grid = document.createElement('div'); grid.className = 'grid';
    folderLinks.forEach(l => grid.appendChild(createCard(l)));
    document.getElementById('folder-grid').innerHTML = ''; document.getElementById('folder-grid').appendChild(grid);
    openModal('viewFolderModal');
  });
  return div;
}

function createMiniItem(lnk, isRecent = false) {
  const a = document.createElement('a'); a.href = '#'; a.className = 'mini-item'; a.tabIndex = -1;
  a.addEventListener('click', async (e) => { 
    e.preventDefault(); saveRecent(lnk.id); await registerClick(lnk.id);
    if (lnk.type === 'command') {
        openCommandRunner(lnk);
    } else if (window.api) { 
        if (lnk.type === 'local') await window.api.openPath(lnk.url); else await window.api.openExternal(lnk.url); 
        closeLauncher(); 
    }
  });
  
  a.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); if(window.api) window.api.showContextMenu(lnk.id); });
  
  let iconHtml = '';
  if (lnk.type === 'command') { iconHtml = `<div class="fav-box" style="background: rgba(16, 185, 129, 0.1); border: none;"><i class="bi bi-terminal-fill" style="color:#10b981; font-size:1.1rem;"></i></div>`; } 
  else if (lnk.type === 'local') { iconHtml = `<div class="fav-box" style="background: rgba(128,128,128,0.1); border: none;"><i class="bi bi-pc-display" style="color:var(--txt-sec); font-size:1.1rem;"></i></div>`; } 
  else if (isRecent) { iconHtml = `<div class="fav-box" style="background: rgba(128,128,128,0.1); border: none;"><i class="bi bi-clock-history" style="color:var(--txt-sec); font-size:1.1rem;"></i></div>`; } 
  else { iconHtml = `<div class="fav-box"><img data-src="https://www.google.com/s2/favicons?domain=${domain(lnk.url)}&sz=64"></div>`; }
    
  a.innerHTML = `${iconHtml}<div style="flex:1;"><div style="font-weight:600; font-size:0.9rem;">${esc(lnk.name)}</div><div style="font-size:0.7rem; color:var(--txt-sec); font-family:var(--mono);">${esc(lnk.cat)} ${lnk.folder ? '> '+esc(lnk.folder) : ''}</div></div>`;
  if(!isRecent && lnk.type !== 'local' && lnk.type !== 'command') observer.observe(a.querySelector('img')); return a;
}

function renderFull(){
  const cnt = document.getElementById('container'); cnt.innerHTML = '';
  const frag = document.createDocumentFragment();
  const titleEl = document.getElementById('page-title');
  let vis = window.links;
  
  titleEl.style.display = 'flex';

  if (window.query) {
    titleEl.innerHTML = `<i class="bi bi-search"></i> Resultados para "${esc(window.query)}"`;
  } else if (window.activeTab === 'home') {
    titleEl.style.display = 'none'; 
  } else if (window.activeTab === 'fav') {
    titleEl.innerHTML = `<span class="link" onclick="navigateTab('home')">Inicio</span> <i class="bi bi-chevron-right"></i> Favoritos`;
  } else if (window.activeTab === 'all') {
    titleEl.innerHTML = `<span class="link" onclick="navigateTab('home')">Inicio</span> <i class="bi bi-chevron-right"></i> Todos los Accesos`;
  } else {
    const targetCat = window.categories.find(c => c.name === window.activeTab);
    const icon = targetCat ? `<i class="bi ${targetCat.icon}"></i>` : '<i class="bi bi-folder2"></i>';
    titleEl.innerHTML = `<span class="link" onclick="navigateTab('home')">Inicio</span> <i class="bi bi-chevron-right"></i> ${icon} ${esc(window.activeTab)}`;
  }

  if(!window.query) {
    if (window.activeTab === 'home') {
      const favs = window.links.filter(l => l.fav);
      if (favs.length > 0) {
        const t = document.createElement('div'); t.className = 'section-subtitle'; t.innerHTML = '<i class="bi bi-star-fill" style="color:var(--sb-active);"></i> Favoritos'; frag.appendChild(t);
        const g = document.createElement('div'); g.className = 'grid';
        favs.forEach(l => g.appendChild(createCard(l, false)));
        frag.appendChild(g);
      }

      const validRecents = (window.recents || []).filter(id => window.links.some(l => String(l.id) === String(id)));

      if (validRecents.length > 0) {
        const t = document.createElement('div'); t.className = 'section-subtitle'; t.style.marginTop = favs.length > 0 ? '2rem' : '0'; t.innerHTML = '<i class="bi bi-clock"></i> Usados Recientemente'; frag.appendChild(t);
        const g = document.createElement('div'); 
        g.style.display = 'grid'; g.style.gridTemplateColumns = 'repeat(auto-fill, minmax(300px, 1fr))'; g.style.gap = '0.75rem';
        
        validRecents.slice(0, 6).forEach(id => { 
            const lnk = window.links.find(l => String(l.id) === String(id)); 
            if(lnk) {
                const item = createMiniItem(lnk, true);
                item.style.marginBottom = '0';
                g.appendChild(item);
            }
        });
        frag.appendChild(g);
      }
      
      if (favs.length === 0 && validRecents.length === 0) {
        const emptyMsg = document.createElement('div'); emptyMsg.className = 'empty'; emptyMsg.style.display = 'block';
        emptyMsg.innerHTML = '<i class="bi bi-stars" style="font-size:2rem; display:block; margin-bottom:0.5rem;"></i><p>Aún no hay favoritos ni accesos recientes.</p>';
        frag.appendChild(emptyMsg);
      }
    } 
    else if (window.activeTab === 'fav') {
      vis = vis.filter(l => l.fav);
      const g = document.createElement('div'); g.className = 'grid';
      vis.forEach(l => g.appendChild(createCard(l, true))); frag.appendChild(g);
    } 
    else if (window.activeTab === 'all') {
      const g = document.createElement('div'); g.className = 'grid';
      vis.sort((a,b)=>a.name.localeCompare(b.name)).forEach(l => g.appendChild(createCard(l, true))); frag.appendChild(g);
    } 
    else {
      vis = vis.filter(l => l.cat === window.activeTab);
      const subcats = {}; const directLinks = [];
      vis.forEach(l => { if(l.folder && l.folder.trim() !== "") { if(!subcats[l.folder]) subcats[l.folder] = []; subcats[l.folder].push(l); } else { directLinks.push(l); } });
      
      const gFolders = document.createElement('div'); gFolders.className = 'grid';
      Object.keys(subcats).sort().forEach(fName => gFolders.appendChild(createFolderCard(fName, subcats[fName])));
      
      const gLinks = document.createElement('div'); gLinks.className = 'grid';
      directLinks.sort((a,b)=>a.name.localeCompare(b.name)).forEach(l => gLinks.appendChild(createCard(l, false)));
      
      if(Object.keys(subcats).length > 0) { const t = document.createElement('div'); t.className = 'section-subtitle'; t.innerHTML = '<i class="bi bi-folder"></i> Carpetas'; frag.appendChild(t); frag.appendChild(gFolders); }
      if(directLinks.length > 0) { const t = document.createElement('div'); t.className = 'section-subtitle'; t.innerHTML = '<i class="bi bi-link-45deg"></i> Accesos Directos'; frag.appendChild(t); frag.appendChild(gLinks); }
    }
  } else {
    const q = window.query.toLowerCase(); 
    vis = vis.filter(l => 
      l.name.toLowerCase().includes(q) || 
      (l.url && domain(l.url).toLowerCase().includes(q)) || 
      l.cat.toLowerCase().includes(q) || 
      (l.folder && l.folder.toLowerCase().includes(q)) || 
      (l.tags && l.tags.some(t => t.toLowerCase().includes(q))) ||
      (l.prefix && l.prefix.toLowerCase().includes(q))
    );
    const g = document.createElement('div'); g.className = 'grid';
    vis.sort((a,b)=>a.name.localeCompare(b.name)).forEach(l => g.appendChild(createCard(l, true))); frag.appendChild(g);
  }

  cnt.appendChild(frag);
  if (window.activeTab !== 'home') document.getElementById('empty').style.display = (cnt.innerHTML === '') ? 'block' : 'none';
  window.keyboardIndex = -1; 
}

function renderMini() {
  const cnt = document.getElementById('mini-results'); cnt.innerHTML = ''; const frag = document.createDocumentFragment(); let itemCount = 0;
  if(!window.query) {
    const validRecents = (window.recents || []).filter(id => window.links.some(l => String(l.id) === String(id))).slice(0, 4);

    if(validRecents.length > 0) {
      const label = document.createElement('div'); label.className = 'mini-label'; label.textContent = 'Accesos Recientes'; frag.appendChild(label);
      itemCount = validRecents.length;
      validRecents.forEach(id => { 
        const lnk = window.links.find(l => String(l.id) === String(id)); 
        if(lnk) frag.appendChild(createMiniItem(lnk, true)); 
      });
      setAppMode('mini-results');
    } else { 
      setAppMode('mini'); 
    }
  } else {
    const q = window.query.toLowerCase(); 
    
    if (q.startsWith('c.')) {
      const prefix = q.substring(2).trim();
      const cmd = window.links.find(l => l.type === 'command' && l.prefix && l.prefix.toLowerCase() === prefix);

      if (cmd) {
        const label = document.createElement('div'); label.className = 'mini-label'; label.textContent = 'Comando Detectado [Presioná Enter]'; frag.appendChild(label);
        const a = document.createElement('a'); a.href = '#'; a.className = 'mini-item keyboard-focus'; a.tabIndex = -1;
        a.innerHTML = `
          <div class="fav-box" style="background: rgba(16, 185, 129, 0.1); border: none;"><i class="bi bi-terminal" style="color:#10b981; font-size:1.1rem;"></i></div>
          <div style="flex:1;">
            <div style="font-weight:600; font-size:0.9rem;">Ejecutar: ${esc(cmd.name)}</div>
            <div style="font-size:0.7rem; color:var(--txt-sec); font-family:var(--mono);">${esc(cmd.template.substring(0, 50))}...</div>
          </div>
        `;
        a.addEventListener('click', (e) => {
          e.preventDefault();
          openCommandRunner(cmd);
        });
        frag.appendChild(a);
        
        setAppMode('mini-results');
        cnt.appendChild(frag);
        document.documentElement.style.setProperty('--dynamic-height', '212px');
        return; 
      }
    }

    let vis = window.links.filter(l => 
      l.name.toLowerCase().includes(q) || 
      (l.url && domain(l.url).toLowerCase().includes(q)) || 
      l.cat.toLowerCase().includes(q) || 
      (l.tags && l.tags.some(t => t.toLowerCase().includes(q))) ||
      (l.prefix && l.prefix.toLowerCase().includes(q))
    );
    vis.sort((a,b)=>a.name.localeCompare(b.name));
    
    if(vis.length > 0) {
      const label = document.createElement('div'); label.className = 'mini-label'; label.textContent = 'Resultados'; frag.appendChild(label);
      itemCount = Math.min(vis.length, 4); vis.slice(0, 4).forEach(l => frag.appendChild(createMiniItem(l))); setAppMode('mini-results');
    } else {
      const emptyDiv = document.createElement('div'); emptyDiv.style.cssText = 'text-align:center; padding: 2rem 0; color:var(--txt-sec); font-size:0.85rem;'; emptyDiv.textContent = `No se encontraron resultados para "${esc(window.query)}"`;
      frag.appendChild(emptyDiv); itemCount = 0; setAppMode('mini-results');
    }
  }
  
  cnt.appendChild(frag);
  if (window.currentMode === 'mini-results') { const newHeight = itemCount > 0 ? 142 + (itemCount * 70) : 210; document.documentElement.style.setProperty('--dynamic-height', newHeight + 'px'); }
  window.keyboardIndex = -1; 
}

function openCommandRunner(cmd) {
  window.currentCommand = cmd;
  document.getElementById('cmdRunTitle').textContent = cmd.name;
  
  document.getElementById('lbox').classList.add('command-focus-mode');

  const container = document.getElementById('commandRunInputs');
  container.innerHTML = '';

  const tokens = cmd.template.match(/\{[^}]*\}/g) || [];

  if (tokens.length === 0) {
      container.innerHTML = '<p style="font-size:0.85rem; color:var(--txt-sec);">Este comando se ejecutará directamente sin pedir variables.</p>';
  } else {
      tokens.forEach((token, index) => {
          const rawName = token.replace(/[{}]/g, '').trim();
          const labelName = rawName === '' ? `Dato ${index + 1}` : rawName;

          const div = document.createElement('div');
          div.className = 'form-group';
          div.innerHTML = `<label style="text-transform: capitalize;">${esc(labelName)}</label><input type="text" class="form-control cmd-var-input" required autocomplete="off">`;
          container.appendChild(div);
      });
  }

  openModal('commandRunModal');
  setTimeout(() => {
      const firstInput = container.querySelector('input');
      if(firstInput) firstInput.focus();
      else document.querySelector('#commandRunForm .btn-submit').focus();
  }, 100);
}

// NUEVO: LA FUNCIÓN DE PIN AHORA LEE LA CONFIGURACIÓN GUARDADA
window.pendingAuthCallback = null;

function requirePin(callback) {
  const isPinActive = localStorage.getItem('app-pin-active') !== 'false'; 
  
  if (!isPinActive) {
    callback(); 
    return;
  }
  
  window.pendingAuthCallback = callback;
  const pinInput = document.getElementById('pinInput');
  pinInput.value = '';
  document.getElementById('pinError').style.display = 'none';
  openModal('pinModal');
  setTimeout(() => pinInput.focus(), 100);
}