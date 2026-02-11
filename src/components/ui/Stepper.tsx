import { Check, ShoppingBag, Truck, CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";

interface CheckoutStepperProps {
    currentStep: number;
    wrapperStyle?: React.CSSProperties;
}

export const CheckoutStepper = ({ currentStep, wrapperStyle }: CheckoutStepperProps) => {
    const stepperList = [
        { label: "Order", icon: ShoppingBag },
        { label: "Shipping", icon: Truck },
        { label: "Payment", icon: CreditCard },
        { label: "Completed", icon: Check },
    ];

    return (
        <nav aria-label="Progress" className="w-full py-6">
            <ol className="flex items-center justify-between px-4" style={wrapperStyle}>
                {stepperList.map((step, index) => {
                    const isCompleted = index < currentStep - 1;
                    const isActive = index === currentStep - 1;
                    const Icon = stepperList[index].icon;

                    return (
                        <li key={step.label} className="relative flex-1">
                            {index !== stepperList.length - 1 && (
                                <div
                                    aria-hidden="true"
                                    className="absolute top-5 left-[calc(50%+24px)] w-[calc(100%-48px)] h-0.5"
                                >
                                    <div
                                        className={cn(
                                            "h-full rounded-full transition-all duration-500",
                                            isCompleted ? "bg-primary" : "bg-border",
                                        )}
                                    />
                                </div>
                            )}

                            <div className="relative z-10 flex flex-col items-center gap-2">
                                <div
                                    className={cn(
                                        "flex items-center justify-center rounded-full size-12 transition-all duration-300",
                                        isCompleted &&
                                        "bg-primary text-primary-foreground shadow-md",
                                        isActive &&
                                        !isCompleted &&
                                        "bg-primary text-primary-foreground ring-4 ring-primary/20 shadow-lg",
                                        !isActive &&
                                        !isCompleted &&
                                        "bg-muted text-muted-foreground border-2 border-border",
                                    )}
                                >
                                    {isCompleted ? (
                                        <Check className="w-5 h-5 stroke-[3]" />
                                    ) : (
                                        <Icon className="w-5 h-5" />
                                    )}
                                </div>

                                <span
                                    className={cn(
                                        "text-sm font-medium transition-colors duration-300",
                                        isActive || isCompleted
                                            ? "text-foreground"
                                            : "text-muted-foreground",
                                    )}
                                >
                                    {step.label}
                                </span>
                            </div>
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
};
