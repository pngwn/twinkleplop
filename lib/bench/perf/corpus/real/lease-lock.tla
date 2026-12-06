----------------------------- MODULE LeaseLock -----------------------------
(***************************************************************************)
(* A lock service that hands out time-bounded leases. A client asks any   *)
(* server for the lock; a server grants it only once a majority of the     *)
(* servers agree that no other lease is live for the current epoch. A     *)
(* lease runs out after LeaseTicks ticks of a shared, coarse clock, and a  *)
(* holder that wants to keep the lock must renew it before then.           *)
(*                                                                         *)
(* The spec checks two things: at most one client believes it holds a     *)
(* live lease at any tick, and a client that keeps asking is eventually    *)
(* granted the lock once every live lease has run out.                     *)
(***************************************************************************)
EXTENDS Naturals, FiniteSets, Sequences, TLC

CONSTANTS
    Clients,        \* the clients that compete for the lock
    Servers,        \* the servers that vote on each grant
    LeaseTicks,     \* how many ticks a fresh lease stays live
    MaxEpoch,       \* bound on epochs, to keep the model finite
    MaxTick,        \* bound on the clock, likewise
    Nil             \* a value that is not a client

ASSUME ConstantsOK ==
    /\ Clients # {} /\ Servers # {}
    /\ Nil \notin Clients
    /\ LeaseTicks \in Nat \ {0}
    /\ MaxEpoch \in Nat /\ MaxTick \in Nat
    /\ IsFiniteSet(Servers)

-----------------------------------------------------------------------------
(***************************************************************************)
(* A quorum is any set of servers that holds more than half of them. Any   *)
(* two quorums share a server, which is the whole reason a grant voted by  *)
(* one quorum cannot race a grant voted by another.                        *)
(***************************************************************************)
Quorums == { Q \in SUBSET Servers : 2 * Cardinality(Q) > Cardinality(Servers) }

LEMMA QuorumsMeet == \A Q1, Q2 \in Quorums : Q1 \cap Q2 # {}

Epochs == 0..MaxEpoch
Ticks  == 0..MaxTick

Lease == [holder : Clients \cup {Nil}, epoch : Epochs, until : Ticks]

NoLease == [holder |-> Nil, epoch |-> 0, until |-> 0]

Message ==
         [type : {"ask"},   from : Clients, epoch : Epochs]
    \cup [type : {"vote"},  from : Servers, to : Clients, epoch : Epochs, until : Ticks]
    \cup [type : {"renew"}, from : Clients, epoch : Epochs]
    \cup [type : {"drop"},  from : Clients, epoch : Epochs]

VARIABLES
    now,        \* the shared clock
    promised,   \* promised[s] is the lease server s last voted for
    held,       \* held[c] is the lease client c believes it holds
    votes,      \* votes[c] is the set of servers that voted for c's ask
    asking,     \* the set of clients waiting for a grant
    msgs        \* every message ever sent; messages are never lost here

vars == << now, promised, held, votes, asking, msgs >>

TypeOK ==
    /\ now \in Ticks
    /\ promised \in [Servers -> Lease]
    /\ held \in [Clients -> Lease]
    /\ votes \in [Clients -> SUBSET Servers]
    /\ asking \subseteq Clients
    /\ msgs \subseteq Message

-----------------------------------------------------------------------------
(***************************************************************************)
(* Helpers. A lease is live while the clock has not passed its end.        *)
(***************************************************************************)
Live(l) == l.holder # Nil /\ now < l.until

Max(S) == CHOOSE x \in S : \A y \in S : y <= x

LatestEpoch == Max({ promised[s].epoch : s \in Servers })

Send(m) == msgs' = msgs \cup {m}

SentTo(c, e) == { m \in msgs : m.type = "vote" /\ m.to = c /\ m.epoch = e }

RECURSIVE SumOf(_)
SumOf(S) == IF S = {} THEN 0
            ELSE LET x == CHOOSE y \in S : TRUE
                 IN  x + SumOf(S \ {x})

Remaining(c) == IF Live(held[c]) THEN held[c].until - now ELSE 0

-----------------------------------------------------------------------------
Init ==
    /\ now = 0
    /\ promised = [s \in Servers |-> NoLease]
    /\ held = [c \in Clients |-> NoLease]
    /\ votes = [c \in Clients |-> {}]
    /\ asking = {}
    /\ msgs = {}

(***************************************************************************)
(* A client with no live lease asks for the lock at the next epoch.       *)
(***************************************************************************)
Ask(c) ==
    /\ c \notin asking
    /\ ~ Live(held[c])
    /\ LatestEpoch < MaxEpoch
    /\ asking' = asking \cup {c}
    /\ votes' = [votes EXCEPT ![c] = {}]
    /\ Send([type |-> "ask", from |-> c, epoch |-> LatestEpoch + 1])
    /\ UNCHANGED << now, promised, held >>

(***************************************************************************)
(* A server votes for an ask when it has no live promise of its own and    *)
(* the ask is for a newer epoch than any it has promised before.           *)
(***************************************************************************)
Vote(s) ==
    \E m \in msgs :
        /\ m.type = "ask"
        /\ m.epoch > promised[s].epoch
        /\ ~ Live(promised[s])
        /\ now + LeaseTicks <= MaxTick
        /\ LET l == [holder |-> m.from, epoch |-> m.epoch, until |-> now + LeaseTicks]
           IN  /\ promised' = [promised EXCEPT ![s] = l]
               /\ Send([type |-> "vote", from |-> s, to |-> m.from,
                        epoch |-> m.epoch, until |-> l.until])
        /\ UNCHANGED << now, held, votes, asking >>

(***************************************************************************)
(* A client counts the votes for its latest ask, and takes the lease once  *)
(* a quorum has voted. It takes the earliest end any voter promised, so    *)
(* it never believes in a lease longer than every voter does.              *)
(***************************************************************************)
Collect(c) ==
    /\ c \in asking
    /\ \E e \in Epochs :
          LET got   == SentTo(c, e)
              from  == { m.from : m \in got }
              until == CHOOSE t \in { m.until : m \in got } :
                           \A m \in got : t <= m.until
          IN  /\ from \in Quorums
              /\ held' = [held EXCEPT ![c] = [holder |-> c, epoch |-> e, until |-> until]]
              /\ votes' = [votes EXCEPT ![c] = from]
              /\ asking' = asking \ {c}
    /\ UNCHANGED << now, promised, msgs >>

(***************************************************************************)
(* A holder renews before its lease runs out. Every server that still      *)
(* promises the same lease extends it; the client extends its own view    *)
(* only by what a quorum has already extended.                             *)
(***************************************************************************)
Renew(c) ==
    /\ Live(held[c])
    /\ held[c].until - now <= 1
    /\ now + LeaseTicks <= MaxTick
    /\ LET same == { s \in Servers : promised[s].holder = c
                                     /\ promised[s].epoch = held[c].epoch }
       IN  /\ same \in Quorums
           /\ promised' = [s \in Servers |->
                              IF s \in same
                              THEN [promised[s] EXCEPT !.until = now + LeaseTicks]
                              ELSE promised[s]]
           /\ held' = [held EXCEPT ![c].until = now + LeaseTicks]
    /\ Send([type |-> "renew", from |-> c, epoch |-> held[c].epoch])
    /\ UNCHANGED << now, votes, asking >>

(***************************************************************************)
(* A holder may give the lock up early. Servers learn of it by message.   *)
(***************************************************************************)
Drop(c) ==
    /\ Live(held[c])
    /\ held' = [held EXCEPT ![c] = NoLease]
    /\ Send([type |-> "drop", from |-> c, epoch |-> held[c].epoch])
    /\ UNCHANGED << now, promised, votes, asking >>

Forget(s) ==
    \E m \in msgs :
        /\ m.type = "drop"
        /\ promised[s].holder = m.from
        /\ promised[s].epoch = m.epoch
        /\ promised' = [promised EXCEPT ![s].until = now]
        /\ UNCHANGED << now, held, votes, asking, msgs >>

(***************************************************************************)
(* The clock moves on only while no client would miss a renewal by it.    *)
(* Without this guard a renewal could race the tick it was meant to beat. *)
(***************************************************************************)
Tick ==
    /\ now < MaxTick
    /\ \A c \in Clients : Live(held[c]) => held[c].until > now + 1
    /\ now' = now + 1
    /\ UNCHANGED << promised, held, votes, asking, msgs >>

Next ==
    \/ Tick
    \/ \E c \in Clients : Ask(c) \/ Collect(c) \/ Renew(c) \/ Drop(c)
    \/ \E s \in Servers : Vote(s) \/ Forget(s)

Fairness ==
    /\ WF_vars(Tick)
    /\ \A c \in Clients : WF_vars(Collect(c))
    /\ \A s \in Servers : WF_vars(Vote(s)) /\ WF_vars(Forget(s))

Spec == Init /\ [][Next]_vars /\ Fairness

-----------------------------------------------------------------------------
(***************************************************************************)
(* Safety: no two clients hold live leases at once.                        *)
(***************************************************************************)
Exclusive ==
    \A c1, c2 \in Clients :
        (Live(held[c1]) /\ Live(held[c2])) => c1 = c2

(***************************************************************************)
(* A client's view of its lease never runs past what a quorum promised.   *)
(***************************************************************************)
Backed ==
    \A c \in Clients :
        Live(held[c]) =>
            \E Q \in Quorums :
                \A s \in Q : /\ promised[s].holder = c
                             /\ promised[s].epoch = held[c].epoch
                             /\ promised[s].until >= held[c].until

EpochsGrow ==
    [][\A s \in Servers : promised'[s].epoch >= promised[s].epoch]_vars

(***************************************************************************)
(* Liveness: a client that asks is granted the lock in the end, as long    *)
(* as the epochs have not run out.                                         *)
(***************************************************************************)
Granted(c) == Live(held[c])

EventuallyGranted ==
    \A c \in Clients : (c \in asking /\ LatestEpoch < MaxEpoch) ~> Granted(c)

NoStarvation == []<>(\A c \in Clients : ~ Live(held[c])) \/ <>[](now = MaxTick)

Inv == TypeOK /\ Exclusive /\ Backed

-----------------------------------------------------------------------------
(***************************************************************************)
(* The model checker cannot prove these for every size, so the proofs     *)
(* below sketch the argument for the safety part.                          *)
(***************************************************************************)
THEOREM TypeCorrect == Spec => []TypeOK
<1>1. Init => TypeOK
  BY DEF Init, TypeOK, NoLease, Lease
<1>2. TypeOK /\ [Next]_vars => TypeOK'
  <2> SUFFICES ASSUME TypeOK, [Next]_vars PROVE TypeOK'
    OBVIOUS
  <2>1. CASE Tick
    BY <2>1 DEF Tick, TypeOK, Ticks
  <2>2. ASSUME NEW c \in Clients, Ask(c) PROVE TypeOK'
    BY <2>2 DEF Ask, Send, TypeOK, Message, LatestEpoch, Max
  <2>3. ASSUME NEW c \in Clients, Collect(c) PROVE TypeOK'
    BY <2>3 DEF Collect, TypeOK, Lease, SentTo
  <2>4. ASSUME NEW s \in Servers, Vote(s) PROVE TypeOK'
    BY <2>4 DEF Vote, Send, TypeOK, Lease, Message
  <2>5. CASE UNCHANGED vars
    BY <2>5 DEF vars, TypeOK
  <2> QED
    BY <2>1, <2>2, <2>3, <2>4, <2>5 DEF Next
<1> QED
  BY <1>1, <1>2, PTL DEF Spec

THEOREM Safe == Spec => [](Exclusive /\ Backed)
<1> USE ConstantsOK, QuorumsMeet
<1>1. Backed => Exclusive
  <2> SUFFICES ASSUME Backed,
                      NEW c1 \in Clients, NEW c2 \in Clients,
                      Live(held[c1]), Live(held[c2])
               PROVE  c1 = c2
    BY DEF Exclusive
  <2>1. PICK Q1 \in Quorums : \A s \in Q1 : promised[s].holder = c1
    BY DEF Backed
  <2>2. PICK Q2 \in Quorums : \A s \in Q2 : promised[s].holder = c2
    BY DEF Backed
  <2>3. PICK s \in Q1 \cap Q2 : TRUE
    BY <2>1, <2>2, QuorumsMeet
  <2> QED
    BY <2>1, <2>2, <2>3
<1>2. Init => Backed
  BY DEF Init, Backed, Live, NoLease
<1>3. Backed /\ TypeOK /\ [Next]_vars => Backed'
  OMITTED
<1> QED
  BY <1>1, <1>2, <1>3, TypeCorrect, PTL DEF Spec

=============================================================================
