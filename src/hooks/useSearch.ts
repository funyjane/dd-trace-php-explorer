import { useState, useMemo } from "react";
import Fuse, { type IFuseOptions } from "fuse.js";

interface UseSearchResult<T> {
  query: string;
  setQuery: (query: string) => void;
  results: T[];
}

function useSearch<T>(items: T[], keys: string[]): UseSearchResult<T> {
  const [query, setQuery] = useState("");

  const fuse = useMemo(() => {
    const options: IFuseOptions<T> = {
      keys,
      threshold: 0.4,
      includeScore: true,
    };
    return new Fuse(items, options);
  }, [items, keys]);

  const results = useMemo(() => {
    if (!query.trim()) {
      return items;
    }
    return fuse.search(query).map((result) => result.item);
  }, [query, items, fuse]);

  return { query, setQuery, results };
}

export default useSearch;
