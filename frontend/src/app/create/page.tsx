"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft01Icon, ShieldUserIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useAuth } from "@/lib/auth";
import { ApiError, createGathering } from "@/lib/api";
import { rememberHostedId } from "@/lib/hosted";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RequireAuth } from "@/components/require-auth";

const activityOptions = ["Food & drink", "Coffee", "Outdoors", "Arts & culture", "Games", "Learning", "Other"];

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-xs font-medium text-terracotta">
      {message}
    </p>
  );
}

function CreateGatheringForm() {
  const router = useRouter();
  const { validToken } = useAuth();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [activityType, setActivityType] = useState(activityOptions[0]);
  const [capacity, setCapacity] = useState("6");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [venueName, setVenueName] = useState("");
  const [venueAddress, setVenueAddress] = useState("");
  const [city, setCity] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});
    const errors: Record<string, string> = {};
    if (!title.trim()) errors.title = "Give your gathering a short title.";
    if (!description.trim()) errors.description = "Tell people what to expect.";
    if (!venueName.trim()) errors.venueName = "Choose a public venue name.";
    if (!venueAddress.trim()) errors.venueAddress = "Add the venue's street address.";
    if (!city.trim()) errors.city = "Add the city.";
    if (!date) errors.startTime = "Pick a date.";
    if (!time) errors.startTime = "Pick a start time.";
    const capacityNumber = Number(capacity);
    if (!Number.isInteger(capacityNumber) || capacityNumber < 1) {
      errors.capacity = "Capacity must be at least 1.";
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    const startTime = new Date(`${date}T${time}:00`);
    if (Number.isNaN(startTime.getTime()) || startTime <= new Date()) {
      setFieldErrors({ startTime: "Choose a date and time in the future." });
      return;
    }

    const token = await validToken();
    if (!token) {
      setFormError("Your session has expired. Please sign in again.");
      return;
    }
    setBusy(true);
    try {
      const result = await createGathering(token, {
        title: title.trim(),
        description: description.trim(),
        activityType,
        venueName: venueName.trim(),
        venueAddress: venueAddress.trim(),
        city: city.trim(),
        startTime: startTime.toISOString(),
        capacity: capacityNumber,
      });
      rememberHostedId(result.gathering.gatheringId);
      window.sessionStorage.setItem("hh.justCreated", "1");
      router.push("/hosting");
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
        if (err.details) {
          const mapped: Record<string, string> = {};
          for (const detail of err.details) mapped[detail.path] = detail.message;
          setFieldErrors(mapped);
        }
      } else {
        setFormError("Your gathering could not be published. Please try again.");
      }
    } finally {
      setBusy(false);
    }
  }

  const inputClass = "h-11 rounded-xl border-line bg-paper px-3.5 text-[15px]";

  return (
    <div className="bg-canvas">
      <div className="mx-auto w-full max-w-[1440px] px-5 pb-16 lg:px-28">
        <Link href="/hosting" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-forest">
          <HugeiconsIcon icon={ArrowLeft01Icon} size={16} />
          Back to hosting
        </Link>

        <p className="mt-6 text-xs font-bold tracking-[0.96px] text-terracotta uppercase">Host something simple</p>
        <h1 className="mt-2 font-display text-5xl leading-[56px] tracking-[-1px] text-ink lg:text-[64px] lg:leading-[68px]">
          Create a gathering
        </h1>
        <p className="mt-2 text-muted-text">Give a few people a reason to get together. A simple plan is more than enough.</p>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_360px]">
          <form onSubmit={onSubmit} className="rounded-[20px] border border-line bg-paper p-6 sm:p-8" noValidate>
            <h2 className="font-display text-[28px] leading-[34px] text-ink">Tell us about your plan</h2>
            <p className="mt-1 text-sm text-muted-text">All fields are required.</p>

            <div className="mt-6 flex flex-col gap-5">
              <div className="flex flex-col gap-2">
                <Label htmlFor="title">Gathering title</Label>
                <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Sketch & sip at the Barbican" className={inputClass} />
                <p className="text-xs text-muted-text">A short title helps people know what to expect.</p>
                <FieldError message={fieldErrors.title} />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Bring a sketchbook and spend a low-key afternoon drawing the plants at the Barbican. All levels welcome. We'll meet by the main entrance and grab a tea afterward if there's time."
                  className="min-h-[96px] rounded-xl border-line bg-paper px-3.5 py-3 text-[15px]"
                />
                <FieldError message={fieldErrors.description} />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="activityType">Activity type</Label>
                  <select
                    id="activityType"
                    value={activityType}
                    onChange={(e) => setActivityType(e.target.value)}
                    className="h-11 rounded-xl border border-line bg-paper px-3.5 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-forest/40"
                  >
                    {activityOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <FieldError message={fieldErrors.activityType} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="capacity">Maximum capacity</Label>
                  <Input id="capacity" type="number" min={1} max={1000} value={capacity} onChange={(e) => setCapacity(e.target.value)} className={inputClass} />
                  <FieldError message={fieldErrors.capacity} />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="date">Date</Label>
                  <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="time">Time</Label>
                  <Input id="time" type="time" value={time} onChange={(e) => setTime(e.target.value)} className={inputClass} />
                </div>
              </div>
              <FieldError message={fieldErrors.startTime} />
            </div>

            <h2 className="mt-10 font-display text-[28px] leading-[34px] text-ink">Choose a public meeting spot</h2>
            <div className="mt-5 flex flex-col gap-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="venueName">Public venue name</Label>
                  <Input id="venueName" value={venueName} onChange={(e) => setVenueName(e.target.value)} placeholder="Barbican Centre" className={inputClass} />
                  <FieldError message={fieldErrors.venueName} />
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="city">City</Label>
                  <Input id="city" value={city} onChange={(e) => setCity(e.target.value)} placeholder="London, UK" className={inputClass} />
                  <FieldError message={fieldErrors.city} />
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="venueAddress">Public venue address</Label>
                <Input id="venueAddress" value={venueAddress} onChange={(e) => setVenueAddress(e.target.value)} placeholder="Enter the venue's street address" className={inputClass} />
                <p className="text-xs text-muted-text">Use a public venue, never a residential address.</p>
                <FieldError message={fieldErrors.venueAddress} />
              </div>
            </div>

            {formError && (
              <p role="alert" className="mt-6 rounded-xl bg-blush px-4 py-3 text-sm font-medium text-terracotta">
                {formError}
              </p>
            )}

            <div className="mt-8 flex items-center justify-between">
              <Link href="/hosting" className="flex items-center gap-1.5 text-sm font-semibold text-forest">
                <HugeiconsIcon icon={ArrowLeft01Icon} size={16} />
                Cancel
              </Link>
              <Button type="submit" disabled={busy} className="h-11 rounded-full bg-forest px-6 text-sm font-semibold text-paper hover:bg-forest-hover">
                {busy ? "Publishing…" : "Publish gathering"}
              </Button>
            </div>
          </form>

          <aside className="rounded-[20px] bg-sage p-6">
            <h2 className="flex items-center gap-2 font-display text-[22px] leading-[28px] text-forest">
              <HugeiconsIcon icon={ShieldUserIcon} size={20} />
              Keep it welcoming
            </h2>
            <p className="mt-3 text-sm leading-6 text-ink/80">
              Choose somewhere public, such as a café, park, library, or community centre. Never use a home address.
            </p>
            <p className="mt-3 text-sm leading-6 text-ink/80">
              Let people know what to bring and where to meet. A group of six is a good place to start.
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}

export default function CreateGatheringPage() {
  return (
    <RequireAuth>
      <CreateGatheringForm />
    </RequireAuth>
  );
}
