import { toast, ToastContent, ToastOptions } from "react-toastify";

const TOAST_OPTIONS: ToastOptions = {
  hideProgressBar: false,
  closeOnClick: true,
  pauseOnHover: true,
};

export const toastError = (content: ToastContent): void => {
  toast.error(content, TOAST_OPTIONS);
};

export const toastSuccess = (content: ToastContent): void => {
  toast.success(content, TOAST_OPTIONS);
};

export const toastInfo = (content: ToastContent): void => {
  toast.info(content, { ...TOAST_OPTIONS, autoClose: 5000 });
};
