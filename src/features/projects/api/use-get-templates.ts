"use client";

import React, { useEffect, useMemo, useCallback } from "react";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCanvasShape } from "@/context/CanvasShapeContext";

interface ITemplateItem {
  _id: string;
  userId: {
    _id: string;
    name: string;
    email: string;
  };
  templateCategoryId?: string;
  templateJsonUrl?: URL;
  templateThumbnail?: string;
  templateName?: string;
  templatePrice?: number;
  templateCategory?: string;
  selectedPlan: string;
  templateTags?: string[];
  public_id?: string;
  createdAt: string;
  updatedAt: string;
}

interface SingleTemplateResponse {
  success: boolean;
  data: ITemplateItem;
}

interface PaginatedResponse {
  success: boolean;
  data: ITemplateItem[];
  pagination: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    itemsPerPage: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

interface UseInfiniteTemplatesOptions {
  initial?: number;
  searchQuery?: string;
  currentLimit?: number;
  refetchOnWindowFocus?: boolean;
  templateId?: string;
}

interface ITemplatesHookResult {
  templates: ITemplateItem[];
  loading: boolean;
  error: Error | null;
  refetch: () => void;
  totalPageCount: number;
  currentPage: number;
  totalTemplateCount: number;
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
  hasPrevPage: boolean;
  goToNextPage: () => void;
  goToPrevPage: () => void;
  template?: ITemplateItem | null;
}

const DEFAULT_LIMIT = 20;
const INITIAL_PAGE = 1;

export const useInfiniteTemplates = ({
  initial = INITIAL_PAGE,
  searchQuery = "",
  currentLimit = DEFAULT_LIMIT,
  refetchOnWindowFocus = false,
  templateId,
}: UseInfiniteTemplatesOptions = {}): ITemplatesHookResult => {
  const { selectedShape } = useCanvasShape();
  const queryClient = useQueryClient();

  // === Query Keys ===
  const infiniteQueryKey = useMemo(() => ["infinite-templates", selectedShape, currentLimit, searchQuery.trim()], [currentLimit, searchQuery, selectedShape]);
  const singleQueryKey = useMemo(() => ["single-template", templateId], [templateId]);

  // === Single Template Mode ===
  const {
    data: singleQuery,
    isLoading: templateLoading,
    error: templateError,
  } = useQuery<SingleTemplateResponse, Error>({
    queryKey: singleQueryKey,
    queryFn: async () => {
      const apiResponse = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}api/v1/paid-templates/${templateId}`,
        {
          method: "GET",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
        }
      );

      if (!apiResponse.ok) {
        throw new Error(`Error ${apiResponse.status}: ${await apiResponse.text()}`);
      }
      const response: Promise<SingleTemplateResponse> = apiResponse.json();
      return response
    },
    enabled: !!templateId,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });

  const template = singleQuery?.data ?? null;

  // === Infinite List Mode ===
  const {
    data: infiniteQuery,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading: listLoading,
    isError: listError,
    error: listErrorObj,
    refetch: refetchList,
  } = useInfiniteQuery<PaginatedResponse, Error>({
    queryKey: infiniteQueryKey,
    queryFn: async ({ pageParam = initial }) => {
      const searchParam = searchQuery.trim();
      const url = new URL(
        `${process.env.NEXT_PUBLIC_API_URL}api/v1/paid-templates/`
      );
      if (searchParam) {
        url.searchParams.append("search", searchParam);
      } else {
        url.searchParams.append("page", String(pageParam));
        url.searchParams.append("limit", String(currentLimit));
        url.searchParams.append("templateType", selectedShape!);
      }

      const apiResponse = await fetch(url.toString(), {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
      });

      if (!apiResponse.ok) {
        throw new Error(`Error ${apiResponse.status}: ${await apiResponse.text()}`);
      }

      const response: Promise<PaginatedResponse> = apiResponse.json();
      return response
    },
    getNextPageParam: (lastPage) =>
      lastPage.pagination.hasNextPage
        ? lastPage.pagination.currentPage + 1
        : undefined,
    initialPageParam: initial,
    refetchOnWindowFocus: !templateId && refetchOnWindowFocus,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    enabled: !templateId, // Disable list when fetching single
  });

  // Flatten templates from all pages
  const templates = useMemo(() => {
    return infiniteQuery?.pages.flatMap((page) => page.data) ?? [];
  }, [infiniteQuery]);

  // Extract pagination info from the last page
  const lastPage = infiniteQuery?.pages[infiniteQuery.pages.length - 1];
  const pagination = lastPage?.pagination;

  const currentPage = pagination?.currentPage ?? INITIAL_PAGE;
  const totalPageCount = pagination?.totalPages ?? 1;
  const totalTemplateCount = pagination?.totalItems ?? 0;
  const hasPrevPage = currentPage > 1;

  // Invalidate list query when filters change (better than resetQueries which clears everything)
  useEffect(() => {
    if (!templateId) {
      queryClient.invalidateQueries({ queryKey: infiniteQueryKey });
    }
  }, [selectedShape, currentLimit, queryClient, templateId, infiniteQueryKey]);

  const goToNextPage = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const refetch = useCallback(() => {
    if (templateId) {
      queryClient.invalidateQueries({ queryKey: singleQueryKey });
    } else {
      queryClient.invalidateQueries({ queryKey: infiniteQueryKey });
      refetchList();
    }
  }, [templateId, queryClient, singleQueryKey, infiniteQueryKey, refetchList]);

  // Determine loading/error state based on mode
  const isLoading = templateId ? templateLoading : listLoading;
  const isError = templateId ? templateError : (listError ? listErrorObj : null);

  return {
    templates,
    loading: isLoading,
    error: isError,
    refetch,
    totalPageCount,
    currentPage,
    totalTemplateCount,
    isFetchingNextPage,
    hasNextPage: !!hasNextPage,
    hasPrevPage,
    goToNextPage,
    goToPrevPage: () => { },
    template: templateId ? template : null,
  };
};