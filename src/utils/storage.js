// Local Storage and Data Layer with Conflict-Free Merging for Sync

const STORAGE_KEYS = {
  PROJECTS: 'zamangir_projects',
  ENTRIES: 'zamangir_entries',
  SETTINGS: 'zamangir_settings',
  ACTIVE_TIMER: 'zamangir_active_timer'
};

// Generate UUID for records
export function generateId() {
  return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);
}

// Default Projects if first run
const DEFAULT_PROJECTS = [
  {
    id: 'proj_dev',
    title: 'برنامه‌نویسی و توسعه',
    color: '#10b981', // Emerald
    description: 'کارهای فنی و کدنویسی',
    order: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isDeleted: false
  },
  {
    id: 'proj_study',
    title: 'مطالعه و یادگیری',
    color: '#3b82f6', // Blue
    description: 'کتاب، مقالات و دوره‌ها',
    order: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isDeleted: false
  },
  {
    id: 'proj_general',
    title: 'کارهای عمومی و اداری',
    color: '#8b5cf6', // Violet
    description: 'جلسات، ایمیل‌ها و پیگیری‌ها',
    order: 2,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isDeleted: false
  }
];

export function getStoredProjects() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROJECTS);
    if (!raw) {
      saveProjects(DEFAULT_PROJECTS);
      return DEFAULT_PROJECTS;
    }
    const projects = JSON.parse(raw);
    if (!Array.isArray(projects)) return DEFAULT_PROJECTS;
    return projects
      .filter(p => !p.isDeleted)
      .sort((a, b) => (a.order ?? 9999) - (b.order ?? 9999));
  } catch (err) {
    console.error('Error reading projects:', err);
    return DEFAULT_PROJECTS;
  }
}

export function getAllProjectsWithDeleted() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PROJECTS);
    return raw ? JSON.parse(raw) : DEFAULT_PROJECTS;
  } catch {
    return DEFAULT_PROJECTS;
  }
}

export function saveProjects(projects) {
  try {
    localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects));
  } catch (err) {
    console.error('Error saving projects:', err);
  }
}

export function saveProject(project) {
  const all = getAllProjectsWithDeleted();
  const now = new Date().toISOString();
  const existingIdx = all.findIndex(p => p.id === project.id);

  if (existingIdx >= 0) {
    all[existingIdx] = {
      ...all[existingIdx],
      ...project,
      updatedAt: now
    };
  } else {
    const maxOrder = all.reduce((max, p) => Math.max(max, p.order ?? -1), -1);
    all.push({
      ...project,
      id: project.id || generateId(),
      order: maxOrder + 1,
      createdAt: now,
      updatedAt: now,
      isDeleted: false
    });
  }
  saveProjects(all);
  return getStoredProjects();
}

export function reorderProjects(orderedProjects) {
  const all = getAllProjectsWithDeleted();
  const now = new Date().toISOString();

  const orderMap = new Map();
  orderedProjects.forEach((p, idx) => {
    orderMap.set(p.id, idx);
  });

  const updatedAll = all.map(p => {
    if (orderMap.has(p.id)) {
      return { ...p, order: orderMap.get(p.id), updatedAt: now };
    }
    return p;
  });

  saveProjects(updatedAll);
  return getStoredProjects();
}

export function deleteProject(projectId) {
  const all = getAllProjectsWithDeleted();
  const now = new Date().toISOString();
  const updated = all.map(p => {
    if (p.id === projectId) {
      return { ...p, isDeleted: true, updatedAt: now };
    }
    return p;
  });
  saveProjects(updated);
  return getStoredProjects();
}

// ----------------- TIME ENTRIES -----------------

export function getStoredEntries() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ENTRIES);
    if (!raw) return [];
    const entries = JSON.parse(raw);
    if (!Array.isArray(entries)) return [];
    return entries
      .filter(e => !e.isDeleted)
      .sort((a, b) => {
        const timeA = new Date((!a.manual && a.endTime) || a.startTime || a.createdAt || 0).getTime();
        const timeB = new Date((!b.manual && b.endTime) || b.startTime || b.createdAt || 0).getTime();
        return timeB - timeA;
      });
  } catch (err) {
    console.error('Error reading entries:', err);
    return [];
  }
}

export function getAllEntriesWithDeleted() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ENTRIES);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveEntries(entries) {
  try {
    localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(entries));
  } catch (err) {
    console.error('Error saving entries:', err);
  }
}

export function addTimeEntry(entry) {
  const all = getAllEntriesWithDeleted();
  const now = new Date().toISOString();
  const newEntry = {
    ...entry,
    id: entry.id || generateId(),
    createdAt: now,
    updatedAt: now,
    isDeleted: false
  };
  all.unshift(newEntry);
  saveEntries(all);
  return getStoredEntries();
}

export function updateTimeEntry(entry) {
  const all = getAllEntriesWithDeleted();
  const now = new Date().toISOString();
  const idx = all.findIndex(e => e.id === entry.id);
  if (idx >= 0) {
    all[idx] = { ...all[idx], ...entry, updatedAt: now };
    saveEntries(all);
  }
  return getStoredEntries();
}

export function deleteTimeEntry(entryId) {
  const all = getAllEntriesWithDeleted();
  const now = new Date().toISOString();
  const updated = all.map(e => {
    if (e.id === entryId) {
      return { ...e, isDeleted: true, updatedAt: now };
    }
    return e;
  });
  saveEntries(updated);
  return getStoredEntries();
}

// ----------------- ACTIVE TIMER -----------------

export function getActiveTimer() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ACTIVE_TIMER);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveActiveTimer(timer) {
  if (!timer) {
    localStorage.removeItem(STORAGE_KEYS.ACTIVE_TIMER);
  } else {
    localStorage.setItem(STORAGE_KEYS.ACTIVE_TIMER, JSON.stringify(timer));
  }
}

// ----------------- SETTINGS & SYNC -----------------

export function getSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    return raw ? JSON.parse(raw) : {
      githubToken: '',
      githubRepo: '', // e.g. "username/zamangir-data"
      githubBranch: 'main',
      lastSync: null,
      autoSync: true
    };
  } catch {
    return { githubToken: '', githubRepo: '', githubBranch: 'main', lastSync: null, autoSync: true };
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch (err) {
    console.error('Error saving settings:', err);
  }
}

/**
 * Merge two lists of items by ID based on latest updatedAt
 */
export function mergeItems(localList, remoteList) {
  const map = new Map();

  for (const item of localList) {
    map.set(item.id, item);
  }

  for (const remoteItem of remoteList) {
    const local = map.get(remoteItem.id);
    if (!local) {
      map.set(remoteItem.id, remoteItem);
    } else {
      const localTime = new Date(local.updatedAt || 0).getTime();
      const remoteTime = new Date(remoteItem.updatedAt || 0).getTime();
      if (remoteTime > localTime) {
        map.set(remoteItem.id, remoteItem);
      }
    }
  }

  return Array.from(map.values());
}
