import { CircleHelp, Info, LogOut, UserRound, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Dropdown } from '../ui/Dropdown'
import { ICON_BUTTON } from './styles'
import { AboutModal, HelpModal, ProfileModal, SignOutModal } from './UserModals'

const ITEMS = [
  { id: 'profile', label: 'Profile', icon: UserRound, modal: ProfileModal },
  { id: 'help', label: 'Help', icon: CircleHelp, modal: HelpModal },
  { id: 'about', label: 'About', icon: Info, modal: AboutModal },
  { id: 'signout', label: 'Sign out', icon: LogOut, modal: SignOutModal },
] as const satisfies readonly { id: string; label: string; icon: LucideIcon; modal: (props: { onClose: () => void }) => JSX.Element }[]

export function UserMenu() {
  const [shown, setShown] = useState<(typeof ITEMS)[number]['id'] | null>(null)
  const Shown = ITEMS.find((i) => i.id === shown)?.modal
  return (
    <>
      <Dropdown
        label="Account"
        triggerClass={ICON_BUTTON}
        panelClass="w-56"
        trigger={
          <span className="flex h-8 w-8 items-center justify-center rounded-pill bg-accent text-white">
            <UserRound size={18} aria-hidden="true" />
          </span>
        }
      >
        {(close) => (
          <>
            <p className="border-b border-border px-3 pb-2 pt-1">
              <span className="block font-semibold">Demo driver</span>
              <span className="text-small text-text-muted">Simulated car</span>
            </p>
            <div className="pt-1">
              {ITEMS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    close()
                    setShown(id)
                  }}
                  className="flex h-10 w-full items-center gap-3 rounded-md px-3 text-left font-medium hover:bg-bg-alt focus-visible:outline-offset-[-2px] lcd:h-12 mobile:h-11"
                >
                  <Icon size={20} className="text-text-faint" aria-hidden="true" />
                  {label}
                </button>
              ))}
            </div>
          </>
        )}
      </Dropdown>
      {Shown && <Shown onClose={() => setShown(null)} />}
    </>
  )
}
