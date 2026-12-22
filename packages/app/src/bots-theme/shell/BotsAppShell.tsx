import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@octop/ui";
import { ServiceRestartProvider } from "../../context/ServiceRestartContext";
import { BackupOperationProvider } from "../../context/BackupOperationContext";
import { useCurrentUser } from "../../hooks/useCurrentUser";
import { useAgent, type OctopAgent } from "../../context/AgentContext";
import { useIsMobile } from "../../hooks/useIsMobile";
import { useKeyboardOffset } from "../../hooks/useKeyboardOffset";
import { useDashboardPushToast } from "../../hooks/useDashboardPushToast";
import { beginPointerDragSession } from "../../hooks/usePointerDragSession";
import DesktopWindowDragBand from "../../components/DesktopWindowDragBand";
import type { Session } from "../../pages/Chat/hooks/useSessions";
import { usePrimaryBot } from "../hooks/usePrimaryBot";
import { useBotsAccordion } from "../hooks/useBotsAccordion";
import {
  isChatRoutePath,
  parseChatRouteParams,
  type LocalSettingsTab,
} from "../hooks/useBotsModalRoute";
import {
  BotsWorkspaceProvider,
  DOCK_BACKED_PANELS,
  type BotCreateDrawerKind,
  type BotsChatStageBridge,
  type BotsWorkspaceContextValue,
  type InspectorPanelId,
} from "./BotsWorkspaceContext";
import BotsSidebar from "../left-rail/BotsSidebar";
import BotCreateDrawerHost from "../left-rail/BotCreateDrawerHost";
import BotsChatStage from "../stage/BotsChatStage";
import BotsInspectorSlot from "../right-pane/BotsInspectorSlot";
import FarRightFeatureRail from "../feature-rail/FarRightFeatureRail";
import SettingsConsoleModal from "../settings-hub/SettingsConsoleModal";
import BotsCommandPalette from "../settings-hub/BotsCommandPalette";
import { ComposerBridgeProvider } from "../composer-bus";

const SIDEBAR_WIDTH_KEY = "octop:bots-theme:sidebar-width";
const INSPECTOR_WIDTH_KEY = "octop:bots-theme:inspector-width";

function readClampedWidth(
  key: string,
  fallback: number,
  min: number,
  max: number,
): number {
  try {
    const raw = Number(localStorage.getItem(key));
    if (Number.isFinite(raw) && raw >= min && raw <= max) {
      return Math.round(raw);
    }
  } catch {
    /* ignore */
  }
  return fallback;
}

function useCompactDesktop(threshold = 1280): boolean {
  const [compact, setCompact] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < threshold : false,
  );
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${threshold - 1}px)`);
    const update = () => setCompact(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [threshold]);
  return compact;
}

export default function BotsAppShell() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const user = useCurrentUser();
  const { activeAgentId } = useAgent();
  const isMobile = useIsMobile();
  const isCompactDesktop = useCompactDesktop(1280);

  useDashboardPushToast();
  useKeyboardOffset();

  // 44px matches the chat header height so both columns start level; LOGO
  // sits past the start inset on desktop chrome (traffic lights are 28px).
  const shellTopBand = isMobile ? 0 : 44;
  const currentPath = location.pathname;
  const onChatRoute = isChatRoutePath(currentPath);

  // Remember last visited /chat* path so closing SettingsConsoleModal returns seamlessly
  const [lastChatPath, setLastChatPath] = useState<string>(() =>
    onChatRoute && currentPath !== "/" ? currentPath : "/chat",
  );
  useEffect(() => {
    if (onChatRoute && currentPath !== "/") {
      setLastChatPath(currentPath);
    }
  }, [currentPath, onChatRoute]);

  useEffect(() => {
    document.documentElement.classList.toggle("octop-chat-open", onChatRoute);
    return () => {
      document.documentElement.classList.remove("octop-chat-open");
    };
  }, [onChatRoute]);

  const [sidebarWidth, setSidebarWidthState] = useState(() =>
    readClampedWidth(SIDEBAR_WIDTH_KEY, 272, 272, 340),
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [inspectorWidth, setInspectorWidthState] = useState(() =>
    readClampedWidth(INSPECTOR_WIDTH_KEY, 340, 300, 520),
  );
  const [inspectorOpen, setInspectorOpen] = useState(() => !isCompactDesktop);
  const [activeInspectorPanel, setActiveInspectorPanel] =
    useState<InspectorPanelId>("info");

  // Auto-collapse Col 3 when crossing below 1280px
  const prevCompactRef = useRef(isCompactDesktop);
  useEffect(() => {
    if (prevCompactRef.current !== isCompactDesktop) {
      prevCompactRef.current = isCompactDesktop;
      if (isCompactDesktop) {
        setInspectorOpen(false);
      }
    }
  }, [isCompactDesktop]);

  const setSidebarWidth = useCallback((width: number) => {
    const clamped = Math.min(340, Math.max(272, Math.round(width)));
    setSidebarWidthState(clamped);
    try {
      localStorage.setItem(SIDEBAR_WIDTH_KEY, String(clamped));
    } catch {
      /* ignore */
    }
  }, []);

  const setInspectorWidth = useCallback((width: number) => {
    const clamped = Math.min(520, Math.max(300, Math.round(width)));
    setInspectorWidthState(clamped);
    try {
      localStorage.setItem(INSPECTOR_WIDTH_KEY, String(clamped));
    } catch {
      /* ignore */
    }
  }, []);

  const [localSettingsTab, setLocalSettingsTab] =
    useState<LocalSettingsTab | null>(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [createBotKind, setCreateBotKind] =
    useState<BotCreateDrawerKind | null>(null);
  const [editingBot, setEditingBot] = useState<OctopAgent | null>(null);
  const [threadCache, setThreadCache] = useState<Record<string, Session[]>>({});

  const {
    primaryAgentId,
    setPrimaryAgentId,
    togglePrimaryAgent,
    isPrimaryBot,
  } = usePrimaryBot(user?.id);

  const {
    expandedBotIds,
    allCollapsed: allBotsCollapsed,
    toggleBot,
    expandBot,
    toggleCollapseAll,
  } = useBotsAccordion(user?.id, activeAgentId);

  const chatStageRef = useRef<BotsChatStageBridge | null>(null);
  const [chatStage, setChatStage] = useState<BotsChatStageBridge | null>(null);
  const registerChatStage = useCallback(
    (bridge: BotsChatStageBridge | null) => {
      chatStageRef.current = bridge;
      setChatStage(bridge);
    },
    [],
  );

  const openInspectorPanel = useCallback((panel: InspectorPanelId) => {
    setActiveInspectorPanel(panel);
    setInspectorOpen(true);
    if (DOCK_BACKED_PANELS.has(panel)) {
      chatStageRef.current?.openDockPanel(panel);
    }
  }, []);

  const toggleInspectorPanel = useCallback(
    (panel: InspectorPanelId) => {
      if (inspectorOpen && activeInspectorPanel === panel) {
        setInspectorOpen(false);
        return;
      }
      openInspectorPanel(panel);
    },
    [activeInspectorPanel, inspectorOpen, openInspectorPanel],
  );

  const openLocalSettings = useCallback((tab: LocalSettingsTab) => {
    setLocalSettingsTab(tab);
  }, []);

  const [modalNavCollapseKey, setModalNavCollapseKey] = useState(0);
  const openSettingsRoute = useCallback(
    (path: string, opts?: { collapseModalNav?: boolean }) => {
      setLocalSettingsTab(null);
      if (opts?.collapseModalNav) setModalNavCollapseKey((k) => k + 1);
      navigate(path);
    },
    [navigate],
  );

  const closeSettingsModal = useCallback(() => {
    setLocalSettingsTab(null);
    if (!isChatRoutePath(location.pathname)) {
      navigate(lastChatPath || "/chat");
    }
  }, [lastChatPath, location.pathname, navigate]);

  const toggleCollapseAllBots = useCallback(() => {
    toggleCollapseAll(chatStageRef.current?.resolvedAgentId ?? activeAgentId);
  }, [activeAgentId, toggleCollapseAll]);

  const settingsModalOpen = localSettingsTab !== null || !onChatRoute;

  const chatParams = useMemo(() => {
    const target =
      onChatRoute && currentPath !== "/" ? currentPath : lastChatPath;
    return parseChatRouteParams(target);
  }, [currentPath, lastChatPath, onChatRoute]);

  const handleSidebarResizeStart = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const startX = e.clientX;
      const startWidth = sidebarWidth;
      beginPointerDragSession({
        pointerId: e.pointerId,
        target: e.currentTarget,
        cursor: "col-resize",
        onMove: (clientX) => {
          setSidebarWidth(startWidth + (clientX - startX));
        },
        onEnd: () => undefined,
      });
    },
    [setSidebarWidth, sidebarWidth],
  );

  const contextValue = useMemo<BotsWorkspaceContextValue>(
    () => ({
      isMobile,
      isCompactDesktop,
      sidebarWidth,
      setSidebarWidth,
      sidebarCollapsed,
      setSidebarCollapsed,
      mobileSidebarOpen,
      setMobileSidebarOpen,
      inspectorOpen,
      setInspectorOpen,
      activeInspectorPanel,
      openInspectorPanel,
      toggleInspectorPanel,
      inspectorWidth,
      setInspectorWidth,
      settingsModalOpen,
      localSettingsTab,
      openLocalSettings,
      openSettingsRoute,
      modalNavCollapseKey,
      closeSettingsModal,
      lastChatPath,
      commandPaletteOpen,
      setCommandPaletteOpen,
      openCreateBotDrawer: setCreateBotKind,
      openEditBotDrawer: setEditingBot,
      primaryAgentId,
      setPrimaryAgentId,
      togglePrimaryAgent,
      isPrimaryBot,
      allBotsCollapsed,
      toggleCollapseAllBots,
      chatStage,
      chatStageRef,
      registerChatStage,
    }),
    [
      activeInspectorPanel,
      allBotsCollapsed,
      chatStage,
      closeSettingsModal,
      commandPaletteOpen,
      inspectorOpen,
      inspectorWidth,
      isCompactDesktop,
      isMobile,
      isPrimaryBot,
      lastChatPath,
      localSettingsTab,
      mobileSidebarOpen,
      modalNavCollapseKey,
      openInspectorPanel,
      openLocalSettings,
      openSettingsRoute,
      primaryAgentId,
      registerChatStage,
      setInspectorWidth,
      setPrimaryAgentId,
      setSidebarWidth,
      settingsModalOpen,
      sidebarCollapsed,
      sidebarWidth,
      toggleCollapseAllBots,
      toggleInspectorPanel,
      togglePrimaryAgent,
    ],
  );

  const sidebarNode = (
    <BotsSidebar
      expandedBotIds={expandedBotIds}
      allCollapsed={allBotsCollapsed}
      onToggleBot={toggleBot}
      onExpandBot={expandBot}
      onToggleCollapseAll={toggleCollapseAllBots}
      onThreadCacheChange={setThreadCache}
    />
  );

  return (
    <ServiceRestartProvider>
      <BackupOperationProvider>
        <BotsWorkspaceProvider value={contextValue}>
          <ComposerBridgeProvider>
            <div
              data-slot="bots-app-shell"
              className="octop-window-shell relative flex h-full w-full flex-row overflow-hidden bg-background text-foreground"
              style={
                {
                  paddingLeft: "env(safe-area-inset-left, 0px)",
                  paddingRight: "env(safe-area-inset-right, 0px)",
                  "--octop-shell-top-band": `${shellTopBand}px`,
                } as CSSProperties
              }
            >
              {shellTopBand > 0 && (
                <DesktopWindowDragBand position="absolute" />
              )}

              {/* Col 1: Left Bots Sidebar (desktop inline resizable; mobile left Sheet) */}
              {isMobile ? (
                <Sheet
                  open={mobileSidebarOpen}
                  onOpenChange={setMobileSidebarOpen}
                >
                  <SheetContent
                    side="left"
                    showClose={false}
                    className="w-[min(304px,86vw)] max-w-none p-0 sm:max-w-none"
                  >
                    <SheetHeader className="sr-only">
                      <SheetTitle>Octop Bot</SheetTitle>
                    </SheetHeader>
                    {sidebarNode}
                  </SheetContent>
                </Sheet>
              ) : (
                !sidebarCollapsed && (
                  <aside
                    data-slot="bots-left-column"
                    className="relative h-full shrink-0 border-r border-border/60 bg-background"
                    style={{ width: sidebarWidth }}
                  >
                    {sidebarNode}
                    <div
                      role="separator"
                      aria-orientation="vertical"
                      aria-label={t("layout.resizeNav", "调整左侧栏宽度")}
                      onPointerDown={handleSidebarResizeStart}
                      className="absolute inset-y-0 -right-1 z-20 w-2 cursor-col-resize bg-transparent transition-colors hover:bg-primary/25"
                    />
                  </aside>
                )
              )}

              {/* Col 2: Center Conversation Stage (always mounted underneath SettingsConsoleModal) */}
              <BotsChatStage
                agentId={chatParams.agentId}
                threadId={chatParams.threadId}
              />

              {/* Col 3: Right Inspector Slot (inline >=1280px, right Sheet <1280px) */}
              <BotsInspectorSlot />

              {/* Col 4: Far-Right 48px Feature Rail (hidden on <768px where header/sheet handles it) */}
              {!isMobile && <FarRightFeatureRail />}

              {/* Large Modal Settings & Console Center (z-40) */}
              <SettingsConsoleModal />

              {/* Global ⌘K Command Palette */}
              <BotsCommandPalette threadCache={threadCache} />

              {/* Bot Create / Edit Drawers */}
              <BotCreateDrawerHost
                createKind={createBotKind}
                onCloseCreate={() => setCreateBotKind(null)}
                editingAgent={editingBot}
                onCloseEdit={() => setEditingBot(null)}
                onOpenTemplateMarket={() =>
                  openSettingsRoute("/experts?tab=market")
                }
              />
            </div>
          </ComposerBridgeProvider>
        </BotsWorkspaceProvider>
      </BackupOperationProvider>
    </ServiceRestartProvider>
  );
}
