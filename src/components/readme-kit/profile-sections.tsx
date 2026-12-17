import {
  RiAddLine,
  RiArrowUpLine,
  RiCodeSSlashLine,
  RiDeleteBinLine,
  RiFoldersLine,
  RiLinksLine,
  RiPencilLine,
  RiUserLine,
} from "@remixicon/react";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { ModalFooter } from "@/components/base/modal/modal";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { Textarea } from "@/components/base/textarea/textarea";
import type { Source } from "@/lib/model";
import {
  detectNetwork,
  type IconStyle,
  iconPath,
  iconStyles,
  type Network,
  networkKeys,
  networks,
} from "@/lib/profile-icons";
import {
  type LinkEntry,
  type ProfileSection,
  projectChoices,
  type SectionType,
  safeLink,
  sectionMarkdown,
  sectionNames,
  stackItems,
  validProfileSection,
} from "@/lib/readme-sections";
import { Choice, Dialog } from "./design";
import { TechnologyList } from "./stack-picker";

const icons = {
  about: RiUserLine,
  stack: RiCodeSSlashLine,
  social: RiLinksLine,
  featured: RiFoldersLine,
};
export function SectionButtons({ add }: { add: (type: SectionType) => void }) {
  return (
    <div className="grid grid-cols-2 gap-1.5 mb-4">
      {(Object.keys(sectionNames) as SectionType[]).map((type) => (
        <Button
          key={type}
          variant="secondary"
          size="small"
          leadingIcon={icons[type]}
          className="px-1.5 text-[13px] justify-start max-[355px]:[&>svg]:hidden max-[355px]:justify-center"
          onClick={() => add(type)}
        >
          {sectionNames[type]}
        </Button>
      ))}
    </div>
  );
}
export function SectionSummary({
  section,
  open,
}: {
  section: ProfileSection;
  open: () => void;
}) {
  const Icon = icons[section.type];
  return (
    <button
      type="button"
      className="flex items-center gap-2 p-1 w-full text-left rounded-lg hover:bg-background-secondary-default"
      onClick={open}
      aria-label={"Edit " + sectionNames[section.type]}
    >
      <Icon className="size-5 text-accent-600 shrink-0" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-body-medium">
          {section.heading || sectionNames[section.type]}
        </span>
        <span className="block truncate muted">
          {"body" in section
            ? section.body
            : section.links.map((l) => l.name).join(" · ")}
        </span>
      </span>
      <RiPencilLine className="size-4 shrink-0 text-text-secondary" />
    </button>
  );
}
function LogoStyle({
  section,
  update,
}: {
  section: ProfileSection;
  update: (s: ProfileSection) => void;
}) {
  const style = section.style ?? "badge";
  const items =
    "links" in section
      ? section.links
          .filter((l) => l.name.trim())
          .map((l) => ({
            name: l.name,
            platform: l.platform ?? detectNetwork(l.url, l.name),
          }))
      : stackItems(section.body).map((name) => ({ name, platform: undefined }));
  return (
    <section>
      <div className="mb-2 text-body-medium">Style</div>
      <SegmentedControl
        className="w-full"
        aria-label="Icon style"
        selectedKeys={[style]}
        onSelectionChange={(keys) => {
          const value = [...keys][0] as IconStyle;
          if (Object.hasOwn(iconStyles, value))
            update({ ...section, style: value });
        }}
      >
        {Object.entries(iconStyles).map(([id, name]) => (
          <SegmentedControlItem key={id} id={id} className="flex-1 px-1">
            {name}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <div
        className="flex flex-wrap items-center gap-1.5 mt-2 p-3 rounded-xl border border-separator-border bg-background-secondary-default max-h-36 overflow-auto"
        role="group"
        aria-label="Icon preview"
      >
        {items.length ? (
          items.map(({ name, platform }, n) =>
            style === "text" ? (
              platform ? (
                <span key={n} className="text-accent-600 underline">
                  {name}
                </span>
              ) : (
                <code key={n}>{name}</code>
              )
            ) : (
              <img
                key={n}
                src={iconPath(name, style, platform)}
                alt={name}
                title={name}
              />
            ),
          )
        ) : (
          <span className="muted">Add an item to preview this style.</span>
        )}
      </div>
    </section>
  );
}
export function SectionEditor({
  section: s,
  source,
  update,
  save,
  close,
  existing,
}: {
  section: ProfileSection;
  source: Source;
  update: (next: ProfileSection) => void;
  save: () => void;
  close: () => void;
  existing: boolean;
}) {
  const valid = validProfileSection(s) && !!sectionMarkdown(s);
  const project = s.type === "featured";
  function changeLink(n: number, patch: Partial<LinkEntry>) {
    if ("links" in s)
      update({
        ...s,
        links: s.links.map((l, i) => (i === n ? { ...l, ...patch } : l)),
      });
  }
  function addLink(link: LinkEntry) {
    if ("links" in s)
      update({
        ...s,
        links: [
          ...s.links.filter((l) => l.name || l.url || l.description),
          link,
        ],
      });
  }
  return (
    <Dialog
      size="lg"
      name={sectionNames[s.type]}
      close={close}
      footer={
        <ModalFooter>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button disabled={!valid} onClick={save}>
            {existing ? "Save changes" : "Add section"}
          </Button>
        </ModalFooter>
      }
    >
      <div className="flex flex-col gap-4">
        <Input
          label="Section heading"
          value={s.heading}
          onChange={(heading) => update({ ...s, heading })}
          placeholder="Optional"
        />
        {(s.type === "stack" || s.type === "social") && (
          <LogoStyle section={s} update={update} />
        )}
        {s.type === "about" && (
          <Textarea
            label="Bio"
            rows={5}
            value={s.body}
            onChange={(body) => update({ ...s, body })}
            placeholder="What are you building or learning?"
            hint="Supports Markdown, including lists and links."
          />
        )}
        {s.type === "stack" && (
          <>
            <Textarea
              label="Technologies"
              rows={3}
              value={s.body}
              onChange={(body) => update({ ...s, body })}
              placeholder="TypeScript, React, PostgreSQL"
              hint="Separate names with commas or new lines."
            />
            <div>
              <div className="mb-2 text-body-medium">Icon library</div>
              <TechnologyList
                selected={stackItems(s.body)}
                onAdd={(name) =>
                  update({
                    ...s,
                    body: [...stackItems(s.body), name].join(", "),
                  })
                }
              />
            </div>
          </>
        )}
        {"links" in s && (
          <>
            <Choice
              label="Display as"
              value={s.layout}
              onChange={(layout) =>
                update({ ...s, layout: layout as typeof s.layout })
              }
              choices={[
                { id: "list", name: "List" },
                project
                  ? { id: "table", name: "Table" }
                  : { id: "inline", name: "Inline links" },
              ]}
            />
            {project && (
              <div className="flex flex-wrap gap-1.5">
                {projectChoices(source)
                  .filter((entry) => !s.links.some((l) => l.url === entry.url))
                  .map((entry) => (
                    <Button
                      key={entry.url}
                      size="xs"
                      variant="secondary"
                      leadingIcon={RiAddLine}
                      onClick={() => addLink(entry)}
                    >
                      {entry.name}
                    </Button>
                  ))}
              </div>
            )}
            {s.links.map((entry, n) => (
              <div
                key={n}
                className="flex flex-col gap-2 rounded-xl border border-separator-border p-3"
              >
                <div className="flex items-center gap-2">
                  <span className="text-body-medium mr-auto">
                    {project ? "Project" : "Link"} {n + 1}
                  </span>
                  {n > 0 && (
                    <Button
                      variant="secondary"
                      size="xs"
                      leadingIcon={RiArrowUpLine}
                      aria-label={"Move entry " + (n + 1) + " up"}
                      iconOnly
                      onClick={() => {
                        const links = s.links.slice();
                        links.splice(n - 1, 0, ...links.splice(n, 1));
                        update({ ...s, links });
                      }}
                    />
                  )}
                  <Button
                    variant="secondary"
                    size="xs"
                    aria-label={"Remove entry " + (n + 1)}
                    leadingIcon={RiDeleteBinLine}
                    iconOnly
                    onClick={() =>
                      update({ ...s, links: s.links.filter((_, i) => i !== n) })
                    }
                  />
                </div>
                <div className="grid gap-2 sm:grid-cols-[1fr_2fr]">
                  <Input
                    label={project ? "Project name" : "Label"}
                    placeholder={project ? "My project" : "LinkedIn"}
                    value={entry.name}
                    onChange={(name) => changeLink(n, { name })}
                  />
                  <Input
                    label="URL"
                    value={entry.url}
                    onChange={(url) => changeLink(n, { url })}
                    isInvalid={!!entry.url && !safeLink(entry.url)}
                    errorMessage="Enter an HTTP, HTTPS or mailto link."
                    placeholder="https://…"
                  />
                </div>
                {s.type === "social" && s.style !== "text" && (
                  <Choice
                    label="Platform icon"
                    value={entry.platform ?? "auto"}
                    onChange={(choice) =>
                      changeLink(n, {
                        platform:
                          choice === "auto" ? undefined : (choice as Network),
                      })
                    }
                    choices={[
                      {
                        id: "auto",
                        name:
                          "Automatic · " +
                          networks[detectNetwork(entry.url, entry.name)][0],
                      },
                      ...networkKeys.map((id) => ({
                        id,
                        name: networks[id][0],
                      })),
                    ]}
                  />
                )}
                {project && (
                  <Input
                    label="Description"
                    placeholder="Optional"
                    value={entry.description}
                    onChange={(description) => changeLink(n, { description })}
                  />
                )}
              </div>
            ))}
            <Button
              variant="secondary"
              leadingIcon={RiAddLine}
              onClick={() => addLink({ name: "", url: "", description: "" })}
            >
              {project ? "Add project" : "Add link"}
            </Button>
          </>
        )}
      </div>
    </Dialog>
  );
}
