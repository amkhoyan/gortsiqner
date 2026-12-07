import { lazy, Suspense, useEffect, useState, type ComponentType, type ReactNode } from "react";

type Loader<P> = () => Promise<ComponentType<P> | { default: ComponentType<P> }>;
interface Options {
  ssr?: boolean;
  loading?: (props: { isLoading?: boolean; error?: Error | null }) => ReactNode;
}

/** next/dynamic stand-in on React.lazy; `ssr: false` renders only after mount. */
export default function dynamic<P extends object>(loader: Loader<P>, opts: Options = {}) {
  const Lazy = lazy(async () => {
    const mod = await loader();
    return { default: (mod as { default?: ComponentType<P> }).default ?? (mod as ComponentType<P>) };
  });
  const fallback = opts.loading ? opts.loading({ isLoading: true, error: null }) : null;
  function Dynamic(props: P) {
    const [mounted, setMounted] = useState(opts.ssr !== false);
    useEffect(() => setMounted(true), []);
    if (!mounted) return <>{fallback}</>;
    return (
      <Suspense fallback={fallback}>
        <Lazy {...(props as P & JSX.IntrinsicAttributes)} />
      </Suspense>
    );
  }
  return Dynamic;
}
