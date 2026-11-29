import { useCallback, useEffect, useState } from "react";
import { Download, HelpCircle, Play } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import GlassRobotButton from "../components/glass-robot.tsx";
import apiClient from "../api/client";
import '../css/robots.css'
import FormInput from "../components/form-input.tsx";
import Modal from '../components/modal.tsx'
import type { ReactNode } from 'react';
import { useAuth } from "../contexts/AuthContext";

interface Robot {
    id: number;
    name: string;
    icon: ReactNode;
    description: string;
    locked: boolean;
}

interface RobotApiItem {
    rid: number;
    name: string;
    description: string;
    can_use: 0 | 1;
}

function isRobotApiItem(value: unknown): value is RobotApiItem {
    return typeof value === 'object'
        && value !== null
        && 'rid' in value
        && typeof value.rid === 'number'
        && 'name' in value
        && typeof value.name === 'string'
        && 'description' in value
        && typeof value.description === 'string'
        && 'can_use' in value
        && (value.can_use === 0 || value.can_use === 1);
}

function mapRobots(data: unknown): Robot[] {
    if (!Array.isArray(data) || !data.every(isRobotApiItem)) {
        throw new Error('Invalid robots response');
    }

    return data.map((robot) => ({
        id: robot.rid,
        name: robot.name,
        icon: <Download size={34} />,
        description: robot.description,
        locked: robot.can_use !== 1,
    }));
}

export default function Robots() {
    const { logout } = useAuth();
    const navigate = useNavigate();
    const [activeRobot, setActiveRobot] = useState<number | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [robotStartM, setrobotStartM] = useState(false);
    const [robotContext, setRobotContext] = useState<ReactNode | null>(null);
    const [robots, setRobots] = useState<Robot[]>([]);
    const [error, setError] = useState<string | null>(null);

    const fetchRobots = useCallback(async () => {
        try {
            setIsLoading(true);
            setError(null);
            const data = await apiClient.getRobots();
            setRobots(mapRobots(data));
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to fetch robots');
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        void fetchRobots();
    }, [fetchRobots]);

    const handleLogout = useCallback(async () => {
        await logout();
        navigate('/', { replace: true });
    }, [logout, navigate]);

    const logoutButton = (
        <div className="w-full flex justify-end px-4" dir="rtl">
            <button
                type="button"
                onClick={() => void handleLogout()}
                className="p-2 bg-green-500/30 hover:bg-green-500/50 rounded-lg text-white transition"
            >
                خروج
            </button>
        </div>
    );

    const robotStart = (id: number) => {
        const current_row = robots.find((robot) => robot.id === id);
        const fiels_robots = [
            { name: "file_upload", label: "اکسل ورودی", type: 'file' },
            { name: "nimsal", label: "نیمسال ورودی", type: 'number' },
        ];

        setRobotContext(
            <div>
                <p>{current_row?.description}</p>

                {fiels_robots.map((row) => (
                    <FormInput
                        key={row.name}
                        name={row.name}
                        label={row.label}
                        value=""
                        max_size={row.type === 'file' ? 5 : 0}
                        type={row.type}
                    />
                ))}
            </div>
        );

        setrobotStartM(true);
    };

    if (error) {
        return (
            <div className="w-full min-h-screen flex flex-col items-center gap-10 py-10 relative bg-primary">
                {logoutButton}
                <div className="flex gap-6 robots-btn-list flex-wrap justify-center items-center">
                    <GlassRobotButton
                        robot={{ id: 0, name: "خطا", icon: <HelpCircle size={34} />, description: error, locked: false }}
                        active={false}
                        onClick={() => {}}
                        description={error}
                        locked={false}
                    />
                </div>
                <div className="text-center py-10">
                    <p className="text-xl text-red-500">{error}</p>
                    <button
                        onClick={() => void fetchRobots()}
                        className="mt-4 bg-green-500/30 hover:bg-green-500/50 rounded-lg px-4 py-2"
                    >
                        Retry
                    </button>
                </div>
            </div>
        );
    }

    if (isLoading) {
        return (
            <div className="w-full min-h-screen flex flex-col items-center gap-10 py-10 relative bg-primary">
                {logoutButton}
                <div className="flex gap-6 robots-btn-list flex-wrap justify-center items-center">
                    {robots.map((r) => (
                        <GlassRobotButton
                            key={r.id}
                            robot={r}
                            active={activeRobot === r.id}
                            onClick={() => {
                                setActiveRobot(r.id);
                                setIsLoading(true);
                                setTimeout(() => setIsLoading(false), 1500);
                            }}
                            description={r.description}
                            locked={r.locked}
                        />
                    ))}
                </div>
                <div className="w-full py-10 flex justify-center">
                    <div className="w-32 h-32 border-4 border-white/20 rounded-full border-t-8 border-green-500 animate-spin" />
                </div>
            </div>
        );
    }

    return (
        <div className="w-full min-h-screen flex flex-col items-center gap-10 py-10 relative bg-primary">
            {logoutButton}
            <div className="flex gap-6 robots-btn-list flex-wrap justify-center items-center">
                {robots.map((r) => (
                    <GlassRobotButton
                        key={r.id}
                        robot={r}
                        active={activeRobot === r.id}
                        onClick={() => {
                            setActiveRobot(r.id);
                            setIsLoading(true);
                            setTimeout(() => setIsLoading(false), 1500);
                        }}
                        description={r.description}
                        locked={r.locked}
                    />
                ))}
            </div>

            <AnimatePresence>
                {activeRobot && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 20 }}
                        transition={{ duration: 0.35 }}
                        className="table-center bg-white/10 backdrop-blur-xl p-6 rounded-xl border border-white/20 shadow-xl"
                    >
                        <h2 className="text-xl text-white mb-4 font-semibold">
                            ربات انتخاب‌شده: {robots.find(r => r.id === activeRobot)?.name}
                        </h2>

                        {/* 🔥 اگر لودینگ فعال باشد → Loader نمایش داده میشود */}
                        {isLoading ? (
                            <div className="w-full py-10 flex justify-center">
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"
                                     preserveAspectRatio="xMidYMid" width="150" height="150"
                                     style={{
                                     shapeRendering: "auto",
                                     display: "block",
                                     background: "rgba(210, 211, 212, 0)",
                                     }}
                                >
                                    <g>
                                        <circle stroke-dasharray="164.93361431346415 56.97787143782138" r="35"
                                            stroke-width="10" stroke="#ffffff" fill="none" cy="50" cx="50">
                                            <animateTransform keyTimes="0;1" values="0 50 50;360 50 50" dur="1s"
                                                                      repeatCount="indefinite" type="rotate"
                                                                      attributeName="transform"></animateTransform>
                                        </circle>
                                        <g></g>
                                    </g>
                                </svg>
                            </div>
                        ) : (
                            <table className="w-full text-white text-lg">
                                <thead>
                                <tr className="border-b border-white/30">
                                    <th className="py-2 text-center">شماره</th>
                                    <th className="text-center">نام</th>
                                    <th className="text-center">اجرا</th>
                                </tr>
                                </thead>
                                <tbody>
                                {robots.map((row) => (
                                    <motion.tr
                                        key={row.id}
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: row.id * 0.05 }}
                                        className="border-b border-white/10 hover:bg-white/5 transition"
                                    >
                                        <td className="py-2 text-center">{row.id}</td>
                                        <td className="text-center">{row.name}</td>
                                        <td className="text-center">
                                            <button
                                                onClick={() => {
                                                    robotStart(row.id)
                                                    setActiveRobot(row.id);
                                                }}
                                                className="p-2 bg-green-500/30 hover:bg-green-500/50 rounded-lg transition">
                                            <Play size={20} />
                                        </button>
                                        <Modal
                                            isOpen={robotStartM}
                                            onClose={() => setrobotStartM(false)}
                                            header={"اجرای ربات" + " " + row.name}
                                            content={robotContext}
                                        />
                                        </td>
                                    </motion.tr>
                                ))}
                                </tbody>
                            </table>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}