import { Skeleton } from "@mui/material";

const SKELETON_ROWS = 5;
const SKELETON_COLOR = { bgcolor: "rgba(156, 163, 175, 0.3)" };

const SkeletonLine = ({ width }: { width: number }) => (
  <Skeleton variant="text" width={width} height={14} animation="wave" sx={SKELETON_COLOR} />
);

/** Placeholder rows for the asset and history lists. */
const WalletListSkeleton = () => (
  <ul>
    {Array.from({ length: SKELETON_ROWS }, (_, index) => (
      <li key={index} className="flex items-center justify-between gap-1.5 py-2">
        <div className="flex items-center gap-2">
          <Skeleton
            variant="circular"
            width={36}
            height={36}
            animation="wave"
            sx={SKELETON_COLOR}
          />
          <div className="flex flex-col gap-1">
            <SkeletonLine width={80} />
            <SkeletonLine width={120} />
          </div>
        </div>
        <SkeletonLine width={60} />
      </li>
    ))}
  </ul>
);

export default WalletListSkeleton;
