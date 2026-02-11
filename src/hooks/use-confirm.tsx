import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const useConfirm = (
  title: string,
  message: string
): [() => JSX.Element, () => Promise<boolean>] => {
  const [promiseInfo, setPromiseInfo] = useState<{
    resolve: (value: boolean) => void;
    reject: (reason?: any) => void;
  } | null>(null);

  const confirm = () =>
    new Promise<boolean>((resolve, reject) => {
      setPromiseInfo({ resolve, reject });
    });

  const handleClose = () => {
    setPromiseInfo(null);
  };

  const handleConfirm = () => {
    promiseInfo?.resolve(true);
    handleClose();
  };

  const handleCancel = () => {
    promiseInfo?.resolve(false); // Most UIs treat "Cancel" as false
    handleClose();
  };

  // Optional: Allow rejecting on Escape or backdrop click
  const handleOpenChange = (open: boolean) => {
    if (!open) {
      promiseInfo?.resolve(false); // or reject() if you prefer
      handleClose();
    }
  };

  const ConfirmationDialog = () => (
    <Dialog open={promiseInfo !== null} onOpenChange={handleOpenChange}>
      <DialogContent>

        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{message}</DialogDescription>
        </DialogHeader>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={handleCancel}>
            Cancel
          </Button>
          <Button variant="default" onClick={handleConfirm} autoFocus>
            Confirm
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );

  // Return the component and the confirm function
  return [ConfirmationDialog, confirm];
};