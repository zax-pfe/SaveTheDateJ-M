import LoginForm from "./login-form";

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm text-center">
        <p className="caps">Marie et Jean</p>
        <h1 className="mt-3 text-5xl italic">Les invités</h1>
        <p className="mt-4 text-muted">Espace réservé aux mariés.</p>
        <LoginForm />
      </div>
    </main>
  );
}
