import React, { useState, useEffect, useRef } from 'react';
import Header from './components/Header';
import ProjectCards from './components/ProjectCards';
import ReportsView from './components/ReportsView';
import SettingsView from './components/SettingsView';
import ProjectModal from './components/ProjectModal';
import ProjectTargetModal from './components/ProjectTargetModal';
import ManualEntryModal from './components/ManualEntryModal';

import { 
  getStoredProjects, 
  getStoredEntries, 
  saveProject, 
  deleteProject, 
  reorderProjects,
  addTimeEntry, 
  updateTimeEntry,
  deleteTimeEntry, 
  getActiveTimer, 
  saveActiveTimer, 
  getSettings 
} from './utils/storage';
import { syncWithGitHub } from './utils/githubSync';
import { formatTimer, toPersianDigits } from './utils/jalali';

export default function App() {
  const [activeTab, setActiveTab] = useState('projects'); // 'projects' | 'reports' | 'settings'
  const [projects, setProjects] = useState(getStoredProjects());
  const [entries, setEntries] = useState(getStoredEntries());
  const [activeTimer, setActiveTimer] = useState(getActiveTimer());
  
  // Modals
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);
  const [projectToEdit, setProjectToEdit] = useState(null);
  const [targetModalProject, setTargetModalProject] = useState(null);
  const [isManualEntryOpen, setIsManualEntryOpen] = useState(false);
  const [manualEntryProjectId, setManualEntryProjectId] = useState(null);

  // Sync state
  const [settings, setSettings] = useState(getSettings());
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState(null);
  const isSyncingRef = useRef(false);
  const lastAutoSyncRef = useRef(0);

  // Update document title with timer if running
  useEffect(() => {
    if (!activeTimer) {
      document.title = 'زمانگیر | مدیریت و ثبت زمان';
      return;
    }

    const interval = setInterval(() => {
      const now = Date.now();
      const start = new Date(activeTimer.startTime).getTime();
      const diffSec = Math.max(0, Math.floor((now - start) / 1000));
      const proj = projects.find(p => p.id === activeTimer.projectId);
      document.title = `(${toPersianDigits(formatTimer(diffSec))}) ${proj?.title || 'زمانگیر'}`;
    }, 1000);

    return () => clearInterval(interval);
  }, [activeTimer, projects]);

  // Sync handler
  const triggerSync = async (userInitiated = true, silent = false) => {
    if (isSyncingRef.current) return;
    isSyncingRef.current = true;
    if (!silent) {
      setIsSyncing(true);
      setSyncStatus(null);
    }
    try {
      const result = await syncWithGitHub();
      if (!silent || result.success) {
        setSyncStatus(result);
      }
      if (result.success) {
        // Refresh local data
        setProjects(getStoredProjects());
        setEntries(getStoredEntries());
        setSettings(getSettings());
      }
    } catch (err) {
      if (!silent) {
        setSyncStatus({ success: false, message: 'خطا در ارتباط با گیت‌هاب: ' + err.message });
      }
    } finally {
      isSyncingRef.current = false;
      if (!silent) {
        setIsSyncing(false);
      }
    }
  };

  const triggerSyncRef = useRef(triggerSync);
  triggerSyncRef.current = triggerSync;

  // Auto-Sync on mount, focus, visibility change, reconnect, and periodic polling (every 20s)
  useEffect(() => {
    const runAutoSync = (minIntervalMs = 5000, silent = true) => {
      const s = getSettings();
      if (!s.githubToken || !s.githubRepo || !navigator.onLine) return;
      const now = Date.now();
      if (now - lastAutoSyncRef.current < minIntervalMs) return;
      lastAutoSyncRef.current = now;
      triggerSyncRef.current(false, silent);
    };

    // Initial sync on load (non-silent so user sees initial sync badge)
    runAutoSync(0, false);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        runAutoSync(5000, true);
      }
    };

    const handleOnline = () => {
      runAutoSync(2000, true);
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);
    window.addEventListener('online', handleOnline);

    // Poll every 20 seconds while app is open and visible
    const pollInterval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        runAutoSync(18000, true);
      }
    }, 20000);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      window.removeEventListener('online', handleOnline);
      clearInterval(pollInterval);
    };
  }, []);

  // Timer controls - direct start & stop without popups
  const handleStartTimer = (projectId) => {
    // If another timer is running, finish and save it first
    if (activeTimer) {
      if (activeTimer.projectId === projectId) return;

      const endTime = new Date();
      const startTime = new Date(activeTimer.startTime);
      const durationMinutes = Math.max(1, Math.round((endTime.getTime() - startTime.getTime()) / 60000));

      const prevEntry = {
        projectId: activeTimer.projectId,
        startTime: activeTimer.startTime,
        endTime: endTime.toISOString(),
        durationMinutes,
        manual: false,
        note: activeTimer.note || '',
        createdAt: new Date().toISOString()
      };

      const updatedEntries = addTimeEntry(prevEntry);
      setEntries(updatedEntries);
    }

    const newTimer = {
      projectId,
      startTime: new Date().toISOString(),
      note: ''
    };
    saveActiveTimer(newTimer);
    setActiveTimer(newTimer);

    if (settings.githubToken && settings.githubRepo && navigator.onLine) {
      triggerSync(false);
    }
  };

  const handleStopTimer = () => {
    if (!activeTimer) return;

    const endTime = new Date();
    const startTime = new Date(activeTimer.startTime);
    const durationMinutes = Math.max(1, Math.round((endTime.getTime() - startTime.getTime()) / 60000));

    const newEntry = {
      projectId: activeTimer.projectId,
      startTime: activeTimer.startTime,
      endTime: endTime.toISOString(),
      durationMinutes,
      manual: false,
      note: activeTimer.note || '',
      createdAt: new Date().toISOString()
    };

    const updatedEntries = addTimeEntry(newEntry);
    setEntries(updatedEntries);
    saveActiveTimer(null);
    setActiveTimer(null);

    // Auto sync after completing a session if online
    if (settings.githubToken && settings.githubRepo && navigator.onLine) {
      triggerSync(false);
    }
  };

  // Manual entry handler
  const handleOpenManualEntry = (projectId = null) => {
    setManualEntryProjectId(projectId || projects[0]?.id || '');
    setIsManualEntryOpen(true);
  };

  // Project CRUD
  const handleSaveProject = (projData) => {
    const updated = saveProject(projData);
    setProjects(updated);
    if (settings.githubToken && settings.githubRepo && navigator.onLine) {
      triggerSync(false);
    }
  };

  const handleReorderProjects = (reorderedProjects) => {
    const updated = reorderProjects(reorderedProjects);
    setProjects(updated);
    if (settings.githubToken && settings.githubRepo && navigator.onLine) {
      triggerSync(false);
    }
  };

  const handleDeleteProject = (projId) => {
    const proj = projects.find(p => p.id === projId);
    if (!window.confirm(`آیا از حذف پروژه «${proj?.title || ''}» اطمینان دارید؟`)) {
      return;
    }
    const updated = deleteProject(projId);
    setProjects(updated);
    if (activeTimer?.projectId === projId) {
      saveActiveTimer(null);
      setActiveTimer(null);
    }
    if (settings.githubToken && settings.githubRepo && navigator.onLine) {
      triggerSync(false);
    }
  };

  // Entry CRUD
  const handleSaveManualEntry = (entryData) => {
    const updated = addTimeEntry(entryData);
    setEntries(updated);
    if (settings.githubToken && settings.githubRepo && navigator.onLine) {
      triggerSync(false);
    }
  };

  const handleUpdateEntryNote = (entryId, newNote) => {
    const entry = entries.find(e => e.id === entryId);
    if (!entry || (entry.note || '') === (newNote || '')) return;
    const updated = updateTimeEntry({ ...entry, note: newNote });
    setEntries(updated);
    if (settings.githubToken && settings.githubRepo && navigator.onLine) {
      triggerSync(false);
    }
  };

  const handleDeleteEntry = (entryId) => {
    if (!window.confirm('آیا از حذف این رکورد زمانی اطمینان دارید؟')) return;
    const updated = deleteTimeEntry(entryId);
    setEntries(updated);
    if (settings.githubToken && settings.githubRepo && navigator.onLine) {
      triggerSync(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100">
      
      {/* Sticky Header with embedded mini-timer */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onSync={() => triggerSync(true)}
        isSyncing={isSyncing}
        syncStatus={syncStatus}
        settings={settings}
        activeTimer={activeTimer}
        projects={projects}
        onRequestStopTimer={handleStopTimer}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
        
        {/* Tab 1: Projects View */}
        {activeTab === 'projects' && (
          <ProjectCards
            projects={projects}
            activeTimer={activeTimer}
            onStartTimer={handleStartTimer}
            onRequestStopTimer={handleStopTimer}
            onOpenManualEntry={handleOpenManualEntry}
            onReorderProjects={handleReorderProjects}
            onEditProject={(proj) => {
              setProjectToEdit(proj);
              setIsProjectModalOpen(true);
            }}
            onEditProjectTarget={(proj) => {
              setTargetModalProject(proj);
            }}
            onDeleteProject={handleDeleteProject}
            onOpenNewProjectModal={() => {
              setProjectToEdit(null);
              setIsProjectModalOpen(true);
            }}
          />
        )}

        {/* Tab 2: Reports (Daily, Weekly, Monthly) */}
        {activeTab === 'reports' && (
          <ReportsView
            projects={projects}
            entries={entries}
            onDeleteEntry={handleDeleteEntry}
            onUpdateEntryNote={handleUpdateEntryNote}
            onSaveProject={handleSaveProject}
          />
        )}

        {/* Tab 3: Settings & GitHub Sync */}
        {activeTab === 'settings' && (
          <SettingsView
            onSync={() => triggerSync(true)}
            isSyncing={isSyncing}
            syncStatus={syncStatus}
          />
        )}

      </main>

      {/* Modals */}
      <ProjectModal
        isOpen={isProjectModalOpen}
        onClose={() => {
          setIsProjectModalOpen(false);
          setProjectToEdit(null);
        }}
        onSave={handleSaveProject}
        projectToEdit={projectToEdit}
      />

      <ProjectTargetModal
        isOpen={Boolean(targetModalProject)}
        onClose={() => setTargetModalProject(null)}
        onSave={handleSaveProject}
        project={targetModalProject}
      />

      <ManualEntryModal
        isOpen={isManualEntryOpen}
        onClose={() => {
          setIsManualEntryOpen(false);
          setManualEntryProjectId(null);
        }}
        projects={projects}
        defaultProjectId={manualEntryProjectId || projects[0]?.id}
        onSaveEntry={handleSaveManualEntry}
      />

      {/* Footer */}
      <footer className="border-t border-slate-900 py-4 text-center text-xs text-slate-500">
        زمانگیر &bull; ثبت هوشمند و امن زمان &bull; نگارش ۱۱
      </footer>

    </div>
  );
}
