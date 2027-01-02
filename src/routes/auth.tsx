import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";

import { usePasswordReset } from "@/controllers/useAccount";
import { useAuthActions } from "@/controllers/useAuthActions";
import { EMPTY_DETAILS, type SignUpInput } from "@/models/authSchemas";
import { ProfileFields } from "@/views/components/auth/ProfileFields";
import { redirectIfSignedIn } from "@/controllers/guards";
import { Button } from "@/views/components/ui/button";
import { Input } from "@/views/components/ui/input";
import { Label } from "@/views/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/views/components/ui/tabs";
import heroImage from "../assets/hero-stadium.jpg";
import { TimeClock } from "@/views/components/layout/TimeClock";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — CrickIQ" },
      {
        name: "description",
        content: "Sign in to CrickIQ to manage squads, fixtures, live scoring and AI analysis.",
      },
      { property: "og:title", content: "Sign in — CrickIQ" },
      {
        property: "og:description",
        content: "Access your cricket analytics and team management workspace.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  beforeLoad: redirectIfSignedIn,
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const { loading, signIn: doSignIn, signUp: doSignUp, enterAsGuest } = useAuthActions();
  const reset = usePasswordReset();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [details, setDetails] = useState(EMPTY_DETAILS);
  const [startTab] = useState(() => sessionStorage.getItem("auth-tab") ?? "signin");
  useEffect(() => sessionStorage.removeItem("auth-tab"), []);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    if (await doSignIn(email, password)) navigate({ to: "/dashboard" });
  }

  async function signUp(e: React.FormEvent) {
    e.preventDefault();
    // The schema rejects an unchosen role with a message.
    const values = { ...details, email, password } as SignUpInput;
    if (await doSignUp(values)) navigate({ to: "/dashboard" });
  }

  async function guest() {
    if (await enterAsGuest()) navigate({ to: "/dashboard" });
  }

  return (
    <div className="relative grid min-h-screen lg:grid-cols-2">
      <div className="absolute top-4 right-4 z-30">
        <TimeClock />
      </div>
      <div className="dark relative hidden bg-background text-foreground lg:block">
        <img
          src={heroImage}
          alt="Floodlit cricket stadium"
          className="absolute inset-0 size-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-tr from-background via-background/70 to-transparent" />
        <div className="relative flex h-full flex-col justify-between p-10">
          <Link to="/" className="flex items-center gap-2">
            <span className="grid size-8 place-items-center rounded-md bg-primary text-primary-foreground">
              <Sparkles className="size-4" />
            </span>
            <span className="font-display text-xl font-semibold">CrickIQ</span>
          </Link>
          <div>
            <h2 className="max-w-md text-4xl font-semibold leading-tight">
              Selection calls backed by three years of international data.
            </h2>
            <p className="mt-3 max-w-md text-muted-foreground">
              India · Australia · England · Pakistan · New Zealand
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-md">
          <h1 className="font-display text-3xl font-semibold">Welcome to CrickIQ</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Sign in as a coach or player, or look around as a guest.
          </p>

          <Tabs defaultValue={startTab} className="mt-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Sign in</TabsTrigger>
              <TabsTrigger value="signup">Create account</TabsTrigger>
            </TabsList>

            <TabsContent value="signin">
              <form onSubmit={signIn} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Signing in…" : "Sign in"}
                </Button>
                <Button
                  type="button"
                  variant="link"
                  className="w-full"
                  disabled={reset.isPending}
                  onClick={() => reset.mutate(email)}
                >
                  Forgot password?
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={signUp} className="space-y-4">
                <ProfileFields value={details} onChange={setDetails} />
                <div className="space-y-2">
                  <Label htmlFor="email2">Email</Label>
                  <Input
                    id="email2"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password2">Password</Label>
                  <Input
                    id="password2"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Creating…" : "Create account"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <div className="mt-6 border-t border-border pt-4">
            <Button variant="outline" className="w-full" disabled={loading} onClick={guest}>
              Continue as guest
            </Button>
            <p className="mt-2 text-center text-xs text-muted-foreground">
              For players and teams: no sign-up. Save your own game and ask the coach.
            </p>
          </div>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            <Link to="/" className="underline">
              Back to overview
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
