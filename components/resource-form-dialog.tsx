"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect, useMemo, useState } from "react"
import { useForm } from "react-hook-form"
import { z } from "zod"

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { fetchResourceCollection, getString } from "@/lib/api"
import { cn } from "@/lib/utils"

interface ResourceFormOption {
  label: string
  value: string | number
}

type ReferenceOptionLabelResolver = (record: Record<string, unknown>) => string

export interface ResourceFormField {
  name: string
  label: string
  type?: "text" | "email" | "tel" | "number" | "checkbox" | "datetime-local" | "time" | "textarea" | "select"
  placeholder?: string
  required?: boolean
  description?: string
  options?: ResourceFormOption[]
  referenceEndpoint?: string
  referenceLabelKeys?: string[]
  referenceOptionLabel?: ReferenceOptionLabelResolver
  referenceValueKey?: string
  valueType?: "string" | "number"
  cols?: 1 | 2
}

interface ResourceFormDialogProps {
  open: boolean
  title: string
  description: string
  fields: ResourceFormField[]
  initialValues?: Record<string, unknown>
  onOpenChange: (open: boolean) => void
  onSubmit: (values: Record<string, unknown>) => Promise<void>
  submitLabel?: string
  submittingLabel?: string
}

type FormValues = Record<string, string | boolean>
type ReferenceRecords = Record<string, Record<string, unknown>[]>

function buildSchema(fields: ResourceFormField[]) {
  const shape: Record<string, z.ZodTypeAny> = {}

  for (const field of fields) {
    if (field.type === "checkbox") {
      shape[field.name] = z.boolean().default(false)
      continue
    }

    if (field.required) {
      shape[field.name] = z.string().trim().min(1, `${field.label} é obrigatório`)
    } else {
      shape[field.name] = z.string().optional().transform((value) => value ?? "")
    }

    if (field.type === "email") {
      shape[field.name] = field.required
        ? z.string().trim().min(1, `${field.label} é obrigatório`).email("Informe um e-mail válido")
        : z.string().trim().email("Informe um e-mail válido").or(z.literal(""))
    }
  }

  return z.object(shape)
}

function toFormValues(fields: ResourceFormField[], initialValues?: Record<string, unknown>): FormValues {
  const values: FormValues = {}

  for (const field of fields) {
    const value = initialValues?.[field.name]

    if (field.type === "checkbox") {
      values[field.name] = Boolean(value)
      continue
    }

    values[field.name] = value == null ? "" : String(value)
  }

  return values
}

function toSubmitValues(fields: ResourceFormField[], values: FormValues) {
  const output: Record<string, unknown> = {}

  for (const field of fields) {
    const value = values[field.name]

    if (field.type === "checkbox") {
      output[field.name] = Boolean(value)
      continue
    }

    const stringValue = String(value ?? "").trim()

    if (!stringValue) {
      output[field.name] = field.type === "number" ? undefined : ""
      continue
    }

    if (field.type === "number" || field.valueType === "number") {
      output[field.name] = Number(stringValue)
      continue
    }

    output[field.name] = stringValue
  }

  return output
}

function resolveOptions(field: ResourceFormField, records: Record<string, Record<string, unknown>[]>) {
  if (field.options) {
    return field.options
  }

  if (!field.referenceEndpoint) {
    return []
  }

  return (records[field.referenceEndpoint] ?? []).map((record) => ({
    value: String(record[field.referenceValueKey ?? "id"] ?? ""),
    label: field.referenceOptionLabel
      ? field.referenceOptionLabel(record)
      : getString(
          record,
          field.referenceLabelKeys ?? ["descricao", "nome", "email", "sigla"],
          String(record[field.referenceValueKey ?? "id"] ?? "Sem descrição")
        ),
  }))
}

async function loadReferenceRecords(endpoints: string[]) {
  const results = await Promise.allSettled(
    endpoints.map(async (endpoint) => [endpoint, await fetchResourceCollection(endpoint)] as const)
  )

  const loadedEntries = results
    .filter((result): result is PromiseFulfilledResult<readonly [string, Record<string, unknown>[]]> => result.status === "fulfilled")
    .map((result) => result.value)

  return Object.fromEntries(loadedEntries) as ReferenceRecords
}

export function ResourceFormDialog({
  open,
  title,
  description,
  fields,
  initialValues,
  onOpenChange,
  onSubmit,
  submitLabel = "Salvar",
  submittingLabel = "Salvando...",
}: ResourceFormDialogProps) {
  const [referenceRecords, setReferenceRecords] = useState<ReferenceRecords>({})
  const schema = useMemo(() => buildSchema(fields), [fields])
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: toFormValues(fields, initialValues),
  })

  useEffect(() => {
    if (open) {
      form.reset(toFormValues(fields, initialValues))
    }
  }, [fields, form, initialValues, open])

  useEffect(() => {
    if (!open) {
      return
    }

    const endpoints = [...new Set(fields.map((field) => field.referenceEndpoint).filter(Boolean))] as string[]

    if (endpoints.length === 0) {
      return
    }

    let ignore = false

    async function loadReferences() {
      const nextRecords = await loadReferenceRecords(endpoints)

      if (!ignore) {
        setReferenceRecords(nextRecords)
      }
    }

    loadReferences().catch(() => {
      if (!ignore) {
        setReferenceRecords({})
      }
    })

    return () => {
      ignore = true
    }
  }, [fields, open])

  async function handleSubmit(values: FormValues) {
    await onSubmit(toSubmitValues(fields, values))
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle className="text-xl">{title}</SheetTitle>
          <SheetDescription>{description}</SheetDescription>
        </SheetHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(handleSubmit)}
            className="flex h-full flex-col"
          >
            <div className="flex-1 space-y-5 px-4 py-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {fields.map((field) => {
                  const options = resolveOptions(field, referenceRecords)
                  const colSpan = field.cols === 2 || field.type === "textarea" || field.type === "checkbox"
                    ? "md:col-span-2"
                    : ""

                  return (
                    <FormField
                      key={field.name}
                      control={form.control}
                      name={field.name}
                      render={({ field: formField }) => (
                        <FormItem className={cn(colSpan)}>
                          <FormLabel>{field.label}</FormLabel>
                          {field.type === "checkbox" ? (
                            <FormControl>
                              <label className="flex items-center gap-3 rounded-xl border border-border bg-secondary/40 px-4 py-3 text-sm">
                                <Checkbox
                                  checked={Boolean(formField.value)}
                                  onCheckedChange={(checked) => formField.onChange(Boolean(checked))}
                                />
                                <span>{field.description ?? "Ativar este registro"}</span>
                              </label>
                            </FormControl>
                          ) : field.type === "textarea" ? (
                            <FormControl>
                              <Textarea
                                value={String(formField.value ?? "")}
                                onChange={formField.onChange}
                                placeholder={field.placeholder}
                              />
                            </FormControl>
                          ) : field.type === "select" ? (
                            <FormControl>
                              <Select
                                value={String(formField.value ?? "")}
                                onValueChange={formField.onChange}
                              >
                                <SelectTrigger className="w-full">
                                  <SelectValue placeholder={field.placeholder ?? `Selecione ${field.label}`} />
                                </SelectTrigger>
                                <SelectContent>
                                  {options.map((option) => (
                                    <SelectItem key={`${field.name}-${option.value}`} value={String(option.value)}>
                                      {option.label}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </FormControl>
                          ) : (
                            <FormControl>
                              <Input
                                type={field.type ?? "text"}
                                value={String(formField.value ?? "")}
                                onChange={formField.onChange}
                                placeholder={field.placeholder}
                              />
                            </FormControl>
                          )}
                          {field.description && field.type !== "checkbox" ? (
                            <p className="text-xs text-muted-foreground">{field.description}</p>
                          ) : null}
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  )
                })}
              </div>
            </div>

            <SheetFooter className="border-t border-border bg-background/95">
              <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? submittingLabel : submitLabel}
                </Button>
              </div>
            </SheetFooter>
          </form>
        </Form>
      </SheetContent>
    </Sheet>
  )
}
