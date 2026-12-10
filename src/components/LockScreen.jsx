import React, { useState } from 'react'
import { useApp } from '../context/AppContext'
import { Lock } from 'lucide-react'
import toast from 'react-hot-toast'

export default function LockScreen() {
  const { state, dispatch } = useApp()
  const [pin, setPin] = useState('')

  function handleKey(k) {
    if (k === 'del') { setPin(p => p.slice(0, -1)); return }
    if (pin.length >= 4) return
    const next = pin + k
    setPin(next)
    if (next.length === 4) {
      if (next === state.pinLock) {
        dispatch({ type: 'UNLOCK' })
      } else {
        toast.error('Wrong PIN')
        setTimeout(() => setPin(''), 400)
      }
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-8 bg-gradient-to-br from-blue-600 to-purple-700">
      <div className="text-white text-center">
        <Lock className="mx-auto mb-3" size={40} />
        <h1 className="text-2xl font-bold">Expense Manager</h1>
        <p className="text-blue-200 text-sm mt-1">Enter your PIN to continue</p>
      </div>
      <div className="flex gap-4">
        {[0,1,2,3].map(i => (
          <div key={i} className={`w-4 h-4 rounded-full border-2 border-white ${pin.length > i ? 'bg-white' : 'bg-transparent'}`} />
        ))}
      </div>
      <div className="grid grid-cols-3 gap-3">
        {['1','2','3','4','5','6','7','8','9','','0','del'].map((k, i) => (
          <button key={i} onClick={() => k && handleKey(k)}
            className={`w-16 h-16 rounded-2xl text-white font-semibold text-lg ${k ? 'bg-white/20 hover:bg-white/30 active:scale-95' : 'invisible'}`}>
            {k === 'del' ? '⌫' : k}
          </button>
        ))}
      </div>
    </div>
  )
}
