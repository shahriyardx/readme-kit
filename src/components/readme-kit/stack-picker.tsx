import {
  RiAddLine,
  RiArrowDownLine,
  RiArrowUpLine,
  RiCloseLine,
} from "@remixicon/react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { SearchField } from "@/components/base/search-field/search-field";
import { iconPath } from "@/lib/profile-icons";
import {
  customLimit,
  githubFile,
  stackLimit,
  stackName,
  validStack,
} from "@/lib/stack";
import { getTechnology } from "@/lib/stack-client";

function Mark({ item }: { item: string }) {
  const [png, setPng] = useState("");
  const custom = item.includes("@");
  useEffect(() => {
    if (custom)
      getTechnology(item)
        .then((t) => setPng(t.png ?? ""))
        .catch(() => setPng(""));
  }, [custom, item]);
  if (custom && !png) return <span className="size-6" />;
  return (
    <img
      alt=""
      loading="lazy"
      className="size-6 shrink-0 object-contain"
      src={custom ? "data:image/png;base64," + png : iconPath(item, "mono")}
    />
  );
}
function searchKey(name: string) {
  return name.toLowerCase().replace(/[ ._-]/g, "");
}
export function TechnologyList({
  selected,
  suggestions = [],
  onAdd,
  disabled = false,
}: {
  selected: string[];
  suggestions?: string[];
  onAdd: (value: string) => void;
  disabled?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [names, setNames] = useState<string[]>([]);
  const [failed, setFailed] = useState(false);
  const [count, setCount] = useState(24);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => {
    fetch("/api/technologies")
      .then((res) => res.json())
      .then(setNames)
      .catch(() => setFailed(true));
  }, []);
  const used = new Set(selected.map((n) => searchKey(stackName(n))));
  const key = searchKey(query);
  const results = Array.from(new Set([...suggestions, ...names])).filter(
    (n) => !used.has(searchKey(n)) && searchKey(n).includes(key),
  );
  if (key)
    results.sort(
      (a, b) =>
        Number(searchKey(b).startsWith(key)) -
        Number(searchKey(a).startsWith(key)),
    );
  return (
    <div>
      <SearchField
        aria-label="Search technologies"
        placeholder="Search technologies"
        value={query}
        onChange={(v) => {
          setQuery(v);
          setCount(24);
          list.current?.scrollTo(0, 0);
        }}
        shape="rounded"
        className="w-full"
      />
      <div
        ref={list}
        className="mt-2 grid grid-cols-2 gap-1 max-h-36 overflow-y-auto"
        role="group"
        aria-label="Available technologies"
      >
        {results.slice(0, count).map((name) => (
          <button
            type="button"
            key={name}
            aria-label={"Add " + name}
            title={name}
            disabled={disabled}
            onClick={() => {
              onAdd(name);
              setQuery("");
              setCount(24);
              list.current?.scrollTo(0, 0);
            }}
            className="flex items-center gap-1.5 p-1 rounded-lg hover:bg-background-secondary-default text-caption-1-medium disabled:opacity-50"
          >
            <Mark item={name} />
            <span className="truncate">{name}</span>
            <RiAddLine className="ml-auto size-3.5 shrink-0 text-text-secondary" />
          </button>
        ))}
        {!results.length && (
          <span className="muted col-span-2 py-2">
            {failed
              ? "Catalog unavailable. Add a name manually."
              : !names.length
                ? "Loading logos…"
                : "No new matches. Try another name."}
          </span>
        )}
        {results.length > count && (
          <button
            type="button"
            className="col-span-2 text-accent-600 text-caption-1-medium p-1"
            onClick={() => setCount(count + 48)}
          >
            Show more
          </button>
        )}
      </div>
    </div>
  );
}
export function StackPicker({
  languages,
  stack,
  update,
}: {
  languages: string[];
  stack?: string[];
  update: (value?: string[]) => void;
}) {
  const selected = stack ?? languages.slice(0, 6);
  const [custom, setCustom] = useState(false);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const list = useRef<HTMLOListElement>(null);
  const full = selected.length >= stackLimit;
  const add = (item: string) => {
    update([...selected, item]);
    setCustom(false);
    setName("");
    setUrl("");
    setError("");
    requestAnimationFrame(() => {
      if (list.current) list.current.scrollTop = list.current.scrollHeight;
    });
  };
  const move = (i: number, by: number) => {
    const next = selected.slice();
    next.splice(i + by, 0, ...next.splice(i, 1));
    update(next);
  };
  const handleCustom = async () => {
    const file = githubFile(url);
    if (url.trim() && !file)
      return setError("Use a public GitHub link to a PNG, JPEG or WebP file.");
    const item = name.trim() + (file ? "@" + file : "");
    if (
      file &&
      selected.filter((value) => value.includes("@")).length >= customLimit
    )
      return setError("Use up to " + customLimit + " custom images per card.");
    if (name.includes("@") || !validStack([...selected, item]))
      return setError("Use a unique name without commas, @ or angle brackets.");
    setBusy(true);
    try {
      const logo = await getTechnology(item);
      if (file && !logo.png)
        return setError(
          "Couldn’t read that image. Check the link and file size.",
        );
      add(item);
    } catch {
      setError("Couldn’t load that icon. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <section>
        <div className="flex items-center justify-between mb-2 text-body-medium">
          <span>
            Selected{" "}
            <span className="muted ml-1">
              {selected.length} / {stackLimit}
            </span>
          </span>
          {stack ? (
            <button
              type="button"
              disabled={busy}
              className="text-accent-600 text-caption-1-medium hover:underline"
              onClick={() => update()}
            >
              Use GitHub
            </button>
          ) : (
            <span className="muted">From GitHub</span>
          )}
        </div>
        <ol
          ref={list}
          className="border border-separator-border divide-y divide-separator-border rounded-xl max-h-[204px] overflow-y-auto"
        >
          {selected.map((item, i) => {
            const name = stackName(item);
            const actions = [
              {
                name: "Move " + name + " up",
                icon: RiArrowUpLine,
                disabled: i === 0,
                click: () => move(i, -1),
              },
              {
                name: "Move " + name + " down",
                icon: RiArrowDownLine,
                disabled: i === selected.length - 1,
                click: () => move(i, 1),
              },
              {
                name: "Remove " + name,
                icon: RiCloseLine,
                disabled: selected.length === 1,
                click: () => update(selected.filter((v) => v !== item)),
              },
            ];
            return (
              <li
                key={item}
                className="flex items-center gap-1.5 py-0.5 pl-2 pr-1"
              >
                <Mark item={item} />
                <span className="text-caption-1-medium truncate mr-auto">
                  {name}
                </span>
                {actions.map((a) => (
                  <button
                    type="button"
                    key={a.name}
                    title={
                      a.disabled && selected.length === 1
                        ? "Add another technology first"
                        : a.name
                    }
                    onClick={a.click}
                    disabled={a.disabled || busy}
                    aria-label={a.name}
                    className="p-1.5 rounded-md hover:bg-background-secondary-default text-text-secondary disabled:opacity-25"
                  >
                    <a.icon className="size-4" />
                  </button>
                ))}
              </li>
            );
          })}
          {!selected.length && (
            <li className="muted p-3">
              Pick a technology to start your stack.
            </li>
          )}
        </ol>
      </section>
      {full ? (
        <p className="muted">Remove an icon to add another.</p>
      ) : (
        <section>
          <div className="flex items-center justify-between mb-2 text-body-medium">
            {custom ? "Custom technology" : "Icon library"}
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setCustom(!custom);
                setError("");
              }}
              className="text-accent-600 text-caption-1-medium hover:underline"
            >
              {custom ? "Browse library" : "+ Add custom"}
            </button>
          </div>
          {custom ? (
            <div className="flex flex-col gap-2">
              <Input
                label="Technology name"
                maxLength={32}
                value={name}
                onChange={setName}
                isDisabled={busy}
                placeholder="My tool"
              />
              <Input
                label="GitHub image URL (optional)"
                value={url}
                onChange={setUrl}
                isDisabled={busy}
                placeholder="https://github.com/…"
                hint="Public PNG, JPEG or WebP up to 1 MB. Leave blank for a matching logo or initials."
              />
              {error && (
                <p className="muted" role="alert">
                  {error}
                </p>
              )}
              <Button
                disabled={!name.trim() || busy}
                onClick={handleCustom}
                size="small"
              >
                {busy ? "Checking image…" : "Add technology"}
              </Button>
            </div>
          ) : (
            <TechnologyList
              selected={selected}
              suggestions={languages.filter((n) => validStack([n]))}
              onAdd={add}
            />
          )}
        </section>
      )}
    </>
  );
}
