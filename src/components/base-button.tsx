import type { ComponentPropsWithoutRef, ReactNode } from 'react';

interface BaseButtonProps {
  isLoading?: boolean;
  children: ReactNode;
}

export default function BaseButton({ isLoading = false, children, ...props }: BaseButtonProps & Omit<ComponentPropsWithoutRef<'button'>, 'children'>) {
    console.log(isLoading)
    return (
        <button
            {...props}
            className="button bg-primary relative px-4 py-2 text-white rounded-md flex items-center justify-center disabled:opacity-60"
            // disabled={isLoading[0] || props.disabled}

        >
            {!isLoading && (
                <span>
                    {children}
                </span>
            )}

            {isLoading && (
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 100 100"
                    preserveAspectRatio="xMidYMid"
                    width="200"
                    height="40"
                    style={{
                        shapeRendering: "auto",
                        display: "block",
                        background: "rgb(255,255,255,0)",
                    }}
                >
                    <g>
                        <path
                            transform="scale(0.8)"
                            style={{ transformOrigin: '50px 50px' }}
                            strokeLinecap="round"
                            d="M24.3 30C11.4 30 5 43.3 5 50s6.4 20 19.3 20c19.3 0 32.1-40 51.4-40 C88.6 30 95 43.3 95 50s-6.4 20-19.3 20C56.4 70 43.6 30 24.3 30z"
                            strokeDasharray="42.76482137044271 42.76482137044271"
                            strokeWidth="8"
                            stroke="white"
                            fill="none"
                        >
                            <animate
                                values="0;256.58892822265625"
                                keyTimes="0;1"
                                dur="1s"
                                repeatCount="indefinite"
                                attributeName="stroke-dashoffset"
                            />
                        </path>
                    </g>
                </svg>
            )}
        </button>
    );
}
