import { Skeleton } from "@mui/material";

interface WalletBalanceProps {
  /** `null` while the balance is loading. */
  balance: string | null;
  skeletonHeight: number;
}

const WalletBalance = ({ balance, skeletonHeight }: WalletBalanceProps) =>
  balance === null ? (
    <Skeleton
      variant="text"
      width="100%"
      height={skeletonHeight}
      animation="wave"
      sx={{ bgcolor: "rgba(92, 47, 211, 0.1)" }}
    />
  ) : (
    <span>$ {balance}</span>
  );

export default WalletBalance;
