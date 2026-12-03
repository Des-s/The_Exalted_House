"use client";

import { FormEvent, ReactNode, useCallback, useEffect, useState } from "react";
import { Checkbox, ImageInput, Select, TextArea } from "@/components/Fields";
import TextField from "@/components/TextField";
import { Alert, btn, Empty, Loading, Pagination } from "@/components/ui";
import { api, ApiError, errorMessage } from "@/lib/api";
import type { Page } from "@/lib/types";

export type FormValues = Record<string, string | boolean>;

export type Field = {
  name: string;
  label: string;
  type: "text" | "textarea" | "date" | "datetime" | "number" | "checkbox" | "select" | "image" | "url";
  required?: boolean;
  options?: { value: string; label: string }[];
  hint?: string;
  full?: boolean;
  rows?: number;
  folder?: string;
  /** Hide the field unless this returns true for the current form values. */
  showIf?: (v: FormValues) => boolean;
};

type Item = { id: string };

type Props<T extends Item> = {
  noun: string;
  listPath: (page: number) => string;
  basePath: string;
  fields: Field[];
  empty: FormValues;
  toForm: (item: T) => FormValues;
  toBody: (v: FormValues) => unknown;
  row: (item: T) => ReactNode;
  rowActions?: (item: T) => ReactNode;
  preview?: (v: FormValues) => ReactNode;
  filters?: ReactNode;
  reloadKey?: unknown;
};

/** Lists records and edits them in a form: create, update, delete. Used by the staff dashboards. */
export default function CrudManager<T extends Item>(props: Props<T>) {
  const { noun, listPath, basePath, fields, empty, toForm, toBody, row, rowActions, preview, filters, reloadKey } = props;
  const [page, setPage] = useState(0);
  const [data, setData] = useState<Page<T> | null>(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<{ id: string | null; values: FormValues } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api<Page<T> | T[]>(listPath(page), { auth: true })
      .then((d) =>
        setData(Array.isArray(d) ? { items: d, page: 0, size: d.length, total: d.length, totalPages: 1 } : d)
      )
      .catch((e) => setError(errorMessage(e)));
  }, [listPath, page]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  function open(item: T | null) {
    setFieldErrors({});
    setFormError("");
    setEditing({ id: item?.id ?? null, values: item ? toForm(item) : { ...empty } });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const missing = fields.filter(
      (f) => f.required && (!f.showIf || f.showIf(editing.values)) && !String(editing.values[f.name] ?? "").trim()
    );
    if (missing.length) {
      setFieldErrors(Object.fromEntries(missing.map((f) => [f.name, "Required"])));
      return;
    }
    setBusy(true);
    setFieldErrors({});
    setFormError("");
    try {
      await api(editing.id ? `${basePath}/${editing.id}` : basePath, {
        method: editing.id ? "PUT" : "POST",
        auth: true,
        body: toBody(editing.values),
      });
      setEditing(null);
      load();
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors) setFieldErrors(err.fieldErrors);
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove(item: T) {
    if (!confirm(`Delete this ${noun}? This cannot be undone.`)) return;
    try {
      await api(`${basePath}/${item.id}`, { method: "DELETE", auth: true });
      load();
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  const set = (name: string, value: string | boolean) =>
    setEditing((ed) => (ed ? { ...ed, values: { ...ed.values, [name]: value } } : ed));

  function renderField(f: Field) {
    if (!editing) return null;
    if (f.showIf && !f.showIf(editing.values)) return null;
    const v = editing.values[f.name];
    const label = f.label + (f.required ? " *" : "");
    const err = fieldErrors[f.name];
    const wrap = (node: ReactNode) => (
      <div key={f.name} className={f.full || f.type === "textarea" ? "sm:col-span-2" : ""}>
        {node}
      </div>
    );
    switch (f.type) {
      case "textarea":
        return wrap(<TextArea label={label} name={f.name} rows={f.rows ?? 5} value={String(v ?? "")} onChange={(e) => set(f.name, e.target.value)} error={err} hint={f.hint} />);
      case "checkbox":
        return wrap(<Checkbox label={f.label} hint={f.hint} checked={!!v} onChange={(c) => set(f.name, c)} />);
      case "select":
        return wrap(
          <Select label={label} name={f.name} value={String(v ?? "")} onChange={(e) => set(f.name, e.target.value)} error={err} hint={f.hint}>
            {f.options?.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        );
      case "image":
        return wrap(<ImageInput label={f.label} value={String(v ?? "")} onChange={(url) => set(f.name, url)} folder={f.folder} />);
      default:
        return wrap(
          <TextField
            label={label}
            name={f.name}
            type={f.type === "datetime" ? "datetime-local" : f.type}
            value={String(v ?? "")}
            onChange={(e) => set(f.name, e.target.value)}
            error={err}
            placeholder={f.type === "url" ? "https://" : undefined}
          />
        );
    }
  }

  return (
    <div className="space-y-6">
      {editing ? (
        <form onSubmit={save} className="space-y-5 rounded-xl border border-gray-200 bg-white p-5 shadow-sm" noValidate>
          <h2 className="font-serif text-xl font-bold text-navy">{editing.id ? `Edit ${noun}` : `New ${noun}`}</h2>
          <div className="grid gap-4 sm:grid-cols-2">{fields.map(renderField)}</div>
          {preview && (
            <div>
              <p className="mb-2 text-sm font-semibold text-gray-500">Preview</p>
              {preview(editing.values)}
            </div>
          )}
          {formError && <Alert>{formError}</Alert>}
          <div className="flex gap-3">
            <button type="submit" className={btn.primary} disabled={busy}>
              {busy ? "Saving..." : "Save"}
            </button>
            <button type="button" className={btn.outline} onClick={() => setEditing(null)}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">{filters}</div>
          <button className={btn.primary} onClick={() => open(null)}>
            + New {noun}
          </button>
        </div>
      )}

      {error && <Alert>{error}</Alert>}
      {!data && !error && <Loading />}
      {data && data.items.length === 0 && <Empty>Nothing here yet.</Empty>}
      {data && data.items.length > 0 && (
        <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white">
          {data.items.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0 flex-1">{row(item)}</div>
              <div className="flex shrink-0 flex-wrap gap-1">
                {rowActions?.(item)}
                <button className={btn.ghost} onClick={() => open(item)}>
                  Edit
                </button>
                <button className={btn.danger} onClick={() => remove(item)}>
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />}
    </div>
  );
}
