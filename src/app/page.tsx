"use client";

import {
  RiAddLine,
  RiApps2Line,
  RiArrowLeftLine,
  RiArrowRightLine,
  RiAwardLine,
  RiBarChartLine,
  RiBookMarkedLine,
  RiFileTextLine,
  RiFileZipLine,
  RiGithubLine,
  RiImageLine,
  RiLayoutGridLine,
  RiPaletteLine,
  RiPriceTag3Line,
  RiShareLine,
  RiStarLine,
  RiTeamLine,
  RiUserLine,
} from "@remixicon/react";
import {
  ChevronDown,
  Download,
  LoaderCircle,
  LockKeyhole,
  Star,
} from "lucide-react";
import dynamic from "next/dynamic";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/application/app-shell/app-shell";
import { NavItem } from "@/components/application/dashboard/dashboard-sidebar";
import { Chip } from "@/components/base/badges/chip";
import { Counter } from "@/components/base/badges/counter";
import { Button } from "@/components/base/buttons/button";
import { CloseButton } from "@/components/base/buttons/close-button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import { ModalFooter } from "@/components/base/modal/modal";
import { SearchField } from "@/components/base/search-field/search-field";
import { Tab, TabList, TabPanel, Tabs } from "@/components/base/tabs/tabs";
import { AccessDialog } from "@/components/readme-kit/access-dialog";
import { CardLibrary } from "@/components/readme-kit/card-library";
import {
  Choice,
  Controls,
  Dialog,
  GalleryPicture,
  Picture,
} from "@/components/readme-kit/design";
import { Embed } from "@/components/readme-kit/embed";
import { Guide } from "@/components/readme-kit/guide";
import { StylePicker } from "@/components/readme-kit/style-picker";
import { client, useAccess } from "@/hooks/use-access";
import { needsStar } from "@/lib/access";
import { download, type Format } from "@/lib/download";
import example from "@/lib/example.json";
import { layoutNames, layoutsFor } from "@/lib/layouts";
import {
  available,
  badge,
  cards,
  darkVariant,
  defaults,
  defaultTheme,
  groups,
  isAccount,
  mix,
  type Options,
  parseRepo,
  parseUser,
  resetOptions,
  type Source,
  sizes,
  slugs,
  themes,
} from "@/lib/model";
import { type Graphic, graphic } from "@/lib/readme";

const ReadmeBuilder = dynamic(
  () => import("@/components/readme-kit/readme-builder"),
  {
    ssr: false,
    loading: () => <p className="muted">Loading builder…</p>,
  },
);
const allImages = "All images";
const icons: Record<string, typeof RiStarLine> = {
  Stars: RiStarLine,
  Activity: RiBarChartLine,
  Community: RiTeamLine,
  Releases: RiPriceTag3Line,
  Repository: RiBookMarkedLine,
  README: RiFileTextLine,
  Sharing: RiShareLine,
  Badges: RiAwardLine,
  Profile: RiUserLine,
  Projects: RiApps2Line,
};

function optionsFor(theme: number) {
  return mix.map((i) => defaults(theme === -1 ? i : theme));
}
// Shown to signed-out visitors who have not picked a profile yet.
const defaultProfile = "shadcn";

export default function Gallery() {
  const [repo, setRepo] = useState<Source>(example);
  const profile = isAccount(repo);
  const [builder, setBuilder] = useState(false);
  const [incoming, setIncoming] = useState<Graphic[] | null>(null);
  const [query, setQuery] = useState("");
  const [openingProfile, setOpeningProfile] = useState(true);
  function preferredProfile() {
    return parseUser(input) || lastUser.current || viewer.login;
  }
  function openProfile(target = preferredProfile()) {
    if (!target && repo.name !== example.name) target = repo.name.split("/")[0];
    setInput(target || defaultProfile);
    load(target || defaultProfile, theme, !target);
  }
  function navigate(toBuilder: boolean, keepSource = false) {
    setOpeningProfile(toBuilder && !builder && !profile && !keepSource);
    setBuilder(toBuilder);
    const url = new URL(window.location.href);
    url.hash = toBuilder ? "builder" : "";
    if (keepSource) url.searchParams.set(profile ? "user" : "repo", repo.name);
    window.history.replaceState(null, "", url);
    document.getElementById("workspace")?.scrollTo(0, 0);
  }
  function showCategory(group: string) {
    setCategory(group);
    setQuery("");
    navigate(false);
  }
  function add(items: Graphic[]) {
    setIncoming(items);
    close();
    navigate(true, true);
  }

  const [unlock, setUnlock] = useState<number | null>(null);
  const [authError, setAuthError] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  const [onlyFree, setOnlyFree] = useState(false);

  const lastRepo = useRef(example.name);
  const usingFallback = useRef(false);
  const lastUser = useRef("");
  const [input, setInput] = useState(example.name);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [stale, setStale] = useState(false);
  const [theme, setTheme] = useState(-1);
  const [options, setOptions] = useState(() => optionsFor(-1));
  const [partner, setPartner] = useState(-1);
  const [category, setCategory] = useState(allImages);
  const [active, setActive] = useState<number | null>(null);
  const [dark, setDark] = useState(false);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  const [panel, setPanel] = useState<
    "guide" | "styles" | "download" | "access" | null
  >(null);
  const { viewer, check, checking, locked, embed } = useAccess(
    repo.name,
    panel === "access",
  );
  const [busy, setBusy] = useState(false);
  const [exportError, setExportError] = useState("");
  const controller = useRef<AbortController | null>(null);
  const search = useRef<HTMLInputElement>(null);
  // fallback: a profile nobody picked, so keep it out of the URL and history.
  async function load(input: string, selectedStyle = theme, fallback = false) {
    controller.current?.abort();
    const user = parseUser(input);
    const name = user || parseRepo(input);
    setError("");
    setPending(false);
    if (!name) {
      setError("Enter a username, owner/repo or public GitHub URL.");
      search.current?.focus();
      return;
    }
    const request = new AbortController();
    controller.current = request;
    setPending(true);
    try {
      const res = await fetch(
        (user ? "/api/user?user=" : "/api/repository?repo=") +
          encodeURIComponent(name),
        { signal: request.signal },
      );
      const result = await res.json();
      if (request.signal.aborted) return;
      if (!res.ok) {
        setError(result.error || "Unable to load GitHub data.");
        return;
      }
      usingFallback.current = fallback;
      if (user && !fallback) {
        lastUser.current = result.data.name;
        try {
          localStorage.setItem("bettergh:last-profile", result.data.name);
        } catch {}
      } else if (!user) lastRepo.current = result.data.name;
      setRepo(result.data);
      setStale(result.stale);
      setOptions(optionsFor(selectedStyle));
      setCategory(allImages);
      setQuery("");
      setPartner(-1);
      setActive(null);
      setInput((value) => (value === input ? result.data.name : value));
      window.history.replaceState(
        null,
        "",
        (fallback ? "/" : (user ? "/?user=" : "/?repo=") + result.data.name) +
          window.location.hash,
      );
    } catch {
      if (!request.signal.aborted)
        setError("Could not connect. Check your network and try again.");
    } finally {
      if (!request.signal.aborted) setPending(false);
    }
  }
  useEffect(() => {
    try {
      lastUser.current =
        parseUser(localStorage.getItem("bettergh:last-profile") || "") || "";
      setDark(localStorage.getItem("bettergh-mode") === "dark");
    } catch {}
    const params = new URLSearchParams(window.location.search);
    const auth = params.get("auth");
    const initialBuilder =
      window.location.hash === "#builder" || params.get("view") === "builder";
    setBuilder(initialBuilder);
    params.delete("view");
    const style = themes.findIndex((t) => t === params.get("style"));
    if (auth) {
      if (style >= 0) selectTheme(style);
      const card = slugs.findIndex((s) => s === params.get("card"));
      setUnlock(card >= 0 && needsStar(card) ? card : null);
      setPanel("access");

      if (auth !== "ok")
        setAuthError(
          auth === "cancelled"
            ? "Sign-in was cancelled."
            : "Sign-in failed or expired. Please try again.",
        );
      for (const key of ["auth", "style", "card"]) params.delete(key);
      window.history.replaceState(
        null,
        "",
        "/?" + params + (initialBuilder ? "#builder" : ""),
      );
    }
    const param = params.get("user") || params.get("repo");
    if (param) setInput(param);
    setOpeningProfile(!param);
    if (param) load(param, style);
    return () => controller.current?.abort();
  }, []);
  useEffect(() => {
    if (!openingProfile || !viewer.source) return;
    setOpeningProfile(false);
    openProfile(viewer.login || preferredProfile());
  }, [openingProfile, viewer.source]);
  const profileTab = openingProfile || (pending ? !!parseUser(input) : profile);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    load(input);
  };
  const selectTheme = (value: number) => {
    setTheme(value);
    setOptions((prev) =>
      prev.map((o, i) => ({
        ...o,
        theme: value < 0 ? defaultTheme(i, o.layout) : value,
        accent: "",
      })),
    );
  };
  const update = (values: Partial<Options>) =>
    setOptions((prev) =>
      prev.map((o, i) => (i === active ? { ...o, ...values } : o)),
    );
  const openAccess = (index: number | null = null) => {
    setUnlock(index);
    setPanel("access");
    setAuthError("");
  };
  const close = () => {
    setUnlock(null);
    setPartner(-1);
    setPanel(null);
    setActive(null);
    setExportError("");
  };
  async function save(format: Format) {
    if (busy) return;
    setBusy(true);
    setExportError("");
    try {
      const exportingLockedTemplate =
        active === null
          ? !onlyFree && viewer.starred
          : needsStar(active) || (other >= 0 && needsStar(other));
      if (exportingLockedTemplate && !(await check())?.starred) {
        setExportError(
          "Verify your GitHub star again to download these designs.",
        );
        return;
      }
      await download(
        repo,
        second
          ? options.map((entry, j) => (j === other ? second : entry))
          : options,
        format,
        active ?? undefined,
        second ? other : undefined,
        (j) => !locked(j) && (!onlyFree || !needsStar(j)),
      );
      setPanel(null);
    } catch {
      setExportError("Download failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  const ready = cards.map((_, i) => i).filter((i) => available(repo, i));
  const matching = ready.filter((j) => !onlyFree || !needsStar(j));
  const categories = [allImages, ...new Set(matching.map((i) => groups[i]))];
  const visible = matching.filter(
    (i) =>
      (category === allImages || groups[i] === category) &&
      cards[i].toLowerCase().includes(query.trim().toLowerCase()),
  );
  const downloadable = matching.filter((j) => !locked(j));
  const loginQuery = new URLSearchParams(
    usingFallback.current ? {} : { [profile ? "user" : "repo"]: repo.name },
  );
  if (builder) loginQuery.set("view", "builder");
  if (theme >= 0) loginQuery.set("style", themes[theme]);
  if (unlock !== null) loginQuery.set("card", slugs[unlock]);
  async function signIn() {
    setSigningIn(true);
    try {
      const result = await client.signIn.social({
        provider: "github",
        callbackURL: "/?" + loginQuery + "&auth=ok",
        errorCallbackURL: "/?" + loginQuery + "&auth=failed",
      });
      if (result.error) throw result.error;
    } catch {
      setAuthError("GitHub sign-in failed. Please try again.");
      setSigningIn(false);
    }
  }
  const targetReady =
    !pending && !openingProfile && unlock !== null && ready.includes(unlock);
  useEffect(() => {
    if (
      panel === "access" &&
      !pending &&
      !checking &&
      viewer.source === repo.name &&
      viewer.starred &&
      targetReady
    ) {
      setPanel(null);
      if (!builder) setActive(unlock);
    }
  }, [
    viewer,
    checking,
    pending,
    repo.name,
    targetReady,
    unlock,
    panel,
    builder,
  ]);
  const i = active ?? 0,
    o = options[i];
  const size = o.size || "landscape";
  const other =
    size === "pair" &&
    downloadable.includes(partner) &&
    partner !== i &&
    !badge(partner)
      ? partner
      : -1;
  const second =
    other < 0 ? undefined : { ...options[other], size: "pair" as const };

  const darkPath = (index: number, options: Options) => {
    const dark = darkVariant(options);
    return dark ? embed(index, dark) : undefined;
  };
  const styleSample =
    visible.find((index) => !badge(index)) ??
    ready.find((index) => !badge(index)) ??
    ready[0];
  const adjacent = (delta: number) => {
    const sequence = visible.filter((j) => !locked(j));
    const at = sequence.indexOf(i);
    setPartner(-1);
    setActive(sequence[(at + sequence.length + delta) % sequence.length]);
  };
  const pageTitle = builder ? "README builder" : "Card gallery";
  function toggleMode() {
    setDark(!dark);
    try {
      localStorage.setItem("bettergh-mode", dark ? "light" : "dark");
    } catch {}
  }
  return (
    <>
      <AppShell
        title={pageTitle}
        viewer={viewer}
        dark={dark}
        toggleMode={toggleMode}
        account={() => openAccess()}
        guide={() => setPanel("guide")}
        navigation={(dismiss) => (
          <>
            <nav aria-label="Workspace" className="space-y-1">
              <NavItem
                icon={RiLayoutGridLine}
                label="Card gallery"
                isSelected={!builder}
                href="/"
                onClick={() => {
                  navigate(false);
                  dismiss();
                }}
              />
              <NavItem
                icon={RiFileTextLine}
                label="README builder"
                isSelected={builder}
                href="#builder"
                onClick={() => {
                  navigate(true);
                  dismiss();
                }}
              />
            </nav>
            <div
              className={
                "border-t border-separator-border pt-4" +
                (builder ? " flex min-h-0 flex-1 flex-col" : "")
              }
            >
              {builder ? (
                openingProfile || pending ? (
                  <p className="muted px-2">Loading cards…</p>
                ) : (
                  <CardLibrary
                    key={repo.name}
                    source={repo}
                    options={options}
                    locked={locked}
                    select={(index) => {
                      dismiss();
                      if (locked(index)) openAccess(index);
                      else setIncoming([graphic(index, options[index])]);
                    }}
                  />
                )
              ) : (
                <>
                  <div className="sidebarTitle">Categories</div>
                  <div
                    role="group"
                    aria-label="Categories"
                    className="space-y-0.5"
                  >
                    {categories.map((group) => {
                      const Icon = icons[group] || RiImageLine;
                      const count =
                        group === allImages
                          ? matching.length
                          : matching.filter((j) => groups[j] === group).length;
                      return (
                        <button
                          key={group}
                          type="button"
                          className="sidebarRow"
                          aria-label={group}
                          aria-pressed={category === group}
                          disabled={openingProfile || pending}
                          onClick={() => {
                            showCategory(group);
                            dismiss();
                          }}
                        >
                          <Icon aria-hidden className="size-5" />
                          {group}
                          <Counter className="ml-auto min-w-5 tabular-nums">
                            {count}
                          </Counter>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </>
        )}
      >
        <Tabs
          className="sourceTabs"
          keyboardActivation="manual"
          isDisabled={pending || openingProfile}
          selectedKey={profileTab ? "profile" : "repository"}
          onSelectionChange={(key) => {
            const nextProfile = key === "profile";
            if (nextProfile === profile) return;
            if (nextProfile) return openProfile();
            const target = parseRepo(input) || lastRepo.current;
            setInput(target);
            load(target);
          }}
        >
          <TabList aria-label="Image source">
            <Tab icon={RiUserLine} id="profile">
              Profile
            </Tab>
            <Tab icon={RiBookMarkedLine} id="repository">
              Repository
            </Tab>
          </TabList>
          <TabPanel id={profileTab ? "profile" : "repository"}>
            <form onSubmit={submit} className="flex gap-2 min-w-0 flex-1">
              <Input
                aria-label="GitHub username or repository"
                placeholder={
                  profileTab
                    ? "GitHub username or profile URL"
                    : "Owner/repository or GitHub URL"
                }
                fieldClassName="bg-background-full border border-border-button-default shadow-xs"
                className="flex-1 min-w-0"
                leadingIcon={RiGithubLine}
                value={openingProfile ? "" : input}
                isDisabled={openingProfile}
                onChange={(value) => {
                  setInput(value);
                  setError("");
                }}
                ref={search}
                onFocus={() => search.current?.select()}
              />
              <Button
                type="submit"
                disabled={pending || openingProfile}
                trailingIcon={
                  pending || openingProfile ? LoaderCircle : RiArrowRightLine
                }
                aria-label="Generate images"
              >
                {pending || openingProfile ? "Loading" : "Generate"}
              </Button>
            </form>
          </TabPanel>
        </Tabs>
        {error && (
          <div
            className="notice flex items-center justify-between"
            role="alert"
          >
            {error}
            <CloseButton
              size="sm"
              aria-label="Dismiss"
              onClick={() => setError("")}
            />
          </div>
        )}
        {stale && (
          <span className="muted">
            Showing a saved snapshot for {repo.name}.
          </span>
        )}
        {openingProfile || pending ? (
          <p role="status" className="muted">
            Loading source…
          </p>
        ) : builder ? (
          <ReadmeBuilder
            key={repo.name}
            source={repo}
            options={options}
            embed={embed}
            locked={locked}
            incoming={incoming}
            consumed={() => setIncoming(null)}
            unlock={openAccess}
          />
        ) : (
          <>
            <div className="galleryTools">
              <h2 className="flex gap-2 items-center text-title-3-medium">
                {category}
                <Counter>{visible.length}</Counter>
              </h2>
              <SearchField
                aria-label="Search templates"
                placeholder="Search"
                value={query}
                onChange={setQuery}
                shape="rounded"
                className="gallerySearch"
              />
              <Checkbox
                className="freeToggle whitespace-nowrap"
                isSelected={onlyFree}
                onChange={(checked) => {
                  setOnlyFree(checked);
                  if (
                    checked &&
                    !ready.some((j) => groups[j] === category && !needsStar(j))
                  )
                    setCategory(allImages);
                }}
              >
                Free only
              </Checkbox>
              <Button
                variant="secondary"
                aria-label="Gallery styles"
                onClick={() => setPanel("styles")}
                leadingIcon={RiPaletteLine}
                trailingIcon={ChevronDown}
              >
                {theme === -1 ? "All styles" : themes[theme]}
              </Button>
              <div className="galleryActions flex items-center gap-2">
                <Button
                  leadingIcon={Download}
                  title="Download all"
                  aria-label="Download all"
                  className="downloadAll max-sm:size-9"
                  variant="secondary"
                  disabled={pending}
                  onClick={() => setPanel("download")}
                >
                  <span className="hidden sm:inline">Download all</span>
                </Button>
                <Button
                  leadingIcon={RiFileTextLine}
                  onClick={() => navigate(true)}
                  aria-label="Build README"
                >
                  <span className="hidden sm:inline sm:mr-1">Build</span> README
                </Button>
              </div>
            </div>
            <div className="galleryGrid">
              {visible.map((j) => (
                <article className="tile" key={slugs[j]}>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => (locked(j) ? openAccess(j) : setActive(j))}
                    aria-label={(locked(j) ? "Unlock " : "Edit ") + cards[j]}
                    className="block w-full text-left"
                  >
                    <span className="thumb">
                      <GalleryPicture
                        index={j}
                        repo={repo}
                        thumbnail={locked(j)}
                        options={options[j]}
                      />
                    </span>
                    <span className="caption">
                      <span className="truncate text-body-medium">
                        {cards[j]}
                      </span>
                      <span className="flex items-center gap-1.5 muted">
                        {themes[options[j].theme]}
                        {!locked(j) && (
                          <span className="truncate">
                            ·{" "}
                            {options[j].layout
                              ? layoutNames[options[j].layout]
                              : layoutsFor(slugs[j]).length + " layouts"}
                          </span>
                        )}
                        {locked(j) && (
                          <Chip
                            variant="caption"
                            color="orange"
                            className="accessTag gap-1 py-px"
                          >
                            <LockKeyhole size={12} />
                            Star to unlock
                          </Chip>
                        )}
                      </span>
                    </span>
                  </button>
                  {locked(j) ? (
                    <Button
                      variant="secondary"
                      leadingIcon={Star}
                      iconOnly
                      size="small"
                      aria-label={"Get access to " + cards[j]}
                      onClick={() => openAccess(j)}
                    />
                  ) : (
                    <Button
                      variant="secondary"
                      size="small"
                      iconOnly
                      leadingIcon={RiAddLine}
                      aria-label={"Add " + cards[j] + " to README"}
                      title="Add to README"
                      disabled={pending}
                      onClick={() => add([graphic(j, options[j])])}
                    />
                  )}
                </article>
              ))}
            </div>
            {!visible.length && (
              <div className="surface text-center">
                <p>No cards match these filters.</p>
                <Button
                  variant="secondary"
                  className="mt-3"
                  onClick={() => {
                    setOnlyFree(false);
                    showCategory(allImages);
                  }}
                >
                  Clear filters
                </Button>
              </div>
            )}
            <div className="pb-4" />
          </>
        )}
      </AppShell>
      {panel === "styles" && (
        <StylePicker
          repo={repo}
          options={options[styleSample]}
          thumbnail={locked(styleSample)}
          index={styleSample}
          theme={theme}
          select={(value) => {
            selectTheme(value);
            close();
          }}
          close={close}
        />
      )}
      {panel === "guide" && <Guide close={close} />}
      {panel === "download" && (
        <Dialog close={close} name="Download all" icon={RiFileZipLine}>
          <div className="formats">
            <p>
              Save {downloadable.length}{" "}
              {viewer.starred && !onlyFree ? "available" : "free"} images for{" "}
              <b>{repo.name}</b> in one ZIP file.
            </p>
            {(["svg", "png"] as const).map((format) => (
              <Button
                variant="secondary"
                className="h-auto justify-start text-left p-3 [&>span]:w-full [&>span]:justify-between whitespace-normal"
                key={format}
                disabled={busy}
                onClick={() => save(format)}
              >
                <div>
                  <b>{format.toUpperCase()}</b>
                  <span>
                    {format === "svg"
                      ? "Scalable vector images"
                      : "Raster images and static animation frames"}
                  </span>
                </div>
                <Download />
              </Button>
            ))}
            {exportError && <p role="alert">{exportError}</p>}
          </div>
        </Dialog>
      )}
      {panel === "access" && (
        <AccessDialog
          target={targetReady ? unlock : null}
          repo={repo}
          options={options}
          locked={locked}
          viewer={viewer}
          checking={checking}
          loading={pending && unlock !== null}
          check={check}
          signingIn={signingIn}
          signIn={signIn}
          authError={authError}
          close={close}
          use={() => {
            close();
            if (!builder) setActive(unlock);
          }}
          browseFree={() => {
            showCategory(allImages);
            setOnlyFree(true);
            close();
          }}
        />
      )}
      {active !== null && locked(active) && (
        <Dialog name="Verify access" close={close}>
          <div className="guide">
            <p>Your access needs to be checked again.</p>
            <Button
              className="h-10"
              onClick={() => {
                close();
                openAccess(active);
              }}
            >
              Check access
            </Button>
          </div>
        </Dialog>
      )}
      {active !== null && !locked(active) && (
        <Dialog
          name={
            <span className="flex items-center gap-2">
              <RiImageLine className="size-5 text-foreground-icon-secondary" />
              {cards[i]}
            </span>
          }
          close={close}
          size="studio"
          footer={
            <ModalFooter className="studioActions">
              <Button
                leadingIcon={RiAddLine}
                variant="secondary"
                className="sm:mr-auto"
                onClick={() =>
                  add(
                    second
                      ? [graphic(i, o), graphic(other, second)]
                      : [graphic(i, o)],
                  )
                }
              >
                Add to README
              </Button>
              <Button
                variant="secondary"
                leadingIcon={Download}
                disabled={busy}
                onClick={() => save("svg")}
              >
                Download SVG
              </Button>
              <Button
                leadingIcon={Download}
                disabled={busy}
                onClick={() => save("png")}
              >
                Download PNG
              </Button>
            </ModalFooter>
          }
        >
          <div className="studio">
            <div className="min-w-0">
              <div className="canvas flex-col">
                <div className="flex w-full gap-2 items-center justify-between">
                  <span className="muted">
                    {badge(i)
                      ? "Inline badge"
                      : second
                        ? "Two columns"
                        : sizes[size].width + " × " + sizes[size].height}
                  </span>
                  <div className="flex gap-1">
                    <Button
                      variant="secondary"
                      size="small"
                      iconOnly
                      aria-label="Previous image"
                      leadingIcon={RiArrowLeftLine}
                      onClick={() => adjacent(-1)}
                    />
                    <Button
                      variant="secondary"
                      size="small"
                      iconOnly
                      aria-label="Next image"
                      leadingIcon={RiArrowRightLine}
                      onClick={() => adjacent(1)}
                    />
                  </div>
                </div>
                <div className="showcase">
                  {second ? (
                    <div className="previewRow">
                      <Picture repo={repo} index={i} options={o} />
                      <Picture repo={repo} index={other} options={second} />
                    </div>
                  ) : (
                    <Picture repo={repo} index={i} options={o} />
                  )}
                </div>
                {!profile && i === 0 && repo.history.length > 0 && (
                  <small>
                    Current GitHub stars by week added · {repo.history.length}{" "}
                    weeks
                  </small>
                )}
                {!profile && i === 0 && !repo.history.length && (
                  <small>
                    GitHub star history is unavailable. The star count comes
                    from GitHub.
                  </small>
                )}
                {profile &&
                  groups[i] === "Activity" &&
                  repo.contributions?.length && (
                    <small>
                      {slugs[i] === "user-city"
                        ? "Last 26 complete weeks"
                        : repo.contributions[0].date +
                          " – " +
                          repo.contributions.at(-1)!.date}{" "}
                      · GitHub profile contributions
                    </small>
                  )}
                {profile &&
                  groups[i] === "Projects" &&
                  slugs[i] !== "user-tools" &&
                  slugs[i] !== "user-library" && (
                    <small>
                      Public repositories owned by @{repo.name}, excluding
                      forks.
                    </small>
                  )}
                {["typing", "snake"].includes(slugs[i]) && (
                  <small>
                    SVG includes animation. PNG saves a static frame.
                  </small>
                )}
                {!profile && i === 2 && repo.activity.length > 0 && (
                  <small>
                    Daily commits over the last{" "}
                    {Math.min(26, repo.activity.length)} weeks.
                  </small>
                )}
              </div>
              <div className="bottom">
                <Embed
                  second={
                    second
                      ? {
                          path: embed(other, second),
                          name: cards[other] + " for " + repo.name,
                          darkPath: darkPath(other, second),
                        }
                      : undefined
                  }
                  path={embed(i, o)}
                  name={cards[i] + " for " + repo.name}
                  darkPath={darkPath(i, o)}
                />
                {second && (
                  <small>Downloads include both cards as a ZIP.</small>
                )}
              </div>
              {exportError && <p role="alert">{exportError}</p>}
            </div>
            <Controls
              repo={repo}
              index={i}
              options={o}
              headerAction={
                <button
                  type="button"
                  className="text-accent-600 text-caption-1-medium hover:underline aria-disabled:text-text-secondary aria-disabled:no-underline"
                  aria-disabled={
                    !options.some(
                      (entry, j) =>
                        !badge(j) &&
                        !!(entry.hideHeader || entry.minimal) !==
                          !!(o.hideHeader || o.minimal),
                    )
                  }
                  onClick={(event) =>
                    event.currentTarget.ariaDisabled !== "true" &&
                    setOptions((prev) =>
                      prev.map((entry, j) =>
                        badge(j)
                          ? entry
                          : {
                              ...entry,
                              hideHeader:
                                o.hideHeader || o.minimal || undefined,
                              minimal:
                                o.hideHeader || o.minimal
                                  ? entry.minimal
                                  : undefined,
                            },
                      ),
                    )
                  }
                >
                  Apply header setting to all cards
                </button>
              }
              radiusAction={
                <button
                  type="button"
                  className="text-accent-600 text-caption-1-medium hover:underline aria-disabled:text-text-secondary aria-disabled:no-underline"
                  aria-disabled={
                    !options.some(
                      (entry, j) =>
                        badge(j) === badge(i) && entry.radius !== o.radius,
                    )
                  }
                  onClick={(event) =>
                    event.currentTarget.ariaDisabled !== "true" &&
                    setOptions((prev) =>
                      prev.map((entry, j) =>
                        badge(j) === badge(i)
                          ? { ...entry, radius: o.radius }
                          : entry,
                      ),
                    )
                  }
                >
                  Apply radius to all {badge(i) ? "badges" : "cards"}
                </button>
              }
              update={(patch) => {
                update(patch);
                if (patch.size && patch.size !== "pair") setPartner(-1);
              }}
              reset={() => {
                setPartner(-1);
                update(resetOptions(theme < 0 ? mix[i] : theme));
              }}
            >
              {size === "pair" && (
                <Choice
                  label="Pair with"
                  value={String(other)}
                  onChange={(v) => setPartner(Number(v))}
                  choices={[
                    { id: "-1", name: "Single card" },
                    ...downloadable
                      .filter((j) => j !== i && !badge(j))
                      .map((j) => ({ id: String(j), name: cards[j] })),
                  ]}
                />
              )}
            </Controls>
          </div>
        </Dialog>
      )}
    </>
  );
}
