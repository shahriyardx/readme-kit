import { RiAddLine, RiLockLine } from "@remixicon/react";
import { useState } from "react";
import { Counter } from "@/components/base/badges/counter";
import { SearchField } from "@/components/base/search-field/search-field";
import { cards, type Options, type Source, slugs } from "@/lib/model";
import { availableCards } from "@/lib/readme";
import { GalleryPicture } from "./design";

export function CardLibrary({
  source,
  options,
  locked,
  select,
}: {
  source: Source;
  options: Options[];
  locked: (index: number) => boolean;
  select: (index: number) => void;
}) {
  const [query, setQuery] = useState("");
  const matches = availableCards(source, locked, query);
  return (
    <section
      aria-label="Card library"
      className="cardLibrary flex flex-col min-h-0 flex-1"
    >
      <div className="sidebarTitle flex items-center justify-between">
        <h2>Card library</h2>
        <Counter>{matches.length}</Counter>
      </div>
      <SearchField
        aria-label="Search card library"
        placeholder="Search cards"
        shape="rounded"
        size="small"
        value={query}
        onChange={setQuery}
      />
      <div className="mt-2 space-y-1 overflow-y-auto [scrollbar-width:thin]">
        {matches.map((index) => {
          const restricted = locked(index);
          return (
            <button
              key={slugs[index]}
              type="button"
              aria-label={
                restricted
                  ? "Unlock " + cards[index]
                  : "Add " + cards[index] + " to README"
              }
              title={
                restricted
                  ? "Star to unlock " + cards[index]
                  : "Add " + cards[index] + " to README"
              }
              onClick={() => select(index)}
              className="group flex w-full items-center gap-2 rounded-2lg text-left p-1.5 hover:bg-background-secondary-hover focus-visible:-outline-offset-2"
            >
              <span
                aria-hidden
                className="thumb w-16 shrink-0 bg-background-tertiary-default"
              >
                <GalleryPicture
                  thumbnail={restricted}
                  repo={source}
                  index={index}
                  options={options[index]}
                />
              </span>
              <span className="min-w-0 flex-1 text-[13px] leading-4 font-medium">
                {cards[index]}
              </span>
              {restricted ? (
                <RiLockLine
                  className="size-4 shrink-0 text-text-secondary"
                  aria-hidden
                />
              ) : (
                <RiAddLine
                  className="size-4 shrink-0 text-text-secondary group-hover:text-button-ghost-foreground"
                  aria-hidden
                />
              )}
            </button>
          );
        })}
        {!matches.length && (
          <div className="text-center p-2">
            <p className="muted">No cards match.</p>
            {query && (
              <button
                type="button"
                className="mt-2 text-caption-1-medium text-button-ghost-foreground"
                onClick={() => setQuery("")}
              >
                Clear search
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
