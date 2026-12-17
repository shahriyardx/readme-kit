import { ArrowRight, Check, ExternalLink } from "lucide-react";
import type { ReactNode } from "react";
import { Button, ButtonLink } from "@/components/base/buttons/button";
import { SocialButton } from "@/components/base/social-button/social-button";
import { Dialog, Picture } from "@/components/readme-kit/design";
import { type Access, project, projectUrl, starDesigns } from "@/lib/access";
import { cards, type Options, type Source } from "@/lib/model";

const freeDesigns = cards.length - starDesigns.size;

/** One step of the unlock: done, the one to do now, or still to come. */
function Step({
  n,
  state,
  title,
  detail,
}: {
  n: number;
  state: "done" | "current" | "next";
  title: ReactNode;
  detail?: ReactNode;
}) {
  return (
    <li className="flex gap-3">
      <span
        className={
          "mt-px grid size-6 shrink-0 place-items-center rounded-full text-caption-1-medium " +
          (state === "done"
            ? "bg-green-600 text-white"
            : state === "current"
              ? "border-[1.5px] border-accent-600 text-accent-600"
              : "border border-border-button-default text-text-secondary")
        }
      >
        {state === "done" ? (
          <Check size={14} strokeWidth={3} aria-label="Done" />
        ) : (
          n
        )}
      </span>
      <span className="min-w-0">
        <span
          className={
            "block text-body-medium " +
            (state === "next" ? "text-text-secondary" : "")
          }
        >
          {title}
        </span>
        {detail && (
          <span className="block text-caption-1-regular text-text-secondary">
            {detail}
          </span>
        )}
      </span>
    </li>
  );
}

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
  const signedIn = !!viewer.login;
  const starred = !!viewer.starred;
  const waiting = (checking && !viewer.source) || loading;
  return (
    <Dialog
      close={close}
      name={target !== null ? "Unlock " + cards[target] : "Premium designs"}
    >
      <div className="accessPanel flex flex-col gap-5">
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
        {waiting ? (
          <p role="status" className="text-text-secondary">
            Checking your GitHub account…
          </p>
        ) : viewer.configured === false && !signedIn ? (
          <p className="setup" role="status">
            GitHub sign-in isn’t set up on this site yet. The {freeDesigns} free
            designs work without it.
          </p>
        ) : (
          <>
            <p className="text-title-3-medium">
              {starred
                ? "All " + starDesigns.size + " premium designs are unlocked"
                : "One GitHub star unlocks all " +
                  starDesigns.size +
                  " premium designs"}
            </p>
            <ol className="flex flex-col gap-3">
              <Step
                n={1}
                state={signedIn ? "done" : "current"}
                title="Sign in with GitHub"
                detail={signedIn && <>Signed in as @{viewer.login}</>}
              />
              <Step
                n={2}
                state={starred ? "done" : signedIn ? "current" : "next"}
                title={"Star " + project}
                detail={
                  starred
                    ? "Starred. Thanks for the support."
                    : signedIn &&
                      "Already starred? This window updates once GitHub confirms it."
                }
              />
            </ol>
            {starred ? (
              target !== null && (
                <Button
                  className="h-10"
                  onClick={use}
                  trailingIcon={ArrowRight}
                >
                  Use this design
                </Button>
              )
            ) : signedIn ? (
              viewer.error ? (
                <Button variant="secondary" onClick={() => check()}>
                  Check again
                </Button>
              ) : (
                <ButtonLink
                  className="h-10"
                  href={projectUrl}
                  target="_blank"
                  rel="noreferrer"
                  trailingIcon={ExternalLink}
                >
                  Star on GitHub
                </ButtonLink>
              )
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
          <p role="alert" className="text-text-error-primary">
            {viewer.error || authError}
          </p>
        )}
        {(!starred || signedIn) && (
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-body-medium text-text-secondary">
            {!starred && (
              <button
                type="button"
                className="reset hover:text-text-primary"
                onClick={browseFree}
              >
                Use the {freeDesigns} free designs instead
              </button>
            )}
            {signedIn && (
              <button
                type="button"
                className="reset hover:text-text-primary"
                disabled={checking}
                onClick={async () => {
                  await check(true);
                  close();
                }}
              >
                Sign out
              </button>
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
}
