"use client";

import {
  ArrowUpRight,
  Check,
  Globe2,
  Link2,
  LoaderCircle,
  LockKeyhole,
  type LucideIcon,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  UserRound,
} from "lucide-react";
import {
  AnimatePresence,
  domAnimation,
  LazyMotion,
  m,
  useReducedMotion,
} from "motion/react";
import {
  type InputHTMLAttributes,
  type PointerEvent,
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Controller,
  type Resolver,
  useForm,
  type UseFormRegisterReturn,
  useWatch,
} from "react-hook-form";

import { Button, buttonVariants } from "@/components/ui/Button";
import { countryOptions, districtOptions } from "@/config/locations";
import type en from "@/content/messages/en.json";
import { submitRegistration } from "@/features/registration/actions";
import {
  campaignData,
  type TrackingIds,
} from "@/features/registration/browser-tracking";
import { Combobox } from "@/features/registration/Combobox";
import {
  asciiDigits,
  type FieldName,
  interests,
  normalizePhone,
} from "@/features/registration/registration-fields";
import type { RawValues } from "@/features/registration/registration-schema";
import { useRegistrationExperience } from "@/features/registration/RegistrationExperience";
import {
  loadTurnstile,
  verifyBrowser,
} from "@/features/registration/turnstile";
import type { Locale } from "@/i18n/routing";

type Copy = typeof en.form;
type Props = {
  locale: Locale;
  copy: Copy;
  otherErrors: Copy["errors"];
  siteKey: string;
  ids: TrackingIds;
  shareUrl: string;
  idPrefix?: string;
};
type Outcome = "limited" | "verification" | "error" | null;
type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "id"> & {
  label: string;
  id: string;
  registration: UseFormRegisterReturn;
  icon: LucideIcon;
  verified: boolean;
  error?: string;
  prefix?: string;
  optional?: string;
};

function FieldError({ id, error }: { id: string; error: string }) {
  return (
    <p id={id} className="field-error" role="alert">
      {error}
    </p>
  );
}

function TextField({
  label,
  id,
  registration,
  icon: Icon,
  verified,
  error,
  prefix,
  optional,
  onBlur,
  onChange,
  ...props
}: InputProps) {
  const errorId = `error-${id}`;
  return (
    <div className="form-field">
      <label className="field-label" htmlFor={id}>
        {label}
        {optional ? (
          <small>{optional}</small>
        ) : (
          <span aria-hidden="true"> *</span>
        )}
      </label>
      <div className="input-shell" data-invalid={Boolean(error) || undefined}>
        <span className="input-icon">
          <Icon size={17} aria-hidden="true" />
        </span>
        {prefix && (
          <span className="phone-prefix" aria-hidden="true">
            {prefix}
          </span>
        )}
        <input
          {...props}
          {...registration}
          id={id}
          aria-required={!optional}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          onBlur={(event) => {
            onBlur?.(event);
            void registration.onBlur(event);
          }}
          onChange={(event) => {
            onChange?.(event);
            void registration.onChange(event);
          }}
        />
        {verified && (
          <Check className="valid-icon" size={16} aria-hidden="true" />
        )}
      </div>
      {error && <FieldError id={errorId} error={error} />}
    </div>
  );
}

const ease = [0.22, 1, 0.36, 1] as const;

let pendingResolver: Promise<Resolver<RawValues>> | undefined;
function loadResolver() {
  pendingResolver ??= import("@/features/registration/validation")
    .then(({ resolver }) => resolver)
    .catch((error: unknown) => {
      pendingResolver = undefined;
      throw error;
    });
  return pendingResolver;
}

export function RegistrationForm({
  locale,
  copy,
  otherErrors,
  siteKey,
  ids,
  shareUrl,
  idPrefix = "",
}: Props) {
  const { completion, complete, busy, begin, finish } =
    useRegistrationExperience();
  const fieldId = (field: string) => `${idPrefix}${field}`;
  const errorId = (field: string) => `error-${fieldId(field)}`;
  const {
    register,
    control,
    setError,
    setFocus,
    setValue,
    clearErrors,
    handleSubmit,
    formState,
  } = useForm<RawValues>({
    resolver: async (...args) => (await loadResolver())(...args),
    mode: "onTouched",
    defaultValues: {
      name: "",
      mobile: "",
      email: "",
      city: "",
      cityOther: "",
      country: "BD",
      language: locale,
      consent: false,
      analytics: false,
    },
  });
  const [city, country, email] = useWatch({
    control,
    name: ["city", "country", "email"],
  });
  const cities = useMemo(
    () => [...districtOptions(locale), { value: "other", label: copy.other }],
    [locale, copy.other],
  );
  const countries = useMemo(() => countryOptions(locale), [locale]);
  const [activeError, setActiveError] = useState<Outcome>(null);
  const announceResult = useRef(false);
  const [copyStatus, setCopyStatus] = useState("");
  const request = useRef("");
  const challenge = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const focusResult = useCallback((element: HTMLHeadingElement | null) => {
    if (!element || !announceResult.current) return;
    const panel = element.closest("dialog");
    if (panel instanceof HTMLDialogElement && !panel.open) return;
    element.focus({ preventScroll: true });
    element.scrollIntoView({ block: "nearest", behavior: "instant" });
  }, []);

  function moveSubmit(event: PointerEvent<HTMLButtonElement>) {
    if (
      event.pointerType !== "mouse" ||
      document.documentElement.dataset.motion !== "full"
    )
      return;
    const button = event.currentTarget;
    const box = button.getBoundingClientRect();
    button.style.setProperty(
      "--magnetic-x",
      `${(event.clientX - box.left - box.width / 2) * 0.028}px`,
    );
    button.style.setProperty(
      "--magnetic-y",
      `${(event.clientY - box.top - box.height / 2) * 0.14}px`,
    );
  }

  const errorFor = (field: FieldName) =>
    formState.errors[field]
      ? `${copy.errors[field]} / ${otherErrors[field]}`
      : undefined;
  const valid = (field: FieldName) =>
    !!formState.touchedFields[field] && !formState.errors[field];
  const formatPhone = (value: string) => {
    const normalized = normalizePhone(value);
    if (normalized)
      setValue("mobile", normalized.slice(4), {
        shouldValidate: true,
        shouldDirty: true,
      });
  };

  const submitValues = async (values: RawValues) => {
    if (!begin()) return;
    setActiveError(null);
    let token = "";
    try {
      if (siteKey && challenge.current) {
        try {
          token = await verifyBrowser(challenge.current, siteKey);
        } catch {
          setActiveError("verification");
          return;
        }
      }
      request.current ||= globalThis.crypto.randomUUID();
      const container = challenge.current?.closest("form");
      const website =
        container instanceof HTMLFormElement
          ? new FormData(container).get("website")
          : "";
      const result = await submitRegistration({
        values,
        metadata: campaignData(locale),
        challenge: token,
        website,
        eventId: request.current,
      });
      if (result.status === "invalid") {
        for (const field of result.fields) setError(field, { type: "server" });
        if (result.fields[0]) setFocus(result.fields[0]);
        return;
      }
      if (result.status === "success" || result.status === "duplicate") {
        announceResult.current = true;
        complete(result.status);
      } else {
        setActiveError(result.status);
      }
      if (result.status === "success" && result.isNew && values.analytics) {
        void import("@/features/registration/track-conversion")
          .then(({ sendBrowserConversion }) =>
            sendBrowserConversion(ids, result.eventId),
          )
          .catch(() => {});
      }
    } catch {
      setActiveError("error");
    } finally {
      finish();
    }
  };

  const privacyPath = `/${locale}/privacy`;
  const safeShareUrl = shareUrl.includes("localhost") ? `/${locale}` : shareUrl;
  const shareLink = encodeURIComponent(shareUrl);
  const analyticsEnabled = Boolean(ids.meta || ids.ga);

  return (
    <LazyMotion features={domAnimation} strict>
      <AnimatePresence initial={false} mode="wait">
        {completion ? (
          <m.div
            className="form-success"
            key="done"
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, ease }}
            role="status"
          >
            <div className="success-mark">
              {completion === "success" &&
                !reduced &&
                Array.from({ length: 7 }, (_, index) => (
                  <m.i
                    key={index}
                    aria-hidden="true"
                    initial={{ opacity: 1, scale: 0.7 }}
                    animate={{
                      opacity: 0,
                      scale: 1,
                      x: Math.cos(index * 0.9) * 77,
                      y: Math.sin(index * 0.9) * 70,
                    }}
                    transition={{ duration: 0.75, ease }}
                  />
                ))}
              <svg
                viewBox="0 0 40 40"
                width="39"
                height="39"
                aria-hidden="true"
              >
                <m.path
                  d="m9 20 7 7 15-16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={reduced ? false : { pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.45, ease }}
                />
              </svg>
            </div>
            <h3 ref={focusResult} tabIndex={-1}>
              {copy.messages[completion]}
            </h3>
            <p>
              {
                copy.messages[
                  completion === "success" ? "successBody" : "duplicateBody"
                ]
              }
            </p>
            {completion === "success" && (
              <div className="share">
                <strong>{copy.messages.share}</strong>
                <div className="share-buttons">
                  <a
                    className={buttonVariants({ variant: "light" })}
                    href={`https://wa.me/?text=${shareLink}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageCircle size={16} aria-hidden="true" />
                    WhatsApp
                  </a>
                  <a
                    className={buttonVariants({ variant: "light" })}
                    href={`https://www.facebook.com/sharer/sharer.php?u=${shareLink}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Facebook
                    <ArrowUpRight size={15} aria-hidden="true" />
                  </a>
                  <Button
                    type="button"
                    variant="light"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(
                          new URL(safeShareUrl, location.origin).toString(),
                        );
                        setCopyStatus(copy.messages.copied);
                      } catch {
                        setCopyStatus(copy.messages.copyError);
                      }
                    }}
                  >
                    <Link2 size={15} aria-hidden="true" />
                    {copy.messages.copy}
                  </Button>
                </div>
                <p className="copy-status" aria-live="polite">
                  {copyStatus}
                </p>
              </div>
            )}
          </m.div>
        ) : (
          <m.form
            className="form-body"
            key="form"
            onSubmit={(event) =>
              void handleSubmit(submitValues, () => setActiveError(null))(
                event,
              ).catch(() => setActiveError("error"))
            }
            noValidate
            aria-busy={busy}
            exit={reduced ? undefined : { opacity: 0 }}
            transition={{ duration: 0.16 }}
            onFocusCapture={() => {
              void loadResolver().catch(() => {});
              if (siteKey) void loadTurnstile().catch(() => {});
            }}
          >
            {!idPrefix && <p className="form-intro">{copy.intro}</p>}
            <div className="form-fields">
              <TextField
                label={copy.labels.name}
                id={fieldId("name")}
                registration={register("name")}
                icon={UserRound}
                verified={valid("name")}
                error={errorFor("name")}
                autoComplete="name"
                placeholder={copy.placeholders.name}
                maxLength={100}
              />
              <TextField
                label={copy.labels.mobile}
                id={fieldId("mobile")}
                registration={register("mobile")}
                icon={Phone}
                verified={valid("mobile")}
                error={errorFor("mobile")}
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                aria-label={`${copy.labels.mobile} (+880)`}
                placeholder={copy.placeholders.phone}
                maxLength={40}
                prefix="+880"
                onChange={(event) => {
                  event.currentTarget.value = asciiDigits(
                    event.currentTarget.value,
                  );
                }}
                onBlur={(event) => formatPhone(event.currentTarget.value)}
              />
              <TextField
                label={copy.labels.email}
                id={fieldId("email")}
                registration={register("email")}
                icon={Mail}
                verified={valid("email") && Boolean(email)}
                error={errorFor("email")}
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder={copy.placeholders.email}
                maxLength={254}
                optional={copy.optional}
              />
              <div className="location-fields">
                <div className="form-field">
                  <label className="field-label" htmlFor={fieldId("city")}>
                    {copy.labels.city}
                    <span aria-hidden="true"> *</span>
                  </label>
                  <Controller
                    control={control}
                    name="city"
                    render={({ field }) => (
                      <Combobox
                        id={fieldId("city")}
                        icon={MapPin}
                        options={cities}
                        placeholder={copy.placeholders.city}
                        empty={copy.none}
                        inputRef={field.ref}
                        value={field.value}
                        invalid={Boolean(errorFor("city"))}
                        valid={valid("city")}
                        errorId={errorFor("city") ? errorId("city") : undefined}
                        onChange={(value) => {
                          field.onChange(value);
                          if (value !== "other") {
                            setValue("cityOther", "");
                            clearErrors("cityOther");
                          }
                        }}
                        onBlur={field.onBlur}
                      />
                    )}
                  />
                  {errorFor("city") && (
                    <FieldError
                      id={errorId("city")}
                      error={errorFor("city")!}
                    />
                  )}
                </div>
                <div className="form-field">
                  <label className="field-label" htmlFor={fieldId("country")}>
                    {copy.labels.country}
                    <span aria-hidden="true"> *</span>
                  </label>
                  <Controller
                    control={control}
                    name="country"
                    render={({ field }) => (
                      <Combobox
                        id={fieldId("country")}
                        icon={Globe2}
                        options={countries}
                        placeholder={copy.placeholders.country}
                        empty={copy.none}
                        inputRef={field.ref}
                        value={country}
                        invalid={Boolean(errorFor("country"))}
                        valid={valid("country")}
                        errorId={
                          errorFor("country") ? errorId("country") : undefined
                        }
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                      />
                    )}
                  />
                  {errorFor("country") && (
                    <FieldError
                      id={errorId("country")}
                      error={errorFor("country")!}
                    />
                  )}
                </div>
              </div>
              {city === "other" && (
                <TextField
                  label={copy.labels.cityOther}
                  id={fieldId("cityOther")}
                  registration={register("cityOther")}
                  icon={MapPin}
                  verified={valid("cityOther")}
                  error={errorFor("cityOther")}
                  placeholder={copy.placeholders.cityOther}
                  maxLength={100}
                  autoComplete="address-level2"
                />
              )}
              {(["interest", "language"] as const).map((field) => (
                <fieldset
                  key={field}
                  className="pill-field"
                  aria-describedby={
                    errorFor(field) ? errorId(field) : undefined
                  }
                >
                  <legend className="field-label">
                    {copy.labels[field]}
                    <span aria-hidden="true"> *</span>
                  </legend>
                  <div className="pill-list">
                    {(field === "interest"
                      ? interests
                      : (["en", "bn"] as const)
                    ).map((value) => (
                      <label className="radio-pill" key={value}>
                        <input
                          type="radio"
                          value={value}
                          {...register(field)}
                          required
                        />
                        <span>{copy.options[value]}</span>
                      </label>
                    ))}
                  </div>
                  {errorFor(field) && (
                    <FieldError id={errorId(field)} error={errorFor(field)!} />
                  )}
                </fieldset>
              ))}
            </div>
            <div className="consents">
              <label className="check-line">
                <input
                  type="checkbox"
                  {...register("consent")}
                  required
                  aria-invalid={Boolean(errorFor("consent"))}
                  aria-describedby={
                    errorFor("consent") ? errorId("consent") : undefined
                  }
                />
                <span>
                  {copy.contactStart}{" "}
                  <a href={privacyPath} target="_blank" rel="noreferrer">
                    {copy.privacy}
                  </a>
                  {copy.contactEnd}
                  <span aria-hidden="true"> *</span>
                </span>
              </label>
              {errorFor("consent") && (
                <FieldError
                  id={errorId("consent")}
                  error={errorFor("consent")!}
                />
              )}
              {analyticsEnabled && (
                <label className="check-line">
                  <input type="checkbox" {...register("analytics")} />
                  {copy.analytics}
                </label>
              )}
            </div>
            <div className="honeypot" aria-hidden="true">
              <label>
                Website
                <input name="website" tabIndex={-1} autoComplete="off" />
              </label>
            </div>
            <div
              ref={challenge}
              className="turnstile-slot"
              aria-label={copy.verification}
            />
            {activeError && (
              <div role="alert" className="error-banner">
                {copy.messages[activeError]}
              </div>
            )}
            <Button
              type="submit"
              className="submit-button"
              disabled={busy}
              onPointerMove={moveSubmit}
              onPointerLeave={(event) => {
                event.currentTarget.style.removeProperty("--magnetic-x");
                event.currentTarget.style.removeProperty("--magnetic-y");
              }}
            >
              <AnimatePresence initial={false}>
                {!busy && (
                  <m.span
                    className="submit-plane"
                    key="plane"
                    exit={
                      reduced ? { opacity: 0 } : { x: 28, y: -24, opacity: 0 }
                    }
                    transition={{ duration: 0.37, ease }}
                  >
                    <Send size={22} aria-hidden="true" />
                  </m.span>
                )}
              </AnimatePresence>
              <span className="submit-content">
                {busy ? (
                  <>
                    <LoaderCircle
                      className="submit-spinner"
                      size={22}
                      aria-hidden="true"
                    />
                    {copy.submitting}
                  </>
                ) : (
                  <>
                    <span>
                      {activeError ? copy.messages.retry : copy.submit}
                      <small lang={locale === "en" ? "bn" : "en"}>
                        {copy.submitSecond}
                      </small>
                    </span>
                  </>
                )}
              </span>
            </Button>
            <p className="form-secure">
              <LockKeyhole size={13} aria-hidden="true" />
              {copy.secure}
            </p>
          </m.form>
        )}
      </AnimatePresence>
    </LazyMotion>
  );
}
