interface TooltipContentPropsInterface {
  message?: string;
  status?: "success" | "warning" | "error" | null;
  statusExtraDetails?: string;
  extraLabel?: {
    key: string;
    value: string;
  };
}

export default TooltipContentPropsInterface;
