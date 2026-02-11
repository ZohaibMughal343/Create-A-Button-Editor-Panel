import { Loader2 } from "lucide-react";

const LoadingScreen = () => {
  return (
    <div className="w-full h-screen flex justify-center items-center bg-muted">
      <Loader2 className="text-primary w-16 h-16 animate-spin" />
    </div>
  );
};

export { LoadingScreen };
