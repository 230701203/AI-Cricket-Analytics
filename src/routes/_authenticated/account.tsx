import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { useAccount } from "@/controllers/useAccount";
import { useAuthActions } from "@/controllers/useAuthActions";
import type { Details, ProfileInput } from "@/models/authSchemas";
import type { AppRole } from "@/models/cricket";
import { ProfileFields } from "@/views/components/auth/ProfileFields";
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
  const { signOut } = useAuthActions();
  const [password, setPassword] = useState("");
  const user = profile.data;

  return (
    <AppShell title="Account" subtitle="Your profile and password">
      {profile.isPending ? <p className="text-sm text-muted-foreground">Loading…</p> : null}
      {profile.isError ? (
        <p className="text-sm text-destructive">Could not load your profile. Try again shortly.</p>
      ) : null}
      {user?.isGuest ? (
        <div className="panel max-w-md space-y-3 p-5">
          <p className="font-semibold">You are using a guest pass</p>
          <p className="text-sm text-muted-foreground">
            Create a free account to save your work and use the AI features.
          </p>
          <Button onClick={() => signOut("signup")}>Create account</Button>
        </div>
      ) : null}
      {user && !user.isGuest ? (
        <div className="grid max-w-3xl gap-6 md:grid-cols-2">
          <DetailsForm
            key={user.id}
            email={user.email}
            role={user.role}
            initial={{
              ...user.details,
              fullName: user.full_name,
              organization: user.organization,
              role: user.role === "coach" || user.role === "player" ? user.role : "",
            }}
            saving={saveProfile.isPending}
            onSave={(values) => saveProfile.mutate(values)}
          />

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

function DetailsForm({
  email,
  role,
  initial,
  saving,
  onSave,
}: {
  email: string;
  role: AppRole;
  initial: Details;
  saving: boolean;
  onSave: (values: ProfileInput) => void;
}) {
  const [details, setDetails] = useState(initial);
  const fixedRole = role !== "coach" && role !== "player";
  return (
    <form
      className="panel space-y-4 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(details as ProfileInput);
      }}
    >
      <p className="text-sm text-muted-foreground">
        {email} · {ROLE_LABELS[role]}
        {fixedRole ? " (set by an administrator)" : ""}
      </p>
      <ProfileFields value={details} onChange={setDetails} />
      <Button type="submit" disabled={saving}>
        {saving ? "Saving…" : "Save profile"}
      </Button>
    </form>
  );
}
