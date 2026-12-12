import { SignInPanel } from "@/features/accounts/components/SignInPanel"
import * as m from "@/paraglide/messages.js"

type LoginPageProps = {
  /** How the way back from GitHub ended, when the sign-in didn't finish. */
  returnError?: "failed" | "cancelled"
}

/** Sign-in is optional: what it provides, what isn't required and what gets accessed are explained on one page. */
export function LoginPage({ returnError }: LoginPageProps) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 pt-6 pb-20 outline-none sm:px-6"
    >
      <SignInPanel
        placement="login"
        headingLevel="h1"
        title={m.login_title()}
        lead={m.login_optional()}
        returnError={returnError}
      />
    </main>
  )
}
