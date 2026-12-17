import { RiBookOpenLine } from "@remixicon/react";
import {
  Accordion,
  AccordionItem,
} from "@/components/base/accordion/accordion";
import { Dialog } from "@/components/readme-kit/design";
import { project, projectUrl, starDesigns } from "@/lib/access";
import { cards } from "@/lib/model";

export function Guide({ close }: { close: () => void }) {
  return (
    <Dialog
      name="Using ReadmeKit"
      close={close}
      size="lg"
      icon={RiBookOpenLine}
    >
      <Accordion
        variant="divided"
        defaultExpandedKeys={["Start with a profile or repository"]}
      >
        <AccordionItem
          title="Start with a profile or repository"
          id="Start with a profile or repository"
        >
          <div className="guide">
            <p>
              Enter a GitHub URL, <code>username</code> or{" "}
              <code>owner/repo</code> and press Enter. Pick a style to apply it
              to all images. Mix restores the original combination.
            </p>
          </div>
        </AccordionItem>
        <AccordionItem title="Build a README" id="Build a README">
          <div className="guide">
            <p>
              The builder starts on Profile. Choose a template or add About Me,
              Tech Stack, Social Links and Featured Projects. Switch to
              Repository for a project README. Select a card in the sidebar to
              append it to the live preview. Drag sections, use the arrow
              controls, or move a focused handle with Space and the arrow keys.
              Use Pair to place cards side by side. Check the preview, then copy
              the Markdown or download README.md. Drafts stay in this browser
              for each source.
            </p>
          </div>
        </AccordionItem>
        <AccordionItem title="Free and star designs" id="Free and star designs">
          <div className="guide">
            <p>
              {cards.length - starDesigns.size} templates are free without an
              account. You can preview all cards with your data. To edit or
              export the other {starDesigns.size}, sign in with GitHub and
              manually star{" "}
              <a href={projectUrl} target="_blank" rel="noreferrer">
                {project}
              </a>
              . Your readers can view published embeds without signing in.
            </p>
          </div>
        </AccordionItem>
        <AccordionItem
          title="Customize and download"
          id="Customize and download"
        >
          <div className="guide">
            <p>
              Open a card and choose Layout to compare designs, change the
              aspect ratio, or hide the name and avatar. Choose Style to change
              the theme, accent and corners. Set Corner radius to zero for
              square corners, or apply a radius to all cards or badges. Gallery
              cards always appear in landscape. The editor, downloads and embed
              links use your chosen size. Settings last until you reload or
              change the source.
            </p>
          </div>
        </AccordionItem>
        <AccordionItem
          title="Keep your README updated"
          id="Keep your README updated"
        >
          <div className="guide">
            <p>
              Copy Markdown from the editor to embed a live SVG. For public
              READMEs, use a publicly reachable ReadmeKit deployment. Downloads
              are static snapshots. To place two cards side by side, select Two
              columns, choose a second image under Pair with and click Copy
              pair.
            </p>
          </div>
        </AccordionItem>
        <AccordionItem
          title="Where the numbers come from"
          id="Where the numbers come from"
        >
          <div className="guide">
            <p>
              GitHub supplies repository statistics and{" "}
              <a
                href="https://docs.github.com/en/rest/activity/starring#get-repository-star-history"
                target="_blank"
                rel="noreferrer"
              >
                weekly star history
              </a>
              . The chart counts when current stars were added. Removed stars
              are excluded. Missing history stays blank. GitHub rate limits and
              repository settings can affect which images are available. The
              server caches data for one hour.
            </p>
            <p>
              Profile activity comes from the public contribution calendar.
              Streaks count consecutive days in that calendar through its last
              date. Project statistics exclude forks. Languages count public
              projects by primary language. Cards with unavailable data stay
              hidden.
            </p>
          </div>
        </AccordionItem>
        <AccordionItem title="Choose an image" id="Choose an image">
          <div className="guide">
            <p>
              Filter the gallery by category. SVG preserves motion on animated
              cards. PNG captures a single frame. Badges fit inline with README
              text.
            </p>
            <p>Custom text appears in the shared URL. Keep it public.</p>
          </div>
        </AccordionItem>
        <AccordionItem title="Account data" id="Account data">
          <div className="guide">
            <p>
              ReadmeKit uses GitHub profile and email access to sign you in.
              When GitHub sends a star or unstar event, we store your numeric
              GitHub ID and star status even if you haven’t signed in yet.
              Removing your star ends premium access. Published embeds stay
              visible.
            </p>
          </div>
        </AccordionItem>
      </Accordion>
    </Dialog>
  );
}
