import * as React from 'react'
import { cn } from '@/lib/utils'
import { Button } from './button'
import { Checkbox } from './checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './dialog'
import { Field } from './field'
import { Icon } from './icon'
import { Input } from './input'
import { OtpInput } from './otp-input'
import { SegmentedControl } from './segmented-control'

/* -------------------------------------------------------------------------- */
/* Brand SSO SVG marks (inline, crisp at any DPI, light & dark safe)           */
/* -------------------------------------------------------------------------- */

function GoogleMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1C6.23 6.87 8.88 4.76 12 4.76Z"
      />
    </svg>
  )
}

function GitHubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12 .5a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.03c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.31 3.5 1 .11-.78.42-1.31.76-1.61-2.66-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.66.25 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.62-5.49 5.92.43.37.81 1.1.81 2.22v3.29c0 .32.22.7.83.58A12 12 0 0 0 12 .5Z" />
    </svg>
  )
}

function FacebookMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#1877F2"
        d="M24 12.07C24 5.41 18.63 0 12 0S0 5.41 0 12.07c0 6.02 4.39 11.01 10.13 11.93v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.96h-1.51c-1.49 0-1.95.93-1.95 1.88v2.27h3.33l-.53 3.49h-2.8V24C19.61 23.08 24 18.09 24 12.07Z"
      />
    </svg>
  )
}

export type SsoProvider = 'google' | 'github' | 'facebook'

const SSO_META: Record<SsoProvider, { label: string; Mark: React.ComponentType<{ className?: string }> }> = {
  google: { label: 'Continue with Google', Mark: GoogleMark },
  github: { label: 'Continue with GitHub', Mark: GitHubMark },
  facebook: { label: 'Continue with Facebook', Mark: FacebookMark },
}

/* -------------------------------------------------------------------------- */
/* Composable Auth primitives                                                  */
/* -------------------------------------------------------------------------- */

export function AuthSocialButton({
  provider,
  busy = false,
  disabled = false,
  onClick,
  label,
  className,
}: {
  provider: SsoProvider
  busy?: boolean
  disabled?: boolean
  onClick?: () => void
  label?: string
  className?: string
}) {
  const { label: defaultLabel, Mark } = SSO_META[provider]
  return (
    <Button
      type="button"
      variant="surface"
      disabled={disabled || busy}
      onClick={onClick}
      className={cn(
        'h-10 w-full justify-center gap-2.5 rounded-xl bg-surface-container-high font-medium ring-1 ring-outline-variant/80 hover:bg-surface-container-highest',
        className
      )}
    >
      {busy ? (
        <Icon name="progress_activity" size={18} className="animate-spin text-primary-ink" />
      ) : (
        <Mark className="h-[18px] w-[18px] shrink-0" />
      )}
      <span>{label ?? defaultLabel}</span>
    </Button>
  )
}

export function AuthDivider({ label = 'or continue with email' }: { label?: string }) {
  return (
    <div className="relative flex items-center gap-3 py-0.5">
      <span className="h-px flex-1 bg-outline-variant/80" />
      <span className="type-label text-on-surface-muted">{label}</span>
      <span className="h-px flex-1 bg-outline-variant/80" />
    </div>
  )
}

export const AuthPasswordInput = React.forwardRef<
  HTMLInputElement,
  Omit<React.ComponentPropsWithoutRef<typeof Input>, 'type' | 'trailingIcon'>
>(function AuthPasswordInput({ className, ...props }, ref) {
  const [visible, setVisible] = React.useState(false)
  return (
    <div className="relative">
      <Input
        ref={ref}
        type={visible ? 'text' : 'password'}
        leadingIcon="lock"
        className={cn('pr-10', className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        className="absolute right-1.5 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-on-surface-muted transition-colors hover:bg-surface-container-highest hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-ink"
      >
        <Icon name={visible ? 'visibility_off' : 'visibility'} size={17} />
      </button>
    </div>
  )
})

function scorePassword(pw: string) {
  const checks = {
    length: pw.length >= 8,
    mixed: /[a-z]/.test(pw) && /[A-Z]/.test(pw),
    number: /\d/.test(pw),
    symbol: /[^a-zA-Z0-9]/.test(pw),
  }
  const score = Object.values(checks).filter(Boolean).length
  return { checks, score }
}

export function AuthPasswordStrength({ password }: { password: string }) {
  const { checks, score } = scorePassword(password)
  if (!password) return null

  const label = score <= 1 ? 'Weak' : score === 2 ? 'Fair' : score === 3 ? 'Good' : 'Strong'
  const tone =
    score <= 1
      ? 'bg-danger'
      : score === 2
        ? 'bg-warning'
        : score === 3
          ? 'bg-primary'
          : 'bg-tertiary'

  return (
    <div className="space-y-1.5 pt-0.5">
      <div className="flex items-center gap-1.5">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn(
              'h-1 flex-1 rounded-full transition-colors duration-150',
              i < score ? tone : 'bg-surface-container-highest'
            )}
          />
        ))}
        <span className="ml-1 font-mono text-[10.5px] font-medium text-on-surface-muted">{label}</span>
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-on-surface-muted">
        <span className={cn(checks.length && 'text-tertiary')}>8+ chars</span>
        <span className={cn(checks.mixed && 'text-tertiary')}>Upper & lower</span>
        <span className={cn(checks.number && 'text-tertiary')}>Number</span>
        <span className={cn(checks.symbol && 'text-tertiary')}>Symbol</span>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Ready-to-use AuthDialog recipe (Sign In ↔ Register ↔ 2FA Verification)      */
/* -------------------------------------------------------------------------- */

export type AuthMode = 'login' | 'register'

export interface AuthDialogProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  defaultMode?: AuthMode
  trigger?: React.ReactNode
  /** Brand header label. */
  brand?: React.ReactNode
  /** Require an alphanumeric 2FA challenge step after email sign-in (default `true`). */
  requireTwoFactor?: boolean
  onSuccess?: (payload: {
    mode: AuthMode
    provider: SsoProvider | 'email'
    email?: string
    name?: string
    twoFactorCode?: string
  }) => void
}

export function AuthDialog({
  open,
  onOpenChange,
  defaultMode = 'login',
  trigger,
  brand = 'Signal Workspace',
  requireTwoFactor = true,
  onSuccess,
}: AuthDialogProps) {
  const [internalOpen, setInternalOpen] = React.useState(false)
  const isOpen = open ?? internalOpen
  const setOpen = (next: boolean) => {
    setInternalOpen(next)
    onOpenChange?.(next)
    if (!next) {
      setStep('credentials')
      setCode('')
      setBusyProvider(null)
      setError(null)
    }
  }

  const [mode, setMode] = React.useState<AuthMode>(defaultMode)
  const [step, setStep] = React.useState<'credentials' | '2fa'>('credentials')
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [remember, setRemember] = React.useState(true)
  const [code, setCode] = React.useState('')
  const [busyProvider, setBusyProvider] = React.useState<SsoProvider | 'email' | null>(null)
  const [error, setError] = React.useState<string | null>(null)

  const handleSso = (provider: SsoProvider) => {
    setError(null)
    setBusyProvider(provider)
    window.setTimeout(() => {
      setBusyProvider(null)
      onSuccess?.({ mode, provider })
      setOpen(false)
    }, 350)
  }

  const handleCredentialsSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (mode === 'register' && !name.trim()) {
      setError('Enter your name to create an account.')
      return
    }
    if (!email.includes('@')) {
      setError('Enter a valid email address.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }

    if (mode === 'login' && requireTwoFactor) {
      setStep('2fa')
      return
    }

    setBusyProvider('email')
    window.setTimeout(() => {
      setBusyProvider(null)
      onSuccess?.({ mode, provider: 'email', email: email.trim(), name: name.trim() || undefined })
      setOpen(false)
    }, 300)
  }

  const handleVerify2fa = (submittedCode = code) => {
    if (submittedCode.length < 6) {
      setError('Enter the full 6-character code.')
      return
    }
    setError(null)
    onSuccess?.({ mode, provider: 'email', email: email.trim(), twoFactorCode: submittedCode })
    setOpen(false)
  }

  return (
    <Dialog open={isOpen} onOpenChange={setOpen}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent className="w-[min(94vw,430px)] gap-4 p-6">
        {step === '2fa' ? (
          <>
            <DialogHeader>
              <div className="mb-1 inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-primary-container text-on-primary-container inset-ring inset-ring-primary-container-edge">
                <Icon name="verified_user" size={20} />
              </div>
              <DialogTitle>Two-factor verification</DialogTitle>
              <DialogDescription>
                Enter or paste the 6-character code sent for{' '}
                <span className="font-medium text-on-surface">{email}</span> (e.g.{' '}
                <code className="font-mono text-on-surface">EX6P90</code>).
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3">
              <Field label="Verification code" error={error}>
                <OtpInput
                  value={code}
                  onValueChange={(v) => {
                    setCode(v)
                    setError(null)
                  }}
                  groups={[3, 3]}
                  mode="alphanumeric"
                  onComplete={(full) => handleVerify2fa(full)}
                />
              </Field>

              <div className="flex items-center justify-between text-xs">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setCode('EX6P90')
                    setError(null)
                  }}
                >
                  Paste sample (EX6-P90)
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    setStep('credentials')
                    setCode('')
                    setError(null)
                  }}
                  className="cursor-pointer text-on-surface-muted underline-offset-2 hover:text-on-surface hover:underline"
                >
                  Back to sign in
                </button>
              </div>
            </div>

            <Button type="button" variant="filled" className="w-full" onClick={() => handleVerify2fa()}>
              Verify & continue
            </Button>
          </>
        ) : (
          <>
            <DialogHeader>
              <div className="flex flex-wrap items-center justify-between gap-2 pr-7">
                <span className="type-label text-on-surface-muted">{brand}</span>
                <SegmentedControl<AuthMode>
                  value={mode}
                  onChange={(m) => {
                    setMode(m)
                    setError(null)
                  }}
                  options={[
                    { value: 'login', label: 'Sign in' },
                    { value: 'register', label: 'Register' },
                  ]}
                />
              </div>
              <DialogTitle className="pt-1">
                {mode === 'login' ? 'Welcome back' : 'Create your account'}
              </DialogTitle>
              <DialogDescription>
                {mode === 'login'
                  ? 'Continue with SSO or sign in with your workspace email.'
                  : 'Start building in seconds with SSO or email credentials.'}
              </DialogDescription>
            </DialogHeader>

            {/* SSO Providers */}
            <div className="grid grid-cols-1 gap-2">
              <AuthSocialButton
                provider="google"
                busy={busyProvider === 'google'}
                disabled={busyProvider !== null}
                onClick={() => handleSso('google')}
              />
              <div className="grid grid-cols-2 gap-2">
                <AuthSocialButton
                  provider="github"
                  label="GitHub"
                  busy={busyProvider === 'github'}
                  disabled={busyProvider !== null}
                  onClick={() => handleSso('github')}
                />
                <AuthSocialButton
                  provider="facebook"
                  label="Facebook"
                  busy={busyProvider === 'facebook'}
                  disabled={busyProvider !== null}
                  onClick={() => handleSso('facebook')}
                />
              </div>
            </div>

            <AuthDivider />

            <form onSubmit={handleCredentialsSubmit} noValidate className="space-y-3">
              {mode === 'register' && (
                <Field label="Full name" required>
                  <Input
                    leadingIcon="person"
                    autoComplete="name"
                    placeholder="Alex Rivera"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </Field>
              )}

              <Field label="Email" required>
                <Input
                  type="email"
                  leadingIcon="mail"
                  autoComplete="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>

              <Field
                label="Password"
                required
                hint={
                  mode === 'login' ? (
                    <button
                      type="button"
                      onClick={() => setError('Reset link flow is wired via your auth backend.')}
                      className="cursor-pointer text-[11.5px] text-primary-ink hover:underline"
                    >
                      Forgot password?
                    </button>
                  ) : undefined
                }
              >
                <AuthPasswordInput
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                {mode === 'register' && <AuthPasswordStrength password={password} />}
              </Field>

              {mode === 'login' && (
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-on-surface-variant select-none">
                  <Checkbox checked={remember} onCheckedChange={(v) => setRemember(Boolean(v))} />
                  <span>Keep me signed in on this device</span>
                </label>
              )}

              {error && (
                <p
                  role="alert"
                  className="flex items-start gap-1.5 rounded-xl bg-danger-container/80 px-3 py-2 text-xs font-medium text-on-danger-container"
                >
                  <Icon name="error" size={15} className="mt-0.5 shrink-0" />
                  <span>{error}</span>
                </p>
              )}

              <Button
                type="submit"
                variant="filled"
                disabled={busyProvider !== null}
                className="w-full"
              >
                {busyProvider === 'email' && (
                  <Icon name="progress_activity" size={16} className="animate-spin" />
                )}
                {mode === 'login'
                  ? requireTwoFactor
                    ? 'Continue to 2FA'
                    : 'Sign in'
                  : 'Create account'}
              </Button>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

export const Auth = {
  Dialog: AuthDialog,
  SocialButton: AuthSocialButton,
  Divider: AuthDivider,
  PasswordInput: AuthPasswordInput,
  PasswordStrength: AuthPasswordStrength,
}
