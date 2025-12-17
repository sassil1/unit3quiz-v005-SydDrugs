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
  // #region agent log
  fetch('http://127.0.0.1:7242/ingest/5e1b3999-6d8a-4d1f-a87f-6bd9f2a4d0da', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId: 'debug-session',
      runId: 'run1',
      hypothesisId: 'H1',
      location: 'src/components/VotePanel.jsx:ensureVotesDoc',
      message: 'ensure_votes_doc_start',
      data: { path: 'meta/votes', dbPresent: Boolean(db) },
      timestamp: Date.now(),
    }),
  }).catch(() => {})
  // #endregion
  await setDoc(
    ref,
    { supportCount: 0, againstCount: 0, updatedAt: serverTimestamp() },
    { merge: true },
  )
  // #region agent log
  fetch('http://127.0.0.1:7242/ingest/5e1b3999-6d8a-4d1f-a87f-6bd9f2a4d0da', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId: 'debug-session',
      runId: 'run1',
      hypothesisId: 'H1',
      location: 'src/components/VotePanel.jsx:ensureVotesDoc',
      message: 'ensure_votes_doc_done',
      data: { path: 'meta/votes' },
      timestamp: Date.now(),
    }),
  }).catch(() => {})
  // #endregion
}

async function castVote(stance) {
  // Best-effort: localStorage gate. Not a security feature.
  const already = localStorage.getItem(VOTE_LOCAL_KEY)
  // #region agent log
  fetch('http://127.0.0.1:7242/ingest/5e1b3999-6d8a-4d1f-a87f-6bd9f2a4d0da', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId: 'debug-session',
      runId: 'run1',
      hypothesisId: 'H3',
      location: 'src/components/VotePanel.jsx:castVote',
      message: 'cast_vote_entry',
      data: { stance, alreadyVotedLocal: Boolean(already), dbPresent: Boolean(db) },
      timestamp: Date.now(),
    }),
  }).catch(() => {})
  // #endregion
  if (already) return { ok: false, reason: 'already_voted' }

  await ensureVotesDoc()

  // Record an event (optional audit trail)
  await addDoc(collection(db, 'voteEvents'), {
    stance,
    createdAt: serverTimestamp(),
  })
  // #region agent log
  fetch('http://127.0.0.1:7242/ingest/5e1b3999-6d8a-4d1f-a87f-6bd9f2a4d0da', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId: 'debug-session',
      runId: 'run1',
      hypothesisId: 'H1',
      location: 'src/components/VotePanel.jsx:castVote',
      message: 'vote_event_created',
      data: { collection: 'voteEvents', stance },
      timestamp: Date.now(),
    }),
  }).catch(() => {})
  // #endregion

  const votesRef = doc(db, 'meta', 'votes')
  await updateDoc(votesRef, {
    updatedAt: serverTimestamp(),
    ...(stance === 'support' ? { supportCount: increment(1) } : { againstCount: increment(1) }),
  })
  // #region agent log
  fetch('http://127.0.0.1:7242/ingest/5e1b3999-6d8a-4d1f-a87f-6bd9f2a4d0da', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId: 'debug-session',
      runId: 'run1',
      hypothesisId: 'H1',
      location: 'src/components/VotePanel.jsx:castVote',
      message: 'votes_doc_increment_done',
      data: { path: 'meta/votes', stance },
      timestamp: Date.now(),
    }),
  }).catch(() => {})
  // #endregion

  localStorage.setItem(VOTE_LOCAL_KEY, stance)
  // #region agent log
  fetch('http://127.0.0.1:7242/ingest/5e1b3999-6d8a-4d1f-a87f-6bd9f2a4d0da', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId: 'debug-session',
      runId: 'run1',
      hypothesisId: 'H3',
      location: 'src/components/VotePanel.jsx:castVote',
      message: 'local_vote_written',
      data: { stance },
      timestamp: Date.now(),
    }),
  }).catch(() => {})
  // #endregion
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
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/5e1b3999-6d8a-4d1f-a87f-6bd9f2a4d0da', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId: 'debug-session',
            runId: 'run1',
            hypothesisId: 'H4',
            location: 'src/components/VotePanel.jsx:onSnapshot',
            message: 'votes_snapshot',
            data: {
              exists: snap.exists(),
              supportCount: data?.supportCount ?? null,
              againstCount: data?.againstCount ?? null,
            },
            timestamp: Date.now(),
          }),
        }).catch(() => {})
        // #endregion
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
        // #region agent log
        fetch('http://127.0.0.1:7242/ingest/5e1b3999-6d8a-4d1f-a87f-6bd9f2a4d0da', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            sessionId: 'debug-session',
            runId: 'run1',
            hypothesisId: 'H1',
            location: 'src/components/VotePanel.jsx:onSnapshot',
            message: 'votes_snapshot_error',
            data: { error: e instanceof Error ? e.message : String(e) },
            timestamp: Date.now(),
          }),
        }).catch(() => {})
        // #endregion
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
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/5e1b3999-6d8a-4d1f-a87f-6bd9f2a4d0da', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: 'debug-session',
        runId: 'run1',
        hypothesisId: 'H3',
        location: 'src/components/VotePanel.jsx:onVote',
        message: 'user_clicked_vote',
        data: { stance, canVote, localVote: localStorage.getItem(VOTE_LOCAL_KEY) ? true : false },
        timestamp: Date.now(),
      }),
    }).catch(() => {})
    // #endregion
    try {
      const res = await castVote(stance)
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/5e1b3999-6d8a-4d1f-a87f-6bd9f2a4d0da', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: 'debug-session',
          runId: 'run1',
          hypothesisId: 'H1',
          location: 'src/components/VotePanel.jsx:onVote',
          message: 'cast_vote_result',
          data: { stance, res, localVoteAfter: localStorage.getItem(VOTE_LOCAL_KEY) ? true : false },
          timestamp: Date.now(),
        }),
      }).catch(() => {})
      // #endregion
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
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/5e1b3999-6d8a-4d1f-a87f-6bd9f2a4d0da', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: 'debug-session',
          runId: 'run1',
          hypothesisId: 'H1',
          location: 'src/components/VotePanel.jsx:onVote',
          message: 'cast_vote_exception',
          data: { error: e instanceof Error ? e.message : String(e) },
          timestamp: Date.now(),
        }),
      }).catch(() => {})
      // #endregion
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


