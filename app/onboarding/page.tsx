import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { OnboardingForm } from "@/components/onboarding-form";
import { ModeToggle } from "@/components/mode-toggle";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getLocalUserByClerkId } from "@/lib/users";

export default async function OnboardingPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const localUser = await getLocalUserByClerkId(userId);
  if (localUser) {
    redirect("/dashboard");
  }

  const profile = await currentUser();
  const defaultDisplayName =
    profile?.fullName ??
    [profile?.firstName, profile?.lastName].filter(Boolean).join(" ");

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-12">
      <div className="absolute top-6 right-6">
        <ModeToggle />
      </div>
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 -top-20 h-80 w-80 rounded-full bg-muted blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 bottom-10 h-80 w-80 rounded-full bg-accent blur-3xl"
      />

      <Card className="relative w-full max-w-lg">
        <CardHeader>
          <CardTitle>Finish your profile</CardTitle>
          <CardDescription>
            Set up your local CMS identity so we can attach spaces and usage
            to your account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <OnboardingForm defaultDisplayName={defaultDisplayName} />
        </CardContent>
      </Card>
    </main>
  );
}
