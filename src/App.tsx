import { useEffect, useMemo, useState } from "react"
import {
  signInWithEmail,
  signUpWithEmail,
  signInWithGoogle,
  signOutUser,
  getCurrentUser,
  type AuthUser,
} from "./lib/auth"
import {
  SAMI_PRO_ID,
  addExpense,
  createAppointment,
  createPayout,
  createPortfolioItem,
  deleteExpense,
  deletePortfolioItem,
  fetchAppointments,
  fetchClientNotes,
  fetchClients,
  fetchExpenses,
  fetchPayouts,
  fetchPortfolio,
  fetchPros,
  fetchReviews,
  fetchServices,
  fetchWorkingHours,
  isUuid,
  saveClientNote,
  saveServicesToDb,
  saveWorkingHours,
  setProPaused,
  subscribeToAppointments,
  updateAppointment,
  updatePortfolioItem,
  updateProProfile,
  type Appt,
  type ApptStatus,
  type ClientNote,
  type ClientRecord,
  type Expense,
  type Payout,
  type PortfolioItem,
  type Pro,
  type Review,
  type Service,
  type WorkingHours,
} from "./lib/api"
import {
  TUNIS_CENTER,
  addDays,
  buildSlots,
  dayLabel,
  distanceKm,
  formatISODate,
  formatLongDate,
  getMonthGrid,
  getTodayLabel,
  getWeekDays,
  monthTitle,
  to12h,
  to24h,
  toISODate,
  weekDayName,
} from "./lib/dates"
import { supabase } from "./lib/supabase"

type Screen = "home" | "search" | "inspiration" | "pro" | "booking" | "success" | "appointments" | "account" | "proOnboarding" | "dashboard" | "agenda" | "availability" | "portfolio" | "proProfile" | "clients" | "finances"
type ProStore = {
  appts: Appt[]
  upsert: (appt: Appt) => void
  paused: boolean
  setPaused: (paused: boolean) => void
  services: Service[]
  clients: ClientRecord[]
  proId: string
}

const weekDays = getWeekDays()
const today = getTodayLabel()
const weeklyCapacity = 40

type ClientData = {
  name: string
  phone: string
  email: string
  addresses: {
    label: string
    address: string
    note: string
  }[]
  payments: {
    brand: string
    last4: string
    expiry: string
  }[]
  garage: {
    brand: string
    model: string
    plate: string
    year: string
  }[]
  notifications: {
    reminders: boolean
    newWork: boolean
    promotions: boolean
  }
  language: string
}

function emptyClientData(
  name = "",
  phone = "",
  email = "",
): ClientData {
  return {
    name,
    phone,
    email,
    addresses: [],
    payments: [],
    garage: [],
    notifications: { reminders: true, newWork: true, promotions: false },
    language: "EN",
  }
}

const photos = {
  hero: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=1200&q=85",
  cut: "https://images.unsplash.com/photo-1647140655214-e4a2d914971f?auto=format&fit=crop&w=900&q=85",
  portrait:
    "https://images.unsplash.com/photo-1598524374912-6b0b0bab43dd?auto=format&fit=crop&w=500&q=85",
  fade: "https://images.unsplash.com/photo-1635273051937-a0ddef9573b6?auto=format&fit=crop&w=700&q=85",
  nails:
    "https://images.unsplash.com/photo-1522337660859-02fbefca4702?auto=format&fit=crop&w=700&q=85",
  garage:
    "https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=700&q=85",
}

const paths: Record<Screen, string> = {
  home: "/home",
  search: "/search",
  inspiration: "/inspiration",
  pro: "/pro/sami-barber",
  booking: "/book/sami-barber",
  success: "/booking/success",
  appointments: "/bookings",
  account: "/profile",
  proOnboarding: "/pro/setup",
  dashboard: "/pro",
  agenda: "/pro/agenda",
  availability: "/pro/availability",
  portfolio: "/pro/portfolio",
  proProfile: "/pro/profile",
  clients: "/pro/clients",
  finances: "/pro/finances",
}
const titles: Record<Screen, string> = {
  home: "Home · Rdvio",
  search: "Search professionals · Rdvio",
  inspiration: "Inspiration · Rdvio",
  pro: "Sami's Barbershop · Rdvio",
  booking: "Book Sami · Rdvio",
  success: "Booking confirmed · Rdvio",
  appointments: "My bookings · Rdvio",
  account: "My profile · Rdvio",
  proOnboarding: "Create pro profile · Rdvio",
  dashboard: "Pro dashboard · Rdvio",
  agenda: "Agenda · Rdvio Pro",
  availability: "Working hours · Rdvio Pro",
  portfolio: "Portfolio · Rdvio Pro",
  proProfile: "Professional profile · Rdvio Pro",
  clients: "Clients · Rdvio Pro",
  finances: "Earnings · Rdvio Pro",
}

type IconProps = {
  name: string
  size?: number
}

function Icon({ name, size = 22 }: IconProps) {
  const paths: Record<string, string> = {
    home: "M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1Z",
    search:
      "m21 21-4.35-4.35m2.35-5.15A7.5 7.5 0 1 1 4 11.5a7.5 7.5 0 0 1 15 0Z",
    calendar: "M6 2v3m12-3v3M3 9h18M5 4h14a2 2 0 0 1 2 2v14H3V6a2 2 0 0 1 2-2Z",
    user: "M20 21a8 8 0 0 0-16 0m8-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
    heart:
      "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.7-7.5 1.1-1.1a5.5 5.5 0 0 0 0-7.8Z",
    bell: "M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Zm-8 12h4",
    arrow: "m9 18 6-6-6-6",
    back: "m15 18-6-6 6-6",
    check: "m5 12 4 4L19 6",
    grid: "M4 4h6v6H4Zm10 0h6v6h-6ZM4 14h6v6H4Zm10 0h6v6h-6Z",
    clock: "M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
    plus: "M12 5v14M5 12h14",
    chart: "M4 19V9m6 10V5m6 14v-7m4 7H2",
  }
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  )
}

function Button({
  children,
  onClick,
  variant = "primary",
  className = "",
}: {
  children: React.ReactNode
  onClick?: () => void
  variant?: "primary" | "soft" | "ghost" | "dark"
  className?: string
}) {
  return (
    <button className={`btn btn-${variant} ${className}`} onClick={onClick}>
      {children}
    </button>
  )
}

function Top({
  title,
  back,
  action,
}: {
  title: string
  back?: () => void
  action?: React.ReactNode
}) {
  return (
    <div className="topbar">
      {back ? (
        <Button variant="ghost" className="icon-btn" onClick={back}>
          <Icon name="back" />
        </Button>
      ) : (
        <div className="brand">
          <span>r</span> Ravoo
        </div>
      )}
      <div className="top-title">{title}</div>
      {action || <div className="spacer" />}
    </div>
  )
}

function Stars({ score = "4.9" }: { score?: string }) {
  return (
    <span className="rating">
      <span>★</span> {score}
    </span>
  )
}

type NavProps = {
  screen: Screen
  go: (s: Screen) => void
}

function BottomNav({ screen, go }: NavProps) {
  const items: [string, string, Screen][] = [
    ["home", "Home", "home"],
    ["search", "Search", "search"],
    ["heart", "Inspire", "inspiration"],
    ["calendar", "Bookings", "appointments"],
    ["user", "Profile", "account"],
  ]
  return (
    <div className="bottom-nav">
      {items.map(([icon, label, dest]) => (
        <button
          key={label}
          onClick={() => go(dest)}
          className={screen === dest ? "active" : ""}
        >
          <Icon name={icon} />
          <small>{label}</small>
        </button>
      ))}
    </div>
  )
}

function ProBottomNav({
  screen,
  go,
}: {
  screen: Screen
  go: (s: Screen) => void
}) {
  const items: [string, string, Screen][] = [
    ["home", "Dashboard", "dashboard"],
    ["calendar", "Agenda", "agenda"],
    ["clock", "Hours", "availability"],
    ["grid", "Portfolio", "portfolio"],
    ["user", "Profile", "proProfile"],
  ]
  return (
    <div className="bottom-nav">
      {items.map(([icon, label, dest]) => (
        <button
          key={label}
          onClick={() => go(dest)}
          className={screen === dest ? "active" : ""}
        >
          <Icon name={icon} />
          <small>{label}</small>
        </button>
      ))}
    </div>
  )
}

function AuthFlow({
  onComplete,
  onLogin,
}: {
  onComplete: (role: "client" | "pro") => void
  onLogin: () => void
}) {
  const [stage, setStage] = useState<"intro" | "role">("intro")
  const [slide, setSlide] = useState(0)
  const [role, setRole] = useState<"client" | "pro">("client")
  const slides = [
    [
      "Find your pro",
      "Trusted local talent, matched to your style and schedule.",
      photos.hero,
    ],
    [
      "See their real work",
      "Browse authentic portfolios before you choose.",
      photos.nails,
    ],
    [
      "Book in 3 taps",
      "Pick a service, choose a time, and you’re confirmed.",
      photos.cut,
    ],
  ]
  if (stage === "intro") {
    const item = slides[slide]
    return (
      <div className="auth-screen intro-screen">
        <div className="auth-brand">
          <div className="brand">
            <span>r</span> Ravoo
          </div>
          <button onClick={() => setStage("role")}>Skip</button>
        </div>
        <div className="intro-visual">
          <img src={item[2]} alt={item[0]} />
          <div className="intro-count">0{slide + 1}</div>
        </div>
        <div className="intro-copy">
          <div className="intro-dots">
            {slides.map((_, i) => (
              <i className={i === slide ? "active" : ""} key={i} />
            ))}
          </div>
          <div className="page-title">{item[0]}</div>
          <p>{item[1]}</p>
          <Button
            className="wide-btn"
            onClick={() => (slide < 2 ? setSlide(slide + 1) : setStage("role"))}
          >
            Next <Icon name="arrow" />
          </Button>
          {slide === 2 && (
            <button className="onboarding-login" onClick={onLogin}>
              Log in
            </button>
          )}
        </div>
      </div>
    )
  }
  if (stage === "role")
    return (
      <div className="auth-screen role-screen">
        <div className="brand">
          <span>r</span> Ravoo
        </div>
        <div className="auth-heading">
          <div className="eyebrow">WELCOME TO RAVOO</div>
          <div className="page-title">How will you use Rdvio?</div>
          <p>You can change this later in your profile.</p>
        </div>
        <button
          className={`role-card ${role === "client" ? "selected" : ""}`}
          onClick={() => onComplete("client")}
        >
          <span className="role-icon">
            <Icon name="search" />
          </span>
          <div>
            <b>I’m a Client</b>
            <p>Discover professionals and book appointments.</p>
          </div>
          <span className="radio" />
        </button>
        <button
          className={`role-card ${role === "pro" ? "selected" : ""}`}
          onClick={() => onComplete("pro")}
        >
          <span className="role-icon coral-bg">
            <Icon name="grid" />
          </span>
          <div>
            <b>I’m a Professional</b>
            <p>Showcase your work and manage your business.</p>
          </div>
          <span className="radio" />
        </button>
      </div>
    )
  return null
}

function LoginSheet({
  close,
  complete,
}: {
  close: () => void
  complete: (user?: AuthUser) => void
}) {
  const [isSignUp, setIsSignUp] = useState(false)
  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [role, setRole] = useState<"client" | "pro">("client")
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [infoMsg, setInfoMsg] = useState<string | null>(null)

  const valid =
    /\S+@\S+\.\S+/.test(email) &&
    password.length >= 6 &&
    (!isSignUp || fullName.trim().length > 0)

  const handleSubmit = async () => {
    if (!valid || loading) return
    setLoading(true)
    setErrorMsg(null)
    setInfoMsg(null)

    if (isSignUp) {
      const res = await signUpWithEmail(email, password, fullName, role)
      setLoading(false)
      if (res.error) {
        setErrorMsg(res.error)
      } else if (res.emailConfirmationRequired) {
        setInfoMsg("Verification email sent! Check your inbox to confirm your account.")
      } else if (res.user) {
        complete(res.user)
      }
    } else {
      const res = await signInWithEmail(email, password)
      setLoading(false)
      if (res.error) {
        setErrorMsg(res.error)
      } else if (res.user) {
        complete(res.user)
      }
    }
  }

  const handleGoogle = async () => {
    try {
      await signInWithGoogle()
    } catch (err: any) {
      setErrorMsg(err.message || "Google sign in failed")
    }
  }

  return (
    <div className="sheet-backdrop" onClick={close}>
      <div className="login-sheet" onClick={(e) => e.stopPropagation()}>
        <i className="sheet-handle" />
        <div style={{ display: "flex", gap: "8px", marginBottom: "16px" }}>
          <button
            type="button"
            className={`btn ${!isSignUp ? "btn-primary" : "btn-soft"}`}
            style={{ flex: 1, minHeight: "40px", fontSize: "12px" }}
            onClick={() => {
              setIsSignUp(false)
              setErrorMsg(null)
            }}
          >
            Sign in
          </button>
          <button
            type="button"
            className={`btn ${isSignUp ? "btn-primary" : "btn-soft"}`}
            style={{ flex: 1, minHeight: "40px", fontSize: "12px" }}
            onClick={() => {
              setIsSignUp(true)
              setErrorMsg(null)
            }}
          >
            Create account
          </button>
        </div>

        <div className="page-title">
          {isSignUp ? "Create account" : "Welcome back"}
        </div>
        <p>
          {isSignUp
            ? "Sign up to book appointments, manage your business, and more."
            : "Sign in with your email and password to continue."}
        </p>

        {errorMsg && (
          <div
            style={{
              padding: "10px 14px",
              background: "#fff0ef",
              color: "#db4444",
              borderRadius: "12px",
              fontSize: "11px",
              fontWeight: 600,
              marginBottom: "12px",
            }}
          >
            {errorMsg}
          </div>
        )}

        {infoMsg && (
          <div
            style={{
              padding: "10px 14px",
              background: "#eaf9f6",
              color: "#177a70",
              borderRadius: "12px",
              fontSize: "11px",
              fontWeight: 600,
              marginBottom: "12px",
            }}
          >
            {infoMsg}
          </div>
        )}

        {isSignUp && (
          <>
            <input
              className="sheet-otp"
              type="text"
              placeholder="Full name (e.g. Leila Ben Salem)"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
              <button
                type="button"
                className={`btn ${role === "client" ? "btn-primary" : "btn-soft"}`}
                style={{ flex: 1, minHeight: "36px", fontSize: "11px" }}
                onClick={() => setRole("client")}
              >
                I'm a Client
              </button>
              <button
                type="button"
                className={`btn ${role === "pro" ? "btn-primary" : "btn-soft"}`}
                style={{ flex: 1, minHeight: "36px", fontSize: "11px" }}
                onClick={() => setRole("pro")}
              >
                I'm a Professional
              </button>
            </div>
          </>
        )}

        <input
          className="sheet-otp"
          type="email"
          autoComplete="email"
          placeholder="Email address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          className="sheet-otp"
          type="password"
          autoComplete={isSignUp ? "new-password" : "current-password"}
          placeholder="Password (6+ characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
        />

        <Button
          className="wide-btn"
          variant={valid && !loading ? "primary" : "soft"}
          onClick={handleSubmit}
        >
          {loading ? "Connecting..." : isSignUp ? "Create account" : "Sign in"}
        </Button>

        <div className="or">
          <span />
          or
          <span />
        </div>

        <Button
          variant="soft"
          className="social wide-btn"
          onClick={handleGoogle}
        >
          <b>G</b> Continue with Google
        </Button>

        <button className="maybe" onClick={close}>
          Maybe later
        </button>
      </div>
    </div>
  )
}

function ProActionSheet({
  title,
  fields,
  close,
  save,
}: {
  title: string
  fields: string[]
  close: () => void
  save: () => void
}) {
  return (
    <div className="sheet-backdrop" onClick={close}>
      <div
        className="login-sheet action-sheet"
        onClick={(e) => e.stopPropagation()}
      >
        <i className="sheet-handle" />
        <div className="page-title">{title}</div>
        <p>Update the details below. Changes are saved to this demo.</p>
        {fields.map((field, i) => (
          <label key={field}>
            <span>{field}</span>
            <input
              className="sheet-otp"
              type={
                field.toLowerCase().includes("date")
                  ? "date"
                  : field.toLowerCase().includes("time")
                    ? "time"
                    : "text"
              }
              defaultValue={
                field.includes("Client")
                  ? "Mehdi Ben Salem"
                  : field.includes("Service")
                    ? "Signature fade"
                    : field.includes("Price")
                      ? "35 DT"
                      : field.includes("Buffer")
                        ? "15 minutes"
                        : ""
              }
              placeholder={`Enter ${field.toLowerCase()}`}
              autoFocus={i === 0}
            />
          </label>
        ))}
        <div className="sheet-actions">
          <Button variant="soft" onClick={close}>
            Cancel
          </Button>
          <Button onClick={save}>Save changes</Button>
        </div>
      </div>
    </div>
  )
}

function ServicePricingSheet({
  services,
  close,
  save,
}: {
  services: Service[]
  close: () => void
  save: (services: Service[]) => void
}) {
  const [draft, setDraft] = useState(services)
  const update = (index: number, key: keyof Service, value: string) =>
    setDraft(
      draft.map((service, i) =>
        i === index
          ? { ...service, [key]: key === "price" ? Number(value) : value }
          : service,
      ),
    )
  return (
    <div className="sheet-backdrop">
      <div className="login-sheet action-sheet service-editor">
        <i className="sheet-handle" />
        <div className="page-title">Services & prices</div>
        <p>
          These prices appear instantly on your public profile and booking page.
        </p>
        {draft.map((service, i) => (
          <div className="service-edit-row" key={i}>
            <input
              value={service.name}
              onChange={(e) => update(i, "name", e.target.value)}
              aria-label="Service name"
            />
            <input
              value={service.duration}
              onChange={(e) => update(i, "duration", e.target.value)}
              aria-label="Duration"
            />
            <label>
              <input
                type="number"
                value={service.price}
                onChange={(e) => update(i, "price", e.target.value)}
              />
              <span>DT</span>
            </label>
            <button onClick={() => setDraft(draft.filter((_, n) => n !== i))}>
              Remove
            </button>
          </div>
        ))}
        <Button
          variant="soft"
          className="wide-btn"
          onClick={() =>
            setDraft([
              ...draft,
              { name: "New service", duration: "30 min", price: 30 },
            ])
          }
        >
          <Icon name="plus" /> Add service
        </Button>
        <div className="sheet-actions">
          <Button variant="soft" onClick={close}>
            Cancel
          </Button>
          <Button onClick={() => save(draft)}>Publish prices</Button>
        </div>
      </div>
    </div>
  )
}

type ProOnboardingProps = {
  done: () => void
  back: () => void
}

function ProOnboarding({ done, back }: ProOnboardingProps) {
  const [step, setStep] = useState(1)
  return (
    <div className="screen pro-onboarding">
      <Top title="Create pro profile" back={back} />
      <div className="progress">
        <span style={{ width: `${step * 33.3}%` }} />
      </div>
      <div className="pro-form">
        <div className="eyebrow">STEP {step} OF 3</div>
        <div className="page-title">
          {step === 1
            ? "Tell us about your work"
            : step === 2
              ? "Set up your business"
              : "Your page is ready"}
        </div>
        <p className="subtitle">
          {step === 1
            ? "Choose your profession and public identity."
            : step === 2
              ? "Add availability, services, and portfolio."
              : "Share your personal link or QR code."}
        </p>
        {step === 1 && (
          <>
            <label>
              Profession
              <select defaultValue="Barber">
                <option>Barber</option>
                <option>Hairdresser</option>
                <option>Nail artist</option>
                <option>Mechanic</option>
              </select>
            </label>
            <label>
              Business name
              <input defaultValue="Sami Barber Studio" />
            </label>
            <label>
              Location
              <input defaultValue="La Marsa, Tunis" />
            </label>
          </>
        )}
        {step === 2 && (
          <>
            <label>
              Working hours
              <input defaultValue="Tue–Sun, 09:00–19:00" />
            </label>
            <label>
              First service
              <input defaultValue="Signature fade · 45 min · 35 DT" />
            </label>
            <label>
              Portfolio photo
              <input type="file" />
            </label>
          </>
        )}
        {step === 3 && (
          <div className="pro-link-card">
            <div className="qr">R</div>
            <b>ravoo.app/sami-barber</b>
            <p>Your booking page is live and ready to share.</p>
          </div>
        )}
        <Button
          className="wide-btn"
          onClick={() => (step < 3 ? setStep(step + 1) : done())}
        >
          {step < 3 ? "Continue" : "Open Pro mode"} <Icon name="arrow" />
        </Button>
      </div>
    </div>
  )
}

function ClientSettingsSheet({
  section,
  data,
  close,
  save,
}: {
  section: string
  data: ClientData
  close: () => void
  save: (data: ClientData) => void
}) {
  const [draft, setDraft] = useState<ClientData>(
    JSON.parse(JSON.stringify(data)),
  )
  const updateList = (
    key: "addresses" | "payments" | "garage",
    index: number,
    field: string,
    value: string | number,
  ) => {
    const next = [...draft[key]] as Record<string, string | number>[]
    next[index] = { ...next[index], [field]: value }
    setDraft({ ...draft, [key]: next })
  }
  const remove = (key: "addresses" | "payments" | "garage", index: number) =>
    setDraft({ ...draft, [key]: draft[key].filter((_, i) => i !== index) })
  return (
    <div className="sheet-backdrop">
      <div className="login-sheet account-editor">
        <i className="sheet-handle" />
        <div className="page-title">{section}</div>
        <p>Review your saved information and update it anytime.</p>
        {section === "Edit profile" && (
          <div className="editor-stack">
            <label>
              Full name
              <input
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              />
            </label>
            <label>
              Phone
              <input
                value={draft.phone}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
              />
            </label>
            <label>
              Email
              <input
                value={draft.email}
                onChange={(e) => setDraft({ ...draft, email: e.target.value })}
              />
            </label>
          </div>
        )}
        {section === "Saved addresses" && (
          <div className="editor-stack">
            {draft.addresses.map((item, i) => (
              <div className="saved-item" key={i}>
                <div className="saved-item-head">
                  <b>{item.label || "New address"}</b>
                  <button onClick={() => remove("addresses", i)}>Remove</button>
                </div>
                <label>
                  Label
                  <input
                    value={item.label}
                    onChange={(e) =>
                      updateList("addresses", i, "label", e.target.value)
                    }
                  />
                </label>
                <label>
                  Address
                  <input
                    value={item.address}
                    onChange={(e) =>
                      updateList("addresses", i, "address", e.target.value)
                    }
                  />
                </label>
                <label>
                  Access notes
                  <input
                    value={item.note}
                    onChange={(e) =>
                      updateList("addresses", i, "note", e.target.value)
                    }
                  />
                </label>
              </div>
            ))}
            <Button
              variant="soft"
              className="wide-btn"
              onClick={() =>
                setDraft({
                  ...draft,
                  addresses: [
                    ...draft.addresses,
                    { label: "", address: "", note: "" },
                  ],
                })
              }
            >
              <Icon name="plus" /> Add address
            </Button>
          </div>
        )}
        {section === "Payment methods" && (
          <div className="editor-stack">
            {draft.payments.map((item, i) => (
              <div className="saved-item payment-card" key={i}>
                <div className="saved-item-head">
                  <b>
                    {item.brand} ···· {item.last4}
                  </b>
                  <button onClick={() => remove("payments", i)}>Remove</button>
                </div>
                <label>
                  Card type
                  <input
                    value={item.brand}
                    onChange={(e) =>
                      updateList("payments", i, "brand", e.target.value)
                    }
                  />
                </label>
                <label>
                  Last 4 digits
                  <input
                    maxLength={4}
                    value={item.last4}
                    onChange={(e) =>
                      updateList("payments", i, "last4", e.target.value)
                    }
                  />
                </label>
                <label>
                  Expiry
                  <input
                    value={item.expiry}
                    onChange={(e) =>
                      updateList("payments", i, "expiry", e.target.value)
                    }
                  />
                </label>
              </div>
            ))}
            <Button
              variant="soft"
              className="wide-btn"
              onClick={() =>
                setDraft({
                  ...draft,
                  payments: [
                    ...draft.payments,
                    { brand: "Visa", last4: "", expiry: "" },
                  ],
                })
              }
            >
              <Icon name="plus" /> Add payment method
            </Button>
          </div>
        )}
        {section === "My Garage" && (
          <div className="editor-stack">
            {draft.garage.map((item, i) => (
              <div className="saved-item vehicle-card" key={i}>
                <div className="saved-item-head">
                  <b>
                    {item.brand} {item.model}
                  </b>
                  <button onClick={() => remove("garage", i)}>Remove</button>
                </div>
                {(["brand", "model", "plate", "year"] as const).map((field) => (
                  <label key={field}>
                    {field}
                    <input
                      value={item[field]}
                      onChange={(e) =>
                        updateList("garage", i, field, e.target.value)
                      }
                    />
                  </label>
                ))}
              </div>
            ))}
            <Button
              variant="soft"
              className="wide-btn"
              onClick={() =>
                setDraft({
                  ...draft,
                  garage: [
                    ...draft.garage,
                    { brand: "", model: "", plate: "", year: "" },
                  ],
                })
              }
            >
              <Icon name="plus" /> Add vehicle
            </Button>
          </div>
        )}
        {section === "Notifications" && (
          <div className="preference-toggles">
            {([
              ["reminders", "Appointment reminders", "24h and 2h before"],
              ["newWork", "My Pros updates", "New work and open slots"],
              ["promotions", "Offers & rewards", "Discounts and loyalty news"],
            ] as const).map(([key, title, text]) => (
              <label key={key}>
                <div>
                  <b>{title}</b>
                  <p>{text}</p>
                </div>
                <input
                  type="checkbox"
                  checked={draft.notifications[key]}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      notifications: {
                        ...draft.notifications,
                        [key]: e.target.checked,
                      },
                    })
                  }
                />
                <span />
              </label>
            ))}
          </div>
        )}
        {section === "Language" && (
          <div className="language-grid">
            {[
              ["EN", "English"],
              ["FR", "Français"],
              ["AR", "العربية"],
            ].map(([code, label]) => (
              <button
                className={draft.language === code ? "active" : ""}
                onClick={() => setDraft({ ...draft, language: code })}
                key={code}
              >
                <b>{code}</b>
                <span>{label}</span>
              </button>
            ))}
          </div>
        )}
        {section === "Help & support" && (
          <div className="support-options">
            <button>
              <b>Booking help</b>
              <span>Changes, cancellations and refunds</span>
              <Icon name="arrow" />
            </button>
            <button>
              <b>Payments</b>
              <span>Cards, deposits and gift balance</span>
              <Icon name="arrow" />
            </button>
            <button>
              <b>Chat with support</b>
              <span>Usually replies in a few minutes</span>
              <Icon name="arrow" />
            </button>
          </div>
        )}
        <div className="sheet-actions">
          <Button variant="soft" onClick={close}>
            Cancel
          </Button>
          <Button onClick={() => save(draft)}>Save changes</Button>
        </div>
      </div>
    </div>
  )
}

function Account({
  role,
  go,
  logout,
  authenticated,
  requestLogin,
  hasPro,
  switchPro,
  currentUser,
}: {
  role: "client" | "pro"
  go: (s: Screen) => void
  logout: () => void
  authenticated: boolean
  requestLogin: () => void
  hasPro: boolean
  switchPro: () => void
  currentUser?: AuthUser | null
}) {
  const client = role === "client"
  const [section, setSection] = useState("")
  const [saved, setSaved] = useState(false)
  const [data, setData] = useState<ClientData>(() => {
    const base = emptyClientData(
      currentUser?.fullName || "Leila Ben Salem",
      "",
      currentUser?.email || "",
    )
    try {
      const stored = JSON.parse(
        localStorage.getItem("ravoo-client-profile") || "null",
      )
      return stored ? { ...base, ...stored } : base
    } catch {
      return base
    }
  })
  const savePreference = (next: ClientData) => {
    setData(next)
    localStorage.setItem("ravoo-client-profile", JSON.stringify(next))
    setSection("")
    setSaved(true)
    setTimeout(() => setSaved(false), 1800)
  }
  const rows = [
    [
      "home",
      "Saved addresses",
      `${data.addresses.length} saved · ${data.addresses.map((x) => x.label).join(", ")}`,
    ],
    [
      "calendar",
      "Payment methods",
      data.payments.length
        ? `${data.payments[0].brand} ····${data.payments[0].last4}`
        : "Add a payment method",
    ],
    [
      "bell",
      "Notifications",
      `${Object.values(data.notifications).filter(Boolean).length} notification types enabled`,
    ],
    ["grid", "Language", data.language],
    ["user", "Help & support", "FAQs and contact us"],
  ]
  return (
    <div className="screen account-screen">
      <Top title="Profile" />
      <div className="account-hero">
        <img src={client ? photos.nails : photos.portrait} alt="Profile" />
        <div>
          <div className="profile-name">
            {currentUser?.fullName || (client ? data.name : "Your business")}
          </div>
          <p>{currentUser?.email || (client ? data.phone : "@sami.barber")}</p>
          {authenticated && (
            <span
              style={{
                fontSize: "9px",
                color: "#1d8a5d",
                fontWeight: 700,
                display: "inline-block",
                marginTop: "2px",
              }}
            >
              ● Connected with Supabase
            </span>
          )}
        </div>
        <Button variant="soft" onClick={() => setSection("Edit profile")}>
          Edit
        </Button>
      </div>
      {client && (
        <div className="join-pro">
          <div className="eyebrow">RAVOO FOR BUSINESS</div>
          <b>Are you a professional?</b>
          <p>Join Ravoo and get your own booking page.</p>
          <Button onClick={() => (hasPro ? switchPro() : go("proOnboarding"))}>
            {hasPro ? "Switch to Pro app" : "Create my pro profile"}
          </Button>
        </div>
      )}
      <div className="account-group">
        <div className="account-label">ACCOUNT & PREFERENCES</div>
        {rows.map(([icon, title, text]) => (
          <button key={title} onClick={() => setSection(title)}>
            <span>
              <Icon name={icon} />
            </span>
            <div>
              <b>{title}</b>
              <p>{text}</p>
            </div>
            <Icon name="arrow" />
          </button>
        ))}
      </div>
      <button
        className="logout-btn"
        onClick={authenticated ? logout : requestLogin}
      >
        {authenticated ? "Disconnect" : "Log in"}
      </button>
      <p className="app-version">Ravoo demo · Version 1.0</p>
      {section && (
        <ClientSettingsSheet
          section={section}
          data={data}
          close={() => setSection("")}
          save={savePreference}
        />
      )}
      {saved && <div className="toast">Changes saved successfully</div>}
      {!client && (
        <Button variant="ghost" onClick={() => go("dashboard")}>
          Back to dashboard
        </Button>
      )}
    </div>
  )
}

function SearchScreen({
  go,
  pros,
  services,
  workingHours,
  myProIds,
  onOpenPro,
}: {
  go: (s: Screen) => void
  pros: Pro[]
  services: Service[]
  workingHours: WorkingHours[]
  myProIds: string[]
  onOpenPro: (proId: string) => void
}) {
  const initialQuery = new URLSearchParams(window.location.search)
  const myProsOnly = initialQuery.get("scope") === "my-pros"
  const [mapView, setMapView] = useState(initialQuery.get("view") === "map")
  const [selectedPin, setSelectedPin] = useState(0)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [text, setText] = useState(initialQuery.get("q") || "")
  const [category, setCategory] = useState("All")
  const [todayOnly, setTodayOnly] = useState(false)
  const [nearby, setNearby] = useState(false)
  const [topRated, setTopRated] = useState(false)
  const [maxDistance, setMaxDistance] = useState(20)

  const todayName = weekDayName(today)

  const results = useMemo(
    () =>
      pros.map((pro) => {
        const proServices = services.filter((s) => s.pro_id === pro.id)
        const hours = workingHours.filter((w) => w.pro_id === pro.id)
        const todayHours = hours.find(
          (w) => w.day_name.toLowerCase() === todayName.toLowerCase(),
        )
        const availableToday =
          !pro.is_paused && Boolean(todayHours?.is_enabled)
        const distance = distanceKm(
          TUNIS_CENTER.lat,
          TUNIS_CENTER.lng,
          pro.latitude,
          pro.longitude,
        )
        return {
          id: pro.id,
          name: pro.business_name,
          type: pro.profession,
          place: pro.city,
          image: pro.cover_url || pro.avatar_url || photos.hero,
          avatar: pro.avatar_url || photos.portrait,
          rating: pro.rating,
          reviews: pro.review_count,
          price: proServices.length
            ? Math.min(...proServices.map((s) => s.price))
            : 0,
          distance,
          availableToday,
          searchable: [
            pro.business_name,
            pro.profession,
            pro.city,
            pro.address,
            ...proServices.map((s) => s.name),
          ]
            .join(" ")
            .toLowerCase(),
        }
      }),
    [pros, services, workingHours, todayName],
  )

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(results.map((r) => r.type)))],
    [results],
  )

  const filtered = results.filter((item) => {
    if (myProsOnly && !myProIds.includes(item.id)) return false
    if (text.trim() && !item.searchable.includes(text.trim().toLowerCase())) {
      return false
    }
    if (category !== "All" && item.type !== category) return false
    if (todayOnly && !item.availableToday) return false
    if (topRated && item.rating < 4.8) return false
    if (nearby && (item.distance === null || item.distance >= 3)) return false
    if (
      maxDistance < 20 &&
      (item.distance === null || item.distance > maxDistance)
    ) {
      return false
    }
    return true
  })
  const displayed = filtered
  const active = displayed[selectedPin] || displayed[0]
  const activeFilterCount =
    (category !== "All" ? 1 : 0) +
    (todayOnly ? 1 : 0) +
    (nearby ? 1 : 0) +
    (topRated ? 1 : 0) +
    (maxDistance < 20 ? 1 : 0)

  const toggleCategory = (value: string) => {
    setCategory(value)
    setSelectedPin(0)
  }
  const reset = () => {
    setCategory("All")
    setTodayOnly(false)
    setNearby(false)
    setTopRated(false)
    setMaxDistance(20)
    setSelectedPin(0)
  }
  const openPro = (proId: string) => {
    onOpenPro(proId)
    go("pro")
  }
  const priceLabel = (value: number) => (value > 0 ? `From ${value} DT` : "—")

  return (
    <div className="screen list-screen">
      <Top title={myProsOnly ? "My Pros" : "Search"} />
      {myProsOnly && (
        <div className="my-pros-note">
          <span>★</span>
          <div>
            <b>Your trusted professionals</b>
            <p>Pros you follow or have booked before.</p>
          </div>
        </div>
      )}
      <label className="search-box">
        <Icon name="search" />
        <input
          value={text}
          placeholder="Search service, pro or city"
          onChange={(e) => {
            setText(e.target.value)
            setSelectedPin(0)
          }}
          aria-label="Search service, pro or city"
        />
      </label>
      <div className="chips">
        <button
          className={filtersOpen || activeFilterCount > 0 ? "selected" : ""}
          onClick={() => setFiltersOpen(true)}
        >
          Filters{activeFilterCount > 0 ? ` · ${activeFilterCount}` : ""}
        </button>
        <button
          className={todayOnly ? "selected" : ""}
          onClick={() => {
            setTodayOnly(!todayOnly)
            setSelectedPin(0)
          }}
        >
          Available today
        </button>
        <button
          className={topRated ? "selected" : ""}
          onClick={() => {
            setTopRated(!topRated)
            setSelectedPin(0)
          }}
        >
          4.8+
        </button>
        <button
          className={nearby ? "selected" : ""}
          onClick={() => {
            setNearby(!nearby)
            setSelectedPin(0)
          }}
        >
          Nearby
        </button>
      </div>
      <div className="section-head">
        <b>
          {displayed.length} professional{displayed.length === 1 ? "" : "s"}
        </b>
        <button onClick={() => setMapView(!mapView)}>
          {mapView ? "List view" : "Map view"}
        </button>
      </div>
      {displayed.length === 0 && (
        <div className="empty-card">
          No professionals match these filters. Try clearing your search.
        </div>
      )}
      {!mapView && displayed.length > 0 && (
        <div className="result-list">
          {displayed.map((r) => (
            <button key={r.id} onClick={() => openPro(r.id)}>
              <img src={r.image} alt={r.name} />
              <div>
                <b>
                  {r.name} <span className="verified">✓</span>
                </b>
                <p>
                  {r.type} · {r.place}
                  {r.distance !== null ? ` · ${r.distance} km` : ""}
                </p>
                <Stars score={r.rating ? r.rating.toFixed(1) : "—"} />
              </div>
              <strong>{priceLabel(r.price)}</strong>
            </button>
          ))}
        </div>
      )}
      {mapView && displayed.length > 0 && (
        <div className="search-map">
          <div className="map-label">{active?.place || "Tunis"}</div>
          {displayed.map((r, i) => (
            <button
              className={`price-pin pin-${(i % 5) + 1} ${
                selectedPin === i ? "active" : ""
              }`}
              onClick={() => setSelectedPin(i)}
              key={r.id}
            >
              {r.price > 0 ? `${r.price} DT` : "—"}
            </button>
          ))}
          <button className="locate-button" aria-label="Center on my location">
            <Icon name="search" size={18} />
          </button>
          {active && (
            <div className="map-pro-card" onClick={() => openPro(active.id)}>
              <img src={active.image} alt={active.name} />
              <div>
                <b>
                  {active.name} <span className="verified">✓</span>
                </b>
                <p>
                  {active.type} · {active.place}
                </p>
                <Stars score={active.rating ? active.rating.toFixed(1) : "—"} />
              </div>
              <strong>{priceLabel(active.price)}</strong>
              <Icon name="arrow" />
            </div>
          )}
        </div>
      )}
      {filtersOpen && (
        <div className="sheet-backdrop" onClick={() => setFiltersOpen(false)}>
          <div
            className="login-sheet filter-sheet"
            onClick={(e) => e.stopPropagation()}
          >
            <i className="sheet-handle" />
            <div className="page-title">Filter professionals</div>
            <b>Category</b>
            <div className="filter-options">
              {categories.map((x) => (
                <button
                  className={category === x ? "active" : ""}
                  onClick={() => toggleCategory(x)}
                  key={x}
                >
                  {x}
                </button>
              ))}
            </div>
            <b>Distance · {maxDistance} km</b>
            <input
              type="range"
              min="1"
              max="20"
              value={maxDistance}
              onChange={(e) => {
                setMaxDistance(Number(e.target.value))
                setSelectedPin(0)
              }}
            />
            <label className="filter-check">
              <span>Minimum 4.8 rating</span>
              <input
                type="checkbox"
                checked={topRated}
                onChange={(e) => setTopRated(e.target.checked)}
              />
            </label>
            <label className="filter-check">
              <span>Available today</span>
              <input
                type="checkbox"
                checked={todayOnly}
                onChange={(e) => setTodayOnly(e.target.checked)}
              />
            </label>
            <label className="filter-check">
              <span>Within 3 km</span>
              <input
                type="checkbox"
                checked={nearby}
                onChange={(e) => setNearby(e.target.checked)}
              />
            </label>
            <div className="sheet-actions">
              <Button variant="soft" onClick={reset}>
                Reset
              </Button>
              <Button onClick={() => setFiltersOpen(false)}>
                Show {displayed.length} results
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function InspirationScreen({
  go,
  pros,
  portfolio,
  onOpenPro,
}: {
  go: (s: Screen) => void
  pros: Pro[]
  portfolio: PortfolioItem[]
  onOpenPro: (proId: string) => void
}) {
  const [album, setAlbum] = useState("All")
  const albums = ["All", ...Array.from(new Set(portfolio.map((p) => p.album)))]
  const feed = portfolio.filter(
    (item) => album === "All" || item.album === album,
  )
  const proFor = (item: PortfolioItem) =>
    pros.find((pro) => pro.id === item.pro_id)
  const open = (item: PortfolioItem) => {
    if (item.pro_id) onOpenPro(item.pro_id)
    go("pro")
  }
  return (
    <div className="screen list-screen">
      <Top title="Inspiration" />
      <div className="chips">
        {albums.map((x) => (
          <button
            className={album === x ? "selected" : ""}
            onClick={() => setAlbum(x)}
            key={x}
          >
            {x}
          </button>
        ))}
      </div>
      {feed.length === 0 && (
        <div className="empty-card">
          No published work yet. Pros can post from the portfolio screen.
        </div>
      )}
      <div className="social-feed">
        {feed.map((item) => {
          const pro = proFor(item)
          return (
            <article key={item.id}>
              <div>
                <img src={item.image} alt={item.caption || "Portfolio work"} />
                <Button onClick={() => open(item)}>Book this style</Button>
              </div>
              <b>
                {pro?.business_name || "Professional"}{" "}
                <span className="verified">✓</span>
              </b>
              <p>
                {item.caption || item.service}
                {item.price > 0 ? ` · ${item.price} DT` : ""}
              </p>
              <span>
                ♡ {item.saves} · Saved by {Math.max(1, item.saves)} people
              </span>
            </article>
          )
        })}
      </div>
    </div>
  )
}

function ProProfilePage({
  go,
  logout,
  switchClient,
  pro,
  services,
  saveServices,
  clientsCount,
  weeklyRevenue,
  occupancy,
  onSavePro,
}: {
  go: (s: Screen) => void
  logout: () => void
  switchClient: () => void
  pro: Pro | null
  services: Service[]
  saveServices: (services: Service[]) => void
  clientsCount: number
  weeklyRevenue: number
  occupancy: number
  onSavePro: (patch: Partial<Pro>) => Promise<boolean>
}) {
  const [edit, setEdit] = useState(false)
  const [section, setSection] = useState("")
  const [saved, setSaved] = useState(false)
  const identity = {
    name: pro?.business_name || "Your business",
    profession: pro?.profession || "Professional",
    address: pro?.address || "",
    city: pro?.city || "",
    bio: pro?.bio || "",
  }
  const [identityDraft, setIdentityDraft] = useState(identity)
  const saveSection = () => {
    setSection("")
    setSaved(true)
    setTimeout(() => setSaved(false), 1800)
  }
  const saveIdentity = async () => {
    const ok = await onSavePro({
      business_name: identityDraft.name,
      profession: identityDraft.profession,
      address: identityDraft.address,
      city: identityDraft.city,
      bio: identityDraft.bio,
    })
    setEdit(false)
    if (ok) saveSection()
  }
  return (
    <div className="screen pro-profile-page">
      <Top title="Pro profile" />
      <div className="identity-card">
        <div className="identity-photo">
          <img
            src={pro?.avatar_url || photos.portrait}
            alt={identity.name}
          />
          <button onClick={() => setSection("Change profile photo")}>
            <Icon name="plus" size={16} />
          </button>
        </div>
        <div>
          <div className="profile-name">
            {identity.name} <span className="verified">✓</span>
          </div>
          <b>
            {identity.profession} · {identity.city}
          </b>
          <p>
            {pro?.rating ? pro.rating.toFixed(1) : "—"} ★ ·{" "}
            {pro?.review_count || 0} reviews
          </p>
        </div>
        <Button
          variant="soft"
          onClick={() => {
            setIdentityDraft(identity)
            setEdit(true)
          }}
        >
          Edit
        </Button>
      </div>
      <div className="account-group">
        <div className="account-label">MY BUSINESS</div>
        <button onClick={() => go("clients")}>
          <span>
            <Icon name="user" />
          </span>
          <div>
            <b>Clients</b>
            <p>{clientsCount} clients · history and private notes</p>
          </div>
          <Icon name="arrow" />
        </button>
        <button onClick={() => go("finances")}>
          <span>
            <Icon name="chart" />
          </span>
          <div>
            <b>Earnings & payouts</b>
            <p>Revenue, expenses and CSV export</p>
          </div>
          <Icon name="arrow" />
        </button>
      </div>
      <div className="pro-stat-strip">
        <div>
          <b>{clientsCount}</b>
          <span>clients</span>
        </div>
        <div>
          <b>{weeklyRevenue} DT</b>
          <span>this week</span>
        </div>
        <div>
          <b>{occupancy}%</b>
          <span>occupancy</span>
        </div>
      </div>
      <div className="account-group">
        <div className="account-label">BUSINESS SETTINGS</div>
        {[
          "Shop info & photos",
          "Services & prices",
          "Booking notifications",
          "Language · EN",
          "Help & support",
        ].map((x) => (
          <button key={x} onClick={() => setSection(x)}>
            <span>
              <Icon name={x.includes("Language") ? "grid" : "grid"} />
            </span>
            <div>
              <b>{x}</b>
            </div>
            <Icon name="arrow" />
          </button>
        ))}
      </div>
      <Button className="wide-btn" variant="soft" onClick={switchClient}>
        Switch to Client app
      </Button>
      <button className="logout-btn" onClick={logout}>
        Log out
      </button>
      {saved && <div className="toast">Profile updated successfully</div>}
      {edit && (
        <div className="sheet-backdrop" onClick={() => setEdit(false)}>
          <div
            className="login-sheet account-editor"
            onClick={(e) => e.stopPropagation()}
          >
            <i className="sheet-handle" />
            <div className="page-title">Edit profile</div>
            <p>This is what clients see on your public page.</p>
            <div className="editor-stack">
              {([
                ["name", "Business name"],
                ["profession", "Profession"],
                ["address", "Address"],
                ["city", "City"],
                ["bio", "Bio"],
              ] as const).map(([key, label]) => (
                <label key={key}>
                  {label}
                  <input
                    value={identityDraft[key]}
                    onChange={(e) =>
                      setIdentityDraft({
                        ...identityDraft,
                        [key]: e.target.value,
                      })
                    }
                  />
                </label>
              ))}
            </div>
            <div className="sheet-actions">
              <Button variant="soft" onClick={() => setEdit(false)}>
                Cancel
              </Button>
              <Button onClick={saveIdentity}>Save changes</Button>
            </div>
          </div>
        </div>
      )}
      {section && section !== "Services & prices" && (
        <ProActionSheet
          title={section}
          fields={
            section.includes("Shop")
              ? ["Shop name", "Address", "Access notes", "Shop photos"]
              : section.includes("notification")
                ? [
                    "New booking alerts",
                    "Reminders",
                    "Marketing notifications",
                  ]
                : section.includes("Language")
                  ? ["Preferred language"]
                  : section.includes("photo")
                    ? ["Profile photo URL"]
                    : ["Question or issue"]
          }
          close={() => setSection("")}
          save={saveSection}
        />
      )}
      {section === "Services & prices" && (
        <ServicePricingSheet
          services={services}
          close={() => setSection("")}
          save={(next) => {
            saveServices(next)
            saveSection()
          }}
        />
      )}
    </div>
  )
}

function Home({
  go,
  requestAuth,
  clientName,
  pros,
  services,
  workingHours,
  onOpenPro,
}: {
  go: (s: Screen) => void
  requestAuth: (s: Screen) => void
  clientName: string
  pros: Pro[]
  services: Service[]
  workingHours: WorkingHours[]
  onOpenPro: (proId: string) => void
}) {
  const [category, setCategory] = useState("All")
  const [query, setQuery] = useState("")
  const todayName = weekDayName(today)
  const categories = useMemo(
    () => ["All", ...Array.from(new Set(pros.map((p) => p.profession)))],
    [pros],
  )
  const proMeta = (pro: Pro) => {
    const proServices = services.filter((s) => s.pro_id === pro.id)
    const hours = workingHours.find(
      (w) =>
        w.pro_id === pro.id &&
        w.day_name.toLowerCase() === todayName.toLowerCase(),
    )
    return {
      pro,
      image: pro.cover_url || pro.avatar_url || photos.hero,
      avatar: pro.avatar_url || photos.portrait,
      price: proServices.length
        ? Math.min(...proServices.map((s) => s.price))
        : 0,
      distance: distanceKm(
        TUNIS_CENTER.lat,
        TUNIS_CENTER.lng,
        pro.latitude,
        pro.longitude,
      ),
      available: !pro.is_paused && Boolean(hours?.is_enabled),
      start: hours?.start_time?.slice(0, 5) || "",
    }
  }
  const visible = pros
    .map(proMeta)
    .filter(
      (item) => category === "All" || item.pro.profession === category,
    )
  const featured = visible.find((item) => item.available) || visible[0]
  const featuredService = featured
    ? services
        .filter((s) => s.pro_id === featured.pro.id)
        .sort((a, b) => a.price - b.price)[0]
    : undefined
  const openSearch = (params: string) => {
    go("search")
    window.history.replaceState({}, "", `/search${params}`)
  }
  const openPro = (proId: string) => {
    onOpenPro(proId)
    go("pro")
  }
  return (
    <div className="screen home-screen">
      <div className="home-head">
        <div>
          <div className="eyebrow">GOOD MORNING</div>
          <div className="greeting">
            Ready for a refresh{clientName ? `, ${clientName.split(" ")[0]}` : ""}?
          </div>
        </div>
        <Button variant="soft" className="icon-btn notification">
          <Icon name="bell" />
          <i />
        </Button>
      </div>
      <button className="pro-banner" onClick={() => go("proOnboarding")}>
        <span>
          <b>Showcase your work</b>
          <small>
            Hairdresser, nail artist, mechanic? Get booked on Ravoo.
          </small>
        </span>
        <Icon name="arrow" />
      </button>
      <label className="search-box">
        <Icon name="search" />
        <input
          value={query}
          placeholder="Search a pro, salon or service"
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              openSearch(query.trim() ? `?q=${encodeURIComponent(query.trim())}` : "")
            }
          }}
          aria-label="Search a pro, salon or service"
        />
        <kbd>⌘K</kbd>
      </label>
      <section>
        <div className="section-head">
          <div>
            <b>My Pros</b>
            <span className="star">★</span>
          </div>
          <button onClick={() => openSearch("?scope=my-pros")}>See all</button>
        </div>
        <div className="stories">
          {pros.slice(0, 8).map((pro, i) => (
            <button
              className="story"
              key={pro.id}
              onClick={() => openPro(pro.id)}
            >
              <span className="story-ring">
                <img
                  src={pro.avatar_url || photos.portrait}
                  alt={`${pro.business_name}, professional`}
                />
                {!pro.is_paused && i < 3 && <i />}
              </span>
              <small>{pro.business_name.split(" ")[0]}</small>
            </button>
          ))}
        </div>
      </section>
      {featured && featuredService && (
        <section className="rebook-card">
          <div>
            <div className="eyebrow light">YOUR USUAL</div>
            <div className="rebook-title">
              {featuredService.name} with{" "}
              {featured.pro.business_name.split(" ")[0]}
            </div>
            <div className="muted-light">
              {featuredService.duration} · {featuredService.price} DT
              {featured.distance !== null
                ? ` · ${featured.distance} km away`
                : ""}
            </div>
          </div>
          <Button
            variant="dark"
            onClick={() => {
              onOpenPro(featured.pro.id)
              requestAuth("booking")
            }}
          >
            Pick a time <Icon name="arrow" size={18} />
          </Button>
          <img src={photos.cut} alt="Fresh barber haircut" />
        </section>
      )}
      <div className="chips">
        {categories.map((x) => (
          <button
            className={category === x ? "selected" : ""}
            onClick={() => setCategory(x)}
            key={x}
          >
            {x}
          </button>
        ))}
      </div>
      <section>
        <div className="section-head">
          <b>Available today near you</b>
          <button onClick={() => openSearch("?view=map")}>View map</button>
        </div>
        {visible.length === 0 && (
          <div className="empty-card">
            No professionals in this category yet.
          </div>
        )}
        <div className="pro-row">
          {visible.slice(0, 6).map((item) => (
            <button
              className="pro-card"
              key={item.pro.id}
              onClick={() => openPro(item.pro.id)}
            >
              <div className="pro-image">
                <img src={item.image} alt={item.pro.business_name} />
                <span className="slot mint">
                  {item.available && item.start
                    ? `Today ${to12h(item.start)}`
                    : item.pro.is_paused
                      ? "Paused"
                      : "Closed today"}
                </span>
                <button className="heart" aria-label="Save professional">
                  <Icon name="heart" size={19} />
                </button>
              </div>
              <div className="pro-card-body">
                <div>
                  <b>
                    {item.pro.business_name} <span className="verified">✓</span>
                  </b>
                  <p>
                    {item.pro.profession} · {item.pro.city}
                  </p>
                </div>
                <Stars
                  score={item.pro.rating ? item.pro.rating.toFixed(1) : "—"}
                />
                <div className="meta">
                  <span>
                    {item.distance !== null
                      ? `${item.distance} km`
                      : item.pro.city}
                  </span>
                  <b>
                    {item.price > 0 ? `From ${item.price} DT` : "—"}
                  </b>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}

function ProProfile({
  go,
  requestAuth,
  pro,
  services,
  portfolio,
  reviews,
  workingHours,
}: {
  go: (s: Screen) => void
  requestAuth: (s: Screen) => void
  pro: Pro | null
  services: Service[]
  portfolio: PortfolioItem[]
  reviews: Review[]
  workingHours: WorkingHours[]
}) {
  const [tab, setTab] = useState("Portfolio")
  const [album, setAlbum] = useState("All")
  const [locationOpen, setLocationOpen] = useState(false)

  if (!pro) {
    return (
      <div className="screen profile-screen">
        <Top title="Professional" back={() => go("home")} />
        <div className="empty-card" style={{ margin: 20 }}>
          This professional is not available right now.
        </div>
      </div>
    )
  }

  const minPrice = services.length
    ? Math.min(...services.map((s) => s.price))
    : 0
  const distance = distanceKm(
    TUNIS_CENTER.lat,
    TUNIS_CENTER.lng,
    pro.latitude,
    pro.longitude,
  )
  const todayName = weekDayName(today)
  const todayHours = workingHours.find(
    (w) => w.day_name.toLowerCase() === todayName.toLowerCase(),
  )
  const availableText =
    pro.is_paused
      ? "Bookings paused"
      : todayHours?.is_enabled
        ? `Today, ${to12h(todayHours.start_time.slice(0, 5))}`
        : "Closed today"
  const albums = ["All", ...Array.from(new Set(portfolio.map((p) => p.album)))]
  const works = portfolio.filter(
    (item) => album === "All" || item.album === album,
  )
  const enabledDays = workingHours.filter((w) => w.is_enabled)
  const directionsQuery = encodeURIComponent(
    `${pro.address}, ${pro.city}`,
  )

  return (
    <div className="screen profile-screen">
      <div className="cover">
        <img
          src={pro.cover_url || photos.hero}
          alt={`${pro.business_name} cover`}
        />
        <button className="floating back" onClick={() => go("home")}>
          <Icon name="back" />
        </button>
        <button
          className="floating favorite"
          onClick={() => requestAuth("pro")}
        >
          <Icon name="heart" />
        </button>
      </div>
      <div className="profile-content">
        <div className="profile-id">
          <img
            src={pro.avatar_url || photos.portrait}
            alt={pro.business_name}
          />
          <div>
            <div className="profile-name">
              {pro.business_name} <span className="verified">✓</span>
            </div>
            <p>
              @{pro.slug} · {pro.profession}
            </p>
          </div>
          <Button variant="soft" onClick={() => requestAuth("pro")}>
            Follow
          </Button>
        </div>
        <div className="profile-stats">
          <div>
            <b>{pro.rating ? pro.rating.toFixed(1) : "—"}</b>
            <span>{pro.review_count || 0} reviews</span>
          </div>
          <div>
            <b>{services.length}</b>
            <span>services</span>
          </div>
          <div>
            <b>{portfolio.length}</b>
            <span>works</span>
          </div>
        </div>
        <div className="quick-info">
          <div>
            <span className="dot" />
            <p>Next available</p>
            <b>{availableText}</b>
          </div>
          <div>
            <p>Distance</p>
            <b>{distance !== null ? `${distance} km` : pro.city}</b>
          </div>
          <div>
            <p>From</p>
            <b>{minPrice > 0 ? `${minPrice} DT` : "—"}</b>
          </div>
        </div>
        <div className={`profile-location ${locationOpen ? "expanded" : ""}`}>
          <div className="mini-map">
            <span className="location-pin">
              {pro.business_name.charAt(0).toUpperCase()}
            </span>
          </div>
          <div>
            <small>LOCATION</small>
            <b>{pro.address}</b>
            <p>
              {pro.city}
              {distance !== null ? ` · ${distance} km away` : ""}
            </p>
          </div>
          <button onClick={() => setLocationOpen(!locationOpen)}>
            {locationOpen ? "Close" : "View map"}
          </button>
          {locationOpen && (
            <Button
              variant="soft"
              onClick={() =>
                window.open(
                  `https://www.google.com/maps/search/?api=1&query=${directionsQuery}`,
                  "_blank",
                )
              }
            >
              Get directions
            </Button>
          )}
        </div>
        <div className="tabs">
          {["Portfolio", "Services", "Reviews", "About"].map((x) => (
            <button
              onClick={() => setTab(x)}
              className={tab === x ? "active" : ""}
              key={x}
            >
              {x}
            </button>
          ))}
        </div>
        {tab === "Portfolio" && (
          <>
            <div className="album-chips">
              {albums.map((x) => (
                <button
                  className={album === x ? "active" : ""}
                  onClick={() => setAlbum(x)}
                  key={x}
                >
                  {x}
                </button>
              ))}
            </div>
            {works.length === 0 && (
              <div className="empty-card">No published work yet.</div>
            )}
            <div className="portfolio-grid">
              {works.map((item, i) => (
                <button
                  className={i % 3 === 0 ? "tall" : i % 3 === 1 ? "wide" : ""}
                  key={item.id}
                  onClick={() => requestAuth("booking")}
                >
                  <img src={item.image} alt={item.caption || item.service} />
                  {i === 0 && <span>Book this style</span>}
                </button>
              ))}
            </div>
          </>
        )}
        {tab === "Services" && (
          <div className="service-list">
            {services.length === 0 && (
              <div className="empty-card">No services published yet.</div>
            )}
            {services.map((s) => (
              <div className="service" key={s.id || s.name}>
                <div>
                  <b>{s.name}</b>
                  <p>{s.duration}</p>
                </div>
                <b>{s.price} DT</b>
                <Button
                  variant="soft"
                  onClick={() => requestAuth("booking")}
                >
                  Add
                </Button>
              </div>
            ))}
          </div>
        )}
        {tab === "Reviews" && (
          <div className="review">
            <div className="big-score">
              {pro.rating ? pro.rating.toFixed(1) : "—"}
            </div>
            <div>
              <Stars
                score={pro.rating ? pro.rating.toFixed(1) : "—"}
              />
              <b>{pro.review_count || 0} reviews</b>
              <p>
                {reviews.length > 0
                  ? `${reviews.length} written review${reviews.length === 1 ? "" : "s"} on Ravoo`
                  : "No written reviews yet."}
              </p>
            </div>
            {reviews.slice(0, 3).map((review) => (
              <blockquote key={review.id}>
                “{review.comment}”
                <span>— {review.client_name}</span>
              </blockquote>
            ))}
          </div>
        )}
        {tab === "About" && (
          <div className="about">
            <b>{pro.bio || "Craft, care, and work that grows out beautifully."}</b>
            <p>{pro.profession}</p>
            <p>
              {pro.address}, {pro.city}
            </p>
            {enabledDays.length === 0 ? (
              <p>No working hours published yet.</p>
            ) : (
              enabledDays.map((day) => (
                <p key={day.day_of_week}>
                  {day.day_name} · {to12h(day.start_time.slice(0, 5))}–
                  {to12h(day.end_time.slice(0, 5))}
                </p>
              ))
            )}
            <div className="map-fake">
              {pro.city}
              {distance !== null && <span>{distance} km away</span>}
            </div>
          </div>
        )}
      </div>
      <div className="sticky-book">
        <div>
          <small>From</small>
          <b>{minPrice > 0 ? `${minPrice} DT` : "—"}</b>
        </div>
        <Button onClick={() => requestAuth("booking")}>
          Book now <Icon name="arrow" />
        </Button>
      </div>
    </div>
  )
}

type BookingDraft = {
  service: string
  serviceId?: string
  price: number
  day: string
  time: string
  duration: string
}

function Booking({
  go,
  pro,
  services,
  appointments,
  workingHours,
  onConfirm,
}: {
  go: (s: Screen) => void
  pro: Pro | null
  services: Service[]
  appointments: Appt[]
  workingHours: WorkingHours[]
  onConfirm: (booking: BookingDraft) => void
}) {
  const [step, setStep] = useState(1)
  const [service, setService] = useState(services[0]?.name || "")
  const [day, setDay] = useState(today)
  const [time, setTime] = useState("")
  const selected = services.find((item) => item.name === service) ||
    services[0] || {
      name: "Service",
      duration: "30 min",
      duration_minutes: 30,
      price: 0,
    }
  const dayOptions = useMemo(
    () => Array.from({ length: 7 }, (_, i) => dayLabel(addDays(new Date(), i))),
    [],
  )

  const slotsFor = (label: string) => {
    if (!pro) return []
    const name = weekDayName(label)
    const hours = workingHours.find(
      (w) =>
        w.pro_id === pro.id &&
        w.day_name.toLowerCase() === name.toLowerCase(),
    )
    if (!hours?.is_enabled) return []
    const stepMinutes =
      selected.duration_minutes ||
      Number.parseInt(selected.duration, 10) ||
      45
    const taken = new Set(
      appointments
        .filter((a) => a.day === label && a.status !== "Cancelled")
        .map((a) => a.time.slice(0, 5)),
    )
    const now = new Date()
    const nowMinutes = now.getHours() * 60 + now.getMinutes()
    return buildSlots(hours.start_time, hours.end_time, stepMinutes).filter(
      (slot) => {
        if (taken.has(slot)) return false
        if (label === today) {
          const [h, m] = slot.split(":").map(Number)
          if (h * 60 + m < nowMinutes + 30) return false
        }
        return true
      },
    )
  }

  useEffect(() => {
    if (services.length > 0 && !services.some((s) => s.name === service)) {
      setService(services[0].name)
      setTime("")
    }
  }, [services, service])

  useEffect(() => {
    if (step !== 2) return
    if (slotsFor(day).length === 0) {
      const next = dayOptions.find((d) => slotsFor(d).length > 0)
      if (next && next !== day) {
        setDay(next)
        return
      }
    }
    const list = slotsFor(day)
    if (list.length > 0 && !list.includes(time)) setTime(list[0])
  }, [step, day, time, services, appointments, workingHours])

  const timeSlots = slotsFor(day)

  return (
    <div className="screen booking-screen">
      <Top
        title={`Book with ${pro?.business_name.split(" ")[0] || "pro"}`}
        back={() => (step > 1 ? setStep(step - 1) : go("pro"))}
      />
      <div className="progress">
        <span style={{ width: `${step * 33.33}%` }} />
      </div>
      <div className="booking-body">
        <div className="eyebrow">STEP {step} OF 3</div>
        {step === 1 && (
          <>
            <div className="page-title">Choose your service</div>
            <p className="subtitle">You can select more than one.</p>
            {services.length === 0 && (
              <div className="empty-card">
                This professional has not published services yet.
              </div>
            )}
            <div className="service-list selectable">
              {services.map((s) => (
                <button
                  onClick={() => {
                    setService(s.name)
                    setTime("")
                  }}
                  className={`service ${service === s.name ? "chosen" : ""}`}
                  key={s.id || s.name}
                >
                  <span className="radio" />
                  <div>
                    <b>{s.name}</b>
                    <p>{s.duration}</p>
                  </div>
                  <b>{s.price} DT</b>
                </button>
              ))}
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <div className="page-title">Pick a date & time</div>
            <p className="subtitle">
              {timeSlots.length > 0
                ? `${timeSlots.length} open slot${timeSlots.length === 1 ? "" : "s"} on ${day}`
                : "No open slots this week. Try another day."}
            </p>
            <div className="date-strip">
              {dayOptions.map((d) => {
                const [weekday, number] = d.split(" ")
                const hasSlots = slotsFor(d).length > 0
                return (
                  <button
                    className={day === d ? "active" : ""}
                    onClick={() => {
                      setDay(d)
                      setTime("")
                    }}
                    key={d}
                    disabled={!hasSlots}
                  >
                    <small>{weekday.toUpperCase()}</small>
                    <b>{number}</b>
                    {hasSlots && <i />}
                  </button>
                )
              })}
            </div>
            <div className="time-label">
              <b>{day}</b>
              <span>{timeSlots.length} slots</span>
            </div>
            <div className="times">
              {timeSlots.length === 0 && (
                <div className="empty-card" style={{ width: "100%" }}>
                  Closed or fully booked. Pick another day.
                </div>
              )}
              {timeSlots.map((x) => (
                <button
                  className={time === x ? "active" : ""}
                  onClick={() => setTime(x)}
                  key={x}
                >
                  {to12h(x)}
                </button>
              ))}
            </div>
          </>
        )}
        {step === 3 && (
          <>
            <div className="page-title">Review & confirm</div>
            <p className="subtitle">You’re almost set.</p>
            <div className="summary-card">
              <div className="summary-pro">
                <img
                  src={pro?.avatar_url || photos.portrait}
                  alt={pro?.business_name || "Professional"}
                />
                <div>
                  <b>
                    {pro?.business_name || "Professional"}{" "}
                    <span className="verified">✓</span>
                  </b>
                  <p>{pro?.address}</p>
                </div>
              </div>
              <div className="summary-line">
                <span>{selected.name}</span>
                <b>{selected.price} DT</b>
              </div>
              <div className="summary-line">
                <span>{formatLongDate(day)}</span>
                <b>{time ? to12h(time) : "Pick a time"}</b>
              </div>
              <div className="summary-line total">
                <span>Total · {selected.duration}</span>
                <b>{selected.price} DT</b>
              </div>
            </div>
            <div className="payment">
              <b>Payment</b>
              <button>
                <span className="radio checked" />
                Pay at the salon <small>Recommended</small>
              </button>
              <button>
                <span className="radio" />
                Pay 20% deposit
              </button>
            </div>
            <label className="note">
              <b>Add a note or inspiration photo</b>
              <textarea placeholder="Anything your pro should know?" />
            </label>
            <p className="policy">
              Free cancellation up to 12 hours before your appointment.
            </p>
          </>
        )}
      </div>
      <div className="booking-footer">
        <div>
          <small>Total</small>
          <b>{selected.price} DT</b>
          <span> · {selected.duration}</span>
        </div>
        <Button
          onClick={() => {
            if (step < 3) {
              if (step === 1 && services.length === 0) return
              if (step === 2 && !time) return
              return setStep(step + 1)
            }
            if (!pro || !time) return
            onConfirm({
              service: selected.name,
              serviceId: selected.id,
              price: selected.price,
              day,
              time,
              duration: selected.duration,
            })
          }}
        >
          {step === 3 ? "Confirm booking" : "Continue"} <Icon name="arrow" />
        </Button>
      </div>
    </div>
  )
}

function Success({
  go,
  booking,
  pro,
  clientName,
}: {
  go: (s: Screen) => void
  booking: BookingDraft | null
  pro: Pro | null
  clientName: string
}) {
  return (
    <div className="screen success-screen">
      <div className="success-art">
        <i />
        <div className="check-circle">
          <Icon name="check" size={42} />
        </div>
      </div>
      <div className="eyebrow">BOOKING CONFIRMED</div>
      <div className="page-title">
        You’re all set{clientName ? `, ${clientName.split(" ")[0]}` : ""}!
      </div>
      <p>
        {pro?.business_name || "Your professional"} is expecting you
        {booking ? ` on ${formatLongDate(booking.day)}` : ""}.
      </p>
      {booking && (
        <div className="ticket">
          <div>
            <img
              src={pro?.avatar_url || photos.portrait}
              alt={pro?.business_name || "Professional"}
            />
            <div>
              <b>{booking.service}</b>
              <p>with {pro?.business_name || "your professional"}</p>
            </div>
          </div>
          <div className="ticket-details">
            <span>
              <small>DATE</small>
              <b>{formatLongDate(booking.day)}</b>
            </span>
            <span>
              <small>TIME</small>
              <b>{to12h(booking.time)}</b>
            </span>
            <span>
              <small>TOTAL</small>
              <b>{booking.price} DT</b>
            </span>
          </div>
        </div>
      )}
      <Button onClick={() => go("appointments")}>View my appointments</Button>
      <Button variant="soft">Add to calendar</Button>
      <button className="text-btn">Get directions</button>
    </div>
  )
}

function Appointments({
  go,
  appts,
}: {
  go: (s: Screen) => void
  appts: Appt[]
}) {
  const [tab, setTab] = useState<"upcoming" | "past" | "cancelled">("upcoming")
  const filtered = appts.filter((a) => {
    if (a.kind === "block") return false
    if (tab === "upcoming")
      return ["Pending", "Confirmed", "In progress"].includes(a.status)
    if (tab === "past") return a.status === "Done"
    return ["Cancelled", "No-show"].includes(a.status)
  })

  return (
    <div className="screen appointments">
      <Top
        title="Appointments"
        action={
          <Button
            variant="soft"
            className="icon-btn"
            onClick={() => go("search")}
          >
            <Icon name="plus" />
          </Button>
        }
      />
      <div className="tabs">
        <button
          className={tab === "upcoming" ? "active" : ""}
          onClick={() => setTab("upcoming")}
        >
          Upcoming (
          {
            appts.filter(
              (a) =>
                !a.kind &&
                ["Pending", "Confirmed", "In progress"].includes(a.status),
            ).length
          }
          )
        </button>
        <button
          className={tab === "past" ? "active" : ""}
          onClick={() => setTab("past")}
        >
          Past
        </button>
        <button
          className={tab === "cancelled" ? "active" : ""}
          onClick={() => setTab("cancelled")}
        >
          Cancelled
        </button>
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: "center", padding: "50px 20px" }}>
          <div style={{ fontSize: "36px", marginBottom: "10px" }}>📅</div>
          <b style={{ fontSize: "15px", display: "block" }}>
            No {tab} appointments
          </b>
          <p
            style={{
              fontSize: "11px",
              color: "var(--muted)",
              margin: "6px 0 18px",
            }}
          >
            {tab === "upcoming"
              ? "You have no upcoming appointments. Find a pro and book a slot!"
              : `No appointments found in ${tab}.`}
          </p>
          <Button onClick={() => go("search")}>Explore professionals</Button>
        </div>
      ) : (
        filtered.map((appt) => (
          <div className="appt-card" key={appt.id}>
            <div className="appt-date">
              <b>{appt.day.split(" ")[1] || "18"}</b>
              <span>{appt.day.split(" ")[0]?.toUpperCase() || "JUN"}</span>
            </div>
            <div className="appt-main">
              <span className="status">{appt.status.toUpperCase()}</span>
              <b>{appt.service}</b>
              <p>
                {appt.day} · {appt.time} · {appt.price} DT
              </p>
              <div>
                <Button variant="soft">Directions</Button>
                <Button variant="ghost">Message</Button>
              </div>
            </div>
          </div>
        ))
      )}

      {tab === "upcoming" && filtered.length > 0 && (
        <div className="late">
          <Icon name="clock" />
          <div>
            <b>Running late?</b>
            <p>Let your professional know with one tap.</p>
          </div>
          <Button variant="soft">Notify</Button>
        </div>
      )}
      <Button variant="ghost" onClick={() => go("home")}>
        Back to home
      </Button>
    </div>
  )
}

type ProScreenProps = {
  go: (s: Screen) => void
  store: ProStore
}

const statusSteps: ApptStatus[] = [
  "Pending",
  "Confirmed",
  "In progress",
  "Done",
]
const statusFlow: Partial<Record<ApptStatus, [ApptStatus, string]>> = {
  Pending: ["Confirmed", "Accept booking"],
  Confirmed: ["In progress", "Start appointment"],
  "In progress": ["Done", "Mark as done"],
}
const byTime = (a: Appt, b: Appt) => a.time.localeCompare(b.time)
const earning = (list: Appt[]) =>
  list
    .filter(
      (a) => !a.kind && !["Pending", "Cancelled", "No-show"].includes(a.status),
    )
    .reduce((sum, a) => sum + a.price, 0)

function StatusBadge({ status }: { status: ApptStatus }) {
  return (
    <span
      className={`status-badge status-${status.toLowerCase().replace(/\s/g, "-")}`}
    >
      {status}
    </span>
  )
}

function useToast() {
  const [toast, setToast] = useState("")
  const show = (message: string) => {
    setToast(message)
    setTimeout(() => setToast(""), 1800)
  }
  return [toast, show] as const
}

function BookingForm({
  initial,
  mode,
  services,
  clients,
  close,
  save,
}: {
  initial: Appt
  mode: "booking" | "block"
  services: Service[]
  clients: string[]
  close: () => void
  save: (appt: Appt) => void
}) {
  const [draft, setDraft] = useState<Appt>(initial)
  const block = mode === "block"
  const valid = Boolean(
    draft.time && (block || (draft.client.trim() && draft.service)),
  )
  return (
    <div className="sheet-backdrop" onClick={close}>
      <div
        className="login-sheet account-editor"
        onClick={(e) => e.stopPropagation()}
      >
        <i className="sheet-handle" />
        <div className="page-title">
          {block
            ? "Block time"
            : initial.client
              ? "Edit booking"
              : "Add booking"}
        </div>
        <p>
          {block
            ? "Blocked slots are hidden from clients."
            : "Walk-in or phone booking. It appears instantly in your agenda."}
        </p>
        <div className="editor-stack">
          {!block && (
            <label>
              Client
              <input
                list="pro-clients"
                value={draft.client}
                placeholder="Client name"
                onChange={(e) => setDraft({ ...draft, client: e.target.value })}
              />
              <datalist id="pro-clients">
                {clients.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </label>
          )}
          {block ? (
            <label>
              Reason
              <input
                value={draft.service}
                placeholder="Lunch, errand, training..."
                onChange={(e) =>
                  setDraft({ ...draft, service: e.target.value })
                }
              />
            </label>
          ) : (
            <label>
              Service
              <select
                value={draft.service}
                onChange={(e) => {
                  const s = services.find((x) => x.name === e.target.value)
                  setDraft({
                    ...draft,
                    service: e.target.value,
                    price: s?.price ?? draft.price,
                  })
                }}
              >
                {services.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.name} · {s.duration} · {s.price} DT
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="form-row">
            <label>
              Day
              <select
                value={draft.day}
                onChange={(e) => setDraft({ ...draft, day: e.target.value })}
              >
                {weekDays.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </label>
            <label>
              Time
              <input
                type="time"
                value={draft.time}
                onChange={(e) => setDraft({ ...draft, time: e.target.value })}
              />
            </label>
          </div>
          {!block && (
            <label>
              Private note
              <input
                value={draft.note || ""}
                placeholder="Allergies, preferences..."
                onChange={(e) => setDraft({ ...draft, note: e.target.value })}
              />
            </label>
          )}
        </div>
        <div className="sheet-actions">
          <Button variant="soft" onClick={close}>
            Cancel
          </Button>
          <Button
            variant={valid ? "primary" : "soft"}
            onClick={() => valid && save(draft)}
          >
            {block ? "Block slot" : "Save booking"}
          </Button>
        </div>
      </div>
    </div>
  )
}

function ApptSheet({
  appt,
  close,
  update,
  edit,
}: {
  appt: Appt
  close: () => void
  update: (appt: Appt, message: string) => void
  edit: () => void
}) {
  const block = appt.kind === "block"
  const open = !["Done", "No-show", "Cancelled"].includes(appt.status)
  const next = statusFlow[appt.status]
  const stepIndex = statusSteps.indexOf(appt.status)
  return (
    <div className="sheet-backdrop" onClick={close}>
      <div
        className="login-sheet account-editor"
        onClick={(e) => e.stopPropagation()}
      >
        <i className="sheet-handle" />
        <div className="appt-sheet-head">
          <div className="appt-avatar">{block ? "–" : appt.client[0]}</div>
          <div>
            <div className="page-title">
              {block ? "Blocked time" : appt.client}
            </div>
            <p>{appt.service}</p>
          </div>
          <StatusBadge status={appt.status} />
        </div>
        <div className="appt-facts">
          <div>
            <small>DAY</small>
            <b>{appt.day}</b>
          </div>
          <div>
            <small>TIME</small>
            <b>{appt.time}</b>
          </div>
          <div>
            <small>PRICE</small>
            <b>{block ? "–" : `${appt.price} DT`}</b>
          </div>
        </div>
        {appt.note && (
          <div className="appt-note">
            <b>Private note</b>
            <p>{appt.note}</p>
          </div>
        )}
        {!block && (
          <div className="status-steps">
            {statusSteps.map((s, i) => (
              <span className={stepIndex >= i ? "done" : ""} key={s}>
                <i />
                {s}
              </span>
            ))}
          </div>
        )}
        {open && next && !block && (
          <Button
            className="wide-btn"
            onClick={() =>
              update(
                { ...appt, status: next[0] },
                `${appt.client} · ${next[0]}`,
              )
            }
          >
            {next[1]}
          </Button>
        )}
        {open ? (
          <div className="sheet-actions">
            <Button variant="soft" onClick={edit}>
              Reschedule
            </Button>
            {!block && appt.status !== "Pending" && (
              <Button
                variant="soft"
                onClick={() =>
                  update({ ...appt, status: "No-show" }, "Marked as no-show")
                }
              >
                No-show
              </Button>
            )}
            <Button
              variant="soft"
              className="danger-btn"
              onClick={() =>
                update(
                  { ...appt, status: "Cancelled" },
                  block
                    ? "Slot unblocked"
                    : appt.status === "Pending"
                      ? "Request declined"
                      : "Booking cancelled",
                )
              }
            >
              {block
                ? "Unblock"
                : appt.status === "Pending"
                  ? "Decline"
                  : "Cancel"}
            </Button>
          </div>
        ) : (
          <Button variant="soft" className="wide-btn" onClick={close}>
            Close
          </Button>
        )}
      </div>
    </div>
  )
}

function useApptUI(store: ProStore) {
  const [toast, show] = useToast()
  const [form, setForm] = useState<{
    appt: Appt
    mode: "booking" | "block"
  } | null>(null)
  const [detail, setDetail] = useState<Appt | null>(null)
  const clients = [
    ...new Set([
      ...store.clients.map((c) => c.name),
      ...store.appts.filter((a) => !a.kind).map((a) => a.client),
    ]),
  ]
  const openNew = (
    day = today,
    mode: "booking" | "block" = "booking",
    client = "",
  ) => {
    const first = store.services[0]
    setForm({
      mode,
      appt: {
        id: `temp-${Date.now()}`,
        pro_id: store.proId,
        client: mode === "block" ? "Blocked" : client,
        service: mode === "block" ? "Personal time" : first?.name || "",
        service_id: mode === "block" ? undefined : first?.id,
        day,
        time: "14:00",
        price: mode === "block" ? 0 : first?.price || 0,
        status: "Confirmed",
        kind: mode === "block" ? "block" : undefined,
      },
    })
  }
  const ui = (
    <>
      {form && (
        <BookingForm
          initial={form.appt}
          mode={form.mode}
          services={store.services}
          clients={clients}
          close={() => setForm(null)}
          save={(appt) => {
            store.upsert(appt)
            setForm(null)
            setDetail(null)
            show(
              form.mode === "block"
                ? "Time blocked"
                : "Booking saved to agenda",
            )
          }}
        />
      )}
      {detail && !form && (
        <ApptSheet
          appt={detail}
          close={() => setDetail(null)}
          update={(appt, message) => {
            store.upsert(appt)
            setDetail(appt.status === "Cancelled" ? null : appt)
            show(message)
          }}
          edit={() =>
            setForm({
              appt: detail,
              mode: detail.kind === "block" ? "block" : "booking",
            })
          }
        />
      )}
      {toast && <div className="toast">{toast}</div>}
    </>
  )
  return { ui, show, openNew, openDetail: setDetail }
}

type ApptRowProps = {
  appt: Appt
  onClick: () => void
}

function ApptRow({ appt, onClick }: ApptRowProps) {
  return (
    <button
      className={`appt-row ${appt.kind === "block" ? "is-block" : ""}`}
      onClick={onClick}
    >
      <time>{appt.time}</time>
      <i className={`dot-${appt.status.toLowerCase().replace(/\s/g, "-")}`} />
      <div>
        <b>{appt.kind === "block" ? appt.service : appt.client}</b>
        <span>
          {appt.kind === "block"
            ? "Blocked"
            : `${appt.service} · ${appt.price} DT`}
        </span>
      </div>
      {appt.kind !== "block" && <StatusBadge status={appt.status} />}
    </button>
  )
}

function ProDashboard({
  go,
  store,
  pro,
}: {
  go: (s: Screen) => void
  store: ProStore
  pro: Pro | null
}) {
  const { ui, show, openNew, openDetail } = useApptUI(store)
  const live = store.appts.filter((a) => a.status !== "Cancelled")
  const todayList = live.filter((a) => a.day === today).sort(byTime)
  const requests = store.appts
    .filter((a) => a.status === "Pending")
    .sort(byTime)
  const perDay = weekDays.map((d) => earning(live.filter((a) => a.day === d)))
  const max = Math.max(...perDay, 1)
  const todayIndex = Math.max(0, weekDays.indexOf(today))
  const booked = live.filter((a) => !a.kind && a.status !== "Pending").length
  const occupancy = Math.min(99, Math.round((booked / weeklyCapacity) * 100))
  return (
    <div className="screen pro-dashboard">
      <div className="home-head">
        <div>
          <div className="eyebrow">{formatLongDate(today).toUpperCase()}</div>
          <div className="greeting">
            Hi {pro?.business_name.split(" ")[0] || "there"} ✂️
          </div>
        </div>
        <button className="avatar-button" onClick={() => go("proProfile")}>
          <img
            className="mini-avatar"
            src={pro?.avatar_url || photos.portrait}
            alt="Open profile"
          />
        </button>
      </div>
      <div className="earn-card">
        <div>
          <p>Today</p>
          <b>
            {perDay[todayIndex]} <small>DT</small>
          </b>
          <span>
            {todayList.filter((a) => !a.kind).length} appointments today
          </span>
        </div>
        <div className="spark">⌁</div>
      </div>
      <div className="dash-metrics">
        <button onClick={() => go("finances")}>
          <Icon name="chart" />
          <b>{perDay.reduce((s, v) => s + v, 0)} DT</b>
          <span>this week</span>
        </button>
        <button onClick={() => go("agenda")}>
          <Icon name="clock" />
          <b>{occupancy}%</b>
          <span>occupancy</span>
        </button>
        <button onClick={() => go("clients")}>
          <Icon name="user" />
          <b>{store.paused ? "Paused" : "Open"}</b>
          <span>bookings</span>
        </button>
      </div>
      <label className="pause-row">
        <div>
          <b>Pause bookings</b>
          <p>
            {store.paused
              ? "Clients can't book new slots right now"
              : "Temporarily hide available slots"}
          </p>
        </div>
        <input
          type="checkbox"
          checked={store.paused}
          onChange={(e) => {
            store.setPaused(e.target.checked)
            show(e.target.checked ? "Bookings paused" : "Bookings reopened")
          }}
        />
        <span />
      </label>
      <div className="quick-grid">
        <button onClick={() => openNew()}>
          <Icon name="plus" />
          <span>Add booking</span>
        </button>
        <button onClick={() => go("portfolio")}>
          <Icon name="grid" />
          <span>Post work</span>
        </button>
        <button onClick={() => openNew(today, "block")}>
          <Icon name="clock" />
          <span>Block time</span>
        </button>
        <button onClick={() => go("clients")}>
          <Icon name="user" />
          <span>Clients</span>
        </button>
      </div>
      <div className="section-head">
        <b>
          New booking requests{" "}
          {requests.length > 0 && (
            <em className="count-pill">{requests.length}</em>
          )}
        </b>
      </div>
      {requests.length === 0 && (
        <div className="empty-card">
          You're all caught up. New requests will appear here.
        </div>
      )}
      {requests.map((r) => (
        <div className="booking-request" key={r.id}>
          <div onClick={() => openDetail(r)}>
            <b>{r.client}</b>
            <p>
              {r.service} · {r.day} · {r.time} · {r.price} DT
            </p>
          </div>
          <Button
            variant="soft"
            onClick={() => {
              store.upsert({ ...r, status: "Cancelled" })
              show("Request declined")
            }}
          >
            Decline
          </Button>
          <Button
            onClick={() => {
              store.upsert({ ...r, status: "Confirmed" })
              show(`${r.client} confirmed`)
            }}
          >
            Accept
          </Button>
        </div>
      ))}
      <div className="section-head">
        <b>Today's schedule</b>
        <button onClick={() => go("agenda")}>See agenda</button>
      </div>
      <div className="appt-list">
        {todayList.length === 0 && (
          <div className="empty-card">No appointments today.</div>
        )}
        {todayList.map((a) => (
          <ApptRow appt={a} key={a.id} onClick={() => openDetail(a)} />
        ))}
      </div>
      <div className="revenue-chart">
        <div className="section-head">
          <b>Weekly revenue</b>
          <button onClick={() => go("finances")}>Earnings</button>
        </div>
        <div>
          {perDay.map((v, i) => (
            <i
              key={weekDays[i]}
              className={weekDays[i] === today ? "today" : ""}
              style={{ height: `${Math.max(6, (v / max) * 100)}%` }}
              title={`${v} DT`}
            />
          ))}
        </div>
        <div className="chart-labels">
          {weekDays.map((d) => (
            <span key={d}>{d.slice(0, 1)}</span>
          ))}
        </div>
      </div>
      {ui}
    </div>
  )
}

function Agenda({ go, store }: ProScreenProps) {
  const { ui, show, openNew, openDetail } = useApptUI(store)
  const [view, setView] = useState<"Day" | "Week" | "Month">("Day")
  const [day, setDay] = useState(today)
  const live = store.appts.filter((a) => a.status !== "Cancelled")
  const dayList = live.filter((a) => a.day === day).sort(byTime)
  const pendingToday = live.filter(
    (a) => a.day === day && a.status === "Pending",
  ).length
  const hours = Array.from({ length: 11 }, (_, i) =>
    String(9 + i).padStart(2, "0"),
  )
  const monthCells = getMonthGrid()
  return (
    <div className="screen agenda">
      <Top
        title="Agenda"
        back={() => go("dashboard")}
        action={
          <Button className="icon-btn" onClick={() => openNew(day)}>
            <Icon name="plus" />
          </Button>
        }
      />
      <div className="view-toggle">
        {(["Day", "Week", "Month"] as const).map((x) => (
          <button
            className={view === x ? "active" : ""}
            onClick={() => setView(x)}
            key={x}
          >
            {x}
          </button>
        ))}
      </div>
      {view === "Day" && (
        <>
          <div className="date-strip compact">
            {weekDays.map((d) => (
              <button
                className={d === day ? "active" : ""}
                onClick={() => setDay(d)}
                key={d}
              >
                <small>{d.slice(0, 3)}</small>
                <b>{d.slice(4)}</b>
                {live.some((a) => a.day === d && !a.kind) && <i />}
              </button>
            ))}
          </div>
          {pendingToday > 0 && (
            <div className="waitlist-banner">
              <Icon name="bell" size={16} />
              <span>
                {pendingToday} booking request{pendingToday === 1 ? "" : "s"} on{" "}
                {day}
              </span>
              <button onClick={() => setView("Day")}>Review</button>
            </div>
          )}
          <div className="agenda-day">
            {hours.map((h) => {
              const events = dayList.filter((a) => a.time.startsWith(h))
              return (
                <div className="agenda-hour" key={h}>
                  <time>{h}:00</time>
                  <div>
                    {events.length === 0 ? (
                      <button
                        className="free-slot"
                        onClick={() => openNew(day)}
                      >
                        Free · tap to book
                      </button>
                    ) : (
                      events.map((a) => (
                        <button
                          className={`agenda-event ev-${
                            a.kind === "block"
                              ? "block"
                              : a.status.toLowerCase().replace(/\s/g, "-")
                          }`}
                          onClick={() => openDetail(a)}
                          key={a.id}
                        >
                          <b>
                            {a.kind === "block"
                              ? a.service
                              : `${a.client} · ${a.service}`}
                          </b>
                          <span>
                            {a.time}{" "}
                            {a.kind
                              ? "· Blocked"
                              : `· ${a.status} · ${a.price} DT`}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}
      {view === "Week" && (
        <div className="week-list">
          {weekDays.map((d) => {
            const list = live.filter((a) => a.day === d && !a.kind).sort(byTime)
            return (
              <button
                key={d}
                className={d === today ? "is-today" : ""}
                onClick={() => {
                  setDay(d)
                  setView("Day")
                }}
              >
                <div>
                  <b>{d}</b>
                  <span>
                    {list.length} bookings · {earning(list)} DT
                  </span>
                </div>
                <div className="week-chips">
                  {list.slice(0, 4).map((a) => (
                    <em
                      className={`ev-${a.status.toLowerCase().replace(/\s/g, "-")}`}
                      key={a.id}
                    >
                      {a.time}
                    </em>
                  ))}
                  {list.length === 0 && <em>Free</em>}
                </div>
              </button>
            )
          })}
        </div>
      )}
      {view === "Month" && (
        <div className="month-grid">
          <div className="month-title">{monthTitle()}</div>
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
            <small key={i}>{d}</small>
          ))}
          {monthCells.map((cell) => {
            if (cell.day === null || !cell.label) {
              return <span key={cell.key} />
            }
            const label = cell.label
            const inWeek = weekDays.includes(label)
            const count = live.filter(
              (a) => a.day === label && !a.kind,
            ).length
            return (
              <button
                key={cell.key}
                className={`${cell.isToday ? "is-today" : ""} ${
                  label === day ? "active" : ""
                } ${inWeek ? "" : "outside"}`}
                onClick={() => {
                  if (inWeek) {
                    setDay(label)
                    setView("Day")
                  } else {
                    show(
                      `${formatLongDate(label)} · ${count} booking${
                        count === 1 ? "" : "s"
                      }`,
                    )
                  }
                }}
              >
                {cell.day}
                {count > 0 && <i>{count}</i>}
              </button>
            )
          })}
        </div>
      )}
      <Button
        variant="soft"
        className="wide-btn"
        onClick={() => go("availability")}
      >
        Manage availability <Icon name="arrow" />
      </Button>
      {ui}
    </div>
  )
}

function Clients({
  go,
  store,
  notes,
  onSaveNote,
}: {
  go: (s: Screen) => void
  store: ProStore
  notes: ClientNote[]
  onSaveNote: (clientName: string, note: string) => Promise<boolean>
}) {
  const { ui, show, openNew, openDetail } = useApptUI(store)
  const [query, setQuery] = useState("")
  const [segment, setSegment] = useState("All")
  const [selected, setSelected] = useState<string | null>(null)
  const [noteDraft, setNoteDraft] = useState("")
  const noteFor = (name: string) =>
    notes.find((n) => n.client_name === name)?.note || ""
  const names = [
    ...new Set([
      ...store.clients.map((c) => c.name),
      ...store.appts.filter((a) => !a.kind).map((a) => a.client),
    ]),
  ]
  const rows = names.map((name) => {
    const base = store.clients.find((c) => c.name === name)
    const list = store.appts.filter((a) => a.client === name && !a.kind)
    const done = list.filter((a) => a.status === "Done")
    const upcoming = list.filter((a) =>
      ["Pending", "Confirmed", "In progress"].includes(a.status),
    )
    const visits = (base?.visits || 0) + done.length
    const spent =
      (base?.spent || 0) + done.reduce((s, a) => s + a.price, 0)
    const lastVisit = base?.last_visit ? new Date(base.last_visit) : null
    const daysSince = lastVisit
      ? Math.floor((Date.now() - lastVisit.getTime()) / 86400000)
      : null
    const tag =
      spent >= 300
        ? "VIP"
        : visits <= 1
          ? "New"
          : daysSince !== null && daysSince >= 60 && upcoming.length === 0
            ? "Inactive"
            : ""
    return {
      name,
      phone: base?.phone || "—",
      email: base?.email || "",
      list,
      spent,
      visits,
      upcoming,
      tag,
      noShows: list.filter((a) => a.status === "No-show").length,
    }
  })
  const visible = rows.filter(
    (r) =>
      r.name.toLowerCase().includes(query.toLowerCase()) &&
      (segment === "All" || r.tag === segment),
  )
  const client = rows.find((r) => r.name === selected)
  const inactive = rows.filter((r) => r.tag === "Inactive")
  return (
    <div className="screen list-screen">
      <Top title="Clients" back={() => go("dashboard")} />
      <label className="crm-search">
        <Icon name="search" size={18} />
        <input
          value={query}
          placeholder="Search clients"
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      <div className="chips">
        {["All", "VIP", "New", "Inactive"].map((s) => (
          <button
            className={segment === s ? "selected" : ""}
            onClick={() => setSegment(s)}
            key={s}
          >
            {s} ·{" "}
            {s === "All" ? rows.length : rows.filter((r) => r.tag === s).length}
          </button>
        ))}
      </div>
      {inactive.length > 0 && (
        <div className="campaign-card">
          <div>
            <b>Win back inactive clients</b>
            <p>
              Send a -20% offer to {inactive.length} client
              {inactive.length === 1 ? "" : "s"} who haven't visited in 60+ days.
            </p>
          </div>
          <Button
            onClick={() => show(`Offer sent to ${inactive.length} clients`)}
          >
            Send
          </Button>
        </div>
      )}
      <div className="client-list">
        {visible.length === 0 && (
          <div className="empty-card">No clients match your search.</div>
        )}
        {visible.map((r) => (
          <button
            key={r.name}
            onClick={() => {
              setSelected(r.name)
              setNoteDraft(noteFor(r.name))
            }}
          >
            <span className="client-avatar">{r.name[0]}</span>
            <div>
              <b>{r.name}</b>
              <p>
                {r.visits} visits · {r.spent} DT spent
              </p>
            </div>
            {r.tag && <em className={`tag-${r.tag.toLowerCase()}`}>{r.tag}</em>}
            <Icon name="arrow" size={18} />
          </button>
        ))}
      </div>
      {client && (
        <div className="sheet-backdrop" onClick={() => setSelected(null)}>
          <div
            className="login-sheet account-editor"
            onClick={(e) => e.stopPropagation()}
          >
            <i className="sheet-handle" />
            <div className="appt-sheet-head">
              <div className="appt-avatar">{client.name[0]}</div>
              <div>
                <div className="page-title">{client.name}</div>
                <p>{client.phone}</p>
              </div>
              {client.tag && (
                <em className={`tag-${client.tag.toLowerCase()}`}>
                  {client.tag}
                </em>
              )}
            </div>
            <div className="appt-facts">
              <div>
                <small>VISITS</small>
                <b>{client.visits}</b>
              </div>
              <div>
                <small>SPENT</small>
                <b>{client.spent} DT</b>
              </div>
              <div>
                <small>NO-SHOWS</small>
                <b>{client.noShows}</b>
              </div>
            </div>
            <div className="editor-stack">
              <label>
                Private notes
                <textarea
                  className="notes-input"
                  value={noteDraft}
                  placeholder="Allergies, color formula, preferences..."
                  onChange={(e) => setNoteDraft(e.target.value)}
                />
              </label>
            </div>
            <b className="history-title">Bookings</b>
            <div className="appt-list">
              {client.list.length === 0 && (
                <div className="empty-card">No bookings this week.</div>
              )}
              {client.list.sort(byTime).map((a) => (
                <ApptRow
                  appt={a}
                  key={a.id}
                  onClick={() => {
                    setSelected(null)
                    openDetail(a)
                  }}
                />
              ))}
            </div>
            <div className="sheet-actions">
              <Button
                variant="soft"
                onClick={async () => {
                  const ok = await onSaveNote(client.name, noteDraft)
                  show(ok ? "Notes saved" : "Could not save notes")
                }}
              >
                Save notes
              </Button>
              <Button
                onClick={() => {
                  setSelected(null)
                  openNew(today, "booking", client.name)
                }}
              >
                Book
              </Button>
            </div>
          </div>
        </div>
      )}
      {ui}
    </div>
  )
}

function Finances({
  go,
  store,
  expenses,
  payouts,
  onAddExpense,
  onDeleteExpense,
  onRequestPayout,
}: {
  go: (s: Screen) => void
  store: ProStore
  expenses: Expense[]
  payouts: Payout[]
  onAddExpense: (label: string, amount: number) => Promise<boolean>
  onDeleteExpense: (id: string) => Promise<boolean>
  onRequestPayout: (amount: number) => Promise<boolean>
}) {
  const [toast, show] = useToast()
  const [label, setLabel] = useState("")
  const [amount, setAmount] = useState("")
  const services = store.appts.filter((a) => !a.kind)
  const collected = services
    .filter((a) => a.status === "Done")
    .reduce((s, a) => s + a.price, 0)
  const upcoming = services
    .filter((a) => ["Confirmed", "In progress"].includes(a.status))
    .reduce((s, a) => s + a.price, 0)
  const fee = Math.round((collected + upcoming) * 0.03)
  const spent = expenses.reduce((s, e) => s + e.amount, 0)
  const net = collected + upcoming - fee - spent
  const todayISO = toISODate(new Date())
  const paidThisWeek = payouts.some((p) => p.date === todayISO)
  const exportCsv = () => {
    const header = "Client,Service,Day,Time,Price (DT),Status"
    const lines = services.map((a) =>
      [a.client, a.service, a.day, a.time, a.price, a.status].join(","),
    )
    const blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "rdvio-bookings.csv"
    link.click()
    URL.revokeObjectURL(url)
    show("CSV exported")
  }
  return (
    <div className="screen list-screen">
      <Top title="Earnings" back={() => go("dashboard")} />
      <div className="earn-card">
        <div>
          <p>Net this week</p>
          <b>
            {net} <small>DT</small>
          </b>
          <span>After 3% fee and expenses</span>
        </div>
        <div className="spark">⌁</div>
      </div>
      <div className="dash-metrics">
        <div>
          <b>{collected} DT</b>
          <span>collected</span>
        </div>
        <div>
          <b>{upcoming} DT</b>
          <span>upcoming</span>
        </div>
        <div>
          <b>{fee} DT</b>
          <span>platform fee</span>
        </div>
      </div>
      <div className="sheet-actions">
        <Button
          variant={paidThisWeek ? "soft" : "primary"}
          onClick={async () => {
            if (paidThisWeek) return show("Payout already requested this week")
            const ok = await onRequestPayout(collected - fee)
            show(
              ok
                ? `Payout of ${collected - fee} DT requested`
                : "Could not request payout",
            )
          }}
        >
          {paidThisWeek ? "Payout requested" : "Request payout"}
        </Button>
        <Button variant="soft" onClick={exportCsv}>
          Export CSV
        </Button>
      </div>
      <div className="section-head">
        <b>Expenses</b>
        <span className="muted-small">{spent} DT</span>
      </div>
      <div className="finance-list">
        {expenses.length === 0 && (
          <div className="empty-card">No expenses recorded yet.</div>
        )}
        {expenses.map((e) => (
          <div key={e.id}>
            <span>{e.label}</span>
            <b>-{e.amount} DT</b>
            <button
              onClick={async () => {
                const ok = await onDeleteExpense(e.id)
                show(ok ? "Expense removed" : "Could not remove expense")
              }}
            >
              Remove
            </button>
          </div>
        ))}
        <div className="expense-form">
          <input
            value={label}
            placeholder="Expense"
            onChange={(e) => setLabel(e.target.value)}
          />
          <input
            value={amount}
            type="number"
            placeholder="DT"
            onChange={(e) => setAmount(e.target.value)}
          />
          <Button
            variant="soft"
            onClick={async () => {
              if (!label || !Number(amount))
                return show("Add a label and amount")
              const ok = await onAddExpense(label, Number(amount))
              if (!ok) return show("Could not add expense")
              setLabel("")
              setAmount("")
              show("Expense added")
            }}
          >
            Add
          </Button>
        </div>
      </div>
      <div className="section-head">
        <b>Payouts · Visa ···4521</b>
      </div>
      <div className="finance-list">
        {payouts.length === 0 && (
          <div className="empty-card">No payouts yet.</div>
        )}
        {payouts.map((p) => (
          <div key={p.id}>
            <span>{formatISODate(p.date)}</span>
            <b>{p.amount} DT</b>
            <em>{p.status}</em>
          </div>
        ))}
      </div>
      <div className="section-head">
        <b>Transactions</b>
      </div>
      <div className="finance-list">
        {services.filter((a) => a.status === "Done").length === 0 && (
          <div className="empty-card">No completed bookings yet.</div>
        )}
        {services
          .filter((a) => a.status === "Done")
          .map((a) => (
            <div key={a.id}>
              <span>
                {a.client} · {a.service}
                <small>{a.day}</small>
              </span>
              <b>+{a.price} DT</b>
            </div>
          ))}
      </div>
      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

function Availability({
  go,
  workingHours,
  pro,
  onSaveHours,
}: {
  go: (s: Screen) => void
  workingHours: WorkingHours[]
  pro: Pro | null
  onSaveHours: (hours: WorkingHours[]) => Promise<boolean>
}) {
  const [action, setAction] =
    useState<"shift" | "buffer" | "timeoff" | "hours" | null>(null)
  const [hours, setHours] = useState<WorkingHours[]>(workingHours)
  const [toast, setToast] = useState("")
  useEffect(() => {
    setHours(workingHours)
  }, [workingHours])
  const ordered = [...hours].sort(
    (a, b) => ((a.day_of_week + 6) % 7) - ((b.day_of_week + 6) % 7),
  )
  const update = (dayOfWeek: number, patch: Partial<WorkingHours>) => {
    setHours((prev) =>
      prev.map((h) =>
        h.day_of_week === dayOfWeek ? { ...h, ...patch } : h,
      ),
    )
  }
  const createDefault = () => {
    const days = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ]
    setHours(
      days.map((day_name, day_of_week) => ({
        pro_id: pro?.id,
        day_of_week,
        day_name,
        start_time: day_of_week === 0 ? "10:00:00" : "09:00:00",
        end_time: day_of_week === 0 ? "14:00:00" : "19:00:00",
        is_enabled: day_of_week !== 0,
      })),
    )
  }
  const save = async () => {
    const ok = await onSaveHours(hours)
    setAction(null)
    setToast(ok ? "Availability saved" : "Could not save availability")
    setTimeout(() => setToast(""), 1800)
  }
  return (
    <div className="screen availability">
      <Top title="Working hours" back={() => go("agenda")} />
      <p className="subtitle">Set your regular weekly schedule.</p>
      {ordered.length === 0 ? (
        <div className="empty-card">
          No working hours yet.
          <Button variant="soft" onClick={createDefault}>
            Create default schedule
          </Button>
        </div>
      ) : (
        <div className="schedule">
          {ordered.map((slot) => (
            <div className={slot.is_enabled ? "" : "off"} key={slot.day_of_week}>
              <label>
                <input
                  type="checkbox"
                  checked={slot.is_enabled}
                  onChange={(e) =>
                    update(slot.day_of_week, { is_enabled: e.target.checked })
                  }
                />
                <span />
              </label>
              <b>{slot.day_name}</b>
              {slot.is_enabled ? (
                <>
                  <input
                    className="hours-input"
                    type="time"
                    value={slot.start_time.slice(0, 5)}
                    onChange={(e) =>
                      update(slot.day_of_week, {
                        start_time: `${e.target.value}:00`,
                      })
                    }
                  />
                  <i>—</i>
                  <input
                    className="hours-input"
                    type="time"
                    value={slot.end_time.slice(0, 5)}
                    onChange={(e) =>
                      update(slot.day_of_week, {
                        end_time: `${e.target.value}:00`,
                      })
                    }
                  />
                </>
              ) : (
                <em>Closed</em>
              )}
              <button className="more" onClick={() => setAction("hours")}>
                •••
              </button>
            </div>
          ))}
        </div>
      )}
      <Button
        variant="soft"
        className="wide-btn"
        onClick={() => setAction("shift")}
      >
        <Icon name="plus" /> Add break or second shift
      </Button>
      <div className="settings-list">
        <button onClick={() => setAction("buffer")}>
          <span>
            <Icon name="clock" />
          </span>
          <div>
            <b>Buffer time</b>
            <p>{pro?.buffer_minutes ?? 15} minutes between clients</p>
          </div>
          <Icon name="arrow" />
        </button>
        <button onClick={() => setAction("timeoff")}>
          <span>
            <Icon name="calendar" />
          </span>
          <div>
            <b>Time off & exceptions</b>
            <p>Vacations and holidays</p>
          </div>
          <Icon name="arrow" />
        </button>
      </div>
      <Button onClick={save} className="wide-btn">
        Save changes
      </Button>
      {action && (
        <ProActionSheet
          title={
            action === "shift"
              ? "Add break or second shift"
              : action === "buffer"
                ? "Buffer time"
                : action === "timeoff"
                  ? "Time off & exceptions"
                  : "Edit working hours"
          }
          fields={
            action === "shift"
              ? ["Day", "Start time", "End time", "Type: break or shift"]
              : action === "buffer"
                ? ["Buffer duration", "Apply to services"]
                : action === "timeoff"
                  ? ["Start date", "End date", "Reason"]
                  : ["Day", "Start time", "End time"]
          }
          close={() => setAction(null)}
          save={save}
        />
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

function PortfolioEditor({
  item,
  services,
  albums,
  close,
  save,
  remove,
}: {
  item: PortfolioItem
  services: Service[]
  albums: string[]
  close: () => void
  save: (item: PortfolioItem) => void
  remove?: () => void
}) {
  const [draft, setDraft] = useState(item)
  const [activePhoto, setActivePhoto] = useState(0)
  const gallery = draft.images?.length
    ? draft.images
    : draft.image
      ? [draft.image]
      : []
  const chooseImages = (files?: FileList | null) => {
    if (!files?.length) return
    Promise.all(
      [...files].map(
        (file) =>
          new Promise<string>((resolve) => {
            const reader = new FileReader()
            reader.onload = () => resolve(String(reader.result))
            reader.readAsDataURL(file)
          }),
      ),
    ).then((added) => {
      const next = [...gallery, ...added]
      setDraft({ ...draft, image: next[0], images: next })
      setActivePhoto(gallery.length)
    })
  }
  const removePhoto = () => {
    const next = gallery.filter((_, i) => i !== activePhoto)
    setDraft({ ...draft, image: next[0] || "", images: next })
    setActivePhoto(Math.max(0, activePhoto - 1))
  }
  const serviceOptions = services.length
    ? services.map((s) => s.name)
    : ["Signature fade", "Haircut + beard", "Beard sculpt"]
  return (
    <div className="sheet-backdrop">
      <div className="login-sheet portfolio-editor">
        <i className="sheet-handle" />
        <div className="portfolio-editor-head">
          <div>
            <div className="eyebrow">
              {remove ? "EDIT PUBLISHED WORK" : "NEW PORTFOLIO POST"}
            </div>
            <div className="page-title">
              {remove ? "Work details" : "Show your best work"}
            </div>
          </div>
          <button onClick={close}>Close</button>
        </div>
        <div className="gallery-preview">
          <img
            src={gallery[activePhoto] || photos.cut}
            alt={`Work photo ${activePhoto + 1}`}
          />
          {gallery.length > 1 && (
            <>
              <button
                className="gallery-prev"
                onClick={() =>
                  setActivePhoto(
                    (activePhoto - 1 + gallery.length) % gallery.length,
                  )
                }
              >
                <Icon name="back" />
              </button>
              <button
                className="gallery-next"
                onClick={() =>
                  setActivePhoto((activePhoto + 1) % gallery.length)
                }
              >
                <Icon name="arrow" />
              </button>
              <span className="gallery-count">
                {activePhoto + 1} / {gallery.length}
              </span>
            </>
          )}
        </div>
        <div className="gallery-strip">
          {gallery.map((image, i) => (
            <button
              className={activePhoto === i ? "active" : ""}
              onClick={() => setActivePhoto(i)}
              key={`${image.slice(-12)}-${i}`}
            >
              <img src={image} alt={`Gallery thumbnail ${i + 1}`} />
            </button>
          ))}
          <label className="add-gallery-photo">
            <Icon name="plus" />
            <span>Add photos</span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => chooseImages(e.target.files)}
            />
          </label>
        </div>
        {gallery.length > 1 && (
          <button className="remove-gallery-photo" onClick={removePhoto}>
            Remove selected photo
          </button>
        )}
        {remove && (
          <div className="work-performance">
            <div>
              <b>{draft.views}</b>
              <span>views</span>
            </div>
            <div>
              <b>{draft.saves}</b>
              <span>saves</span>
            </div>
            <div>
              <b>{draft.bookings}</b>
              <span>bookings</span>
            </div>
          </div>
        )}
        <div className="editor-stack">
          <label>
            Caption
            <textarea
              value={draft.caption}
              onChange={(e) => setDraft({ ...draft, caption: e.target.value })}
              placeholder="Tell clients about this look..."
            />
          </label>
          <label>
            Album
            <select
              value={draft.album}
              onChange={(e) => setDraft({ ...draft, album: e.target.value })}
            >
              {(albums.length ? albums : ["Fades", "Beard", "Color"]).map(
                (album) => (
                  <option key={album}>{album}</option>
                ),
              )}
            </select>
          </label>
          <label>
            Linked service
            <select
              value={draft.service}
              onChange={(e) => setDraft({ ...draft, service: e.target.value })}
            >
              {serviceOptions.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label>
            Display price (DT)
            <input
              type="number"
              value={draft.price}
              onChange={(e) =>
                setDraft({ ...draft, price: Number(e.target.value) })
              }
            />
          </label>
        </div>
        <div className="portfolio-editor-actions">
          {remove && (
            <Button variant="soft" onClick={remove}>
              Delete work
            </Button>
          )}
          <Button
            onClick={() =>
              gallery.length &&
              save({ ...draft, image: gallery[0], images: gallery })
            }
          >
            {remove ? "Save changes" : "Publish work"}
          </Button>
        </div>
      </div>
    </div>
  )
}

function Portfolio({
  go,
  items,
  services,
  onSave,
  onDelete,
}: {
  go: (s: Screen) => void
  items: PortfolioItem[]
  services: Service[]
  onSave: (item: PortfolioItem, isNew: boolean) => Promise<boolean>
  onDelete: (id: string) => Promise<boolean>
}) {
  const [editing, setEditing] = useState<PortfolioItem | null>(null)
  const [isNew, setIsNew] = useState(false)
  const [toast, setToast] = useState("")
  const albums = Array.from(new Set(items.map((i) => i.album)))
  const totals = items.reduce(
    (acc, item) => ({
      views: acc.views + item.views,
      saves: acc.saves + item.saves,
      bookings: acc.bookings + item.bookings,
    }),
    { views: 0, saves: 0, bookings: 0 },
  )
  const notify = (message: string) => {
    setToast(message)
    setTimeout(() => setToast(""), 1800)
  }
  const newWork = () => {
    const firstService = services[0]
    setIsNew(true)
    setEditing({
      id: "",
      image: "",
      images: [],
      caption: "",
      album: albums[0] || "Fades",
      service: firstService?.name || "",
      price: firstService?.price || 0,
      views: 0,
      saves: 0,
      bookings: 0,
    })
  }
  return (
    <div className="screen portfolio-manager">
      <Top
        title="Portfolio"
        back={() => go("availability")}
        action={
          <Button className="icon-btn" onClick={newWork}>
            <Icon name="plus" />
          </Button>
        }
      />
      <div className="portfolio-summary">
        <div>
          <b>{items.length}</b>
          <span>posts</span>
        </div>
        <div>
          <b>{totals.views}</b>
          <span>views</span>
        </div>
        <div>
          <b>{totals.saves}</b>
          <span>saves</span>
        </div>
        <div>
          <b>{totals.bookings}</b>
          <span>bookings</span>
        </div>
      </div>
      <Button className="wide-btn" onClick={newWork}>
        <Icon name="plus" /> Post new work
      </Button>
      {items.length === 0 && (
        <div className="empty-card">
          No portfolio posts yet. Publish your best work to get discovered.
        </div>
      )}
      <div className="manager-grid">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => {
              setIsNew(false)
              setEditing(item)
            }}
          >
            <img src={item.image} alt={item.caption} />
            <span>
              <Icon name="heart" size={14} /> {item.saves}
            </span>
            <b>{item.bookings} bookings</b>
            <em>{item.album}</em>
            {item.images.length > 1 && (
              <i className="gallery-badge">
                <Icon name="grid" size={13} /> {item.images.length}
              </i>
            )}
          </button>
        ))}
      </div>
      <div className="completion">
        <div>
          <b>Profile strength</b>
          <span>{Math.min(100, 40 + items.length * 10)}%</span>
        </div>
        <i>
          <span style={{ width: `${Math.min(100, 40 + items.length * 10)}%` }} />
        </i>
        <p>
          {items.length >= 3
            ? "Great work — keep posting fresh looks."
            : `Add ${3 - items.length} more work${
                3 - items.length === 1 ? "" : "s"
              } to reach more clients.`}
        </p>
      </div>
      {editing && (
        <PortfolioEditor
          item={editing}
          services={services}
          albums={albums}
          close={() => {
            setEditing(null)
            setIsNew(false)
          }}
          save={async (item) => {
            const ok = await onSave(item, isNew)
            if (ok) {
              setEditing(null)
              setIsNew(false)
            }
            notify(
              ok
                ? isNew
                  ? "New work published"
                  : "Portfolio work updated"
                : "Could not save work",
            )
          }}
          remove={
            !isNew
              ? async () => {
                  const ok = await onDelete(editing.id as string)
                  if (ok) setEditing(null)
                  notify(ok ? "Work removed" : "Could not remove work")
                }
              : undefined
          }
        />
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}

function WebLanding({ enter }: { enter: () => void }) {
  return (
    <div className="web">
      <nav>
        <div className="brand">
          <span>r</span> Ravoo
        </div>
        <div>
          <button>Explore</button>
          <button>For professionals</button>
          <button>How it works</button>
        </div>
        <div>
          <button>Log in</button>
          <button className="pro-web-cta" onClick={enter}>
            Are you a pro? Join free
          </button>
          <Button onClick={enter}>Open app</Button>
        </div>
      </nav>
      <main>
        <div className="hero-copy">
          <span className="hero-pill">Trusted by 12,000+ happy clients</span>
          <h1>
            Your trusted pro,
            <br />
            <em>one tap away.</em>
          </h1>
          <p>
            Discover real work from top local professionals and book your next
            appointment in seconds.
          </p>
          <div className="web-search">
            <Icon name="search" />
            <div>
              <small>WHAT ARE YOU LOOKING FOR?</small>
              <b>Hairdresser, nail artist or mechanic</b>
            </div>
            <div>
              <small>WHERE?</small>
              <b>Tunis, Tunisia</b>
            </div>
            <Button onClick={enter}>Search</Button>
          </div>
          <div className="trusted">
            <span>Popular:</span>
            <button>Barber</button>
            <button>Nails</button>
            <button>Mechanic</button>
            <button>Hair color</button>
          </div>
        </div>
        <div className="hero-visual">
          <img src={photos.hero} alt="Professional barber at work" />
          <div className="float-review">
            <div className="avatars">
              <img src={photos.portrait} />
              <img src={photos.nails} />
            </div>
            <div>
              <Stars />
              <b>Loved by locals</b>
              <span>4.9 average rating</span>
            </div>
          </div>
          <div className="float-slot">
            <span className="pulse" />
            <div>
              <small>NEXT AVAILABLE</small>
              <b>Today at 4:30 PM</b>
            </div>
          </div>
        </div>
      </main>
      <section className="web-categories">
        <div>
          <span>01</span>
          <b>Discover real work</b>
          <p>Browse portfolios, not stock photos.</p>
        </div>
        <div>
          <span>02</span>
          <b>Choose your pro</b>
          <p>Ratings, prices and availability upfront.</p>
        </div>
        <div>
          <span>03</span>
          <b>Book in 3 taps</b>
          <p>No calls. No waiting. Just done.</p>
        </div>
      </section>
    </div>
  )
}

export default function App() {
  const [screen, setScreen] = useState<Screen>(
    () =>
      Object.entries(paths).find(
        ([, path]) => path === window.location.pathname,
      )?.[0] as Screen || "home",
  )
  const [mobile, setMobile] = useState(true)
  const [authenticated, setAuthenticated] = useState(
    () => localStorage.getItem("ravoo-demo-session") === "active",
  )
  const [currentAuthUser, setCurrentAuthUser] = useState<AuthUser | null>(null)
  const [onboarded, setOnboarded] = useState(
    () => window.location.pathname !== "/",
  )
  const [loginOpen, setLoginOpen] = useState(false)
  const [pending, setPending] = useState<Screen | null>(null)
  const [hasPro, setHasPro] = useState(
    () => localStorage.getItem("ravoo-pro") === "yes",
  )
  const [role, setRole] = useState<"client" | "pro">(
    () =>
      (localStorage.getItem("ravoo-demo-role") as "client" | "pro") || "client",
  )

  const [notify, setNotify] = useState("")
  const flash = (message: string) => {
    setNotify(message)
    setTimeout(() => setNotify(""), 2400)
  }

  const [pros, setPros] = useState<Pro[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [workingHours, setWorkingHours] = useState<WorkingHours[]>([])
  const [appts, setAppts] = useState<Appt[]>([])
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>([])
  const [reviews, setReviews] = useState<Review[]>([])
  const [clients, setClients] = useState<ClientRecord[]>([])
  const [notes, setNotes] = useState<ClientNote[]>([])
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [payouts, setPayouts] = useState<Payout[]>([])
  const [selectedProId, setSelectedProId] = useState<string | null>(null)
  const [lastBooking, setLastBooking] = useState<BookingDraft | null>(null)
  const [loading, setLoading] = useState(true)

  const loadEverything = async () => {
    const [
      livePros,
      liveServices,
      liveHours,
      liveAppts,
      livePortfolio,
      liveReviews,
      liveClients,
      liveNotes,
      liveExpenses,
      livePayouts,
    ] = await Promise.all([
      fetchPros(),
      fetchServices(),
      fetchWorkingHours(),
      fetchAppointments(),
      fetchPortfolio(),
      fetchReviews(),
      fetchClients(),
      fetchClientNotes(),
      fetchExpenses(),
      fetchPayouts(),
    ])
    setPros(livePros)
    setServices(liveServices)
    setWorkingHours(liveHours)
    setAppts(liveAppts)
    setPortfolio(livePortfolio)
    setReviews(liveReviews)
    setClients(liveClients)
    setNotes(liveNotes)
    setExpenses(liveExpenses)
    setPayouts(livePayouts)
  }

  useEffect(() => {
    getCurrentUser().then((user) => {
      if (user) {
        setCurrentAuthUser(user)
        setAuthenticated(true)
        setRole(user.role)
      }
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        const user = await getCurrentUser()
        if (user) {
          setCurrentAuthUser(user)
          setAuthenticated(true)
          setRole(user.role)
        }
      } else if (event === "SIGNED_OUT") {
        setCurrentAuthUser(null)
        setAuthenticated(false)
      }
    })

    loadEverything()
      .catch(() => flash("Could not load data from Supabase"))
      .finally(() => setLoading(false))

    const unsubscribe = subscribeToAppointments(() => {
      fetchAppointments().then(setAppts)
    })

    return () => {
      subscription.unsubscribe()
      unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (pros.length > 0) {
      setHasPro(true)
      localStorage.setItem("ravoo-pro", "yes")
    }
  }, [pros.length])

  const activePro =
    pros.find((p) => p.id === SAMI_PRO_ID) || pros[0] || null
  const selectedPro =
    pros.find((p) => p.id === selectedProId) || activePro
  const activeProId = activePro?.id || SAMI_PRO_ID

  const proServices = services.filter((s) => s.pro_id === activePro?.id)
  const proHours = useMemo(
    () => workingHours.filter((w) => w.pro_id === activePro?.id),
    [workingHours, activePro?.id],
  )
  const proPortfolio = portfolio.filter((p) => p.pro_id === activePro?.id)
  const proReviews = reviews.filter((r) => r.pro_id === activePro?.id)
  const proClients = clients.filter((c) => c.pro_id === activePro?.id)
  const proNotes = notes.filter((n) => n.pro_id === activePro?.id)
  const proExpenses = expenses.filter((e) => e.pro_id === activePro?.id)
  const proPayouts = payouts.filter((p) => p.pro_id === activePro?.id)
  const proAppts = appts.filter(
    (a) => !a.pro_id || a.pro_id === activePro?.id,
  )

  const profileProId = selectedPro?.id
  const profileServices = services.filter((s) => s.pro_id === profileProId)
  const profilePortfolio = portfolio.filter((p) => p.pro_id === profileProId)
  const profileReviews = reviews.filter((r) => r.pro_id === profileProId)
  const profileHours = workingHours.filter((w) => w.pro_id === profileProId)

  const clientDisplayName =
    currentAuthUser?.fullName || "Leila Ben Salem"

  const weekRevenue = proAppts
    .filter((a) => weekDays.includes(a.day))
    .filter(
      (a) =>
        !a.kind &&
        !["Pending", "Cancelled", "No-show"].includes(a.status),
    )
    .reduce((sum, a) => sum + a.price, 0)
  const proBooked = proAppts.filter(
    (a) => !a.kind && a.status !== "Pending",
  ).length
  const proOccupancy = Math.min(
    99,
    Math.round((proBooked / weeklyCapacity) * 100),
  )

  const upsertAppt = async (appt: Appt) => {
    setAppts((prev) =>
      prev.some((a) => a.id === appt.id)
        ? prev.map((a) => (a.id === appt.id ? appt : a))
        : [...prev, appt],
    )

    if (isUuid(appt.id)) {
      const ok = await updateAppointment(appt.id, {
        day: appt.day,
        time: appt.time,
        price: appt.price,
        status: appt.status,
        notes: appt.note,
        client_name: appt.client,
        service_name: appt.service,
        is_block: appt.kind === "block",
      })
      if (!ok) flash("Could not save changes")
      return
    }

    const created = await createAppointment({
      pro_id: appt.pro_id || activeProId,
      client_id: appt.client_id,
      client: appt.client,
      service: appt.service,
      service_id: appt.service_id,
      day: appt.day,
      time: appt.time,
      price: appt.price,
      status: appt.status,
      is_block: appt.kind === "block",
      notes: appt.note,
    })
    if (created) {
      setAppts((prev) =>
        prev.map((a) => (a.id === appt.id ? created : a)),
      )
    } else {
      setAppts((prev) => prev.filter((a) => a.id !== appt.id))
      flash("Could not create booking")
    }
  }

  const setPaused = async (value: boolean) => {
    if (!activePro) return
    setPros((prev) =>
      prev.map((p) => (p.id === activePro.id ? { ...p, is_paused: value } : p)),
    )
    const ok = await setProPaused(activePro.id, value)
    if (!ok) {
      setPros(await fetchPros())
      flash("Could not update booking status")
    }
  }

  const publishServices = async (next: Service[]) => {
    const ok = await saveServicesToDb(activeProId, next)
    if (ok) setServices(await fetchServices())
    else flash("Could not save services")
  }

  const onSavePro = async (patch: Partial<Pro>) => {
    if (!activePro) return false
    const ok = await updateProProfile(activePro.id, patch)
    if (ok) setPros(await fetchPros())
    return ok
  }

  const onSaveHours = async (hours: WorkingHours[]) => {
    if (!activePro) return false
    const ok = await saveWorkingHours(activePro.id, hours)
    if (ok) setWorkingHours(await fetchWorkingHours())
    return ok
  }

  const onSaveNote = async (clientName: string, note: string) => {
    if (!activePro) return false
    const saved = await saveClientNote(activePro.id, clientName, note)
    if (!saved) return false
    setNotes((prev) =>
      prev.some((n) => n.client_name === clientName)
        ? prev.map((n) => (n.client_name === clientName ? saved : n))
        : [...prev, saved],
    )
    return true
  }

  const onAddExpense = async (label: string, amount: number) => {
    if (!activePro) return false
    const created = await addExpense(activePro.id, label, amount)
    if (!created) return false
    setExpenses((prev) => [created, ...prev])
    return true
  }

  const onDeleteExpense = async (id: string) => {
    const ok = await deleteExpense(id)
    if (ok) setExpenses((prev) => prev.filter((e) => e.id !== id))
    return ok
  }

  const onRequestPayout = async (amount: number) => {
    if (!activePro) return false
    const created = await createPayout(
      activePro.id,
      toISODate(new Date()),
      amount,
    )
    if (!created) return false
    setPayouts((prev) => [created, ...prev])
    return true
  }

  const onSavePortfolio = async (item: PortfolioItem, isNew: boolean) => {
    if (!activePro) return false
    if (isNew || !isUuid(item.id)) {
      const created = await createPortfolioItem(activePro.id, {
        image: item.image,
        images: item.images,
        caption: item.caption,
        album: item.album,
        service: item.service,
        price: item.price,
        views: 0,
        saves: 0,
        bookings: 0,
      })
      if (!created) return false
      setPortfolio((prev) => [created, ...prev])
      return true
    }
    const ok = await updatePortfolioItem(item.id as string, item)
    if (ok) {
      setPortfolio((prev) =>
        prev.map((p) => (p.id === item.id ? item : p)),
      )
    }
    return ok
  }

  const onDeletePortfolio = async (id: string) => {
    const ok = await deletePortfolioItem(id)
    if (ok) setPortfolio((prev) => prev.filter((p) => p.id !== id))
    return ok
  }

  const go = (s: Screen) => {
    setScreen(s)
    window.history.pushState({}, "", paths[s])
    document.title = titles[s]
    window.scrollTo(0, 0)
  }
  const isClient =
    role === "client" &&
    [
      "home",
      "search",
      "inspiration",
      "pro",
      "booking",
      "success",
      "appointments",
      "account",
    ].includes(screen)
  if (!mobile)
    return (
      <>
        <WebLanding enter={() => setMobile(true)} />
        <button className="mobile-preview" onClick={() => setMobile(true)}>
          Preview mobile app
        </button>
      </>
    )
  if (!onboarded)
    return (
      <div className="app-wrap auth-wrap">
        <div className="phone">
          <AuthFlow
            onComplete={(selectedRole) => {
              localStorage.setItem("ravoo-onboarded", "yes")
              localStorage.setItem("ravoo-demo-role", selectedRole)
              setRole(selectedRole)
              setOnboarded(true)
              go(selectedRole === "client" ? "home" : "dashboard")
            }}
            onLogin={() => {
              localStorage.setItem("ravoo-onboarded", "yes")
              setOnboarded(true)
              setLoginOpen(true)
            }}
          />
        </div>
      </div>
    )
  const logout = async () => {
    await signOutUser()
    localStorage.removeItem("ravoo-demo-session")
    localStorage.removeItem("ravoo-demo-role")
    setCurrentAuthUser(null)
    setAuthenticated(false)
    setRole("client")
    setOnboarded(false)
    window.history.pushState({}, "", "/")
  }
  const requestAuth = (destination: Screen) => {
    if (authenticated) go(destination)
    else {
      setPending(destination)
      setLoginOpen(true)
    }
  }
  const proStore: ProStore = {
    appts: proAppts,
    upsert: upsertAppt,
    paused: Boolean(activePro?.is_paused),
    setPaused,
    services: proServices,
    clients: proClients,
    proId: activeProId,
  }
  let content =
    screen === "home" ? (
      <Home
        go={go}
        requestAuth={requestAuth}
        clientName={clientDisplayName}
        pros={pros}
        services={services}
        workingHours={workingHours}
        onOpenPro={setSelectedProId}
      />
    ) : screen === "search" ? (
      <SearchScreen
        go={go}
        pros={pros}
        services={services}
        workingHours={workingHours}
        myProIds={[
          ...new Set(
            appts
              .map((a) => a.pro_id)
              .filter((id): id is string => Boolean(id)),
          ),
        ]}
        onOpenPro={setSelectedProId}
      />
    ) : screen === "inspiration" ? (
      <InspirationScreen
        go={go}
        pros={pros}
        portfolio={portfolio}
        onOpenPro={setSelectedProId}
      />
    ) : screen === "pro" ? (
      <ProProfile
        go={go}
        requestAuth={requestAuth}
        pro={selectedPro}
        services={profileServices}
        portfolio={profilePortfolio}
        reviews={profileReviews}
        workingHours={profileHours}
      />
    ) : screen === "booking" ? (
      <Booking
        go={go}
        pro={selectedPro}
        services={profileServices}
        appointments={appts.filter(
          (a) => !a.pro_id || a.pro_id === selectedPro?.id,
        )}
        workingHours={profileHours}
        onConfirm={async (draft) => {
          const created = await createAppointment({
            pro_id: selectedPro?.id || SAMI_PRO_ID,
            client: clientDisplayName,
            service: draft.service,
            service_id: draft.serviceId,
            day: draft.day,
            time: draft.time,
            price: draft.price,
            status: "Pending",
          })
          if (!created) {
            flash("Could not complete booking")
            return
          }
          setAppts((prev) => [created, ...prev])
          setLastBooking(draft)
          go("success")
        }}
      />
    ) : screen === "success" ? (
      <Success
        go={go}
        booking={lastBooking}
        pro={selectedPro}
        clientName={clientDisplayName}
      />
    ) : screen === "appointments" ? (
      <Appointments go={go} appts={appts} />
    ) : screen === "account" ? (
      <Account
        role={role}
        go={go}
        logout={logout}
        authenticated={authenticated}
        requestLogin={() => setLoginOpen(true)}
        hasPro={hasPro}
        switchPro={() => {
          setRole("pro")
          go("dashboard")
        }}
        currentUser={currentAuthUser}
      />
    ) : screen === "proOnboarding" ? (
      <ProOnboarding
        back={() => go("account")}
        done={() => {
          localStorage.setItem("ravoo-pro", "yes")
          setHasPro(true)
          setRole("pro")
          go("dashboard")
        }}
      />
    ) : screen === "dashboard" ? (
      <ProDashboard go={go} store={proStore} pro={activePro} />
    ) : screen === "agenda" ? (
      <Agenda go={go} store={proStore} />
    ) : screen === "clients" ? (
      <Clients
        go={go}
        store={proStore}
        notes={proNotes}
        onSaveNote={onSaveNote}
      />
    ) : screen === "finances" ? (
      <Finances
        go={go}
        store={proStore}
        expenses={proExpenses}
        payouts={proPayouts}
        onAddExpense={onAddExpense}
        onDeleteExpense={onDeleteExpense}
        onRequestPayout={onRequestPayout}
      />
    ) : screen === "availability" ? (
      <Availability
        go={go}
        workingHours={proHours}
        pro={activePro}
        onSaveHours={onSaveHours}
      />
    ) : screen === "proProfile" ? (
      <ProProfilePage
        go={go}
        logout={logout}
        switchClient={() => {
          setRole("client")
          go("home")
        }}
        pro={activePro}
        services={proServices}
        saveServices={publishServices}
        clientsCount={proClients.length}
        weeklyRevenue={weekRevenue}
        occupancy={proOccupancy}
        onSavePro={onSavePro}
      />
    ) : (
      <Portfolio
        go={go}
        items={proPortfolio}
        services={proServices}
        onSave={onSavePortfolio}
        onDelete={onDeletePortfolio}
      />
    )
  if (loading && pros.length === 0) {
    content = (
      <div className="screen list-screen">
        <Top title="Ravoo" />
        <div className="empty-card">Loading live data from Supabase…</div>
      </div>
    )
  }
  return (
    <div className="app-wrap">
      <div className="mode-switch">
        {hasPro && (
          <>
            <button
              className={role === "client" ? "active" : ""}
              onClick={() => {
                setRole("client")
                go("home")
              }}
            >
              Client
            </button>
            <button
              className={role === "pro" ? "active" : ""}
              onClick={() => {
                setRole("pro")
                go("dashboard")
              }}
            >
              Professional
            </button>
          </>
        )}
        <button onClick={() => setMobile(false)}>Web</button>
      </div>
      <div className="phone">
        {content}
        {isClient && !["booking", "success"].includes(screen) && (
          <BottomNav
            screen={screen}
            go={(s) => (s === "appointments" ? requestAuth(s) : go(s))}
          />
        )}
        {role === "pro" &&
          [
            "dashboard",
            "agenda",
            "availability",
            "portfolio",
            "proProfile",
            "clients",
            "finances",
          ].includes(screen) && <ProBottomNav screen={screen} go={go} />}
        {notify && <div className="toast">{notify}</div>}
        {loginOpen && (
          <LoginSheet
            close={() => {
              setLoginOpen(false)
              setPending(null)
            }}
            complete={(user) => {
              localStorage.setItem("ravoo-demo-session", "active")
              setAuthenticated(true)
              if (user) {
                setCurrentAuthUser(user)
                setRole(user.role)
              }
              setLoginOpen(false)
              if (pending) go(pending)
              setPending(null)
            }}
          />
        )}
      </div>
    </div>
  )
}
