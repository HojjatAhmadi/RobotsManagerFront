export const toastComp: {
  success: (msg: string) => void;
  error: (msg: string) => void;
  info: (msg: string) => void;
  warning: (msg: string) => void;
};

export const registerToast: (fn: (msg: string, type: string) => void) => void;
