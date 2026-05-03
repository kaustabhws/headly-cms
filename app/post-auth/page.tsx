import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { getLocalUserByClerkId } from "@/lib/users";

export default async function PostAuthPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const localUser = await getLocalUserByClerkId(userId);
  redirect(localUser ? "/dashboard" : "/onboarding");
}
