import { LibraryCategoryPage } from "@/components/library/category-page";

export default async function Page({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  return <LibraryCategoryPage section="software" categoryId={category} />;
}
