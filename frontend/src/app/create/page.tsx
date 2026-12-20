"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  BookOpen01Icon,
  Coffee01Icon,
  Gamepad01Icon,
  Leaf01Icon,
  MinusSignIcon,
  PlusSignIcon,
  Restaurant01Icon,
  ShieldUserIcon,
  SparklesIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useAuth } from "@/lib/auth";
import { ApiError, createGathering } from "@/lib/api";
import { rememberHostedId } from "@/lib/hosted";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RequireAuth } from "@/components/require-auth";
import { parseCoordinatePair } from "@/lib/coordinates";

const activityTiles = [
  { label: "Food & drink", icon: Restaurant01Icon },
  { label: "Coffee", icon: Coffee01Icon },
  { label: "Outdoors", icon: Leaf01Icon },
  { label: "Arts & culture", icon: SparklesIcon },
  { label: "Games", icon: Gamepad01Icon },
  { label: "Learning", icon: BookOpen01Icon },
];
const stepLabels = ["About", "Date & place", "Capacity & review"];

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
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [activityType, setActivityType] = useState(activityTiles[0].label);
  const [capacity, setCapacity] = useState("6");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [venueName, setVenueName] = useState("");
  const [venueAddress, setVenueAddress] = useState("");
  const [longitude, setLongitude] = useState("");
  const [latitude, setLatitude] = useState("");
  const [city, setCity] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function validateStep(current: number): boolean {
    const errors: Record<string, string> = {};
    if (current === 1) {
      if (!title.trim()) errors.title = "Give your gathering a short title.";
      if (!description.trim()) errors.description = "Tell people what to expect.";
    }
    if (current === 2) {
      if (!date) errors.startTime = "Pick a date.";
      if (!time) errors.startTime = "Pick a start time.";
      if (!venueName.trim()) errors.venueName = "Choose a public venue name.";
      if (!venueAddress.trim()) errors.venueAddress = "Add the venue's street address.";
      if (!city.trim()) errors.city = "Add the city.";
      const coords = parseCoordinatePair(longitude, latitude);
      if (coords && "error" in coords) errors.coordinates = coords.error;
    }
    if (current === 3) {
      const capacityNumber = Number(capacity);
      if (!Number.isInteger(capacityNumber) || capacityNumber < 1) {
        errors.capacity = "Capacity must be at least 1.";
      }
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function nextStep() {
    if (validateStep(step)) setStep((value) => Math.min(value + 1, 3));
  }

  async function onSubmit() {
    setFormError(null);
    if (!validateStep(3)) return;
    const startTime = new Date(`${date}T${time}:00`);
    if (Number.isNaN(startTime.getTime()) || startTime <= new Date()) {
      setFieldErrors({ startTime: "Choose a date and time in the future." });
      setStep(2);
      return;
    }

    const token = await validToken();
    if (!token) {
      setFormError("Your session has expired. Please sign in again.");
      return;
    }
    const coords = parseCoordinatePair(longitude, latitude);
    if (coords && "error" in coords) {
      setFieldErrors({ coordinates: coords.error });
      setStep(2);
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
        ...(coords ? { longitude: coords.longitude, latitude: coords.latitude } : {}),
        startTime: startTime.toISOString(),
        capacity: Number(capacity),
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

  const inputClass = "h-11 rounded-lg border-line bg-white px-3.5 text-[15px] focus-visible:border-terracotta focus-visible:ring-terracotta/30";
  const summaryDate = date && time ? new Date(`${date}T${time}:00`) : null;

  return (
    <div className="bg-canvas">
      <div className="mx-auto w-full max-w-[1280px] px-5 pb-16 lg:px-10">
        <Link href="/hosting" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-terracotta">
          <HugeiconsIcon icon={ArrowLeft01Icon} size={16} />
          Back to hosting
        </Link>

        <p className="mt-6 text-xs font-bold tracking-[0.14em] text-terracotta uppercase">Host something simple</p>
        <h1 className="mt-2 font-display text-5xl font-bold tracking-tight text-ink lg:text-6xl">
          Create a gathering
        </h1>
        <p className="mt-2 text-muted-text">Give a few people a reason to get together. A simple plan is more than enough.</p>

        <ol className="mt-8 flex max-w-[640px] items-center gap-2" aria-label="Create gathering progress">
          {stepLabels.map((label, index) => {
            const stepNumber = index + 1;
            const state = stepNumber < step ? "done" : stepNumber === step ? "active" : "todo";
            return (
              <li key={label} className="flex flex-1 flex-col gap-1.5">
                <span className={cn("h-1.5 rounded-full", state === "todo" ? "bg-mist" : "bg-terracotta")} aria-hidden="true" />
                <span className={cn("text-xs font-semibold", state === "active" ? "text-terracotta" : "text-muted-text")}>
                  {stepNumber}. {label}
                </span>
              </li>
            );
          })}
        </ol>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_360px]">
          <div className="rounded-xl border border-line bg-white p-6 shadow-[0_2px_12px_rgba(28,21,16,0.08)] sm:p-8">
            {step === 1 && (
              <div>
                <h2 className="font-display text-[28px] leading-[34px] font-bold text-ink">Tell us about your plan</h2>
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
                      className="min-h-[96px] rounded-lg border-line bg-white px-3.5 py-3 text-[15px] focus-visible:border-terracotta focus-visible:ring-terracotta/30"
                    />
                    <FieldError message={fieldErrors.description} />
                  </div>
                  <div className="flex flex-col gap-2">
                    <span className="text-sm font-medium text-ink">Activity type</span>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="Activity type">
                      {activityTiles.map((tile) => {
                        const selected = activityType === tile.label;
                        return (
                          <button
                            key={tile.label}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => setActivityType(tile.label)}
                            className={cn(
                              "flex flex-col items-center gap-2 rounded-xl border px-3 py-4 text-sm font-semibold transition",
                              selected
                                ? "border-2 border-terracotta bg-blush/60 text-terracotta"
                                : "border-line bg-white text-muted-text hover:border-terracotta/50",
                            )}
                          >
                            <HugeiconsIcon icon={tile.icon} size={24} />
                            {tile.label}
                          </button>
                        );
                      })}
                    </div>
                    <FieldError message={fieldErrors.activityType} />
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <h2 className="font-display text-[28px] leading-[34px] font-bold text-ink">When and where?</h2>
                <p className="mt-1 text-sm text-muted-text">Choose a public meeting spot — never a home address.</p>
                <div className="mt-6 flex flex-col gap-5">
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
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="longitude">Venue longitude (optional)</Label>
                      <Input id="longitude" inputMode="decimal" value={longitude} onChange={(e) => setLongitude(e.target.value)} placeholder="-0.1278" className={inputClass} />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="latitude">Venue latitude (optional)</Label>
                      <Input id="latitude" inputMode="decimal" value={latitude} onChange={(e) => setLatitude(e.target.value)} placeholder="51.5074" className={inputClass} />
                    </div>
                  </div>
                  <p className="text-xs text-muted-text">
                    Coordinates place your gathering on the discovery map. Copy them from the venue&apos;s public map pin — add both, or leave both blank.
                  </p>
                  <FieldError message={fieldErrors.coordinates} />
                </div>
              </div>
            )}

            {step === 3 && (
              <div>
                <h2 className="font-display text-[28px] leading-[34px] font-bold text-ink">How many people?</h2>
                <p className="mt-1 text-sm text-muted-text">A group of six is a good place to start.</p>
                <div className="mt-6 flex max-w-[280px] flex-col gap-2">
                  <Label htmlFor="capacity">Maximum capacity</Label>
                  <div className="flex items-stretch overflow-hidden rounded-lg border border-line bg-white focus-within:border-terracotta">
                    <button
                      type="button"
                      aria-label="Decrease capacity"
                      onClick={() => setCapacity((value) => String(Math.max(1, (Number(value) || 1) - 1)))}
                      className="flex w-11 items-center justify-center text-terracotta transition hover:bg-mist disabled:opacity-40"
                      disabled={(Number(capacity) || 1) <= 1}
                    >
                      <HugeiconsIcon icon={MinusSignIcon} size={18} />
                    </button>
                    <Input id="capacity" type="number" min={1} max={1000} value={capacity} onChange={(e) => setCapacity(e.target.value)} className="h-11 flex-1 rounded-none border-0 text-center focus-visible:ring-0" />
                    <button
                      type="button"
                      aria-label="Increase capacity"
                      onClick={() => setCapacity((value) => String(Math.min(1000, (Number(value) || 0) + 1)))}
                      className="flex w-11 items-center justify-center text-terracotta transition hover:bg-mist"
                    >
                      <HugeiconsIcon icon={PlusSignIcon} size={18} />
                    </button>
                  </div>
                  <FieldError message={fieldErrors.capacity} />
                </div>
                <div className="mt-8 rounded-xl bg-mist p-5">
                  <h3 className="text-xs font-bold tracking-[0.14em] text-terracotta uppercase">Review</h3>
                  <p className="mt-2 font-display text-2xl font-bold text-ink">{title || "Your gathering"}</p>
                  <p className="mt-1 text-sm text-muted-text">
                    {activityType} · {summaryDate && !Number.isNaN(summaryDate.getTime()) ? summaryDate.toLocaleString() : "Date to be confirmed"}
                  </p>
                  <p className="text-sm text-muted-text">{venueName}{city ? ` · ${city}` : ""}</p>
                  <p className="text-sm text-muted-text">{venueAddress}</p>
                  {longitude.trim() && latitude.trim() && (
                    <p className="text-sm text-muted-text">Map location: {latitude.trim()}, {longitude.trim()}</p>
                  )}
                </div>
              </div>
            )}

            {formError && (
              <p role="alert" className="mt-6 rounded-xl bg-blush px-4 py-3 text-sm font-medium text-terracotta">
                {formError}
              </p>
            )}

            <div className="mt-8 flex items-center justify-between">
              {step > 1 ? (
                <button type="button" onClick={() => setStep((value) => value - 1)} className="flex items-center gap-1.5 text-sm font-semibold text-terracotta">

                  <HugeiconsIcon icon={ArrowLeft01Icon} size={16} />
                  Back
                </button>
              ) : (
                <Link href="/hosting" className="flex items-center gap-1.5 text-sm font-semibold text-terracotta">
                  <HugeiconsIcon icon={ArrowLeft01Icon} size={16} />
                  Cancel
                </Link>
              )}
              {step < 3 ? (
                <Button type="button" onClick={nextStep} className="h-11 rounded-full bg-forest px-6 text-sm font-semibold text-white hover:bg-forest-hover">

                  Continue
                  <HugeiconsIcon icon={ArrowRight01Icon} size={16} />
                </Button>
              ) : (
                <Button type="button" disabled={busy} onClick={() => void onSubmit()} className="h-11 rounded-full bg-forest px-6 text-sm font-semibold text-white hover:bg-forest-hover">
                  {busy ? "Publishing…" : "Publish gathering"}
                </Button>
              )}
            </div>
          </div>

          <aside className="rounded-xl bg-mist p-6">
            <h2 className="flex items-center gap-2 font-display text-[22px] font-bold text-ink">
              <HugeiconsIcon icon={ShieldUserIcon} size={20} className="text-terracotta" />
              Keep it welcoming
            </h2>
            <p className="mt-3 text-sm leading-6 text-ink/70">
              Choose somewhere public, such as a café, park, library, or community centre. Never use a home address.
            </p>
            <p className="mt-3 text-sm leading-6 text-ink/70">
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
