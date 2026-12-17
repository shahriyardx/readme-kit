import { RiPaletteLine } from "@remixicon/react";
import { Check } from "lucide-react";
import { Button } from "@/components/base/buttons/button";
import { Dialog, Picture } from "@/components/readme-kit/design";
import { type Options, type Source, themes } from "@/lib/model";

export function StylePicker({
  repo,
  options,
  thumbnail,
  index,
  theme,
  select,
  close,
}: {
  repo: Source;
  /** Options of the sample card shown in each style. */
  options: Options;
  thumbnail: boolean;
  index: number;
  /** Selected gallery style, or -1 to mix styles. */
  theme: number;
  select: (theme: number) => void;
  close: () => void;
}) {
  return (
    <Dialog
      name="Gallery styles"
      close={close}
      size="studio"
      icon={RiPaletteLine}
    >
      <div className="mb-3 flex justify-between items-center gap-2">
        <span className="muted">
          Choose one style for the gallery or mix styles across cards.
        </span>
        <Button
          variant="secondary"
          className="shrink-0"
          onClick={() => select(-1)}
        >
          Mix styles
        </Button>
      </div>
      <div className="styleGrid">
        {themes.map((name, style) => (
          <button
            type="button"
            key={name}
            aria-label={name}
            aria-pressed={theme === style}
            onClick={() => select(style)}
          >
            <Picture
              repo={repo}
              thumbnail={thumbnail}
              index={index}
              options={{
                ...options,
                size: "landscape",
                theme: style,
                accent: "",
              }}
            />
            <span>
              {name}
              {theme === style && <Check size={16} />}
            </span>
          </button>
        ))}
      </div>
    </Dialog>
  );
}
