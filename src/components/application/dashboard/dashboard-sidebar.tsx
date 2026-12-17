"use client";

// BoardUI's dashboard sidebar, scoped to ReadmeKit navigation and account actions.
import type { ComponentType, ReactNode } from "react";
import { useTemplateCopy } from "@/components/foundations/template-copy/template-copy";
import { cx } from "@/utils/cx";

type IconComponent = ComponentType<{ className?: string }>;
/**
 * Collapsible text/badge slot: blurs + fades + shrinks away when the rail
 * closes, and blurs back in on expand. The icons/rows themselves stay pinned in
 * place — only these label/badge slots animate — so nothing jumps to center.
 */
function Collapsible({
  collapsed,
  children,
  className,
}: {
  collapsed: boolean;
  children: ReactNode;
  className?: string;
}) {
  const localize = useTemplateCopy();
  return localize(
    <span
      className={cx(
        "flex min-w-0 items-center overflow-hidden transition-[max-width,opacity,filter] duration-300 ease-in-out",
        // Expanded, the cap is the row itself: a fixed cap (it was 160px)
        // clipped any label wider than it, "Components and Blocks" included.
        collapsed
          ? "max-w-0 opacity-0 blur-[3px]"
          : "max-w-full opacity-100 blur-0",
        className,
      )}
    >
      {children}
    </span>,
  );
}

export function NavItem({
  icon: Icon,
  label,
  badge,
  isSelected = false,
  collapsed = false,
  href = "#",
  onClick,
}: {
  icon: IconComponent;
  label: string;
  badge?: ReactNode;
  isSelected?: boolean;
  collapsed?: boolean;
  href?: string;
  /** Action rows (e.g. Settings → modal) intercept the navigation. */
  onClick?: () => void;
}) {
  const localize = useTemplateCopy();
  return localize(
    <a
      href={href}
      onClick={
        onClick
          ? (event) => {
              event.preventDefault();
              onClick();
            }
          : undefined
      }
      aria-current={isSelected ? "page" : undefined}
      aria-label={label}
      title={collapsed ? label : undefined}
      className={cx(
        "flex items-center justify-between overflow-hidden rounded-2lg p-2",
        "transition-[width,background-color] duration-300 ease-in-out",
        collapsed ? "w-9" : "w-full",
        isSelected
          ? "bg-linear-to-b from-accent-500 to-accent-600 shadow-nav-selected"
          : "hover:bg-background-secondary-hover",
      )}
    >
      <span className="flex min-w-0 items-center gap-2">
        <Icon
          className={cx(
            "size-5 shrink-0",
            isSelected ? "text-white" : "text-foreground-icon-secondary",
          )}
          aria-hidden
        />
        <Collapsible collapsed={collapsed}>
          <span
            className={cx(
              "text-body-medium whitespace-nowrap",
              isSelected ? "text-white" : "text-text-secondary",
            )}
          >
            {label}
          </span>
        </Collapsible>
      </span>
      {badge && <Collapsible collapsed={collapsed}>{badge}</Collapsible>}
    </a>,
  );
}
export function DashboardSidebar({
  children,
  footer,
  mobile = false,
}: {
  children: ReactNode;
  footer: ReactNode;
  mobile?: boolean;
}) {
  return (
    <aside
      className={cx(
        "flex-col justify-between overflow-hidden",
        mobile
          ? "flex min-h-0 flex-1 w-full"
          : "hidden h-full shrink-0 lg:flex w-[232px] xl:w-[248px] rounded-3xl border border-border-button-white bg-background-secondary-default p-[5px] shadow-sidebar",
      )}
    >
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-2 [scrollbar-width:thin]">
        {!mobile && (
          <a
            href="/"
            className="flex items-center gap-2 px-2 pt-2 pb-1 font-semibold text-[21px] tracking-[-.055em]"
          >
            <img src="/icon.svg" alt="" width={32} height={32} />
            ReadmeKit
          </a>
        )}
        {children}
      </div>
      <div className="flex flex-col gap-1 border-t border-separator-border p-2">
        {footer}
      </div>
    </aside>
  );
}
