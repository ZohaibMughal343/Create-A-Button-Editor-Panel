import { Minus, Plus } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface CurveTextInputProps {
  value: number;
  onChange: (value: number) => void;
}

export const CurveTextInput = ({ value, onChange }: CurveTextInputProps) => {
  const increment = () => {
    if (value < 360)
      onChange(value + 1);
  };
  const decrement = () => {
    if (value > -360)
      onChange(value - 1);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;
    if (!inputValue) return onChange(0);

    const parsed = parseInt(inputValue);
    if (isNaN(parsed)) return onChange(0);

    // Clamp between -360 and 360
    const clamped = Math.max(-360, Math.min(360, parsed));
    onChange(clamped);
  };

  return (
    <div className="flex items-center justify-center">
      <Button
        onClick={decrement}
        variant="outline"
        className="p-2 rounded-r-none border-r-0"
        size="icon"
      >
        <Minus className="size-4" />
      </Button>
      <Input
        onChange={handleChange}
        value={value}
        className="w-[150px] h-8 focus-visible:ring-offset-0 focus-visible:ring-0 rounded-none"
      />
      <Button
        onClick={increment}
        variant="outline"
        className="p-2 rounded-l-none border-l-0"
        size="icon"
      >
        <Plus className="size-4" />
      </Button>
    </div>
  );
};
