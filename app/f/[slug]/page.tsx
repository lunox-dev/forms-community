import { Suspense } from "react";
import FormRenderer from "@/components/f/index";
import { Skeleton } from "@/components/ui/skeleton";

interface FormPageProps {
  params: {
    slug: string;
  };
}

export default async function FormPage({ params }: FormPageProps) {
  // Await params to satisfy Next.js requirements
  const { slug } = await Promise.resolve(params);

  return (
    <main className="min-h-screen bg-background">
      <Suspense
        fallback={
          <div className="container max-w-3xl mx-auto py-8 px-4">
            <Skeleton className="h-12 w-3/4 mb-4" />
            <Skeleton className="h-6 w-full mb-8" />
            <Skeleton className="h-[400px] w-full rounded-lg" />
          </div>
        }
      >
        <FormRenderer slug={slug} />
      </Suspense>
    </main>
  );
}
