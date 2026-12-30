import { SignInButton } from "./sign-in-button";

const MESSAGES: Record<string, string> = {
  "not-allowed": "That account isn't allowed in. Try your own Google account.",
  "sign-in-failed": "Sign-in didn't finish. Please try again.",
  "no-code": "Sign-in didn't finish. Please try again.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { error } = await searchParams;
  const message = typeof error === "string" ? MESSAGES[error] : undefined;

  return (
    <main className="gingham gingham-pink flex flex-1 items-center justify-center p-6">
      <div className="paper max-w-sm p-8 text-center">
        <h1 className="title-script text-5xl text-cherry">Inventory</h1>
        <p className="mt-3">Your fridge and wardrobe, kept tidy.</p>
        {message && <p className="mt-4 font-semibold text-cherry" role="alert">{message}</p>}
        <div className="mt-6">
          <SignInButton />
        </div>
      </div>
    </main>
  );
}
