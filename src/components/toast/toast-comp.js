let addToast;

export const toastComp = {
    success: (msg) => addToast(msg, "success"),
    error: (msg) => addToast(msg, "error"),
    info: (msg) => addToast(msg, "info"),
    warning: (msg) => addToast(msg, "warning"),
};

export const registerToast = (fn) => {
    addToast = fn;
};
