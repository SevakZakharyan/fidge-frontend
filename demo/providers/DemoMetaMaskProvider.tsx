import type { ReactNode } from "react";

/** Demo replacement for `MetaMaskContext`, which would otherwise start the MetaMask SDK. */
export const MetaMaskProvider = ({ children }: { children: ReactNode }) => <>{children}</>;
