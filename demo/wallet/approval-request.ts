/** What the simulated wallet asks the visitor to approve. */
export type DemoApprovalRequest = {
  action: "approveToken" | "swap" | "send";
  values: Record<string, string>;
  network: string;
};

interface PendingApproval {
  request: DemoApprovalRequest;
  respond: (isApproved: boolean) => void;
}

let pendingApproval: PendingApproval | null = null;
const listeners = new Set<() => void>();

const setPendingApproval = (approval: PendingApproval | null): void => {
  pendingApproval = approval;
  listeners.forEach((listener) => listener());
};

/** Opens the demo wallet dialog and resolves with the visitor's choice. */
export const requestDemoApproval = (request: DemoApprovalRequest): Promise<boolean> => {
  pendingApproval?.respond(false);

  return new Promise((resolve) => {
    setPendingApproval({
      request,
      respond: (isApproved) => {
        setPendingApproval(null);
        resolve(isApproved);
      },
    });
  });
};

export const getPendingApproval = (): PendingApproval | null => pendingApproval;

export const subscribeToApprovals = (listener: () => void): (() => void) => {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
};
