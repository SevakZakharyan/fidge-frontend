export type Side = "top" | "bottom" | "left" | "right";
type SwapSide = "swapFrom" | "swapTo";

interface TourStep {
  /** Key of the step's texts in the `swapGuide.steps` translations. */
  id: string;
  /** Value of the `data-tour` attribute of the highlighted element. */
  target: string;
  placement: Side;
  /** The user can use the highlighted element while the step is shown. */
  isInteractive?: boolean;
  /** The step is completed by picking the token of this side. */
  picksToken?: SwapSide;
}

/** The first step is a welcome message without a target. */
type WelcomeStep = Pick<TourStep, "id"> & { [Key in keyof Omit<TourStep, "id">]?: undefined };

export const TOUR_STEPS: (TourStep | WelcomeStep)[] = [
  { id: "welcome" },
  { id: "network", target: "swap-network", placement: "bottom" },
  { id: "tabs", target: "swap-tabs", placement: "bottom" },
  {
    id: "sellToken",
    target: "swap-from-token",
    placement: "bottom",
    isInteractive: true,
    picksToken: "swapFrom",
  },
  { id: "amount", target: "swap-from-amount", placement: "bottom", isInteractive: true },
  { id: "flip", target: "swap-reverse", placement: "right" },
  {
    id: "buyToken",
    target: "swap-to-token",
    placement: "bottom",
    isInteractive: true,
    picksToken: "swapTo",
  },
  { id: "settings", target: "swap-settings", placement: "bottom" },
  { id: "wallet", target: "swap-action", placement: "top" },
];
