import Link from "next/link";
import { ArrowRight, Building2, Mail } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/form-bits";
import { Field } from "@/components/ui";
import { login, signupOpen } from "../actions";
import { PasswordInput } from "./password-input";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <>
      <p className="text-xs font-bold tracking-wider text-brand-600 uppercase">Firm workspace</p>
      <h1 className="mt-2 text-[2rem] leading-tight font-extrabold tracking-[-0.025em] text-ink">Welcome back</h1>
      <p className="mt-2 text-[15px] font-medium text-muted">Sign in to see today&apos;s filings, reviews and pending documents.</p>

      <ActionForm action={login} className="mt-8 space-y-5">
        <input type="hidden" name="next" value={next ?? ""} />
        <Field label="Work email">
          <div className="relative">
            <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input name="email" type="email" required autoComplete="email" placeholder="you@yourfirm.in" className="field h-11 pl-9" />
          </div>
        </Field>
        <Field label="Password">
          <PasswordInput />
        </Field>
        <SubmitButton className="h-11 w-full text-[15px]" pendingText="Signing in…">
          Sign in <ArrowRight className="ml-1 h-4 w-4" />
        </SubmitButton>
      </ActionForm>

      <div className="my-7 flex items-center gap-3 text-xs font-bold tracking-wider text-slate-500 uppercase">
        <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
      </div>

      <Link
        href="/portal/login"
        className="squash group flex items-center gap-3 rounded-xl border border-line bg-canvas px-4 py-3 hover:border-brand-300 hover:bg-brand-50"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-brand-600 ring-1 ring-line">
          <Building2 className="h-4 w-4" />
        </span>
        <span className="flex-1">
          <span className="block text-sm font-bold text-ink">Are you a client?</span>
          <span className="block text-[13px] font-medium text-muted">Upload documents and view invoices in the client portal</span>
        </span>
        <ArrowRight className="h-4 w-4 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-brand-600" />
      </Link>

      <p className="mt-6 text-sm font-medium text-muted">
        New here?{" "}
        <Link href="/guide" className="font-bold text-brand-700 hover:underline">
          Read the user guide
        </Link>
      </p>

      {(await signupOpen()) && (
        <p className="mt-6 text-sm font-medium text-muted">
          New firm?{" "}
          <Link href="/signup" className="font-bold text-brand-700 hover:underline">
            Create a workspace
          </Link>
        </p>
      )}
    </>
  );
}
