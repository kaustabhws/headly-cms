"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

type ConnectModel = {
  id: string;
  name: string;
  apiName: string;
  description: string | null;
  isSingleton: boolean;
};

type ApiKeyRow = {
  id: string;
  name: string;
  fingerprint: string;
  createdAt: string;
  updatedAt: string;
  lastUsedAt: string | null;
};

type SpaceConnectPanelProps = {
  spaceSlug: string;
  baseUrl: string;
  models: ConnectModel[];
  initialKeys: ApiKeyRow[];
};

type CreateKeyResponse = {
  success: boolean;
  message?: string;
  fieldErrors?: {
    name?: string;
  };
  key?: ApiKeyRow;
  apiKey?: string;
};

type DeleteKeyResponse = {
  success: boolean;
  message?: string;
};

function formatDate(dateString: string | null) {
  if (!dateString) {
    return "Never";
  }

  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) {
    return dateString;
  }

  return parsed.toLocaleString();
}

export function SpaceConnectPanel({
  spaceSlug,
  baseUrl,
  models,
  initialKeys,
}: SpaceConnectPanelProps) {
  const [keys, setKeys] = useState<ApiKeyRow[]>(initialKeys);
  const [newKeyName, setNewKeyName] = useState("");
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [isRevokingId, setIsRevokingId] = useState<string | null>(null);
  const [keyPendingRevoke, setKeyPendingRevoke] = useState<ApiKeyRow | null>(null);

  const exampleModel = models[0] ?? null;
  const defaultListEndpoint = `${baseUrl}/api/public/spaces/${spaceSlug}/models/{modelApiName}/entries?status=PUBLISHED&limit=25&offset=0`;

  const listEndpointByModel = useMemo(
    () =>
      models.map((model) => ({
        model,
        listUrl: `${baseUrl}/api/public/spaces/${spaceSlug}/models/${model.apiName}/entries?status=PUBLISHED&limit=25&offset=0`,
        singleUrl: `${baseUrl}/api/public/spaces/${spaceSlug}/models/${model.apiName}/entries/{entryIdOrSlug}?status=PUBLISHED`,
      })),
    [baseUrl, models, spaceSlug],
  );

  const exampleFetchSnippet = exampleModel
    ? `const response = await fetch('${baseUrl}/api/public/spaces/${spaceSlug}/models/${exampleModel.apiName}/entries?status=PUBLISHED&limit=25', {
  headers: {
    'x-api-key': process.env.CMS_API_KEY!,
  },
});

if (!response.ok) {
  throw new Error('Request failed');
}

const data = await response.json();
console.log(data.entries);`
    : `const response = await fetch('${defaultListEndpoint}', {
  headers: {
    'x-api-key': process.env.CMS_API_KEY!,
  },
});`;

  const exampleCurlSnippet = exampleModel
    ? `curl -X GET '${baseUrl}/api/public/spaces/${spaceSlug}/models/${exampleModel.apiName}/entries?status=PUBLISHED&limit=25' \\
  -H 'x-api-key: YOUR_API_KEY'`
    : `curl -X GET '${defaultListEndpoint}' \\
  -H 'x-api-key: YOUR_API_KEY'`;

  const createKey = () => {
    setFormError(null);
    setNameError(null);
    setRevealedKey(null);

    startTransition(async () => {
      let result: CreateKeyResponse;
      try {
        const response = await fetch(`/api/spaces/${spaceSlug}/keys`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: newKeyName,
          }),
        });

        result = (await response.json()) as CreateKeyResponse;
      } catch {
        const message = "Unable to create API key right now. Please try again.";
        setFormError(message);
        toast.error(message);
        return;
      }

      if (!result.success || !result.key || !result.apiKey) {
        setNameError(result.fieldErrors?.name ?? null);
        const message = result.message ?? "Unable to create API key right now.";
        setFormError(message);
        toast.error(message);
        return;
      }

      setKeys((prev) => [result.key as ApiKeyRow, ...prev]);
      setNewKeyName("");
      setRevealedKey(result.apiKey);
      toast.success("API key created.");
    });
  };

  const revokeKey = (keyId: string) => {
    setFormError(null);
    setIsRevokingId(keyId);

    startTransition(async () => {
      let result: DeleteKeyResponse;
      try {
        const response = await fetch(`/api/spaces/${spaceSlug}/keys/${keyId}`, {
          method: "DELETE",
        });

        result = (await response.json()) as DeleteKeyResponse;
      } catch {
        const message = "Unable to revoke API key right now. Please try again.";
        setFormError(message);
        toast.error(message);
        setIsRevokingId(null);
        return;
      }

      if (!result.success) {
        const message = result.message ?? "Unable to revoke API key.";
        setFormError(message);
        toast.error(message);
        setIsRevokingId(null);
        return;
      }

      setKeys((prev) => prev.filter((key) => key.id !== keyId));
      setIsRevokingId(null);
      setKeyPendingRevoke((current) => (current?.id === keyId ? null : current));
      toast.success("API key revoked.");
    });
  };

  const copyText = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success("Copied to clipboard.");
    } catch {
      const message = "Copy failed. You can still copy it manually.";
      setFormError(message);
      toast.error(message);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="bg-card/80">
        <CardHeader>
          <CardTitle>Connection Steps</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <p>1. Create an API key below (you will only see full key once).</p>
          <p>
            2. Use it in your app request headers as <code>x-api-key</code> or
            <code>Authorization: Bearer &lt;key&gt;</code>.
          </p>
          <p>3. Call the model endpoints listed below.</p>
          <p>
            4. By default, API returns only <code>PUBLISHED</code> entries. Use
            <code>status=ALL</code> if needed.
          </p>
        </CardContent>
      </Card>

      <Card className="bg-card/80">
        <CardHeader>
          <CardTitle>API Keys</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2 sm:max-w-lg">
            <Label htmlFor="api-key-name">Key name</Label>
            <div className="flex gap-2">
              <Input
                id="api-key-name"
                placeholder="My portfolio frontend"
                value={newKeyName}
                onChange={(event) => setNewKeyName(event.target.value)}
                aria-invalid={!!nameError}
              />
              <Button
                type="button"
                disabled={isPending}
                onClick={createKey}
                className="shrink-0"
              >
                {isPending ? "Creating..." : "Create key"}
              </Button>
            </div>
            {nameError ? <p className="text-sm text-destructive">{nameError}</p> : null}
          </div>

          {revealedKey ? (
            <div className="space-y-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3">
              <p className="text-sm font-medium">Copy this key now (shown only once):</p>
              <div className="flex flex-wrap items-center gap-2">
                <code className="rounded bg-background/70 px-2 py-1 text-xs">
                  {revealedKey}
                </code>
                <Button size="sm" variant="outline" onClick={() => copyText(revealedKey)}>
                  Copy
                </Button>
              </div>
            </div>
          ) : null}

          {formError ? <p className="text-sm text-destructive">{formError}</p> : null}

          <Separator />

          {keys.length === 0 ? (
            <p className="text-sm text-muted-foreground">No API keys created yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead className="text-left text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Name</th>
                    <th className="py-2 pr-4 font-medium">Fingerprint</th>
                    <th className="py-2 pr-4 font-medium">Last used</th>
                    <th className="py-2 pr-4 font-medium">Created</th>
                    <th className="py-2 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {keys.map((key) => (
                    <tr key={key.id} className="border-t border-border/60">
                      <td className="py-2 pr-4">{key.name}</td>
                      <td className="py-2 pr-4 font-mono text-xs">{key.fingerprint}</td>
                      <td className="py-2 pr-4 text-muted-foreground">
                        {formatDate(key.lastUsedAt)}
                      </td>
                      <td className="py-2 pr-4 text-muted-foreground">
                        {formatDate(key.createdAt)}
                      </td>
                      <td className="py-2 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          className={cn("text-destructive", isRevokingId === key.id && "opacity-60")}
                          disabled={isPending}
                          onClick={() => setKeyPendingRevoke(key)}
                        >
                          Revoke
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="bg-card/80">
        <CardHeader>
          <CardTitle>REST Endpoints</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">List entries by model</p>
            <pre className="overflow-x-auto rounded-lg border border-border/70 bg-background/70 p-3 text-xs">
              {defaultListEndpoint}
            </pre>
          </div>

          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">Auth header</p>
            <pre className="overflow-x-auto rounded-lg border border-border/70 bg-background/70 p-3 text-xs">
              {`x-api-key: YOUR_API_KEY`}
            </pre>
          </div>

          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Available model endpoints in this space
            </p>
            <div className="space-y-4">
              {listEndpointByModel.map(({ model, listUrl, singleUrl }) => (
                <div key={model.id} className="rounded-xl border border-border/70 p-3">
                  <p className="font-medium">
                    {model.name} <span className="text-muted-foreground">({model.apiName})</span>
                  </p>
                  {model.description ? (
                    <p className="mb-2 text-xs text-muted-foreground">{model.description}</p>
                  ) : null}
                  <p className="mt-2 text-xs text-muted-foreground">List endpoint</p>
                  <pre className="overflow-x-auto rounded bg-background/70 p-2 text-xs">
                    {listUrl}
                  </pre>
                  <p className="mt-2 text-xs text-muted-foreground">Single entry endpoint</p>
                  <pre className="overflow-x-auto rounded bg-background/70 p-2 text-xs">
                    {singleUrl}
                  </pre>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">JavaScript fetch example</p>
            <pre className="overflow-x-auto rounded-lg border border-border/70 bg-background/70 p-3 text-xs">
              {exampleFetchSnippet}
            </pre>
          </div>

          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">cURL example</p>
            <pre className="overflow-x-auto rounded-lg border border-border/70 bg-background/70 p-3 text-xs">
              {exampleCurlSnippet}
            </pre>
          </div>
        </CardContent>
      </Card>

      <AlertDialog
        open={!!keyPendingRevoke}
        onOpenChange={(open) => {
          if (!open) {
            setKeyPendingRevoke(null);
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke API key?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone for{" "}
              <span className="font-medium">{keyPendingRevoke?.name}</span>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isPending || !keyPendingRevoke}
              onClick={(event) => {
                event.preventDefault();
                if (!keyPendingRevoke) {
                  return;
                }
                revokeKey(keyPendingRevoke.id);
              }}
            >
              Revoke
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
