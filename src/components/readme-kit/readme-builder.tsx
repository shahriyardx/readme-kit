"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  RiAddLine,
  RiArrowDownLine,
  RiArrowGoBackLine,
  RiArrowUpLine,
  RiCheckLine,
  RiDeleteBinLine,
  RiDragMove2Line,
  RiFileCopyLine,
  RiFileDownloadLine,
  RiFileTextLine,
  RiGithubLine,
  RiImageLine,
  RiLayoutColumnLine,
  RiLayoutGridLine,
  RiLockLine,
  RiPencilLine,
  RiSeparator,
  RiSettings3Line,
  RiText,
} from "@remixicon/react";
import { Maximize2, Minimize2 } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Counter } from "@/components/base/badges/counter";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { ModalFooter } from "@/components/base/modal/modal";
import { SearchField } from "@/components/base/search-field/search-field";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { Tab, TabList, TabPanel, Tabs } from "@/components/base/tabs/tabs";
import { Textarea } from "@/components/base/textarea/textarea";
import { layoutNames } from "@/lib/layouts";
import {
  available,
  badge,
  cards,
  isAccount,
  mix,
  type Options,
  resetOptions,
  type Source,
  slugs,
  themes,
} from "@/lib/model";
import {
  availableCards,
  cardOptions,
  type Graphic,
  graphic,
  importReadme,
  parseDraft,
  renderReadme,
  type Section,
  starter,
  templates,
} from "@/lib/readme";
import {
  type ProfileSection,
  profileSection,
  sectionMarkdown,
  showsLogos,
} from "@/lib/readme-sections";
import { Controls, Dialog, GalleryPicture, Picture } from "./design";
import {
  SectionButtons,
  SectionEditor,
  SectionSummary,
} from "./profile-sections";

function isOrigin(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.origin === value.replace(/\/$/, "");
  } catch {
    return false;
  }
}
const uid = () => crypto.getRandomValues(new Uint32Array(4)).join("-");
function TemplatePreview({
  source,
  sections,
}: {
  source: Source;
  sections: Section[];
}) {
  return (
    <span className="templatePreview" aria-hidden>
      {!sections.length ? (
        <RiAddLine className="size-7 text-text-secondary" />
      ) : (
        <span className="flex w-4/5 flex-col gap-2 rounded-lg border border-separator-border bg-background-full p-2 shadow-xs">
          {sections.slice(0, 4).map((section) => {
            if (section.kind !== "cards")
              return (
                <span key={section.id} className="space-y-1">
                  <span className="block rounded-full w-2/5 h-1.5 bg-foreground-icon-secondary" />
                  <span className="block rounded-full w-full h-1 bg-separator-border" />
                  <span className="block rounded-full w-3/4 h-1 bg-separator-border" />
                </span>
              );
            return (
              <span key={section.id} className="previewRow">
                {section.items.map((item) => (
                  <Picture
                    key={item.slug}
                    repo={source}
                    index={slugs.indexOf(item.slug)}
                    options={cardOptions(section.items, item)}
                  />
                ))}
              </span>
            );
          })}
        </span>
      )}
    </span>
  );
}
function SortRow({
  id,
  active,
  select,
  number,
  children,
  move,
  remove,
  first,
  last,
}: {
  id: string;
  active: boolean;
  select: () => void;
  number: number;
  children: ReactNode;
  move: (n: number) => void;
  remove: () => void;
  first: boolean;
  last: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });
  return (
    <div
      ref={setNodeRef}
      id={"readme-section-" + id}
      tabIndex={-1}
      role="group"
      aria-label={"Section " + number}
      onFocusCapture={select}
      onPointerDown={select}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 10 : undefined,
      }}
      className={
        "relative rounded-xl border bg-background-full p-2 shadow-xs scroll-mt-14 outline-none " +
        (isDragging || active
          ? "border-accent-500 ring-2 ring-accent-500/15"
          : "border-separator-border")
      }
    >
      <div className="rowTools flex items-center gap-1 mb-1">
        <Button
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          leadingIcon={RiDragMove2Line}
          iconOnly
          aria-label={"Move section " + number}
          variant="ghost"
          size="xs"
          className="touch-none cursor-grab! text-text-secondary"
        />
        <span className="mr-auto text-caption-1-medium text-text-secondary">
          Section {number}
        </span>
        <Button
          variant="ghost"
          size="xs"
          iconOnly
          leadingIcon={RiArrowUpLine}
          disabled={first}
          onClick={() => move(-1)}
          aria-label={"Move section " + number + " up"}
        />
        <Button
          variant="ghost"
          size="xs"
          iconOnly
          leadingIcon={RiArrowDownLine}
          disabled={last}
          onClick={() => move(1)}
          aria-label={"Move section " + number + " down"}
        />
        <Button
          variant="ghost"
          size="xs"
          iconOnly
          leadingIcon={RiDeleteBinLine}
          onClick={remove}
          aria-label={"Remove section " + number}
          className="text-text-secondary hover:text-text-destructive"
        />
      </div>
      {children}
    </div>
  );
}
type Props = {
  source: Source;
  options: Options[];
  embed: (i: number, o: Options) => string;
  locked: (i: number) => boolean;
  incoming: Graphic[] | null;
  consumed: () => void;
  unlock: (i: number) => void;
};
type Edit = {
  applyAll?: boolean;
  applyHeader?: boolean;
  row: string;
  position: number;
  item: Graphic;
};
export default function ReadmeBuilder({
  source,
  options,
  embed,
  locked,
  incoming,
  consumed,
  unlock,
}: Props) {
  const store = "bettergh:readme:1:" + source.name.toLowerCase();
  const [initial] = useState(() => {
    try {
      const data = localStorage.getItem(store);
      if (data) return { sections: parseDraft(data), issue: "" };
    } catch {
      return {
        sections: [],
        issue: "Saved draft unavailable. Copy this README before leaving.",
      };
    }
    return { sections: incoming ? [] : starter(source, 0), issue: "" };
  });
  const [issue, setIssue] = useState(initial.issue);
  const [blocks, setBlocks] = useState<Section[]>(initial.sections);
  const [undo, setUndo] = useState<Section[][]>([]);
  const [dialog, setDialog] = useState<"cards" | "template" | "host" | null>(
    null,
  );
  const [section, setSection] = useState<ProfileSection | null>(null);
  const [pairRow, setPairRow] = useState("");
  const [editing, setEditing] = useState<Edit | null>(null);
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [activeRow, setActiveRow] = useState<string | null>(null);
  const [recent, setRecent] = useState<{ id: string; name: string } | null>(
    null,
  );
  useEffect(() => {
    if (!recent) return;
    const frame = requestAnimationFrame(() => {
      document
        .getElementById("preview-" + recent.id)
        ?.scrollIntoView({ block: "nearest" });
    });
    const timer = setTimeout(() => setRecent(null), 4000);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [recent]);
  const [host, setHost] = useState(() => {
    try {
      const saved = localStorage.getItem("bettergh:host");
      if (saved && isOrigin(saved)) return saved;
    } catch {}
    return window.location.origin;
  });
  function applyHost(origin: string) {
    setHost(origin);
    setDialog(null);
    setCopied(false);
    try {
      localStorage.setItem("bettergh:host", origin);
    } catch {}
  }
  // Light-style cards get a dark version for GitHub's dark mode. On by default.
  const [darkCards, setDarkCards] = useState(() => {
    try {
      return localStorage.getItem("bettergh:dark-cards") !== "off";
    } catch {
      return true;
    }
  });
  function toggleDarkCards(on: boolean) {
    setDarkCards(on);
    setCopied(false);
    try {
      localStorage.setItem("bettergh:dark-cards", on ? "on" : "off");
    } catch {}
  }
  const [address, setAddress] = useState(host);
  const [tab, setTab] = useState("preview");
  // Markdown typed in the Markdown tab, until it is applied or discarded.
  const [draft, setDraft] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [pulling, setPulling] = useState(false);
  function load(markdown: string) {
    change(importReadme(markdown));
    setDraft(null);
  }
  async function pull() {
    setPulling(true);
    setNotice("");
    const repo = isAccount(source)
      ? source.name + "/" + source.name
      : source.name;
    try {
      // Raw files have no API rate limit. The name is case sensitive there.
      let response: Response | undefined;
      for (const name of ["README.md", "readme.md", "Readme.md"]) {
        response = await fetch(
          "https://raw.githubusercontent.com/" + repo + "/HEAD/" + name,
          { cache: "no-store" },
        );
        if (response.status !== 404) break;
      }
      if (response?.status === 404)
        throw new Error(repo + " has no README.md yet.");
      if (!response?.ok)
        throw new Error("GitHub did not send the README. Try again later.");
      load(await response.text());
      setNotice(
        "Loaded README.md from " + repo + ". Undo restores your draft.",
      );
    } catch (error) {
      setNotice(
        error instanceof Error && !(error instanceof TypeError)
          ? error.message
          : "Could not reach GitHub. Check your connection.",
      );
    } finally {
      setPulling(false);
    }
  }
  const raw = useRef<HTMLTextAreaElement>(null);
  const sectionList = useRef<HTMLDivElement>(null);
  const lastText = useRef("");
  const added = useRef<Graphic[] | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  function undoChange() {
    if (!undo.length) return;
    setBlocks(undo.at(-1)!);
    setUndo(undo.slice(0, -1));
    lastText.current = "";
    setCopied(false);
    setRecent(null);
  }
  function change(next: Section[], textId = "") {
    setRecent(null);
    if (!textId || lastText.current !== textId)
      setUndo((old) => [...old.slice(-29), blocks]);
    lastText.current = textId;
    setCopied(false);
    setBlocks(next);
  }
  function append(block: Section) {
    change([...blocks, block]);
    requestAnimationFrame(() => {
      const list = sectionList.current;
      if (list) list.scrollTop = list.scrollHeight;
    });
  }
  useEffect(() => {
    if (!incoming || added.current === incoming) return;
    added.current = incoming;
    const id = uid();
    append({ id, kind: "cards", items: incoming });
    setActiveRow(id);
    setRecent({
      id,
      name: incoming.map((item) => cards[slugs.indexOf(item.slug)]).join(" + "),
    });
    setTab("preview");
    if (window.matchMedia("(max-width: 860px)").matches) setShowPreview(true);
    consumed();
  }, [incoming]);
  useEffect(() => {
    if (issue) return;
    try {
      localStorage.setItem(store, JSON.stringify(blocks));
    } catch {
      setIssue("Browser storage unavailable. Copy your README before leaving.");
    }
  }, [blocks, store, issue]);
  const { markdown, missing } = renderReadme(
    source,
    blocks,
    host,
    embed,
    darkCards,
  );
  function pick(row = "") {
    setPairRow(row);
    setQuery("");
    setDialog("cards");
  }
  function insert(i: number) {
    if (locked(i)) {
      unlock(i);
      return;
    }
    const item = graphic(i, options[i]);
    if (pairRow)
      change(
        blocks.map((b) =>
          b.id === pairRow && b.kind === "cards"
            ? { ...b, items: [...b.items, item] }
            : b,
        ),
      );
    else append({ id: uid(), kind: "cards", items: [item] });
    setDialog(null);
  }
  function remove(id: string) {
    change(blocks.filter((b) => b.id !== id));
  }
  function replaceItem(
    row: string,
    position: number,
    item?: Graphic,
    applyAll = false,
    applyHeader = false,
  ) {
    change(
      blocks.flatMap((b): Section[] => {
        if (b.kind !== "cards") return [b];
        const items = b.items.map((current) => {
          if (
            !item ||
            badge(slugs.indexOf(current.slug)) !==
              badge(slugs.indexOf(item.slug))
          )
            return current;
          const options = { ...current.options };
          if (applyAll) options.radius = item.options.radius;
          if (applyHeader) {
            options.hideHeader =
              item.options.hideHeader || item.options.minimal || undefined;
            if (!options.hideHeader) options.minimal = undefined;
          }
          return { ...current, options };
        });
        if (b.id !== row) return [{ ...b, items }];
        if (item) items[position] = item;
        else items.splice(position, 1);
        return items.length ? [{ ...b, items }] : [];
      }),
    );
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setShowPreview(true);
      setTab("source");
      requestAnimationFrame(() => {
        raw.current?.focus();
        raw.current?.select();
      });
    }
  }
  function download() {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob([markdown + "\n"], { type: "text/markdown;charset=utf-8" }),
    );
    link.download = "README.md";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  }
  const matches = availableCards(source, locked, query, !!pairRow);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(
    new URL(host).hostname,
  );
  const hasImages = blocks.some(
    (b) => b.kind === "cards" || (b.kind === "profile" && showsLogos(b)),
  );
  const validHost = isOrigin(address);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-title-3-medium">README.md</h2>
        <div className="builderActions flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            leadingIcon={RiLayoutGridLine}
            onClick={() => setDialog("template")}
          >
            Templates
          </Button>
          <Button
            variant="secondary"
            leadingIcon={RiGithubLine}
            disabled={pulling}
            onClick={pull}
          >
            {pulling ? "Pulling…" : "Pull from GitHub"}
          </Button>
          <Button
            iconOnly
            variant="secondary"
            aria-label="Download README.md"
            title="Download README.md"
            leadingIcon={RiFileDownloadLine}
            disabled={!markdown}
            onClick={download}
          />
          <Button
            leadingIcon={copied ? RiCheckLine : RiFileCopyLine}
            disabled={!markdown}
            onClick={copy}
          >
            {copied ? "Copied" : "Copy Markdown"}
          </Button>
        </div>
      </div>
      {!showPreview && local && hasImages && (
        <div className="min-[861px]:hidden muted">
          Local links only.{" "}
          <button
            type="button"
            className="underline text-accent-600"
            onClick={() => {
              setAddress(host);
              setDialog("host");
            }}
          >
            Set an image host for GitHub
          </button>
        </div>
      )}
      {!showPreview && missing.length > 0 && (
        <div role="alert" className="min-[861px]:hidden notice">
          Remove or unlock unavailable cards before exporting.{" "}
          {missing.join(", ")}
        </div>
      )}
      <SegmentedControl
        aria-label="Builder view"
        className="builderMode"
        selectedKeys={[showPreview ? "preview" : "editor"]}
        onSelectionChange={(keys) => setShowPreview(keys.has("preview"))}
      >
        <SegmentedControlItem id="editor">Edit sections</SegmentedControlItem>
        <SegmentedControlItem id="preview">View README</SegmentedControlItem>
      </SegmentedControl>
      <div className="builderGrid pb-5" data-preview={showPreview}>
        <section className="sectionEditor surface min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-body-medium">
              Sections <Counter>{blocks.length}</Counter>
            </h2>
            <Button
              variant="secondary"
              size="small"
              leadingIcon={RiArrowGoBackLine}
              disabled={!undo.length}
              onClick={undoChange}
            >
              Undo
            </Button>
          </div>
          <p className="muted mt-2">
            {issue || "Drag sections to reorder. Draft saved in this browser."}
          </p>
          <div className="flex flex-wrap gap-1.5 my-3">
            <Button
              size="small"
              leadingIcon={RiImageLine}
              onClick={() => pick()}
            >
              Card
            </Button>
            <Button
              variant="secondary"
              size="small"
              leadingIcon={RiText}
              onClick={() =>
                append({ id: uid(), kind: "text", text: "## New section" })
              }
            >
              Text
            </Button>
            <Button
              variant="secondary"
              size="small"
              leadingIcon={RiSeparator}
              onClick={() => append({ id: uid(), kind: "divider" })}
            >
              Divider
            </Button>
          </div>
          <SectionButtons
            add={(type) => setSection(profileSection(source, type, uid()))}
          />
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={({ active, over }) => {
              if (over && active.id !== over.id)
                change(
                  arrayMove(
                    blocks,
                    blocks.findIndex((b) => b.id === active.id),
                    blocks.findIndex((b) => b.id === over.id),
                  ),
                );
            }}
          >
            <SortableContext
              items={blocks.map((b) => b.id)}
              strategy={verticalListSortingStrategy}
            >
              <div
                ref={sectionList}
                className="sectionList flex flex-col gap-2"
              >
                {blocks.map((b, n) => (
                  <SortRow
                    key={b.id}
                    id={b.id}
                    active={activeRow === b.id}
                    select={() => setActiveRow(b.id)}
                    number={n + 1}
                    remove={() => remove(b.id)}
                    move={(d) => change(arrayMove(blocks, n, n + d))}
                    first={n === 0}
                    last={n === blocks.length - 1}
                  >
                    {b.kind === "profile" ? (
                      <SectionSummary section={b} open={() => setSection(b)} />
                    ) : b.kind === "text" ? (
                      <Textarea
                        rows={2}
                        autoResize
                        maxRows={8}
                        aria-label={"Markdown section " + (n + 1)}
                        value={b.text}
                        onChange={(text) =>
                          change(
                            blocks.map((x) =>
                              x.id === b.id ? { ...b, text } : x,
                            ),
                            b.id,
                          )
                        }
                      />
                    ) : b.kind === "divider" ? (
                      <div className="flex items-center gap-2 px-2 py-1 text-caption-1-medium text-text-secondary">
                        <RiSeparator className="size-4" />
                        Divider
                        <hr className="flex-1 border-separator-border" />
                      </div>
                    ) : (
                      b.items.map((item, k) => {
                        const index = slugs.indexOf(item.slug);
                        return (
                          <div key={k} className="flex items-center gap-1 py-1">
                            <div className="min-w-0 flex-1 px-1">
                              <div className="text-body-medium truncate">
                                {cards[index]}
                              </div>
                              <div className="muted">
                                {locked(index)
                                  ? "Locked"
                                  : themes[item.options.theme] +
                                    (item.options.layout
                                      ? " · " + layoutNames[item.options.layout]
                                      : "")}
                              </div>
                            </div>
                            {b.items.length === 1 && !badge(index) && (
                              <Button
                                variant="secondary"
                                size="xs"
                                leadingIcon={RiLayoutColumnLine}
                                onClick={() => pick(b.id)}
                              >
                                Pair
                              </Button>
                            )}
                            {b.items.length > 1 && (
                              <Button
                                iconOnly
                                variant="secondary"
                                size="xs"
                                leadingIcon={RiDeleteBinLine}
                                aria-label={"Remove " + cards[index]}
                                onClick={() => replaceItem(b.id, k)}
                              />
                            )}
                            {locked(index) ? (
                              <Button size="xs" onClick={() => unlock(index)}>
                                Unlock
                              </Button>
                            ) : (
                              <Button
                                size="xs"
                                variant="secondary"
                                leadingIcon={RiPencilLine}
                                iconOnly
                                disabled={!available(source, index)}
                                aria-label={"Customize " + cards[index]}
                                onClick={() =>
                                  setEditing({ row: b.id, position: k, item })
                                }
                              />
                            )}
                          </div>
                        );
                      })
                    )}
                  </SortRow>
                ))}
              </div>
            </SortableContext>
          </DndContext>
          <Button
            className="w-full mt-3"
            variant="secondary"
            leadingIcon={RiAddLine}
            onClick={() => pick()}
          >
            Add card
          </Button>
        </section>
        <section className="surface min-w-0 self-start">
          <div className="mb-3 flex flex-wrap justify-between items-center gap-2">
            <span className="flex items-center gap-2 text-body-medium">
              <RiFileTextLine className="size-5" />
              Live preview
            </span>
            <div className="flex items-center gap-2">
              <Checkbox
                className="whitespace-nowrap"
                isSelected={darkCards}
                onChange={toggleDarkCards}
              >
                <span title="Light-style cards switch to a matching dark style for readers who use GitHub in dark mode">
                  Dark mode cards
                </span>
              </Checkbox>
              <Button
                size="small"
                variant="secondary"
                leadingIcon={RiSettings3Line}
                onClick={() => {
                  setAddress(host);
                  setDialog("host");
                }}
              >
                Image host
              </Button>
              <Button
                className="max-[861px]:hidden"
                size="small"
                variant="secondary"
                iconOnly
                leadingIcon={showPreview ? Minimize2 : Maximize2}
                aria-label={
                  showPreview ? "Show section editor" : "Expand preview"
                }
                title={showPreview ? "Show section editor" : "Expand preview"}
                onClick={() => setShowPreview(!showPreview)}
              />
            </div>
          </div>
          {host !== window.location.origin && hasImages && (
            <p className="muted mb-3 break-all">Images served from {host}</p>
          )}
          {local && hasImages && (
            <p className="notice mb-3">
              Local preview. Set a public ReadmeKit image host before publishing
              on GitHub.
            </p>
          )}
          {!!missing.length && (
            <p role="alert" className="notice mb-3">
              Remove or unlock unavailable cards before exporting.{" "}
              {missing.join(", ")}
            </p>
          )}
          {notice && (
            <p role="status" className="muted">
              {notice}
            </p>
          )}
          <Tabs
            selectedKey={tab}
            onSelectionChange={(key) => setTab(String(key))}
          >
            <TabList aria-label="README view">
              <Tab id="preview">Preview</Tab>
              <Tab id="source">Markdown</Tab>
            </TabList>
            <TabPanel id="preview">
              <div className="markdownPage">
                {!blocks.length && (
                  <p className="muted">
                    Choose a template or add a section to get started.
                  </p>
                )}
                {blocks.map((b) =>
                  b.kind === "profile" || b.kind === "text" ? (
                    <Markdown
                      key={b.id}
                      remarkPlugins={[remarkGfm]}
                      skipHtml
                      components={{
                        img: ({ alt, src }) =>
                          b.kind === "profile" &&
                          showsLogos(b) &&
                          typeof src === "string" &&
                          src.startsWith("/icons/") ? (
                            <img
                              className="readmeLogo"
                              src={src}
                              alt={alt}
                              title={alt}
                            />
                          ) : (
                            <span>{alt || "Image"}</span>
                          ),
                        a: ({ href, children }) => (
                          <a href={href} target="_blank" rel="noreferrer">
                            {children}
                          </a>
                        ),
                      }}
                    >
                      {b.kind === "profile" ? sectionMarkdown(b) : b.text}
                    </Markdown>
                  ) : b.kind === "divider" ? (
                    <hr key={b.id} />
                  ) : (
                    <div
                      key={b.id}
                      id={"preview-" + b.id}
                      className={
                        "previewRow scroll-mb-20 " +
                        (badge(slugs.indexOf(b.items[0].slug))
                          ? "inlineBadges"
                          : "")
                      }
                    >
                      {b.items.map((item, k) => {
                        const i = slugs.indexOf(item.slug);
                        return locked(i) || !available(source, i) ? (
                          <span key={k} className="notice">
                            {cards[i]} unavailable
                          </span>
                        ) : (
                          <Picture
                            key={k}
                            repo={source}
                            index={i}
                            options={cardOptions(b.items, item)}
                          />
                        );
                      })}
                    </div>
                  ),
                )}
              </div>
            </TabPanel>
            <TabPanel id="source">
              <textarea
                aria-label="README Markdown"
                ref={raw}
                value={draft ?? markdown}
                onChange={(e) => setDraft(e.target.value)}
                spellCheck={false}
                className="w-full min-h-96 rounded-xl bg-background-secondary-default p-4 font-mono text-sm"
              />
              {draft !== null && (
                <div className="mt-3 flex items-center justify-end gap-2">
                  <span className="muted mr-auto">
                    Card images become cards again. Other Markdown stays as
                    text.
                  </span>
                  <Button variant="secondary" onClick={() => setDraft(null)}>
                    Discard
                  </Button>
                  <Button
                    onClick={() => {
                      load(draft);
                      setNotice("");
                    }}
                  >
                    Apply changes
                  </Button>
                </div>
              )}
            </TabPanel>
          </Tabs>
        </section>
      </div>
      {recent && (
        <div className="fixed bottom-5 right-5 z-20 flex items-center gap-2 rounded-xl border border-separator-border bg-background-full py-2 pl-3 pr-2 shadow-lg max-w-[calc(100vw-40px)]">
          <RiCheckLine className="size-5 shrink-0 text-button-ghost-foreground" />
          <span role="status" className="text-body-medium truncate">
            {recent.name} added
          </span>
          <Button
            variant="ghost"
            size="small"
            aria-label="Undo addition"
            onClick={undoChange}
          >
            Undo
          </Button>
        </div>
      )}
      {section && (
        <SectionEditor
          section={section}
          existing={blocks.some((b) => b.id === section.id)}
          update={setSection}
          source={source}
          close={() => setSection(null)}
          save={() => {
            if (blocks.some((b) => b.id === section.id))
              change(blocks.map((b) => (b.id === section.id ? section : b)));
            else append(section);
            setSection(null);
          }}
        />
      )}
      {dialog === "template" && (
        <Dialog
          name="README templates"
          size="xl"
          close={() => setDialog(null)}
          description="Choose a starting point for this source. Undo restores the previous draft."
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {templates(source).map((t, n) => {
              const sections = starter(source, n);
              return (
                <Button
                  key={t.name}
                  className="h-auto items-start justify-start text-left p-1.5 whitespace-normal [&>span]:w-full [&>span]:p-0"
                  variant="secondary"
                  onClick={() => {
                    setActiveRow(null);
                    change(sections);
                    setDialog(null);
                  }}
                >
                  <span className="block w-full">
                    <TemplatePreview source={source} sections={sections} />
                    <span className="block px-1 pt-2 text-body-medium">
                      {t.name}
                    </span>
                    <span className="block px-1 pb-1 muted">
                      {t.description}
                    </span>
                  </span>
                </Button>
              );
            })}
          </div>
        </Dialog>
      )}
      {dialog === "cards" && (
        <Dialog
          name={pairRow ? "Choose a second card" : "Add a card"}
          size="xl"
          close={() => setDialog(null)}
          description="Choose a card to add. Star the project to unlock designs marked with a lock."
        >
          <SearchField
            aria-label="Search cards"
            shape="rounded"
            placeholder="Search cards"
            value={query}
            onChange={setQuery}
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-3">
            {matches.map((i) => (
              <button
                type="button"
                key={i}
                onClick={() => insert(i)}
                aria-label={locked(i) ? "Unlock " + cards[i] : cards[i]}
                className="text-left text-caption-1-medium hover:text-accent-600"
              >
                <span className="thumb mb-1">
                  <GalleryPicture
                    thumbnail={locked(i)}
                    index={i}
                    repo={source}
                    options={options[i]}
                  />
                </span>
                <span className="flex items-center gap-1.5">
                  {locked(i) && (
                    <RiLockLine
                      className="size-4 text-text-secondary"
                      aria-hidden
                    />
                  )}
                  {cards[i]}
                </span>
              </button>
            ))}
          </div>
          {!matches.length && (
            <p className="muted py-3">No available cards match this search.</p>
          )}
        </Dialog>
      )}
      {dialog === "host" && (
        <Dialog
          name="Image host"
          close={() => setDialog(null)}
          description="Use a public ReadmeKit deployment. This browser remembers the host for all drafts. Premium links require the same signing key."
          footer={
            <ModalFooter>
              <Button
                variant="secondary"
                onClick={() => {
                  applyHost(window.location.origin);
                }}
              >
                Use current site
              </Button>
              <Button
                disabled={!validHost}
                onClick={() => {
                  applyHost(new URL(address).origin);
                }}
              >
                Apply
              </Button>
            </ModalFooter>
          }
        >
          <Input
            label="HTTPS origin"
            value={address}
            placeholder="https://readmekit.example"
            onChange={setAddress}
          />
        </Dialog>
      )}
      {editing && (
        <Dialog
          name={"Customize " + cards[slugs.indexOf(editing.item.slug)]}
          size="studio"
          close={() => setEditing(null)}
          footer={
            <ModalFooter>
              <Button variant="secondary" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  replaceItem(
                    editing.row,
                    editing.position,
                    editing.item,
                    editing.applyAll,
                    editing.applyHeader,
                  );
                  setEditing(null);
                }}
              >
                Apply changes
              </Button>
            </ModalFooter>
          }
        >
          {(() => {
            const index = slugs.indexOf(editing.item.slug);
            const b = blocks.find((x) => x.id === editing.row);
            const pair = b?.kind === "cards" && b.items.length > 1;
            const update = (patch: Partial<Options>) =>
              setEditing({
                ...editing,
                item: graphic(index, { ...editing.item.options, ...patch }),
              });
            return (
              <div className="studio">
                <div className="canvas">
                  <Picture
                    index={index}
                    repo={source}
                    options={
                      pair
                        ? { ...editing.item.options, size: "pair" }
                        : editing.item.options
                    }
                  />
                </div>
                <Controls
                  repo={source}
                  index={index}
                  options={editing.item.options}
                  update={update}
                  headerAction={
                    <Checkbox
                      isSelected={!!editing.applyHeader}
                      onChange={(applyHeader) =>
                        setEditing({ ...editing, applyHeader })
                      }
                    >
                      Apply to all cards in this README
                    </Checkbox>
                  }
                  radiusAction={
                    <Checkbox
                      isSelected={!!editing.applyAll}
                      onChange={(applyAll) =>
                        setEditing({ ...editing, applyAll })
                      }
                    >
                      Use radius for all {badge(index) ? "badges" : "cards"} in
                      this README
                    </Checkbox>
                  }
                  reset={() => update(resetOptions(mix[index]))}
                  paired={pair}
                />
              </div>
            );
          })()}
        </Dialog>
      )}
    </>
  );
}
