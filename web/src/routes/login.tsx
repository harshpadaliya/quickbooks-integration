import { createFileRoute, redirect } from '@tanstack/react-router'
import { Button } from '#/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#/components/ui/card'
import { authStatusQuery } from '#/api/auth/queries'

export const Route = createFileRoute('/login')({
  beforeLoad: async ({ context }) => {
    const status = await context.queryClient.ensureQueryData(authStatusQuery)
    if (status.connected) throw redirect({ to: '/' })
  },
  component: LoginPage,
})

function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <Card className="w-full max-w-xl shadow-lg">
        <CardHeader className="space-y-3 pb-2 text-center">
          <CardTitle className="text-3xl sm:text-4xl">Sign in with QuickBooks</CardTitle>
          <CardDescription className="text-base">
            Connect this app to your QuickBooks Online company so we can sync customers and
            invoices.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 pt-6">
          <Button
            className="w-full"
            size="lg"
            onClick={() => {
              window.location.href = '/api/auth/connect'
            }}
          >
            Login with QuickBooks
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            You'll be redirected to Intuit to authorize this app, then sent back here.
          </p>
        </CardContent>
      </Card>
    </main>
  )
}
