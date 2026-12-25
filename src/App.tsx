import { useEffect, useState } from 'react';
import { BottomNav } from './components/BottomNav';
import { Header } from './components/Header';
import { HistoryView } from './components/HistoryView';
import { SettingsView } from './components/SettingsView';
import { TodayView } from './components/TodayView';
import { useMizanStore } from './hooks/useMizanStore';
import { NavTab, createEmptyDayEntry } from './types/mizan';
import { getTodayKey } from './utils/dates';

export default function App() {
  const store = useMizanStore();
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [todayKey, setTodayKey] = useState<string>(() => getTodayKey());
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayKey());
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  // Sync global Light / Dark theme cleanly onto <html> and Android status bar theme-color
  useEffect(() => {
    const isDark = store.settings.theme === 'dark';
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.style.colorScheme = isDark ? 'dark' : 'light';
    const metaTheme = document.getElementById('mizan-theme-color');
    if (metaTheme) {
      metaTheme.setAttribute('content', isDark ? '#111312' : '#F4F5F3');
    }
  }, [store.settings.theme]);

  // Roll over "today" automatically if the app stays open past local midnight
  useEffect(() => {
    const checkDateRollover = () => {
      const fresh = getTodayKey();
      setTodayKey((prev) => {
        if (prev !== fresh) {
          setSelectedDate((sel) => (sel === prev ? fresh : sel));
          return fresh;
        }
        return prev;
      });
    };
    const interval = window.setInterval(checkDateRollover, 60000);
    document.addEventListener('visibilitychange', checkDateRollover);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', checkDateRollover);
    };
  }, []);

  // Android IME / soft-keyboard detection so bottom nav stays out of the way while typing
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    const baselineHeight = window.innerHeight;
    const handleViewportChange = () => {
      const activeEl = document.activeElement;
      const isTextInputFocused =
        activeEl instanceof HTMLInputElement || activeEl instanceof HTMLTextAreaElement;
      const shrink = baselineHeight - vv.height;
      setKeyboardOpen(isTextInputFocused && shrink > 140);
    };

    const handleFocusOut = () => {
      window.setTimeout(() => {
        const activeEl = document.activeElement;
        const stillInput =
          activeEl instanceof HTMLInputElement || activeEl instanceof HTMLTextAreaElement;
        if (!stillInput) setKeyboardOpen(false);
      }, 100);
    };

    vv.addEventListener('resize', handleViewportChange);
    document.addEventListener('focusin', handleViewportChange);
    document.addEventListener('focusout', handleFocusOut);
    return () => {
      vv.removeEventListener('resize', handleViewportChange);
      document.removeEventListener('focusin', handleViewportChange);
      document.removeEventListener('focusout', handleFocusOut);
    };
  }, []);

  const currentEntry = store.entries[selectedDate] ?? createEmptyDayEntry(selectedDate);

  const handleSelectDateToEdit = (dateKey: string) => {
    setSelectedDate(dateKey);
    setActiveTab('today');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToToday = () => {
    const fresh = getTodayKey();
    setTodayKey(fresh);
    setSelectedDate(fresh);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectTab = (tab: NavTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  return (
    <div className="mz-app-shell flex min-h-[100dvh] flex-col bg-[var(--mz-bg)] text-[var(--mz-text)]">
      <Header
        activeTab={activeTab}
        selectedDate={selectedDate}
        saveStatus={store.saveStatus}
      />

      <main
        className={`flex-1 ${
          keyboardOpen ? 'pb-6' : 'pb-[calc(74px+env(safe-area-inset-bottom,0px))]'
        }`}
      >
        {activeTab === 'today' && (
          <TodayView
            selectedDate={selectedDate}
            todayKey={todayKey}
            entry={currentEntry}
            settings={store.settings}
            onUpdateEntry={store.updateDayEntry}
            onUpdateSettings={store.updateSettings}
            onJumpToToday={handleJumpToToday}
            onOpenSettings={() => handleSelectTab('settings')}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            entries={store.entries}
            settings={store.settings}
            todayKey={todayKey}
            selectedDate={selectedDate}
            onSelectDateToEdit={handleSelectDateToEdit}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={store.settings}
            entryCount={Object.keys(store.entries).length}
            syncAdapterConfigured={store.syncAdapterConfigured}
            syncAdapterName={store.syncAdapterName}
            syncMessage={store.syncMessage}
            onClearSyncMessage={store.clearSyncMessage}
            onUpdateSettings={store.updateSettings}
            onExportJson={store.exportBackupJson}
            onImportJson={store.importBackupJson}
            onClearAllData={store.clearAllData}
            onTriggerSync={store.triggerManualSync}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        hiddenForKeyboard={keyboardOpen}
      />
    </div>
  );
}
