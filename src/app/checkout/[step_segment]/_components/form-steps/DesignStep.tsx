"use client";

import { useOrder } from "@/context/OrderContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { ArrowLeft, ImageIcon, UploadCloud, X, CheckCircle2 } from "lucide-react";
import { useRef, useState, useEffect } from "react";
import { cn } from "@/lib/utils";

export interface DesignStepProps {
  onNext: () => void;
  onBack: () => void;
}

const DesignStep = ({ onNext, onBack }: DesignStepProps) => {
  const { order, updateOrder } = useOrder();
  const fileRef = useRef<HTMLInputElement>(null);

  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileSize, setFileSize] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // New: shape selection with tabs
  const [buttonAppearance, setButtonAppearance] = useState<"circle" | "square">(() => {
    return localStorage.getItem("buttonAppearance") as "circle" | "square" || "circle";
  });

  // Restore from localStorage + order context
  useEffect(() => {
    const storedImage = localStorage.getItem("designImage");
    if (storedImage) {
      setPreview(storedImage);
      updateOrder({ designImage: storedImage, designMethod: "upload" });
    }
    const name = localStorage.getItem("designImageName");
    if (name) setFileName(name);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const processFile = (file: File) => {
    setError(null);
    const maxSize = 10 * 1024 * 1024;
    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/svg+xml", "image/webp"];
    if (!allowed.includes(file.type)) {
      setError("Only PNG, JPG, SVG, WebP allowed.");
      return;
    }
    if (file.size > maxSize) {
      setError("File too large (max 10 MB).");
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      setPreview(result);
      setFileName(file.name);
      setFileSize(formatBytes(file.size));
      updateOrder({ designImage: result, designMethod: "upload" });
      localStorage.setItem("designImage", result);
      localStorage.setItem("designImageName", file.name);
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleRemove = () => {
    setPreview(null);
    setFileName(null);
    setFileSize(null);
    setError(null);
    updateOrder({ designImage: null, designMethod: undefined });
    localStorage.removeItem("designImage");
    localStorage.removeItem("designImageName");
    if (fileRef.current) fileRef.current.value = "";
  };

  const canProceed = !!preview && !!buttonAppearance;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border/60">
            <CardHeader className="pb-3 pt-5 px-5">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                  <UploadCloud className="w-4 h-4 text-primary" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Upload Your Design</h3>
                  <p className="text-xs text-muted-foreground">PNG, JPG, SVG, WebP · Max 10 MB</p>
                </div>
              </div>
            </CardHeader>

            <CardContent className="px-5 pb-5 space-y-5">

              <input
                type="file"
                ref={fileRef}
                accept="image/png,image/jpeg,image/jpg,image/svg+xml,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />

              {!preview ? (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={handleDrop}
                  disabled={!buttonAppearance}
                  className={cn(
                    "w-full h-56 border-2 border-dashed rounded-xl flex flex-col items-center justify-center gap-3 transition-all",
                    !buttonAppearance && "opacity-50 cursor-not-allowed",
                    dragOver
                      ? "border-primary bg-primary/5 scale-[1.01]"
                      : "border hover:border-primary/50 hover:bg-muted/30 bg-muted/10"
                  )}
                >
                  <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
                    <ImageIcon className="w-7 h-7 text-primary/70" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-semibold">
                      {dragOver ? "Drop here" : "Click or drag & drop"}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Best with transparent background
                    </p>
                  </div>
                  <div className="px-4 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-semibold">
                    Select File
                  </div>
                </button>
              ) : (
                <div className="space-y-4">
                  <div className="relative w-full h-56 rounded-xl overflow-hidden border border/60 bg-muted/20">
                    <img src={preview} alt="Design preview" className="w-full h-full object-contain p-3" />
                    <button
                      onClick={handleRemove}
                      className="absolute top-3 right-3 w-8 h-8 rounded-full bg-red-500/90 text-white flex items-center justify-center hover:bg-red-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {fileName && (
                    <div className="flex items-center justify-between rounded-lg bg-muted/40 px-4 py-2.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <CheckCircle2 className="w-5 h-5 text-green-500" />
                        <span className="text-sm font-medium truncate">{fileName}</span>
                      </div>
                      {fileSize && <span className="text-xs text-muted-foreground">{fileSize}</span>}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="w-full py-2.5 border border-dashed border rounded-lg text-sm text-muted-foreground hover:text-foreground hover:border-primary transition-colors"
                  >
                    Replace Design
                  </button>
                </div>
              )}

              {error && (
                <p className="text-sm text-red-600 flex items-center gap-2">
                  <span>⚠</span> {error}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Tips card remains the same */}
          <Card className="border/60 bg-muted/20">
            <CardContent className="p-5">
              <h4 className="text-sm font-semibold mb-3">Design Tips</h4>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li>• Use PNG with transparency for clean edges</li>
                <li>• Keep important content away from edges</li>
                <li>• 300 DPI or higher for sharp printing</li>
                <li>• Simple, bold designs work best on buttons</li>
              </ul>
            </CardContent>
          </Card>
        </div>

        {/* Right column - preview */}
        <div className="lg:col-span-1">
          <Card className="border/60 sticky top-4">
            <CardHeader className="pb-3 pt-5 px-5">
              <h3 className="font-semibold text-foreground">Preview</h3>
            </CardHeader>
            <CardContent className="px-5 pb-5 space-y-6">
              <div className="flex flex-col items-center gap-4">
                <div
                  className={cn(
                    "w-40 h-40 overflow-hidden border-8 border/70 bg-white shadow-inner flex items-center justify-center",
                    buttonAppearance === "circle" ? "rounded-full" : buttonAppearance === "square" ? "rounded-2xl" : "rounded-xl"
                  )}
                >
                  {preview && buttonAppearance ? (
                    <img src={preview} alt="Button preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-muted-foreground/60">
                      <ImageIcon className="w-12 h-12" />
                      <span className="text-sm">Preview here</span>
                    </div>
                  )}
                </div>

                <div className="text-center text-xs text-muted-foreground">
                  {buttonAppearance && preview
                    ? `Your ${buttonAppearance} button`
                    : "Select shape & upload design"}
                </div>
              </div>

              <div className="rounded-lg bg-muted/30 p-4 space-y-2 text-xs">
                {order.sizeName && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Size</span>
                    <span className="font-medium">{order.sizeName}</span>
                  </div>
                )}
                {order.backTypeName && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Back Type</span>
                    <span className="font-medium">{order.backTypeName}</span>
                  </div>
                )}
                {order.quantity && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Quantity</span>
                    <span className="font-medium">{order.quantity}</span>
                  </div>
                )}
                {buttonAppearance && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Shape</span>
                    <span className="font-medium capitalize">{buttonAppearance}</span>
                  </div>
                )}
              </div>
            </CardContent>

            <CardFooter className="px-5 pb-5 flex flex-col gap-3">
              <Button
                onClick={() => canProceed && onNext()}
                disabled={!canProceed}
                className="w-full h-11 font-semibold rounded-xl"
              >
                Continue to Shipping →
              </Button>
              <Button
                variant="ghost"
                onClick={onBack}
                className="w-full h-9 text-sm text-muted-foreground"
              >
                <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Product
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default DesignStep;