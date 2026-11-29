import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import ProjectCards from './components/ProjectCards';
import ReportsView from './components/ReportsView';
import SettingsView from './components/SettingsView';
import ProjectModal from './components/ProjectModal';
import ManualEntryModal from './components/ManualEntryModal';
import StopTimerModal from './components/StopTimerModal';

import { 
  getStoredProjects, 
  getStoredEntries, 
  saveProject, 
  deleteProject, 
  addTimeEntry, 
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
  const [isManualEntryOpen, setIsManualEntryOpen] = useState(false);
  const [manualEntryProjectId, setManualEntryProjectId] = useState(null);
  
  // Stop Timer Modal State
  const [isStopModalOpen, setIsStopModalOpen] = useState(false);
  const [pendingProjectIdToStart, setPendingProjectIdToStart] = useState(null);

  // Sync state
  const [settings, setSettings] = useState(getSettings());
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState(null);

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

  // Initial Auto-Sync if token and repo configured
  useEffect(() => {
    const s = getSettings();
    if (s.githubToken && s.githubRepo && navigator.onLine) {
      triggerSync(false);
    }
  }, []);

  // Sync handler
  const triggerSync = async (userInitiated = true) => {
    if (isSyncing) return;
    setIsSyncing(true);
    setSyncStatus(null);
    try {
      const result = await syncWithGitHub();
      setSyncStatus(result);
      if (result.success) {
        // Refresh local data
        setProjects(getStoredProjects());
        setEntries(getStoredEntries());
        setSettings(getSettings());
      }
    } catch (err) {
      setSyncStatus({ success: false, message: 'خطا در ارتباط با گیت‌هاب: ' + err.message });
    } finally {
      setIsSyncing(false);
    }
  };

  // Timer controls
  const handleStartTimer = (projectId) => {
    const newTimer = {
      projectId,
      startTime: new Date().toISOString(),
      note: ''
    };
    saveActiveTimer(newTimer);
    setActiveTimer(newTimer);
  };

  const handleRequestStartTimer = (projectId) => {
    if (activeTimer) {
      if (activeTimer.projectId === projectId) {
        // Already running on this project
        return;
      }
      // If another project is running, open the finish modal for current timer first
      setPendingProjectIdToStart(projectId);
      setIsStopModalOpen(true);
      return;
    }

    handleStartTimer(projectId);
  };

  const handleRequestStopTimer = () => {
    if (!activeTimer) return;
    setIsStopModalOpen(true);
  };

  const handleConfirmStopTimer = (finalNote = '') => {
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
      note: finalNote || activeTimer.note || ''
    };

    const updatedEntries = addTimeEntry(newEntry);
    setEntries(updatedEntries);
    saveActiveTimer(null);
    setActiveTimer(null);
    setIsStopModalOpen(false);

    // If user wanted to switch to another project
    if (pendingProjectIdToStart) {
      const nextProjId = pendingProjectIdToStart;
      setPendingProjectIdToStart(null);
      handleStartTimer(nextProjId);
    }

    // Auto sync after completing a session if online
    if (settings.githubToken && settings.githubRepo && navigator.onLine) {
      triggerSync(false);
    }
  };

  const handleDiscardTimer = () => {
    saveActiveTimer(null);
    setActiveTimer(null);
    setIsStopModalOpen(false);

    if (pendingProjectIdToStart) {
      const nextProjId = pendingProjectIdToStart;
      setPendingProjectIdToStart(null);
      handleStartTimer(nextProjId);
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

  const handleDeleteEntry = (entryId) => {
    if (!window.confirm('آیا از حذف این رکورد زمانی اطمینان دارید؟')) return;
    const updated = deleteTimeEntry(entryId);
    setEntries(updated);
    if (settings.githubToken && settings.githubRepo && navigator.onLine) {
      triggerSync(false);
    }
  };

  const activeProject = projects.find(p => p.id === activeTimer?.projectId);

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
        onRequestStopTimer={handleRequestStopTimer}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6">
        
        {/* Tab 1: Projects View (No more clunky top box!) */}
        {activeTab === 'projects' && (
          <ProjectCards
            projects={projects}
            entries={entries}
            activeTimer={activeTimer}
            onStartTimer={handleRequestStartTimer}
            onRequestStopTimer={handleRequestStopTimer}
            onOpenManualEntry={handleOpenManualEntry}
            onEditProject={(proj) => {
              setProjectToEdit(proj);
              setIsProjectModalOpen(true);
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

      {/* Stop Timer & Add Note Modal */}
      <StopTimerModal
        isOpen={isStopModalOpen}
        onClose={() => {
          setIsStopModalOpen(false);
          setPendingProjectIdToStart(null);
        }}
        activeTimer={activeTimer}
        project={activeProject}
        onConfirmSave={handleConfirmStopTimer}
        onDiscard={handleDiscardTimer}
      />

      {/* Footer */}
      <footer className="border-t border-slate-900 py-4 text-center text-xs text-slate-500">
        زمانگیر &bull; ثبت هوشمند و امن زمان &bull; بدون نیاز به سرور
      </footer>

    </div>
  );
}
