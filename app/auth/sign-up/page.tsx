import { SignUpForm } from "@/features/auth";

export default function Page() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 items-center p-6">
      <div className="w-full">
        <SignUpForm />
      </div>
    </main>
  );
}
