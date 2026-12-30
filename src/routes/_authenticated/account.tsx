import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { useAccount } from "@/controllers/useAccount";
import { ROLE_LABELS } from "@/services/cricket";
import { AppShell } from "@/views/components/layout/AppShell";
import { Button } from "@/views/components/ui/button";
import { Input } from "@/views/components/ui/input";
import { Label } from "@/views/components/ui/label";

export const Route = createFileRoute("/_authenticated/account")({
  head: () => ({ meta: [{ title: "Account — CrickIQ" }] }),
  component: AccountPage,
});

function AccountPage() {
  const { profile, saveProfile, changePassword } = useAccount();
  const [password, setPassword] = useState("");
  const user = profile.data;

  return (
    <AppShell title="Account" subtitle="Your profile and password">
      {profile.isPending ? <p className="text-sm text-muted-foreground">Loading…</p> : null}
      {profile.isError ? (
        <p className="text-sm text-destructive">Could not load your profile. Try again shortly.</p>
      ) : null}
      {user ? (
        <div className="grid max-w-3xl gap-6 md:grid-cols-2">
          <form
            key={user.id}
            className="panel space-y-4 p-5"
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              saveProfile.mutate({
                fullName: String(form.get("fullName")),
                organization: String(form.get("organization")),
              });
            }}
          >
            <p className="text-sm text-muted-foreground">
              {user.email} · {ROLE_LABELS[user.role]} (set by an administrator)
            </p>
            <div className="space-y-2">
              <Label htmlFor="fullName">Full name</Label>
              <Input id="fullName" name="fullName" required defaultValue={user.full_name} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="organization">Team / organisation</Label>
              <Input id="organization" name="organization" defaultValue={user.organization} />
            </div>
            <Button type="submit" disabled={saveProfile.isPending}>
              {saveProfile.isPending ? "Saving…" : "Save profile"}
            </Button>
          </form>

          <form
            className="panel space-y-4 p-5"
            onSubmit={(e) => {
              e.preventDefault();
              changePassword.mutate(password, { onSuccess: () => setPassword("") });
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="newPassword">New password</Label>
              <Input
                id="newPassword"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={changePassword.isPending}>
              {changePassword.isPending ? "Changing…" : "Change password"}
            </Button>
          </form>
        </div>
      ) : null}
    </AppShell>
  );
}
