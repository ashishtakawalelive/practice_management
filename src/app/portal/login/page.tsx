import { ActionForm, SubmitButton } from "@/components/form-bits";
import { Field } from "@/components/ui";
import { LogoMark } from "@/components/logo";
import { portalLogin } from "../actions";

export const metadata = { title: "Client portal" };

export default function PortalLoginPage() {
  return (
    <div className="app-canvas flex min-h-screen items-center justify-center px-4">
      <div className="page-enter w-full max-w-sm rounded-2xl border border-line bg-white p-8 shadow-card">
        <div className="flex items-center gap-2.5">
          <LogoMark size={30} />
          <div className="leading-tight">
            <p className="text-[15px] font-extrabold">Client portal</p>
            <p className="text-[12px] font-semibold text-muted">Your filings, documents and invoices</p>
          </div>
        </div>
        <h1 className="mt-6 text-2xl font-extrabold tracking-tight">Sign in</h1>
        <p className="mt-1 text-sm font-medium text-muted">Use the email and password your CA firm shared with you.</p>
        <ActionForm action={portalLogin} className="mt-6 space-y-4">
          <Field label="Email">
            <input name="email" type="email" required autoComplete="email" className="field" />
          </Field>
          <Field label="Password">
            <input name="password" type="password" required autoComplete="current-password" className="field" />
          </Field>
          <SubmitButton className="w-full" pendingText="Signing in…">
            Sign in
          </SubmitButton>
        </ActionForm>
        <p className="mt-6 text-xs font-medium text-muted">Staff of the CA firm sign in at the main sign-in page instead.</p>
      </div>
    </div>
  );
}
