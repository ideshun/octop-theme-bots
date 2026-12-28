/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  Children,
  isValidElement,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from "react";

import {
  Popover as ShadcnPopover,
  PopoverContent as ShadcnPopoverContent,
  PopoverTrigger as ShadcnPopoverTrigger,
  Tooltip as ShadcnTooltip,
  TooltipContent as ShadcnTooltipContent,
  TooltipProvider as ShadcnTooltipProvider,
  TooltipTrigger as ShadcnTooltipTrigger,
} from "@octop/ui";

import { cn } from "../lib/utils";
import { uiText } from "../lib/locale";
import {
  Portal,
  useDismiss,
  useFloating,
  useFocusTrap,
  type Placement,
} from "../lib/floating";
import { Button, type ButtonProps } from "./button";
import { LoadingIcon, TriangleAlertIcon } from "./icons";

type AntPlacement =
  | "top"
  | "topLeft"
  | "topRight"
  | "bottom"
  | "bottomLeft"
  | "bottomRight"
  | "left"
  | "leftTop"
  | "leftBottom"
  | "right"
  | "rightTop"
  | "rightBottom";

function normalizePlacement(placement: AntPlacement = "top"): {
  side: "top" | "bottom" | "left" | "right";
  align: "start" | "center" | "end";
} {
  switch (placement) {
    case "topLeft":
      return { side: "top", align: "start" };
    case "topRight":
      return { side: "top", align: "end" };
    case "bottom":
      return { side: "bottom", align: "center" };
    case "bottomLeft":
      return { side: "bottom", align: "start" };
    case "bottomRight":
      return { side: "bottom", align: "end" };
    case "left":
      return { side: "left", align: "center" };
    case "leftTop":
      return { side: "left", align: "start" };
    case "leftBottom":
      return { side: "left", align: "end" };
    case "right":
      return { side: "right", align: "center" };
    case "rightTop":
      return { side: "right", align: "start" };
    case "rightBottom":
      return { side: "right", align: "end" };
    case "top":
    default:
      return { side: "top", align: "center" };
  }
}

function normalize(placement: AntPlacement = "top"): {
  side: Placement;
  alignEnd: boolean;
} {
  switch (placement) {
    case "topLeft":
      return { side: "top", alignEnd: false };
    case "topRight":
      return { side: "top", alignEnd: true };
    case "bottomLeft":
      return { side: "bottom", alignEnd: false };
    case "bottomRight":
      return { side: "bottom", alignEnd: true };
    case "left":
    case "leftTop":
    case "leftBottom":
      return { side: "left", alignEnd: false };
    case "right":
    case "rightTop":
    case "rightBottom":
      return { side: "right", alignEnd: false };
    case "bottom":
      return { side: "bottom", alignEnd: false };
    case "top":
    default:
      return { side: "top", alignEnd: false };
  }
}

/* --------------------------------- Tooltip --------------------------------- */

export interface TooltipProps {
  title?: ReactNode;
  placement?: AntPlacement;
  mouseEnterDelay?: number;
  mouseLeaveDelay?: number;
  overlayClassName?: string;
  overlayStyle?: CSSProperties;
  overlayInnerStyle?: CSSProperties;
  color?: string;
  arrow?: boolean;
  destroyOnHidden?: boolean;
  children?: ReactNode;
  trigger?: "hover" | "click" | "focus" | Array<"hover" | "click" | "focus">;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  className?: string;
  [key: string]: any;
}

export function Tooltip({
  title,
  placement = "top",
  mouseEnterDelay = 0.1,
  mouseLeaveDelay = 0,
  trigger = ["hover", "focus"],
  children,
  overlayClassName,
  overlayStyle,
  overlayInnerStyle,
  color,
  open: controlledOpen,
  defaultOpen,
  onOpenChange,
  disabled,
  className,
}: TooltipProps) {
  const [focusOpen, setFocusOpen] = useState(false);
  const triggers = Array.isArray(trigger) ? trigger : [trigger];
  const focusOnly =
    triggers.includes("focus") &&
    !triggers.includes("hover") &&
    !triggers.includes("click");
  const hasTitle = title !== undefined && title !== null && title !== "";
  if (!hasTitle || disabled) {
    return <>{children}</>;
  }

  const { side, align } = normalizePlacement(placement);
  const nodes = Children.toArray(children);
  const singleChild =
    nodes.length === 1 &&
    isValidElement(nodes[0]) &&
    typeof nodes[0].type === "string"
      ? (nodes[0] as ReactElement<any>)
      : null;
  const triggerProps = focusOnly
    ? {
        onFocus: () => setFocusOpen(true),
        onBlur: () => setFocusOpen(false),
      }
    : undefined;

  return (
    <ShadcnTooltipProvider
      delay={Math.max(0, Math.round(mouseEnterDelay * 1000))}
      closeDelay={Math.max(0, Math.round(mouseLeaveDelay * 1000))}
    >
      <ShadcnTooltip
        open={controlledOpen ?? (focusOnly ? focusOpen : undefined)}
        defaultOpen={defaultOpen}
        onOpenChange={(next) => {
          if (focusOnly) setFocusOpen(next);
          onOpenChange?.(next);
        }}
      >
        {singleChild ? (
          <ShadcnTooltipTrigger
            render={singleChild}
            className={cn("max-w-full", singleChild.props.className, className)}
            {...triggerProps}
          />
        ) : (
          <ShadcnTooltipTrigger
            render={
              <span className={cn("inline-flex max-w-full", className)} />
            }
            {...triggerProps}
          >
            {children}
          </ShadcnTooltipTrigger>
        )}
        <ShadcnTooltipContent
          side={side}
          align={align}
          sideOffset={6}
          style={{
            ...(color ? { background: color } : undefined),
            ...overlayStyle,
          }}
          className={cn(
            "max-w-[min(320px,calc(100vw-16px))] px-3 py-1.5",
            overlayClassName,
          )}
        >
          <div style={overlayInnerStyle}>{title}</div>
        </ShadcnTooltipContent>
      </ShadcnTooltip>
    </ShadcnTooltipProvider>
  );
}

/* --------------------------------- Popover --------------------------------- */

export interface PopoverProps {
  title?: ReactNode;
  content?: ReactNode;
  placement?: AntPlacement;
  overlayPadding?: "default" | "none";
  overlayClassName?: string;
  overlayStyle?: CSSProperties;
  overlayInnerStyle?: CSSProperties;
  arrow?: boolean;
  destroyOnHidden?: boolean;
  trigger?: "hover" | "click" | "focus" | Array<"hover" | "click" | "focus">;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  mouseEnterDelay?: number;
  children?: ReactNode;
  className?: string;
  [key: string]: any;
}

export function Popover({
  title,
  content,
  placement = "top",
  overlayPadding = "default",
  overlayClassName,
  overlayStyle,
  overlayInnerStyle,
  trigger = "hover",
  mouseEnterDelay,
  mouseLeaveDelay,
  open: controlledOpen,
  defaultOpen,
  onOpenChange,
  disabled,
  children,
  className,
}: PopoverProps) {
  const [focusOpen, setFocusOpen] = useState(false);
  const triggers = Array.isArray(trigger) ? trigger : [trigger];
  const openOnHover = triggers.includes("hover");
  const focusOnly =
    triggers.includes("focus") &&
    !triggers.includes("hover") &&
    !triggers.includes("click");
  const { side, align } = normalizePlacement(placement);

  return (
    <ShadcnPopover
      open={
        disabled ? false : controlledOpen ?? (focusOnly ? focusOpen : undefined)
      }
      defaultOpen={defaultOpen}
      onOpenChange={(next) => {
        if (disabled) return;
        if (focusOnly) setFocusOpen(next);
        onOpenChange?.(next);
      }}
    >
      <ShadcnPopoverTrigger
        openOnHover={openOnHover}
        delay={
          mouseEnterDelay !== undefined
            ? Math.max(0, Math.round(mouseEnterDelay * 1000))
            : undefined
        }
        closeDelay={
          mouseLeaveDelay !== undefined
            ? Math.max(0, Math.round(mouseLeaveDelay * 1000))
            : undefined
        }
        disabled={disabled}
        // Children are often already a <button> (or a tooltip around one).
        // The trigger itself is only a layout span, so it must not claim
        // native button semantics.
        nativeButton={false}
        render={
          <span
            data-slot="popover-trigger"
            className={cn("inline-flex max-w-full", className)}
            onFocus={focusOnly ? () => setFocusOpen(true) : undefined}
            onBlur={focusOnly ? () => setFocusOpen(false) : undefined}
          />
        }
      >
        {children}
      </ShadcnPopoverTrigger>
      <ShadcnPopoverContent
        side={side}
        align={align}
        sideOffset={8}
        style={overlayStyle}
        className={cn(
          "w-auto text-sm",
          overlayPadding === "none" ? "p-0" : "p-4",
          overlayClassName,
        )}
      >
        {title ? (
          <div className="mb-1.5 text-sm font-semibold text-foreground">
            {title}
          </div>
        ) : null}
        <div style={overlayInnerStyle}>{content}</div>
      </ShadcnPopoverContent>
    </ShadcnPopover>
  );
}

/* -------------------------------- Popconfirm -------------------------------- */

export interface PopconfirmProps {
  title?: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  onConfirm?: (event?: unknown) => void | Promise<unknown>;
  onCancel?: (event?: unknown) => void;
  okText?: ReactNode;
  cancelText?: ReactNode;
  okButtonProps?: ButtonProps;
  cancelButtonProps?: ButtonProps;
  okType?: "primary" | "default" | "dashed" | "link" | "text" | "danger";
  icon?: ReactNode;
  placement?: AntPlacement;
  disabled?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  overlayClassName?: string;
  overlayStyle?: CSSProperties;
  showCancel?: boolean;
  className?: string;
  [key: string]: any;
}

export function Popconfirm({
  title,
  description,
  children,
  onConfirm,
  onCancel,
  okText = uiText("确定", "OK"),
  cancelText = uiText("取消", "Cancel"),
  okButtonProps,
  cancelButtonProps,
  okType = "primary",
  icon,
  placement = "top",
  disabled,
  open: controlledOpen,
  onOpenChange,
  overlayClassName,
  overlayStyle,
  showCancel = true,
  className,
}: PopconfirmProps) {
  const [innerOpen, setInnerOpen] = useState(false);
  const open = !disabled && (controlledOpen ?? innerOpen);
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const titleId = useId();
  const descriptionId = useId();
  const setOpen = (next: boolean) => {
    if (disabled) return;
    if (controlledOpen === undefined) setInnerOpen(next);
    onOpenChange?.(next);
  };
  const { side, alignEnd } = normalize(placement);
  const { surfaceRef, style } = useFloating(anchorRef, open, {
    placement: side,
    offset: 10,
    alignEnd,
  });
  useDismiss([anchorRef, surfaceRef], () => setOpen(false), open);
  useFocusTrap(surfaceRef, open);

  const handleConfirm = async (event: React.MouseEvent<HTMLButtonElement>) => {
    okButtonProps?.onClick?.(event);
    // Lock before invoking onConfirm so two rapid clicks cannot both run it.
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    try {
      await onConfirm?.(event);
    } catch (error) {
      console.error("Popconfirm onConfirm failed:", error);
    } finally {
      busyRef.current = false;
      setBusy(false);
      setOpen(false);
    }
  };

  return (
    <>
      <span
        ref={anchorRef}
        className={cn("inline-flex max-w-full", className)}
        onClickCapture={() => {
          if (disabled) return;
          setOpen(!open);
        }}
      >
        {children}
      </span>
      {open ? (
        <Portal>
          <div
            ref={surfaceRef}
            role="alertdialog"
            tabIndex={-1}
            aria-labelledby={title ? titleId : undefined}
            aria-describedby={description ? descriptionId : undefined}
            style={{ ...style, ...overlayStyle }}
            className={cn(
              "w-[min(300px,calc(100vw-24px))] rounded-md border border-border bg-popover p-4 text-popover-foreground shadow-md outline-none animate-in",
              overlayClassName,
            )}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex gap-2">
              {icon ?? (
                <TriangleAlertIcon className="mt-0.5 size-4 shrink-0 text-warning" />
              )}
              <div className="min-w-0 flex-1">
                <div
                  id={titleId}
                  className="text-sm font-medium leading-5 text-foreground"
                >
                  {title}
                </div>
                {description ? (
                  <div
                    id={descriptionId}
                    className="mt-1 text-xs leading-[18px] text-muted-foreground"
                  >
                    {description}
                  </div>
                ) : null}
              </div>
            </div>
            <div className="mt-3 flex justify-end gap-2">
              {showCancel ? (
                <Button
                  size="small"
                  {...cancelButtonProps}
                  onClick={(event) => {
                    event.stopPropagation();
                    cancelButtonProps?.onClick?.(event);
                    onCancel?.();
                    setOpen(false);
                  }}
                >
                  {cancelText}
                </Button>
              ) : null}
              <Button
                size="small"
                type={okType === "danger" ? "primary" : okType}
                danger={okType === "danger"}
                loading={busy}
                {...okButtonProps}
                onClick={(event) => {
                  event.stopPropagation();
                  void handleConfirm(event);
                }}
              >
                {okText}
              </Button>
            </div>
          </div>
        </Portal>
      ) : null}
    </>
  );
}

/* --------------------------------- Dropdown -------------------------------- */

export interface MenuItemType {
  key?: string | number;
  label?: ReactNode;
  icon?: ReactNode;
  danger?: boolean;
  disabled?: boolean;
  type?: "item" | "divider" | "group";
  children?: MenuItemType[];
  onClick?: (info: {
    key: string | number;
    keyPath?: Array<string | number>;
    domEvent: React.MouseEvent;
    item?: MenuItemType;
  }) => void;
  [key: string]: any;
}

export interface MenuProps {
  items?: MenuItemType[];
  onClick?: (info: {
    key: string;
    keyPath: string[];
    domEvent: React.MouseEvent;
    item: MenuItemType;
  }) => void;
  selectedKeys?: string[];
  className?: string;
  style?: CSSProperties;
  mode?: string;
  selectable?: boolean;
  [key: string]: any;
}

export interface DropdownProps {
  menu?: MenuProps;
  overlay?: ReactNode;
  dropdownRender?: (menu: ReactNode) => ReactNode;
  children?: ReactNode;
  trigger?: Array<"click" | "hover" | "contextMenu"> | "click" | "hover";
  placement?: AntPlacement;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  overlayClassName?: string;
  overlayStyle?: CSSProperties;
  disabled?: boolean;
  arrow?: boolean;
  destroyOnHidden?: boolean;
  className?: string;
  [key: string]: any;
}

export function Dropdown({
  menu,
  overlay,
  dropdownRender,
  children,
  trigger = ["click"],
  placement = "bottomLeft",
  open: controlledOpen,
  onOpenChange,
  overlayClassName,
  overlayStyle,
  disabled,
  className,
}: DropdownProps) {
  const [innerOpen, setInnerOpen] = useState(false);
  const open = controlledOpen ?? innerOpen;
  const anchorRef = useRef<HTMLSpanElement>(null);
  const hoverCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelHoverClose = () => {
    if (hoverCloseTimer.current !== null) {
      clearTimeout(hoverCloseTimer.current);
      hoverCloseTimer.current = null;
    }
  };
  const scheduleHoverClose = () => {
    cancelHoverClose();
    hoverCloseTimer.current = setTimeout(() => {
      hoverCloseTimer.current = null;
      setOpen(false);
    }, 150);
  };
  useEffect(() => cancelHoverClose, []);
  const setOpen = (next: boolean) => {
    if (disabled) return;
    if (next) cancelHoverClose();
    if (controlledOpen === undefined) setInnerOpen(next);
    onOpenChange?.(next);
  };
  const triggers = Array.isArray(trigger) ? trigger : [trigger];
  const { side, alignEnd } = normalize(placement);
  const { surfaceRef, style } = useFloating(anchorRef, open, {
    placement: side,
    offset: 6,
    alignEnd,
    minWidth: 176,
  });
  useDismiss([anchorRef, surfaceRef], () => setOpen(false), open);

  const handleItem = (
    item: MenuItemType,
    keyPath: string[],
    event: React.MouseEvent,
  ) => {
    event.stopPropagation();
    if (item.disabled) return;
    menu?.onClick?.({
      key: String(item.key ?? ""),
      keyPath,
      domEvent: event,
      item,
    });
    item.onClick?.({
      key: item.key ?? "",
      keyPath,
      domEvent: event,
      item,
    });
    setOpen(false);
  };

  const renderItems = (
    items: MenuItemType[],
    keyPath: string[] = [],
  ): ReactNode =>
    items.map((item, index) => {
      const key = String(item.key ?? index);
      const nextPath = [...keyPath, key];
      if (item.type === "divider") {
        return <div key={`divider-${key}`} className="my-1 h-px bg-border" />;
      }
      if (item.type === "group") {
        return (
          <div key={`group-${key}`} className="pb-1">
            <div className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
              {item.label}
            </div>
            {renderItems(item.children ?? [], nextPath)}
          </div>
        );
      }
      if (item.children && item.children.length > 0) {
        return (
          <div key={key} className="py-0.5">
            <div className="flex items-center gap-2 px-2 py-1 text-xs text-muted-foreground">
              {item.icon}
              {item.label}
            </div>
            <div className="pl-3">{renderItems(item.children, nextPath)}</div>
          </div>
        );
      }
      const selected = menu?.selectedKeys?.includes(key);
      return (
        <button
          key={key}
          type="button"
          role="menuitem"
          // `role="menuitem"` is not a widget that honours the native
          // `disabled` attribute, so the state has to be mirrored for AT.
          aria-disabled={item.disabled ? true : undefined}
          title={typeof item.title === "string" ? item.title : undefined}
          disabled={item.disabled}
          onClick={(event) => handleItem(item, nextPath, event)}
          className={cn(
            "flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm text-foreground transition-colors outline-none hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground disabled:pointer-events-none disabled:opacity-50",
            item.danger &&
              "text-destructive hover:bg-destructive/10 hover:text-destructive",
            selected && "bg-accent/60 font-medium text-foreground",
          )}
        >
          {item.icon ? (
            <span className="flex shrink-0 items-center [&_svg]:size-4">
              {item.icon}
            </span>
          ) : null}
          <span className="min-w-0 flex-1 truncate">{item.label}</span>
        </button>
      );
    });

  const handleMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>(
        'button[role="menuitem"]:not(:disabled)',
      ),
    );
    if (items.length === 0) return;
    const activeIndex = items.indexOf(
      document.activeElement as HTMLButtonElement,
    );
    if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(activeIndex + 1 + items.length) % items.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(activeIndex - 1 + items.length) % items.length]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1]?.focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
    }
  };

  const menuNode = overlay ?? (
    <div role="menu" onKeyDown={handleMenuKeyDown}>
      {menu?.items ? renderItems(menu.items) : null}
    </div>
  );

  return (
    <>
      <span
        ref={anchorRef}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn("inline-flex max-w-full", className)}
        onMouseEnter={
          triggers.includes("hover")
            ? () => {
                cancelHoverClose();
                setOpen(true);
              }
            : undefined
        }
        onMouseLeave={
          triggers.includes("hover") ? scheduleHoverClose : undefined
        }
        // Capture: session rows stop the click on the trigger so the row
        // itself is not selected. A bubble listener on this span never runs.
        onClickCapture={
          triggers.includes("click") ? () => setOpen(!open) : undefined
        }
      >
        {children}
      </span>
      {open ? (
        <Portal>
          <div
            ref={surfaceRef}
            style={{ ...style, ...overlayStyle }}
            className={cn(
              "max-h-[min(70dvh,calc(100dvh-16px))] max-w-[calc(100vw-16px)] overflow-y-auto overscroll-contain rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md outline-none animate-in",
              menu?.className,
              overlayClassName,
            )}
            onMouseEnter={
              triggers.includes("hover") ? cancelHoverClose : undefined
            }
            onMouseLeave={
              triggers.includes("hover") ? scheduleHoverClose : undefined
            }
            onClick={(event) => event.stopPropagation()}
          >
            {dropdownRender ? dropdownRender(menuNode) : menuNode}
          </div>
        </Portal>
      ) : null}
    </>
  );
}

/* ------------------------------- misc helpers ------------------------------ */

export function SpinWrapper({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function DropdownLoading() {
  return <LoadingIcon className="size-4 animate-spin" />;
}
