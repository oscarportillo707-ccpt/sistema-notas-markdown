// ============================================
// SISTEMA DE NOTAS MARKDOWN
// ============================================

const STORAGE_KEY = 'markdown-notes';
let currentNoteId = null;

// --------------------------------------------
// UTILIDADES DE TEXTO
// --------------------------------------------

/**
 * Extrae el título de una nota desde su contenido
 * @param {string} content - Contenido de la nota
 * @returns {string} Título derivado del contenido
 */
function deriveTitle(content) {
  if (content === '' || content === null || content === undefined) {
    return 'Sin título';
  }

  const cleanContent = content.trim();

  if (cleanContent === '') {
    return 'Sin título';
  }

  let firstLine = '';
  let foundNewLine = false;

  for (let i = 0; i < cleanContent.length; i = i + 1) {
    const char = cleanContent[i];

    if (char === '\n') {
      foundNewLine = true;
      break;
    }

    firstLine = firstLine + char;
  }

  if (firstLine.trim() === '') {
    return 'Sin título';
  }

  if (firstLine.length > 50) {
    firstLine = firstLine.slice(0, 50) + '...';
  }

  return firstLine.trim();
}

/**
 * Extrae un resumen corto del contenido de la nota
 * @param {string} content - Contenido de la nota
 * @param {number} maxLen - Longitud máxima del resumen (opcional)
 * @returns {string} Resumen del contenido
 */
function deriveExcerpt(content, maxLen) {
  if (content === '' || content === null || content === undefined) {
    return '';
  }

  let maxLength = maxLen;
  if (maxLength === undefined || maxLength === null) {
    maxLength = 100;
  }

  const cleanContent = content.trim();

  if (cleanContent.length <= maxLength) {
    return cleanContent;
  }

  const excerpt = cleanContent.slice(0, maxLength) + '...';

  return excerpt;
}

// --------------------------------------------
// GENERACIÓN DE ID ÚNICO
// --------------------------------------------

/**
 * Genera un ID único basado en la fecha actual
 * @returns {number} Timestamp en milisegundos desde 1970
 */
function generateId() {
  const timestamp = Date.now();
  return timestamp;
}

// --------------------------------------------
// FUNCIONES CRUD DE NOTAS
// --------------------------------------------

/**
 * Crea un objeto de nota con el contenido proporcionado
 * @param {string} content - Contenido de la nota
 * @param {string} title - Título de la nota (opcional)
 * @returns {Object|null} Objeto de nota o null si hay error
 */
function createNote(content, title) {
  const trimmedContent = content.trim();

  if (trimmedContent === '') {
    return null;
  }

  const noteId = generateId();

  const currentTime = Date.now();

  let noteTitle = title;
  if (noteTitle === undefined || noteTitle === null || noteTitle === '') {
    noteTitle = deriveTitle(content);
  }

  const noteExcerpt = deriveExcerpt(content, 100);

  const note = {
    id: noteId,
    content: content,
    title: noteTitle,
    excerpt: noteExcerpt,
    createdAt: currentTime,
    updatedAt: currentTime,
    favorite: false,
  };

  return note;
}

/**
 * Garda las notas en LocalStorage
 * @param {Array} notes - Array de notas a guardar
 */
function saveToStorage(notes) {
  if (notes === undefined || notes === null) {
    console.error('No se pueden guardar notas: Datos inválidos');
    return;
  }
  const notesJSON = JSON.stringify(notes);
  localStorage.setItem(STORAGE_KEY, notesJSON);
}

/**
 * Carga las notas desde localStorage
 * @returns {Array} Array de notas o array vacío si no hay datos
 */
function loadFromStorage() {
  const notesJSON = localStorage.getItem(STORAGE_KEY);

  if (notesJSON === null || notesJSON === undefined) {
    return [];
  }

  let notes = [];

  try {
    const parsedNotes = JSON.parse(notesJSON);

    if (Array.isArray(parsedNotes)) {
      notes = parsedNotes;
    }
  } catch (error) {
    console.error('Datos corruptos en localStorage, se ignoran:', error);
  }

  return notes;
}

/**
 * Crea un store que persiste automáticamente en localStorage
 * @returns {Object} Store con métodos para gestionar notas
 */
function createPersistentNotesStore() {
  let notes = loadFromStorage();

  /**
   * Agrega una nueva nota y la persiste en localStorage
   * @param {string} content - Contenido de la nota
   * @param {string} [title] - Título opcional de la nota
   * @returns {Object} Resultado de la operación
   */
  function addNote(content, title) {
    if (content === undefined || content === null || content.trim() === '') {
      return { success: false, message: 'El contenido no puede estar vacío' };
    }

    const newNote = createNote(content, title);

    if (newNote === null) {
      return { success: false, message: 'Error al crear la nota' };
    }

    notes.push(newNote);
    saveToStorage(notes);

    return { success: true, note: newNote };
  }

  /**
   * Obtiene todas las notas
   * @returns {Array} Copia del array de notas
   */
  function getAllNotes() {
    const notesCopy = notes.map(function (note) {
      return { ...note };
    });

    return notesCopy;
  }

  /**
   * Obtiene una nota por su ID
   * @param {number} noteId - ID de la nota a buscar
   * @returns {Object|null} Nota encontrada o null si no existe
   */
  function getNoteById(noteId) {
    const foundNote = notes.find(function (note) {
      return note.id === noteId;
    });

    if (foundNote === undefined) {
      return null;
    }

    return { ...foundNote };
  }

  /**
   * Actualiza una nota existente
   * @param {number} noteId - ID de la nota a actualizar
   * @param {Object} updates - Campos a actualizar
   * @param {string} [updates.content] - Nuevo contenido
   * @param {string} [updates.title] - Nuevo título
   * @param {boolean} [updates.favorite] - Estado de favorito
   * @returns {Object} Resultado de la operación
   */
  function updateNote(noteId, updates) {
    if (noteId === undefined || noteId === null) {
      return { success: false, message: 'ID inválido' };
    }

    const noteToUpdate = notes.find(function (note) {
      return note.id === noteId;
    });

    if (noteToUpdate === undefined) {
      return { success: false, message: 'Nota no encontrada' };
    }

    if (updates.content !== undefined) {
      const trimmedContent = updates.content.trim();

      if (trimmedContent === '') {
        return { success: false, message: 'El contenido no puede estar vacío' };
      }

      noteToUpdate.content = updates.content;
      noteToUpdate.title = deriveTitle(updates.content);
      noteToUpdate.excerpt = deriveExcerpt(updates.content, 100);
    }

    if (updates.title !== undefined && updates.title !== '') {
      noteToUpdate.title = updates.title;
    }

    if (updates.favorite !== undefined) {
      noteToUpdate.favorite = updates.favorite;
    }

    noteToUpdate.updatedAt = Date.now();
    saveToStorage(notes);

    return { success: true, note: { ...noteToUpdate } };
  }

  /**
   * Elimina una nota por su ID
   * @param {number} noteId - ID de la nota a eliminar
   * @returns {Object} Resultado de la operación
   */
  function deleteNote(noteId) {
    if (noteId === undefined || noteId === null) {
      return { success: false, message: 'ID inválido' };
    }

    const initialLength = notes.length;

    notes = notes.filter(function (note) {
      return note.id !== noteId;
    });

    if (notes.length === initialLength) {
      return { success: false, message: 'Nota no encontrada' };
    }

    saveToStorage(notes);

    return { success: true, message: 'Nota eliminada exitosamente' };
  }

  /**
   * Busca notas por texto en título o contenido
   * @param {string} query - Texto a buscar
   * @returns {Array} Notas que coinciden con la búsqueda
   */
  function searchNotes(query) {
    if (query === undefined || query === null || query.trim() === '') {
      return [];
    }

    const normalizedQuery = query.toLowerCase().trim();

    const results = notes.filter(function (note) {
      const normalizedTitle = note.title.toLowerCase();
      const normalizedContent = note.content.toLowerCase();

      const matchesTitle = normalizedTitle.includes(normalizedQuery);
      const matchesContent = normalizedContent.includes(normalizedQuery);

      return matchesTitle || matchesContent;
    });

    return results.map(function (note) {
      return { ...note };
    });
  }

  /**
   * Obtiene las notas ordenadas por fecha de actualización
   * @returns {Array} Notas ordenadas de más reciente a más antigua
   */
  function getNotesOrderedByDate() {
    const notesCopy = notes.map(function (note) {
      return { ...note };
    });

    notesCopy.sort(function (a, b) {
      return b.updatedAt - a.updatedAt;
    });

    return notesCopy;
  }

  /**
   * Obtiene las notas marcadas como favoritas
   * @returns {Array} Notas favoritas
   */
  function getFavoriteNotes() {
    const favorites = notes.filter(function (note) {
      return note.favorite === true;
    });

    return favorites.map(function (note) {
      return { ...note };
    });
  }

  /**
   * Obtiene el número total de notas
   * @returns {number} Cantidad de notas
   */
  function getNotesCount() {
    return notes.length;
  }

  return {
    addNote: addNote,
    getAllNotes: getAllNotes,
    getNoteById: getNoteById,
    updateNote: updateNote,
    deleteNote: deleteNote,
    searchNotes: searchNotes,
    getNotesOrderedByDate: getNotesOrderedByDate,
    getFavoriteNotes: getFavoriteNotes,
    getNotesCount: getNotesCount,
  };
}

/**
 * Muestra el editor y el preview
 */
function showEditorAndPreview() {
  const editorSection = document.querySelector('#editor-section');
  const previewSection = document.querySelector('#preview-section');

  editorSection.style.display = 'flex';
  previewSection.style.display = 'flex';
}

/**
 * Oculta el editor y el preview
 */
function hideEditorAndPreview() {
  const editorSection = document.querySelector('#editor-section');
  const previewSection = document.querySelector('#preview-section');

  editorSection.style.display = 'none';
  previewSection.style.display = 'none';
}

// --------------------------------------------
// UTILIDADES DE ANIMACIÓN
// --------------------------------------------

/**
 * Indica si el usuario prefiere reducir el movimiento
 * @returns {boolean}
 */
function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Agrega una clase de animación y la quita al terminar,
 * reiniciando la animación si ya estaba activa
 * @param {HTMLElement} element - Elemento a animar
 * @param {string} className - Clase CSS con la animación
 * @param {number} duration - Duración en ms antes de quitar la clase
 */
function triggerAnimation(element, className, duration) {
  if (element === null || element === undefined) {
    return;
  }

  element.classList.remove(className);
  // Forzar reflow para que la animación se reinicie
  void element.offsetWidth;
  element.classList.add(className);

  setTimeout(() => {
    element.classList.remove(className);
  }, duration);
}

/**
 * Destello del fondo animado
 * @param {'success'|'danger'} type - Tipo de destello
 */
function flashBackground(type) {
  triggerAnimation(document.body, 'flash-' + type, 1200);
}

/**
 * Renderiza la lista de notas en el DOM
 * @param {Array} notes - Array de notas a renderizar
 * @param {Object} [options] - Opciones de render
 * @param {boolean} [options.stagger] - Animar la entrada escalonada de las notas
 */
function renderNoteList(notes, options) {
  const noteListContainer = document.querySelector('#note-list');
  const stagger = options !== undefined && options.stagger === true;

  noteListContainer.innerHTML = '';

  if (notes.length === 0) {
    const emptyMessage = document.createElement('p');
    emptyMessage.textContent = 'No hay notas. Crea tu primera nota.';
    emptyMessage.className = 'empty-message';
    noteListContainer.append(emptyMessage);
    return;
  }

  notes.forEach(function (note, index) {
    const noteItem = document.createElement('div');
    noteItem.className = 'note-item';
    noteItem.dataset.id = note.id;

    if (currentNoteId === note.id) {
      noteItem.classList.add('active');
    }

    if (stagger) {
      noteItem.classList.add('enter');
      noteItem.style.setProperty('--i', index);
    }

    const noteTitle = document.createElement('h3');
    noteTitle.textContent = note.title;

    const noteExcerpt = document.createElement('p');
    noteExcerpt.textContent = note.excerpt;
    noteExcerpt.className = 'note-excerpt';

    const noteDate = document.createElement('small');
    const date = new Date(note.updatedAt);
    noteDate.textContent = date.toLocaleDateString();
    noteDate.className = 'note-date';

    noteItem.append(noteTitle);
    noteItem.append(noteExcerpt);
    noteItem.append(noteDate);

    noteListContainer.append(noteItem);
  });
}

/**
 * Renderiza el editor con el contenido de una nota
 * @param {Object|null} note - Nota a renderizar o null para editor vacío
 */
function renderEditor(note) {
  const editorTextarea = document.querySelector('#editor-textarea');

  if (note !== null && note !== undefined) {
    showEditorAndPreview();
    editorTextarea.value = note.content;
    currentNoteId = note.id;
  } else {
    showEditorAndPreview();
    editorTextarea.value = '';
    currentNoteId = null;
  }

  renderPreview(editorTextarea.value);
}

/**
 * Función para hacer render del Markdown
 * @param {String} content - El contenido de l anota
 */
function renderMarkdown(content) {
  if (typeof window.markdownit != 'undefined') {
    const md = window.markdownit();
    return md.render(content);
  }
}

/**
 * Renderiza el preview del contenido Markdown
 * @param {string} content - Contenido Markdown a renderizar
 */
function renderPreview(content) {
  const previewContainer = document.querySelector('#preview-container');

  previewContainer.innerHTML = '';

  if (content === '' || content === null || content === undefined) {
    const emptyMessage = document.createElement('p');
    emptyMessage.textContent = 'El preview aparecerá aquí...';
    emptyMessage.className = 'preview-empty';
    previewContainer.append(emptyMessage);
    return;
  }

  // Si markdown-it está disponible, se usa para el render completo
  const html = renderMarkdown(content);
  if (html !== undefined) {
    previewContainer.innerHTML = html;
    return;
  }

  // Si no, se usa el render básico línea por línea
  const lines = content.split('\n');

  lines.forEach(function (line) {
    if (line.startsWith('# ')) {
      const heading = document.createElement('h1');
      heading.textContent = line.slice(2);
      previewContainer.append(heading);
    } else if (line.startsWith('## ')) {
      const heading = document.createElement('h2');
      heading.textContent = line.slice(3);
      previewContainer.append(heading);
    } else if (line.startsWith('### ')) {
      const heading = document.createElement('h3');
      heading.textContent = line.slice(4);
      previewContainer.append(heading);
    } else if (line.startsWith('- ')) {
      const listItem = document.createElement('li');
      listItem.textContent = line.slice(2);
      previewContainer.append(listItem);
    } else if (line.trim() === '') {
      const br = document.createElement('br');
      previewContainer.append(br);
    }
  });
}

/**
 * Muestra un mensaje de error o éxito
 * @param {string} message - Mensaje a mostrar
 * @param {boolean} isError - true si es error, false si es éxito
 */
let messageTimeoutId = null;

function showMessage(message, isError) {
  const messageContainer = document.querySelector('#message-container');

  // Reinicia la animación del toast si ya había un mensaje visible
  messageContainer.className = 'message';
  void messageContainer.offsetWidth;

  messageContainer.textContent = message;

  if (isError === true) {
    messageContainer.className = 'message error';
  } else {
    messageContainer.className = 'message success';
  }

  // Evita que un timeout anterior borre el mensaje nuevo
  if (messageTimeoutId !== null) {
    clearTimeout(messageTimeoutId);
  }

  messageTimeoutId = setTimeout(() => {
    messageContainer.textContent = '';
    messageContainer.className = 'message';
    messageTimeoutId = null;
  }, 3000);
}

/**
 * Descarga todas las notas como archivo JSON
 * @param {Object} store - Store de notas
 */
function exportNotes(store) {
  const notes = store.getAllNotes();

  if (notes.length === 0) {
    showMessage('No hay notas para exportar', true);
    return;
  }

  const json = JSON.stringify(notes, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = 'notas-markdown.json';
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  showMessage('Notas exportadas (' + notes.length + ')', false);
}

/**
 * Marca visualmente una nota recién guardada en la lista
 * @param {number} noteId - ID de la nota guardada
 */
function highlightSavedNote(noteId) {
  const noteItem = document.querySelector('.note-item[data-id="' + noteId + '"]');
  triggerAnimation(noteItem, 'just-saved', 1100);
  triggerAnimation(document.querySelector('#editor-section'), 'saved-flash', 1000);
  flashBackground('success');
}

/**
 * Inicitaliza todos los events listeners de la aplicación
 * @param {Object} store - Store de notas
 */
function initializeEventLIsteners(store) {
  const newNoteButton = document.querySelector('#new-note-button');

  newNoteButton.addEventListener('click', () => {
    renderEditor(null);
  });

  const saveNoteButton = document.querySelector('#save-note-button');

  saveNoteButton.addEventListener('click', () => {
    const editorTextArea = document.querySelector('#editor-textarea');
    const content = editorTextArea.value;

    if (content.trim() === '') {
      showMessage('El contenido no puede estar vacío', true);
      return;
    }

    if (currentNoteId !== null) {
      const result = store.updateNote(currentNoteId, { content: content });

      if (result.success === true) {
        showMessage('Nota actualizada exitosamente', false);
        const notes = store.getNotesOrderedByDate();
        renderNoteList(notes);
        highlightSavedNote(currentNoteId);
      } else {
        showMessage(result.message, true);
      }
    } else {
      const result = store.addNote(content);

      if (result.success === true) {
        showMessage('Nota creada exitosamente', false);
        currentNoteId = result.note.id;
        const notes = store.getNotesOrderedByDate();
        renderNoteList(notes);
        highlightSavedNote(currentNoteId);
      } else {
        showMessage(result.message, true);
      }
    }
  });

  const deleteNoteButton = document.querySelector('#delete-note-button');

  deleteNoteButton.addEventListener('click', () => {
    if (currentNoteId === null) {
      showMessage('No hay una nota seleccionada para eliminar', true);
      return;
    }

    const confirmed = confirm('¿Estás seguro de eliminar esta nota?');

    if (confirmed !== true) {
      return;
    }

    const noteIdToDelete = currentNoteId;

    const finishDelete = () => {
      const result = store.deleteNote(noteIdToDelete);

      if (result.success === true) {
        showMessage('Nota eliminada exitosamente', false);
        hideEditorAndPreview();
        currentNoteId = null;
        const notes = store.getNotesOrderedByDate();
        renderNoteList(notes);
      } else {
        showMessage(result.message, true);
      }
    };

    flashBackground('danger');

    // Anima la tarjeta saliendo antes de quitarla del DOM
    const noteItem = document.querySelector('.note-item[data-id="' + noteIdToDelete + '"]');

    if (noteItem !== null && !prefersReducedMotion()) {
      noteItem.classList.add('removing');
      setTimeout(finishDelete, 500);
    } else {
      finishDelete();
    }
  });

  const exportNotesButton = document.querySelector('#export-notes-button');

  exportNotesButton.addEventListener('click', () => {
    exportNotes(store);
  });

  // Atajo de teclado: Ctrl+S / Cmd+S para guardar
  document.addEventListener('keydown', (event) => {
    const isSaveShortcut = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's';
    const editorVisible = document.querySelector('#editor-section').style.display !== 'none';

    if (isSaveShortcut && editorVisible) {
      event.preventDefault();
      saveNoteButton.click();
    }
  });

  const editorTextarea = document.querySelector('#editor-textarea');
  editorTextarea.addEventListener('input', () => {
    const content = editorTextarea.value;
    renderPreview(content);
  });

  const noteListContainer = document.querySelector('#note-list');

  noteListContainer.addEventListener('click', (event) => {
    const noteItem = event.target.closest('.note-item');

    if (noteItem != null) {
      const noteId = Number(noteItem.dataset.id);
      const note = store.getNoteById(noteId);

      if (note !== null) {
        renderEditor(note);

        // Solo cambia la clase activa (sin volver a renderizar la lista)
        const previousActive = noteListContainer.querySelector('.note-item.active');
        if (previousActive !== null) {
          previousActive.classList.remove('active');
        }
        noteItem.classList.add('active');
      }
    }
  });
}

/**
 * Función principal que inicializa la aplicación
 */
function initialzeApp() {
  const store = createPersistentNotesStore();
  const notes = store.getNotesOrderedByDate();
  renderNoteList(notes, { stagger: true });

  hideEditorAndPreview();

  initializeEventLIsteners(store);

  console.log('Aplicación inicializada correctamente');
  console.log('Total de notas cargadas:', store.getNotesCount());
}

document.addEventListener('DOMContentLoaded', () => {
  initialzeApp();
});