"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  onboardingSchema,
  type OnboardingInput,
} from "@/lib/validations/onboarding";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type OnboardingFormProps = {
  defaultDisplayName?: string;
};

type OnboardingApiResult = {
  success: boolean;
  message?: string;
  fieldErrors?: Partial<Record<keyof OnboardingInput, string>>;
};

export function OnboardingForm({ defaultDisplayName }: OnboardingFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<OnboardingInput>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: {
      displayName: defaultDisplayName ?? "",
      username: "",
    },
  });

  const onSubmit = form.handleSubmit((values) => {
    setFormError(null);

    startTransition(async () => {
      let result: OnboardingApiResult;
      try {
        const response = await fetch("/api/onboarding", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(values),
        });

        result = (await response.json()) as OnboardingApiResult;
      } catch {
        const message = "Unable to submit right now. Please try again.";
        setFormError(message);
        toast.error(message);
        return;
      }

      if (result.success) {
        toast.success("Setup complete.");
        router.replace("/dashboard");
        router.refresh();
        return;
      }

      if (result.fieldErrors?.displayName) {
        form.setError("displayName", {
          message: result.fieldErrors.displayName,
        });
      }

      if (result.fieldErrors?.username) {
        form.setError("username", {
          message: result.fieldErrors.username,
        });
      }

      if (result.message) {
        setFormError(result.message);
        toast.error(result.message);
      }
    });
  });

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="displayName">Display name</Label>
        <Input
          id="displayName"
          placeholder="Jane Doe"
          aria-invalid={!!form.formState.errors.displayName}
          {...form.register("displayName")}
        />
        {form.formState.errors.displayName ? (
          <p className="text-sm text-destructive">
            {form.formState.errors.displayName.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="username">Username</Label>
        <Input
          id="username"
          placeholder="jane_doe"
          aria-invalid={!!form.formState.errors.username}
          {...form.register("username")}
        />
        {form.formState.errors.username ? (
          <p className="text-sm text-destructive">
            {form.formState.errors.username.message}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            This becomes part of your public identity inside the CMS.
          </p>
        )}
      </div>

      {formError ? <p className="text-sm text-destructive">{formError}</p> : null}

      <Button
        type="submit"
        className="w-full"
        disabled={isPending || form.formState.isSubmitting}
      >
        {isPending ? "Saving..." : "Complete setup"}
      </Button>
    </form>
  );
}
