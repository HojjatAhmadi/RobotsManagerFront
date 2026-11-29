import { motion } from "framer-motion";
import { HelpCircle, Lock } from "lucide-react";
import { useState } from "react";
import Modal from "./modal.tsx";
import type { ReactNode } from 'react';

interface Robot {
  id: number;
  name: string;
  icon: ReactNode;
  description: string;
  locked: boolean;
}

interface GlassRobotButtonProps {
  robot: Robot;
  active: boolean;
  onClick: () => void;
  description: string;
  locked: boolean;
}

export default function GlassRobotButton({ robot, active, onClick, description, locked }: GlassRobotButtonProps) {
    const [openHelp, setOpenHelp] = useState(false);

    const helpContent = (
        <div className="w-full max-h-64 p-4 overflow-y-auto text-center leading-relaxed">
            <p>{description}</p>
        </div>
    );

    return (
        <motion.button
            onClick={() => {
                if (!locked) onClick();
            }}
            whileHover={!locked ? { scale: 1.08 } : {}}
            whileTap={!locked ? { scale: 0.95 } : {}}
            className={`
                relative w-40 h-40 rounded-2xl flex flex-col items-center justify-center gap-2
                transition cursor-pointer border backdrop-blur-xl shadow-xl
                ${locked 
                    ? "bg-white/5 border-white/10 opacity-60 cursor-not-allowed" 
                    : active 
                        ? "bg-white/30 border-white/50 shadow-[0_0_25px_rgba(255,255,255,0.5)]"
                        : "bg-white/10 border-white/20 hover:bg-white/20"}
            `}
        >
            {/* Icon */}
            <div className="text-white">{robot.icon}</div>

            {/* Name */}
            <p className="text-white font-semibold">{robot.name}</p>

            {/* Help Button */}
            {!locked && (
                <HelpCircle
                    onClick={(e) => {
                        e.stopPropagation();
                        setOpenHelp(true);
                    }}
                    className="absolute top-2 right-2 text-white opacity-70 hover:opacity-100 transition"
                    size={20}
                />
            )}

            {/* Lock Layer + Animation */}
            {locked && (
                <motion.div
                    initial={{ opacity: 0, scale: 0.5, rotate: -20 }}
                    animate={{ opacity: 1, scale: 1, rotate: 0 }}
                    transition={{ duration: 0.5, ease: "backOut" }}
                    className="absolute inset-0 bg-black/30 backdrop-blur-[4px] rounded-2xl flex items-center justify-center"
                >
                    <motion.div
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.2, duration: 0.4, ease: "anticipate" }}
                    >
                        <Lock size={40} className="text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.8)]" />
                    </motion.div>
                </motion.div>
            )}

            {/* Modal */}
            <Modal
                isOpen={openHelp}
                onClose={() => setOpenHelp(false)}
                header={`راهنمای ربات ${robot.name}`}
                content={helpContent}
            />

            {/* Spotlight Effect (only active if not locked) */}
            {!locked && (
                <div className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition">
                    <motion.div
                        className="absolute w-28 h-28 bg-white/20 rounded-full blur-2xl"
                        animate={{
                            x: ["-20%", "120%"],
                            y: ["-20%", "120%"],
                        }}
                        transition={{
                            repeat: Infinity,
                            duration: 6,
                            ease: "easeInOut",
                        }}
                    />
                </div>
            )}
        </motion.button>
    );
}
