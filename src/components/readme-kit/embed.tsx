import { Check, CodeXml, Copy } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/base/segmented-control/segmented-control";

export function Embed({
  path,
  name,
  second,
}: {
  path: string;
  name: string;
  second?: { path: string; name: string };
}) {
  const [tab, setTab] = useState(0),
    [copied, setCopied] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  const url = window.location.origin + path;
  const pairImage = (label: string, src: string) =>
    '<img width="49%" alt="' +
    label +
    '" src="' +
    src.replaceAll("&", "&amp;") +
    '" />';
  const value = second
    ? pairImage(name, url) +
      " " +
      pairImage(second.name, window.location.origin + second.path)
    : [
        "![" + name + "](" + url + ")",
        '<img src="' + url.replaceAll("&", "&amp;") + '" alt="' + name + '" />',
        url,
      ][tab];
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
      {["localhost", "127.0.0.1", "[::1]"].includes(
        window.location.hostname,
      ) && <small>Local preview link. Public READMEs need a hosted URL.</small>}
    </div>
  );
}
