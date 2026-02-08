import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function EmergencyModal({ open, onClose }: Props) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>🚨 Emergency Assistance</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <Button className="w-full" asChild>
            <a href="tel:+911234567890">📞 Call Doctor</a>
          </Button>

          <Button className="w-full" asChild>
            <a href="tel:108">🚑 Call Ambulance</a>
          </Button>

          <Button className="w-full" asChild>
            <a href="tel:+919876543210">❤️ Call Husband</a>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
