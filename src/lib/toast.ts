import {
    toast as hotToast,
    ToastPosition,
} from 'react-hot-toast';

const defaultPosition: ToastPosition = 'top-right';

export const toast = {
    success: (msg: string): void => {
        hotToast.success(msg, { position: defaultPosition });
    },

    error: (msg: string): void => {
        hotToast.error(msg, { position: defaultPosition });
    },

    info: (msg: string): void => {
        hotToast(msg, { position: defaultPosition });
    },

    warning: (msg: string): void => {
        hotToast(msg, {
            position: defaultPosition,
            icon: '⚠️',
        });
    },

    loading: (msg: string): string => {
        return hotToast.loading(msg, { position: defaultPosition });
    },

    dismiss: (id: string): void => {
        hotToast.dismiss(id);
    },
};
