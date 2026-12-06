"use client";

import { BookingFlow } from "@/components/booking/BookingFlow";
import { useBooking } from "@/components/booking/BookingContext";
import { CloseButton, Modal } from "@/components/ui/Modal";

/** Desktop "Let's talk" dialog. Remounts the flow on every open so it starts fresh. */
export function BookingModal() {
  const { isOpen, founder, close } = useBooking();
  return (
    <Modal open={isOpen} onClose={close} label="Book a call" className="max-w-[880px]">
      <CloseButton onClick={close} className="absolute top-5 right-5 z-10 sm:top-7 sm:right-7" />
      {isOpen && <BookingFlow key={founder ?? "any"} initialFounder={founder} onClose={close} />}
    </Modal>
  );
}
