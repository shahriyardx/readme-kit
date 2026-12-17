import { RiCheckLine, RiResetLeftLine } from "@remixicon/react";
import { memo, type ReactNode, useEffect, useRef, useState } from "react";
import { Button } from "@/components/base/buttons/button";
import { ColorWell } from "@/components/base/color-picker/color-picker";
import { Input } from "@/components/base/input/input";
import {
  Modal,
  ModalBody,
  ModalHeader,
  type ModalSize,
} from "@/components/base/modal/modal";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { Select, SelectItem } from "@/components/base/select/select";
import { Slider } from "@/components/base/slider/slider";
import { Switch } from "@/components/base/switch/switch";
import { imageURL } from "@/lib/download";
import { draw } from "@/lib/draw";
import { layoutNames, layoutsFor } from "@/lib/layouts";
import {
  badge,
  banner,
  cards,
  cornerRadius,
  defaultTheme,
  displayTitle,
  editable,
  isAccount,
  maxRadius,
  type Options,
  palettes,
  type Size,
  type Source,
  sizes,
  slugs,
  themes,
} from "@/lib/model";
import { withStack } from "@/lib/stack-client";
import { StackPicker } from "./stack-picker";

// Keep locked artwork at preview resolution and out of export links.
const Thumbnail = memo(function Thumbnail({
  repo,
  index,
  options,
}: {
  repo: Source;
  index: number;
  options: Options;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const img = new Image();
    img.onload = () => {
      canvas.width = Math.min(540, img.naturalWidth);
      canvas.height = Math.round(
        (canvas.width * img.naturalHeight) / img.naturalWidth,
      );
      canvas
        .getContext("2d")
        ?.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    img.src = imageURL(draw(repo, index, options));
    return () => {
      img.onload = null;
    };
  }, [repo, index, options]);
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={cards[index] + " preview for " + repo.name}
      className={badge(index) ? "badgeArt" : "art"}
    />
  );
});
export const Picture = memo(function Picture({
  thumbnail,
  repo,
  index,
  options,
}: {
  repo: Source;
  index: number;
  options: Options;
  thumbnail?: boolean;
}) {
  const [resolved, setResolved] = useState<{
    base: Source;
    stack: string[];
    source: Source;
  }>();
  const stack = options.stack;
  useEffect(() => {
    if (!stack) return;
    let active = true;
    withStack(repo, stack)
      .then((source) => {
        if (active) setResolved({ base: repo, stack, source });
      })
      .catch(() => {
        if (active) setResolved(undefined);
      });
    return () => {
      active = false;
    };
  }, [repo, stack]);
  const source =
    stack && resolved?.base === repo && resolved.stack === stack
      ? resolved.source
      : repo;
  if (thumbnail)
    return <Thumbnail repo={repo} index={index} options={options} />;
  return (
    <img
      className={badge(index) ? "badgeArt" : "art"}
      alt={cards[index] + " for " + repo.name + " in " + themes[options.theme]}
      width={badge(index) ? undefined : sizes[options.size]?.width}
      height={badge(index) ? 28 : sizes[options.size]?.height}
      src={imageURL(draw(source, index, options))}
    />
  );
});
export function GalleryPicture(props: {
  thumbnail?: boolean;
  repo: Source;
  index: number;
  options: Options;
}) {
  const [ready, setReady] = useState(props.index < 6);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (ready || !ref.current) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setReady(true);
          obs.disconnect();
        }
      },
      { rootMargin: "700px" },
    );
    obs.observe(ref.current);
    return () => obs.disconnect();
  }, [ready]);
  if (!ready) return <span className="lazy" ref={ref} />;
  const { options } = props;
  if (options.size === "landscape") return <Picture {...props} />;
  return <Picture {...props} options={{ ...options, size: "landscape" }} />;
}

export function Dialog({
  name,
  close,
  children,
  size = "md",
  description,
  footer,
  icon,
}: {
  name: ReactNode;
  close: () => void;
  children: ReactNode;
  size?: ModalSize;
  description?: ReactNode;
  footer?: ReactNode;
  icon?: typeof RiCheckLine;
}) {
  return (
    <Modal
      isOpen
      onOpenChange={(isOpen) => {
        if (!isOpen) close();
      }}
      size={size}
    >
      <ModalHeader title={name} description={description} icon={icon} />
      <ModalBody className="text-text-primary">{children}</ModalBody>
      {footer}
    </Modal>
  );
}
export function Choice({
  label,
  value,
  onChange,
  choices,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  choices: { id: string; name: string }[];
}) {
  return (
    <Select
      label={label}
      className="w-full"
      selectedKey={value}
      onSelectionChange={(key) => {
        if (key !== null) onChange(String(key));
      }}
    >
      {choices.map((item) => (
        <SelectItem id={item.id} key={item.id} textValue={item.name}>
          {item.name}
        </SelectItem>
      ))}
    </Select>
  );
}
function StackControls({
  options: o,
  update,
  accent,
}: {
  options: Options;
  update: (patch: Partial<Options>) => void;
  accent: string;
}) {
  const custom =
    o.iconBg && o.iconBg !== "ffffff" && /^[0-9a-f]{6}$/i.test(o.iconBg)
      ? "#" + o.iconBg
      : "";
  const backgrounds = [
    {
      id: undefined,
      label: "Soft",
      color: "var(--color-background-tertiary-default)",
    },
    { id: "ffffff", label: "White", color: "#ffffff" },
    { id: "accent", label: "Accent", color: accent },
    {
      id: "none",
      label: "None",
      color:
        "repeating-conic-gradient(#cbd5e1 0 25%, white 0 50%) 0 / 10px 10px",
    },
  ];
  return (
    <>
      <section>
        <div className="mb-2 text-body-medium">Logo style</div>
        <SegmentedControl
          className="w-full"
          aria-label="Logo style"
          selectedKeys={[o.logoMode ?? "mono"]}
          onSelectionChange={(keys) => {
            const value = [...keys][0];
            update({
              logoMode:
                value === "brand" || value === "original" ? value : undefined,
            });
          }}
        >
          <SegmentedControlItem id="mono" className="flex-1">
            Mono
          </SegmentedControlItem>
          <SegmentedControlItem id="brand" className="flex-1">
            Brand
          </SegmentedControlItem>
          <SegmentedControlItem id="original" className="flex-1">
            Original
          </SegmentedControlItem>
        </SegmentedControl>
      </section>
      <section>
        <div className="mb-2 flex justify-between text-body-medium">
          Icon background
          {custom && (
            <span className="font-mono muted">{custom.toUpperCase()}</span>
          )}
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {backgrounds.map(({ id, label, color }) => (
            <button
              type="button"
              className="themeChoice py-2"
              key={label}
              aria-pressed={o.iconBg === id}
              onClick={() => update({ iconBg: id })}
            >
              <span
                className="size-6 rounded-md border border-black/10"
                style={{ background: color }}
              />
              {label}
            </button>
          ))}
          <div
            className={
              "themeChoice py-2 relative " +
              (custom ? "ring-2 ring-accent-500" : "")
            }
          >
            <ColorWell
              aria-label="Custom icon background"
              wellClassName="size-6 rounded-md p-[3px] bg-[conic-gradient(#ff6060,#ffde62,#56ea72,#62b9ff,#b264ff,#ff6060)] after:absolute after:-inset-x-3 after:-top-2 after:-bottom-8"
              value={custom || "#ffffff"}
              onChange={(c) => update({ iconBg: c.toString("hex").slice(1) })}
              swatches={[
                "#ffffff",
                "#f1f5f9",
                "#dbeafe",
                "#fce7f3",
                "#dcfce7",
                "#fef3c7",
              ]}
            />
            Custom
          </div>
        </div>
      </section>
      {o.iconBg !== "none" && (
        <section>
          <div className="mb-2 text-body-medium">Icon shape</div>
          <SegmentedControl
            aria-label="Icon shape"
            className="w-full"
            selectedKeys={[o.iconShape ?? "rounded"]}
            onSelectionChange={(keys) => {
              const shape = [...keys][0];
              update({
                iconShape:
                  shape === "circle" || shape === "square" ? shape : undefined,
              });
            }}
          >
            {["Rounded", "Circle", "Square"].map((name) => (
              <SegmentedControlItem
                className="flex-1"
                id={name.toLowerCase()}
                key={name}
              >
                {name}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </section>
      )}
      <Switch
        className="w-full flex-row-reverse justify-between"
        isSelected={o.labels}
        onChange={(labels) => update({ labels })}
      >
        Technology names
      </Switch>
      <Switch
        className="w-full flex-row-reverse justify-between"
        isSelected={!o.minimal}
        onChange={(show) =>
          update({ minimal: show ? undefined : true, hideHeader: undefined })
        }
      >
        Header and caption
      </Switch>
    </>
  );
}

export function Controls({
  repo,
  index: i,
  options: o,
  update,
  reset,
  children,
  radiusAction,
  headerAction,
  paired = false,
}: {
  repo: Source;
  index: number;
  options: Options;
  update: (patch: Partial<Options>) => void;
  reset: () => void;
  children?: ReactNode;
  radiusAction?: ReactNode;
  headerAction?: ReactNode;
  paired?: boolean;
}) {
  const fields = editable[slugs[i]];
  const tools = slugs[i] === "user-tools";
  const [tab, setTab] = useState(tools ? "stack" : "layout");
  const panel = !tools && (tab === "stack" || tab === "icons") ? "layout" : tab;
  const layouts = layoutsFor(slugs[i]);
  function chooseLayout(id: (typeof layouts)[number]) {
    const layout = id === "classic" ? undefined : id;
    const theme =
      o.theme === defaultTheme(i, o.layout) ? defaultTheme(i, layout) : o.theme;
    return { layout, theme };
  }
  const profile = isAccount(repo);
  const accent = o.accent || palettes[o.theme][2];
  const colors = Array.from(
    new Set([
      palettes[o.theme][2],
      "#c1f974",
      "#60d6fa",
      "#ac97ff",
      "#ff9372",
      "#f9c653",
      "#f877ad",
    ]),
  ).slice(0, 6);

  return (
    <div className="flex flex-col gap-4">
      <SegmentedControl
        aria-label="Customize card"
        className="w-full"
        selectedKeys={[panel]}
        onSelectionChange={(keys) => setTab(String([...keys][0]))}
      >
        {tools && (
          <SegmentedControlItem id="stack" className="flex-1 px-1">
            Stack
          </SegmentedControlItem>
        )}
        {tools && (
          <SegmentedControlItem id="icons" className="flex-1 px-1">
            Icons
          </SegmentedControlItem>
        )}
        <SegmentedControlItem id="layout" className="flex-1 px-1">
          Layout
        </SegmentedControlItem>
        <SegmentedControlItem id="style" className="flex-1 px-1">
          Style
        </SegmentedControlItem>
      </SegmentedControl>
      {tools && profile && panel === "stack" ? (
        <StackPicker
          languages={repo.projects?.languages.map((l) => l.name) ?? []}
          stack={o.stack}
          update={(stack) => update({ stack })}
        />
      ) : tools && panel === "icons" ? (
        <StackControls options={o} update={update} accent={accent} />
      ) : panel === "layout" ? (
        <>
          <section>
            <div className="mb-2 flex items-center justify-between text-body-medium">
              {layouts.length} layouts
              <span className="muted">
                {layoutNames[o.layout ?? "classic"]}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {layouts.map((layout) => (
                <button
                  type="button"
                  className="themeChoice min-w-0"
                  key={layout}
                  aria-label={layoutNames[layout] + " layout"}
                  aria-pressed={(o.layout ?? "classic") === layout}
                  onClick={() => update(chooseLayout(layout))}
                >
                  <span
                    aria-hidden="true"
                    className="flex w-full h-12 items-center justify-center overflow-hidden rounded-md bg-background-secondary-default [&>.art]:h-full [&>.art]:object-contain"
                  >
                    <Picture
                      repo={repo}
                      index={i}
                      options={{
                        ...o,
                        ...chooseLayout(layout),
                        size: paired ? "pair" : o.size,
                      }}
                    />
                  </span>
                  {layoutNames[layout]}
                </button>
              ))}
            </div>
          </section>
          {!badge(i) &&
            !(
              slugs[i] === "banner" &&
              !o.layout &&
              (paired || (o.size !== "wide" && o.size !== "square"))
            ) && (
              <section className="flex flex-col items-start gap-1">
                <Switch
                  className="w-full flex-row-reverse justify-between"
                  isSelected={!o.hideHeader && !o.minimal}
                  onChange={(show) =>
                    update({
                      hideHeader: show ? undefined : true,
                      ...(show && tools ? { minimal: undefined } : {}),
                    })
                  }
                >
                  {profile
                    ? "Profile name and avatar"
                    : o.layout === "editorial"
                      ? "Owner and avatar"
                      : "Repository name and avatar"}
                </Switch>
                {headerAction}
              </section>
            )}
        </>
      ) : (
        <>
          <section>
            <div className="mb-2 flex items-center justify-between text-body-medium">
              Style
              <span className="text-caption-1-regular text-text-secondary">
                {themes[o.theme]}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {themes.map((name, j) => (
                <button
                  type="button"
                  key={name}
                  aria-pressed={o.theme === j}
                  aria-label={name}
                  onClick={() => update({ theme: j, accent: "" })}
                  className="themeChoice"
                >
                  <span
                    className="flex w-full items-center justify-between rounded-md p-1.5 text-body-medium"
                    style={{
                      background: palettes[j][0],
                      color: palettes[j][1],
                    }}
                  >
                    Aa
                    {o.theme === j ? (
                      <RiCheckLine className="size-4" />
                    ) : (
                      <i
                        className="size-2.5 rounded-full"
                        style={{ background: palettes[j][2] }}
                      />
                    )}
                  </span>
                  {name}
                </button>
              ))}
            </div>
          </section>
          <section>
            <div className="mb-2 flex justify-between text-body-medium">
              Accent color
              <span className="font-mono text-caption-1-regular text-text-secondary">
                {accent.toUpperCase()}
              </span>
            </div>
            <div className="flex items-center justify-between">
              {colors.map((c) => (
                <button
                  type="button"
                  key={c}
                  className="size-6 rounded-full border border-black/10 aria-pressed:ring-2 aria-pressed:ring-accent-500 aria-pressed:ring-offset-2 aria-pressed:ring-offset-background-full"
                  style={{ background: c }}
                  aria-pressed={accent === c}
                  aria-label={"Accent " + c}
                  onClick={() => update({ accent: c })}
                />
              ))}
              <ColorWell
                aria-label="Custom accent color"
                wellClassName="size-7 p-[3px] bg-[conic-gradient(#ff6060,#ffde62,#56ea72,#62b9ff,#b264ff,#ff6060)] [&>span]:border-2 [&>span]:border-background-full"
                value={accent}
                onChange={(c) => update({ accent: c.toString("hex") })}
                swatches={colors}
              />
            </div>
          </section>
        </>
      )}
      {panel === "style" && (
        <section>
          <div className="flex justify-between text-body-medium">
            Corner radius
            <span className="muted tabular-nums">
              {cornerRadius(i, o.radius) || "Square"}
            </span>
          </div>
          <div className="px-2">
            <Slider
              aria-label="Corner radius"
              thumbLabel="Corner radius"
              showTooltip={false}
              value={cornerRadius(i, o.radius)}
              minValue={0}
              maxValue={maxRadius(i)}
              onChange={(radius) => update({ radius })}
            />
          </div>
          {radiusAction}
        </section>
      )}
      {panel === "layout" && !badge(i) && !paired && (
        <Choice
          label="Aspect ratio"
          value={o.size}
          onChange={(size) => update({ size: size as Size })}
          choices={Object.entries(sizes).map(([id, v]) => ({
            id,
            name: v.name + " · " + v.ratio,
          }))}
        />
      )}
      {panel === "layout" && children}
      {panel === "layout" && i === 0 && (
        <Switch
          className="w-full flex-row-reverse justify-between"
          isSelected={o.labels}
          onChange={(labels) => update({ labels })}
        >
          Chart labels
        </Switch>
      )}
      {panel === "layout" && fields && (
        <Input
          label={fields[0]}
          value={o.title}
          placeholder={
            o.layout === "editorial"
              ? repo.name.split("/").at(-1)
              : profile
                ? slugs[i] === "user-banner"
                  ? repo.displayName
                  : fields[0]
                : i === 1
                  ? displayTitle(repo)
                  : i === 5
                    ? banner(repo).title
                    : fields[0]
          }
          maxLength={i === 1 ? 38 : i === 5 ? 30 : badge(i) ? 24 : 60}
          onChange={(title) => update({ title })}
        />
      )}
      {panel === "layout" && fields?.[1] && (
        <Input
          label={fields[1]}
          value={o.subtitle}
          placeholder={
            profile
              ? repo.bio || fields[1]
              : i === 5
                ? banner(repo).subtitle
                : fields[1]
          }
          maxLength={42}
          onChange={(subtitle) => update({ subtitle })}
        />
      )}
      <Button variant="secondary" leadingIcon={RiResetLeftLine} onClick={reset}>
        Reset card
      </Button>
    </div>
  );
}
