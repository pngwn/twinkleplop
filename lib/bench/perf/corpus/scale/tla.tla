\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
This text sits before the module, so SANY reads none of it: IF x THEN y.

------------------------------ MODULE Counter ------------------------------
EXTENDS Naturals, Sequences, TLC

CONSTANTS Procs, Limit
VARIABLES count, pc, log

vars == <<count, pc, log>>

ASSUME Limit \in Nat /\ Procs # {}

----------------------------------------------------------------------------

Init ==
    /\ count = [p \in Procs |-> 0]
    /\ pc = [p \in Procs |-> "ready"]
    /\ log = <<>>

Bump(p) ==
    /\ pc[p] = "ready"
    /\ count' = [count EXCEPT ![p] = @ + 1]
    /\ pc' = [pc EXCEPT ![p] = IF count[p] + 1 >= Limit THEN "done" ELSE @]
    /\ log' = Append(log, [proc |-> p, at |-> count[p]])

Total == LET Sum[S \in SUBSET Procs] ==
                 IF S = {} THEN 0
                 ELSE LET q == CHOOSE x \in S : TRUE
                      IN  count[q] + Sum[S \ {q}]
         IN  Sum[Procs]

Status(p) == CASE count[p] = 0 -> "idle"
               [] count[p] < Limit -> "busy"
               [] OTHER -> "done"

Next == \E p \in Procs : Bump(p)
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)
Live == \A p \in Procs : <>(pc[p] = "done") /\ (pc[p] = "ready" ~> pc[p] = "done")

a \oplus b == (a + b) % Limit
x^+ == x
f ++ g == f \o g

TypeOK ==
    /\ count \in [Procs -> 0..Limit]
    /\ DOMAIN log \subseteq Nat
    /\ \A i \in 1..Len(log) : log[i].proc \in Procs

Sorted == INSTANCE Sorting WITH Seq <- log
SortedOK == Sorted!IsSorted(log)
Merge == [x \in {1, 2} |-> x] @@ (3 :> 4)
Pairs == {<<a, b>> \in Procs \X Procs : a /= b}
Rec == [proc : Procs, at : Nat]
THEOREM Spec => []TypeOK

---- MODULE Inner ----
Hidden == UNCHANGED vars /\ ENABLED Next /\ SF_<<count>>(Next)
====
Outer == LAMBDA x : x + 1
=============================================================================
\* Modification History
This text after the module is not read either: LET a == 1 IN a


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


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


--------------------------- MODULE WorkQueuePCal ---------------------------
(***************************************************************************)
(* A bounded work queue shared by producers and workers. Producers put    *)
(* jobs on the queue and block while it is full; workers take jobs, may    *)
(* fail them, and put a failed job back at most MaxTries times before it  *)
(* is parked as dead. The algorithm is written in PlusCal and the         *)
(* translation below it is what the model checker reads.                  *)
(***************************************************************************)
EXTENDS Naturals, Sequences, FiniteSets, TLC

CONSTANTS Producers, Workers, Jobs, Capacity, MaxTries

ASSUME /\ Capacity \in Nat \ {0}
       /\ MaxTries \in Nat \ {0}
       /\ Producers \cap Workers = {}

(* --algorithm WorkQueue
variables
    queue = << >>,
    tries = [j \in Jobs |-> 0],
    done = {},
    dead = {},
    unsent = Jobs;

define
    Full == Len(queue) >= Capacity
    Settled == done \cup dead
    InFlight == { queue[i].job : i \in 1..Len(queue) }
    QueueOK == Len(queue) <= Capacity
    NoLostJob == Jobs = unsent \cup InFlight \cup Settled \cup
                        { j \in Jobs : tries[j] > 0 }
end define;

macro enqueue(job) begin
    await ~Full;
    queue := Append(queue, [job |-> job, try |-> tries[job]]);
end macro;

procedure retry(job)
variables left = MaxTries - tries[job];
begin
  Check:
    if left > 0 then
        tries[job] := tries[job] + 1;
      Requeue:
        enqueue(job);
    else
        dead := dead \cup {job};
    end if;
  Back:
    return;
end procedure;

fair process producer \in Producers
variables mine = {};
begin
  Pick:
    while unsent # {} do
        with j \in unsent do
            mine := mine \cup {j};
            unsent := unsent \ {j};
        end with;
      Put:
        with j \in mine do
            enqueue(j);
            mine := mine \ {j};
        end with;
    end while;
end process;

fair process worker \in Workers
variables current = << >>;
begin
  Take:
    while TRUE do
        await queue # << >>;
        current := Head(queue);
        queue := Tail(queue);
      Run:
        either
            done := done \cup {current.job};
        or
            call retry(current.job);
        end either;
      Clear:
        current := << >>;
    end while;
end process;

end algorithm; *)
\* BEGIN TRANSLATION (chksum(pcal) = "a41f20c7" /\ chksum(tla) = "5e2b19d0")
\* Process variable mine of process producer is one per producer.
VARIABLES queue, tries, done, dead, unsent, pc, stack

(* define statement *)
Full == Len(queue) >= Capacity
Settled == done \cup dead
InFlight == { queue[i].job : i \in 1..Len(queue) }
QueueOK == Len(queue) <= Capacity
NoLostJob == Jobs = unsent \cup InFlight \cup Settled \cup
                    { j \in Jobs : tries[j] > 0 }

VARIABLES job, left, mine, current

vars == << queue, tries, done, dead, unsent, pc, stack, job, left, mine,
           current >>

ProcSet == (Producers) \cup (Workers)

Init == (* Global variables *)
        /\ queue = << >>
        /\ tries = [j \in Jobs |-> 0]
        /\ done = {}
        /\ dead = {}
        /\ unsent = Jobs
        (* Procedure retry *)
        /\ job = [ self \in ProcSet |-> defaultInitValue]
        /\ left = [ self \in ProcSet |-> MaxTries - tries[job[self]]]
        (* Process producer *)
        /\ mine = [self \in Producers |-> {}]
        (* Process worker *)
        /\ current = [self \in Workers |-> << >>]
        /\ stack = [self \in ProcSet |-> << >>]
        /\ pc = [self \in ProcSet |-> CASE self \in Producers -> "Pick"
                                        [] self \in Workers -> "Take"]

Check(self) == /\ pc[self] = "Check"
               /\ IF left[self] > 0
                     THEN /\ tries' = [tries EXCEPT ![job[self]] = tries[job[self]] + 1]
                          /\ pc' = [pc EXCEPT ![self] = "Requeue"]
                          /\ dead' = dead
                     ELSE /\ dead' = (dead \cup {job[self]})
                          /\ pc' = [pc EXCEPT ![self] = "Back"]
                          /\ tries' = tries
               /\ UNCHANGED << queue, done, unsent, stack, job, left, mine,
                               current >>

Requeue(self) == /\ pc[self] = "Requeue"
                 /\ ~Full
                 /\ queue' = Append(queue, [job |-> job[self], try |-> tries[job[self]]])
                 /\ pc' = [pc EXCEPT ![self] = "Back"]
                 /\ UNCHANGED << tries, done, dead, unsent, stack, job, left,
                                 mine, current >>

Back(self) == /\ pc[self] = "Back"
              /\ pc' = [pc EXCEPT ![self] = Head(stack[self]).pc]
              /\ left' = [left EXCEPT ![self] = Head(stack[self]).left]
              /\ job' = [job EXCEPT ![self] = Head(stack[self]).job]
              /\ stack' = [stack EXCEPT ![self] = Tail(stack[self])]
              /\ UNCHANGED << queue, tries, done, dead, unsent, mine, current >>

retry(self) == Check(self) \/ Requeue(self) \/ Back(self)

Pick(self) == /\ pc[self] = "Pick"
              /\ IF unsent # {}
                    THEN /\ \E j \in unsent:
                              /\ mine' = [mine EXCEPT ![self] = mine[self] \cup {j}]
                              /\ unsent' = unsent \ {j}
                         /\ pc' = [pc EXCEPT ![self] = "Put"]
                    ELSE /\ pc' = [pc EXCEPT ![self] = "Done"]
                         /\ UNCHANGED << unsent, mine >>
              /\ UNCHANGED << queue, tries, done, dead, stack, job, left,
                              current >>

Put(self) == /\ pc[self] = "Put"
             /\ \E j \in mine[self]:
                  /\ ~Full
                  /\ queue' = Append(queue, [job |-> j, try |-> tries[j]])
                  /\ mine' = [mine EXCEPT ![self] = mine[self] \ {j}]
             /\ pc' = [pc EXCEPT ![self] = "Pick"]
             /\ UNCHANGED << tries, done, dead, unsent, stack, job, left,
                             current >>

producer(self) == Pick(self) \/ Put(self)

Take(self) == /\ pc[self] = "Take"
              /\ queue # << >>
              /\ current' = [current EXCEPT ![self] = Head(queue)]
              /\ queue' = Tail(queue)
              /\ pc' = [pc EXCEPT ![self] = "Run"]
              /\ UNCHANGED << tries, done, dead, unsent, stack, job, left,
                              mine >>

Run(self) == /\ pc[self] = "Run"
             /\ \/ /\ done' = (done \cup {current[self].job})
                   /\ pc' = [pc EXCEPT ![self] = "Clear"]
                   /\ UNCHANGED <<stack, job, left>>
                \/ /\ /\ job' = [job EXCEPT ![self] = current[self].job]
                      /\ stack' = [stack EXCEPT ![self] = << [ procedure |->  "retry",
                                                               pc        |->  "Clear",
                                                               left      |->  left[self],
                                                               job       |->  job[self] ] >>
                                                           \o stack[self]]
                   /\ left' = [left EXCEPT ![self] = MaxTries - tries[job'[self]]]
                   /\ pc' = [pc EXCEPT ![self] = "Check"]
                   /\ done' = done
             /\ UNCHANGED << queue, tries, dead, unsent, mine, current >>

Clear(self) == /\ pc[self] = "Clear"
               /\ current' = [current EXCEPT ![self] = << >>]
               /\ pc' = [pc EXCEPT ![self] = "Take"]
               /\ UNCHANGED << queue, tries, done, dead, unsent, stack, job,
                               left, mine >>

worker(self) == Take(self) \/ Run(self) \/ Clear(self)

(* Allow infinite stuttering to prevent deadlock on termination. *)
Terminating == /\ \A self \in ProcSet: pc[self] = "Done"
               /\ UNCHANGED vars

Next == (\E self \in ProcSet: retry(self))
           \/ (\E self \in Producers: producer(self))
           \/ (\E self \in Workers: worker(self))
           \/ Terminating

Spec == /\ Init /\ [][Next]_vars
        /\ \A self \in Producers : WF_vars(producer(self))
        /\ \A self \in Workers : WF_vars(worker(self)) /\ WF_vars(retry(self))

\* END TRANSLATION

-----------------------------------------------------------------------------
(***************************************************************************)
(* Every job is settled in the end, and a job is never both done and dead. *)
(***************************************************************************)
AllSettled == <>(Settled = Jobs)

Disjoint == done \cap dead = {}

TriesBounded == \A j \in Jobs : tries[j] <= MaxTries

StateConstraint == Len(queue) <= Capacity /\ \A j \in Jobs : tries[j] < 4

=============================================================================


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
This text sits before the module, so SANY reads none of it: IF x THEN y.

------------------------------ MODULE Counter ------------------------------
EXTENDS Naturals, Sequences, TLC

CONSTANTS Procs, Limit
VARIABLES count, pc, log

vars == <<count, pc, log>>

ASSUME Limit \in Nat /\ Procs # {}

----------------------------------------------------------------------------

Init ==
    /\ count = [p \in Procs |-> 0]
    /\ pc = [p \in Procs |-> "ready"]
    /\ log = <<>>

Bump(p) ==
    /\ pc[p] = "ready"
    /\ count' = [count EXCEPT ![p] = @ + 1]
    /\ pc' = [pc EXCEPT ![p] = IF count[p] + 1 >= Limit THEN "done" ELSE @]
    /\ log' = Append(log, [proc |-> p, at |-> count[p]])

Total == LET Sum[S \in SUBSET Procs] ==
                 IF S = {} THEN 0
                 ELSE LET q == CHOOSE x \in S : TRUE
                      IN  count[q] + Sum[S \ {q}]
         IN  Sum[Procs]

Status(p) == CASE count[p] = 0 -> "idle"
               [] count[p] < Limit -> "busy"
               [] OTHER -> "done"

Next == \E p \in Procs : Bump(p)
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)
Live == \A p \in Procs : <>(pc[p] = "done") /\ (pc[p] = "ready" ~> pc[p] = "done")

a \oplus b == (a + b) % Limit
x^+ == x
f ++ g == f \o g

TypeOK ==
    /\ count \in [Procs -> 0..Limit]
    /\ DOMAIN log \subseteq Nat
    /\ \A i \in 1..Len(log) : log[i].proc \in Procs

Sorted == INSTANCE Sorting WITH Seq <- log
SortedOK == Sorted!IsSorted(log)
Merge == [x \in {1, 2} |-> x] @@ (3 :> 4)
Pairs == {<<a, b>> \in Procs \X Procs : a /= b}
Rec == [proc : Procs, at : Nat]
THEOREM Spec => []TypeOK

---- MODULE Inner ----
Hidden == UNCHANGED vars /\ ENABLED Next /\ SF_<<count>>(Next)
====
Outer == LAMBDA x : x + 1
=============================================================================
\* Modification History
This text after the module is not read either: LET a == 1 IN a


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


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


--------------------------- MODULE WorkQueuePCal ---------------------------
(***************************************************************************)
(* A bounded work queue shared by producers and workers. Producers put    *)
(* jobs on the queue and block while it is full; workers take jobs, may    *)
(* fail them, and put a failed job back at most MaxTries times before it  *)
(* is parked as dead. The algorithm is written in PlusCal and the         *)
(* translation below it is what the model checker reads.                  *)
(***************************************************************************)
EXTENDS Naturals, Sequences, FiniteSets, TLC

CONSTANTS Producers, Workers, Jobs, Capacity, MaxTries

ASSUME /\ Capacity \in Nat \ {0}
       /\ MaxTries \in Nat \ {0}
       /\ Producers \cap Workers = {}

(* --algorithm WorkQueue
variables
    queue = << >>,
    tries = [j \in Jobs |-> 0],
    done = {},
    dead = {},
    unsent = Jobs;

define
    Full == Len(queue) >= Capacity
    Settled == done \cup dead
    InFlight == { queue[i].job : i \in 1..Len(queue) }
    QueueOK == Len(queue) <= Capacity
    NoLostJob == Jobs = unsent \cup InFlight \cup Settled \cup
                        { j \in Jobs : tries[j] > 0 }
end define;

macro enqueue(job) begin
    await ~Full;
    queue := Append(queue, [job |-> job, try |-> tries[job]]);
end macro;

procedure retry(job)
variables left = MaxTries - tries[job];
begin
  Check:
    if left > 0 then
        tries[job] := tries[job] + 1;
      Requeue:
        enqueue(job);
    else
        dead := dead \cup {job};
    end if;
  Back:
    return;
end procedure;

fair process producer \in Producers
variables mine = {};
begin
  Pick:
    while unsent # {} do
        with j \in unsent do
            mine := mine \cup {j};
            unsent := unsent \ {j};
        end with;
      Put:
        with j \in mine do
            enqueue(j);
            mine := mine \ {j};
        end with;
    end while;
end process;

fair process worker \in Workers
variables current = << >>;
begin
  Take:
    while TRUE do
        await queue # << >>;
        current := Head(queue);
        queue := Tail(queue);
      Run:
        either
            done := done \cup {current.job};
        or
            call retry(current.job);
        end either;
      Clear:
        current := << >>;
    end while;
end process;

end algorithm; *)
\* BEGIN TRANSLATION (chksum(pcal) = "a41f20c7" /\ chksum(tla) = "5e2b19d0")
\* Process variable mine of process producer is one per producer.
VARIABLES queue, tries, done, dead, unsent, pc, stack

(* define statement *)
Full == Len(queue) >= Capacity
Settled == done \cup dead
InFlight == { queue[i].job : i \in 1..Len(queue) }
QueueOK == Len(queue) <= Capacity
NoLostJob == Jobs = unsent \cup InFlight \cup Settled \cup
                    { j \in Jobs : tries[j] > 0 }

VARIABLES job, left, mine, current

vars == << queue, tries, done, dead, unsent, pc, stack, job, left, mine,
           current >>

ProcSet == (Producers) \cup (Workers)

Init == (* Global variables *)
        /\ queue = << >>
        /\ tries = [j \in Jobs |-> 0]
        /\ done = {}
        /\ dead = {}
        /\ unsent = Jobs
        (* Procedure retry *)
        /\ job = [ self \in ProcSet |-> defaultInitValue]
        /\ left = [ self \in ProcSet |-> MaxTries - tries[job[self]]]
        (* Process producer *)
        /\ mine = [self \in Producers |-> {}]
        (* Process worker *)
        /\ current = [self \in Workers |-> << >>]
        /\ stack = [self \in ProcSet |-> << >>]
        /\ pc = [self \in ProcSet |-> CASE self \in Producers -> "Pick"
                                        [] self \in Workers -> "Take"]

Check(self) == /\ pc[self] = "Check"
               /\ IF left[self] > 0
                     THEN /\ tries' = [tries EXCEPT ![job[self]] = tries[job[self]] + 1]
                          /\ pc' = [pc EXCEPT ![self] = "Requeue"]
                          /\ dead' = dead
                     ELSE /\ dead' = (dead \cup {job[self]})
                          /\ pc' = [pc EXCEPT ![self] = "Back"]
                          /\ tries' = tries
               /\ UNCHANGED << queue, done, unsent, stack, job, left, mine,
                               current >>

Requeue(self) == /\ pc[self] = "Requeue"
                 /\ ~Full
                 /\ queue' = Append(queue, [job |-> job[self], try |-> tries[job[self]]])
                 /\ pc' = [pc EXCEPT ![self] = "Back"]
                 /\ UNCHANGED << tries, done, dead, unsent, stack, job, left,
                                 mine, current >>

Back(self) == /\ pc[self] = "Back"
              /\ pc' = [pc EXCEPT ![self] = Head(stack[self]).pc]
              /\ left' = [left EXCEPT ![self] = Head(stack[self]).left]
              /\ job' = [job EXCEPT ![self] = Head(stack[self]).job]
              /\ stack' = [stack EXCEPT ![self] = Tail(stack[self])]
              /\ UNCHANGED << queue, tries, done, dead, unsent, mine, current >>

retry(self) == Check(self) \/ Requeue(self) \/ Back(self)

Pick(self) == /\ pc[self] = "Pick"
              /\ IF unsent # {}
                    THEN /\ \E j \in unsent:
                              /\ mine' = [mine EXCEPT ![self] = mine[self] \cup {j}]
                              /\ unsent' = unsent \ {j}
                         /\ pc' = [pc EXCEPT ![self] = "Put"]
                    ELSE /\ pc' = [pc EXCEPT ![self] = "Done"]
                         /\ UNCHANGED << unsent, mine >>
              /\ UNCHANGED << queue, tries, done, dead, stack, job, left,
                              current >>

Put(self) == /\ pc[self] = "Put"
             /\ \E j \in mine[self]:
                  /\ ~Full
                  /\ queue' = Append(queue, [job |-> j, try |-> tries[j]])
                  /\ mine' = [mine EXCEPT ![self] = mine[self] \ {j}]
             /\ pc' = [pc EXCEPT ![self] = "Pick"]
             /\ UNCHANGED << tries, done, dead, unsent, stack, job, left,
                             current >>

producer(self) == Pick(self) \/ Put(self)

Take(self) == /\ pc[self] = "Take"
              /\ queue # << >>
              /\ current' = [current EXCEPT ![self] = Head(queue)]
              /\ queue' = Tail(queue)
              /\ pc' = [pc EXCEPT ![self] = "Run"]
              /\ UNCHANGED << tries, done, dead, unsent, stack, job, left,
                              mine >>

Run(self) == /\ pc[self] = "Run"
             /\ \/ /\ done' = (done \cup {current[self].job})
                   /\ pc' = [pc EXCEPT ![self] = "Clear"]
                   /\ UNCHANGED <<stack, job, left>>
                \/ /\ /\ job' = [job EXCEPT ![self] = current[self].job]
                      /\ stack' = [stack EXCEPT ![self] = << [ procedure |->  "retry",
                                                               pc        |->  "Clear",
                                                               left      |->  left[self],
                                                               job       |->  job[self] ] >>
                                                           \o stack[self]]
                   /\ left' = [left EXCEPT ![self] = MaxTries - tries[job'[self]]]
                   /\ pc' = [pc EXCEPT ![self] = "Check"]
                   /\ done' = done
             /\ UNCHANGED << queue, tries, dead, unsent, mine, current >>

Clear(self) == /\ pc[self] = "Clear"
               /\ current' = [current EXCEPT ![self] = << >>]
               /\ pc' = [pc EXCEPT ![self] = "Take"]
               /\ UNCHANGED << queue, tries, done, dead, unsent, stack, job,
                               left, mine >>

worker(self) == Take(self) \/ Run(self) \/ Clear(self)

(* Allow infinite stuttering to prevent deadlock on termination. *)
Terminating == /\ \A self \in ProcSet: pc[self] = "Done"
               /\ UNCHANGED vars

Next == (\E self \in ProcSet: retry(self))
           \/ (\E self \in Producers: producer(self))
           \/ (\E self \in Workers: worker(self))
           \/ Terminating

Spec == /\ Init /\ [][Next]_vars
        /\ \A self \in Producers : WF_vars(producer(self))
        /\ \A self \in Workers : WF_vars(worker(self)) /\ WF_vars(retry(self))

\* END TRANSLATION

-----------------------------------------------------------------------------
(***************************************************************************)
(* Every job is settled in the end, and a job is never both done and dead. *)
(***************************************************************************)
AllSettled == <>(Settled = Jobs)

Disjoint == done \cap dead = {}

TriesBounded == \A j \in Jobs : tries[j] <= MaxTries

StateConstraint == Len(queue) <= Capacity /\ \A j \in Jobs : tries[j] < 4

=============================================================================


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
This text sits before the module, so SANY reads none of it: IF x THEN y.

------------------------------ MODULE Counter ------------------------------
EXTENDS Naturals, Sequences, TLC

CONSTANTS Procs, Limit
VARIABLES count, pc, log

vars == <<count, pc, log>>

ASSUME Limit \in Nat /\ Procs # {}

----------------------------------------------------------------------------

Init ==
    /\ count = [p \in Procs |-> 0]
    /\ pc = [p \in Procs |-> "ready"]
    /\ log = <<>>

Bump(p) ==
    /\ pc[p] = "ready"
    /\ count' = [count EXCEPT ![p] = @ + 1]
    /\ pc' = [pc EXCEPT ![p] = IF count[p] + 1 >= Limit THEN "done" ELSE @]
    /\ log' = Append(log, [proc |-> p, at |-> count[p]])

Total == LET Sum[S \in SUBSET Procs] ==
                 IF S = {} THEN 0
                 ELSE LET q == CHOOSE x \in S : TRUE
                      IN  count[q] + Sum[S \ {q}]
         IN  Sum[Procs]

Status(p) == CASE count[p] = 0 -> "idle"
               [] count[p] < Limit -> "busy"
               [] OTHER -> "done"

Next == \E p \in Procs : Bump(p)
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)
Live == \A p \in Procs : <>(pc[p] = "done") /\ (pc[p] = "ready" ~> pc[p] = "done")

a \oplus b == (a + b) % Limit
x^+ == x
f ++ g == f \o g

TypeOK ==
    /\ count \in [Procs -> 0..Limit]
    /\ DOMAIN log \subseteq Nat
    /\ \A i \in 1..Len(log) : log[i].proc \in Procs

Sorted == INSTANCE Sorting WITH Seq <- log
SortedOK == Sorted!IsSorted(log)
Merge == [x \in {1, 2} |-> x] @@ (3 :> 4)
Pairs == {<<a, b>> \in Procs \X Procs : a /= b}
Rec == [proc : Procs, at : Nat]
THEOREM Spec => []TypeOK

---- MODULE Inner ----
Hidden == UNCHANGED vars /\ ENABLED Next /\ SF_<<count>>(Next)
====
Outer == LAMBDA x : x + 1
=============================================================================
\* Modification History
This text after the module is not read either: LET a == 1 IN a


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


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


--------------------------- MODULE WorkQueuePCal ---------------------------
(***************************************************************************)
(* A bounded work queue shared by producers and workers. Producers put    *)
(* jobs on the queue and block while it is full; workers take jobs, may    *)
(* fail them, and put a failed job back at most MaxTries times before it  *)
(* is parked as dead. The algorithm is written in PlusCal and the         *)
(* translation below it is what the model checker reads.                  *)
(***************************************************************************)
EXTENDS Naturals, Sequences, FiniteSets, TLC

CONSTANTS Producers, Workers, Jobs, Capacity, MaxTries

ASSUME /\ Capacity \in Nat \ {0}
       /\ MaxTries \in Nat \ {0}
       /\ Producers \cap Workers = {}

(* --algorithm WorkQueue
variables
    queue = << >>,
    tries = [j \in Jobs |-> 0],
    done = {},
    dead = {},
    unsent = Jobs;

define
    Full == Len(queue) >= Capacity
    Settled == done \cup dead
    InFlight == { queue[i].job : i \in 1..Len(queue) }
    QueueOK == Len(queue) <= Capacity
    NoLostJob == Jobs = unsent \cup InFlight \cup Settled \cup
                        { j \in Jobs : tries[j] > 0 }
end define;

macro enqueue(job) begin
    await ~Full;
    queue := Append(queue, [job |-> job, try |-> tries[job]]);
end macro;

procedure retry(job)
variables left = MaxTries - tries[job];
begin
  Check:
    if left > 0 then
        tries[job] := tries[job] + 1;
      Requeue:
        enqueue(job);
    else
        dead := dead \cup {job};
    end if;
  Back:
    return;
end procedure;

fair process producer \in Producers
variables mine = {};
begin
  Pick:
    while unsent # {} do
        with j \in unsent do
            mine := mine \cup {j};
            unsent := unsent \ {j};
        end with;
      Put:
        with j \in mine do
            enqueue(j);
            mine := mine \ {j};
        end with;
    end while;
end process;

fair process worker \in Workers
variables current = << >>;
begin
  Take:
    while TRUE do
        await queue # << >>;
        current := Head(queue);
        queue := Tail(queue);
      Run:
        either
            done := done \cup {current.job};
        or
            call retry(current.job);
        end either;
      Clear:
        current := << >>;
    end while;
end process;

end algorithm; *)
\* BEGIN TRANSLATION (chksum(pcal) = "a41f20c7" /\ chksum(tla) = "5e2b19d0")
\* Process variable mine of process producer is one per producer.
VARIABLES queue, tries, done, dead, unsent, pc, stack

(* define statement *)
Full == Len(queue) >= Capacity
Settled == done \cup dead
InFlight == { queue[i].job : i \in 1..Len(queue) }
QueueOK == Len(queue) <= Capacity
NoLostJob == Jobs = unsent \cup InFlight \cup Settled \cup
                    { j \in Jobs : tries[j] > 0 }

VARIABLES job, left, mine, current

vars == << queue, tries, done, dead, unsent, pc, stack, job, left, mine,
           current >>

ProcSet == (Producers) \cup (Workers)

Init == (* Global variables *)
        /\ queue = << >>
        /\ tries = [j \in Jobs |-> 0]
        /\ done = {}
        /\ dead = {}
        /\ unsent = Jobs
        (* Procedure retry *)
        /\ job = [ self \in ProcSet |-> defaultInitValue]
        /\ left = [ self \in ProcSet |-> MaxTries - tries[job[self]]]
        (* Process producer *)
        /\ mine = [self \in Producers |-> {}]
        (* Process worker *)
        /\ current = [self \in Workers |-> << >>]
        /\ stack = [self \in ProcSet |-> << >>]
        /\ pc = [self \in ProcSet |-> CASE self \in Producers -> "Pick"
                                        [] self \in Workers -> "Take"]

Check(self) == /\ pc[self] = "Check"
               /\ IF left[self] > 0
                     THEN /\ tries' = [tries EXCEPT ![job[self]] = tries[job[self]] + 1]
                          /\ pc' = [pc EXCEPT ![self] = "Requeue"]
                          /\ dead' = dead
                     ELSE /\ dead' = (dead \cup {job[self]})
                          /\ pc' = [pc EXCEPT ![self] = "Back"]
                          /\ tries' = tries
               /\ UNCHANGED << queue, done, unsent, stack, job, left, mine,
                               current >>

Requeue(self) == /\ pc[self] = "Requeue"
                 /\ ~Full
                 /\ queue' = Append(queue, [job |-> job[self], try |-> tries[job[self]]])
                 /\ pc' = [pc EXCEPT ![self] = "Back"]
                 /\ UNCHANGED << tries, done, dead, unsent, stack, job, left,
                                 mine, current >>

Back(self) == /\ pc[self] = "Back"
              /\ pc' = [pc EXCEPT ![self] = Head(stack[self]).pc]
              /\ left' = [left EXCEPT ![self] = Head(stack[self]).left]
              /\ job' = [job EXCEPT ![self] = Head(stack[self]).job]
              /\ stack' = [stack EXCEPT ![self] = Tail(stack[self])]
              /\ UNCHANGED << queue, tries, done, dead, unsent, mine, current >>

retry(self) == Check(self) \/ Requeue(self) \/ Back(self)

Pick(self) == /\ pc[self] = "Pick"
              /\ IF unsent # {}
                    THEN /\ \E j \in unsent:
                              /\ mine' = [mine EXCEPT ![self] = mine[self] \cup {j}]
                              /\ unsent' = unsent \ {j}
                         /\ pc' = [pc EXCEPT ![self] = "Put"]
                    ELSE /\ pc' = [pc EXCEPT ![self] = "Done"]
                         /\ UNCHANGED << unsent, mine >>
              /\ UNCHANGED << queue, tries, done, dead, stack, job, left,
                              current >>

Put(self) == /\ pc[self] = "Put"
             /\ \E j \in mine[self]:
                  /\ ~Full
                  /\ queue' = Append(queue, [job |-> j, try |-> tries[j]])
                  /\ mine' = [mine EXCEPT ![self] = mine[self] \ {j}]
             /\ pc' = [pc EXCEPT ![self] = "Pick"]
             /\ UNCHANGED << tries, done, dead, unsent, stack, job, left,
                             current >>

producer(self) == Pick(self) \/ Put(self)

Take(self) == /\ pc[self] = "Take"
              /\ queue # << >>
              /\ current' = [current EXCEPT ![self] = Head(queue)]
              /\ queue' = Tail(queue)
              /\ pc' = [pc EXCEPT ![self] = "Run"]
              /\ UNCHANGED << tries, done, dead, unsent, stack, job, left,
                              mine >>

Run(self) == /\ pc[self] = "Run"
             /\ \/ /\ done' = (done \cup {current[self].job})
                   /\ pc' = [pc EXCEPT ![self] = "Clear"]
                   /\ UNCHANGED <<stack, job, left>>
                \/ /\ /\ job' = [job EXCEPT ![self] = current[self].job]
                      /\ stack' = [stack EXCEPT ![self] = << [ procedure |->  "retry",
                                                               pc        |->  "Clear",
                                                               left      |->  left[self],
                                                               job       |->  job[self] ] >>
                                                           \o stack[self]]
                   /\ left' = [left EXCEPT ![self] = MaxTries - tries[job'[self]]]
                   /\ pc' = [pc EXCEPT ![self] = "Check"]
                   /\ done' = done
             /\ UNCHANGED << queue, tries, dead, unsent, mine, current >>

Clear(self) == /\ pc[self] = "Clear"
               /\ current' = [current EXCEPT ![self] = << >>]
               /\ pc' = [pc EXCEPT ![self] = "Take"]
               /\ UNCHANGED << queue, tries, done, dead, unsent, stack, job,
                               left, mine >>

worker(self) == Take(self) \/ Run(self) \/ Clear(self)

(* Allow infinite stuttering to prevent deadlock on termination. *)
Terminating == /\ \A self \in ProcSet: pc[self] = "Done"
               /\ UNCHANGED vars

Next == (\E self \in ProcSet: retry(self))
           \/ (\E self \in Producers: producer(self))
           \/ (\E self \in Workers: worker(self))
           \/ Terminating

Spec == /\ Init /\ [][Next]_vars
        /\ \A self \in Producers : WF_vars(producer(self))
        /\ \A self \in Workers : WF_vars(worker(self)) /\ WF_vars(retry(self))

\* END TRANSLATION

-----------------------------------------------------------------------------
(***************************************************************************)
(* Every job is settled in the end, and a job is never both done and dead. *)
(***************************************************************************)
AllSettled == <>(Settled = Jobs)

Disjoint == done \cap dead = {}

TriesBounded == \A j \in Jobs : tries[j] <= MaxTries

StateConstraint == Len(queue) <= Capacity /\ \A j \in Jobs : tries[j] < 4

=============================================================================


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
This text sits before the module, so SANY reads none of it: IF x THEN y.

------------------------------ MODULE Counter ------------------------------
EXTENDS Naturals, Sequences, TLC

CONSTANTS Procs, Limit
VARIABLES count, pc, log

vars == <<count, pc, log>>

ASSUME Limit \in Nat /\ Procs # {}

----------------------------------------------------------------------------

Init ==
    /\ count = [p \in Procs |-> 0]
    /\ pc = [p \in Procs |-> "ready"]
    /\ log = <<>>

Bump(p) ==
    /\ pc[p] = "ready"
    /\ count' = [count EXCEPT ![p] = @ + 1]
    /\ pc' = [pc EXCEPT ![p] = IF count[p] + 1 >= Limit THEN "done" ELSE @]
    /\ log' = Append(log, [proc |-> p, at |-> count[p]])

Total == LET Sum[S \in SUBSET Procs] ==
                 IF S = {} THEN 0
                 ELSE LET q == CHOOSE x \in S : TRUE
                      IN  count[q] + Sum[S \ {q}]
         IN  Sum[Procs]

Status(p) == CASE count[p] = 0 -> "idle"
               [] count[p] < Limit -> "busy"
               [] OTHER -> "done"

Next == \E p \in Procs : Bump(p)
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)
Live == \A p \in Procs : <>(pc[p] = "done") /\ (pc[p] = "ready" ~> pc[p] = "done")

a \oplus b == (a + b) % Limit
x^+ == x
f ++ g == f \o g

TypeOK ==
    /\ count \in [Procs -> 0..Limit]
    /\ DOMAIN log \subseteq Nat
    /\ \A i \in 1..Len(log) : log[i].proc \in Procs

Sorted == INSTANCE Sorting WITH Seq <- log
SortedOK == Sorted!IsSorted(log)
Merge == [x \in {1, 2} |-> x] @@ (3 :> 4)
Pairs == {<<a, b>> \in Procs \X Procs : a /= b}
Rec == [proc : Procs, at : Nat]
THEOREM Spec => []TypeOK

---- MODULE Inner ----
Hidden == UNCHANGED vars /\ ENABLED Next /\ SF_<<count>>(Next)
====
Outer == LAMBDA x : x + 1
=============================================================================
\* Modification History
This text after the module is not read either: LET a == 1 IN a


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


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


--------------------------- MODULE WorkQueuePCal ---------------------------
(***************************************************************************)
(* A bounded work queue shared by producers and workers. Producers put    *)
(* jobs on the queue and block while it is full; workers take jobs, may    *)
(* fail them, and put a failed job back at most MaxTries times before it  *)
(* is parked as dead. The algorithm is written in PlusCal and the         *)
(* translation below it is what the model checker reads.                  *)
(***************************************************************************)
EXTENDS Naturals, Sequences, FiniteSets, TLC

CONSTANTS Producers, Workers, Jobs, Capacity, MaxTries

ASSUME /\ Capacity \in Nat \ {0}
       /\ MaxTries \in Nat \ {0}
       /\ Producers \cap Workers = {}

(* --algorithm WorkQueue
variables
    queue = << >>,
    tries = [j \in Jobs |-> 0],
    done = {},
    dead = {},
    unsent = Jobs;

define
    Full == Len(queue) >= Capacity
    Settled == done \cup dead
    InFlight == { queue[i].job : i \in 1..Len(queue) }
    QueueOK == Len(queue) <= Capacity
    NoLostJob == Jobs = unsent \cup InFlight \cup Settled \cup
                        { j \in Jobs : tries[j] > 0 }
end define;

macro enqueue(job) begin
    await ~Full;
    queue := Append(queue, [job |-> job, try |-> tries[job]]);
end macro;

procedure retry(job)
variables left = MaxTries - tries[job];
begin
  Check:
    if left > 0 then
        tries[job] := tries[job] + 1;
      Requeue:
        enqueue(job);
    else
        dead := dead \cup {job};
    end if;
  Back:
    return;
end procedure;

fair process producer \in Producers
variables mine = {};
begin
  Pick:
    while unsent # {} do
        with j \in unsent do
            mine := mine \cup {j};
            unsent := unsent \ {j};
        end with;
      Put:
        with j \in mine do
            enqueue(j);
            mine := mine \ {j};
        end with;
    end while;
end process;

fair process worker \in Workers
variables current = << >>;
begin
  Take:
    while TRUE do
        await queue # << >>;
        current := Head(queue);
        queue := Tail(queue);
      Run:
        either
            done := done \cup {current.job};
        or
            call retry(current.job);
        end either;
      Clear:
        current := << >>;
    end while;
end process;

end algorithm; *)
\* BEGIN TRANSLATION (chksum(pcal) = "a41f20c7" /\ chksum(tla) = "5e2b19d0")
\* Process variable mine of process producer is one per producer.
VARIABLES queue, tries, done, dead, unsent, pc, stack

(* define statement *)
Full == Len(queue) >= Capacity
Settled == done \cup dead
InFlight == { queue[i].job : i \in 1..Len(queue) }
QueueOK == Len(queue) <= Capacity
NoLostJob == Jobs = unsent \cup InFlight \cup Settled \cup
                    { j \in Jobs : tries[j] > 0 }

VARIABLES job, left, mine, current

vars == << queue, tries, done, dead, unsent, pc, stack, job, left, mine,
           current >>

ProcSet == (Producers) \cup (Workers)

Init == (* Global variables *)
        /\ queue = << >>
        /\ tries = [j \in Jobs |-> 0]
        /\ done = {}
        /\ dead = {}
        /\ unsent = Jobs
        (* Procedure retry *)
        /\ job = [ self \in ProcSet |-> defaultInitValue]
        /\ left = [ self \in ProcSet |-> MaxTries - tries[job[self]]]
        (* Process producer *)
        /\ mine = [self \in Producers |-> {}]
        (* Process worker *)
        /\ current = [self \in Workers |-> << >>]
        /\ stack = [self \in ProcSet |-> << >>]
        /\ pc = [self \in ProcSet |-> CASE self \in Producers -> "Pick"
                                        [] self \in Workers -> "Take"]

Check(self) == /\ pc[self] = "Check"
               /\ IF left[self] > 0
                     THEN /\ tries' = [tries EXCEPT ![job[self]] = tries[job[self]] + 1]
                          /\ pc' = [pc EXCEPT ![self] = "Requeue"]
                          /\ dead' = dead
                     ELSE /\ dead' = (dead \cup {job[self]})
                          /\ pc' = [pc EXCEPT ![self] = "Back"]
                          /\ tries' = tries
               /\ UNCHANGED << queue, done, unsent, stack, job, left, mine,
                               current >>

Requeue(self) == /\ pc[self] = "Requeue"
                 /\ ~Full
                 /\ queue' = Append(queue, [job |-> job[self], try |-> tries[job[self]]])
                 /\ pc' = [pc EXCEPT ![self] = "Back"]
                 /\ UNCHANGED << tries, done, dead, unsent, stack, job, left,
                                 mine, current >>

Back(self) == /\ pc[self] = "Back"
              /\ pc' = [pc EXCEPT ![self] = Head(stack[self]).pc]
              /\ left' = [left EXCEPT ![self] = Head(stack[self]).left]
              /\ job' = [job EXCEPT ![self] = Head(stack[self]).job]
              /\ stack' = [stack EXCEPT ![self] = Tail(stack[self])]
              /\ UNCHANGED << queue, tries, done, dead, unsent, mine, current >>

retry(self) == Check(self) \/ Requeue(self) \/ Back(self)

Pick(self) == /\ pc[self] = "Pick"
              /\ IF unsent # {}
                    THEN /\ \E j \in unsent:
                              /\ mine' = [mine EXCEPT ![self] = mine[self] \cup {j}]
                              /\ unsent' = unsent \ {j}
                         /\ pc' = [pc EXCEPT ![self] = "Put"]
                    ELSE /\ pc' = [pc EXCEPT ![self] = "Done"]
                         /\ UNCHANGED << unsent, mine >>
              /\ UNCHANGED << queue, tries, done, dead, stack, job, left,
                              current >>

Put(self) == /\ pc[self] = "Put"
             /\ \E j \in mine[self]:
                  /\ ~Full
                  /\ queue' = Append(queue, [job |-> j, try |-> tries[j]])
                  /\ mine' = [mine EXCEPT ![self] = mine[self] \ {j}]
             /\ pc' = [pc EXCEPT ![self] = "Pick"]
             /\ UNCHANGED << tries, done, dead, unsent, stack, job, left,
                             current >>

producer(self) == Pick(self) \/ Put(self)

Take(self) == /\ pc[self] = "Take"
              /\ queue # << >>
              /\ current' = [current EXCEPT ![self] = Head(queue)]
              /\ queue' = Tail(queue)
              /\ pc' = [pc EXCEPT ![self] = "Run"]
              /\ UNCHANGED << tries, done, dead, unsent, stack, job, left,
                              mine >>

Run(self) == /\ pc[self] = "Run"
             /\ \/ /\ done' = (done \cup {current[self].job})
                   /\ pc' = [pc EXCEPT ![self] = "Clear"]
                   /\ UNCHANGED <<stack, job, left>>
                \/ /\ /\ job' = [job EXCEPT ![self] = current[self].job]
                      /\ stack' = [stack EXCEPT ![self] = << [ procedure |->  "retry",
                                                               pc        |->  "Clear",
                                                               left      |->  left[self],
                                                               job       |->  job[self] ] >>
                                                           \o stack[self]]
                   /\ left' = [left EXCEPT ![self] = MaxTries - tries[job'[self]]]
                   /\ pc' = [pc EXCEPT ![self] = "Check"]
                   /\ done' = done
             /\ UNCHANGED << queue, tries, dead, unsent, mine, current >>

Clear(self) == /\ pc[self] = "Clear"
               /\ current' = [current EXCEPT ![self] = << >>]
               /\ pc' = [pc EXCEPT ![self] = "Take"]
               /\ UNCHANGED << queue, tries, done, dead, unsent, stack, job,
                               left, mine >>

worker(self) == Take(self) \/ Run(self) \/ Clear(self)

(* Allow infinite stuttering to prevent deadlock on termination. *)
Terminating == /\ \A self \in ProcSet: pc[self] = "Done"
               /\ UNCHANGED vars

Next == (\E self \in ProcSet: retry(self))
           \/ (\E self \in Producers: producer(self))
           \/ (\E self \in Workers: worker(self))
           \/ Terminating

Spec == /\ Init /\ [][Next]_vars
        /\ \A self \in Producers : WF_vars(producer(self))
        /\ \A self \in Workers : WF_vars(worker(self)) /\ WF_vars(retry(self))

\* END TRANSLATION

-----------------------------------------------------------------------------
(***************************************************************************)
(* Every job is settled in the end, and a job is never both done and dead. *)
(***************************************************************************)
AllSettled == <>(Settled = Jobs)

Disjoint == done \cap dead = {}

TriesBounded == \A j \in Jobs : tries[j] <= MaxTries

StateConstraint == Len(queue) <= Capacity /\ \A j \in Jobs : tries[j] < 4

=============================================================================


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
This text sits before the module, so SANY reads none of it: IF x THEN y.

------------------------------ MODULE Counter ------------------------------
EXTENDS Naturals, Sequences, TLC

CONSTANTS Procs, Limit
VARIABLES count, pc, log

vars == <<count, pc, log>>

ASSUME Limit \in Nat /\ Procs # {}

----------------------------------------------------------------------------

Init ==
    /\ count = [p \in Procs |-> 0]
    /\ pc = [p \in Procs |-> "ready"]
    /\ log = <<>>

Bump(p) ==
    /\ pc[p] = "ready"
    /\ count' = [count EXCEPT ![p] = @ + 1]
    /\ pc' = [pc EXCEPT ![p] = IF count[p] + 1 >= Limit THEN "done" ELSE @]
    /\ log' = Append(log, [proc |-> p, at |-> count[p]])

Total == LET Sum[S \in SUBSET Procs] ==
                 IF S = {} THEN 0
                 ELSE LET q == CHOOSE x \in S : TRUE
                      IN  count[q] + Sum[S \ {q}]
         IN  Sum[Procs]

Status(p) == CASE count[p] = 0 -> "idle"
               [] count[p] < Limit -> "busy"
               [] OTHER -> "done"

Next == \E p \in Procs : Bump(p)
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)
Live == \A p \in Procs : <>(pc[p] = "done") /\ (pc[p] = "ready" ~> pc[p] = "done")

a \oplus b == (a + b) % Limit
x^+ == x
f ++ g == f \o g

TypeOK ==
    /\ count \in [Procs -> 0..Limit]
    /\ DOMAIN log \subseteq Nat
    /\ \A i \in 1..Len(log) : log[i].proc \in Procs

Sorted == INSTANCE Sorting WITH Seq <- log
SortedOK == Sorted!IsSorted(log)
Merge == [x \in {1, 2} |-> x] @@ (3 :> 4)
Pairs == {<<a, b>> \in Procs \X Procs : a /= b}
Rec == [proc : Procs, at : Nat]
THEOREM Spec => []TypeOK

---- MODULE Inner ----
Hidden == UNCHANGED vars /\ ENABLED Next /\ SF_<<count>>(Next)
====
Outer == LAMBDA x : x + 1
=============================================================================
\* Modification History
This text after the module is not read either: LET a == 1 IN a


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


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


--------------------------- MODULE WorkQueuePCal ---------------------------
(***************************************************************************)
(* A bounded work queue shared by producers and workers. Producers put    *)
(* jobs on the queue and block while it is full; workers take jobs, may    *)
(* fail them, and put a failed job back at most MaxTries times before it  *)
(* is parked as dead. The algorithm is written in PlusCal and the         *)
(* translation below it is what the model checker reads.                  *)
(***************************************************************************)
EXTENDS Naturals, Sequences, FiniteSets, TLC

CONSTANTS Producers, Workers, Jobs, Capacity, MaxTries

ASSUME /\ Capacity \in Nat \ {0}
       /\ MaxTries \in Nat \ {0}
       /\ Producers \cap Workers = {}

(* --algorithm WorkQueue
variables
    queue = << >>,
    tries = [j \in Jobs |-> 0],
    done = {},
    dead = {},
    unsent = Jobs;

define
    Full == Len(queue) >= Capacity
    Settled == done \cup dead
    InFlight == { queue[i].job : i \in 1..Len(queue) }
    QueueOK == Len(queue) <= Capacity
    NoLostJob == Jobs = unsent \cup InFlight \cup Settled \cup
                        { j \in Jobs : tries[j] > 0 }
end define;

macro enqueue(job) begin
    await ~Full;
    queue := Append(queue, [job |-> job, try |-> tries[job]]);
end macro;

procedure retry(job)
variables left = MaxTries - tries[job];
begin
  Check:
    if left > 0 then
        tries[job] := tries[job] + 1;
      Requeue:
        enqueue(job);
    else
        dead := dead \cup {job};
    end if;
  Back:
    return;
end procedure;

fair process producer \in Producers
variables mine = {};
begin
  Pick:
    while unsent # {} do
        with j \in unsent do
            mine := mine \cup {j};
            unsent := unsent \ {j};
        end with;
      Put:
        with j \in mine do
            enqueue(j);
            mine := mine \ {j};
        end with;
    end while;
end process;

fair process worker \in Workers
variables current = << >>;
begin
  Take:
    while TRUE do
        await queue # << >>;
        current := Head(queue);
        queue := Tail(queue);
      Run:
        either
            done := done \cup {current.job};
        or
            call retry(current.job);
        end either;
      Clear:
        current := << >>;
    end while;
end process;

end algorithm; *)
\* BEGIN TRANSLATION (chksum(pcal) = "a41f20c7" /\ chksum(tla) = "5e2b19d0")
\* Process variable mine of process producer is one per producer.
VARIABLES queue, tries, done, dead, unsent, pc, stack

(* define statement *)
Full == Len(queue) >= Capacity
Settled == done \cup dead
InFlight == { queue[i].job : i \in 1..Len(queue) }
QueueOK == Len(queue) <= Capacity
NoLostJob == Jobs = unsent \cup InFlight \cup Settled \cup
                    { j \in Jobs : tries[j] > 0 }

VARIABLES job, left, mine, current

vars == << queue, tries, done, dead, unsent, pc, stack, job, left, mine,
           current >>

ProcSet == (Producers) \cup (Workers)

Init == (* Global variables *)
        /\ queue = << >>
        /\ tries = [j \in Jobs |-> 0]
        /\ done = {}
        /\ dead = {}
        /\ unsent = Jobs
        (* Procedure retry *)
        /\ job = [ self \in ProcSet |-> defaultInitValue]
        /\ left = [ self \in ProcSet |-> MaxTries - tries[job[self]]]
        (* Process producer *)
        /\ mine = [self \in Producers |-> {}]
        (* Process worker *)
        /\ current = [self \in Workers |-> << >>]
        /\ stack = [self \in ProcSet |-> << >>]
        /\ pc = [self \in ProcSet |-> CASE self \in Producers -> "Pick"
                                        [] self \in Workers -> "Take"]

Check(self) == /\ pc[self] = "Check"
               /\ IF left[self] > 0
                     THEN /\ tries' = [tries EXCEPT ![job[self]] = tries[job[self]] + 1]
                          /\ pc' = [pc EXCEPT ![self] = "Requeue"]
                          /\ dead' = dead
                     ELSE /\ dead' = (dead \cup {job[self]})
                          /\ pc' = [pc EXCEPT ![self] = "Back"]
                          /\ tries' = tries
               /\ UNCHANGED << queue, done, unsent, stack, job, left, mine,
                               current >>

Requeue(self) == /\ pc[self] = "Requeue"
                 /\ ~Full
                 /\ queue' = Append(queue, [job |-> job[self], try |-> tries[job[self]]])
                 /\ pc' = [pc EXCEPT ![self] = "Back"]
                 /\ UNCHANGED << tries, done, dead, unsent, stack, job, left,
                                 mine, current >>

Back(self) == /\ pc[self] = "Back"
              /\ pc' = [pc EXCEPT ![self] = Head(stack[self]).pc]
              /\ left' = [left EXCEPT ![self] = Head(stack[self]).left]
              /\ job' = [job EXCEPT ![self] = Head(stack[self]).job]
              /\ stack' = [stack EXCEPT ![self] = Tail(stack[self])]
              /\ UNCHANGED << queue, tries, done, dead, unsent, mine, current >>

retry(self) == Check(self) \/ Requeue(self) \/ Back(self)

Pick(self) == /\ pc[self] = "Pick"
              /\ IF unsent # {}
                    THEN /\ \E j \in unsent:
                              /\ mine' = [mine EXCEPT ![self] = mine[self] \cup {j}]
                              /\ unsent' = unsent \ {j}
                         /\ pc' = [pc EXCEPT ![self] = "Put"]
                    ELSE /\ pc' = [pc EXCEPT ![self] = "Done"]
                         /\ UNCHANGED << unsent, mine >>
              /\ UNCHANGED << queue, tries, done, dead, stack, job, left,
                              current >>

Put(self) == /\ pc[self] = "Put"
             /\ \E j \in mine[self]:
                  /\ ~Full
                  /\ queue' = Append(queue, [job |-> j, try |-> tries[j]])
                  /\ mine' = [mine EXCEPT ![self] = mine[self] \ {j}]
             /\ pc' = [pc EXCEPT ![self] = "Pick"]
             /\ UNCHANGED << tries, done, dead, unsent, stack, job, left,
                             current >>

producer(self) == Pick(self) \/ Put(self)

Take(self) == /\ pc[self] = "Take"
              /\ queue # << >>
              /\ current' = [current EXCEPT ![self] = Head(queue)]
              /\ queue' = Tail(queue)
              /\ pc' = [pc EXCEPT ![self] = "Run"]
              /\ UNCHANGED << tries, done, dead, unsent, stack, job, left,
                              mine >>

Run(self) == /\ pc[self] = "Run"
             /\ \/ /\ done' = (done \cup {current[self].job})
                   /\ pc' = [pc EXCEPT ![self] = "Clear"]
                   /\ UNCHANGED <<stack, job, left>>
                \/ /\ /\ job' = [job EXCEPT ![self] = current[self].job]
                      /\ stack' = [stack EXCEPT ![self] = << [ procedure |->  "retry",
                                                               pc        |->  "Clear",
                                                               left      |->  left[self],
                                                               job       |->  job[self] ] >>
                                                           \o stack[self]]
                   /\ left' = [left EXCEPT ![self] = MaxTries - tries[job'[self]]]
                   /\ pc' = [pc EXCEPT ![self] = "Check"]
                   /\ done' = done
             /\ UNCHANGED << queue, tries, dead, unsent, mine, current >>

Clear(self) == /\ pc[self] = "Clear"
               /\ current' = [current EXCEPT ![self] = << >>]
               /\ pc' = [pc EXCEPT ![self] = "Take"]
               /\ UNCHANGED << queue, tries, done, dead, unsent, stack, job,
                               left, mine >>

worker(self) == Take(self) \/ Run(self) \/ Clear(self)

(* Allow infinite stuttering to prevent deadlock on termination. *)
Terminating == /\ \A self \in ProcSet: pc[self] = "Done"
               /\ UNCHANGED vars

Next == (\E self \in ProcSet: retry(self))
           \/ (\E self \in Producers: producer(self))
           \/ (\E self \in Workers: worker(self))
           \/ Terminating

Spec == /\ Init /\ [][Next]_vars
        /\ \A self \in Producers : WF_vars(producer(self))
        /\ \A self \in Workers : WF_vars(worker(self)) /\ WF_vars(retry(self))

\* END TRANSLATION

-----------------------------------------------------------------------------
(***************************************************************************)
(* Every job is settled in the end, and a job is never both done and dead. *)
(***************************************************************************)
AllSettled == <>(Settled = Jobs)

Disjoint == done \cap dead = {}

TriesBounded == \A j \in Jobs : tries[j] <= MaxTries

StateConstraint == Len(queue) <= Capacity /\ \A j \in Jobs : tries[j] < 4

=============================================================================


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
This text sits before the module, so SANY reads none of it: IF x THEN y.

------------------------------ MODULE Counter ------------------------------
EXTENDS Naturals, Sequences, TLC

CONSTANTS Procs, Limit
VARIABLES count, pc, log

vars == <<count, pc, log>>

ASSUME Limit \in Nat /\ Procs # {}

----------------------------------------------------------------------------

Init ==
    /\ count = [p \in Procs |-> 0]
    /\ pc = [p \in Procs |-> "ready"]
    /\ log = <<>>

Bump(p) ==
    /\ pc[p] = "ready"
    /\ count' = [count EXCEPT ![p] = @ + 1]
    /\ pc' = [pc EXCEPT ![p] = IF count[p] + 1 >= Limit THEN "done" ELSE @]
    /\ log' = Append(log, [proc |-> p, at |-> count[p]])

Total == LET Sum[S \in SUBSET Procs] ==
                 IF S = {} THEN 0
                 ELSE LET q == CHOOSE x \in S : TRUE
                      IN  count[q] + Sum[S \ {q}]
         IN  Sum[Procs]

Status(p) == CASE count[p] = 0 -> "idle"
               [] count[p] < Limit -> "busy"
               [] OTHER -> "done"

Next == \E p \in Procs : Bump(p)
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)
Live == \A p \in Procs : <>(pc[p] = "done") /\ (pc[p] = "ready" ~> pc[p] = "done")

a \oplus b == (a + b) % Limit
x^+ == x
f ++ g == f \o g

TypeOK ==
    /\ count \in [Procs -> 0..Limit]
    /\ DOMAIN log \subseteq Nat
    /\ \A i \in 1..Len(log) : log[i].proc \in Procs

Sorted == INSTANCE Sorting WITH Seq <- log
SortedOK == Sorted!IsSorted(log)
Merge == [x \in {1, 2} |-> x] @@ (3 :> 4)
Pairs == {<<a, b>> \in Procs \X Procs : a /= b}
Rec == [proc : Procs, at : Nat]
THEOREM Spec => []TypeOK

---- MODULE Inner ----
Hidden == UNCHANGED vars /\ ENABLED Next /\ SF_<<count>>(Next)
====
Outer == LAMBDA x : x + 1
=============================================================================
\* Modification History
This text after the module is not read either: LET a == 1 IN a


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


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


--------------------------- MODULE WorkQueuePCal ---------------------------
(***************************************************************************)
(* A bounded work queue shared by producers and workers. Producers put    *)
(* jobs on the queue and block while it is full; workers take jobs, may    *)
(* fail them, and put a failed job back at most MaxTries times before it  *)
(* is parked as dead. The algorithm is written in PlusCal and the         *)
(* translation below it is what the model checker reads.                  *)
(***************************************************************************)
EXTENDS Naturals, Sequences, FiniteSets, TLC

CONSTANTS Producers, Workers, Jobs, Capacity, MaxTries

ASSUME /\ Capacity \in Nat \ {0}
       /\ MaxTries \in Nat \ {0}
       /\ Producers \cap Workers = {}

(* --algorithm WorkQueue
variables
    queue = << >>,
    tries = [j \in Jobs |-> 0],
    done = {},
    dead = {},
    unsent = Jobs;

define
    Full == Len(queue) >= Capacity
    Settled == done \cup dead
    InFlight == { queue[i].job : i \in 1..Len(queue) }
    QueueOK == Len(queue) <= Capacity
    NoLostJob == Jobs = unsent \cup InFlight \cup Settled \cup
                        { j \in Jobs : tries[j] > 0 }
end define;

macro enqueue(job) begin
    await ~Full;
    queue := Append(queue, [job |-> job, try |-> tries[job]]);
end macro;

procedure retry(job)
variables left = MaxTries - tries[job];
begin
  Check:
    if left > 0 then
        tries[job] := tries[job] + 1;
      Requeue:
        enqueue(job);
    else
        dead := dead \cup {job};
    end if;
  Back:
    return;
end procedure;

fair process producer \in Producers
variables mine = {};
begin
  Pick:
    while unsent # {} do
        with j \in unsent do
            mine := mine \cup {j};
            unsent := unsent \ {j};
        end with;
      Put:
        with j \in mine do
            enqueue(j);
            mine := mine \ {j};
        end with;
    end while;
end process;

fair process worker \in Workers
variables current = << >>;
begin
  Take:
    while TRUE do
        await queue # << >>;
        current := Head(queue);
        queue := Tail(queue);
      Run:
        either
            done := done \cup {current.job};
        or
            call retry(current.job);
        end either;
      Clear:
        current := << >>;
    end while;
end process;

end algorithm; *)
\* BEGIN TRANSLATION (chksum(pcal) = "a41f20c7" /\ chksum(tla) = "5e2b19d0")
\* Process variable mine of process producer is one per producer.
VARIABLES queue, tries, done, dead, unsent, pc, stack

(* define statement *)
Full == Len(queue) >= Capacity
Settled == done \cup dead
InFlight == { queue[i].job : i \in 1..Len(queue) }
QueueOK == Len(queue) <= Capacity
NoLostJob == Jobs = unsent \cup InFlight \cup Settled \cup
                    { j \in Jobs : tries[j] > 0 }

VARIABLES job, left, mine, current

vars == << queue, tries, done, dead, unsent, pc, stack, job, left, mine,
           current >>

ProcSet == (Producers) \cup (Workers)

Init == (* Global variables *)
        /\ queue = << >>
        /\ tries = [j \in Jobs |-> 0]
        /\ done = {}
        /\ dead = {}
        /\ unsent = Jobs
        (* Procedure retry *)
        /\ job = [ self \in ProcSet |-> defaultInitValue]
        /\ left = [ self \in ProcSet |-> MaxTries - tries[job[self]]]
        (* Process producer *)
        /\ mine = [self \in Producers |-> {}]
        (* Process worker *)
        /\ current = [self \in Workers |-> << >>]
        /\ stack = [self \in ProcSet |-> << >>]
        /\ pc = [self \in ProcSet |-> CASE self \in Producers -> "Pick"
                                        [] self \in Workers -> "Take"]

Check(self) == /\ pc[self] = "Check"
               /\ IF left[self] > 0
                     THEN /\ tries' = [tries EXCEPT ![job[self]] = tries[job[self]] + 1]
                          /\ pc' = [pc EXCEPT ![self] = "Requeue"]
                          /\ dead' = dead
                     ELSE /\ dead' = (dead \cup {job[self]})
                          /\ pc' = [pc EXCEPT ![self] = "Back"]
                          /\ tries' = tries
               /\ UNCHANGED << queue, done, unsent, stack, job, left, mine,
                               current >>

Requeue(self) == /\ pc[self] = "Requeue"
                 /\ ~Full
                 /\ queue' = Append(queue, [job |-> job[self], try |-> tries[job[self]]])
                 /\ pc' = [pc EXCEPT ![self] = "Back"]
                 /\ UNCHANGED << tries, done, dead, unsent, stack, job, left,
                                 mine, current >>

Back(self) == /\ pc[self] = "Back"
              /\ pc' = [pc EXCEPT ![self] = Head(stack[self]).pc]
              /\ left' = [left EXCEPT ![self] = Head(stack[self]).left]
              /\ job' = [job EXCEPT ![self] = Head(stack[self]).job]
              /\ stack' = [stack EXCEPT ![self] = Tail(stack[self])]
              /\ UNCHANGED << queue, tries, done, dead, unsent, mine, current >>

retry(self) == Check(self) \/ Requeue(self) \/ Back(self)

Pick(self) == /\ pc[self] = "Pick"
              /\ IF unsent # {}
                    THEN /\ \E j \in unsent:
                              /\ mine' = [mine EXCEPT ![self] = mine[self] \cup {j}]
                              /\ unsent' = unsent \ {j}
                         /\ pc' = [pc EXCEPT ![self] = "Put"]
                    ELSE /\ pc' = [pc EXCEPT ![self] = "Done"]
                         /\ UNCHANGED << unsent, mine >>
              /\ UNCHANGED << queue, tries, done, dead, stack, job, left,
                              current >>

Put(self) == /\ pc[self] = "Put"
             /\ \E j \in mine[self]:
                  /\ ~Full
                  /\ queue' = Append(queue, [job |-> j, try |-> tries[j]])
                  /\ mine' = [mine EXCEPT ![self] = mine[self] \ {j}]
             /\ pc' = [pc EXCEPT ![self] = "Pick"]
             /\ UNCHANGED << tries, done, dead, unsent, stack, job, left,
                             current >>

producer(self) == Pick(self) \/ Put(self)

Take(self) == /\ pc[self] = "Take"
              /\ queue # << >>
              /\ current' = [current EXCEPT ![self] = Head(queue)]
              /\ queue' = Tail(queue)
              /\ pc' = [pc EXCEPT ![self] = "Run"]
              /\ UNCHANGED << tries, done, dead, unsent, stack, job, left,
                              mine >>

Run(self) == /\ pc[self] = "Run"
             /\ \/ /\ done' = (done \cup {current[self].job})
                   /\ pc' = [pc EXCEPT ![self] = "Clear"]
                   /\ UNCHANGED <<stack, job, left>>
                \/ /\ /\ job' = [job EXCEPT ![self] = current[self].job]
                      /\ stack' = [stack EXCEPT ![self] = << [ procedure |->  "retry",
                                                               pc        |->  "Clear",
                                                               left      |->  left[self],
                                                               job       |->  job[self] ] >>
                                                           \o stack[self]]
                   /\ left' = [left EXCEPT ![self] = MaxTries - tries[job'[self]]]
                   /\ pc' = [pc EXCEPT ![self] = "Check"]
                   /\ done' = done
             /\ UNCHANGED << queue, tries, dead, unsent, mine, current >>

Clear(self) == /\ pc[self] = "Clear"
               /\ current' = [current EXCEPT ![self] = << >>]
               /\ pc' = [pc EXCEPT ![self] = "Take"]
               /\ UNCHANGED << queue, tries, done, dead, unsent, stack, job,
                               left, mine >>

worker(self) == Take(self) \/ Run(self) \/ Clear(self)

(* Allow infinite stuttering to prevent deadlock on termination. *)
Terminating == /\ \A self \in ProcSet: pc[self] = "Done"
               /\ UNCHANGED vars

Next == (\E self \in ProcSet: retry(self))
           \/ (\E self \in Producers: producer(self))
           \/ (\E self \in Workers: worker(self))
           \/ Terminating

Spec == /\ Init /\ [][Next]_vars
        /\ \A self \in Producers : WF_vars(producer(self))
        /\ \A self \in Workers : WF_vars(worker(self)) /\ WF_vars(retry(self))

\* END TRANSLATION

-----------------------------------------------------------------------------
(***************************************************************************)
(* Every job is settled in the end, and a job is never both done and dead. *)
(***************************************************************************)
AllSettled == <>(Settled = Jobs)

Disjoint == done \cap dead = {}

TriesBounded == \A j \in Jobs : tries[j] <= MaxTries

StateConstraint == Len(queue) <= Capacity /\ \A j \in Jobs : tries[j] < 4

=============================================================================


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
This text sits before the module, so SANY reads none of it: IF x THEN y.

------------------------------ MODULE Counter ------------------------------
EXTENDS Naturals, Sequences, TLC

CONSTANTS Procs, Limit
VARIABLES count, pc, log

vars == <<count, pc, log>>

ASSUME Limit \in Nat /\ Procs # {}

----------------------------------------------------------------------------

Init ==
    /\ count = [p \in Procs |-> 0]
    /\ pc = [p \in Procs |-> "ready"]
    /\ log = <<>>

Bump(p) ==
    /\ pc[p] = "ready"
    /\ count' = [count EXCEPT ![p] = @ + 1]
    /\ pc' = [pc EXCEPT ![p] = IF count[p] + 1 >= Limit THEN "done" ELSE @]
    /\ log' = Append(log, [proc |-> p, at |-> count[p]])

Total == LET Sum[S \in SUBSET Procs] ==
                 IF S = {} THEN 0
                 ELSE LET q == CHOOSE x \in S : TRUE
                      IN  count[q] + Sum[S \ {q}]
         IN  Sum[Procs]

Status(p) == CASE count[p] = 0 -> "idle"
               [] count[p] < Limit -> "busy"
               [] OTHER -> "done"

Next == \E p \in Procs : Bump(p)
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)
Live == \A p \in Procs : <>(pc[p] = "done") /\ (pc[p] = "ready" ~> pc[p] = "done")

a \oplus b == (a + b) % Limit
x^+ == x
f ++ g == f \o g

TypeOK ==
    /\ count \in [Procs -> 0..Limit]
    /\ DOMAIN log \subseteq Nat
    /\ \A i \in 1..Len(log) : log[i].proc \in Procs

Sorted == INSTANCE Sorting WITH Seq <- log
SortedOK == Sorted!IsSorted(log)
Merge == [x \in {1, 2} |-> x] @@ (3 :> 4)
Pairs == {<<a, b>> \in Procs \X Procs : a /= b}
Rec == [proc : Procs, at : Nat]
THEOREM Spec => []TypeOK

---- MODULE Inner ----
Hidden == UNCHANGED vars /\ ENABLED Next /\ SF_<<count>>(Next)
====
Outer == LAMBDA x : x + 1
=============================================================================
\* Modification History
This text after the module is not read either: LET a == 1 IN a


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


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


--------------------------- MODULE WorkQueuePCal ---------------------------
(***************************************************************************)
(* A bounded work queue shared by producers and workers. Producers put    *)
(* jobs on the queue and block while it is full; workers take jobs, may    *)
(* fail them, and put a failed job back at most MaxTries times before it  *)
(* is parked as dead. The algorithm is written in PlusCal and the         *)
(* translation below it is what the model checker reads.                  *)
(***************************************************************************)
EXTENDS Naturals, Sequences, FiniteSets, TLC

CONSTANTS Producers, Workers, Jobs, Capacity, MaxTries

ASSUME /\ Capacity \in Nat \ {0}
       /\ MaxTries \in Nat \ {0}
       /\ Producers \cap Workers = {}

(* --algorithm WorkQueue
variables
    queue = << >>,
    tries = [j \in Jobs |-> 0],
    done = {},
    dead = {},
    unsent = Jobs;

define
    Full == Len(queue) >= Capacity
    Settled == done \cup dead
    InFlight == { queue[i].job : i \in 1..Len(queue) }
    QueueOK == Len(queue) <= Capacity
    NoLostJob == Jobs = unsent \cup InFlight \cup Settled \cup
                        { j \in Jobs : tries[j] > 0 }
end define;

macro enqueue(job) begin
    await ~Full;
    queue := Append(queue, [job |-> job, try |-> tries[job]]);
end macro;

procedure retry(job)
variables left = MaxTries - tries[job];
begin
  Check:
    if left > 0 then
        tries[job] := tries[job] + 1;
      Requeue:
        enqueue(job);
    else
        dead := dead \cup {job};
    end if;
  Back:
    return;
end procedure;

fair process producer \in Producers
variables mine = {};
begin
  Pick:
    while unsent # {} do
        with j \in unsent do
            mine := mine \cup {j};
            unsent := unsent \ {j};
        end with;
      Put:
        with j \in mine do
            enqueue(j);
            mine := mine \ {j};
        end with;
    end while;
end process;

fair process worker \in Workers
variables current = << >>;
begin
  Take:
    while TRUE do
        await queue # << >>;
        current := Head(queue);
        queue := Tail(queue);
      Run:
        either
            done := done \cup {current.job};
        or
            call retry(current.job);
        end either;
      Clear:
        current := << >>;
    end while;
end process;

end algorithm; *)
\* BEGIN TRANSLATION (chksum(pcal) = "a41f20c7" /\ chksum(tla) = "5e2b19d0")
\* Process variable mine of process producer is one per producer.
VARIABLES queue, tries, done, dead, unsent, pc, stack

(* define statement *)
Full == Len(queue) >= Capacity
Settled == done \cup dead
InFlight == { queue[i].job : i \in 1..Len(queue) }
QueueOK == Len(queue) <= Capacity
NoLostJob == Jobs = unsent \cup InFlight \cup Settled \cup
                    { j \in Jobs : tries[j] > 0 }

VARIABLES job, left, mine, current

vars == << queue, tries, done, dead, unsent, pc, stack, job, left, mine,
           current >>

ProcSet == (Producers) \cup (Workers)

Init == (* Global variables *)
        /\ queue = << >>
        /\ tries = [j \in Jobs |-> 0]
        /\ done = {}
        /\ dead = {}
        /\ unsent = Jobs
        (* Procedure retry *)
        /\ job = [ self \in ProcSet |-> defaultInitValue]
        /\ left = [ self \in ProcSet |-> MaxTries - tries[job[self]]]
        (* Process producer *)
        /\ mine = [self \in Producers |-> {}]
        (* Process worker *)
        /\ current = [self \in Workers |-> << >>]
        /\ stack = [self \in ProcSet |-> << >>]
        /\ pc = [self \in ProcSet |-> CASE self \in Producers -> "Pick"
                                        [] self \in Workers -> "Take"]

Check(self) == /\ pc[self] = "Check"
               /\ IF left[self] > 0
                     THEN /\ tries' = [tries EXCEPT ![job[self]] = tries[job[self]] + 1]
                          /\ pc' = [pc EXCEPT ![self] = "Requeue"]
                          /\ dead' = dead
                     ELSE /\ dead' = (dead \cup {job[self]})
                          /\ pc' = [pc EXCEPT ![self] = "Back"]
                          /\ tries' = tries
               /\ UNCHANGED << queue, done, unsent, stack, job, left, mine,
                               current >>

Requeue(self) == /\ pc[self] = "Requeue"
                 /\ ~Full
                 /\ queue' = Append(queue, [job |-> job[self], try |-> tries[job[self]]])
                 /\ pc' = [pc EXCEPT ![self] = "Back"]
                 /\ UNCHANGED << tries, done, dead, unsent, stack, job, left,
                                 mine, current >>

Back(self) == /\ pc[self] = "Back"
              /\ pc' = [pc EXCEPT ![self] = Head(stack[self]).pc]
              /\ left' = [left EXCEPT ![self] = Head(stack[self]).left]
              /\ job' = [job EXCEPT ![self] = Head(stack[self]).job]
              /\ stack' = [stack EXCEPT ![self] = Tail(stack[self])]
              /\ UNCHANGED << queue, tries, done, dead, unsent, mine, current >>

retry(self) == Check(self) \/ Requeue(self) \/ Back(self)

Pick(self) == /\ pc[self] = "Pick"
              /\ IF unsent # {}
                    THEN /\ \E j \in unsent:
                              /\ mine' = [mine EXCEPT ![self] = mine[self] \cup {j}]
                              /\ unsent' = unsent \ {j}
                         /\ pc' = [pc EXCEPT ![self] = "Put"]
                    ELSE /\ pc' = [pc EXCEPT ![self] = "Done"]
                         /\ UNCHANGED << unsent, mine >>
              /\ UNCHANGED << queue, tries, done, dead, stack, job, left,
                              current >>

Put(self) == /\ pc[self] = "Put"
             /\ \E j \in mine[self]:
                  /\ ~Full
                  /\ queue' = Append(queue, [job |-> j, try |-> tries[j]])
                  /\ mine' = [mine EXCEPT ![self] = mine[self] \ {j}]
             /\ pc' = [pc EXCEPT ![self] = "Pick"]
             /\ UNCHANGED << tries, done, dead, unsent, stack, job, left,
                             current >>

producer(self) == Pick(self) \/ Put(self)

Take(self) == /\ pc[self] = "Take"
              /\ queue # << >>
              /\ current' = [current EXCEPT ![self] = Head(queue)]
              /\ queue' = Tail(queue)
              /\ pc' = [pc EXCEPT ![self] = "Run"]
              /\ UNCHANGED << tries, done, dead, unsent, stack, job, left,
                              mine >>

Run(self) == /\ pc[self] = "Run"
             /\ \/ /\ done' = (done \cup {current[self].job})
                   /\ pc' = [pc EXCEPT ![self] = "Clear"]
                   /\ UNCHANGED <<stack, job, left>>
                \/ /\ /\ job' = [job EXCEPT ![self] = current[self].job]
                      /\ stack' = [stack EXCEPT ![self] = << [ procedure |->  "retry",
                                                               pc        |->  "Clear",
                                                               left      |->  left[self],
                                                               job       |->  job[self] ] >>
                                                           \o stack[self]]
                   /\ left' = [left EXCEPT ![self] = MaxTries - tries[job'[self]]]
                   /\ pc' = [pc EXCEPT ![self] = "Check"]
                   /\ done' = done
             /\ UNCHANGED << queue, tries, dead, unsent, mine, current >>

Clear(self) == /\ pc[self] = "Clear"
               /\ current' = [current EXCEPT ![self] = << >>]
               /\ pc' = [pc EXCEPT ![self] = "Take"]
               /\ UNCHANGED << queue, tries, done, dead, unsent, stack, job,
                               left, mine >>

worker(self) == Take(self) \/ Run(self) \/ Clear(self)

(* Allow infinite stuttering to prevent deadlock on termination. *)
Terminating == /\ \A self \in ProcSet: pc[self] = "Done"
               /\ UNCHANGED vars

Next == (\E self \in ProcSet: retry(self))
           \/ (\E self \in Producers: producer(self))
           \/ (\E self \in Workers: worker(self))
           \/ Terminating

Spec == /\ Init /\ [][Next]_vars
        /\ \A self \in Producers : WF_vars(producer(self))
        /\ \A self \in Workers : WF_vars(worker(self)) /\ WF_vars(retry(self))

\* END TRANSLATION

-----------------------------------------------------------------------------
(***************************************************************************)
(* Every job is settled in the end, and a job is never both done and dead. *)
(***************************************************************************)
AllSettled == <>(Settled = Jobs)

Disjoint == done \cap dead = {}

TriesBounded == \A j \in Jobs : tries[j] <= MaxTries

StateConstraint == Len(queue) <= Capacity /\ \A j \in Jobs : tries[j] < 4

=============================================================================


\* ---- literals.tla ----
---- MODULE Literals ----
Ints == {0, 42, 007, 1..10}
Bases == <<\b1010, \B11, \o17, \O777, \h1F, \HdeadBEEF, \hff>>
Reals == 3.14 + 2.0
Names == {1st, x1, _tmp, a_b_c}
Strings == <<"plain", "tab\tquote\"backslash\\", "", "\\">>
Unclosed == "this string runs to the line end
After == TRUE /\ ~FALSE

\* a line comment with "quotes" and (* an opener
(* a block comment
   (* nested once (* nested twice *) *)
   still a comment *)
Code == 1 (* inline *) + 2 \* tail
Star == (*) still a comment until here *)

----
--------------------------------------------------------------------
Ascii == /\ a \/ b /\ ~c => d <=> e /\ f # g /\ h /= i /\ j <= k /\ l >= m
Sets == S \cup T \cap U \ V \subseteq W \in X \notin Y \X Z
Temporal == []P /\ <>Q /\ (P ~> Q) /\ [][A]_v /\ <<A>>_v /\ P -+-> Q
Seqs == s \o t /\ Head(s) /\ x :> y @@ z
Unicode ≜ ∀ x ∈ S : ∃ y ∉ T : x ≠ y ∧ x ≤ y ∨ ¬(x ≥ y) ⇒ ⟨x, y⟩ ∈ S × T
Arrows == [a ↦ 1] /\ □P /\ ◇Q /\ P ↝ Q /\ f ∈ [S → T]
====


\* ---- module.tla ----
This text sits before the module, so SANY reads none of it: IF x THEN y.

------------------------------ MODULE Counter ------------------------------
EXTENDS Naturals, Sequences, TLC

CONSTANTS Procs, Limit
VARIABLES count, pc, log

vars == <<count, pc, log>>

ASSUME Limit \in Nat /\ Procs # {}

----------------------------------------------------------------------------

Init ==
    /\ count = [p \in Procs |-> 0]
    /\ pc = [p \in Procs |-> "ready"]
    /\ log = <<>>

Bump(p) ==
    /\ pc[p] = "ready"
    /\ count' = [count EXCEPT ![p] = @ + 1]
    /\ pc' = [pc EXCEPT ![p] = IF count[p] + 1 >= Limit THEN "done" ELSE @]
    /\ log' = Append(log, [proc |-> p, at |-> count[p]])

Total == LET Sum[S \in SUBSET Procs] ==
                 IF S = {} THEN 0
                 ELSE LET q == CHOOSE x \in S : TRUE
                      IN  count[q] + Sum[S \ {q}]
         IN  Sum[Procs]

Status(p) == CASE count[p] = 0 -> "idle"
               [] count[p] < Limit -> "busy"
               [] OTHER -> "done"

Next == \E p \in Procs : Bump(p)
Spec == Init /\ [][Next]_vars /\ WF_vars(Next)
Live == \A p \in Procs : <>(pc[p] = "done") /\ (pc[p] = "ready" ~> pc[p] = "done")

a \oplus b == (a + b) % Limit
x^+ == x
f ++ g == f \o g

TypeOK ==
    /\ count \in [Procs -> 0..Limit]
    /\ DOMAIN log \subseteq Nat
    /\ \A i \in 1..Len(log) : log[i].proc \in Procs

Sorted == INSTANCE Sorting WITH Seq <- log
SortedOK == Sorted!IsSorted(log)
Merge == [x \in {1, 2} |-> x] @@ (3 :> 4)
Pairs == {<<a, b>> \in Procs \X Procs : a /= b}
Rec == [proc : Procs, at : Nat]
THEOREM Spec => []TypeOK

---- MODULE Inner ----
Hidden == UNCHANGED vars /\ ENABLED Next /\ SF_<<count>>(Next)
====
Outer == LAMBDA x : x + 1
=============================================================================
\* Modification History
This text after the module is not read either: LET a == 1 IN a


\* ---- pluscal.tla ----
---- MODULE Peterson ----
EXTENDS Integers

(* --algorithm Peterson {
  variables flag = [i \in {0, 1} |-> FALSE], turn = 0;

  fair process (proc \in {0, 1}) {
    a1: while (TRUE) {
      skip;
    a2: flag[self] := TRUE;
    a3: turn := 1 - self;
    a4: await (flag[1 - self] = FALSE) \/ (turn = self);
    cs: skip; \* the critical section
    a5: flag[self] := FALSE;
    }
  }
} *)
\* BEGIN TRANSLATION
VARIABLES flag, turn, pc
vars == << flag, turn, pc >>
a1(self) == /\ pc[self] = "a1"
            /\ pc' = [pc EXCEPT ![self] = "a2"]
            /\ UNCHANGED << flag, turn >>
\* END TRANSLATION

(*--fair algorithm Queue
variables q = <<>>;
define
  Empty == q = <<>>
end define;
begin
  Push: q := Append(q, 1);
  Pop:  either q := Tail(q) or skip end either;
end algorithm; *)

(***************************************************************************
The translator finds the algorithm anywhere in the comment.

--algorithm Later {
  variables x = 0, s = { y : y \in 1..3 };
  { trc : while (x < 3) { l1: x := x + 1; l2 :+ skip } }
}

Text after the closing brace is comment again: x := 1;
***************************************************************************)
====


\* ---- proofs.tla ----
---- MODULE Proofs ----
EXTENDS Naturals, TLAPS

Double(n) == n + n

LEMMA DoubleNat == \A n \in Nat : Double(n) \in Nat
  BY DEF Double

THEOREM DoubleEven == ASSUME NEW n \in Nat
                      PROVE  Double(n) % 2 = 0
<1>1. Double(n) = 2 * n
  BY DEF Double
<1>2. (2 * n) % 2 = 0
  OBVIOUS
<1>a. SUFFICES Double(n) % 2 = 0
  OBVIOUS
<1> QED
  BY <1>1, <1>2 DEF Double

COROLLARY \A n \in Nat : Double(n) >= n
<*>1. TAKE n \in Nat
<+> HAVE n >= 0
<*> QED BY SMT
====


\* ---- fragment.tla ----
\* A part of a spec with no module header still highlights.
Init == x = 0 /\ y = "start"
Next == x' = x + 1 /\ UNCHANGED y
Spec == Init /\ [][Next]_<<x, y>>
====
Tail == 1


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
