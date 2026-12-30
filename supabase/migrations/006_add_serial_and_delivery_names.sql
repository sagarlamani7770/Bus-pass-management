-- Add auto-incrementing serial number, received_by, and delivered_to columns to applications
ALTER TABLE public.applications
  ADD COLUMN IF NOT EXISTS serial_number SERIAL,
  ADD COLUMN IF NOT EXISTS received_by TEXT,
  ADD COLUMN IF NOT EXISTS delivered_to TEXT;

CREATE INDEX IF NOT EXISTS idx_applications_serial_number ON public.applications (serial_number DESC);
