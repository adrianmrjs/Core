window.save = async function() {
  if(window.api) {
      await window.api.saveLinks({
          links: window.links || [],
          categories: window.categories || []
      });
  }
};

document.querySelectorAll('dialog').forEach(d => { d.addEventListener('close', () => { document.getElementById('lbox').classList.remove('has-modal'); }); });
document.getElementById('closeFolderModal').addEventListener('click', () => closeModal('viewFolderModal'));

let isSystemDialogOpen = false;
window.lastOpenedTime = 0; 

const SEARCH_ENGINES = {
  g:         { name: 'Google', url: 'https://www.google.com/search?q=' },
  yt:        { name: 'YouTube', url: 'https://www.youtube.com/results?search_query=' },
  wiki:      { name: 'Wikipedia', url: 'https://es.wikipedia.org/w/index.php?search=' },
  gh:        { name: 'GitHub', url: 'https://github.com/search?q=' },
  traducir:  { name: 'Google Translate', url: 'https://translate.google.com/?sl=auto&tl=es&text=' },
  maps:      { name: 'Google Maps', url: 'https://www.google.com/maps/search/' },
  cf:        { name: 'Confluence', url: 'https://tudominio.atlassian.net/wiki/search?text=' },
  jira:      { name: 'Jira', url: 'https://tudominio.atlassian.net/secure/QuickSearch.jspa?searchString=' }
};

document.body.addEventListener('click', (e) => {
  if (e.target === document.body) {
    const hasOpenModal = document.querySelector('dialog[open]');
    if (!hasOpenModal) closeLauncher();
  }
});

window.addEventListener('blur', () => {
  if (Date.now() - window.lastOpenedTime < 250) return;
  const hasOpenModal = document.querySelector('dialog[open]');
  if (!hasOpenModal && !isSystemDialogOpen) closeLauncher();
});

document.getElementById('expand-btn').addEventListener('click', () => { setAppMode('full'); renderFull(); });
document.getElementById('min-btn').addEventListener('click', () => { if(window.recents.length > 0) { setAppMode('mini-results'); } else { setAppMode('mini'); } renderMini(); });
document.getElementById('close-btn').addEventListener('click', () => closeLauncher());

document.getElementById('theme-toggle').addEventListener('click', () => {
  const root = document.documentElement; const themeIco = document.getElementById('theme-ico');
  if (root.getAttribute('data-theme') === 'dark') { root.removeAttribute('data-theme'); localStorage.setItem('core-theme', 'light'); themeIco.className='bi bi-moon-fill'; } 
  else { root.setAttribute('data-theme', 'dark'); localStorage.setItem('core-theme', 'dark'); themeIco.className='bi bi-sun-fill'; }
});

document.addEventListener('keydown', e => {
  if (document.getElementById('lbox').classList.contains('has-modal')) return;
  
  if (e.key === 'Enter') {
    const textoLimpio = qi.value.trim();
    
    if (textoLimpio.toLowerCase().startsWith('c.')) {
      const prefix = textoLimpio.substring(2).trim().toLowerCase();
      const cmd = window.links.find(l => l.type === 'command' && l.prefix && l.prefix.toLowerCase() === prefix);
      if (cmd) {
          e.preventDefault();
          openCommandRunner(cmd);
          return;
      }
    }

    const primerPunto = textoLimpio.indexOf('.');
    
    if (primerPunto !== -1) {
      const prefijo = textoLimpio.substring(0, primerPunto).toLowerCase();
      const queryTerminos = textoLimpio.substring(primerPunto + 1).trim();
      
      if (SEARCH_ENGINES[prefijo] && queryTerminos.length > 0) {
        e.preventDefault();
        if (window.api) {
          const urlFinal = `${SEARCH_ENGINES[prefijo].url}${encodeURIComponent(queryTerminos)}`;
          window.api.openExternal(urlFinal);
        }
        closeLauncher();
        return;
      }
    }
  }

  const selector = window.currentMode === 'full' ? '.grid .card, .grid .folder-card' : '#mini-results .mini-item';
  const elements = Array.from(document.querySelectorAll(selector));

  if (e.key === 'Tab') {
    if (document.activeElement !== qi && document.activeElement.tagName === 'INPUT') return; e.preventDefault(); if (elements.length === 0) return;
    if (e.shiftKey) window.keyboardIndex = (window.keyboardIndex - 1) < 0 ? elements.length - 1 : window.keyboardIndex - 1; else window.keyboardIndex = (window.keyboardIndex + 1) >= elements.length ? 0 : window.keyboardIndex + 1;
    updateKeyboardFocus(elements);
  }
  else if (e.key === 'ArrowDown') { e.preventDefault(); if (elements.length === 0) return; window.keyboardIndex = (window.keyboardIndex + 1) >= elements.length ? 0 : window.keyboardIndex + 1; updateKeyboardFocus(elements); } 
  else if (e.key === 'ArrowUp') { e.preventDefault(); if (elements.length === 0) return; window.keyboardIndex = (window.keyboardIndex - 1) < 0 ? elements.length - 1 : window.keyboardIndex - 1; updateKeyboardFocus(elements); } 
  else if (e.key === 'Enter') { if (window.keyboardIndex >= 0 && window.keyboardIndex < elements.length) { e.preventDefault(); elements[window.keyboardIndex].click(); } }
  
  else if (e.key === 'Escape') { 
    if (qi.value === '' && window.currentMode !== 'full') {
      closeLauncher();
    } else {
      qi.value = ''; window.query = ''; window.keyboardIndex = -1;
      if (window.currentMode === 'full') {
        renderFull(); qi.blur();
      } else {
        setAppMode(window.recents && window.recents.length > 0 ? 'mini-results' : 'mini');
        renderMini();
        qi.focus();
      }
    }
  }
});

qi.addEventListener('input', () => {
  clearTimeout(window.debounceTimer);
  window.debounceTimer = setTimeout(() => {
    window.query = qi.value.trim();
    if (window.currentMode !== 'full') { 
      renderMini(); 
    } else { 
      if (window.query) { 
        const primerPunto = window.query.indexOf('.');
        if (primerPunto !== -1 && SEARCH_ENGINES[window.query.substring(0, primerPunto).toLowerCase()]) {
          const engine = SEARCH_ENGINES[window.query.substring(0, primerPunto).toLowerCase()];
          const sQuery = window.query.substring(primerPunto + 1).trim();
          document.getElementById('page-title').innerHTML = `<i class="bi bi-cloud-arrow-up"></i> Buscar en <strong>${esc(engine.name)}</strong>: "${esc(sQuery)}"`;
        } else {
          document.getElementById('page-title').innerHTML = `<i class="bi bi-search"></i> Resultados locales para "${esc(window.query)}"`; 
        }
      } else { 
        navigateTab(window.activeTab); return; 
      } 
      renderFull(); 
    }
  }, 80);
});

document.getElementById('confirmBtn').addEventListener('click', () => {
  if (window.pendingDelete) window.pendingDelete();
  closeModal('confirmModal');
});

// NUEVO SISTEMA DE VERIFICACIÓN DINÁMICO
document.getElementById('verifyPinBtn').addEventListener('click', () => {
  const pin = document.getElementById('pinInput').value;
  const savedPin = localStorage.getItem('app-pin') || '1735'; 

  if (pin === savedPin) {
    closeModal('pinModal');
    if (window.pendingAuthCallback) {
      const cb = window.pendingAuthCallback;
      window.pendingAuthCallback = null;
      setTimeout(() => { cb(); }, 150);
    }
  } else {
    document.getElementById('pinError').style.display = 'block';
    document.getElementById('pinInput').value = '';
    document.getElementById('pinInput').focus();
  }
});

document.getElementById('pinInput').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') document.getElementById('verifyPinBtn').click();
});

document.getElementById('commandRunForm').addEventListener('submit', (e) => {
  e.preventDefault();
  let result = window.currentCommand.template;
  const inputs = document.querySelectorAll('.cmd-var-input');

  inputs.forEach(inp => {
      result = result.replace(/\{[^}]*\}/, inp.value);
  });

  closeModal('commandRunModal');
  document.getElementById('commandResultText').value = result;

  setTimeout(() => {
      openModal('commandResultModal');
      document.getElementById('btnCopyCommand').focus();
  }, 150);
});

document.getElementById('btnCopyCommand').addEventListener('click', () => {
  const text = document.getElementById('commandResultText').value;
  navigator.clipboard.writeText(text).then(() => {
      showToast('¡Comando copiado!');
      closeModal('commandResultModal');
      closeLauncher();
  });
});

setupTypeToggle('addType', 'addGroupUrl', 'addGroupCmd', 'addUrlLabel', 'newUrl', 'addBrowseBtn', 'newCmdTemplate');
setupTypeToggle('editType', 'editGroupUrl', 'editGroupCmd', 'editUrlLabel', 'editUrl', 'editBrowseBtn', 'editCmdTemplate');

document.getElementById('newCat').addEventListener('input', function() { 
  updateFolderDatalist(this, 'folderList'); 
  const existing = window.categories.find(c => c.name.toLowerCase() === this.value.trim().toLowerCase()); setAddIcon(existing ? existing.icon : 'bi-folder2'); renderIconPicker('iconPickerAdd', window.iconAdd, setAddIcon);
});

document.getElementById('editCat').addEventListener('input', function() { 
  updateFolderDatalist(this, 'folderListEdit'); 
  const existing = window.categories.find(c => c.name.toLowerCase() === this.value.trim().toLowerCase()); setEditIcon(existing ? existing.icon : 'bi-folder2'); renderIconPicker('iconPickerEdit', window.iconEdit, setEditIcon);
});

document.getElementById('openAddModal').addEventListener('click', () => { 
  requirePin(() => {
    document.getElementById('addForm').reset(); 
    document.getElementById('newCmdBuilder').innerHTML = ''; // Limpiamos el constructor visual
    document.querySelector('input[name="addType"][value="web"]').click(); 
    setAddIcon('bi-folder2'); renderIconPicker('iconPickerAdd', window.iconAdd, setAddIcon);
    updateFolderDatalist(document.getElementById('newCat'), 'folderList'); openModal('addModal'); 
  });
});

document.addEventListener('click', (e) => {
  const btn = e.target.closest('.close-btn');
  if (btn) {
    e.preventDefault(); e.stopPropagation();
    const dialog = btn.closest('dialog');
    if (dialog) { closeModal(dialog.id); }
  }
});

document.getElementById('addForm').addEventListener('submit', async (e) => { 
  e.preventDefault(); 
  const newCatName = document.getElementById('newCat').value.trim();
  const existingCat = window.categories.find(c => c.name.toLowerCase() === newCatName.toLowerCase());
  if(!existingCat) { window.categories.push({ id: window.crypto.randomUUID(), name: newCatName, icon: window.iconAdd }); } else { existingCat.icon = window.iconAdd; }
  
  const type = document.querySelector('input[name="addType"]:checked').value;
  const url = type === 'command' ? '' : document.getElementById('newUrl').value;
  const prefix = type === 'command' ? document.getElementById('newCmdPrefix').value.trim().toLowerCase() : '';
  
  // OBTENEMOS EL TEXTO DEL CONSTRUCTOR VISUAL
  const template = type === 'command' ? window.buildCmdTemplate('newCmdBuilder') : '';
  
  const tags = parseTags(document.getElementById('newTags').value);

  window.links.push({ 
    id: window.crypto.randomUUID(), 
    name: document.getElementById('newName').value, 
    url: url, 
    type: type, 
    prefix: prefix,
    template: template,
    tags: tags, 
    clicks: 0, 
    cat: newCatName, 
    folder: document.getElementById('newFolder').value.trim(), 
    fav: false 
  }); 

  await save(); closeModal('addModal'); buildSidebar(); if(window.currentMode === 'full') renderFull(); showToast('Elemento guardado con éxito');
});

document.getElementById('editForm').addEventListener('submit', async (e) => { 
  e.preventDefault(); 
  const id = document.getElementById('editId').value; const index = window.links.findIndex(l => String(l.id) === String(id)); 
  if(index !== -1) { 
    const editedCatName = document.getElementById('editCat').value.trim();
    const existingCat = window.categories.find(c => c.name.toLowerCase() === editedCatName.toLowerCase());
    if(!existingCat) { window.categories.push({ id: window.crypto.randomUUID(), name: editedCatName, icon: window.iconEdit }); } else { existingCat.icon = window.iconEdit; }
    
    const type = document.querySelector('input[name="editType"]:checked').value;
    const url = type === 'command' ? '' : document.getElementById('editUrl').value;
    const prefix = type === 'command' ? document.getElementById('editCmdPrefix').value.trim().toLowerCase() : '';
    
    // OBTENEMOS EL TEXTO DEL CONSTRUCTOR VISUAL
    const template = type === 'command' ? window.buildCmdTemplate('editCmdBuilder') : '';
    
    const tags = parseTags(document.getElementById('editTags').value);

    window.links[index].name = document.getElementById('editName').value; 
    window.links[index].url = url; 
    window.links[index].type = type; 
    window.links[index].prefix = prefix;
    window.links[index].template = template;
    window.links[index].tags = tags; 
    window.links[index].cat = editedCatName; 
    window.links[index].folder = document.getElementById('editFolder').value.trim(); 
    
    await save(); closeModal('editModal'); buildSidebar(); if(window.currentMode === 'full') renderFull(); showToast('Elemento actualizado');
  } 
});

document.getElementById('editAreaForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('areaEditId').value; 
  const originalName = document.getElementById('areaEditOriginalName').value;
  const newName = document.getElementById('areaInputName').value.trim();
  const cat = window.categories.find(c => String(c.id) === String(id));
  cat.name = newName; cat.icon = window.iconAreaEdit;
  if (originalName !== newName) { window.links.forEach(l => { if (l.cat === originalName) l.cat = newName; }); if (window.activeTab === originalName) window.activeTab = newName; }
  await save(); closeModal('editAreaModal'); buildSidebar(); renderFull(); showToast('Área actualizada');
});

document.getElementById('btnExport').addEventListener('click', async () => {
  requirePin(async () => {
    if(window.api) {
      isSystemDialogOpen = true; 
      const success = await window.api.exportData();
      if(success) showToast('Catálogo exportado exitosamente');
      setTimeout(() => { isSystemDialogOpen = false; qi.focus(); }, 100); 
    }
  });
});

document.getElementById('btnImport').addEventListener('click', async () => {
  requirePin(async () => {
    if(window.api) {
      isSystemDialogOpen = true; 
      const data = await window.api.importData();
      if(data && Array.isArray(data.links)) {
        window.links = data.links; window.categories = data.categories || [];
        await save(); buildSidebar(); renderFull(); showToast('Catálogo importado correctamente');
      }
      setTimeout(() => { isSystemDialogOpen = false; qi.focus(); }, 100); 
    }
  });
});

// LÓGICA DE LA TUERCA Y LA CONFIGURACIÓN
document.getElementById('btnSettings')?.addEventListener('click', () => {
  const isPinActive = localStorage.getItem('app-pin-active') !== 'false';
  
  document.getElementById('settingPinActive').checked = isPinActive;
  document.getElementById('pinConfigGroup').style.display = isPinActive ? 'block' : 'none';
  document.getElementById('settingNewPin').value = localStorage.getItem('app-pin') || '1735';
  document.getElementById('settingLang').value = localStorage.getItem('app-lang') || 'es';
  
  openModal('settingsModal');
});

document.getElementById('settingPinActive')?.addEventListener('change', (e) => {
  document.getElementById('pinConfigGroup').style.display = e.target.checked ? 'block' : 'none';
});

document.getElementById('saveSettingsBtn')?.addEventListener('click', () => {
  const isPinActive = document.getElementById('settingPinActive').checked;
  const newPin = document.getElementById('settingNewPin').value.trim();
  const lang = document.getElementById('settingLang').value;

  if (isPinActive && (!newPin || newPin.length < 4)) {
    showToast('El PIN debe tener al menos 4 dígitos.');
    document.getElementById('settingNewPin').focus();
    return;
  }

  localStorage.setItem('app-pin-active', isPinActive);
  if (isPinActive) localStorage.setItem('app-pin', newPin);
  
  const currentLang = localStorage.getItem('app-lang');
  localStorage.setItem('app-lang', lang);

  closeModal('settingsModal');
  showToast(lang === 'en' ? 'Settings saved successfully!' : '¡Configuración guardada!');

  if (currentLang !== lang && currentLang !== null) {
      setTimeout(() => location.reload(), 1000); 
  }
});


if (window.api) {
  window.api.onContextAction(async (action, id) => {
    const lnk = window.links.find(l => String(l.id) === String(id));
    if (!lnk) return;
    if (action === 'toggle-fav') {
      lnk.fav = !lnk.fav; await save(); if (window.currentMode === 'full') renderFull();
      showToast(lnk.fav ? 'Agregado a favoritos ⭐' : 'Quitado de favoritos');
    } 
    else if (action === 'edit') { openEditForm(lnk); } 
    else if (action === 'delete') {
      requirePin(() => { 
        askConfirm(`¿Eliminar este elemento?`, async () => {
          window.links = window.links.filter(l => String(l.id) !== String(id));
          await save(); buildSidebar(); renderFull(); showToast('Elemento eliminado');
        });
      });
    }
  });

  window.api.onThemeChanged((isDark) => {
    if (localStorage.getItem('core-theme')) return; 

    const root = document.documentElement; const themeIco = document.getElementById('theme-ico');
    if (isDark) { root.setAttribute('data-theme', 'dark'); themeIco.className = 'bi bi-sun-fill'; } 
    else { root.removeAttribute('data-theme'); themeIco.className = 'bi bi-moon-fill'; }
  });
  
  window.api.onLauncherClosed(() => { closeLauncher(); });
  
  window.api.onLauncherOpened(() => {
    window.lastOpenedTime = Date.now();
    window.isClosing = false;
    
    document.body.style.transition = 'none';
    document.body.style.visibility = 'visible';
    document.body.style.opacity = '1';

    const box = document.getElementById('lbox');
    if (box) {
      box.style.transition = 'none'; 
      box.classList.remove('animate-in');
      void box.offsetWidth; 
      box.style.transition = '';
      box.classList.add('animate-in'); 
    }
    
    qi.focus();
  });
}

document.addEventListener('DOMContentLoaded', async () => { 
  const savedTheme = localStorage.getItem('core-theme');
  if (savedTheme === 'dark') { document.documentElement.setAttribute('data-theme', 'dark'); document.getElementById('theme-ico').className = 'bi bi-sun-fill'; }
  else if (savedTheme === 'light') { document.documentElement.removeAttribute('data-theme'); document.getElementById('theme-ico').className = 'bi bi-moon-fill'; }

  if (window.api) {
    const data = await window.api.getLinks();
    if (Array.isArray(data)) {
      window.links = data; const uniqueCats = [...new Set(window.links.filter(l => l && l.cat).map(l => l.cat))];
      window.categories = uniqueCats.map(c => ({ id: window.crypto.randomUUID(), name: c, icon: getAutoIcon(c) }));
      await save(); 
    } else { 
      window.links = data.links || []; 
      window.categories = data.categories || []; 
    }
  }
  
  buildSidebar(); 
  document.querySelectorAll('#sb-main .sb-item').forEach(btn => { btn.addEventListener('click', () => navigateTab(btn.dataset.tab)); });
  setAppMode(window.recents && window.recents.length > 0 ? 'mini-results' : 'mini'); 
  renderMini(); renderFull(); qi.focus(); 
});