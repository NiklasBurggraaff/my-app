import { Clerk } from "@clerk/clerk-js";
import { createFileRoute } from "@tanstack/solid-router";
import { ConvexClient } from "convex/browser";
import posthog from "posthog-js";
import { createSignal, onCleanup, onMount } from "solid-js";
import { api } from "../../convex/_generated/api";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const [status, setStatus] = createSignal("Loading sign-in…");
  let account!: HTMLDivElement;

  onMount(() => {
    const clerkKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
    const convexUrl = import.meta.env.VITE_CONVEX_URL;
    if (!clerkKey || !convexUrl) {
      setStatus("Set VITE_CLERK_PUBLISHABLE_KEY and VITE_CONVEX_URL to connect the app.");
      return;
    }

    const clerk = new Clerk(clerkKey);
    const posthogKey =
      import.meta.env.VITE_POSTHOG_KEY || import.meta.env.VITE_POSTHOG_PROJECT_TOKEN;
    if (posthogKey) {
      posthog.init(posthogKey, {
        api_host: import.meta.env.VITE_POSTHOG_HOST || "https://us.i.posthog.com",
        person_profiles: "identified_only",
        capture_pageview: false,
        autocapture: false,
        disable_session_recording: true,
      });
    }

    let disposed = false;
    let removeListener: (() => void) | undefined;
    let closeSession: (() => void) | undefined;
    let activeSessionId: string | null | undefined;

    onCleanup(() => {
      disposed = true;
      removeListener?.();
      closeSession?.();
    });

    void clerk
      .load()
      .then(() => {
        if (disposed) return;
        removeListener = clerk.addListener(({ session }) => {
          const sessionId = session?.id ?? null;
          if (sessionId === activeSessionId) return;
          const wasSignedIn = Boolean(activeSessionId);
          closeSession?.();
          activeSessionId = sessionId;

          if (wasSignedIn && posthogKey) {
            posthog.capture("user_signed_out");
            posthog.reset();
          }

          if (!session) {
            setStatus("Sign in to access your personal app.");
            clerk.mountSignIn(account, { routing: "hash", forceRedirectUrl: "/" });
            closeSession = () => clerk.unmountSignIn(account);
            return;
          }

          clerk.mountUserButton(account);
          if (posthogKey) {
            posthog.identify(session.user.id);
            posthog.capture("personal_app_opened");
          }

          setStatus("Checking access…");
          const client = new ConvexClient(convexUrl);
          let sessionClosed = false;
          let tokenUnavailable = false;
          const timeout = window.setTimeout(() => {
            setStatus("Convex did not respond. Check your connection and reload to retry.");
          }, 15_000);
          const reportStatus = (message: string) => {
            if (sessionClosed) return;
            window.clearTimeout(timeout);
            setStatus(message);
          };

          client.setAuth(
            async ({ forceRefreshToken }) => {
              try {
                const audience = session.lastActiveToken?.jwt?.claims.aud;
                const token = await session.getToken({
                  template: audience === "convex" ? undefined : "convex",
                  skipCache: forceRefreshToken,
                });
                if (token) {
                  tokenUnavailable = false;
                  return token;
                }
              } catch (error) {
                console.error("Could not get a Convex token from Clerk", error);
              }

              tokenUnavailable = true;
              reportStatus(
                "Clerk could not issue a token for Convex. Check that the Convex integration is active in this Clerk instance, then sign in again.",
              );
              return null;
            },
            (authenticated) => {
              if (!authenticated && !tokenUnavailable) {
                reportStatus(
                  "Convex rejected the Clerk token. Check the issuer configured in Convex.",
                );
              }
            },
          );

          const unsubscribe = client.onUpdate(
            api.health.check,
            {},
            () => reportStatus("Connected to Convex"),
            (error) => {
              console.error("Convex access check failed", error);
              if (!tokenUnavailable) {
                reportStatus(
                  "Access check failed. Verify that this Clerk account is the configured Convex owner.",
                );
              }
            },
          );

          closeSession = () => {
            sessionClosed = true;
            window.clearTimeout(timeout);
            unsubscribe();
            void client.close();
            clerk.unmountUserButton(account);
          };
        });
      })
      .catch(() => {
        if (!disposed)
          setStatus("Could not load Clerk. Check your publishable key and connection.");
      });
  });

  return (
    <>
      <h1>Personal App</h1>
      <p role="status">{status()}</p>
      <div ref={account} />
    </>
  );
}
