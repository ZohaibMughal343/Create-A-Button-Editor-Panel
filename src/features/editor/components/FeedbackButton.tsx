import { MessageSquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface FeedbackButtonProps {
    onClick: () => void;
    isOpen: boolean;
}

export const FeedbackButton = ({ onClick, isOpen }: FeedbackButtonProps) => {
    return (
        <Button
            onClick={onClick}
            className={cn(
                "fixed bottom-[4.5rem] right-[1rem] z-[100] h-14 w-14 rounded-full shadow-feedback",
                "bg-primary hover:bg-primary/90 text-primary-foreground",
                "transition-all duration-300 ease-out",
                "hover:scale-105 hover:shadow-feedback-hover",
                "group",
                isOpen && "scale-0 opacity-0"
            )}
            size="icon"
            aria-label="Open feedback form"
        >
            <MessageSquarePlus className="h-6 w-6 transition-transform group-hover:rotate-12" />
            {/* <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-accent animate-pulse-soft" /> */}
        </Button>
    );
};