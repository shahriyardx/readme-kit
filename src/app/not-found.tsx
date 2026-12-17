import { RiArrowLeftLine } from "@remixicon/react";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/base/buttons/button";

export const metadata: Metadata = { title: "Page not found — ReadmeKit" };

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div className="flex max-w-sm flex-col items-center gap-4">
        <img width="40" height="40" src="/icon.svg" alt="ReadmeKit" />
        <p className="text-caption-1-medium text-text-secondary">404</p>
        <h1 className="text-title-2-semibold">Page not found</h1>
        <p className="text-text-secondary">
          This page doesn’t exist or has moved. Check the address, or start
          again from the card gallery.
        </p>
        <ButtonLink href="/" leadingIcon={RiArrowLeftLine}>
          Back to the gallery
        </ButtonLink>
      </div>
    </main>
  );
}
