import PageSkeleton, { type PageSkeletonKind } from "@/features/loading/PageSkeleton";

type AssetLoaderProps = {
  kind?: PageSkeletonKind;
};

/** @deprecated Prefer PageSkeleton with an explicit kind. Kept for existing imports. */
export default function AssetLoader({ kind = "assets-token" }: AssetLoaderProps = {}) {
  return <PageSkeleton kind={kind} />;
}
