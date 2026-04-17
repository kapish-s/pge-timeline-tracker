import AuthForm from '@/components/AuthForm'

export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">PGE Timeline Tracker</h1>
          <p className="text-gray-500 mt-2">Sumeru Software Solutions</p>
        </div>
        <AuthForm />
      </div>
    </main>
  )
}