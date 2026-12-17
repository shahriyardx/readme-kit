import {
  ArrowRight,
  CircleCheck,
  ExternalLink,
  LogOut,
  Star,
} from "lucide-react";
import { Button, ButtonLink } from "@/components/base/buttons/button";
import { SocialButton } from "@/components/base/social-button/social-button";
import { Dialog, Picture } from "@/components/readme-kit/design";
import { type Access, project, projectUrl, starDesigns } from "@/lib/access";
import { cards, type Options, type Source } from "@/lib/model";

/** Sign in, star the project and see the account's premium access. */
export function AccessDialog({
  target,
  repo,
  options,
  locked,
  viewer,
  checking,
  loading,
  check,
  signingIn,
  signIn,
  authError,
  close,
  use,
  browseFree,
}: {
  /** The locked card the visitor wants, once it is ready to preview. */
  target: number | null;
  repo: Source;
  options: Options[];
  locked: (index: number) => boolean;
  viewer: Access & { source?: string };
  checking: boolean;
  loading: boolean;
  check: (logout?: boolean) => Promise<Access | undefined>;
  signingIn: boolean;
  signIn: () => void;
  authError: string;
  close: () => void;
  use: () => void;
  browseFree: () => void;
}) {
  return (
    <Dialog
      close={close}
      name={
        target !== null
          ? cards[target]
          : viewer.login
            ? "Your GitHub account"
            : "Sign in with GitHub"
      }
    >
      <div className="accessPanel flex flex-col gap-4">
        {target !== null && (
          <div className="grid place-items-center">
            <Picture
              repo={repo}
              thumbnail={locked(target)}
              index={target}
              options={{ ...options[target], size: "landscape" }}
            />
          </div>
        )}
        {(checking && !viewer.source) || loading ? (
          <p role="status">Loading your account…</p>
        ) : viewer.starred ? (
          <>
            <h3>
              <CircleCheck /> All designs unlocked
            </h3>
            <p>
              Signed in as <b>@{viewer.login}</b>. Thanks for starring
              ReadmeKit!
            </p>
            {target !== null && (
              <Button className="h-10" onClick={use}>
                Use this design <ArrowRight />
              </Button>
            )}
          </>
        ) : (
          <>
            <h3>
              <Star fill="#ffce60" /> Unlock {starDesigns.size} more designs
            </h3>
            <p>
              {viewer.login ? "Star " : "Sign in and star "}
              <a href={projectUrl} target="_blank" rel="noreferrer">
                {project}
              </a>{" "}
              on GitHub. Premium unlocks automatically. You can use{" "}
              {cards.length - starDesigns.size} free designs without an account.
            </p>
            {viewer.login ? (
              <>
                <p>
                  Signed in as <b>@{viewer.login}</b>
                </p>
                <ButtonLink
                  href={projectUrl}
                  target="_blank"
                  rel="noreferrer"
                  leadingIcon={Star}
                  trailingIcon={ExternalLink}
                >
                  Star on GitHub
                </ButtonLink>
                <p role="status">
                  Already starred? This window updates when GitHub confirms your
                  star.
                </p>
                {viewer.error && (
                  <Button variant="secondary" onClick={() => check()}>
                    Try again
                  </Button>
                )}
              </>
            ) : viewer.configured === false ? (
              <p className="setup" role="status">
                GitHub sign-in hasn’t been configured on this site yet. The free
                designs are ready to use.
              </p>
            ) : viewer.configured ? (
              <SocialButton
                brand="github"
                fullWidth
                appearance="black"
                disabled={signingIn}
                onClick={signIn}
              >
                Continue with GitHub
              </SocialButton>
            ) : (
              <Button
                variant="secondary"
                disabled={checking}
                onClick={() => check()}
              >
                {checking ? "Connecting…" : "Retry connection"}
              </Button>
            )}
          </>
        )}
        {(viewer.error || authError) && (
          <p role="alert">{viewer.error || authError}</p>
        )}
        {viewer.login ? (
          <button
            type="button"
            className="reset text-body-medium text-text-secondary inline-flex items-center justify-center gap-2"
            disabled={checking}
            onClick={async () => {
              await check(true);
              close();
            }}
          >
            <LogOut size={16} />
            Sign out
          </button>
        ) : (
          <button
            type="button"
            className="reset text-body-medium text-text-secondary inline-flex items-center justify-center gap-2"
            onClick={browseFree}
          >
            Browse free designs
          </button>
        )}
      </div>
    </Dialog>
  );
}
