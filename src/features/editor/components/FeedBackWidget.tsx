import { useCallback, useState } from "react";
import { X, Send, Star, Bug, Lightbulb, HelpCircle, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { type RequestPayload, useSendFeedback } from "@/features/projects/api/use-send-feedback";

interface FeedbackPanelProps {
    isOpen: boolean;
    onClose: () => void;
}

export const FeedBackWidget = ({ isOpen, onClose }: FeedbackPanelProps) => {
    const [rating, setRating] = useState(0);
    const [hoveredRating, setHoveredRating] = useState(0);
    const [comment, setComment] = useState("");
    const [email, setEmail] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);

    const mutation = useSendFeedback();

    const resetForm = () => {
        setRating(0);
        setComment("");
        setEmail("");
        setIsSubmitted(false);
    };

    const handleSubmit = useCallback(async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        const payload: RequestPayload = { comment, rating, email };

        try {
            await mutation.mutateAsync(payload);

            setIsSubmitting(false);
            setIsSubmitted(true);

            resetForm();
            onClose();
        } catch (error) {
            // Error handling is managed in the mutation's onError
            setIsSubmitting(false);
        }
    }, [comment, email, mutation, onClose, rating]);

    return (
        <>
            <div
                className={cn(
                    "fixed inset-0 z-[90] bg-black/20 backdrop-blur-sm transition-opacity duration-300",
                    isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
                )}
                onClick={onClose}
            />

            <div
                className={cn(
                    "fixed bottom-6 right-6 z-[100] w-[380px] max-h-[calc(100vh-48px)]",
                    "bg-card border border-border rounded-2xl shadow-feedback-panel",
                    "overflow-hidden origin-bottom-right",
                    isOpen ? "scale-100 opacity-100" : "scale-95 opacity-0 pointer-events-none"
                )}
            >
                <div className="flex items-center justify-between p-4 border-b border-border bg-muted/30">
                    <div>
                        <h3 className="font-semibold text-foreground">Send Feedback</h3>
                        <p className="text-xs text-muted-foreground mt-0.5">We&apos;d love to hear from you</p>
                    </div>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                            resetForm();
                            onClose();
                        }}
                        className="h-8 w-8 rounded-full hover:bg-muted"
                    >
                        <X className="h-4 w-4" />
                    </Button>
                </div>

                <div className="p-4 overflow-y-auto max-h-[calc(100vh-200px)]">
                    {isSubmitted ? (
                        <div className="flex flex-col items-center justify-center py-8 animate-fade-in">
                            <div className="h-16 w-16 rounded-full bg-success/10 flex items-center justify-center mb-4">
                                <ThumbsUp className="h-8 w-8 text-success" />
                            </div>
                            <h4 className="font-semibold text-foreground mb-1">Thank you!</h4>
                            <p className="text-sm text-muted-foreground text-center">
                                Your feedback has been submitted successfully.
                            </p>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-5">

                            <div className="space-y-2">
                                <Label className="text-sm font-medium">How would you rate your experience?</Label>
                                <div className="flex gap-1">
                                    {[1, 2, 3, 4, 5].map((star) => {
                                        const isActive = star <= (hoveredRating || rating);
                                        return (
                                            <button
                                                key={star}
                                                type="button"
                                                onClick={() => setRating(star)}
                                                onMouseEnter={() => setHoveredRating(star)}
                                                onMouseLeave={() => setHoveredRating(0)}
                                                className={cn(
                                                    "p-1 transition-transform hover:scale-110",
                                                    isActive ? "text-amber-400" : "text-muted-foreground/30",
                                                    "transition-colors duration-150"
                                                )}
                                                aria-label={`${star} star${star > 1 ? "s" : ""}`}
                                            >
                                                <Star
                                                    fill={isActive ? "currentColor" : "none"}
                                                    className="h-7 w-7"
                                                />
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="message" className="text-sm font-medium">
                                    Your feedback
                                </Label>
                                <Textarea
                                    id="message"
                                    placeholder="Tell us what's on your mind..."
                                    value={comment}
                                    onChange={(e) => setComment(e.target.value)}
                                    className="min-h-[100px] resize-none rounded-xl border-border focus:border-primary"
                                    required
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="email" className="text-sm font-medium">
                                    Email <span className="text-muted-foreground font-normal">(optional)</span>
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    placeholder="your@email.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="rounded-xl border-border focus:border-primary"
                                />
                                <p className="text-xs text-muted-foreground">
                                    We&apos;ll only use this to follow up on your feedback
                                </p>
                            </div>

                            <Button
                                type="submit"
                                disabled={!comment.trim() || isSubmitting}
                                className="w-full rounded-xl h-11 font-medium shadow-sm"
                            >
                                {isSubmitting ? (
                                    <span className="flex items-center gap-2">
                                        <span className="h-4 w-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                                        Sending...
                                    </span>
                                ) : (
                                    <span className="flex items-center gap-2">
                                        <Send className="h-4 w-4" />
                                        Submit Feedback
                                    </span>
                                )}
                            </Button>
                        </form>
                    )}
                </div>
            </div>
        </>
    );
};