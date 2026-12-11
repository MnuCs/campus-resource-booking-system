
import { Link } from 'react-router-dom'

function AuthLayout({ title, subtitle, children }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-md">
        <header className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-700 text-xl font-bold text-white">
            CR
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Campus Resource Booking
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage university resources with ease.
          </p>
        </header>

        <section className="rounded-2xl bg-white p-7 shadow-lg sm:p-8">
          <div className="mb-7">
            <h2 className="text-xl font-semibold text-slate-900">
              {title}
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              {subtitle}
            </p>
          </div>

          {children}
        </section>

        <footer className="mt-6 text-center text-xs text-slate-500">
          <p>
            MNU Campus Resource Booking System
          </p>
          <p className="mt-2">
            <Link to="/login" className="hover:text-blue-700">
              Campus Resource Booking
            </Link>
          </p>
        </footer>
      </div>
    </main>
  )
}

export default AuthLayout
