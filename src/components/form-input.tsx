import {useRef, useState} from "react";
import {motion} from "framer-motion";
import { toastComp } from "./toast/toast-comp.js";
import {Eye, EyeOff, FileText, Upload} from "lucide-react";

export default function FormInput({
                                      name,
                                      label,
                                      type = "text",
                                      placeholder = "",
                                      value,
                                      max_size = 0,
                                      onChange,
                                  }) {
    const [showPassword, setShowPassword] = useState(false);
    const isPassword = type === "password";
    const isFile = type === "file";

    // File Upload States
    const [fileData, setFileData] = useState(null);
    const [dragActive, setDragActive] = useState(false);
    const inputRef = useRef(null);

    const handleFileSelect = (file) => {
        if (!file) return;

        if (max_size > 0) {
            if (file.size > (max_size * 1024 * 1024)) {
                toastComp.error("حجم فایل نباید بیشتر از 5 مگابایت باشد!");
                return;
            }
        }

        setFileData({
            name: file.name,
            size: (file.size / 1024).toFixed(1) + " KB",
        });

        onChange && onChange(file);
    };

    const handleDrag = (e) => {
        e.preventDefault();
        e.stopPropagation();

        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);

        const file = e.dataTransfer.files[0];
        handleFileSelect(file);
    };

    const handleInputClick = () => inputRef.current?.click();

    // =================== FILE MODE ===================
    if (isFile) {
        return (
            <motion.div
                initial={{opacity: 0, y: 10}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.35, ease: "easeOut"}}
                className="w-full flex flex-col gap-1 items-start"
            >
                <label className="font-medium">{label}</label>

                <motion.div
                    className={`
                        relative w-full p-6 rounded-xl border-2 border-dashed cursor-pointer
                        transition duration-300
                        ${dragActive ? "border-primary bg-primary/10" : "border-gray-400"}
                    `}
                    onDragEnter={handleDrag}
                    onDragLeave={handleDrag}
                    onDragOver={handleDrag}
                    onDrop={handleDrop}
                    onClick={handleInputClick}
                    whileHover={{scale: 1.02}}
                >
                    <input
                        ref={inputRef}
                        type="file"
                        className="hidden"
                        onChange={(e) => handleFileSelect(e.target.files[0])}
                    />

                    {!fileData ? (
                        <div className="flex flex-col items-center text-gray-600">
                            <Upload size={40} className="text-primary mb-2"/>
                            <p className="text-sm">فایل را اینجا رها کنید یا کلیک کنید</p>
                        </div>
                    ) : (
                        <motion.div
                            initial={{opacity: 0, y: 10}}
                            animate={{opacity: 1, y: 0}}
                            className="flex items-center gap-3"
                        >
                            <FileText size={34} className="text-primary"/>
                            <div>
                                <p className="font-semibold">{fileData.name}</p>
                                <p className="text-xs text-gray-500">{fileData.size}</p>
                            </div>
                        </motion.div>
                    )}
                </motion.div>
            </motion.div>
        );
    }


    return (
        <motion.div
            initial={{opacity: 0, y: 10}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.35, ease: "easeOut"}}
            className="w-full flex flex-col gap-1 justify-start items-start"
        >
            <label htmlFor={name} className="font-medium">
                {label}
            </label>

            <div className="relative w-full">
                <input
                    dir="auto"
                    id={name}
                    name={name}
                    type={isPassword && showPassword ? "text" : type}
                    placeholder={placeholder}
                    value={value}
                    onChange={onChange}
                    className={`
                        w-full px-4 py-2.5
                        rounded
                        bg-transparent
                        text-black
                        border-2
                        border-primary
                        outline-none
                        transition duration-300
                        ${isPassword ? "pl-12" : ""}
                    `}
                />

                {isPassword && (
                    <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="
                            absolute top-1/2 -translate-y-1/2 left-2
                            bg-white text-primary
                            rounded-md p-1.5
                            flex items-center justify-center
                            transition hover:scale-105
                        "
                    >
                        {showPassword ? (
                            <Eye size={18} className="text-primary"/>
                        ) : (
                            <EyeOff size={18} className="text-primary"/>
                        )}
                    </button>
                )}
            </div>
        </motion.div>
    );
}
