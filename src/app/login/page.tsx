import { createClient } from '@/infrastructure/supabase/server';
import { redirect } from 'next/navigation';

export default async function LoginPage(props: { searchParams: Promise<{ message: string }> }) {
  const searchParams = await props.searchParams;
  const signIn = async (formData: FormData) => {
    'use server';
    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    
    if (!email || !password) {
      redirect('/login?message=Email and password required');
    }

    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      redirect(`/login?message=${error.message}`);
    }

    redirect('/dashboard');
  };

  return (
    <div className="min-h-screen bg-neutral-100 flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 bg-white p-10 rounded-xl shadow-lg border border-neutral-200">
        <div>
          <h2 className="text-center text-3xl font-extrabold text-neutral-900 tracking-tight">
            Raquel Boutique Admin
          </h2>
          <p className="mt-2 text-center text-sm text-neutral-600">
            Ingresa al panel de control
          </p>
        </div>
        <form className="mt-8 space-y-6" action={signIn}>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1" htmlFor="email-address">Correo Electrónico</label>
              <input
                id="email-address"
                name="email"
                type="email"
                required
                className="appearance-none relative block w-full px-3 py-2 border border-neutral-300 placeholder-neutral-500 text-neutral-900 rounded-md focus:outline-none focus:ring-black focus:border-black focus:z-10 sm:text-sm"
                placeholder="admin@raquelboutique.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1" htmlFor="password">Contraseña</label>
              <input
                id="password"
                name="password"
                type="password"
                required
                className="appearance-none relative block w-full px-3 py-2 border border-neutral-300 placeholder-neutral-500 text-neutral-900 rounded-md focus:outline-none focus:ring-black focus:border-black focus:z-10 sm:text-sm"
                placeholder="••••••••"
              />
            </div>
          </div>

          {searchParams?.message && (
            <p className="text-sm text-red-600 font-medium text-center bg-red-50 p-2 rounded-md">
              {searchParams.message}
            </p>
          )}

          <div>
            <button
              type="submit"
              className="group relative w-full flex justify-center py-2.5 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-black hover:bg-neutral-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-black transition-colors"
            >
              Iniciar Sesión
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
