import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Dropdown, Switch, Tooltip } from "@/ui";
import type { MenuProps } from "@/ui";
import { Button, cn } from "@octop/ui";
import {
  GitFork,
  Link2,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  Pin,
  PinOff,
  Share2,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import type { OctopAgent } from "../../context/AgentContext";
import type { Session } from "../../pages/Chat/hooks/useSessions";
import { ExpertIcon } from "../../pages/Experts/components/iconForName";
import SessionShareMark from "../../pages/Chat/components/SessionShareMark";
import TeamChatBadge from "../../pages/Chat/components/TeamChatBadge";
import RemoteExpertHint from "../../pages/Chat/components/RemoteExpertHint";
import { confirmDeleteConversation } from "../../pages/Chat/utils/deleteConversation";
import { useCollapseThinking } from "../../pages/Chat/hooks/useCollapseThinking";
import { isImeComposing } from "../../utils/ime";
import { useBotsWorkspace } from "../shell/BotsWorkspaceContext";

export interface BotsChatHeaderProps {
  agent: OctopAgent | null;
  session: Session | null;
  title: string | null;
  isTeam?: boolean;
  onRename?: (id: string, name: string) => void;
  onPin?: (id: string, pinned: boolean) => void;
  onFork?: (id: string) => void;
  onDelete?: (
    id: string,
    compact: boolean,
  ) => void | Promise<boolean | null | void>;
  onShare?: () => void;
  onContribute?: (contributed: boolean) => void;
  forkDisabled?: boolean;
  forkDisabledHint?: string;
}

export default function BotsChatHeader({
  agent,
  session,
  title,
  isTeam = false,
  onRename,
  onPin,
  onFork,
  onDelete,
  onShare,
  onContribute,
  forkDisabled,
  forkDisabledHint,
}: BotsChatHeaderProps) {
  const { t } = useTranslation();
  const {
    isMobile,
    setMobileSidebarOpen,
    inspectorOpen,
    setInspectorOpen,
    openInspectorPanel,
  } = useBotsWorkspace();

  const [collapseThinking, setCollapseThinking] = useCollapseThinking(isTeam);
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(title ?? "");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isEditing) setEditValue(title ?? "");
  }, [isEditing, title]);

  useEffect(() => {
    if (isEditing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isEditing]);

  const commitEdit = useCallback(() => {
    if (!session || !onRename) {
      setIsEditing(false);
      return;
    }
    const trimmed = editValue.trim();
    if (trimmed && trimmed !== session.name) {
      onRename(session.id, trimmed);
    } else {
      setEditValue(title ?? "");
    }
    setIsEditing(false);
  }, [editValue, onRename, session, title]);

  const owned = session?.owned !== false;
  const canShare = Boolean(onShare) && owned;
  const canContribute = Boolean(onContribute) && owned;

  const menuItems: MenuProps["items"] = useMemo(() => {
    const items: NonNullable<MenuProps["items"]> = [
      {
        key: "collapse-thinking",
        label: t("chat.collapseThinking", "折叠思考过程"),
        title: t("chat.collapseThinkingHint"),
        icon: (
          <Switch
            size="small"
            checked={collapseThinking}
            tabIndex={-1}
            aria-label={t("chat.collapseThinking", "折叠思考过程")}
          />
        ),
        onClick: () => setCollapseThinking(!collapseThinking),
      },
    ];

    if (session) {
      items.push({ type: "divider" });
      if (onPin) {
        items.push({
          key: "pin",
          label: session.pinned
            ? t("chat.unpin", "取消置顶")
            : t("chat.pin", "置顶"),
          icon: session.pinned ? <PinOff size={14} /> : <Pin size={14} />,
          onClick: () => onPin(session.id, !session.pinned),
        });
      }
      if (onFork) {
        items.push({
          key: "fork",
          label: t("chat.fork", "分叉会话"),
          icon: <GitFork size={14} />,
          disabled: forkDisabled,
          title:
            forkDisabled && forkDisabledHint ? forkDisabledHint : undefined,
          onClick: () => onFork(session.id),
        });
      }
      if (canShare) {
        items.push({
          key: "share",
          label: t("chat.publicShare.action", "公开分享"),
          icon: <Link2 size={14} />,
          onClick: () => onShare?.(),
        });
      }
      if (canContribute) {
        items.push({
          key: "contribute",
          label: session.contributed
            ? t("chat.uncontribute", "取消共享")
            : t("chat.contribute", "共享给成员"),
          icon: <Share2 size={14} />,
          onClick: () => onContribute?.(!session.contributed),
        });
      }
      if (onRename && owned) {
        items.push({
          key: "rename",
          label: t("botsTheme.header.renameSession", "重命名会话"),
          icon: <Pencil size={14} />,
          onClick: () => setIsEditing(true),
        });
      }
      if (onDelete && owned) {
        items.push({ type: "divider" });
        items.push({
          key: "delete",
          label: t("botsTheme.header.deleteSession", "删除会话"),
          icon: <Trash2 size={14} />,
          danger: true,
          onClick: () => {
            confirmDeleteConversation(t, (compact) =>
              onDelete(session.id, compact),
            );
          },
        });
      }
    }

    return items;
  }, [
    canContribute,
    canShare,
    collapseThinking,
    forkDisabled,
    forkDisabledHint,
    onContribute,
    onDelete,
    onFork,
    onPin,
    onRename,
    onShare,
    owned,
    session,
    setCollapseThinking,
    t,
  ]);

  const panelToggleLabel = inspectorOpen
    ? t("chat.closeSidePanel", "收起右侧面板")
    : t("chat.openSidePanel", "展开右侧面板");

  return (
    <header
      data-slot="bots-chat-header"
      className="relative z-[2] box-border flex h-[44px] min-h-[44px] shrink-0 items-center justify-between gap-2 border-b border-border/60 bg-background px-3 text-foreground"
    >
      {/* Left: mobile sidebar trigger + active Bot pill + Session Title + inline Edit */}
      <div className="flex min-w-0 flex-1 items-center gap-2">
        {isMobile && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-7 shrink-0 rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
            onClick={() => setMobileSidebarOpen(true)}
            aria-label={t("botsTheme.sidebar.openList", "打开专家列表")}
          >
            <PanelLeftOpen size={17} strokeWidth={1.8} />
          </Button>
        )}

        {agent && (
          <button
            type="button"
            onClick={() => openInspectorPanel("info")}
            className="inline-flex max-w-[180px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-border/70 bg-muted/40 px-2 py-1 text-xs font-medium text-foreground transition-colors hover:border-border hover:bg-accent"
            title={agent.name}
          >
            <ExpertIcon
              iconName={agent.icon_name || undefined}
              iconUrl={agent.icon_url || undefined}
              size={18}
            />
            <span className="truncate">{agent.name}</span>
          </button>
        )}

        {session && title ? (
          <>
            <span
              className="shrink-0 text-xs text-muted-foreground/50 select-none max-sm:hidden"
              aria-hidden
            >
              /
            </span>
            <div className="flex min-w-0 flex-1 items-center gap-1.5">
              {isEditing ? (
                <input
                  ref={inputRef}
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onBlur={commitEdit}
                  onKeyDown={(e) => {
                    if (isImeComposing(e)) return;
                    if (e.key === "Enter") commitEdit();
                    if (e.key === "Escape") {
                      setEditValue(title);
                      setIsEditing(false);
                    }
                  }}
                  aria-label={t("botsTheme.header.renameSession", "重命名会话")}
                  className="h-7 w-[min(360px,100%)] min-w-0 rounded-md border border-input bg-background px-2.5 text-[13.5px] font-medium text-foreground outline-none focus:border-ring focus:ring-2 focus:ring-ring/20"
                />
              ) : (
                <>
                  <h1
                    className="m-0 min-w-0 truncate text-[13.5px] font-medium text-foreground"
                    title={title}
                  >
                    {title}
                  </h1>
                  {owned && onRename && (
                    <Tooltip
                      title={t("botsTheme.header.editTitle", "编辑会话标题")}
                      placement="bottom"
                    >
                      <button
                        type="button"
                        onClick={() => setIsEditing(true)}
                        aria-label={t(
                          "botsTheme.header.editTitle",
                          "编辑会话标题",
                        )}
                        className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-muted-foreground/75 transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        <Pencil size={13} strokeWidth={1.9} />
                      </button>
                    </Tooltip>
                  )}
                  <SessionShareMark
                    contributed={session.contributed}
                    owned={session.owned}
                  />
                  <TeamChatBadge show={isTeam} />
                  <RemoteExpertHint agent={agent} />
                  {session.pinned && (
                    <Pin
                      size={12}
                      className="shrink-0 text-primary/80"
                      aria-hidden
                    />
                  )}
                </>
              )}
            </div>
          </>
        ) : (
          <span className="truncate text-xs text-muted-foreground">
            {t("chatWelcome.newChat", "新对话")}
          </span>
        )}
      </div>

      {/* Right: Session Settings Dropdown + Right Inspector Panel Toggle */}
      <div className="flex shrink-0 items-center gap-1">
        <Dropdown
          menu={{ items: menuItems }}
          trigger={["click"]}
          placement="bottomRight"
        >
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-7 rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
            title={t("botsTheme.header.sessionSettings", "会话设置")}
            aria-label={t("botsTheme.header.sessionSettings", "会话设置")}
          >
            <SlidersHorizontal size={15} strokeWidth={1.85} />
          </Button>
        </Dropdown>

        <Tooltip title={panelToggleLabel} placement="bottomRight">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={cn(
              "size-7 rounded-md text-muted-foreground hover:bg-accent hover:text-foreground",
              inspectorOpen && "bg-accent/70 text-foreground",
            )}
            onClick={() => setInspectorOpen(!inspectorOpen)}
            aria-label={panelToggleLabel}
            aria-expanded={inspectorOpen}
          >
            {inspectorOpen ? (
              <PanelRightClose size={16} strokeWidth={1.85} />
            ) : (
              <PanelRightOpen size={16} strokeWidth={1.85} />
            )}
          </Button>
        </Tooltip>
      </div>
    </header>
  );
}
