import { Check, CodeXml, Copy } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/base/buttons/button";
import { Checkbox } from "@/components/base/checkbox/checkbox";
import { Input } from "@/components/base/input/input";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";
import { imageMarkup } from "@/lib/readme";

type Image = {
  path: string;
  name: string;
  /** The card's dark-mode version, when its style is light. */
  darkPath?: string;
};

export function Embed({
  path,
  name,
  darkPath,
  second,
}: Image & { second?: Image }) {
  const [tab, setTab] = useState(0),
    [copied, setCopied] = useState("");
  // Shared with the README builder's "Dark mode cards" setting.
  const [darkCards, setDarkCards] = useState(() => {
    try {
      return localStorage.getItem("bettergh:dark-cards") !== "off";
    } catch {
      return true;
    }
  });
  function toggleDarkCards(on: boolean) {
    setDarkCards(on);
    try {
      localStorage.setItem("bettergh:dark-cards", on ? "on" : "off");
    } catch {}
  }
  const ref = useRef<HTMLInputElement>(null);
  const origin = window.location.origin;
  const markup = (image: Image, width = "", html = false) =>
    imageMarkup(image.name, origin + image.path, {
      darkUrl: darkCards && image.darkPath ? origin + image.darkPath : "",
      width,
      html,
    });
  const image = { path, name, darkPath };
  const hasDark = !!(darkPath || second?.darkPath);
  const value = second
    ? markup(image, "49%") + " " + markup(second, "49%")
    : [markup(image), markup(image, "", true), origin + path][tab];
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      ref.current?.select();
      if (!document.execCommand("copy")) return;
    }
    setCopied(value);
    setTimeout(() => setCopied(""), 1600);
  }
  return (
    <div className="embed">
      <div className="tabs">
        {second ? (
          <b>Two-column README</b>
        ) : (
          <SegmentedControl
            aria-label="Embed format"
            selectedKeys={[String(tab)]}
            onSelectionChange={(keys) => setTab(Number([...keys][0]))}
          >
            {["Markdown", "HTML", "Image URL"].map((t, i) => (
              <SegmentedControlItem
                className="text-[13px]"
                id={String(i)}
                key={t}
              >
                {t}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        )}
      </div>
      <div className="copy flex gap-2">
        <Input
          className="min-w-0 flex-1"
          aria-label="Embed code"
          ref={ref}
          value={value}
          isReadOnly
          leadingIcon={CodeXml}
          onFocus={() => ref.current?.select()}
        />
        <Button
          variant="secondary"
          size="small"
          onClick={copy}
          leadingIcon={copied === value ? Check : Copy}
        >
          {copied === value
            ? "Copied"
            : "Copy " + (second ? "pair" : ["Markdown", "HTML", "URL"][tab])}
        </Button>
      </div>
      {hasDark && (second || tab < 2) && (
        <Checkbox isSelected={darkCards} onChange={toggleDarkCards}>
          Add a dark version for GitHub dark mode
        </Checkbox>
      )}
      {["localhost", "127.0.0.1", "[::1]"].includes(
        window.location.hostname,
      ) && <small>Local preview link. Public READMEs need a hosted URL.</small>}
    </div>
  );
}
