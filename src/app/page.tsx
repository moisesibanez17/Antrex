import Link from 'next/link';
import { SignedIn, SignedOut, SignInButton, SignUpButton, UserButton } from '@clerk/nextjs';
import { ShoppingBag, Calendar, CreditCard, Building2 } from 'lucide-react';

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-white">
      {/* Navigation Header */}
      <header className="border-b border-gray-100 bg-white/80 backdrop-blur-md sticky top-0 z-50">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-lg">
              <Building2 className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight text-gray-900">Plataforma SaaS</span>
          </div>
          <nav className="flex items-center gap-4">
            <SignedOut>
              <SignInButton mode="modal">
                <button className="text-sm font-semibold text-gray-700 hover:text-indigo-600 transition">
                  Iniciar Sesión
                </button>
              </SignInButton>
              <SignUpButton mode="modal">
                <button className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 transition">
                  Registrar Negocio
                </button>
              </SignUpButton>
            </SignedOut>
            <SignedIn>
              <Link
                href="/dashboard"
                className="text-sm font-semibold text-gray-700 hover:text-indigo-600 transition"
              >
                Panel de Control
              </Link>
              <UserButton afterSignOutUrl="/" />
            </SignedIn>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="relative overflow-hidden px-6 lg:px-8 py-24 sm:py-32">
          {/* Background Decorative Gradients */}
          <div className="absolute inset-x-0 -top-40 -z-10 transform-gpu overflow-hidden blur-3xl sm:-top-80">
            <div
              className="relative left-[calc(50%-11rem)] aspect-[1155/678] w-[36rem] -translate-x-1/2 rotate-[30deg] bg-gradient-to-tr from-[#ff80b5] to-[#9089fc] opacity-30 sm:left-[calc(50%-30rem)] sm:w-[72rem]"
              style={{
                clipPath:
                  'polygon(74.1% 44.1%, 100% 61.6%, 97.5% 26.9%, 85.5% 0.1%, 80.7% 2%, 72.5% 32.5%, 60.2% 62.4%, 52.4% 68.1%, 47.5% 58.3%, 45.2% 34.5%, 27.5% 76.7%, 0.1% 64.9%, 17.9% 100%, 27.6% 76.8%, 76.1% 97.7%, 74.1% 44.1%)',
              }}
            />
          </div>

          <div className="mx-auto max-w-2xl text-center">
            <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 sm:text-6xl">
              Crea tu tienda y gestiona tus citas en un solo lugar
            </h1>
            <p className="mt-6 text-lg leading-8 text-gray-600">
              La plataforma SaaS multi-tenant que permite a cualquier negocio vender productos físicos y ofrecer reservas de citas y servicios con cobros automatizados a través de Stripe Connect.
            </p>
            <div className="mt-10 flex items-center justify-center gap-x-6">
              <Link
                href="/dashboard"
                className="rounded-md bg-indigo-600 px-6 py-3 text-base font-semibold text-white shadow-lg hover:bg-indigo-500 hover:scale-105 transition-all"
              >
                Comienza Gratis
              </Link>
              <a href="#features" className="text-sm font-semibold leading-6 text-gray-900">
                Ver características <span aria-hidden="true">→</span>
              </a>
            </div>
          </div>
        </section>

        {/* Feature Grid */}
        <section id="features" className="bg-gray-50 py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-6 lg:px-8">
            <div className="mx-auto max-w-2xl lg:text-center">
              <h2 className="text-base font-semibold leading-7 text-indigo-600">Escalabilidad Premium</h2>
              <p className="mt-2 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                Todo lo que tu negocio necesita para crecer
              </p>
            </div>
            <div className="mx-auto mt-16 max-w-2xl sm:mt-20 lg:mt-24 lg:max-w-none">
              <dl className="grid max-w-xl grid-cols-1 gap-x-8 gap-y-16 lg:max-w-none lg:grid-cols-3">
                <div className="flex flex-col bg-white p-8 rounded-2xl border border-slate-100 shadow-sm transition-all hover:shadow-md hover:border-slate-200 group">
                  <dt className="flex items-center gap-x-4 text-base font-bold leading-7 text-slate-800">
                    <div className="h-10 w-10 bg-indigo-50 flex items-center justify-center rounded-xl text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white shrink-0">
                      <ShoppingBag className="h-5 w-5" />
                    </div>
                    Tienda de Productos
                  </dt>
                  <dd className="mt-4 flex flex-auto flex-col text-sm leading-6 text-slate-500">
                    <p className="flex-auto">
                      Sube tu catálogo de productos físicos, controla inventario dinámico con alertas de stock bajo y procesa compras al instante.
                    </p>
                  </dd>
                </div>
                <div className="flex flex-col bg-white p-8 rounded-2xl border border-slate-100 shadow-sm transition-all hover:shadow-md hover:border-slate-200 group">
                  <dt className="flex items-center gap-x-4 text-base font-bold leading-7 text-slate-800">
                    <div className="h-10 w-10 bg-indigo-50 flex items-center justify-center rounded-xl text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white shrink-0">
                      <Calendar className="h-5 w-5" />
                    </div>
                    Agenda de Servicios
                  </dt>
                  <dd className="mt-4 flex flex-auto flex-col text-sm leading-6 text-slate-500">
                    <p className="flex-auto">
                      Define tu horario comercial global, duración de servicios y deja que tus clientes reserven slots bloqueando la disponibilidad en tiempo real.
                    </p>
                  </dd>
                </div>
                <div className="flex flex-col bg-white p-8 rounded-2xl border border-slate-100 shadow-sm transition-all hover:shadow-md hover:border-slate-200 group">
                  <dt className="flex items-center gap-x-4 text-base font-bold leading-7 text-slate-800">
                    <div className="h-10 w-10 bg-indigo-50 flex items-center justify-center rounded-xl text-indigo-600 transition-colors group-hover:bg-indigo-600 group-hover:text-white shrink-0">
                      <CreditCard className="h-5 w-5" />
                    </div>
                    Stripe Connect Express
                  </dt>
                  <dd className="mt-4 flex flex-auto flex-col text-sm leading-6 text-slate-500">
                    <p className="flex-auto">
                      Onboarding automatizado de merchants. Recibe dinero directamente a tu cuenta bancaria y reparte comisiones automáticamente.
                    </p>
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-gray-100 bg-white">
        <div className="mx-auto max-w-7xl px-6 py-12 md:flex md:items-center md:justify-between lg:px-8">
          <p className="mt-8 text-center text-xs leading-5 text-gray-500 md:order-1 md:mt-0">
            &copy; {new Date().getFullYear()} Plataforma SaaS Multi-tenant. Todos los derechos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
