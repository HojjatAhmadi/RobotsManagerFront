import { AnimatePresence, motion } from "framer-motion";
import { createPortal } from "react-dom";
import type { ReactNode } from 'react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  header: string;
  content: ReactNode;
}

export default function Modal({ isOpen, onClose, header, content }: ModalProps) {
    if (typeof document === "undefined") return null;

    return createPortal(
        <AnimatePresence>
            {isOpen && (
                <motion.div
                    className="fixed inset-0 flex items-center justify-center z-50 bg-black/50 backdrop-blur-sm"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                >
                    {/* Modal Box */}
                    <motion.div
                        className="bg-white w-[400px] rounded-2xl shadow-xl relative overflow-hidden"
                        initial={{ y: -80, opacity: 0, scale: 0.9 }}
                        animate={{ y: 0, opacity: 1, scale: 1 }}
                        exit={{ y: -80, opacity: 0, scale: 0.9 }}
                        transition={{
                            type: "spring",
                            stiffness: 170,
                            damping: 20,
                        }}
                    >
                        {/* Close Button */}
                        <button
                            className="absolute left-3 top-3 p-1 rounded hover:bg-gray-200 transition"
                            onClick={onClose}
                        >
                            <svg width="22" height="22" viewBox="0 0 24 24">
                                <path stroke="black" strokeWidth="2" strokeLinecap="round" d="M6 6l12 12M18 6l-12 12" />
                            </svg>
                        </button>

                        {/* Header */}
                        <div className="text-xl font-semibold text-center mt-10 mb-4">
                            {header}
                        </div>

                        <hr />
                        <br />

                        {/* Content */}
                        <div className="px-5 pb-6">
                            {content}
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>,
        document.body
    );
}
