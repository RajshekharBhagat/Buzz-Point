'use client';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

interface QueryProviderType {
    children: React.ReactNode;
}

const QueryProvider = ({children}:QueryProviderType) => {

    // kept for the whole visit: a new one would throw away every loaded post
    const [queryClient] = useState(() => new QueryClient());

    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}

export default QueryProvider;