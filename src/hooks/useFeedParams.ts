import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { SORTS, Sort } from "@/lib/hive/sorts";
import { SEARCH_MAX } from "@/lib/search";

const readSort = (value: string | null) => SORTS.find((sort) => sort === value) ?? "hot";

/** The order and search of a list. Kept in the address, so Back, reload and shared links show the same list. */
export function useFeedParams() {
  const pathname = usePathname();
  const params = useSearchParams();
  const listPath = useRef(pathname).current;
  const [sort, setSort] = useState<Sort>(() => readSort(params.get("sort")));
  const [q, setQ] = useState(() => (params.get("q") ?? "").trim().slice(0, SEARCH_MAX));

  useEffect(() => {
    if (pathname !== listPath) return; // a post is open beside the list and has its own address
    const next = new URLSearchParams(params);
    if (sort === "hot") next.delete("sort");
    else next.set("sort", sort);
    if (q) next.set("q", q);
    else next.delete("q");
    const query = next.toString();
    if (query !== params.toString()) window.history.replaceState(null, "", query ? `${listPath}?${query}` : listPath);
  }, [sort, q, params, pathname, listPath]);

  return { sort, setSort, q, setQ };
}
