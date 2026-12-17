"use client";

import {
  RiBookOpenLine,
  RiHeartLine,
  RiMenuLine,
  RiMoonLine,
  RiStarLine,
  RiSunLine,
} from "@remixicon/react";
// Adapted from BoardUI's app-shell. Each workspace shares the navigation,
// source selector and account menu. The shell owns mobile drawer focus.
import { type ReactNode, useState } from "react";
import { DashboardSidebar } from "@/components/application/dashboard/dashboard-sidebar";
import { Button, ButtonLink } from "@/components/base/buttons/button";
import { Drawer, DrawerHeader } from "@/components/base/drawer/drawer";
import { SocialButton } from "@/components/base/social-button/social-button";
import { type Access, projectUrl, sponsorUrl } from "@/lib/access";

export function AppShell({
  title,
  viewer,
  dark,
  toggleMode,
  account,
  guide,
  navigation,
  children,
}: {
  title: string;
  viewer: Access;
  dark: boolean;
  toggleMode: () => void;
  account: () => void;
  guide: () => void;
  navigation: (close: () => void) => ReactNode;
  children: ReactNode;
}) {
  const [navOpen, setNavOpen] = useState(false);
  const sidebar = (mobile: boolean) => {
    function close() {
      setNavOpen(false);
    }
    return (
      <DashboardSidebar
        mobile={mobile}
        footer={
          <>
            {sponsorUrl && (
              <ButtonLink
                variant="secondary"
                leadingIcon={RiHeartLine}
                href={sponsorUrl}
                target="_blank"
                rel="noreferrer"
              >
                Sponsor ReadmeKit
              </ButtonLink>
            )}
            <Button
              variant="secondary"
              leadingIcon={RiBookOpenLine}
              onClick={() => {
                close();
                guide();
              }}
            >
              Guide
            </Button>
            <SocialButton
              brand="github"
              appearance="black"
              fullWidth
              onClick={() => {
                close();
                account();
              }}
              aria-label={
                viewer.login ? "GitHub account" : "Sign in with GitHub"
              }
            >
              {viewer.login ? (
                <span className="max-w-40 truncate">@{viewer.login}</span>
              ) : (
                "Sign in with GitHub"
              )}
            </SocialButton>
          </>
        }
      >
        {navigation(close)}
      </DashboardSidebar>
    );
  };
  return (
    <div className="relative flex h-dvh w-full gap-4 overflow-hidden bg-background-full p-3 lg:gap-6 lg:pe-6">
      {sidebar(false)}
      <Drawer
        placement="start"
        size="sm"
        isOpen={navOpen}
        onOpenChange={setNavOpen}
      >
        <DrawerHeader title="ReadmeKit" />
        {navOpen && sidebar(true)}
      </Drawer>
      <main
        id="workspace"
        className="relative flex min-h-0 min-w-0 flex-1 justify-center overflow-x-hidden overflow-y-auto bg-background-full"
      >
        <div className="flex w-full max-w-[1440px] flex-col gap-5 sm:px-1">
          <header className="flex items-center justify-between gap-2 pt-3">
            <div className="flex min-w-0 items-center gap-2">
              <Button
                variant="secondary"
                iconOnly
                leadingIcon={RiMenuLine}
                aria-label="Open navigation"
                size="small"
                onClick={() => setNavOpen(true)}
                className="lg:hidden"
              />
              <div className="flex items-center gap-1 font-semibold tracking-tight lg:hidden">
                <img width="27" height="27" src="/icon.svg" alt="" />
                ReadmeKit
              </div>
              <h1 className="max-lg:sr-only text-title-2-semibold">{title}</h1>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <ButtonLink
                variant="secondary"
                size="small"
                leadingIcon={RiStarLine}
                href={projectUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="Star ReadmeKit on GitHub"
                className="[&>svg]:text-amber-500"
              >
                <span className="hidden sm:inline">
                  {viewer.starred ? "Starred" : "Star on GitHub"}
                </span>
                <span className="sm:hidden">
                  {viewer.starred ? "Starred" : "Star"}
                </span>
              </ButtonLink>
              <Button
                variant="secondary"
                size="small"
                iconOnly
                leadingIcon={dark ? RiSunLine : RiMoonLine}
                onClick={toggleMode}
                aria-label={dark ? "Use light mode" : "Use dark mode"}
              />
            </div>
          </header>
          {children}
        </div>
      </main>
    </div>
  );
}
