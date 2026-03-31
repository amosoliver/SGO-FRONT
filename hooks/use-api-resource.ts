"use client"

import { useEffect, useState } from "react"

import { ApiRecord, fetchCollection, getErrorPresentation } from "@/lib/api"

interface UseApiResourceOptions<T> {
  endpoints: string[]
  mapItem: (item: ApiRecord, index: number) => T | null
}

interface UseApiResourceState<T> {
  data: T[]
  isLoading: boolean
  error: string | null
  reload: () => Promise<void>
}

export function useApiResource<T>({
  endpoints,
  mapItem,
}: UseApiResourceOptions<T>): UseApiResourceState<T> {
  const [data, setData] = useState<T[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true

    async function load() {
      if (endpoints.length === 0) {
        if (isMounted) {
          setData([])
          setError(null)
          setIsLoading(false)
        }
        return
      }

      try {
        setIsLoading(true)
        setError(null)

        const nextData = await fetchCollection(endpoints, mapItem)

        if (isMounted) {
          setData(nextData)
        }
      } catch (err) {
        if (isMounted) {
          const presentation = getErrorPresentation(err)
          setError(
            presentation.details.length > 0
              ? `${presentation.title}: ${presentation.message}\n${presentation.details.join("\n")}`
              : `${presentation.title}: ${presentation.message}`
          )
          setData([])
        }
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    load()

    return () => {
      isMounted = false
    }
  }, [endpoints, mapItem])

  async function reload() {
    if (endpoints.length === 0) {
      setData([])
      setError(null)
      setIsLoading(false)
      return
    }

    try {
      setIsLoading(true)
      setError(null)

      const nextData = await fetchCollection(endpoints, mapItem)
      setData(nextData)
    } catch (err) {
      const presentation = getErrorPresentation(err)
      setError(
        presentation.details.length > 0
          ? `${presentation.title}: ${presentation.message}\n${presentation.details.join("\n")}`
          : `${presentation.title}: ${presentation.message}`
      )
      setData([])
    } finally {
      setIsLoading(false)
    }
  }

  return { data, isLoading, error, reload }
}
