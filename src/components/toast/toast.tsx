import { useEffect, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { AlertTriangle, CheckCircle, Info, X, XCircle } from 'lucide-react';
import { motion } from 'framer-motion';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastProps {
  id: number;
  message: string;
  type: ToastType;
  onClose: () => void;
}

export default function Toast({ message, type, onClose }: ToastProps) {
    const [progress, setProgress] = useState(100);
    const [paused, setPaused] = useState(false);

    const duration = 4000; // ms
    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const icons: Record<ToastType, ReactElement> = {
        success: <CheckCircle className="text-green-500" size={24} />,
        error: <XCircle className="text-red-500" size={24} />,
        info: <Info className="text-blue-500" size={24} />,
        warning: <AlertTriangle className="text-yellow-500" size={24} />,
    };

    const bg: Record<ToastType, string> = {
        success: 'bg-green-900',
        error: 'bg-red-900',
        info: 'bg-blue-900',
        warning: 'bg-yellow-900',
    };

    // progress timer
    useEffect(() => {
        intervalRef.current = setInterval(() => {
            if (!paused) {
                setProgress((p) => {
                    if (p <= 0) {
                        if (intervalRef.current !== null) {
                            clearInterval(intervalRef.current);
                        }
                        onClose();
                        return 0;
                    }
                    return p - 1;
                });
            }
        }, duration / 100);

        return () => {
            if (intervalRef.current !== null) {
                clearInterval(intervalRef.current);
            }
        };
    }, [paused, onClose]);

    return (
        <motion.div
            initial={{ x: 300, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 300, opacity: 0 }}
            transition={{ type: "spring", stiffness: 140, damping: 18 }}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className={`
                w-80 ${bg[type]} text-white p-4 rounded-xl shadow-xl
                flex items-start gap-3 relative overflow-hidden`}
        >
            {icons[type]}

            <div className="flex-1 flex flex-col gap-1">
                <p className="leading-tight">{message}</p>
            </div>

            <X
                size={18}
                className="cursor-pointer opacity-70 hover:opacity-100 transition"
                onClick={onClose}
            />

            {/* Progress Bar */}
            <div
                className="absolute bottom-0 left-0 h-1 bg-white/40"
                style={{ width: progress + "%" }}
            />
        </motion.div>
    );
}
