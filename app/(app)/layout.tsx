import { logout } from "@/app/login/actions";
import { AppShell } from "@/components/shell/app-shell";
import { LogoutIcon } from "@/components/ui/icons";
import { getNotifications, requireUser } from "@/lib/data";
import { todayAR } from "@/lib/dates";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const [{ user }, notifications] = await Promise.all([requireUser(), getNotifications(todayAR())]);
  return (
    <AppShell
      email={user.email ?? ""}
      notifications={notifications}
      logout={
        <form action={logout}>
          <button
            title="Salir"
            aria-label="Salir"
            className="grid size-8 place-items-center rounded-lg text-subtle transition-colors duration-150 hover:bg-white/[0.08] hover:text-foreground"
          >
            <LogoutIcon className="size-4" />
          </button>
        </form>
      }
    >
      {children}
    </AppShell>
  );
}
