import { useEffect, useMemo, useState } from 'react'
import { db } from '../firebase.js'
import {
  doc,
  increment,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  addDoc,
  collection,
} from 'firebase/firestore'

const VOTE_LOCAL_KEY = 'vote_cast_v1'

async function ensureVotesDoc() {
  const ref = doc(db, 'meta', 'votes')
  await setDoc(
    ref,
    { supportCount: 0, againstCount: 0, updatedAt: serverTimestamp() },
    { merge: true },
  )
}

async function castVote(stance) {
  // Best-effort: localStorage gate. Not a security feature.
  const already = localStorage.getItem(VOTE_LOCAL_KEY)
  if (already) return { ok: false, reason: 'already_voted' }

  await ensureVotesDoc()

  // Record an event (optional audit trail)
  await addDoc(collection(db, 'voteEvents'), {
    stance,
    createdAt: serverTimestamp(),
  })

  const votesRef = doc(db, 'meta', 'votes')
  await updateDoc(votesRef, {
    updatedAt: serverTimestamp(),
    ...(stance === 'support' ? { supportCount: increment(1) } : { againstCount: increment(1) }),
  })

  localStorage.setItem(VOTE_LOCAL_KEY, stance)
  return { ok: true }
}

export function VotePanel() {
  const [totals, setTotals] = useState({ supportCount: 0, againstCount: 0 })
  const [status, setStatus] = useState('idle') // idle | submitting | error
  const [error, setError] = useState(null)
  const [localVote, setLocalVote] = useState(() => localStorage.getItem(VOTE_LOCAL_KEY))

  useEffect(() => {
    if (!db) return
    // Ensure totals doc exists so first load shows correct totals and voting works immediately.
    ensureVotesDoc().catch(() => {})

    const votesRef = doc(db, 'meta', 'votes')
    const unsub = onSnapshot(
      votesRef,
      (snap) => {
        const data = snap.data()
        if (!data) {
          setTotals({ supportCount: 0, againstCount: 0 })
          return
        }
        setTotals({
          supportCount: Number(data.supportCount ?? 0),
          againstCount: Number(data.againstCount ?? 0),
        })
      },
      (e) => {
        setError(e instanceof Error ? e.message : String(e))
        setStatus('error')
      },
    )
    return () => unsub()
  }, [])

  const canVote = !localVote && status !== 'submitting'

  const totalVotes = useMemo(
    () => (totals.supportCount ?? 0) + (totals.againstCount ?? 0),
    [totals],
  )

  async function onVote(stance) {
    if (!canVote) return
    setStatus('submitting')
    setError(null)
    try {
      const res = await castVote(stance)
      if (res.ok) {
        setLocalVote(stance)
        setStatus('idle')
      } else if (res.reason === 'already_voted') {
        setLocalVote(localStorage.getItem(VOTE_LOCAL_KEY))
        setStatus('idle')
      } else {
        setStatus('error')
        setError('Vote could not be recorded.')
      }
    } catch (e) {
      setStatus('error')
      setError(e instanceof Error ? e.message : String(e))
    }
  }

  if (!db) {
    return (
      <section className="voteCard">
        <header className="voteHeader">
          <h2 className="voteTitle">Vote</h2>
          <p className="voteSubtitle">Voting is not configured yet.</p>
        </header>
        <div className="errorBox">
          <p className="errorTitle">Firebase config missing</p>
          <p className="errorBody">
            Create a <code>.env</code> file with <code>VITE_FIREBASE_*</code> values, then restart the
            dev server.
          </p>
        </div>
      </section>
    )
  }

  return (
    <section className="voteCard">
      <header className="voteHeader">
        <h2 className="voteTitle">Vote</h2>
        <p className="voteSubtitle">
          Do you support the policy stance presented on this page?
          <span className="voteNote">
            {' '}
            (Best-effort: one vote per device via your browser storage.)
          </span>
        </p>
      </header>

      <div className="voteTotals">
        <div className="voteTotalItem">
          <div className="voteTotalLabel">Support</div>
          <div className="voteTotalValue">{totals.supportCount.toLocaleString()}</div>
        </div>
        <div className="voteTotalItem">
          <div className="voteTotalLabel">Against</div>
          <div className="voteTotalValue">{totals.againstCount.toLocaleString()}</div>
        </div>
        <div className="voteTotalItem">
          <div className="voteTotalLabel">Total votes</div>
          <div className="voteTotalValue totalVotes">{totalVotes.toLocaleString()}</div>
        </div>
      </div>

      <div className="voteButtons">
        <button className="voteBtn support" disabled={!canVote} onClick={() => onVote('support')}>
          {status === 'submitting' ? 'Submitting…' : 'Support'}
        </button>
        <button className="voteBtn against" disabled={!canVote} onClick={() => onVote('against')}>
          {status === 'submitting' ? 'Submitting…' : 'Against'}
        </button>
      </div>

      {localVote && <p className="voteThanks">Thanks—your vote: {localVote}.</p>}

      {status === 'error' && error && (
        <div className="errorBox">
          <p className="errorTitle">Voting unavailable</p>
          <p className="errorBody">{error}</p>
        </div>
      )}
    </section>
  )
}


