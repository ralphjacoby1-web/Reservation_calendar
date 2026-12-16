import { logout } from "@/app/login/actions";
import { AppShell } from "@/components/shell/app-shell";
import { LogoutIcon } from "@/components/ui/icons";
import { requireUser } from "@/lib/data";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireUser();
  return (
    <AppShell
      email={user.email ?? ""}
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
