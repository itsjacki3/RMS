import { forwardRef, useState } from 'react'
import Icon from './Icon'

// Password field with a show/hide (eye) button so people can check what they typed.
// Accepts every normal <input> prop; the ref goes to the underlying <input>.
const PasswordInput = forwardRef(function PasswordInput({ className = '', ...props }, ref) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="password-wrap">
      <input
        {...props}
        ref={ref}
        type={visible ? 'text' : 'password'}
        className={className}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
      />
      <button
        type="button"
        className="pw-toggle"
        onClick={() => setVisible((v) => !v)}
        onMouseDown={(e) => e.preventDefault()}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        title={visible ? 'Hide password' : 'Show password'}
      >
        <Icon name={visible ? 'eyeOff' : 'eye'} size={18} />
      </button>
    </div>
  )
})

export default PasswordInput
