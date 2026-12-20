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
          client.setAuth(
            ({ forceRefreshToken }) =>
              session.getToken({ template: "convex", skipCache: forceRefreshToken }),
            (authenticated) => {
              if (!authenticated) setStatus("Convex could not verify your Clerk session.");
            },
          );

          const unsubscribe = client.onUpdate(
            api.health.check,
            {},
            () => setStatus("Connected to Convex"),
            () => setStatus("Access check failed. Check your Clerk and Convex configuration."),
          );

          closeSession = () => {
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
