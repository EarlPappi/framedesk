"use client";

import { useApolloClient, useMutation } from "@apollo/client/react";
import { useId, useState, type FormEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Select, Textarea } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import type { ContentDetailFragment, Visibility } from "@/graphql/__generated__/graphql";
import { ErrorCode } from "@/graphql/error-codes";
import {
  AMBIGUOUS_ERROR_KINDS,
  classifyError,
  describeError,
  getFieldErrors,
} from "@/lib/graphql/errors";
import {
  isDirty,
  matchesServer,
  METADATA_LIMITS,
  parseTags,
  toMetadataValues,
  validateMetadata,
  type MetadataErrors,
  type MetadataValues,
} from "../metadata-rules";
import {
  ContentDetailQuery,
  UpdateContentMetadataMutation,
  WorkspaceContentQuery,
} from "../operations";
import { VISIBILITY } from "../presentation";

type SaveState =
  | { status: "idle" }
  | { status: "saving" }
  | { status: "conflict"; latestVersion: number }
  | { status: "forbidden" }
  | { status: "error"; message: string };

interface MetadataFormProps {
  content: ContentDetailFragment;
  canEdit: boolean;
  onClose: () => void;
}

export function MetadataForm({ content, canEdit, onClose }: MetadataFormProps) {
  const id = useId();
  const client = useApolloClient();
  const toast = useToast();
  const [values, setValues] = useState<MetadataValues>(() => toMetadataValues(content));
  // The version this draft is based on. It deliberately does not follow the
  // cache: if the content changes underneath the draft, saving must conflict.
  const [baseVersion, setBaseVersion] = useState(content.version);
  const [errors, setErrors] = useState<MetadataErrors>({});
  const [saveState, setSaveState] = useState<SaveState>({ status: "idle" });
  const [updateMetadata] = useMutation(UpdateContentMetadataMutation);

  const saving = saveState.status === "saving";

  function update<K extends keyof MetadataValues>(key: K, value: MetadataValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
  }

  async function fetchLatest(): Promise<ContentDetailFragment | null> {
    try {
      const { data } = await client.query({
        query: ContentDetailQuery,
        variables: { workspaceId: content.workspaceId, id: content.id },
        fetchPolicy: "network-only",
      });
      return data?.content ?? null;
    } catch {
      return null;
    }
  }

  function succeed() {
    toast({ tone: "success", title: "Changes saved" });
    onClose();
  }

  async function save(expectedVersion: number) {
    const clientErrors = validateMetadata(values);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      document.getElementById(`${id}-${Object.keys(clientErrors)[0]}`)?.focus();
      return;
    }
    if (!isDirty(values, content) && expectedVersion === content.version) {
      onClose();
      return;
    }

    setSaveState({ status: "saving" });
    try {
      await updateMetadata({
        variables: {
          input: {
            workspaceId: content.workspaceId,
            id: content.id,
            expectedVersion,
            title: values.title.trim(),
            description: values.description.trim(),
            visibility: values.visibility,
            tags: parseTags(values.tags),
          },
        },
        refetchQueries: [WorkspaceContentQuery],
      });
      succeed();
    } catch (error) {
      const kind = classifyError(error);

      if (kind === ErrorCode.BadUserInput) {
        setErrors(getFieldErrors(error));
        setSaveState({ status: "idle" });
        return;
      }

      if (kind === ErrorCode.VersionConflict || (kind && AMBIGUOUS_ERROR_KINDS.has(kind))) {
        // The outcome is unknown or contested: read the server's copy before deciding.
        const latest = await fetchLatest();
        if (latest && matchesServer(values, latest)) {
          succeed();
        } else if (latest && latest.version !== expectedVersion) {
          setSaveState({ status: "conflict", latestVersion: latest.version });
        } else {
          setSaveState({
            status: "error",
            message: latest
              ? "Your changes weren't saved. It's safe to try again."
              : "We couldn't confirm whether your changes were saved. Check your connection and try again.",
          });
        }
        return;
      }

      setSaveState(
        kind === ErrorCode.Forbidden
          ? { status: "forbidden" }
          : { status: "error", message: describeError(error) },
      );
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void save(baseVersion);
  }

  const visibilityOptions = Object.entries(VISIBILITY) as [
    Visibility,
    (typeof VISIBILITY)[Visibility],
  ][];

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4" aria-label="Edit details">
      {saveState.status === "conflict" && (
        <Alert
          tone="warning"
          role="alert"
          title="Someone else changed this content"
          action={
            <>
              <Button size="sm" onClick={onClose}>
                Discard mine and view latest
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setBaseVersion(saveState.latestVersion);
                  void save(saveState.latestVersion);
                }}
              >
                Overwrite with my changes
              </Button>
            </>
          }
        >
          Their changes were saved while you were editing. Your draft is still here.
        </Alert>
      )}

      {saveState.status === "error" && (
        <Alert tone="danger" role="alert" title="Couldn't save changes">
          {saveState.message}
        </Alert>
      )}

      {(!canEdit || saveState.status === "forbidden") && (
        <Alert tone="warning" role="alert" title="You don't have permission to edit">
          Ask a workspace owner if you need access. Your changes are kept until you close the
          editor.
        </Alert>
      )}

      <Field
        id={`${id}-title`}
        label="Title"
        error={errors.title}
        hint={`${values.title.trim().length}/${METADATA_LIMITS.titleMaxLength}`}
      >
        {(props) => (
          <Input
            {...props}
            value={values.title}
            onChange={(event) => update("title", event.target.value)}
            disabled={saving}
            autoFocus
            required
          />
        )}
      </Field>

      <Field id={`${id}-description`} label="Description" error={errors.description}>
        {(props) => (
          <Textarea
            {...props}
            value={values.description}
            onChange={(event) => update("description", event.target.value)}
            disabled={saving}
            rows={4}
          />
        )}
      </Field>

      <Field
        id={`${id}-visibility`}
        label="Visibility"
        error={errors.visibility}
        hint={VISIBILITY[values.visibility].description}
      >
        {(props) => (
          <Select
            {...props}
            value={values.visibility}
            onChange={(event) => update("visibility", event.target.value as Visibility)}
            disabled={saving}
          >
            {visibilityOptions.map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <Field id={`${id}-tags`} label="Tags" error={errors.tags} hint="Separate tags with commas.">
        {(props) => (
          <Input
            {...props}
            value={values.tags}
            onChange={(event) => update("tags", event.target.value)}
            disabled={saving}
          />
        )}
      </Field>

      <div className="flex justify-end gap-2 pt-1">
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" loading={saving} disabled={!canEdit}>
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </div>
    </form>
  );
}
