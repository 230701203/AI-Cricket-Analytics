import { createFileRoute, Outlet } from "@tanstack/react-router";
import { requireUser } from "@/controllers/guards";

export const Route = createFileRoute("/_authenticated")({
  beforeLoad: requireUser,
  component: () => <Outlet />,
});
