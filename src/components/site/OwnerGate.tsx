import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useState } from "react";
import { Btn, TextInput } from "./ui";
import { claimOwner, hasOwner, signIn } from "@/features/auth/owner";

/**
 * Sign-in panel for the owner of this browser's records. Two states: claim the passphrase
 * on first use, or sign in with the one already set. Delete is only offered once signed in.
 */
export function OwnerGate({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [claim, setClaim] = useState(false);
  const [user, setUser] = useState("");
  const [passphrase, setPassphrase] = useState("");
  const [again, setAgain] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setClaim(!hasOwner());
    setError(null);
    setPassphrase("");
    setAgain("");
  }, [open]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (claim && passphrase !== again) {
      setError("The two passphrases do not match.");
      return;
    }
    setBusy(true);
    try {
      if (claim) {
        await claimOwner(user, passphrase);
        onOpenChange(false);
        return;
      }
      const ok = await signIn(user, passphrase);
      if (!ok) {
        setError("That username and passphrase do not match the owner of this device.");
        return;
      }
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[80] bg-void/85 backdrop-blur-md data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[81] w-[min(30rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 border border-hairline bg-graphite p-6 shadow-[0_0_60px_-12px_oklch(0.83_0.083_144/35%)] focus:outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95">
          <Dialog.Title className="font-display text-3xl leading-tight text-bone">
            {claim ? "Set the owner passphrase" : "Owner sign-in"}
          </Dialog.Title>
          <Dialog.Description className="mt-2 text-sm leading-relaxed text-lichen">
            {claim
              ? "Deleting a project is limited to this browser's owner. Choose a username and passphrase now — no email, no server."
              : "Deleting a project needs the owner passphrase set on this device."}
          </Dialog.Description>

          <form onSubmit={submit} className="mt-6 grid gap-3">
            <TextInput
              label="Username"
              value={user}
              onChange={(e) => setUser(e.target.value)}
              autoComplete="username"
              autoFocus
            />
            <TextInput
              label="Passphrase"
              type="password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              autoComplete={claim ? "new-password" : "current-password"}
              hint={claim ? "At least 6 characters. It is kept only as a salted hash." : undefined}
            />
            {claim && (
              <TextInput
                label="Passphrase again"
                type="password"
                value={again}
                onChange={(e) => setAgain(e.target.value)}
                autoComplete="new-password"
              />
            )}
            {error && (
              <p
                role="alert"
                className="border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-bone"
              >
                {error}
              </p>
            )}
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <Btn type="submit" variant="primary" disabled={busy}>
                {busy ? "Checking…" : claim ? "Set passphrase & sign in" : "Sign in"}
              </Btn>
              <Dialog.Close asChild>
                <Btn variant="quiet">Cancel</Btn>
              </Dialog.Close>
            </div>
          </form>

          <p className="mt-5 border-t border-hairline pt-4 text-xs leading-relaxed text-lichen/80">
            This is a lock on this browser, not an account: the records themselves stay in this
            browser, so anyone who can read its storage can read them. There is no recovery — if the
            passphrase is lost, clearing this site's data resets the lock and removes the projects
            stored here with it.
          </p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
