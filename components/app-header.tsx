import { logout } from "@/app/auth/actions";
import { Button } from "@/components/ui/button";
import { SubmitButton } from "@/components/submit-button";
export function AppHeader({ title, email }: { title: string; email: string }) {
  return (
    <header className="border-b">
      <div className="mx-auto flex max-w-4xl items-center justify-between p-4">
        <h1 className="font-semibold">{title}</h1>
        <div className="flex items-center gap-3">
         <span className="hidden text-sm text-muted-foreground sm:inline">{email}</span>
          <form action={logout}>
       <SubmitButton pendingText="Logging out">Logout</SubmitButton>
          </form>
        </div>
      </div>
    </header>
  );
}